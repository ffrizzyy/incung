import type { JSONContent } from '@tiptap/core'

export function plainTextFromContent(node?: JSONContent): string {
  if (!node) return ''
  if (node.type === 'text') return node.text || ''
  if (node.type === 'hardBreak') return '\n'
  const kids = (node.content || []).map(plainTextFromContent)
  if (node.type === 'doc') return kids.filter(Boolean).join('\n\n')
  if (node.type === 'paragraph' || node.type === 'heading') return kids.join('')
  if (node.type === 'listItem' || node.type === 'bulletList' || node.type === 'orderedList') {
    return kids.filter(Boolean).join('\n')
  }
  return kids.join('')
}

export function countStats(text: string): { words: number; chars: number } {
  const trimmed = text.trim()
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    chars: text.replace(/\r?\n/g, '').length,
  }
}

export function docFromSourceText(source: string): JSONContent {
  const lines = source
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0)
  const content: JSONContent[] = lines.map((line) => ({
    type: 'paragraph',
    content: [{ type: 'text', text: line }],
  }))
  return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] }
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function htmlFromPlainText(source: string): string {
  const lines = source
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  if (!lines.length) return '<p></p>'
  return lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('')
}
