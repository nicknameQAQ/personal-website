import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import OwnerAuthBar from '../lib/OwnerAuthBar'
import { isMissingTableError, supabase } from '../lib/supabase'
import { useSiteAuth } from '../lib/useSiteAuth'
import {
  FEATURED_WORKS,
  GITHUB_PROFILE_URL,
  GITHUB_USERNAME,
  WORK_KIND_LABEL,
  type FeaturedWork,
  type GitHubProfile,
  type GitHubRepo,
} from './data'
import './projects.css'

type SortKey = 'updated' | 'stars'
type CachePayload = {
  savedAt: number
  profile: GitHubProfile | null
  repos: GitHubRepo[]
}

type WorkRow = {
  id: string
  title: string
  subtitle: string
  kind: FeaturedWork['kind']
  status: string
  summary: string
  highlights: string[]
  stack: string[]
  repo_url: string
  demo_url: string | null
  year: string
}

type WorkDraft = {
  id?: string
  title: string
  subtitle: string
  kind: FeaturedWork['kind']
  status: string
  summary: string
  highlightsText: string
  stackText: string
  repoUrl: string
  demoUrl: string
  year: string
}

const CACHE_KEY = `nq_github_cache_${GITHUB_USERNAME}_v1`
const LOCAL_WORKS_KEY = 'nq_site_projects_v1'
const CACHE_TTL = 10 * 60 * 1000

const emptyDraft = (): WorkDraft => ({
  title: '',
  subtitle: 'FEATURED PROJECT',
  kind: 'project',
  status: '持续迭代中',
  summary: '',
  highlightsText: '',
  stackText: '',
  repoUrl: GITHUB_PROFILE_URL,
  demoUrl: '',
  year: String(new Date().getFullYear()),
})

function fromRow(row: WorkRow): FeaturedWork {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || 'FEATURED PROJECT',
    kind: row.kind,
    status: row.status || '已完成',
    summary: row.summary || '',
    highlights: Array.isArray(row.highlights) ? row.highlights : [],
    stack: Array.isArray(row.stack) ? row.stack : [],
    repoUrl: row.repo_url,
    demoUrl: row.demo_url || undefined,
    year: row.year || String(new Date().getFullYear()),
  }
}

function loadLocalWorks(): FeaturedWork[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_WORKS_KEY)
    if (!raw) return FEATURED_WORKS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as FeaturedWork[]) : FEATURED_WORKS
  } catch {
    return FEATURED_WORKS
  }
}

function readCache(): CachePayload | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachePayload
    if (Date.now() - parsed.savedAt > CACHE_TTL) return null
    return parsed
  } catch {
    return null
  }
}

function writeCache(payload: CachePayload) {
  try {
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload))
  } catch {
    // ignore storage quota errors
  }
}

function formatUpdatedDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

