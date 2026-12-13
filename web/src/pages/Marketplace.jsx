import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { api, BUYERS, PICKUP } from '../api.js'
import ProductCard, { CardSkeleton } from '../components/ProductCard.jsx'
import { Button, Dialog, Empty, Photo, Pills, Segmented, Select } from '../components/ui.jsx'
import { kg, yen } from '../lib/format.js'
import { usePrefs } from '../lib/prefs.jsx'

const CATEGORIES = ['all', 'produce', 'bakery', 'meat', 'seafood']
const SORTS = {
  guaranteed: { fn: (a, b) => b.guaranteed_left_kg - a.guaranteed_left_kg || b.expected_surplus_kg - a.expected_surplus_kg },
  price: { fn: (a, b) => a.price_per_kg - b.price_per_kg },
  name: { fn: (a, b) => a.name.localeCompare(b.name) || a.store_name.localeCompare(b.store_name) },
}

function Hero({ data }) {
  const { t, pickup } = usePrefs()
  const stats = [
    [data.listings.length, t('stat.listings')],
    [kg(data.guaranteed_left_kg), t('stat.free')],
    [data.store_count, data.store_count === 1 ? t('stat.store') : t('stat.stores')],
    [data.pickup.split(' ')[0], t('stat.pickup')],
  ]
  return (
    <section className="mb-8 overflow-hidden rounded-2xl bg-forest px-6 py-7 text-cream sm:px-9 sm:py-8 dark:bg-[#12231E] dark:ring-1 dark:ring-white/5">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="max-w-xl">
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-[.01em] sm:text-[34px]">
            {t('hero.title')}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cream/75">
            {t('hero.lead', { pickup: pickup(data.pickup) })}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-x-10 gap-y-4 sm:flex sm:gap-x-10">
          {stats.map(([v, l]) => (
            <div key={l}>
              <dt className="sr-only">{l}</dt>
              <dd className="num text-2xl font-semibold leading-none">{v}</dd>
              <dd className="mt-1.5 text-[13px] text-cream/65">{l}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function Stepper({ label, help, value, max, onChange, disabled }) {
  const { t } = usePrefs()
  const set = (v) => onChange(Math.round(Math.min(Math.max(v, 0), max) * 10) / 10)
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{label}</span>
        <span className="text-muted">{t('dialog.upTo', { kg: kg(max) })}</span></div>
      <div className={`flex h-11 items-center rounded-lg border border-line ${disabled ? 'bg-page' : 'bg-card'}`}>
        <button className="grid h-full w-11 place-items-center text-muted hover:text-ink disabled:opacity-40"
          onClick={() => set(value - 0.1)} disabled={disabled || value <= 0} aria-label={t('dialog.less', { label })}><Minus size={16} /></button>
        <input type="number" step="0.1" min="0" max={max} value={value} disabled={disabled}
          onChange={(e) => set(Number(e.target.value) || 0)}
          className="num h-full w-full flex-1 bg-transparent text-center text-[17px] focus:outline-none" aria-label={label} />
        <button className="grid h-full w-11 place-items-center text-muted hover:text-ink disabled:opacity-40"
          onClick={() => set(value + 0.1)} disabled={disabled || value >= max} aria-label={t('dialog.more', { label })}><Plus size={16} /></button>
      </div>
      <p className="mt-1 text-[13px] text-muted">{help}</p>
    </div>
  )
}

function ReserveDialog({ listing, onClose, onConfirm }) {
  const { t, itemName, chainBranch, pickup } = usePrefs()
  const [g, setG] = useState(listing?.guaranteed_left_kg ?? 0)
  const [e, setE] = useState(0)
  const [busy, setBusy] = useState(false)
  if (!listing) return null
  const [chain, branch] = chainBranch(listing.store_id, listing.store_name)
  const name = itemName(listing.item_id, listing.name)
  return (
    <Dialog open onClose={onClose} title={t('dialog.title', { name })}>
      <Photo itemId={listing.item_id} name={name} category={listing.category} className="aspect-[16/7] w-full" />
      <div className="p-6">
        <h2 className="text-xl font-medium">{name}</h2>
        <p className="mt-0.5 text-[15px] text-muted">{t('dialog.line', { chain, branch, price: yen(listing.price_per_kg), pickup: pickup(PICKUP) })}</p>
        <div className="mt-5 space-y-4">
          <Stepper label={t('guaranteed')} help={t('dialog.gHelp')} value={g} max={listing.guaranteed_left_kg}
            onChange={setG} disabled={listing.guaranteed_left_kg === 0} />
          <Stepper label={t('extra')} help={t('dialog.eHelp')} value={e} max={listing.expected_surplus_kg}
            onChange={setE} />
        </div>
        <Button className="mt-6 h-12 w-full" disabled={g + e === 0 || busy}
          onClick={async () => { setBusy(true); await onConfirm(listing, g, e); setBusy(false) }}>
          {busy ? t('dialog.busy') : t('dialog.go', { kg: kg(g + e) })}
        </Button>
      </div>
    </Dialog>
  )
}

function MyReservations({ data, buyer, onNavigate }) {
  const { t, itemName, storeName } = usePrefs()
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl font-bold">{t('mine.title')}</h2>
      {!data?.reservations.length ? (
        <p className="mt-2 text-muted">{t('mine.none', { buyer })}</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-card">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="bg-insight text-[13px] text-muted">
                <tr>{[t('mine.order'), t('item'), t('store'), t('guaranteed'), t('extra'), t('mine.price'), t('mine.cost')].map((h, i) => (
                  <th key={h} className={`px-4 py-3 font-normal ${i > 2 ? 'text-right' : ''}`}>{h}</th>))}</tr>
              </thead>
              <tbody className="num">
                {data.reservations.map((r) => (
                  <tr key={r.order} className="border-t border-line">
                    <td className="px-4 py-3 text-muted">#{r.order}</td>
                    <td className="px-4 py-3">{itemName(r.item_id, r.name)}</td>
                    <td className="px-4 py-3">{storeName(r.store_id, r.store_name)}</td>
                    <td className="px-4 py-3 text-right">{kg(r.guaranteed_kg)}</td>
                    <td className="px-4 py-3 text-right">{kg(r.extra_kg)}</td>
                    <td className="px-4 py-3 text-right">{yen(r.price_per_kg)}/kg</td>
                    <td className="px-4 py-3 text-right">{yen(r.estimated_cost)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-2xl text-[15px] text-muted">
              <span className="font-medium text-ink">{t('mine.sum', { g: kg(data.guaranteed_kg), e: kg(data.extra_kg) })}</span> {t('mine.note')}
            </p>
            <Button variant="secondary" onClick={() => onNavigate('evening')}>
              {t('mine.next')} <ArrowRight size={16} />
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

export default function Marketplace({ onNavigate, onChanged, toast }) {
  const { t, itemName, storeName, buyerType: typeLabel, category: catLabel } = usePrefs()
  const buyers = BUYERS
  const [buyer, setBuyer] = useState('Trattoria Kita')
  const [clock, setClock] = useState('14:00')
  const [category, setCategory] = useState('all')
  const [store, setStore] = useState('all')
  const [sort, setSort] = useState('guaranteed')
  const [data, setData] = useState(null)
  const [mine, setMine] = useState(null)
  const [reserving, setReserving] = useState(null)

  const buyerType = buyers.find((b) => b.buyer === buyer)?.buyer_type ?? 'restaurant'
  const load = useCallback(() => {
    api.listings(buyerType, clock === '16:00').then(setData)
    api.reservations(buyer).then(setMine)
  }, [buyer, buyerType, clock])
  useEffect(load, [load])

  const view = useMemo(() => {
    if (!data) return []
    return data.listings
      .filter((l) => category === 'all' || l.category === category)
      .filter((l) => store === 'all' || l.store_id === store)
      .sort(SORTS[sort].fn)
  }, [data, category, store, sort])

  async function confirm(listing, g, e) {
    try {
      await api.reserve({ buyer, buyer_type: buyerType, store_id: listing.store_id, item_id: listing.item_id,
        guaranteed_kg: g, extra_kg: e })
    } catch (err) {
      toast(t('toast.notReserved', { msg: err.message }), true)
      return
    }
    setReserving(null)
    toast(t('toast.reserved', { kg: kg(g + e), item: itemName(listing.item_id, listing.name).toLowerCase(),
      store: storeName(listing.store_id, listing.store_name) }))
    load(); onChanged()
  }

  if (data && data.listings.length === 0) {
    return (
      <Empty title={t('empty.title')}
        action={<Button onClick={() => onNavigate('board')}>{t('empty.go')} <ArrowRight size={16} /></Button>}>
        {t('empty.body')}
      </Empty>
    )
  }

  const storeOptions = data
    ? [...new Map(data.listings.map((l) => [l.store_id, storeName(l.store_id, l.store_name)])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
    : []

  return (
    <>
      {data ? <Hero data={data} /> : <div className="shimmer mb-8 h-40 rounded-2xl" />}

      <div className="mb-6 flex flex-wrap items-end gap-x-5 gap-y-4">
        <Select label={t('buyingAs')} value={buyer} onChange={setBuyer} className="w-full sm:w-64"
          options={buyers.map((b) => ({ value: b.buyer, label: `${b.buyer} (${typeLabel(b.buyer_type)})` }))} />
        <Select label={t('store')} value={store} onChange={setStore} className="w-[calc(50%-10px)] sm:w-44"
          options={[{ value: 'all', label: t('allStores') }, ...storeOptions.map(([v, l]) => ({ value: v, label: l }))]} />
        <Select label={t('sortBy')} value={sort} onChange={setSort} className="w-[calc(50%-10px)] sm:w-44"
          options={Object.keys(SORTS).map((v) => ({ value: v, label: t(`sort.${v}`) }))} />
        <Segmented label={t('demoClock')} value={clock} onChange={setClock}
          options={[{ value: '14:00', label: '14:00' }, { value: '16:00', label: '16:00' }]} />
      </div>

      <Pills value={category} onChange={setCategory}
        options={CATEGORIES.map((c) => ({ value: c, label: c === 'all' ? t('all') : catLabel(c) }))} />

      <div className="mb-5 mt-8 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-bold">{t('selection')}</h2>
        <span className="text-[15px] text-muted">
          {buyerType === 'processor' ? t('sub.processor') : clock === '16:00' ? t('sub.after') : t('sub.forecast')}
          {data && ` · ${t('sub.count', { n: view.length })}`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data
          ? view.map((l) => (
            <ProductCard key={`${l.store_id}-${l.item_id}`} listing={l} buyerType={buyerType} onReserve={setReserving} />))
          : Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
      </div>
      {data && view.length === 0 && <p className="text-muted">{t('noMatch')}</p>}

      <MyReservations data={mine} buyer={buyer} onNavigate={onNavigate} />
      <ReserveDialog key={reserving ? `${reserving.store_id}-${reserving.item_id}` : 'none'} listing={reserving} onClose={() => setReserving(null)} onConfirm={confirm} />
    </>
  )
}
