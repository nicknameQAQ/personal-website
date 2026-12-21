import { useState, type ReactNode } from 'react'

export type HeadingItem = {
  id: string
  level: 1 | 2 | 3
  text: string
}

type Block =
  | { type: 'heading'; level: 1 | 2 | 3; text: string; id: string }
  | { type: 'code'; lang: string; code: string }
  | { type: 'callout'; kind: 'note' | 'tip' | 'warning' | 'important'; title: string; lines: string[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'list'; ordered: boolean; items: { text: string; lineIndex: number; checked?: boolean }[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' }
  | { type: 'paragraph'; lines: string[] }

const CALLOUT_LABELS: Record<'note' | 'tip' | 'warning' | 'important', string> = {
  note: 'NOTE · 备注',
  tip: 'TIP · 技巧',
  important: 'IMPORTANT · 重点',
  warning: 'WARNING · 注意',
}

function isSafeHref(href: string) {
  const trimmed = href.trim()
  return /^(https?:\/\/|#|\/)/i.test(trimmed)
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('`')) {
      nodes.push(<code key={key++} className="md-inline-code">{token.slice(1, -1)}</code>)
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key++}>{token.slice(2, -2)}</strong>)
    } else if (token.startsWith('~~')) {
      nodes.push(<del key={key++}>{token.slice(2, -2)}</del>)
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key++}>{token.slice(1, -1)}</em>)
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token)
      if (linkMatch && isSafeHref(linkMatch[2])) {
        const external = /^https?:\/\//i.test(linkMatch[2])
        nodes.push(
          <a
            key={key++}
            href={linkMatch[2]}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
          >
            {linkMatch[1]}
          </a>,
        )
      } else {
        nodes.push(token)
      }
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }
  return nodes
}

