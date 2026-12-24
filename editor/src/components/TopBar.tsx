import type { Lang, StrKey } from '../i18n'
import type { Theme } from '../types'
import { Icon } from './Icon'

interface Props {
  t: (k: StrKey) => string
  lang: Lang
  onLang: (l: Lang) => void
  theme: Theme
  onToggleTheme: () => void
  title: string
  onTitle: (v: string) => void
  onOpenDocs: () => void
}

export function TopBar({ t, lang, onLang, theme, onToggleTheme, title, onTitle, onOpenDocs }: Props) {
  return (
    <header className="topbar">
      <div className="topbar-in">
        <a className="brand" href="../" aria-label="Incung" title="Incung">
          <span className="logo" aria-hidden="true">
            ka
          </span>
          <b className="brand-name">Incung</b>
          <span className="vtag">Writer</span>
        </a>
        <input
          className="doctitle"
          type="text"
          value={title}
          onChange={(e) => onTitle(e.target.value)}
          onBlur={() => {
            if (!title.trim()) onTitle(t('untitled'))
          }}
          aria-label={t('docTitleAria')}
          placeholder={t('untitled')}
          spellCheck={false}
          autoComplete="off"
          maxLength={120}
        />
        <div className="topactions">
          <button
            className="tbtn docs-btn"
            type="button"
            onClick={onOpenDocs}
            aria-label={t('docsAria')}
            title={t('docs')}
          >
            <Icon name="file" />
            <span className="lbl">{t('docs')}</span>
          </button>
          <div className="langseg" role="group" aria-label={t('languageAria')}>
            <button
              type="button"
              aria-pressed={lang === 'en'}
              onClick={() => onLang('en')}
              lang="en"
            >
              EN
            </button>
            <button
              type="button"
              aria-pressed={lang === 'id'}
              onClick={() => onLang('id')}
              lang="id"
            >
              ID
            </button>
          </div>
          <button
            className="tbtn round"
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t('themeLight') : t('themeDark')}
            title={theme === 'dark' ? t('themeLight') : t('themeDark')}
          >
            <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>
  )
}
