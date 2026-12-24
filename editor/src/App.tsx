import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { StarterKit } from '@tiptap/starter-kit'
import { TextAlign } from '@tiptap/extension-text-align'
import { Placeholder } from '@tiptap/extensions'
import type { JSONContent } from '@tiptap/core'
import type { Lang } from './i18n'
import { getInitialLang, makeT } from './i18n'
import type { DocRecord, Mode, SaveState, StoreShape, Theme } from './types'
import {
  createStarterStore,
  emptyDoc,
  loadStore,
  newId,
  saveStore,
} from './storage'
import { Latin, SearchHighlight } from './extensions'
import {
  countStats,
  docFromSourceText,
  htmlFromPlainText,
  plainTextFromContent,
} from './text'
import { TopBar } from './components/TopBar'
import { Toolbar } from './components/Toolbar'
import { FindBar } from './components/FindBar'
import { SyllablePanel } from './components/SyllablePanel'
import { DocumentsDialog } from './components/DocumentsDialog'
import { StatusBar } from './components/StatusBar'
import { Icon } from './components/Icon'

const ZOOMS = [75, 90, 100, 110, 125, 150]
const ZOOM_KEY = 'incung-writer-zoom'

function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem('incung-theme')
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    // storage unavailable
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function initialZoom(): number {
  try {
    const z = Number(localStorage.getItem(ZOOM_KEY))
    if (ZOOMS.includes(z)) return z
  } catch {
    // storage unavailable
  }
  return 100
}

function initialStore(lang: Lang): StoreShape {
  return loadStore() ?? createStarterStore(lang)
}

