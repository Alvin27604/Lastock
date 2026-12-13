// Small shared building blocks for every screen.
import { useEffect, useState } from 'react'
import { usePrefs } from '../lib/prefs.jsx'
import { Banana, Beef, ChevronDown, Croissant, Drumstick, Fish, Leaf, Salad, Sparkles, Wheat, X } from 'lucide-react'

// Photos that exist in public/img/<item_id>.jpg. Items without one get a designed tile.
const PHOTOS = new Set(['I01', 'I02', 'I03', 'I04', 'I05', 'I06', 'I07', 'I08', 'I09', 'I10'])
const TILE_ICON = { I01: Salad, I03: Leaf, I04: Banana, I05: Wheat, I06: Croissant, I07: Drumstick,
  I08: Beef, I09: Fish, I10: Fish }
const TILE_TONE = { produce: '#E6EDDC', bakery: '#F1E6D2', meat: '#F2E1DA', seafood: '#DFE8EA' }

export function Photo({ itemId, name, category, className = '', iconSize = 44 }) {
  const [loaded, setLoaded] = useState(false)
  if (!PHOTOS.has(itemId)) {
    const Icon = TILE_ICON[itemId] || Leaf
    return (
      <div className={`grid place-items-center ${className}`} style={{ background: TILE_TONE[category] || '#EEECE4' }}
        role="img" aria-label={name}>
        <Icon size={iconSize} strokeWidth={1.25} className="text-ink/45" />
      </div>
    )
  }
  return (
    <div className={`relative overflow-hidden ${loaded ? '' : 'shimmer'} ${className}`}>
      <img src={`/img/${itemId}.jpg`} alt={name} loading="lazy" onLoad={() => setLoaded(true)}
        className={`absolute inset-0 h-full w-full object-cover transition duration-500 ease-out group-hover:scale-[1.035] ${loaded ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}

// Two-tone bar: dark green = guaranteed, sage = the rest of the expected surplus.
export function AvailabilityBar({ guaranteed, expected, compact = false }) {
  const { t } = usePrefs()
  const share = expected > 0 ? Math.min(guaranteed / expected, 1) : 0
  const empty = expected <= 0
  return (
    <div>
      {!compact && (
        <div className="flex items-baseline justify-between">
          <span className="num text-[17px] font-medium">{guaranteed.toFixed(1)} kg</span>
          <span className="num text-sm text-muted">{empty ? t('noneExpected') : `~${expected.toFixed(1)} kg`}</span>
        </div>
      )}
      <div className={`${compact ? '' : 'mt-2'} flex h-[7px] overflow-hidden rounded-full ${empty ? 'bg-line' : 'bg-expected'}`}
        role="img" aria-label={`${guaranteed.toFixed(1)} kg guaranteed of about ${expected.toFixed(1)} kg expected`}>
        <div className="h-full rounded-full bg-guaranteed transition-[width] duration-500" style={{ width: `${share * 100}%` }} />
      </div>
      {!compact && (
        <div className="mt-2 flex justify-between text-sm text-muted">
          <span>{t('guaranteed')}</span><span>{t('expected')}</span>
        </div>
      )}
    </div>
  )
}

export function Insight({ text, className = '' }) {
  const { t } = usePrefs()
  return (
    <div className={`rounded-xl bg-insight px-3.5 py-3 ${className}`}>
      <div className="flex items-center gap-1.5 text-sm font-medium text-insight-ink">
        <Sparkles size={14} strokeWidth={1.75} /> {t('insight')}
      </div>
      <p className="mt-1.5 text-[13px] leading-snug text-muted">{text}</p>
    </div>
  )
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const styles = {
    primary: 'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-hover disabled:opacity-40',
    secondary: 'bg-card text-ink border border-line hover:border-ink/40 active:bg-page disabled:text-muted',
    ghost: 'text-ink hover:bg-ink/5 active:bg-ink/10',
  }
  return (
    <button {...props}
      className={`inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-[15px] font-medium
        transition-colors duration-150 disabled:cursor-not-allowed ${styles[variant]} ${className}`} />
  )
}

export function Select({ label, value, onChange, options, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] text-muted">{label}</span>
      <span className="relative block">
        <select value={value} onChange={(e) => onChange(e.target.value)}
          className="h-10 w-full appearance-none rounded-lg border border-line bg-card pl-3 pr-9 text-[15px]
            transition-colors hover:border-ink/40 focus:border-ink focus:outline-none">
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
      </span>
    </label>
  )
}

export function Pills({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {options.map((o) => {
        const on = o.value === value
        return (
          <button key={o.value} role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={`h-9 rounded-full border px-4 text-[15px] transition-colors ${on
              ? 'border-primary bg-primary text-on-primary'
              : 'border-line bg-card/60 text-ink hover:border-ink/40'}`}>
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div>
      {label && <span className="mb-1.5 block text-[13px] text-muted">{label}</span>}
      <div className="inline-flex h-10 rounded-lg border border-line bg-card p-1">
        {options.map((o) => (
          <button key={o.value} onClick={() => onChange(o.value)} aria-pressed={o.value === value}
            className={`num rounded-md px-3 text-sm transition-colors ${o.value === value
              ? 'bg-primary text-on-primary' : 'text-ink hover:bg-ink/5'}`}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Dialog({ open, onClose, title, children, wide = false }) {
  const { t } = usePrefs()
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fade-in fixed inset-0 z-50 grid place-items-center bg-forest/40 p-4 dark:bg-black/60" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}
        className={`dialog-in relative max-h-[calc(100vh-2rem)] w-full ${wide ? 'max-w-2xl' : 'max-w-md'} overflow-y-auto rounded-2xl bg-card shadow-[0_20px_60px_-20px_rgba(19,48,42,.45)]`}>
        <button onClick={onClose} aria-label={t('close')}
          className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-card/90 text-ink hover:bg-card">
          <X size={18} />
        </button>
        {children}
      </div>
    </div>
  )
}

export function PageHead({ title, children, aside }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <h1 className="font-display text-3xl font-bold tracking-[.01em] sm:text-[2.2rem]">{title}</h1>
        {children && <p className="mt-2 text-[16px] leading-relaxed text-muted">{children}</p>}
      </div>
      {aside}
    </div>
  )
}

export function Empty({ title, children, action }) {
  return (
    <div className="max-w-xl rounded-2xl border border-dashed border-rule p-8">
      <h3 className="font-display text-xl font-bold">{title}</h3>
      <p className="mt-2 text-muted">{children}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`shimmer rounded-lg ${className}`} />
}
