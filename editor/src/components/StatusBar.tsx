import { fmt, type StrKey } from '../i18n'
import type { SaveState } from '../types'
import { Icon } from './Icon'

interface Props {
  t: (k: StrKey) => string
  words: number
  chars: number
  saveState: SaveState
  zoom: number
  canZoomIn: boolean
  canZoomOut: boolean
  onZoomIn: () => void
  onZoomOut: () => void
  onZoomReset: () => void
}

export function StatusBar({
  t,
  words,
  chars,
  saveState,
  zoom,
  canZoomIn,
  canZoomOut,
  onZoomIn,
  onZoomOut,
  onZoomReset,
}: Props) {
  const saveText =
    saveState === 'saved' ? t('saved') : saveState === 'saving' ? t('saving') : t('saveError')
  return (
    <footer className="statusbar no-print">
      <div className="status-left">
        <span>{fmt(t('words'), words)}</span>
        <span aria-hidden="true">·</span>
        <span className="chars">{fmt(t('chars'), chars)}</span>
        <span aria-hidden="true" className="chars">
          ·
        </span>
        <span className={'savestate ' + saveState} role="status" aria-live="polite">
          {saveText}
        </span>
      </div>
      <div className="zoom" role="group" aria-label={t('zoomAria')}>
        <button
          className="ib"
          type="button"
          onClick={onZoomOut}
          disabled={!canZoomOut}
          aria-label={t('zoomOut')}
          title={t('zoomOut')}
        >
          <Icon name="zoomOut" />
        </button>
        <button
          className="zoom-val"
          type="button"
          onClick={onZoomReset}
          title={t('zoomReset')}
          aria-label={`${t('zoomReset')}: ${zoom}%`}
        >
          {zoom}%
        </button>
        <button
          className="ib"
          type="button"
          onClick={onZoomIn}
          disabled={!canZoomIn}
          aria-label={t('zoomIn')}
          title={t('zoomIn')}
        >
          <Icon name="zoomIn" />
        </button>
      </div>
    </footer>
  )
}
