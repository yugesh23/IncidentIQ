import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = []
  // Match **bold**, `code`, or *italic* safely without dangerouslySetInnerHTML
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const token = match[0]
    if (token.startsWith('**') && token.endsWith('**')) {
      tokens.push(
        <strong key={match.index} className="font-semibold text-[#182824]">
          {token.slice(2, -2)}
        </strong>,
      )
    } else if (token.startsWith('`') && token.endsWith('`')) {
      tokens.push(
        <code
          key={match.index}
          className="rounded bg-[#F6F8F7] border border-[#DDE5E0] px-1 py-0.5 font-mono text-[11px] text-[#356859]"
        >
          {token.slice(1, -1)}
        </code>,
      )
    } else if (token.startsWith('*') && token.endsWith('*')) {
      tokens.push(
        <em key={match.index} className="italic">
          {token.slice(1, -1)}
        </em>,
      )
    }
    lastIndex = match.index + token.length
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex))
  }
  return tokens
}

export function MarkdownRenderer({
  content,
  className,
}: {
  content: string
  className?: string
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      i += 1
      blocks.push(
        <pre
          key={`code-${i}`}
          className="overflow-x-auto rounded-[8px] border border-[#DDE5E0] bg-[#F6F8F7] p-3 font-mono text-[11.5px] text-[#182824]"
        >
          <code>{codeLines.join('\n')}</code>
        </pre>,
      )
      continue
    }

    // Horizontal rule
    if (/^---+$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="border-[#DDE5E0] my-2" />)
      i += 1
      continue
    }

    // Headings (# to ####)
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed)
    if (headingMatch) {
      const level = headingMatch[1].length
      const body = renderInline(headingMatch[2])
      if (level === 1) {
        blocks.push(
          <h2 key={`h-${i}`} className="font-display text-base font-bold text-[#182824] pt-2">
            {body}
          </h2>,
        )
      } else if (level === 2) {
        blocks.push(
          <h3 key={`h-${i}`} className="font-display text-sm font-bold text-[#182824] pt-2">
            {body}
          </h3>,
        )
      } else {
        blocks.push(
          <h4 key={`h-${i}`} className="font-display text-xs font-semibold uppercase tracking-wider text-[#356859] pt-1.5">
            {body}
          </h4>,
        )
      }
      i += 1
      continue
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = []
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''))
        i += 1
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="rounded-[8px] border-l-3 border-[#356859] bg-[#E3EFE9]/50 px-3.5 py-2 text-xs text-[#182824]"
        >
          {renderInline(quoteLines.join(' '))}
        </blockquote>,
      )
      continue
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''))
        i += 1
      }
      blocks.push(
        <ul key={`ul-${i}`} className="space-y-1.5 pl-4 list-disc text-xs text-[#182824] leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>,
      )
      continue
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''))
        i += 1
      }
      blocks.push(
        <ol key={`ol-${i}`} className="space-y-1.5 pl-4 list-decimal text-xs text-[#182824] leading-relaxed">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>,
      )
      continue
    }

    // Paragraph
    const paraLines: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4}\s+|[-*]\s+|\d+\.\s+|>\s?|```|---+$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim())
      i += 1
    }
    blocks.push(
      <p key={`p-${i}`} className="text-xs text-[#566760] leading-relaxed">
        {renderInline(paraLines.join(' '))}
      </p>,
    )
  }

  return <div className={cn('space-y-2.5', className)}>{blocks}</div>
}
