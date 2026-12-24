import type { JSONContent } from '@tiptap/core'
import { STR, type Lang } from './i18n'
import type { DocRecord, StoreShape } from './types'

const KEY = 'incung-writer-v1'

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return 'd_' + crypto.randomUUID()
  }
  return 'd_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

export function emptyDoc(): JSONContent {
  return { type: 'doc', content: [{ type: 'paragraph' }] }
}

export function starterContent(lang: Lang): JSONContent {
  return {
    type: 'doc',
    content: [
      {
        type: 'heading',
        attrs: { level: 1 },
        content: [{ type: 'text', text: STR[lang].starterHeading, marks: [{ type: 'latin' }] }],
      },
      { type: 'paragraph', content: [{ type: 'text', text: STR[lang].starterLine1 }] },
      {
        type: 'paragraph',
        content: [{ type: 'text', text: STR[lang].starterLine2, marks: [{ type: 'latin' }] }],
      },
    ],
  }
}

export function createStarterStore(lang: Lang): StoreShape {
  const now = Date.now()
  const doc: DocRecord = {
    id: newId(),
    title: STR[lang].starterTitle,
    content: starterContent(lang),
    createdAt: now,
    updatedAt: now,
  }
  return { version: 1, activeId: doc.id, docs: [doc] }
}

function isDoc(v: unknown): v is DocRecord {
  if (!v || typeof v !== 'object') return false
  const d = v as Record<string, unknown>
  return (
    typeof d.id === 'string' &&
    typeof d.title === 'string' &&
    typeof d.content === 'object' &&
    d.content !== null &&
    typeof d.updatedAt === 'number'
  )
}

export function loadStore(): StoreShape | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const data = JSON.parse(raw) as Partial<StoreShape>
    if (!data || data.version !== 1 || !Array.isArray(data.docs)) return null
    const docs = data.docs.filter(isDoc).map((d) => ({
      ...d,
      createdAt: typeof d.createdAt === 'number' ? d.createdAt : d.updatedAt,
    }))
    if (!docs.length) return null
    const activeId = docs.some((d) => d.id === data.activeId) ? (data.activeId as string) : docs[0].id
    return { version: 1, activeId, docs }
  } catch {
    return null
  }
}

export function saveStore(store: StoreShape): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
    return true
  } catch {
    return false
  }
}
