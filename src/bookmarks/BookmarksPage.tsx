import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, CSSProperties, FormEvent } from 'react'
import { useAuth } from '../lib/AuthContext'
import { isMissingTableError, supabase } from '../lib/supabase'
import {
  BOOKMARK_CATEGORIES,
  DEFAULT_BOOKMARKS,
  type BookmarkCategoryId,
  type BookmarkItem,
} from './data'
import './bookmarks.css'

type BookmarkDraft = {
  id?: string
  name: string
  url: string
  description: string
  category: BookmarkCategoryId
  tagsText: string
  pinned: boolean
}

const emptyDraft = (): BookmarkDraft => ({
  name: '',
  url: '',
  description: '',
  category: 'dev',
  tagsText: '',
  pinned: false,
})

function getHostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

function normalizeUrl(raw: string) {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function isValidCategory(value: unknown): value is BookmarkCategoryId {
  return BOOKMARK_CATEGORIES.some(item => item.id === value)
}

function BookmarksPage() {
  const { isOwner } = useAuth()
  const [dbReady, setDbReady] = useState(false)
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([])
  const [loading, setLoading] = useState(Boolean(supabase))
  const [busy, setBusy] = useState(false)
  const [category, setCategory] = useState<'all' | BookmarkCategoryId>('all')
  const [query, setQuery] = useState('')
  const [draft, setDraft] = useState<BookmarkDraft | null>(null)
  const [notice, setNotice] = useState('')

  const importInputRef = useRef<HTMLInputElement>(null)
  const canEdit = isOwner && dbReady

  const loadFromCloud = useCallback(async () => {
    if (!supabase) {
      setDbReady(false)
      setBookmarks(DEFAULT_BOOKMARKS)
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('site_bookmarks')
      .select('*')
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      if (isMissingTableError(error)) {
        setDbReady(false)
        setBookmarks(DEFAULT_BOOKMARKS)
      } else {
        setDbReady(true)
        setNotice(`读取失败：${error.message}`)
      }
    } else {
      setDbReady(true)
      setBookmarks((data ?? []) as BookmarkItem[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadFromCloud()
  }, [loadFromCloud])

  useEffect(() => {
    if (!isOwner) setDraft(null)
  }, [isOwner])

  const categoryMap = useMemo(
    () =>
      Object.fromEntries(BOOKMARK_CATEGORIES.map(item => [item.id, item])) as Record<
        BookmarkCategoryId,
        (typeof BOOKMARK_CATEGORIES)[number]
      >,
    [],
  )

  const filtered = useMemo(() => {
    const keyword = query.trim().toLowerCase()
    return bookmarks.filter(item => {
      if (category !== 'all' && item.category !== category) return false
      if (!keyword) return true
      return (
        item.name.toLowerCase().includes(keyword) ||
        item.description.toLowerCase().includes(keyword) ||
        item.url.toLowerCase().includes(keyword) ||
        item.tags.some(tag => tag.toLowerCase().includes(keyword))
      )
    })
  }, [bookmarks, category, query])

  const pinnedList = useMemo(() => bookmarks.filter(item => item.pinned), [bookmarks])

  function openEditor(item?: BookmarkItem) {
    if (!canEdit) return
    if (item) {
      setDraft({
        id: item.id,
        name: item.name,
        url: item.url,
        description: item.description,
        category: item.category,
        tagsText: item.tags.join(' '),
        pinned: Boolean(item.pinned),
      })
    } else {
      setDraft({ ...emptyDraft(), category: category === 'all' ? 'dev' : category })
    }
  }

  async function saveDraft(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || !canEdit || !supabase) return
    const cleanName = draft.name.trim()
    const cleanUrl = normalizeUrl(draft.url)
    if (!cleanName || !cleanUrl) {
      setNotice('请填写网站名称与有效网址。')
      return
    }
    const tags = draft.tagsText
      .split(/[,，、\s]+/)
      .map(tag => tag.trim())
      .filter(Boolean)
      .slice(0, 5)
    const payload = {
      name: cleanName,
      url: cleanUrl,
      description: draft.description.trim() || '常用网站收藏。',
      category: draft.category,
      tags: tags.length ? tags : [categoryMap[draft.category].label],
      pinned: draft.pinned,
    }

    setBusy(true)
    const result = draft.id
      ? await supabase.from('site_bookmarks').update(payload).eq('id', draft.id)
      : await supabase.from('site_bookmarks').insert(payload)
    setBusy(false)

    if (result.error) {
      setNotice(`保存失败：${result.error.message}`)
      return
    }
    setDraft(null)
    setNotice(draft.id ? `已更新「${cleanName}」。` : `已添加「${cleanName}」。`)
    await loadFromCloud()
  }

  async function togglePin(item: BookmarkItem) {
    if (!canEdit || !supabase) return
    const nextPinned = !item.pinned
    setBusy(true)
    const { error } = await supabase.from('site_bookmarks').update({ pinned: nextPinned }).eq('id', item.id)
    setBusy(false)
    if (error) {
      setNotice(`更新置顶失败：${error.message}`)
      return
    }
    setBookmarks(prev => prev.map(entry => (entry.id === item.id ? { ...entry, pinned: nextPinned } : entry)))
  }

  async function deleteBookmark(item: BookmarkItem) {
    if (!canEdit || !supabase) return
    if (!window.confirm(`确定删除「${item.name}」吗？`)) return

    setBusy(true)
    const { error } = await supabase.from('site_bookmarks').delete().eq('id', item.id)
    setBusy(false)
    if (error) {
      setNotice(`删除失败：${error.message}`)
      return
    }
    setBookmarks(prev => prev.filter(entry => entry.id !== item.id))
    if (draft?.id === item.id) setDraft(null)
    setNotice(`已删除「${item.name}」。`)
  }

  async function seedCloudBookmarks() {
    if (!canEdit || !supabase) return
    setBusy(true)
    const rows = DEFAULT_BOOKMARKS.map(({ id: _ignored, isCustom: _c, ...rest }) => rest)
    const { error } = await supabase.from('site_bookmarks').insert(rows)
    setBusy(false)
    if (error) {
      setNotice(`导入失败：${error.message}`)
      return
    }
    setNotice('已导入默认常用网站。')
    await loadFromCloud()
  }

  function exportJson() {
    const clean = bookmarks.map(({ id: _id, isCustom: _c, ...rest }) => rest)
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'nicknameqaq-bookmarks.json'
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !canEdit || !supabase) return
    const client = supabase
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '[]'))
        if (!Array.isArray(parsed)) throw new Error('格式需为 JSON 数组')
        const validRows = parsed
          .filter(item => item && typeof item.name === 'string' && typeof item.url === 'string')
          .map(item => ({
            name: String(item.name).trim(),
            url: normalizeUrl(String(item.url)),
            description: typeof item.description === 'string' ? item.description.trim() : '常用网站收藏。',
            category: isValidCategory(item.category) ? item.category : ('dev' as BookmarkCategoryId),
            tags: Array.isArray(item.tags) ? item.tags.map(String).slice(0, 5) : ['导入'],
            pinned: Boolean(item.pinned),
          }))
          .filter(item => item.name && item.url)

        if (!validRows.length) {
          setNotice('未识别到有效记录。')
          return
        }

        setBusy(true)
        const { error } = await client.from('site_bookmarks').insert(validRows)
        setBusy(false)
        if (error) {
          setNotice(`导入失败：${error.message}`)
          return
        }
        await loadFromCloud()
        setNotice(`已导入 ${validRows.length} 个网站。`)
      } catch (err) {
        setNotice(`导入失败：${err instanceof Error ? err.message : 'JSON 解析错误'}`)
      }
    }
    reader.readAsText(file)
  }

  return (
    <section className="bookmarks-page" aria-labelledby="bookmarks-title">
      <div className="shell bookmarks-shell">
        <header className="bookmarks-hero">
          <h1 id="bookmarks-title">收藏夹<em>.</em></h1>
        </header>

        {isOwner && !dbReady && (
          <div className="bookmarks-alert" role="status">
            <span>数据库表尚未初始化，请在 Supabase SQL Editor 中执行 supabase/database.sql 后刷新。</span>
          </div>
        )}

        {notice && (
          <div className="bookmarks-alert" role="status">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="关闭提示">×</button>
          </div>
        )}

        {pinnedList.length > 0 && (
          <section className="bookmarks-pinned" aria-label="置顶速达">
            <span className="bookmarks-pinned-label">常用</span>
            <div className="bookmarks-pinned-list">
              {pinnedList.map(item => (
                <a key={item.id} href={item.url} target="_blank" rel="noopener noreferrer">
                  <strong>{item.name}</strong>
                  <span>↗</span>
                </a>
              ))}
            </div>
          </section>
        )}

        <div className="bookmarks-panel">
          <div className="bookmarks-toolbar">
            <div className="bookmarks-search-wrap">
              <input
                id="bookmark-search"
                type="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                placeholder="搜索站点、标签…"
                aria-label="搜索收藏网站"
              />
            </div>
            {canEdit && (
              <div className="bookmarks-toolbar-actions">
                <button
                  type="button"
                  className="bookmarks-primary"
                  onClick={() => (draft ? setDraft(null) : openEditor())}
                  disabled={busy}
                >
                  {draft ? '收起' : '＋ 添加'}
                </button>
                <button
                  type="button"
                  className="bookmarks-ghost"
                  onClick={() => importInputRef.current?.click()}
                  disabled={busy}
                >
                  导入
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  hidden
                />
                <button type="button" className="bookmarks-ghost" onClick={exportJson}>
                  导出
                </button>
              </div>
            )}
          </div>

          {draft && canEdit && (
            <form className="bookmarks-editor" onSubmit={saveDraft}>
              <div className="bookmarks-editor-head">
                <strong>{draft.id ? '编辑网站' : '添加网站'}</strong>
                <button type="button" onClick={() => setDraft(null)} aria-label="关闭表单">×</button>
              </div>
              <div className="bookmarks-editor-grid">
                <label>
                  名称
                  <input
                    value={draft.name}
                    onChange={event => setDraft({ ...draft, name: event.target.value })}
                    placeholder="例如：飞书文档"
                    maxLength={60}
                    required
                  />
                </label>
                <label>
                  网址
                  <input
                    value={draft.url}
                    onChange={event => setDraft({ ...draft, url: event.target.value })}
                    placeholder="https://..."
                    required
                  />
                </label>
                <label>
                  分类
                  <select
                    value={draft.category}
                    onChange={event => setDraft({ ...draft, category: event.target.value as BookmarkCategoryId })}
                  >
                    {BOOKMARK_CATEGORIES.map(item => (
                      <option key={item.id} value={item.id}>{item.label}</option>
                    ))}
                  </select>
                </label>
                <label>
                  标签（空格或逗号分隔）
                  <input
                    value={draft.tagsText}
                    onChange={event => setDraft({ ...draft, tagsText: event.target.value })}
                    placeholder="笔记 协作"
                    maxLength={60}
                  />
                </label>
                <label className="bookmarks-editor-wide">
                  简介
                  <input
                    value={draft.description}
                    onChange={event => setDraft({ ...draft, description: event.target.value })}
                    placeholder="一句话描述用途…"
                    maxLength={120}
                  />
                </label>
              </div>
              <div className="bookmarks-editor-footer">
                <label className="bookmarks-checkbox">
                  <input
                    type="checkbox"
                    checked={draft.pinned}
                    onChange={event => setDraft({ ...draft, pinned: event.target.checked })}
                  />
                  <span>置顶到「常用」</span>
                </label>
                <button type="submit" className="bookmarks-primary" disabled={busy}>
                  保存
                </button>
              </div>
            </form>
          )}

          <div className="bookmarks-tabs" role="tablist" aria-label="收藏夹分类">
            <button
              type="button"
              role="tab"
              aria-selected={category === 'all'}
              className={category === 'all' ? 'is-active' : ''}
              onClick={() => setCategory('all')}
            >
              全部 <span>{bookmarks.length}</span>
            </button>
            {BOOKMARK_CATEGORIES.map(cat => {
              const count = bookmarks.filter(item => item.category === cat.id).length
              return (
                <button
                  type="button"
                  role="tab"
                  key={cat.id}
                  aria-selected={category === cat.id}
                  className={category === cat.id ? 'is-active' : ''}
                  onClick={() => setCategory(cat.id)}
                >
                  <i style={{ background: cat.accent }} aria-hidden="true" />
                  {cat.label}
                  <span>{count}</span>
                </button>
              )
            })}
          </div>

          <div className="bookmarks-body">
            {loading ? (
              <p className="bookmarks-empty">加载中…</p>
            ) : filtered.length === 0 ? (
              <div className="bookmarks-empty">
                <p>{bookmarks.length === 0 ? '暂无收藏' : '没有匹配结果'}</p>
                {bookmarks.length === 0 && canEdit && (
                  <button type="button" className="bookmarks-primary" onClick={() => void seedCloudBookmarks()} disabled={busy}>
                    导入默认数据
                  </button>
                )}
              </div>
            ) : (
              <div className="bookmarks-grid">
                {filtered.map(item => {
                  const cat = categoryMap[item.category] ?? BOOKMARK_CATEGORIES[0]
                  return (
                    <article
                      className="bookmark-card"
                      key={item.id}
                      style={{ '--bm-accent': cat.accent, '--bm-bg': cat.bg } as CSSProperties}
                    >
                      <div className="bookmark-card-top">
                        <span className="bookmark-cat-badge">{cat.label}</span>
                        {canEdit && (
                          <div className="bookmark-card-meta">
                            <button
                              type="button"
                              className={`bookmark-op${item.pinned ? ' is-pinned' : ''}`}
                              onClick={() => void togglePin(item)}
                              title={item.pinned ? '取消置顶' : '置顶'}
                            >
                              {item.pinned ? '★' : '☆'}
                            </button>
                            <button type="button" className="bookmark-op" onClick={() => openEditor(item)}>
                              编辑
                            </button>
                            <button
                              type="button"
                              className="bookmark-op is-danger"
                              onClick={() => void deleteBookmark(item)}
                              disabled={busy}
                            >
                              删除
                            </button>
                          </div>
                        )}
                      </div>

                      <a className="bookmark-link" href={item.url} target="_blank" rel="noopener noreferrer">
                        <div className="bookmark-title-row">
                          <h3>{item.name}</h3>
                          <span className="bookmark-arrow" aria-hidden="true">↗</span>
                        </div>
                        <small className="bookmark-host">{getHostname(item.url)}</small>
                        <p>{item.description}</p>
                        <div className="bookmark-tags">
                          {item.tags.map(tag => (
                            <span key={tag}>{tag}</span>
                          ))}
                        </div>
                      </a>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default BookmarksPage
