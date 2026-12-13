// Floating card for the store whose pin was clicked. Every figure comes from the listings.
import { ArrowRight, Clock, MapPin, Navigation, X } from 'lucide-react'
import { PICKUP } from '../../api.js'
import { formatKm } from '../../lib/geo.js'
import { kg } from '../../lib/format.js'
import { usePrefs } from '../../lib/prefs.jsx'
import { Button, Photo } from '../ui.jsx'

export default function SupplierPreview({ supplier, origin, onClose, onView, raised = false }) {
  const { t, lang, itemName, pickup } = usePrefs()
  const photos = supplier.listings.slice(0, 3)
  const names = supplier.listings.map((l) => itemName(l.item_id, l.name))
  return (
    <div role="dialog" aria-label={supplier.name}
      className={`dialog-in absolute inset-x-3 ${raised ? 'bottom-24' : 'bottom-3'} z-[600] overflow-hidden rounded-2xl bg-card shadow-[0_18px_50px_-16px_rgba(18,47,41,.5)] ring-1 ring-line sm:left-4 sm:right-auto sm:w-[340px]`}>
      <div className="grid h-24 grid-cols-3 gap-px bg-line">
        {photos.map((l) => <Photo key={l.item_id} itemId={l.item_id} name={itemName(l.item_id, l.name)} category={l.category} iconSize={22} className="h-full w-full" />)}
        {Array.from({ length: 3 - photos.length }, (_, i) => <span key={i} className="bg-track" />)}
      </div>
      <button onClick={onClose} aria-label={t('close')}
        className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-full bg-card/95 text-ink shadow-sm hover:bg-card">
        <X size={16} />
      </button>

      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[17px] font-semibold leading-tight">{supplier.name}</h3>
          <span className="shrink-0 rounded-full bg-insight px-2 py-0.5 text-[11px] font-medium text-insight-ink">{t('map.demoBadge')}</span>
        </div>
        <p className="mt-1 flex items-center gap-1.5 text-[13px] text-muted">
          <MapPin size={13} className="shrink-0" /> {supplier.address[lang] ?? supplier.address.en}
        </p>

        <dl className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-insight px-3 py-2">
            <dt className="text-[12px] text-insight-ink">{t('map.gFree')}</dt>
            <dd className="num text-[17px] font-semibold">{kg(supplier.guaranteed_kg)}</dd>
          </div>
          <div className="rounded-xl bg-page px-3 py-2 ring-1 ring-line">
            <dt className="text-[12px] text-muted">{t('map.expected')}</dt>
            <dd className="num text-[17px] font-semibold">~{kg(supplier.expected_kg)}</dd>
          </div>
        </dl>

        <p className="mt-3 line-clamp-2 text-[13px] leading-snug text-muted">
          <span className="font-medium text-ink">{t('map.items', { n: names.length })}</span> {names.join(lang === 'ja' ? '、' : ', ')}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
          <span className="inline-flex items-center gap-1.5"><Clock size={13} /> {t('map.pickup', { time: pickup(PICKUP) })}</span>
          {origin && supplier.distance != null && (
            <span className="inline-flex items-center gap-1.5"><Navigation size={13} /> {t('map.away', { d: formatKm(supplier.distance) })}</span>
          )}
        </div>

        <Button className="mt-4 h-11 w-full" onClick={onView}>
          {t('map.view')} <ArrowRight size={16} />
        </Button>
      </div>
    </div>
  )
}
