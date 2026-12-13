import { BarChart3, Check, ClipboardList, Moon, Package, RotateCcw, ShoppingBag, Sun } from 'lucide-react'
import { usePrefs } from '../lib/prefs.jsx'

export const STEPS = [
  { id: 'board', icon: Package },
  { id: 'marketplace', icon: ShoppingBag },
  { id: 'evening', icon: ClipboardList },
  { id: 'results', icon: BarChart3 },
]

function LangSwitch() {
  const { lang, setLang, t } = usePrefs()
  return (
    <div role="radiogroup" aria-label={t('language')} className="inline-flex h-8 rounded-full bg-white/10 p-0.5 text-[13px]">
      {[['en', 'EN'], ['ja', '日本語']].map(([v, l]) => (
        <button key={v} role="radio" aria-checked={lang === v} lang={v} onClick={() => setLang(v)}
          className={`rounded-full px-2.5 transition-colors ${lang === v ? 'bg-cream font-semibold text-forest' : 'text-cream/75 hover:text-white'}`}>
          {l}
        </button>
      ))}
    </div>
  )
}

function ThemeSwitch() {
  const { theme, setTheme, t } = usePrefs()
  const dark = theme === 'dark'
  const label = dark ? t('themeLight') : t('themeDark')
  return (
    <button onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={label} title={label}
      className="grid h-8 w-8 place-items-center rounded-full bg-white/10 text-cream/85 transition-colors hover:bg-white/15 hover:text-white">
      {dark ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  )
}

// Dark green top bar. The four steps of the demo day are pills; done steps get a check.
// One line from lg up in both languages: no wrap, and the check is a corner badge that takes no width.
export default function Header({ page, onNavigate, done, onReset }) {
  const { t } = usePrefs()
  return (
    <header className="sticky top-0 z-40 bg-forest text-cream shadow-[0_1px_0_rgba(0,0,0,.2)] dark:bg-[#0B1613]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center lg:flex-nowrap gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
        <button onClick={() => onNavigate('marketplace')} className="flex shrink-0 items-center gap-5" aria-label="ラストック home">
          <img src="/logo-light.png" alt="ラストック rasutokku" className="h-9 w-auto sm:h-10" />
          <span className="hidden border-l border-cream/25 pl-5 text-left text-[14px] leading-snug text-cream/85 xl:block">
            {t('slogan.1')}<br />{t('slogan.2')}
          </span>
        </button>

        <nav className="order-3 grid w-full grid-cols-4 gap-1 lg:order-none lg:flex lg:w-auto lg:min-w-0 lg:flex-1 lg:justify-center lg:gap-1 xl:gap-2"
          aria-label="Demo day">
          {STEPS.map((s) => {
            const here = s.id === page
            const Icon = s.icon
            return (
              <button key={s.id} onClick={() => onNavigate(s.id)} aria-current={here ? 'page' : undefined}
                title={`${t(`time.${s.id}`)}, ${t(`role.${s.id}`)}`}
                className={`relative flex min-w-0 flex-col items-center gap-1 rounded-2xl px-2 py-2 text-[12px] transition-colors
                  sm:flex-row sm:justify-center sm:gap-2 sm:rounded-full sm:px-4 sm:text-[15px] 2xl:px-3
                  ${here ? 'bg-forest-2 font-semibold text-white ring-1 ring-cream/10' : 'text-cream/80 hover:bg-white/5 hover:text-white'}`}>
                <Icon size={18} strokeWidth={1.75} className="shrink-0" />
                <span className="truncate lg:overflow-visible lg:whitespace-nowrap">{t(`step.${s.id}`)}</span>
                {done[s.id] && (
                  <span className="absolute right-1.5 top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full bg-guaranteed sm:-right-1 sm:-top-1 sm:h-4 sm:w-4">
                    <Check size={10} strokeWidth={3} className="text-white" />
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
          <LangSwitch />
          <ThemeSwitch />
          <button onClick={onReset} aria-label={t('reset')} title={t('reset')}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-sm text-cream/75 transition-colors hover:bg-white/5 hover:text-white sm:px-3">
            <RotateCcw size={15} /> <span className="hidden sm:inline xl:hidden 2xl:inline">{t('reset')}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