export default function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang)
  const t = useMemo(() => makeT(lang), [lang])
  const tRef = useRef(t)
  tRef.current = t
  const langRef = useRef(lang)
  langRef.current = lang

  const [theme, setTheme] = useState<Theme>(initialTheme)
  const [store, setStore] = useState<StoreShape>(() => initialStore(lang))
  const storeRef = useRef(store)
  storeRef.current = store

  const [saveState, setSaveState] = useState<SaveState>('saved')
  const [mode, setMode] = useState<Mode>('edit')
  const [sourceText, setSourceText] = useState('')
  const sourceOriginalRef = useRef('')
  const sourceRef = useRef<HTMLTextAreaElement>(null)
  const pendingCaretRef = useRef<number | null>(null)
  const applyingRef = useRef(false)
  const loadedIdRef = useRef(store.activeId)
  const focusAfterLoadRef = useRef(false)
  const [docRevision, setDocRevision] = useState(0)

  const [findOpen, setFindOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [docsOpen, setDocsOpen] = useState(false)
  const [zoom, setZoom] = useState<number>(initialZoom)

  const chromeRef = useRef<HTMLDivElement>(null)

  const activeDoc = store.docs.find((d) => d.id === store.activeId) ?? store.docs[0]

  useEffect(() => {
    try {
      localStorage.setItem('incung-theme', theme)
    } catch {
      // storage unavailable
    }
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    try {
      localStorage.setItem('incung-lang', lang)
    } catch {
      // storage unavailable
    }
    document.documentElement.lang = lang
  }, [lang])

  useEffect(() => {
    try {
      localStorage.setItem(ZOOM_KEY, String(zoom))
    } catch {
      // storage unavailable
    }
  }, [zoom])

  useEffect(() => {
    document.title = `${activeDoc.title || t('untitled')} — Incung Writer`
  }, [activeDoc.title, lang, t])

  useEffect(() => {
    setSaveState('saving')
    const timer = window.setTimeout(() => {
      const ok = saveStore(store)
      setSaveState(ok ? 'saved' : 'error')
    }, 500)
    return () => window.clearTimeout(timer)
  }, [store])

  useEffect(() => {
    const flush = () => {
      saveStore(storeRef.current)
    }
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('beforeunload', flush)
    document.addEventListener('visibilitychange', onVis)
    return () => {
      window.removeEventListener('beforeunload', flush)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  useEffect(() => {
    const el = chromeRef.current
    if (!el) return
    const setVar = () => {
      document.documentElement.style.setProperty('--chrome-h', `${el.offsetHeight}px`)
    }
    setVar()
    const ro = new ResizeObserver(setVar)
    ro.observe(el)
    window.addEventListener('resize', setVar)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', setVar)
    }
  }, [])

  const updateActiveDoc = useCallback((fn: (d: DocRecord) => DocRecord) => {
    setStore((s) => ({
      ...s,
      docs: s.docs.map((d) => (d.id === s.activeId ? fn(d) : d)),
    }))
  }, [])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        link: false,
        code: false,
        codeBlock: false,
        blockquote: false,
        horizontalRule: false,
        strike: false,
      }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Latin,
      SearchHighlight,
      Placeholder.configure({ placeholder: () => tRef.current('placeholder') }),
    ],
    content: activeDoc.content,
    editorProps: {
      attributes: {
        class: 'doc-body',
        spellcheck: 'false',
        autocapitalize: 'off',
        autocomplete: 'off',
        'aria-label': 'Document text',
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (applyingRef.current) return
      const json = ed.getJSON()
      updateActiveDoc((d) => ({ ...d, content: json, updatedAt: Date.now() }))
      setDocRevision((v) => v + 1)
    },
  })

  useEffect(() => {
    if (!editor) return
    editor.view.dom.setAttribute('aria-label', t('editorAria'))
    editor.view.dispatch(editor.state.tr)
  }, [lang, editor, t])

  useEffect(() => {
    if (!editor) return
    if (loadedIdRef.current === store.activeId) return
    const doc = storeRef.current.docs.find((d) => d.id === store.activeId)
    loadedIdRef.current = store.activeId
    if (!doc) return
    applyingRef.current = true
    editor.commands.setContent(doc.content, { emitUpdate: false })
    applyingRef.current = false
    setMode('edit')
    setSourceText('')
    setFindOpen(false)
    setDocRevision((v) => v + 1)
    if (focusAfterLoadRef.current) {
      focusAfterLoadRef.current = false
      requestAnimationFrame(() => editor.commands.focus('end'))
    }
  }, [editor, store.activeId])

  const persistNow = useCallback(() => {
    const ok = saveStore(storeRef.current)
    setSaveState(ok ? 'saved' : 'error')
  }, [])

  const handleTitle = (v: string) => {
    updateActiveDoc((d) => ({ ...d, title: v, updatedAt: Date.now() }))
  }

  const switchDoc = (id: string) => {
    setDocsOpen(false)
    if (id === storeRef.current.activeId) {
      requestAnimationFrame(() => editor?.commands.focus())
      return
    }
    persistNow()
    focusAfterLoadRef.current = true
    setStore((s) => ({ ...s, activeId: id }))
  }

  const handleNewDoc = () => {
    persistNow()
    const now = Date.now()
    const doc: DocRecord = {
      id: newId(),
      title: t('untitled'),
      content: emptyDoc(),
      createdAt: now,
      updatedAt: now,
    }
    focusAfterLoadRef.current = true
    setStore((s) => ({ ...s, activeId: doc.id, docs: [doc, ...s.docs] }))
    setDocsOpen(false)
  }

  const handleDuplicate = (id: string) => {
    setStore((s) => {
      const src = s.docs.find((d) => d.id === id)
      if (!src) return s
      const now = Date.now()
      const copy: DocRecord = {
        id: newId(),
        title: `${src.title || t('untitled')} (${t('copySuffix')})`,
        content: JSON.parse(JSON.stringify(src.content)) as JSONContent,
        createdAt: now,
        updatedAt: now,
      }
      return { ...s, docs: [copy, ...s.docs] }
    })
  }

  const handleDelete = (id: string) => {
    persistNow()
    setStore((s) => {
      const remaining = s.docs.filter((d) => d.id !== id)
      if (!remaining.length) {
        const now = Date.now()
        const doc: DocRecord = {
          id: newId(),
          title: t('untitled'),
          content: emptyDoc(),
          createdAt: now,
          updatedAt: now,
        }
        focusAfterLoadRef.current = true
        return { version: 1, activeId: doc.id, docs: [doc] }
      }
      let activeId = s.activeId
      if (activeId === id) {
        const next = [...remaining].sort((a, b) => b.updatedAt - a.updatedAt)[0]
        activeId = next.id
        focusAfterLoadRef.current = true
      }
      return { ...s, activeId, docs: remaining }
    })
  }

  const editorText = () =>
    (editor
      ? editor.getText({ blockSeparator: '\n\n' })
      : plainTextFromContent(activeDoc.content)
    ).replace(/\s+$/, '')

  const applySourceToEditor = () => {
    if (!editor) return
    const doc = docFromSourceText(sourceText)
    applyingRef.current = true
    editor.commands.setContent(doc, { emitUpdate: false })
    applyingRef.current = false
    updateActiveDoc((d) => ({ ...d, content: doc, updatedAt: Date.now() }))
    sourceOriginalRef.current = sourceText
    setDocRevision((v) => v + 1)
  }

  const toggleSource = () => {
    if (mode === 'source') {
      if (sourceText !== sourceOriginalRef.current) applySourceToEditor()
      setMode('edit')
      requestAnimationFrame(() => editor?.commands.focus('end'))
    } else {
      const txt = editorText()
      sourceOriginalRef.current = txt
      setSourceText(txt)
      setFindOpen(false)
      setMode('source')
    }
  }

  useEffect(() => {
    if (mode !== 'source') return
    const ta = sourceRef.current
    if (ta) {
      ta.style.height = 'auto'
      ta.style.height = `${ta.scrollHeight}px`
    }
  }, [mode, sourceText])

  useEffect(() => {
    if (mode !== 'source') return
    requestAnimationFrame(() => {
      const ta = sourceRef.current
      if (ta) {
        ta.focus()
        const len = ta.value.length
        ta.setSelectionRange(len, len)
      }
    })
  }, [mode])

  useEffect(() => {
    if (mode !== 'source' || pendingCaretRef.current === null) return
    const ta = sourceRef.current
    if (!ta) return
    const pos = pendingCaretRef.current
    pendingCaretRef.current = null
    ta.focus()
    ta.setSelectionRange(pos, pos)
  }, [sourceText, mode])

  const insertSyllable = (s: string) => {
    if (mode === 'source') {
      const ta = sourceRef.current
      const start = ta?.selectionStart ?? sourceText.length
      const end = ta?.selectionEnd ?? sourceText.length
      pendingCaretRef.current = start + s.length
      setSourceText(sourceText.slice(0, start) + s + sourceText.slice(end))
    } else if (editor) {
      editor.chain().focus().unsetMark('latin').insertContent(s).run()
    }
  }

  const ensureEditForOutput = () => {
    if (mode !== 'source') return false
    if (sourceText !== sourceOriginalRef.current) applySourceToEditor()
    setMode('edit')
    return true
  }

  const handlePrint = async () => {
    const changed = ensureEditForOutput()
    if (changed) await new Promise((r) => window.setTimeout(r, 150))
    window.print()
  }

  const currentHtmlForExport = () => {
    if (mode === 'source' && sourceText !== sourceOriginalRef.current) {
      return htmlFromPlainText(sourceText)
    }
    return editor ? editor.getHTML() : ''
  }

  const currentJsonForExport = (): JSONContent => {
    if (mode === 'source' && sourceText !== sourceOriginalRef.current) {
      return docFromSourceText(sourceText)
    }
    return editor ? editor.getJSON() : activeDoc.content
  }

  const handleExportHtml = async () => {
    const title = activeDoc.title || t('untitled')
    try {
      const { exportHtmlFile } = await import('./exporter')
      exportHtmlFile(title, currentHtmlForExport(), lang)
    } catch {
      window.alert(t('exportFailed'))
    }
  }

  const handleExportDocx = async () => {
    const title = activeDoc.title || t('untitled')
    try {
      const { exportDocxFile } = await import('./exporter')
      await exportDocxFile(title, currentJsonForExport())
    } catch {
      window.alert(t('exportFailed'))
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (!mod || e.altKey) return
      const key = e.key.toLowerCase()
      if (key === 'f' && !e.shiftKey && mode === 'edit' && !docsOpen) {
        e.preventDefault()
        setFindOpen(true)
      } else if (key === 's') {
        e.preventDefault()
        persistNow()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mode, docsOpen, persistNow])

  const stats = useMemo(() => {
    let text = ''
    if (mode === 'source') text = sourceText
    else if (editor) text = editor.getText({ blockSeparator: '\n' })
    else text = plainTextFromContent(activeDoc.content)
    return countStats(text)
  }, [mode, sourceText, editor, docRevision, activeDoc.content])

  const zoomIndex = ZOOMS.indexOf(zoom)

  return (
    <div className="app">
      <a className="skip no-print" href="#doc">
        {t('skip')}
      </a>
      <div className="bg-glyphs" aria-hidden="true">
        <span>ka</span>
        <span>ri</span>
        <span>nga</span>
      </div>

      <div className="chrome no-print" ref={chromeRef}>
        <TopBar
          t={t}
          lang={lang}
          onLang={setLang}
          theme={theme}
          onToggleTheme={() => setTheme((v) => (v === 'dark' ? 'light' : 'dark'))}
          title={activeDoc.title}
          onTitle={handleTitle}
          onOpenDocs={() => setDocsOpen(true)}
        />
        <Toolbar
          editor={editor}
          t={t}
          mode={mode}
          findOpen={findOpen}
          onToggleFind={() => setFindOpen((v) => !v)}
          onToggleSource={toggleSource}
          pickerOpen={pickerOpen}
          onTogglePicker={() => setPickerOpen((v) => !v)}
          onPrint={handlePrint}
          onExportHtml={handleExportHtml}
          onExportDocx={handleExportDocx}
        />
        {findOpen && mode === 'edit' && (
          <FindBar
            editor={editor}
            open={findOpen}
            onClose={() => setFindOpen(false)}
            t={t}
            docRevision={docRevision}
            activeId={store.activeId}
          />
        )}
      </div>

      <div className={'workspace' + (pickerOpen ? ' has-picker' : '')}>
        <main className="canvas" id="doc">
          {mode === 'source' && (
            <div className="source-hint no-print" role="note">
              <Icon name="code" />
              <span>{t('sourceHint')}</span>
            </div>
          )}
          <div className="sheet" style={{ zoom: zoom / 100 }}>
            {mode === 'edit' ? (
              <EditorContent editor={editor} />
            ) : (
              <textarea
                ref={sourceRef}
                className="source-area"
                aria-label={t('sourceAria')}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
              />
            )}
          </div>
        </main>
        {pickerOpen && (
          <SyllablePanel t={t} onInsert={insertSyllable} onClose={() => setPickerOpen(false)} />
        )}
      </div>

      <StatusBar
        t={t}
        words={stats.words}
        chars={stats.chars}
        saveState={saveState}
        zoom={zoom}
        canZoomIn={zoomIndex < ZOOMS.length - 1}
        canZoomOut={zoomIndex > 0}
        onZoomIn={() =>
          setZoom((z) => {
            const i = ZOOMS.indexOf(z)
            return i < ZOOMS.length - 1 ? ZOOMS[i + 1] : z
          })
        }
        onZoomOut={() =>
          setZoom((z) => {
            const i = ZOOMS.indexOf(z)
            return i > 0 ? ZOOMS[i - 1] : z
          })
        }
        onZoomReset={() => setZoom(100)}
      />

      {docsOpen && (
        <DocumentsDialog
          docs={store.docs}
          activeId={store.activeId}
          t={t}
          lang={lang}
          onClose={() => setDocsOpen(false)}
          onOpen={switchDoc}
          onNew={handleNewDoc}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
        />
      )}
    </div>
  )
}