function ProjectsPage() {
  const { isOwner } = useSiteAuth()
  const [storageMode, setStorageMode] = useState<'cloud' | 'local'>('local')
  const [works, setWorks] = useState<FeaturedWork[]>(loadLocalWorks)
  const [worksLoading, setWorksLoading] = useState(Boolean(supabase))
  const [draft, setDraft] = useState<WorkDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const [profile, setProfile] = useState<GitHubProfile | null>(null)
  const [repos, setRepos] = useState<GitHubRepo[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [language, setLanguage] = useState('ALL')
  const [sortBy, setSortBy] = useState<SortKey>('updated')
  const [showForks, setShowForks] = useState(false)

  const canEdit = storageMode === 'local' || isOwner

  const loadWorks = useCallback(async () => {
    if (!supabase) {
      setStorageMode('local')
      setWorksLoading(false)
      return
    }
    const { data, error: queryError } = await supabase
      .from('site_projects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (queryError) {
      if (isMissingTableError(queryError)) {
        setStorageMode('local')
        setWorks(loadLocalWorks())
      } else {
        setStorageMode('cloud')
        setNotice(`云端读取精选成果失败：${queryError.message}`)
      }
    } else {
      setStorageMode('cloud')
      setWorks(((data ?? []) as WorkRow[]).map(fromRow))
    }
    setWorksLoading(false)
  }, [])

  useEffect(() => {
    void loadWorks()
  }, [loadWorks])

  useEffect(() => {
    if (storageMode !== 'local') return
    try {
      window.localStorage.setItem(LOCAL_WORKS_KEY, JSON.stringify(works))
    } catch {
      // ignore storage quota errors
    }
  }, [works, storageMode])

  const loadGitHub = useCallback(async (force = false) => {
    if (!force) {
      const cached = readCache()
      if (cached) {
        setProfile(cached.profile)
        setRepos(cached.repos)
        setError('')
        setLoading(false)
        return
      }
    }

    setLoading(true)
    setError('')
    try {
      const headers = { Accept: 'application/vnd.github+json' }
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, { headers }),
        fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=30`, { headers }),
      ])

      if (!userRes.ok || !reposRes.ok) {
        const status = !reposRes.ok ? reposRes.status : userRes.status
        throw new Error(status === 403 ? 'GitHub API 当前触发了频率限制，稍后再试或直接前往 GitHub 主页查看。' : `GitHub 接口返回异常（HTTP ${status}）。`)
      }

      const nextProfile = (await userRes.json()) as GitHubProfile
      const nextRepos = (await reposRes.json()) as GitHubRepo[]
      setProfile(nextProfile)
      setRepos(nextRepos)
      writeCache({ savedAt: Date.now(), profile: nextProfile, repos: nextRepos })
    } catch (err) {
      setError(err instanceof Error ? err.message : '暂时无法连接 GitHub，当前展示本地收录成果。')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadGitHub(false)
  }, [loadGitHub])

  const totalStars = useMemo(() => repos.reduce((sum, repo) => sum + repo.stargazers_count, 0), [repos])
  const ownRepoCount = useMemo(() => repos.filter(repo => !repo.fork).length, [repos])

  const languages = useMemo(() => {
    const counts = new Map<string, number>()
    for (const repo of repos) {
      if (!showForks && repo.fork) continue
      if (repo.language) counts.set(repo.language, (counts.get(repo.language) ?? 0) + 1)
    }
    return ['ALL', ...Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([lang]) => lang)]
  }, [repos, showForks])

  useEffect(() => {
    if (language !== 'ALL' && !languages.includes(language)) {
      setLanguage('ALL')
    }
  }, [language, languages])

  const visibleRepos = useMemo(() => {
    return repos
      .filter(repo => (showForks ? true : !repo.fork))
      .filter(repo => (language === 'ALL' ? true : repo.language === language))
      .sort((a, b) => {
        if (sortBy === 'stars') {
          if (b.stargazers_count !== a.stargazers_count) return b.stargazers_count - a.stargazers_count
        }
        return new Date(b.pushed_at || b.updated_at).getTime() - new Date(a.pushed_at || a.updated_at).getTime()
      })
  }, [repos, showForks, language, sortBy])

  function openEditor(work?: FeaturedWork) {
    if (!canEdit) return
    if (work) {
      setDraft({
        id: work.id,
        title: work.title,
        subtitle: work.subtitle,
        kind: work.kind,
        status: work.status,
        summary: work.summary,
        highlightsText: work.highlights.join('\n'),
        stackText: work.stack.join(', '),
        repoUrl: work.repoUrl,
        demoUrl: work.demoUrl ?? '',
        year: work.year,
      })
    } else {
      setDraft(emptyDraft())
    }
  }

  function promoteRepo(repo: GitHubRepo) {
    if (!canEdit) return
    const topics = [repo.language, ...(repo.topics ?? [])].filter((item): item is string => Boolean(item))
    setDraft({
      title: repo.name,
      subtitle: repo.fork ? 'FORKED EXPERIMENT' : 'GITHUB REPOSITORY',
      kind: repo.fork ? 'contribution' : 'project',
      status: repo.archived ? '已归档' : '持续维护',
      summary: repo.description || `来自 GitHub 仓库 ${repo.full_name} 的项目成果。`,
      highlightsText: `GitHub Stars：${repo.stargazers_count} · Forks：${repo.forks_count}`,
      stackText: Array.from(new Set(topics)).slice(0, 6).join(', '),
      repoUrl: repo.html_url,
      demoUrl: repo.homepage ?? '',
      year: String(new Date(repo.pushed_at || repo.updated_at).getFullYear()),
    })
    document.getElementById('featured-works-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setNotice(`已预填仓库「${repo.name}」信息，补充亮点后点击保存即可收录为精选成果。`)
  }

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || !canEdit) return
    const title = draft.title.trim()
    const repoUrl = draft.repoUrl.trim()
    if (!title || !repoUrl) {
      setNotice('请填写项目名称和仓库链接。')
      return
    }
    const highlights = draft.highlightsText
      .split('\n')
      .map(line => line.trim())
      .filter(Boolean)
      .slice(0, 6)
    const stack = draft.stackText
      .split(/[,，、]+/)
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 8)

    const dbPayload = {
      title,
      subtitle: draft.subtitle.trim() || 'FEATURED PROJECT',
      kind: draft.kind,
      status: draft.status.trim() || '已完成',
      summary: draft.summary.trim() || '点击进入仓库查看完整实现与说明。',
      highlights,
      stack: stack.length ? stack : ['GitHub'],
      repo_url: repoUrl,
      demo_url: draft.demoUrl.trim() || null,
      year: draft.year.trim() || String(new Date().getFullYear()),
    }

    if (storageMode === 'cloud' && supabase) {
      setBusy(true)
      const result = draft.id
        ? await supabase.from('site_projects').update(dbPayload).eq('id', draft.id)
        : await supabase.from('site_projects').insert(dbPayload)
      setBusy(false)
      if (result.error) {
        setNotice(`保存失败：${result.error.message}`)
        return
      }
      setDraft(null)
      setNotice(draft.id ? `已更新成果「${title}」。` : `已收录云端成果「${title}」。`)
      await loadWorks()
      return
    }

    const localWork: FeaturedWork = {
      id: draft.id ?? `work-${crypto.randomUUID()}`,
      title: dbPayload.title,
      subtitle: dbPayload.subtitle,
      kind: dbPayload.kind,
      status: dbPayload.status,
      summary: dbPayload.summary,
      highlights: dbPayload.highlights,
      stack: dbPayload.stack,
      repoUrl: dbPayload.repo_url,
      demoUrl: dbPayload.demo_url || undefined,
      year: dbPayload.year,
    }

    if (draft.id) {
      setWorks(prev => prev.map(item => (item.id === draft.id ? localWork : item)))
      setNotice(`已更新成果「${title}」。`)
    } else {
      setWorks(prev => [localWork, ...prev])
      setNotice(`已收录精选成果「${title}」。`)
    }
    setDraft(null)
  }

  async function deleteWork(work: FeaturedWork) {
    if (!canEdit) return
    if (!window.confirm(`确定删除精选成果「${work.title}」吗？`)) return

    if (storageMode === 'cloud' && supabase) {
      setBusy(true)
      const { error: delError } = await supabase.from('site_projects').delete().eq('id', work.id)
      setBusy(false)
      if (delError) {
        setNotice(`删除失败：${delError.message}`)
        return
      }
    }
    setWorks(prev => prev.filter(item => item.id !== work.id))
    if (draft?.id === work.id) setDraft(null)
    setNotice(`已删除「${work.title}」。`)
  }

  async function seedCloudWorks() {
    if (storageMode !== 'cloud' || !supabase || !isOwner) return
    setBusy(true)
    const rows = FEATURED_WORKS.map((work, index) => ({
      title: work.title,
      subtitle: work.subtitle,
      kind: work.kind,
      status: work.status,
      summary: work.summary,
      highlights: work.highlights,
      stack: work.stack,
      repo_url: work.repoUrl,
      demo_url: work.demoUrl ?? null,
      year: work.year,
      sort_order: index,
    }))
    const { error: insertError } = await supabase.from('site_projects').insert(rows)
    setBusy(false)
    if (insertError) {
      setNotice(`导入示例成果失败：${insertError.message}`)
      return
    }
    setNotice('已将默认精选成果导入云端。')
    await loadWorks()
  }

  return (
    <section className="projects-page" aria-labelledby="projects-title">
      <div className="shell projects-shell">
        <header className="projects-hero">
          <h1 id="projects-title">作品集<em>.</em></h1>
          <div className="projects-hero-actions">
            <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">@{GITHUB_USERNAME} ↗</a>
            <button type="button" onClick={() => void loadGitHub(true)} disabled={loading}>{loading ? '同步中…' : '刷新 ↻'}</button>
          </div>
        </header>

        <OwnerAuthBar storageMode={storageMode} cloudTableHint="site_projects" />

        {notice && (
          <div className="projects-alert" role="status">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="关闭提示">×</button>
          </div>
        )}

        <section className="projects-stats-bar" aria-label="GitHub 概览">
          <div className="projects-metrics">
            <div><strong>{works.length}</strong><span>精选</span></div>
            <div><strong>{profile ? profile.public_repos : '--'}</strong><span>仓库</span></div>
            <div><strong>{repos.length ? totalStars : '--'}</strong><span>Stars</span></div>
            <div><strong>{profile ? profile.followers : '--'}</strong><span>Followers</span></div>
          </div>
        </section>

        <section className="projects-section" aria-labelledby="featured-works-title">
          <div className="projects-section-heading">
            <h2 id="featured-works-title">精选成果</h2>
            {canEdit && (
              <button
                type="button"
                className="projects-add-btn"
                onClick={() => (draft ? setDraft(null) : openEditor())}
                disabled={busy}
              >
                {draft ? '收起' : '＋ 添加'}
              </button>
            )}
          </div>

          {draft && canEdit && (
            <form className="projects-editor" onSubmit={saveDraft}>
              <div className="projects-editor-head">
                <strong>{draft.id ? '编辑精选成果' : '新建精选成果'}</strong>
                <button type="button" onClick={() => setDraft(null)} aria-label="关闭表单">×</button>
              </div>
              <div className="projects-editor-grid">
                <label>
                  项目 / 贡献名称
                  <input
                    value={draft.title}
                    onChange={event => setDraft({ ...draft, title: event.target.value })}
                    placeholder="例如：智能课表助手"
                    maxLength={100}
                    required
                  />
                </label>
                <label>
                  英文副标
                  <input
                    value={draft.subtitle}
                    onChange={event => setDraft({ ...draft, subtitle: event.target.value })}
                    placeholder="例如：FULLSTACK WEB APP"
                    maxLength={60}
                  />
                </label>
                <label>
                  成果类型
                  <select
                    value={draft.kind}
                    onChange={event => setDraft({ ...draft, kind: event.target.value as FeaturedWork['kind'] })}
                  >
                    <option value="project">自研项目</option>
                    <option value="contribution">开源贡献</option>
                    <option value="experiment">灵感实验</option>
                  </select>
                </label>
                <label>
                  当前状态 / 年份
                  <div className="projects-inline-pair">
                    <input
                      value={draft.status}
                      onChange={event => setDraft({ ...draft, status: event.target.value })}
                      placeholder="持续迭代中"
                      maxLength={24}
                    />
                    <input
                      value={draft.year}
                      onChange={event => setDraft({ ...draft, year: event.target.value })}
                      placeholder="2026"
                      maxLength={10}
                    />
                  </div>
                </label>
                <label>
                  仓库 / PR 链接
                  <input
                    value={draft.repoUrl}
                    onChange={event => setDraft({ ...draft, repoUrl: event.target.value })}
                    placeholder="https://github.com/..."
                    required
                  />
                </label>
                <label>
                  在线演示地址（可选）
                  <input
                    value={draft.demoUrl}
                    onChange={event => setDraft({ ...draft, demoUrl: event.target.value })}
                    placeholder="https://... 或 #/"
                  />
                </label>
                <label className="projects-editor-wide">
                  技术栈标签（逗号分隔）
                  <input
                    value={draft.stackText}
                    onChange={event => setDraft({ ...draft, stackText: event.target.value })}
                    placeholder="React, TypeScript, Vite, Supabase"
                  />
                </label>
                <label className="projects-editor-wide">
                  项目简介
                  <textarea
                    rows={3}
                    value={draft.summary}
                    onChange={event => setDraft({ ...draft, summary: event.target.value })}
                    placeholder="简述你解决了什么问题、做了哪些核心功能…"
                  />
                </label>
                <label className="projects-editor-wide">
                  核心亮点（每行一条）
                  <textarea
                    rows={3}
                    value={draft.highlightsText}
                    onChange={event => setDraft({ ...draft, highlightsText: event.target.value })}
                    placeholder={'例如：\n实现基于 RLS 的多端数据隔离\n支持移动端自适应与离线缓存'}
                  />
                </label>
              </div>
              <div className="projects-editor-footer">
                <button type="submit" className="projects-add-btn" disabled={busy}>
                  {draft.id ? '保存修改 →' : '发布精选成果 →'}
                </button>
              </div>
            </form>
          )}

          {worksLoading ? (
            <p className="projects-empty">正在加载精选成果…</p>
          ) : works.length === 0 ? (
            <div className="projects-empty">
              <p>还没有精选成果。</p>
              {storageMode === 'cloud' && isOwner && (
                <button type="button" className="projects-add-btn" onClick={() => void seedCloudWorks()} disabled={busy}>
                  一键导入示例成果
                </button>
              )}
            </div>
          ) : (
            <div className="featured-grid">
              {works.map(work => (
                <article className={`featured-card featured-card--${work.kind}`} key={work.id}>
                  <div className="featured-card-top">
                    <em>{WORK_KIND_LABEL[work.kind]}</em>
                    <span>{work.status} · {work.year}</span>
                  </div>
                  <h3>{work.title}</h3>
                  <p className="featured-summary">{work.summary}</p>
                  {work.highlights.length > 0 && (
                    <ul className="featured-highlights">
                      {work.highlights.map(item => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  )}
                  <div className="featured-tags">
                    {work.stack.map(tag => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                  <div className="featured-actions">
                    <a href={work.repoUrl} target="_blank" rel="noopener noreferrer">仓库 ↗</a>
                    {work.demoUrl && (
                      <a
                        className="is-secondary"
                        href={work.demoUrl}
                        target={work.demoUrl.startsWith('#') ? undefined : '_blank'}
                        rel={work.demoUrl.startsWith('#') ? undefined : 'noopener noreferrer'}
                      >
                        访问 →
                      </a>
                    )}
                    {canEdit && (
                      <div className="featured-manage">
                        <button type="button" onClick={() => openEditor(work)}>编辑</button>
                        <button type="button" className="is-danger" onClick={() => void deleteWork(work)} disabled={busy}>删除</button>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="projects-section" aria-labelledby="github-repos-title">
          <div className="projects-panel">
            <div className="projects-toolbar">
              <h2 id="github-repos-title">公开仓库</h2>
              <div className="projects-controls">
                <div className="projects-sort-switch" role="group" aria-label="排序方式">
                  <button type="button" className={sortBy === 'updated' ? 'is-active' : ''} onClick={() => setSortBy('updated')}>
                    最新
                  </button>
                  <button type="button" className={sortBy === 'stars' ? 'is-active' : ''} onClick={() => setSortBy('stars')}>
                    Stars
                  </button>
                </div>
                <button
                  type="button"
                  className={`projects-toggle${showForks ? ' is-active' : ''}`}
                  aria-pressed={showForks}
                  onClick={() => setShowForks(value => !value)}
                >
                  {showForks ? '含 Fork' : '仅原创'}
                </button>
              </div>
            </div>

            {languages.length > 1 && (
              <div className="projects-filter-bar" role="group" aria-label="按编程语言筛选">
                {languages.map(lang => (
                  <button
                    type="button"
                    key={lang}
                    className={language === lang ? 'is-active' : ''}
                    onClick={() => setLanguage(lang)}
                  >
                    {lang === 'ALL' ? `全部 (${showForks ? repos.length : ownRepoCount})` : lang}
                  </button>
                ))}
              </div>
            )}

            <div className="projects-repo-body">
              {error && (
                <div className="projects-notice" role="status">
                  <span>{error}</span>
                  <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">直接打开 GitHub ↗</a>
                </div>
              )}

              {loading && !repos.length ? (
                <p className="projects-empty">正在从 GitHub 同步 @{GITHUB_USERNAME} 的公开仓库…</p>
              ) : visibleRepos.length === 0 ? (
                <p className="projects-empty">
                  {error
                    ? '当前无法拉取实时仓库列表，上方「精选成果」仍可正常浏览。'
                    : '当前筛选条件下还没有公开仓库。切换到「包含 Fork」或稍后发布新项目后会自动出现。'}
                </p>
              ) : (
                <div className="repo-grid">
                  {visibleRepos.map(repo => (
                    <article className="repo-card" key={repo.id}>
                      <div className="repo-card-top">
                        <span className="repo-lang">{repo.language || 'TEXT / DOCS'}</span>
                        <div className="repo-badges">
                          {repo.fork && <em>FORK</em>}
                          {repo.archived && <em>ARCHIVED</em>}
                        </div>
                      </div>
                      <h3>
                        <a href={repo.html_url} target="_blank" rel="noopener noreferrer">
                          {repo.name} <span>↗</span>
                        </a>
                      </h3>
                      <p>{repo.description || '暂无仓库简介，点击进入 GitHub 查看源码与 README。'}</p>
                      <div className="repo-card-bottom">
                        <span>★ {repo.stargazers_count}</span>
                        <span>⑂ {repo.forks_count}</span>
                        <span>更新于 {formatUpdatedDate(repo.pushed_at || repo.updated_at)}</span>
                        {repo.homepage && (
                          <a className="repo-demo" href={repo.homepage} target="_blank" rel="noopener noreferrer">
                            预览 ↗
                          </a>
                        )}
                        {canEdit && (
                          <button type="button" className="repo-promote" onClick={() => promoteRepo(repo)}>
                            ＋ 收录
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </section>
  )
}

export default ProjectsPage
