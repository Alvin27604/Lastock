import { useCallback, useEffect, useMemo, useState } from 'react'
import { ArrowRight, Minus, Plus } from 'lucide-react'
import { api } from '../api.js'
import ProductCard, { CardSkeleton } from '../components/ProductCard.jsx'
import { Button, Dialog, Empty, Photo, Pills, Segmented, Select } from '../components/ui.jsx'
import { chainBranch, kg, yen } from '../lib/format.js'

const CATEGORIES = ['all', 'produce', 'bakery', 'meat', 'seafood']
const SORTS = {
  guaranteed: { label: 'Most guaranteed', fn: (a, b) => b.guaranteed_left_kg - a.guaranteed_left_kg || b.expected_surplus_kg - a.expected_surplus_kg },
  price: { label: 'Lowest price', fn: (a, b) => a.price_per_kg - b.price_per_kg },
  name: { label: 'Item name', fn: (a, b) => a.name.localeCompare(b.name) || a.store_name.localeCompare(b.store_name) },
}

function Hero({ data }) {
  const stats = [
    [data.listings.length, 'listings'],
    [kg(data.guaranteed_left_kg), 'guaranteed, still free'],
    [data.store_count, data.store_count === 1 ? 'store' : 'stores'],
    [data.pickup.split(' ')[0], 'pickup tomorrow'],
  ]
  return (
    <section className="mb-8 overflow-hidden rounded-2xl bg-forest px-6 py-7 text-cream sm:px-9 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
        <div className="max-w-xl">
          <h1 className="font-display text-[28px] font-bold leading-tight tracking-[.01em] sm:text-[34px]">
            Tomorrow&rsquo;s surplus, sold today.
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-cream/75">
            Fresh surplus from Yamabuki supermarkets, reserved this afternoon and collected tomorrow {data.pickup}.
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
  const set = (v) => onChange(Math.round(Math.min(Math.max(v, 0), max) * 10) / 10)
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{label}</span>
        <span className="text-muted">up to {kg(max)}</span></div>
      <div className={`flex h-11 items-center rounded-lg border border-line ${disabled ? 'bg-cream' : 'bg-white'}`}>
        <button className="grid h-full w-11 place-items-center text-muted hover:text-forest disabled:opacity-40"
          onClick={() => set(value - 0.1)} disabled={disabled || value <= 0} aria-label={`Less ${label}`}><Minus size={16} /></button>
        <input type="number" step="0.1" min="0" max={max} value={value} disabled={disabled}
          onChange={(e) => set(Number(e.target.value) || 0)}
          className="num h-full w-full flex-1 bg-transparent text-center text-[17px] focus:outline-none" aria-label={label} />
        <button className="grid h-full w-11 place-items-center text-muted hover:text-forest disabled:opacity-40"
          onClick={() => set(value + 0.1)} disabled={disabled || value >= max} aria-label={`More ${label}`}><Plus size={16} /></button>
      </div>
      <p className="mt-1 text-[13px] text-muted">{help}</p>
    </div>
  )
}

function ReserveDialog({ listing, onClose, onConfirm }) {
  const [g, setG] = useState(listing?.guaranteed_left_kg ?? 0)
  const [e, setE] = useState(0)
  const [busy, setBusy] = useState(false)
  if (!listing) return null
  const [chain, branch] = chainBranch(listing.store_name)
  return (
    <Dialog open onClose={onClose} title={`Reserve ${listing.name}`}>
      <Photo itemId={listing.item_id} name={listing.name} category={listing.category} className="aspect-[16/7] w-full" />
      <div className="p-6">
        <h2 className="text-xl font-medium">{listing.name}</h2>
        <p className="mt-0.5 text-[15px] text-muted">{chain} · {branch}. {yen(listing.price_per_kg)}/kg, collect tomorrow 08:00 to 10:00.</p>
        <div className="mt-5 space-y-4">
          <Stepper label="Guaranteed" help="The store promises this amount." value={g} max={listing.guaranteed_left_kg}
            onChange={setG} disabled={listing.guaranteed_left_kg === 0} />
          <Stepper label="Extra" help="Filled only if the evening count allows." value={e} max={listing.expected_surplus_kg}
            onChange={setE} />
        </div>
        <Button className="mt-6 h-12 w-full" disabled={g + e === 0 || busy}
          onClick={async () => { setBusy(true); await onConfirm(listing, g, e); setBusy(false) }}>
          {busy ? 'Reserving…' : `Reserve ${kg(g + e)}`}
        </Button>
      </div>
    </Dialog>
  )
}

