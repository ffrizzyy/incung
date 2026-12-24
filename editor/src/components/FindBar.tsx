import { useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { findMatches, setSearchDecorations } from '../extensions'
import { fmt, type StrKey } from '../i18n'
import { Icon } from './Icon'

interface Props {
  editor: Editor | null
  open: boolean
  onClose: () => void
  t: (k: StrKey) => string
  docRevision: number
  activeId: string
}

export function FindBar({ editor, open, onClose, t, docRevision, activeId }: Props) {
  const [term, setTerm] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [matches, setMatches] = useState<{ from: number; to: number }[]>([])
  const [current, setCurrent] = useState(-1)
  const findRef = useRef<HTMLInputElement>(null)
  const wasOpen = useRef(false)

  useEffect(() => {
    if (open && !wasOpen.current) {
      if (editor) {
        const { from, to } = editor.state.selection
        if (to > from) {
          const sel = editor.state.doc.textBetween(from, to, ' ').trim()
          if (sel && sel.length <= 80 && !sel.includes('\n')) {
            setTerm(sel)
            setCurrent(0)
          }
        }
      }
      requestAnimationFrame(() => findRef.current?.focus())
    }
    wasOpen.current = open
  }, [open, editor])

  useEffect(() => {
    if (!open || !editor) return
    const ms = findMatches(editor.state.doc, term)
    setMatches(ms)
    setCurrent((c) => {
      if (!ms.length) return -1
      if (c < 0) return 0
      return Math.min(c, ms.length - 1)
    })
  }, [open, term, docRevision, activeId, editor])

  useEffect(() => {
    if (!open || !editor) return
    setSearchDecorations(editor, matches, current)
    if (current >= 0 && matches[current]) {
      const m = matches[current]
      editor.chain().setTextSelection({ from: m.from, to: m.to }).scrollIntoView().run()
    }
  }, [matches, current, open, editor])

  useEffect(() => {
    if (!open && editor) setSearchDecorations(editor, [], -1)
  }, [open, editor])

  if (!open) return null

  const go = (delta: number) => {
    if (!matches.length) return
    setCurrent((c) => (c + delta + matches.length) % matches.length)
  }

  const replaceOne = () => {
    if (!editor || current < 0 || !matches[current]) return
    const m = matches[current]
    editor.view.dispatch(editor.state.tr.insertText(replaceText, m.from, m.to))
  }

  const replaceAll = () => {
    if (!editor || !matches.length) return
    const tr = editor.state.tr
    const sorted = [...matches].sort((a, b) => b.from - a.from)
    for (const m of sorted) tr.insertText(replaceText, m.from, m.to)
    editor.view.dispatch(tr)
    setCurrent(0)
  }

  const closeAndFocus = () => {
    onClose()
    requestAnimationFrame(() => editor?.commands.focus())
  }

  const countText = term
    ? matches.length
      ? fmt(t('countOf'), current + 1, matches.length)
      : t('noMatches')
    : ''

  return (
    <div className="findbar" role="search">
      <div className="fgroup">
        <input
          ref={findRef}
          className="finput"
          type="text"
          value={term}
          placeholder={t('findPlaceholder')}
          aria-label={t('findPlaceholder')}
          onChange={(e) => {
            setTerm(e.target.value)
            setCurrent(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              go(e.shiftKey ? -1 : 1)
            } else if (e.key === 'Escape') {
              e.preventDefault()
              closeAndFocus()
            }
          }}
        />
        <input
          className="finput"
          type="text"
          value={replaceText}
          placeholder={t('replacePlaceholder')}
          aria-label={t('replacePlaceholder')}
          onChange={(e) => setReplaceText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              replaceOne()
            } else if (e.key === 'Escape') {
              e.preventDefault()
              closeAndFocus()
            }
          }}
        />
      </div>

      <span className="fcount" aria-live="polite">
        {countText}
      </span>

      <div className="fgroup">
        <button
          className="fbtn"
          type="button"
          disabled={!matches.length}
          onClick={() => go(-1)}
          aria-label={t('prevMatch')}
          title={t('prevMatch')}
        >
          <Icon name="chevronLeft" />
        </button>
        <button
          className="fbtn"
          type="button"
          disabled={!matches.length}
          onClick={() => go(1)}
          aria-label={t('nextMatch')}
          title={t('nextMatch')}
        >
          <Icon name="chevronRight" />
        </button>
      </div>

      <div className="fgroup">
        <button
          className="fbtn fbtn-text"
          type="button"
          disabled={!matches.length}
          onClick={replaceOne}
        >
          {t('replace')}
        </button>
        <button
          className="fbtn fbtn-text"
          type="button"
          disabled={!matches.length}
          onClick={replaceAll}
        >
          {t('replaceAll')}
        </button>
      </div>

      <button
        className="fbtn fbtn-close"
        type="button"
        onClick={closeAndFocus}
        aria-label={t('close')}
        title={t('close')}
      >
        <Icon name="x" />
      </button>
    </div>
  )
}
