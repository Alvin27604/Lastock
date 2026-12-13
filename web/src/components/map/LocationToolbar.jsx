// Airbnb-style search bar: find a store or area, use my location, distance radius, list/map view.
// Search covers the stores' names and (demo) addresses only; there is no geocoding service.
import { useId, useState } from 'react'
import { Columns2, LayoutGrid, LoaderCircle, LocateFixed, MapPin, Search, X } from 'lucide-react'
import { usePrefs } from '../../lib/prefs.jsx'

const RADII = [null, 1, 3, 5, 10]

export default function LocationToolbar({ places, origin, onOrigin, radius, onRadius, onLocate, locating, view, onView }) {
  const { t, lang } = usePrefs()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const listId = useId()

  const query = q.trim().toLowerCase()
  const matches = query
    ? places.filter((p) => [p.name, p.address.en, p.address.ja].some((s) => s.toLowerCase().includes(query)))
    : places

  const pick = (p) => { onOrigin({ lat: p.lat, lng: p.lng, label: p.name, storeId: p.store_id }); setQ(''); setOpen(false) }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, matches.length - 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    if (e.key === 'Enter' && open && matches[active]) { e.preventDefault(); pick(matches[active]) }
    if (e.key === 'Escape') setOpen(false)
  }

  return (
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <div className="flex min-w-0 flex-1 basis-full flex-wrap items-center gap-1 rounded-3xl border border-line bg-card p-1.5
        shadow-[0_4px_18px_-10px_rgba(18,47,41,.25)] md:basis-auto md:flex-nowrap md:rounded-full">
        {/* Search */}
        <div className="relative min-w-0 flex-1 basis-full md:basis-auto">
          <label className="flex h-11 items-center gap-2.5 rounded-full px-4 transition-colors focus-within:bg-page hover:bg-page">
            <Search size={17} className="shrink-0 text-muted" />
            <span className="sr-only">{t('loc.search')}</span>
            {origin ? (
              <span className="inline-flex min-w-0 items-center gap-1.5 rounded-full bg-insight py-1 pl-3 pr-1 text-[14px] text-insight-ink">
                <MapPin size={13} className="shrink-0" />
                <span className="truncate">{t('loc.near', { place: origin.label })}</span>
                <button type="button" onClick={() => onOrigin(null)} aria-label={t('loc.clear')}
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-full hover:bg-ink/10"><X size={13} /></button>
              </span>
            ) : (
              <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0) }}
                onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 120)} onKeyDown={onKey}
                placeholder={t('loc.placeholder')} role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
                className="h-full min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-muted focus:outline-none" />
            )}
          </label>
          {open && !origin && (
            <ul id={listId} role="listbox"
              className="dialog-in absolute left-0 right-0 top-[calc(100%+8px)] z-[700] max-h-72 overflow-auto rounded-2xl border border-line bg-card p-1.5 shadow-[0_18px_40px_-16px_rgba(18,47,41,.4)]">
              {matches.length === 0 && <li className="px-3 py-3 text-[14px] text-muted">{t('loc.noMatch')}</li>}
              {matches.map((p, i) => (
                <li key={p.store_id} role="option" aria-selected={i === active}>
                  <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => pick(p)} onMouseEnter={() => setActive(i)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${i === active ? 'bg-page' : ''}`}>
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-insight text-insight-ink"><MapPin size={16} /></span>
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-medium">{p.name}</span>
                      <span className="block truncate text-[13px] text-muted">{p.address[lang] ?? p.address.en}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <span className="mx-1 hidden h-7 w-px bg-line md:block" />

        {/* Use my location */}
        <button type="button" onClick={onLocate} disabled={locating}
          className="inline-flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-medium text-ink transition-colors hover:bg-page disabled:opacity-60">
          {locating ? <LoaderCircle size={16} className="animate-spin" /> : <LocateFixed size={16} />}
          <span className="whitespace-nowrap">{t('loc.me')}</span>
        </button>

        <span className="mx-1 hidden h-7 w-px bg-line md:block" />

        {/* Radius */}
        <div role="radiogroup" aria-label={t('loc.radius')} title={origin ? undefined : t('loc.radiusHint')}
          className="flex items-center gap-0.5 px-1">
          {RADII.map((r) => {
            const on = radius === r
            return (
              <button key={r ?? 'any'} type="button" role="radio" aria-checked={on} disabled={!origin && r !== null}
                onClick={() => onRadius(r)}
                className={`num h-9 rounded-full px-3 text-[13px] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-35
                  ${on ? 'bg-primary font-semibold text-on-primary' : 'text-ink hover:bg-page'}`}>
                {r === null ? t('loc.any') : `${r} km`}
              </button>
            )
          })}
        </div>
      </div>

      {/* View toggle (desktop) */}
      <div className="hidden h-[58px] items-center rounded-full border border-line bg-card p-1.5 lg:inline-flex" role="radiogroup" aria-label={t('loc.view')}>
        {[['split', Columns2, t('loc.split')], ['list', LayoutGrid, t('loc.list')]].map(([v, Icon, label]) => (
          <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => onView(v)}
            className={`inline-flex h-full items-center gap-2 rounded-full px-4 text-[14px] transition-colors duration-150
              ${view === v ? 'bg-primary font-semibold text-on-primary' : 'text-ink hover:bg-page'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>
    </div>
  )
}
