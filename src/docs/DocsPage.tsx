import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import OwnerAuthBar from '../lib/OwnerAuthBar'
import { isMissingTableError, supabase } from '../lib/supabase'
import { useSiteAuth } from '../lib/useSiteAuth'
import { DEFAULT_FOLDERS, EXTERNAL_DOCS_URL, INITIAL_DOCS, type StudyDoc } from './data'
import { extractHeadings, MarkdownView, toggleChecklistLine } from './markdown'
import './docs.css'

const LOCAL_DOCS_KEY = 'nq_study_docs_v1'
const LOCAL_FOLDERS_KEY = 'nq_study_folders_v1'

type EditView = 'edit' | 'split' | 'preview'

type DocDraft = {
  id: string
  title: string
  folder: string
  tagsText: string
  content: string
}

function loadLocalDocs(): StudyDoc[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_DOCS_KEY)
    if (!raw) return INITIAL_DOCS
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as StudyDoc[]
    return INITIAL_DOCS
  } catch {
    return INITIAL_DOCS
  }
}

function loadLocalFolders(): string[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_FOLDERS_KEY)
    if (!raw) return DEFAULT_FOLDERS
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && Boolean(x.trim())) : DEFAULT_FOLDERS
  } catch {
    return DEFAULT_FOLDERS
  }
}

function formatTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const mi = String(date.getMinutes()).padStart(2, '0')
  return `${date.getFullYear()}.${mm}.${dd} ${hh}:${mi}`
}

function countChars(text: string) {
  return text.replace(/\s+/g, '').length
}

