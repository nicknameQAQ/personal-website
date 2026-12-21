import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { useAuth } from '../lib/AuthContext'
import { isMissingTableError, supabase } from '../lib/supabase'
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

type SnapshotRow = {
  profile: GitHubProfile | null
  repos: GitHubRepo[] | null
  synced_at: string | null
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

function formatUpdatedDate(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')}`
}

function formatSyncTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mi = String(date.getMinutes()).padStart(2, '0')
  return `${mm}.${dd} ${hh}:${mi}`
}

function ProjectsPage() {
  const { isOwner } = useAuth()
  const [dbReady, setDbReady] = useState(false)
  const [snapshotTableReady, setSnapshotTableReady] = useState(false)
  const [works, setWorks] = useState<FeaturedWork[]>([])
  const [worksLoading, setWorksLoading] = useState(Boolean(supabase))
  const [draft, setDraft] = useState<WorkDraft | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const [profile, setProfile] = useState<GitHubProfile | null>(null)
  const [repos, setRepos] = useState<GitHubRepo[]>([])
  const [syncedAt, setSyncedAt] = useState<string | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [syncingLive, setSyncingLive] = useState(false)
  const [language, setLanguage] = useState('ALL')
  const [sortBy, setSortBy] = useState<SortKey>('updated')
  const [showForks, setShowForks] = useState(false)

  const canEdit = isOwner && dbReady

  const loadWorks = useCallback(async () => {
    if (!supabase) {
      setDbReady(false)
      setWorks(FEATURED_WORKS)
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
        setDbReady(false)
        setWorks(FEATURED_WORKS)
      } else {
        setDbReady(true)
        setNotice(`读取作品失败：${queryError.message}`)
      }
    } else {
      setDbReady(true)
      setWorks(((data ?? []) as WorkRow[]).map(fromRow))
    }
    setWorksLoading(false)
  }, [])

  const loadSnapshot = useCallback(async () => {
    if (!supabase) {
      setSnapshotTableReady(false)
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: snapError } = await supabase
      .from('github_snapshot')
      .select('profile, repos, synced_at')
      .eq('username', GITHUB_USERNAME)
      .maybeSingle()

    if (snapError) {
      if (isMissingTableError(snapError)) {
        setSnapshotTableReady(false)
      } else {
        setSnapshotTableReady(true)
        setNotice(`读取 GitHub 快照失败：${snapError.message}`)
      }
    } else {
      setSnapshotTableReady(true)
      const row = data as SnapshotRow | null
      setProfile(row?.profile && Object.keys(row.profile).length ? row.profile : null)
      setRepos(Array.isArray(row?.repos) ? row.repos : [])
      setSyncedAt(row?.synced_at ?? null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadWorks()
    void loadSnapshot()
  }, [loadWorks, loadSnapshot])

  useEffect(() => {
    if (!isOwner) setDraft(null)
  }, [isOwner])

  async function manualSyncFromBrowser() {
    if (!isOwner || !snapshotTableReady || !supabase) return
    setSyncingLive(true)
    setNotice('')
    try {
      const headers = { Accept: 'application/vnd.github+json' }
      const [userRes, reposRes] = await Promise.all([
        fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, { headers }),
        fetch(`https://api.github.com/users/${GITHUB_USERNAME}/repos?type=owner&sort=updated&per_page=50`, { headers }),
      ])
      if (!userRes.ok || !reposRes.ok) {
        const status = !reposRes.ok ? reposRes.status : userRes.status
        throw new Error(status === 403 ? '当前 IP 触发 GitHub 限流，请在 GitHub Actions 页面手动运行定时工作流。' : `HTTP ${status}`)
      }
      const rawProfile = (await userRes.json()) as GitHubProfile
      const rawRepos = (await reposRes.json()) as GitHubRepo[]
      const nextProfile: GitHubProfile = {
        login: rawProfile.login,
        name: rawProfile.name ?? null,
        bio: rawProfile.bio ?? null,
        public_repos: Number(rawProfile.public_repos ?? 0),
        followers: Number(rawProfile.followers ?? 0),
        following: Number(rawProfile.following ?? 0),
        html_url: rawProfile.html_url,
      }
      const nextRepos: GitHubRepo[] = (Array.isArray(rawRepos) ? rawRepos : []).map(repo => ({
        id: repo.id,
        name: repo.name,
        full_name: repo.full_name,
        description: repo.description ?? null,
        html_url: repo.html_url,
        homepage: repo.homepage || null,
        language: repo.language ?? null,
        stargazers_count: Number(repo.stargazers_count ?? 0),
        forks_count: Number(repo.forks_count ?? 0),
        fork: Boolean(repo.fork),
        archived: Boolean(repo.archived),
        topics: Array.isArray(repo.topics) ? repo.topics : [],
        pushed_at: repo.pushed_at ?? repo.updated_at,
        updated_at: repo.updated_at,
      }))
      const now = new Date().toISOString()
      const { error: upsertError } = await supabase
        .from('github_snapshot')
        .upsert({ username: GITHUB_USERNAME, profile: nextProfile, repos: nextRepos, synced_at: now }, { onConflict: 'username' })

      if (upsertError) throw new Error(upsertError.message)
      setProfile(nextProfile)
      setRepos(nextRepos)
      setSyncedAt(now)
      setNotice(`已同步 ${nextRepos.length} 个公开仓库到云端快照。`)
    } catch (err) {
      setNotice(`同步失败：${err instanceof Error ? err.message : '网络异常'}`)
    } finally {
      setSyncingLive(false)
    }
  }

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

  function openEditor(work: FeaturedWork) {
    if (!canEdit) return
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
  }

  function promoteRepo(repo: GitHubRepo) {
    if (!canEdit) return
    const topics = [repo.language, ...(repo.topics ?? [])].filter((item): item is string => Boolean(item))
    setDraft({
      title: repo.name,
      subtitle: repo.fork ? 'FORKED EXPERIMENT' : 'GITHUB REPOSITORY',
      kind: repo.fork ? 'contribution' : 'project',
      status: repo.archived ? '已归档' : '持续维护',
      summary: repo.description || `来自 GitHub 仓库 ${repo.full_name}。`,
      highlightsText: `Stars：${repo.stargazers_count} · Forks：${repo.forks_count}`,
      stackText: Array.from(new Set(topics)).slice(0, 6).join(', '),
      repoUrl: repo.html_url,
      demoUrl: repo.homepage ?? '',
      year: String(new Date(repo.pushed_at || repo.updated_at).getFullYear()),
    })
    document.getElementById('featured-works-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || !canEdit || !supabase) return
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
      summary: draft.summary.trim() || '点击仓库查看详情。',
      highlights,
      stack: stack.length ? stack : ['GitHub'],
      repo_url: repoUrl,
      demo_url: draft.demoUrl.trim() || null,
      year: draft.year.trim() || String(new Date().getFullYear()),
    }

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
    setNotice(draft.id ? `已更新「${title}」。` : `已收录「${title}」。`)
    await loadWorks()
  }

  async function deleteWork(work: FeaturedWork) {
    if (!canEdit || !supabase) return
    if (!window.confirm(`确定删除「${work.title}」吗？`)) return

    setBusy(true)
    const { error: delError } = await supabase.from('site_projects').delete().eq('id', work.id)
    setBusy(false)
    if (delError) {
      setNotice(`删除失败：${delError.message}`)
      return
    }
    setWorks(prev => prev.filter(item => item.id !== work.id))
    if (draft?.id === work.id) setDraft(null)
    setNotice(`已删除「${work.title}」。`)
  }

  async function seedCloudWorks() {
    if (!canEdit || !supabase) return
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
      setNotice(`导入失败：${insertError.message}`)
      return
    }
    setNotice('已导入默认精选成果。')
    await loadWorks()
  }

  return (
    <section className="projects-page" aria-labelledby="projects-title">
      <div className="shell projects-shell">
        <header className="projects-hero">
          <h1 id="projects-title">作品集<em>.</em></h1>
          <div className="projects-hero-actions">
            <a href={GITHUB_PROFILE_URL} target="_blank" rel="noopener noreferrer">@{GITHUB_USERNAME} ↗</a>
            <button type="button" onClick={() => void loadSnapshot()} disabled={loading}>
              {loading ? '读取中…' : '刷新 ↻'}
            </button>
          </div>
        </header>

        {isOwner && (!dbReady || !snapshotTableReady) && (
          <div className="projects-alert" role="status">
            <span>请先在 Supabase SQL Editor 中执行最新的 supabase/database.sql 后刷新页面。</span>
          </div>
        )}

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
          {syncedAt && <span className="projects-sync-time">快照更新于 {formatSyncTime(syncedAt)}</span>}
        </section>

        <section className="projects-section" aria-labelledby="featured-works-title">
          <div className="projects-section-heading">
            <h2 id="featured-works-title">精选成果</h2>
          </div>

          {draft && canEdit && (
            <form className="projects-editor" onSubmit={saveDraft}>
              <div className="projects-editor-head">
                <strong>{draft.id ? '编辑精选成果' : '收录到精选成果'}</strong>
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
                  状态 / 年份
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
                  仓库链接
                  <input
                    value={draft.repoUrl}
                    onChange={event => setDraft({ ...draft, repoUrl: event.target.value })}
                    placeholder="https://github.com/..."
                    required
                  />
                </label>
                <label>
                  在线演示（可选）
                  <input
                    value={draft.demoUrl}
                    onChange={event => setDraft({ ...draft, demoUrl: event.target.value })}
                    placeholder="https://... 或 #/"
                  />
                </label>
                <label>
                  技术栈（逗号分隔）
                  <input
                    value={draft.stackText}
                    onChange={event => setDraft({ ...draft, stackText: event.target.value })}
                    placeholder="React, TypeScript, Vite"
                  />
                </label>
                <label className="projects-editor-wide">
                  项目简介
                  <textarea
                    rows={3}
                    value={draft.summary}
                    onChange={event => setDraft({ ...draft, summary: event.target.value })}
                    placeholder="简述核心功能…"
                  />
                </label>
                <label className="projects-editor-wide">
                  核心亮点（每行一条）
                  <textarea
                    rows={3}
                    value={draft.highlightsText}
                    onChange={event => setDraft({ ...draft, highlightsText: event.target.value })}
                  />
                </label>
              </div>
              <div className="projects-editor-footer">
                <button type="submit" className="projects-add-btn" disabled={busy}>
                  保存
                </button>
              </div>
            </form>
          )}

          {worksLoading ? (
            <p className="projects-empty">加载中…</p>
          ) : works.length === 0 ? (
            <div className="projects-empty">
              <p>暂无精选成果</p>
              {canEdit && (
                <button type="button" className="projects-add-btn" onClick={() => void seedCloudWorks()} disabled={busy}>
                  导入默认数据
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
                {isOwner && snapshotTableReady && (
                  <button
                    type="button"
                    className="projects-toggle"
                    onClick={() => void manualSyncFromBrowser()}
                    disabled={syncingLive}
                    title="由当前浏览器拉取 GitHub 并覆盖云端快照"
                  >
                    {syncingLive ? '同步中…' : '立即同步'}
                  </button>
                )}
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
              {loading && !repos.length ? (
                <p className="projects-empty">加载中…</p>
              ) : visibleRepos.length === 0 ? (
                <div className="projects-empty">
                  <p>{syncedAt ? '当前筛选下暂无仓库' : '云端快照尚未生成，等待 GitHub Actions 定时同步。'}</p>
                  {!syncedAt && isOwner && snapshotTableReady && (
                    <button
                      type="button"
                      className="projects-add-btn"
                      onClick={() => void manualSyncFromBrowser()}
                      disabled={syncingLive}
                    >
                      {syncingLive ? '同步中…' : '尝试立即同步一次'}
                    </button>
                  )}
                </div>
              ) : (
                <div className="repo-grid">
                  {visibleRepos.map(repo => (
                    <article className="repo-card" key={repo.id}>
                      <div className="repo-card-top">
                        <span className="repo-lang">{repo.language || 'TEXT'}</span>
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
                      <p>{repo.description || '暂无简介'}</p>
                      <div className="repo-card-bottom">
                        <span>★ {repo.stargazers_count}</span>
                        <span>⑂ {repo.forks_count}</span>
                        <span>{formatUpdatedDate(repo.pushed_at || repo.updated_at)}</span>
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
