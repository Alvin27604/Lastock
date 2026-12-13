import { ArrowRight, Lock } from 'lucide-react'
import { usePrefs } from '../lib/prefs.jsx'
import { STEPS } from './Header.jsx'

// "Next" button at the top right of each page. It stays in view while scrolling (from lg up),
// so it is visible right after the action that completes the step. Dull with a hint until the
// step is done (same status as the header checks), then green and links to the next step.
export default function NextStep({ page, done, onNavigate }) {
  const { t } = usePrefs()
  const i = STEPS.findIndex((s) => s.id === page)
  const next = STEPS[i + 1]
  if (i < 0 || !next) return null
  const ready = !!done[page]
  return (
    <div className="pointer-events-none mb-4 flex justify-end lg:sticky lg:top-[76px] lg:z-30">
      <button type="button" onClick={() => ready && onNavigate(next.id)} aria-disabled={!ready}
        className={`pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full px-5 text-[15px] font-semibold
          shadow-sm transition-colors duration-200
          ${ready ? 'bg-guaranteed text-white hover:brightness-110' : 'cursor-not-allowed bg-track-2 text-muted'}`}>
        {ready
          ? <>{t('next.go', { step: t(`step.${next.id}`) })} <ArrowRight size={16} aria-hidden /></>
          : <><Lock size={14} aria-hidden /> {t(`next.hint.${page}`)}</>}
      </button>
    </div>
  )
}