function DocsPage() {
  const { isOwner } = useSiteAuth()
  const [storageMode, setStorageMode] = useState<'cloud' | 'local'>('local')
  const [docs, setDocs] = useState<StudyDoc[]>(loadLocalDocs)
  const [extraFolders, setExtraFolders] = useState<string[]>(loadLocalFolders)
  const [activeId, setActiveId] = useState<string>(() => loadLocalDocs()[0]?.id ?? '')
  const [search, setSearch] = useState('')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(Boolean(supabase))
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const [draft, setDraft] = useState<DocDraft | null>(null)
  const [editView, setEditView] = useState<EditView>('split')
  const [newFolderOpen, setNewFolderOpen] = useState(false)
  const [newFolderName, setNewFolderName] = useState('')

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const canEdit = storageMode === 'local' || isOwner

  const loadFromCloud = useCallback(async () => {
    if (!supabase) {
      setStorageMode('local')
      setLoading(false)
      return
    }
    const { data, error } = await supabase
      .from('study_docs')
      .select('*')
      .order('starred', { ascending: false })
      .order('updated_at', { ascending: false })

    if (error) {
      if (isMissingTableError(error)) {
        setStorageMode('local')
        setDocs(loadLocalDocs())
      } else {
        setStorageMode('cloud')
        setNotice(`云端读取失败：${error.message}`)
      }
    } else {
      setStorageMode('cloud')
      const rows = (data ?? []) as StudyDoc[]
      setDocs(rows)
      setActiveId(prev => (rows.some(item => item.id === prev) ? prev : (rows[0]?.id ?? '')))
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadFromCloud()
  }, [loadFromCloud])

  useEffect(() => {
    if (storageMode !== 'local') return
    try {
      window.localStorage.setItem(LOCAL_DOCS_KEY, JSON.stringify(docs))
    } catch {
      // ignore storage errors
    }
  }, [docs, storageMode])

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_FOLDERS_KEY, JSON.stringify(extraFolders))
    } catch {
      // ignore storage errors
    }
  }, [extraFolders])

  const folders = useMemo(() => {
    const set = new Set<string>([...DEFAULT_FOLDERS, ...extraFolders])
    for (const doc of docs) {
      if (doc.folder.trim()) set.add(doc.folder.trim())
    }
    return Array.from(set)
  }, [docs, extraFolders])

  const filteredDocs = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    if (!keyword) return docs
    return docs.filter(doc =>
      doc.title.toLowerCase().includes(keyword) ||
      doc.folder.toLowerCase().includes(keyword) ||
      doc.content.toLowerCase().includes(keyword) ||
      doc.tags.some(tag => tag.toLowerCase().includes(keyword)),
    )
  }, [docs, search])

  const starredDocs = useMemo(() => filteredDocs.filter(doc => doc.starred), [filteredDocs])

  const activeDoc = useMemo(
    () => docs.find(doc => doc.id === activeId) ?? docs[0] ?? null,
    [docs, activeId],
  )

  const currentContent = draft && activeDoc && draft.id === activeDoc.id ? draft.content : (activeDoc?.content ?? '')
  const headings = useMemo(() => extractHeadings(currentContent), [currentContent])

  function selectDoc(id: string) {
    if (draft && draft.id !== id) {
      if (!window.confirm('当前有未保存的编辑内容，确定切换文档并放弃修改吗？')) return
      setDraft(null)
    }
    setActiveId(id)
  }

  function startEdit(doc: StudyDoc) {
    if (!canEdit) return
    setDraft({
      id: doc.id,
      title: doc.title,
      folder: doc.folder,
      tagsText: doc.tags.join(' '),
      content: doc.content,
    })
    setEditView(window.matchMedia('(max-width: 960px)').matches ? 'edit' : 'split')
  }

  async function createDoc(targetFolder?: string, preset?: { title: string; content: string; tags?: string[] }) {
    if (!canEdit) return
    if (draft && !window.confirm('当前有未保存的编辑内容，确定新建文档并放弃当前修改吗？')) return

    const folder = targetFolder || activeDoc?.folder || folders[0] || '课程笔记'
    const now = new Date().toISOString()
    const title = preset?.title || '未命名学习文档'
    const content =
      preset?.content ??
      `> [!NOTE] 文档摘要\n> 在这里写下这篇笔记的核心目标或结论。\n\n## 核心笔记\n\n- 要点一\n- 要点二\n\n## 待办跟进\n\n- [ ] 补充示例与复盘`
    const tags = preset?.tags ?? [folder]

    if (storageMode === 'cloud' && supabase) {
      setBusy(true)
      const { data, error } = await supabase
        .from('study_docs')
        .insert({ folder, title, content, tags, starred: false, updated_at: now })
        .select('*')
        .single()
      setBusy(false)
      if (error || !data) {
        setNotice(`新建失败：${error?.message ?? '未知错误'}`)
        return
      }
      const created = data as StudyDoc
      setDocs(prev => [created, ...prev])
      setActiveId(created.id)
      startEdit(created)
      setNotice('已新建云端文档。')
      return
    }

    const created: StudyDoc = {
      id: `doc-${crypto.randomUUID()}`,
      folder,
      title,
      content,
      tags,
      starred: false,
      updated_at: now,
      created_at: now,
    }
    setDocs(prev => [created, ...prev])
    setActiveId(created.id)
    startEdit(created)
    setNotice('已新建文档，直接开始编写吧。')
  }

  const saveDraft = useCallback(async () => {
    if (!draft || !canEdit) return
    const title = draft.title.trim()
    const folder = draft.folder.trim() || '课程笔记'
    if (!title) {
      setNotice('文档标题不能为空。')
      return
    }
    const tags = draft.tagsText
      .split(/[,，、\s]+/)
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 6)
    const updated_at = new Date().toISOString()

    if (storageMode === 'cloud' && supabase) {
      setBusy(true)
      const { error } = await supabase
        .from('study_docs')
        .update({ title, folder, tags, content: draft.content, updated_at })
        .eq('id', draft.id)
      setBusy(false)
      if (error) {
        setNotice(`保存失败：${error.message}`)
        return
      }
    }

    setDocs(prev =>
      prev.map(doc =>
        doc.id === draft.id ? { ...doc, title, folder, tags, content: draft.content, updated_at } : doc,
      ),
    )
    if (!extraFolders.includes(folder) && !DEFAULT_FOLDERS.includes(folder)) {
      setExtraFolders(prev => [...prev, folder])
    }
    setDraft(null)
    setNotice('文档已保存。')
  }, [canEdit, draft, extraFolders, storageMode])

  useEffect(() => {
    if (!draft) return
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveDraft()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [draft, saveDraft])

  async function toggleStar(doc: StudyDoc) {
    if (!canEdit) return
    const nextStar = !doc.starred
    if (storageMode === 'cloud' && supabase) {
      setBusy(true)
      const { error } = await supabase
        .from('study_docs')
        .update({ starred: nextStar })
        .eq('id', doc.id)
      setBusy(false)
      if (error) {
        setNotice(`操作失败：${error.message}`)
        return
      }
    }
    setDocs(prev => prev.map(item => (item.id === doc.id ? { ...item, starred: nextStar } : item)))
  }

  async function toggleTask(doc: StudyDoc, lineIndex: number) {
    if (!canEdit) return
    const nextContent = toggleChecklistLine(doc.content, lineIndex)
    const updated_at = new Date().toISOString()
    if (storageMode === 'cloud' && supabase) {
      const { error } = await supabase
        .from('study_docs')
        .update({ content: nextContent, updated_at })
        .eq('id', doc.id)
      if (error) {
        setNotice(`更新清单失败：${error.message}`)
        return
      }
    }
    setDocs(prev => prev.map(item => (item.id === doc.id ? { ...item, content: nextContent, updated_at } : item)))
  }

  async function deleteDoc(doc: StudyDoc) {
    if (!canEdit) return
    if (!window.confirm(`确定删除文档「${doc.title}」吗？此操作无法撤销。`)) return

    if (storageMode === 'cloud' && supabase) {
      setBusy(true)
      const { error } = await supabase.from('study_docs').delete().eq('id', doc.id)
      setBusy(false)
      if (error) {
        setNotice(`删除失败：${error.message}`)
        return
      }
    }

    const remaining = docs.filter(item => item.id !== doc.id)
    setDocs(remaining)
    if (draft?.id === doc.id) setDraft(null)
    if (activeId === doc.id) setActiveId(remaining[0]?.id ?? '')
    setNotice(`已删除文档「${doc.title}」。`)
  }

  async function seedCloudDocs() {
    if (storageMode !== 'cloud' || !supabase || !isOwner) return
    setBusy(true)
    const payload = INITIAL_DOCS.map(({ id: _ignored, ...rest }) => rest)
    const { error } = await supabase.from('study_docs').insert(payload)
    setBusy(false)
    if (error) {
      setNotice(`导入示例文档失败：${error.message}`)
      return
    }
    setNotice('已将示例学习文档导入云端知识库。')
    await loadFromCloud()
  }

  function addFolder() {
    const clean = newFolderName.trim()
    if (!clean) return
    if (!folders.includes(clean)) {
      setExtraFolders(prev => [...prev, clean])
    }
    setNewFolderName('')
    setNewFolderOpen(false)
    setNotice(`目录「${clean}」已创建。`)
  }

  function insertSnippet(before: string, after = '', placeholder = '') {
    const el = textareaRef.current
    if (!draft || !el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = draft.content.slice(start, end) || placeholder
    const next = draft.content.slice(0, start) + before + selected + after + draft.content.slice(end)
    setDraft({ ...draft, content: next })
    requestAnimationFrame(() => {
      el.focus()
      const cursorStart = start + before.length
      el.setSelectionRange(cursorStart, cursorStart + selected.length)
    })
  }

  function exportMarkdown(doc: StudyDoc) {
    const blob = new Blob([`# ${doc.title}\n\n${doc.content}\n`], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${doc.title.replace(/[\\/:*?"<>|]/g, '_')}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  function handleImportFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const raw = typeof reader.result === 'string' ? reader.result : ''
      const lines = raw.replace(/\r\n/g, '\n').split('\n')
      let title = file.name.replace(/\.(md|markdown|txt)$/i, '')
      let body = raw
      if (lines[0]?.startsWith('# ')) {
        title = lines[0].replace(/^#\s+/, '').trim() || title
        body = lines.slice(1).join('\n').trimStart()
      }
      void createDoc(activeDoc?.folder, { title, content: body, tags: ['导入文档'] })
    }
    reader.readAsText(file)
  }

  function jumpToHeading(id: string) {
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const isEditingCurrent = Boolean(draft && activeDoc && draft.id === activeDoc.id)
  const charCount = countChars(currentContent)
  const readMinutes = Math.max(1, Math.ceil(charCount / 360))

  return (
    <section className="docs-page" aria-labelledby="docs-title">
      <div className="shell docs-shell">
        <header className="docs-hero">
          <h1 id="docs-title">学习文档<em>.</em></h1>
        </header>

        <OwnerAuthBar
          storageMode={storageMode}
          cloudTableHint="study_docs"
          extraAction={
            EXTERNAL_DOCS_URL ? (
              <a className="owner-bar-link" href={EXTERNAL_DOCS_URL} target="_blank" rel="noopener noreferrer">
                飞书空间 ↗
              </a>
            ) : undefined
          }
        />

        {notice && (
          <div className="docs-alert" role="status">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice('')} aria-label="关闭提示">×</button>
          </div>
        )}

        <div className="docs-workspace">
          <div className="docs-topbar">
            <div className="docs-breadcrumb">
              <strong>
                {activeDoc ? `${activeDoc.folder} / ${isEditingCurrent ? (draft?.title || '未命名文档') : activeDoc.title}` : '知识库'}
              </strong>
            </div>

            <div className="docs-topbar-actions">
              {canEdit && (
                <>
                  <button type="button" className="docs-btn-accent" onClick={() => void createDoc()} disabled={busy}>
                    ＋ 新建
                  </button>
                  <button type="button" className="docs-btn-dark" onClick={() => fileInputRef.current?.click()} disabled={busy}>
                    导入
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".md,.markdown,.txt"
                    onChange={handleImportFile}
                    hidden
                  />
                </>
              )}
              {activeDoc && !isEditingCurrent && (
                <>
                  {canEdit && (
                    <button type="button" className="docs-btn-dark" onClick={() => startEdit(activeDoc)}>
                      编辑
                    </button>
                  )}
                  <button type="button" className="docs-btn-dark" onClick={() => exportMarkdown(activeDoc)}>
                    导出
                  </button>
                </>
              )}
              {isEditingCurrent && (
                <>
                  <button type="button" className="docs-btn-accent" onClick={() => void saveDraft()} disabled={busy}>
                    保存
                  </button>
                  <button type="button" className="docs-btn-dark" onClick={() => setDraft(null)}>
                    取消
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="docs-body">
            <aside className="docs-sidebar" aria-label="知识库目录树">
              <div className="docs-search-box">
                <input
                  type="search"
                  value={search}
                  onChange={event => setSearch(event.target.value)}
                  placeholder="搜索标题、标签或正文…"
                  aria-label="搜索学习文档"
                />
              </div>

              {starredDocs.length > 0 && (
                <div className="docs-group">
                  <div className="docs-group-label">★ 置顶常用</div>
                  <ul className="docs-tree-list">
                    {starredDocs.map(doc => (
                      <li key={`star-${doc.id}`}>
                        <button
                          type="button"
                          className={doc.id === activeDoc?.id ? 'is-active' : ''}
                          onClick={() => selectDoc(doc.id)}
                        >
                          <span>{doc.title}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="docs-sidebar-head">
                <span>目录</span>
                {canEdit && (
                  <button type="button" onClick={() => setNewFolderOpen(v => !v)}>
                    {newFolderOpen ? '取消' : '＋ 目录'}
                  </button>
                )}
              </div>

              {newFolderOpen && canEdit && (
                <div className="docs-new-folder">
                  <input
                    value={newFolderName}
                    onChange={event => setNewFolderName(event.target.value)}
                    placeholder="输入新目录名…"
                    maxLength={40}
                    onKeyDown={event => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        addFolder()
                      }
                    }}
                  />
                  <button type="button" onClick={addFolder}>添加</button>
                </div>
              )}

              {folders.map(folder => {
                const items = filteredDocs.filter(doc => doc.folder === folder)
                const isClosed = Boolean(collapsed[folder])
                return (
                  <div className="docs-folder" key={folder}>
                    <div className="docs-folder-row">
                      <button
                        type="button"
                        className="docs-folder-toggle"
                        onClick={() => setCollapsed(prev => ({ ...prev, [folder]: !prev[folder] }))}
                      >
                        <span aria-hidden="true">{isClosed ? '▸' : '▾'}</span>
                        <strong>{folder}</strong>
                        <small>{items.length}</small>
                      </button>
                      {canEdit && (
                        <button
                          type="button"
                          className="docs-folder-add"
                          title={`在「${folder}」中新建文档`}
                          aria-label={`在 ${folder} 中新建文档`}
                          onClick={() => void createDoc(folder)}
                        >
                          ＋
                        </button>
                      )}
                    </div>

                    {!isClosed && (
                      <ul className="docs-tree-list">
                        {items.length === 0 ? (
                          <li className="docs-tree-empty">暂无文档</li>
                        ) : (
                          items.map(doc => (
                            <li key={doc.id}>
                              <button
                                type="button"
                                className={doc.id === activeDoc?.id ? 'is-active' : ''}
                                onClick={() => selectDoc(doc.id)}
                              >
                                <span>{doc.title}</span>
                                {doc.starred && <em aria-label="已置顶">★</em>}
                              </button>
                            </li>
                          ))
                        )}
                      </ul>
                    )}
                  </div>
                )
              })}
            </aside>

            <div className="docs-main">
              {loading ? (
                <div className="docs-empty-pane">正在同步知识库文档…</div>
              ) : !activeDoc ? (
                <div className="docs-empty-pane">
                  <p>知识库目前还没有文档。</p>
                  <div className="docs-empty-actions">
                    {canEdit && (
                      <button type="button" className="docs-primary" onClick={() => void createDoc()}>
                        ＋ 新建第一篇文档
                      </button>
                    )}
                    {storageMode === 'cloud' && isOwner && (
                      <button type="button" className="docs-outline" onClick={() => void seedCloudDocs()} disabled={busy}>
                        一键导入示例笔记
                      </button>
                    )}
                  </div>
                </div>
              ) : isEditingCurrent && draft ? (
                <div className="docs-editor-pane">
                  <div className="docs-editor-meta">
                    <input
                      className="docs-title-input"
                      value={draft.title}
                      maxLength={120}
                      onChange={event => setDraft({ ...draft, title: event.target.value })}
                      placeholder="输入文档标题…"
                    />
                    <div className="docs-meta-fields">
                      <label>
                        目录
                        <input
                          list="study-doc-folders"
                          value={draft.folder}
                          maxLength={40}
                          onChange={event => setDraft({ ...draft, folder: event.target.value })}
                        />
                        <datalist id="study-doc-folders">
                          {folders.map(folder => <option key={folder} value={folder} />)}
                        </datalist>
                      </label>
                      <label>
                        标签（空格或逗号分隔）
                        <input
                          value={draft.tagsText}
                          maxLength={80}
                          onChange={event => setDraft({ ...draft, tagsText: event.target.value })}
                          placeholder="例如：计网 复习提纲"
                        />
                      </label>
                      <div className="docs-view-switch" role="group" aria-label="编辑视图模式">
                        <button type="button" className={editView === 'edit' ? 'is-active' : ''} onClick={() => setEditView('edit')}>写作</button>
                        <button type="button" className={editView === 'split' ? 'is-active' : ''} onClick={() => setEditView('split')}>分屏</button>
                        <button type="button" className={editView === 'preview' ? 'is-active' : ''} onClick={() => setEditView('preview')}>预览</button>
                      </div>
                    </div>
                  </div>

                  <div className="docs-block-toolbar" role="toolbar" aria-label="插入内容块">
                    <button type="button" onClick={() => insertSnippet('\n## ', '\n', '二级标题')}>H2 标题</button>
                    <button type="button" onClick={() => insertSnippet('\n### ', '\n', '三级小节')}>H3 小节</button>
                    <button type="button" onClick={() => insertSnippet('**', '**', '加粗重点')}>B 加粗</button>
                    <button type="button" onClick={() => insertSnippet('`', '`', 'code')}>行内代码</button>
                    <button type="button" onClick={() => insertSnippet('\n- [ ] ', '\n', '待办事项')}>❏ 待办</button>
                    <button type="button" onClick={() => insertSnippet('\n> [!TIP] 提示标题\n> ', '\n', '这里写重点提示内容')}>提示块</button>
                    <button type="button" onClick={() => insertSnippet('\n```ts\n', '\n```\n', '// 在这里粘贴代码')}>&lt;/&gt; 代码块</button>
                    <button type="button" onClick={() => insertSnippet('\n| 列一 | 列二 |\n| --- | --- |\n| 内容 | 内容 |\n')}>表格</button>
                    <button type="button" onClick={() => insertSnippet('\n---\n')}>分割线</button>
                  </div>

                  <div className={`docs-editor-surface is-${editView}`}>
                    {editView !== 'preview' && (
                      <textarea
                        ref={textareaRef}
                        className="docs-textarea"
                        value={draft.content}
                        onChange={event => setDraft({ ...draft, content: event.target.value })}
                        placeholder="使用 Markdown 或上方快捷按钮开始编写学习笔记…"
                      />
                    )}
                    {editView !== 'edit' && (
                      <div className="docs-preview-pane">
                        <MarkdownView content={draft.content} />
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <article className="docs-sheet">
                  <div className="docs-sheet-meta">
                    <div>
                      <span className="docs-sheet-folder">{activeDoc.folder}</span>
                      <span>更新于 {formatTime(activeDoc.updated_at)}</span>
                      <span>{charCount} 字 · 约 {readMinutes} 分钟阅读</span>
                    </div>
                    <div className="docs-sheet-ops">
                      {canEdit && (
                        <>
                          <button type="button" onClick={() => void toggleStar(activeDoc)}>
                            {activeDoc.starred ? '★ 已置顶' : '☆ 置顶'}
                          </button>
                          <button type="button" className="is-danger" onClick={() => void deleteDoc(activeDoc)} disabled={busy}>
                            删除
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <h2 className="docs-sheet-title">{activeDoc.title}</h2>

                  {activeDoc.tags.length > 0 && (
                    <div className="docs-sheet-tags">
                      {activeDoc.tags.map(tag => <span key={tag}>#{tag}</span>)}
                    </div>
                  )}

                  <MarkdownView
                    content={activeDoc.content}
                    canToggleTasks={canEdit}
                    onToggleTask={lineIndex => void toggleTask(activeDoc, lineIndex)}
                  />
                </article>
              )}
            </div>

            <aside className="docs-outline-rail" aria-label="文档大纲">
              <div className="docs-outline-title">大纲</div>
              {headings.length === 0 ? (
                <p className="docs-outline-empty">暂无标题</p>
              ) : (
                <nav>
                  <ul>
                    {headings.map(heading => (
                      <li key={heading.id} className={`level-${heading.level}`}>
                        <button type="button" onClick={() => jumpToHeading(heading.id)}>
                          {heading.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </nav>
              )}
            </aside>
          </div>
        </div>
      </div>
    </section>
  )
}

export default DocsPage
