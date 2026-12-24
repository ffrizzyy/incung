import { fmt, type StrKey } from '../i18n'
import { Icon } from './Icon'

interface Props {
  t: (k: StrKey) => string
  onInsert: (s: string) => void
  onClose: () => void
}

const V = ['a', 'i', 'u', 'e', 'o']
const C = [
  'k', 'g', 'ng', 't', 'd', 'n', 'p', 'b', 'm', 'c', 'j', 'ny', 's', 'y', 'r', 'l', 'w', 'h',
  'ngk', 'ngg', 'nc', 'nj', 'nd', 'mb', 'mp',
]
const SYLLABLES = [...V, ...C.flatMap((c) => V.map((v) => c + v))]
const EXTRA: [string, string][] = [
  ['kh', 'k'],
  ['sy', 's'],
  ['f v', 'p'],
  ['q', 'k'],
  ['z', 's'],
  ['x', 'ks'],
]

export function SyllablePanel({ t, onInsert, onClose }: Props) {
  return (
    <aside className="picker" aria-label={t('syllables')}>
      <div className="picker-head">
        <div>
          <h2>{t('syllables')}</h2>
          <p>{t('pickerHint')}</p>
        </div>
        <button
          className="ib picker-close"
          type="button"
          onClick={onClose}
          aria-label={t('close')}
          title={t('close')}
        >
          <Icon name="x" />
        </button>
      </div>
      <div className="picker-scroll">
        <div className="syl-grid">
          {SYLLABLES.map((s) => (
            <button
              key={s}
              className="syl-cell"
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onInsert(s)}
              aria-label={fmt(t('insertAria'), s)}
            >
              <span className="g" aria-hidden="true">
                {s}
              </span>
              <span className="rd">{s}</span>
            </button>
          ))}
        </div>
        <div className="extra">
          <p className="extra-title">{t('specialSpellings')}</p>
          <div className="extra-chips">
            {EXTRA.map(([a, b]) => (
              <span key={a} className="chip">
                <code>{a}</code> → {b}
              </span>
            ))}
          </div>
        </div>
      </div>
    </aside>
  )
}
