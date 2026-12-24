import { useEffect, useRef, useState } from 'react'
import { useEditorState } from '@tiptap/react'
import type { Editor } from '@tiptap/core'
import type { StrKey } from '../i18n'
import type { Mode } from '../types'
import { Icon } from './Icon'

interface Props {
  editor: Editor | null
  t: (k: StrKey) => string
  mode: Mode
  findOpen: boolean
  onToggleFind: () => void
  onToggleSource: () => void
  pickerOpen: boolean
  onTogglePicker: () => void
  onPrint: () => void
  onExportHtml: () => void
  onExportDocx: () => void
}

export function Toolbar({
  editor,
  t,
  mode,
  findOpen,
  onToggleFind,
  onToggleSource,
  pickerOpen,
  onTogglePicker,
  onPrint,
  onExportHtml,
  onExportDocx,
}: Props) {
  const source = mode === 'source'
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => {
      if (!e) return null
      return {
        bold: e.isActive('bold'),
        italic: e.isActive('italic'),
        underline: e.isActive('underline'),
        heading: e.isActive('heading', { level: 1 })
          ? 1
          : e.isActive('heading', { level: 2 })
            ? 2
            : e.isActive('heading', { level: 3 })
              ? 3
              : 0,
        latin: e.isActive('latin'),
        align: e.isActive({ textAlign: 'center' })
          ? 'center'
          : e.isActive({ textAlign: 'right' })
            ? 'right'
            : e.isActive({ textAlign: 'justify' })
              ? 'justify'
              : 'left',
        bulletList: e.isActive('bulletList'),
        orderedList: e.isActive('orderedList'),
        canUndo: e.can().undo(),
        canRedo: e.can().redo(),
      }
    },
  })

  const disabled = source || !editor
  const run = (fn: (c: ReturnType<Editor['chain']>) => ReturnType<Editor['chain']>) => {
    if (!editor || source) return
    fn(editor.chain().focus()).run()
  }

  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const exportBtnRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const onPointer = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    const close = () => setMenuOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [menuOpen])

  const toggleMenu = () => {
    if (menuOpen) {
      setMenuOpen(false)
      return
    }
    const rect = exportBtnRef.current?.getBoundingClientRect()
    if (rect) {
      setMenuPos({
        top: Math.min(rect.bottom + 8, window.innerHeight - 130),
        right: Math.max(8, window.innerWidth - rect.right),
      })
    }
    setMenuOpen(true)
  }

  return (
    <div className="toolbar" role="toolbar" aria-label={t('toolbarAria')}>
      <div className="tgroup">
        <button
          className="ib"
          type="button"
          disabled={disabled || !s?.canUndo}
          onClick={() => run((c) => c.undo())}
          aria-label={t('undo')}
          title={t('undo')}
        >
          <Icon name="undo" />
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled || !s?.canRedo}
          onClick={() => run((c) => c.redo())}
          aria-label={t('redo')}
          title={t('redo')}
        >
          <Icon name="redo" />
        </button>
      </div>

      <span className="tsep" aria-hidden="true" />

      <div className="select-wrap">
        <select
          className="style-select"
          aria-label={t('styleAria')}
          title={t('styleAria')}
          disabled={disabled}
          value={source ? 0 : (s?.heading ?? 0)}
          onChange={(e) => {
            const v = Number(e.target.value)
            run((c) =>
              v === 0
                ? c.setParagraph()
                : c.toggleHeading({ level: v as 1 | 2 | 3 }),
            )
          }}
        >
          <option value={0}>{t('paragraph')}</option>
          <option value={1}>{t('heading1')}</option>
          <option value={2}>{t('heading2')}</option>
          <option value={3}>{t('heading3')}</option>
        </select>
        <Icon name="chevronDown" />
      </div>

      <div className="tgroup">
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && !!s?.bold}
          onClick={() => run((c) => c.toggleBold())}
          aria-label={t('bold')}
          title={t('bold')}
        >
          <b className="glyph-b">B</b>
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && !!s?.italic}
          onClick={() => run((c) => c.toggleItalic())}
          aria-label={t('italic')}
          title={t('italic')}
        >
          <i className="glyph-i">I</i>
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && !!s?.underline}
          onClick={() => run((c) => c.toggleUnderline())}
          aria-label={t('underline')}
          title={t('underline')}
        >
          <u className="glyph-u">U</u>
        </button>
      </div>

      <span className="tsep" aria-hidden="true" />

      <div className="script-seg" role="group" aria-label={t('scriptAria')}>
        <button
          type="button"
          className="segbtn"
          disabled={disabled}
          aria-pressed={!source && !!s && !s.latin}
          title={t('incungTitle')}
          onClick={() => run((c) => c.unsetMark('latin'))}
        >
          {t('incung')}
        </button>
        <button
          type="button"
          className="segbtn"
          disabled={disabled}
          aria-pressed={!source && !!s?.latin}
          title={t('latinTitle')}
          onClick={() => run((c) => c.setMark('latin'))}
        >
          {t('latin')}
        </button>
      </div>

      <span className="tsep" aria-hidden="true" />

      <div className="tgroup">
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && s?.align === 'left'}
          onClick={() => run((c) => c.setTextAlign('left'))}
          aria-label={t('alignLeft')}
          title={t('alignLeft')}
        >
          <Icon name="alignLeft" />
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && s?.align === 'center'}
          onClick={() => run((c) => c.setTextAlign('center'))}
          aria-label={t('alignCenter')}
          title={t('alignCenter')}
        >
          <Icon name="alignCenter" />
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && s?.align === 'right'}
          onClick={() => run((c) => c.setTextAlign('right'))}
          aria-label={t('alignRight')}
          title={t('alignRight')}
        >
          <Icon name="alignRight" />
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && s?.align === 'justify'}
          onClick={() => run((c) => c.setTextAlign('justify'))}
          aria-label={t('alignJustify')}
          title={t('alignJustify')}
        >
          <Icon name="alignJustify" />
        </button>
      </div>

      <div className="tgroup">
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && !!s?.bulletList}
          onClick={() => run((c) => c.toggleBulletList())}
          aria-label={t('bulletList')}
          title={t('bulletList')}
        >
          <Icon name="bulletList" />
        </button>
        <button
          className="ib"
          type="button"
          disabled={disabled}
          aria-pressed={!source && !!s?.orderedList}
          onClick={() => run((c) => c.toggleOrderedList())}
          aria-label={t('orderedList')}
          title={t('orderedList')}
        >
          <Icon name="orderedList" />
        </button>
      </div>

      <span className="tsep" aria-hidden="true" />

      <button
        className="tbtn tsmall"
        type="button"
        disabled={source}
        aria-pressed={!source && findOpen}
        onClick={onToggleFind}
        aria-label={t('find')}
        title={t('find')}
      >
        <Icon name="search" />
        <span className="lbl">{t('find')}</span>
      </button>

      <button
        className="tbtn tsmall"
        type="button"
        aria-pressed={source}
        onClick={onToggleSource}
        title={source ? t('editorMode') : t('source')}
      >
        <Icon name="code" />
        <span className="lbl">{source ? t('editorMode') : t('source')}</span>
      </button>

      <button
        className="tbtn tsmall"
        type="button"
        aria-pressed={pickerOpen}
        onClick={onTogglePicker}
      >
        <Icon name="grid" />
        <span className="lbl">{t('syllables')}</span>
      </button>

      <span className="tspacer" aria-hidden="true" />

      <button
        className="tbtn tsmall"
        type="button"
        onClick={onPrint}
        aria-label={t('printPdf')}
        title={t('printPdf')}
      >
        <Icon name="printer" />
        <span className="lbl">{t('printShort')}</span>
      </button>

      <div className="menu" ref={menuRef}>
        <button
          ref={exportBtnRef}
          className="tbtn tsmall"
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={toggleMenu}
        >
          <Icon name="download" />
          <span className="lbl">{t('export')}</span>
          <Icon name="chevronDown" />
        </button>
        {menuOpen && menuPos && (
          <div
            className="menu-list"
            role="menu"
            style={{ position: 'fixed', top: menuPos.top, right: menuPos.right }}
          >
            <button
              className="menu-item"
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onExportHtml()
              }}
            >
              <Icon name="html" />
              <span>{t('exportHtml')}</span>
            </button>
            <button
              className="menu-item"
              type="button"
              role="menuitem"
              onClick={() => {
                setMenuOpen(false)
                onExportDocx()
              }}
            >
              <Icon name="docx" />
              <span>{t('exportDocx')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
