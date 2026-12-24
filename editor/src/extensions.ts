import { Extension, Mark, mergeAttributes, type Editor } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import type { Node as PMNode } from '@tiptap/pm/model'

export const Latin = Mark.create({
  name: 'latin',
  parseHTML() {
    return [{ tag: 'span[data-latin]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'span',
      mergeAttributes(HTMLAttributes, { 'data-latin': 'true', class: 'latin-run' }),
      0,
    ]
  },
})

export interface SearchMatch {
  from: number
  to: number
}

interface SearchMeta {
  matches: SearchMatch[]
  current: number
}

export const searchKey = new PluginKey<DecorationSet>('incungSearch')

function buildDecorations(doc: PMNode, meta: SearchMeta): DecorationSet {
  const { matches, current } = meta
  if (!matches.length) return DecorationSet.empty
  return DecorationSet.create(
    doc,
    matches.map((m, i) =>
      Decoration.inline(m.from, m.to, {
        class: i === current ? 'search-hit search-current' : 'search-hit',
      }),
    ),
  )
}

export const SearchHighlight = Extension.create({
  name: 'incungSearchHighlight',
  addProseMirrorPlugins() {
    return [
      new Plugin<DecorationSet>({
        key: searchKey,
        state: {
          init: () => DecorationSet.empty,
          apply(tr, set) {
            const meta = tr.getMeta(searchKey) as SearchMeta | undefined
            if (meta) return buildDecorations(tr.doc, meta)
            if (tr.docChanged) return set.map(tr.mapping, tr.doc)
            return set
          },
        },
        props: {
          decorations(state) {
            return searchKey.getState(state)
          },
        },
      }),
    ]
  },
})

export function setSearchDecorations(editor: Editor, matches: SearchMatch[], current: number) {
  const tr = editor.state.tr
    .setMeta(searchKey, { matches, current } satisfies SearchMeta)
    .setMeta('addToHistory', false)
  editor.view.dispatch(tr)
}

export function findMatches(doc: PMNode, term: string): SearchMatch[] {
  if (!term) return []
  const needle = term.toLowerCase()
  const out: SearchMatch[] = []
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true
    let text = ''
    const positions: number[] = []
    node.forEach((child, offset) => {
      if (child.isText && child.text) {
        const base = pos + 1 + offset
        for (let i = 0; i < child.text.length; i++) {
          text += child.text[i]
          positions.push(base + i)
        }
      } else if (child.type.name === 'hardBreak') {
        text += '\n'
        positions.push(pos + 1 + offset)
      }
    })
    const hay = text.toLowerCase()
    let idx = hay.indexOf(needle)
    while (idx !== -1) {
      out.push({
        from: positions[idx],
        to: positions[idx + needle.length - 1] + 1,
      })
      idx = hay.indexOf(needle, idx + needle.length)
    }
    return false
  })
  return out
}