function MyReservations({ data, buyer, onNavigate }) {
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl font-bold">Your reservations</h2>
      {!data?.reservations.length ? (
        <p className="mt-2 text-muted">{buyer} has not reserved anything yet.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="bg-insight text-[13px] text-muted">
                <tr>{['Order', 'Item', 'Store', 'Guaranteed', 'Extra', 'Price', 'Estimated cost'].map((h, i) => (
                  <th key={h} className={`px-4 py-3 font-normal ${i > 2 ? 'text-right' : ''}`}>{h}</th>))}</tr>
              </thead>
              <tbody className="num">
                {data.reservations.map((r) => (
                  <tr key={r.order} className="border-t border-line">
                    <td className="px-4 py-3 text-muted">#{r.order}</td>
                    <td className="px-4 py-3">{r.name}</td>
                    <td className="px-4 py-3">{r.store_name}</td>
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
              <span className="font-medium text-forest">{kg(data.guaranteed_kg)} guaranteed and {kg(data.extra_kg)} extra,
              about {yen(data.estimated_cost)}.</span> Extra kilograms are filled only if the evening count allows,
              so the final bill can be lower.
            </p>
            <Button variant="secondary" onClick={() => onNavigate('evening')}>
              Stores close: run the evening count <ArrowRight size={16} />
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

export default function Marketplace({ onNavigate, onChanged, toast }) {
  const [buyers, setBuyers] = useState([])
  const [buyer, setBuyer] = useState('Trattoria Kita')
  const [clock, setClock] = useState('14:00')
  const [category, setCategory] = useState('all')
  const [store, setStore] = useState('all')
  const [sort, setSort] = useState('guaranteed')
  const [data, setData] = useState(null)
  const [mine, setMine] = useState(null)
  const [reserving, setReserving] = useState(null)

  const buyerType = buyers.find((b) => b.buyer === buyer)?.buyer_type ?? 'restaurant'
  useEffect(() => { api.buyers().then(setBuyers) }, [])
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
    await api.reserve({ buyer, buyer_type: buyerType, store_id: listing.store_id, item_id: listing.item_id,
      guaranteed_kg: g, extra_kg: e, after_1600: clock === '16:00' })
    setReserving(null)
    toast(`Reserved ${kg(g + e)} ${listing.name.toLowerCase()} from ${listing.store_name}`)
    load(); onChanged()
  }

  if (data && data.listings.length === 0) {
    return (
      <Empty title="Nothing is listed yet"
        action={<Button onClick={() => onNavigate('board')}>Go to the surplus board <ArrowRight size={16} /></Button>}>
        Stores publish their surplus board at 14:00. Publish one from the store view and it appears here.
      </Empty>
    )
  }

  const storeOptions = data
    ? [...new Map(data.listings.map((l) => [l.store_id, l.store_name])).entries()].sort((a, b) => a[1].localeCompare(b[1]))
    : []

  return (
    <>
      {data ? <Hero data={data} /> : <div className="shimmer mb-8 h-40 rounded-2xl" />}

      <div className="mb-6 flex flex-wrap items-end gap-x-5 gap-y-4">
        <Select label="Buying as" value={buyer} onChange={setBuyer} className="w-full sm:w-64"
          options={buyers.map((b) => ({ value: b.buyer, label: `${b.buyer} (${b.buyer_type})` }))} />
        <Select label="Store" value={store} onChange={setStore} className="w-[calc(50%-10px)] sm:w-44"
          options={[{ value: 'all', label: 'All stores' }, ...storeOptions.map(([v, l]) => ({ value: v, label: l }))]} />
        <Select label="Sort by" value={sort} onChange={setSort} className="w-[calc(50%-10px)] sm:w-44"
          options={Object.entries(SORTS).map(([v, s]) => ({ value: v, label: s.label }))} />
        <Segmented label="Demo clock" value={clock} onChange={setClock}
          options={[{ value: '14:00', label: '14:00' }, { value: '16:00', label: '16:00' }]} />
      </div>

      <Pills value={category} onChange={setCategory}
        options={CATEGORIES.map((c) => ({ value: c, label: c === 'all' ? 'All' : c[0].toUpperCase() + c.slice(1) }))} />

      <div className="mb-5 mt-8 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-bold">Tomorrow&rsquo;s selection</h2>
        <span className="text-[15px] text-muted">
          {buyerType === 'processor' ? 'Processor prices' : clock === '16:00' ? 'Prices after 16:00' : 'Forecast inventory'}
          {data && ` · ${view.length} listings`}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {data
          ? view.map((l) => (
            <ProductCard key={`${l.store_id}-${l.item_id}`} listing={l} buyerType={buyerType} onReserve={setReserving} />))
          : Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
      </div>
      {data && view.length === 0 && <p className="text-muted">No listings match these filters.</p>}

      <MyReservations data={mine} buyer={buyer} onNavigate={onNavigate} />
      <ReserveDialog key={reserving ? `${reserving.store_id}-${reserving.item_id}` : 'none'} listing={reserving} onClose={() => setReserving(null)} onConfirm={confirm} />
    </>
  )
}
