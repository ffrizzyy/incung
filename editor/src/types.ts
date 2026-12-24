import type { JSONContent } from '@tiptap/core'

export interface DocRecord {
  id: string
  title: string
  content: JSONContent
  createdAt: number
  updatedAt: number
}

export interface StoreShape {
  version: 1
  activeId: string
  docs: DocRecord[]
}

export type SaveState = 'saved' | 'saving' | 'error'
export type Mode = 'edit' | 'source'
export type Theme = 'light' | 'dark'
