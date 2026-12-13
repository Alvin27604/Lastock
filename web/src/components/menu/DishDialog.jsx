// Ingredients for one dish at one store, and reserving them in one go through the
// existing POST /api/reservations (one reservation per ingredient).
import { useState } from 'react'
import { CircleAlert, Minus, Plus } from 'lucide-react'
import { PICKUP } from '../../api.js'
import { planReservation } from '../../lib/recipes.js'
import { kg, yen } from '../../lib/format.js'
import { usePrefs } from '../../lib/prefs.jsx'
import { Button, Dialog, Photo } from '../ui.jsx'
import DishPhoto from './DishPhoto.jsx'

export default function DishDialog({ match, storeLabel, onClose, onConfirm }) {
  const { t, lang, itemName, pickup } = usePrefs()
  const max = Math.max(match.servingsExpected, 0)
  const [n, setN] = useState(Math.min(Math.max(match.servingsGuaranteed, 1), max || 1))
  const [busy, setBusy] = useState(false)
  const lines = planReservation(match, n)
  const short = lines.some((l) => l.short)
  const sep = lang === 'ja' ? '、' : ', '
  const set = (v) => setN(Math.min(Math.max(v, 1), Math.max(max, 1)))

  return (
    <Dialog open wide onClose={onClose} title={match.recipe.name[lang]}>
      <div className="grid sm:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <DishPhoto recipe={match.recipe} className="aspect-[16/9] w-full sm:aspect-auto sm:h-full" />
        <div className="p-6">
          <p className="text-[12px] font-medium text-insight-ink">{match.recipe.style[lang]}</p>
          <h2 className="mt-1 pr-8 font-display text-2xl font-bold leading-snug">{match.recipe.name[lang]}</h2>
          <p className="mt-1 text-[14px] text-muted">{t('dish.pickupAt', { store: storeLabel, time: pickup(PICKUP) })}</p>

          {/* Servings */}
          <div className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-page px-4 py-3 ring-1 ring-line">
            <div>
              <p className="text-[14px] font-medium">{t('dish.howMany')}</p>
              <p className="num text-[12px] text-muted">{t('dish.range', { g: match.servingsGuaranteed, e: max })}</p>
            </div>
            <div className="flex h-11 items-center rounded-lg border border-line bg-card">
              <button onClick={() => set(n - 1)} disabled={n <= 1} aria-label={t('dish.fewer')}
                className="grid h-full w-10 place-items-center text-muted hover:text-ink disabled:opacity-40"><Minus size={16} /></button>
              <span className="num w-10 text-center text-[17px] font-semibold" aria-live="polite">{n}</span>
              <button onClick={() => set(n + 1)} disabled={n >= max} aria-label={t('dish.more')}
                className="grid h-full w-10 place-items-center text-muted hover:text-ink disabled:opacity-40"><Plus size={16} /></button>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-line px-6 pb-6 pt-5">
        <h3 className="text-[15px] font-semibold">{t('dish.fromSurplus')}</h3>
        <ul className="mt-2 divide-y divide-line">
          {lines.map((l) => (
            <li key={l.item_id} className="flex items-center gap-3 py-2.5">
              <Photo itemId={l.item_id} name={itemName(l.item_id, l.listing.name)} iconSize={16} className="h-11 w-11 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium">{itemName(l.item_id, l.listing.name)}</p>
                <p className="num text-[12px] text-muted">
                  {t('dish.split', { g: kg(l.guaranteed_kg), e: kg(l.extra_kg) })}
                  {l.short && <span className="text-vermilion"> · {t('dish.short')}</span>}
                </p>
              </div>
              <div className="text-right">
                <p className="num text-[15px] font-semibold">{kg(l.need)}</p>
                <p className="num text-[12px] text-muted">{yen(l.listing.price_per_kg)}/kg</p>
              </div>
            </li>
          ))}
        </ul>

        <h3 className="mt-4 text-[15px] font-semibold">{t('dish.fromKitchen')}</h3>
        <p className="mt-1 text-[14px] text-muted">{match.recipe.extras[lang].join(sep)}</p>

        <p className="mt-4 flex items-start gap-2 rounded-xl bg-insight px-3.5 py-2.5 text-[13px] text-muted">
          <CircleAlert size={15} className="mt-0.5 shrink-0 text-insight-ink" />
          {t('dish.costNote')}
        </p>

        <Button className="mt-5 h-12 w-full" disabled={busy || max < 1}
          onClick={async () => { setBusy(true); await onConfirm(match, lines.filter((l) => l.guaranteed_kg + l.extra_kg > 0), n); setBusy(false) }}>
          {busy ? t('dialog.busy') : short ? t('dish.reserveShort', { n }) : t('dish.reserveN', { n })}
        </Button>
      </div>
    </Dialog>
  )
}