export function extractHeadings(markdown: string): HeadingItem[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const headings: HeadingItem[] = []
  let inCode = false
  let count = 0

  for (const line of lines) {
    if (/^```/.test(line.trim())) {
      inCode = !inCode
      continue
    }
    if (inCode) continue
    const match = /^(#{1,3})\s+(.+?)\s*$/.exec(line)
    if (match) {
      count += 1
      headings.push({
        id: `doc-heading-${count}`,
        level: match[1].length as 1 | 2 | 3,
        text: match[2],
      })
    }
  }
  return headings
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0
  let headingCount = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    if (/^```/.test(trimmed)) {
      const lang = trimmed.slice(3).trim()
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i])
        i += 1
      }
      if (i < lines.length) i += 1
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') })
      continue
    }

    const headingMatch = /^(#{1,3})\s+(.+?)\s*$/.exec(line)
    if (headingMatch) {
      headingCount += 1
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length as 1 | 2 | 3,
        text: headingMatch[2],
        id: `doc-heading-${headingCount}`,
      })
      i += 1
      continue
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: 'hr' })
      i += 1
      continue
    }

    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      const calloutMatch = /^\[!(NOTE|TIP|WARNING|IMPORTANT)\]\s*(.*)$/i.exec(quoteLines[0] ?? '')
      if (calloutMatch) {
        const kind = calloutMatch[1].toLowerCase() as 'note' | 'tip' | 'warning' | 'important'
        const customTitle = calloutMatch[2].trim()
        blocks.push({
          type: 'callout',
          kind,
          title: customTitle || CALLOUT_LABELS[kind],
          lines: quoteLines.slice(1).filter(Boolean),
        })
      } else {
        blocks.push({ type: 'quote', lines: quoteLines })
      }
      continue
    }

    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(lines[i + 1])
    ) {
      const splitRow = (raw: string) =>
        raw.trim().replace(/^\||\|$/g, '').split('|').map(cell => cell.trim())
      const headers = splitRow(line)
      const rows: string[][] = []
      i += 2
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i]))
        i += 1
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: { text: string; lineIndex: number; checked?: boolean }[] = []
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        const body = lines[i].trim().replace(/^[-*+]\s+/, '')
        const taskMatch = /^\[( |x|X)\]\s+(.*)$/.exec(body)
        if (taskMatch) {
          items.push({
            text: taskMatch[2],
            lineIndex: i,
            checked: taskMatch[1].toLowerCase() === 'x',
          })
        } else {
          items.push({ text: body, lineIndex: i })
        }
        i += 1
      }
      blocks.push({ type: 'list', ordered: false, items })
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: { text: string; lineIndex: number }[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push({
          text: lines[i].trim().replace(/^\d+\.\s+/, ''),
          lineIndex: i,
        })
        i += 1
      }
      blocks.push({ type: 'list', ordered: true, items })
      continue
    }

    const paragraphLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|```|>|[-*+]\s|\d+\.\s|(-{3,}|\*{3,}|_{3,})$)/.test(lines[i].trim())
    ) {
      paragraphLines.push(lines[i])
      i += 1
    }
    blocks.push({ type: 'paragraph', lines: paragraphLines })
  }

  return blocks
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="md-code-block">
      <div className="md-code-head">
        <span>{lang || 'CODE'}</span>
        <button type="button" onClick={() => void copyCode()}>
          {copied ? '已复制 ✓' : '复制'}
        </button>
      </div>
      <pre><code>{code}</code></pre>
    </div>
  )
}

export function toggleChecklistLine(markdown: string, lineIndex: number): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const target = lines[lineIndex]
  if (typeof target !== 'string') return markdown
  if (/^(\s*[-*+]\s+)\[ \](\s+)/.test(target)) {
    lines[lineIndex] = target.replace(/^(\s*[-*+]\s+)\[ \](\s+)/, '$1[x]$2')
  } else if (/^(\s*[-*+]\s+)\[[xX]\](\s+)/.test(target)) {
    lines[lineIndex] = target.replace(/^(\s*[-*+]\s+)\[[xX]\](\s+)/, '$1[ ]$2')
  }
  return lines.join('\n')
}

export function MarkdownView({
  content,
  canToggleTasks = false,
  onToggleTask,
}: {
  content: string
  canToggleTasks?: boolean
  onToggleTask?: (lineIndex: number) => void
}) {
  const blocks = parseBlocks(content)

  if (!blocks.length) {
    return <p className="md-empty">这篇文档还没有内容，点击上方「编辑文档」开始记录吧。</p>
  }

  return (
    <div className="md-body">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            if (block.level === 1) return <h2 key={index} id={block.id} className="md-h1">{renderInline(block.text)}</h2>
            if (block.level === 2) return <h3 key={index} id={block.id} className="md-h2">{renderInline(block.text)}</h3>
            return <h4 key={index} id={block.id} className="md-h3">{renderInline(block.text)}</h4>
          }
          case 'code':
            return <CodeBlock key={index} lang={block.lang} code={block.code} />
          case 'callout':
            return (
              <div key={index} className={`md-callout md-callout--${block.kind}`}>
                <strong>{block.title}</strong>
                {block.lines.map((line, i) => <p key={i}>{renderInline(line)}</p>)}
              </div>
            )
          case 'quote':
            return (
              <blockquote key={index} className="md-quote">
                {block.lines.map((line, i) => <p key={i}>{renderInline(line)}</p>)}
              </blockquote>
            )
          case 'hr':
            return <hr key={index} className="md-hr" />
          case 'table':
            return (
              <div key={index} className="md-table-wrap">
                <table className="md-table">
                  <thead>
                    <tr>{block.headers.map((head, i) => <th key={i}>{renderInline(head)}</th>)}</tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, r) => (
                      <tr key={r}>{block.headers.map((_, c) => <td key={c}>{renderInline(row[c] ?? '')}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          case 'list': {
            const hasTasks = block.items.some(item => typeof item.checked === 'boolean')
            if (block.ordered) {
              return (
                <ol key={index} className="md-list md-ol">
                  {block.items.map((item, i) => <li key={i}>{renderInline(item.text)}</li>)}
                </ol>
              )
            }
            return (
              <ul key={index} className={`md-list md-ul${hasTasks ? ' md-task-list' : ''}`}>
                {block.items.map((item, i) => (
                  <li key={i} className={item.checked ? 'is-checked' : ''}>
                    {typeof item.checked === 'boolean' ? (
                      <label className="md-task-item">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          disabled={!canToggleTasks}
                          onChange={() => onToggleTask?.(item.lineIndex)}
                        />
                        <span>{renderInline(item.text)}</span>
                      </label>
                    ) : (
                      renderInline(item.text)
                    )}
                  </li>
                ))}
              </ul>
            )
          }
          case 'paragraph':
            return (
              <p key={index} className="md-p">
                {block.lines.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {renderInline(line)}
                  </span>
                ))}
              </p>
            )
        }
      })}
    </div>
  )
}
