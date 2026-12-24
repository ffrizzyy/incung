import { useEffect, useRef, useState } from 'react'
import { fmt, type Lang, type StrKey } from '../i18n'
import { countStats, plainTextFromContent } from '../text'
import type { DocRecord } from '../types'
import { Icon } from './Icon'

interface Props {
  docs: DocRecord[]
  activeId: string
  t: (k: StrKey) => string
  lang: Lang
  onClose: () => void
  onOpen: (id: string) => void
  onNew: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

export function DocumentsDialog({
  docs,
  activeId,
  t,
  lang,
  onClose,
  onOpen,
  onNew,
  onDuplicate,
  onDelete,
}: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setConfirmId(null)
    requestAnimationFrame(() => closeRef.current?.focus())
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const dateFmt = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
  const sorted = [...docs].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div
      className="overlay"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="dialog" role="dialog" aria-modal="true" aria-label={t('docs')}>
        <div className="dialog-head">
          <h2>{t('docs')}</h2>
          <button
            ref={closeRef}
            className="ib round"
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            title={t('close')}
          >
            <Icon name="x" />
          </button>
        </div>
        <p className="dialog-note">{t('docsLocalNote')}</p>
        <div className="dialog-actions-row">
          <button className="btn primary" type="button" onClick={onNew}>
            <Icon name="plus" />
            <span>{t('newDoc')}</span>
          </button>
        </div>
        <ul className="doclist">
          {sorted.map((doc) => {
            const title = doc.title || t('untitled')
            const stats = countStats(plainTextFromContent(doc.content))
            const active = doc.id === activeId
            return (
              <li key={doc.id} className={'docrow' + (active ? ' active' : '')}>
                {confirmId === doc.id ? (
                  <div className="doc-confirm">
                    <span>{t('deleteConfirm')}</span>
                    <div className="doc-confirm-actions">
                      <button
                        className="btn danger small"
                        type="button"
                        onClick={() => {
                          setConfirmId(null)
                          onDelete(doc.id)
                        }}
                      >
                        {t('delete')}
                      </button>
                      <button
                        className="btn ghost small"
                        type="button"
                        onClick={() => setConfirmId(null)}
                      >
                        {t('cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button className="doc-open" type="button" onClick={() => onOpen(doc.id)}>
                      <span className="docrow-title">{title}</span>
                      <span className="docrow-meta">
                        {fmt(t('words'), stats.words)} · {dateFmt.format(doc.updatedAt)}
                      </span>
                    </button>
                    <div className="doc-actions">
                      <button
                        className="ib"
                        type="button"
                        onClick={() => onDuplicate(doc.id)}
                        aria-label={`${t('duplicate')}: ${title}`}
                        title={t('duplicate')}
                      >
                        <Icon name="copy" />
                      </button>
                      <button
                        className="ib"
                        type="button"
                        onClick={() => setConfirmId(doc.id)}
                        aria-label={`${t('delete')}: ${title}`}
                        title={t('delete')}
                      >
                        <Icon name="trash" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
