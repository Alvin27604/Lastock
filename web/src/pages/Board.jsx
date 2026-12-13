import { useEffect, useState } from 'react'
import { ArrowRight, Check, CloudRain, Sun, TrendingUp } from 'lucide-react'
import { api } from '../api.js'
import { Button, PageHead, Photo, Select, Skeleton } from '../components/ui.jsx'
import { cap, demoDay, kg } from '../lib/format.js'

const COLS = 'grid-cols-[1fr_repeat(3,52px)] gap-x-2 sm:grid-cols-[minmax(180px,230px)_1fr_repeat(3,96px)] sm:gap-x-6'

function Row({ item, scale }) {
  const pct = (v) => `${(v / scale) * 100}%`
  const ReasonIcon = /rain/i.test(item.reason) ? CloudRain : TrendingUp
  return (
    <div className={`grid ${COLS} items-center gap-y-3 border-t border-line px-4 py-4 sm:px-6`}>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Photo itemId={item.item_id} name={item.name} category={item.category} iconSize={22}
          className="aspect-[2/1] w-14 shrink-0 rounded-lg sm:w-[88px]" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-tight sm:text-[16px]">{item.name}</p>
          <p className="mt-0.5 text-[13px] text-muted">{cap(item.category)}</p>
        </div>
      </div>
      <div className="col-span-4 row-start-2 sm:col-span-1 sm:row-start-auto">
        <div className="relative h-2.5 rounded-full bg-[#EEECE3]" role="img"
          aria-label={`${item.on_hand_kg} kg on hand, ${item.expected_surplus_kg} kg expected surplus, ${item.guaranteed_kg} kg guaranteed`}>
          <span className="absolute inset-y-0 left-0 rounded-full bg-[#E2DFD2]" style={{ width: pct(item.on_hand_kg) }} />
          <span className="absolute inset-y-0 rounded-r-full bg-expected"
            style={{ left: pct(item.on_hand_kg - item.expected_surplus_kg), width: pct(item.expected_surplus_kg) }} />
          <span className="absolute inset-y-0 rounded-r-full bg-guaranteed"
            style={{ left: pct(item.on_hand_kg - item.guaranteed_kg), width: pct(item.guaranteed_kg) }} />
        </div>
        <p className="mt-2.5 flex items-start gap-1.5 text-[13px] leading-snug text-muted">
          <ReasonIcon size={14} className="mt-[2px] shrink-0 text-insight-ink" aria-hidden />
          {item.reason}
        </p>
      </div>
      <span className="num text-right text-[15px] text-muted sm:text-[16px]">{item.on_hand_kg.toFixed(1)}</span>
      <span className="num text-right text-[15px] sm:text-[16px]">{item.expected_surplus_kg.toFixed(1)}</span>
      <span className="text-right">
        <span className="num inline-block rounded-full bg-insight px-2 py-0.5 text-[15px] font-semibold text-insight-ink sm:px-3 sm:text-[16px]">
          {item.guaranteed_kg.toFixed(1)}
        </span>
      </span>
    </div>
  )
}

function WeatherCard({ board }) {
  const Icon = board.rain ? CloudRain : Sun
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-insight text-insight-ink"><Icon size={20} /></span>
      <div>
        <p className="text-[15px] font-semibold">{board.rain ? 'Rain forecast' : 'Dry afternoon'}, {board.temp_c}°C</p>
        <p className="text-[13px] text-muted">{board.rain ? 'Fewer shoppers this afternoon' : 'Normal footfall expected'}</p>
      </div>
    </div>
  )
}

export default function Board({ onNavigate, onChanged, toast, storeId, setStoreId }) {
  const [stores, setStores] = useState([])
  const [board, setBoard] = useState(null)
  const [published, setPublished] = useState([])
  const load = () => {
    api.board(storeId).then(setBoard)
    api.state().then((s) => setPublished(s.published_store_ids))
  }
  useEffect(() => { api.stores().then(setStores) }, [])
  useEffect(load, [storeId])

  async function publish(ids) {
    await api.publish(ids)
    toast(ids.length > 1 ? 'Published every store to the marketplace' : `Published ${board.store_name}`)
    load(); onChanged()
  }

  const scale = board ? Math.max(...board.items.map((i) => i.on_hand_kg)) : 1
  return (
    <>
      <Select label="Store" value={storeId} onChange={setStoreId} className="mb-6 w-full sm:w-64"
        options={stores.map((s) => ({ value: s.store_id, label: s.name }))} />
      {!board ? <Skeleton className="h-96" /> : (
        <>
          <p className="mb-2 text-[13px] font-medium text-insight-ink">Store operations, {demoDay(board.date)} at 14:00</p>
          <PageHead title="Surplus forecast" aside={<WeatherCard board={board} />}>
            {board.store_name}. Expected surplus at closing is <b className="font-semibold text-forest">{kg(board.expected_surplus_kg)}</b>,
            and you can promise buyers <b className="font-semibold text-forest">{kg(board.guaranteed_kg)}</b>.
          </PageHead>

          <div className="overflow-hidden rounded-2xl border border-line bg-white">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
              <h2 className="font-display text-[19px] font-bold">Inventory forecast</h2>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-guaranteed" />Guaranteed to buyers</span>
                <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-expected" />Expected surplus</span>
                <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-[#E2DFD2]" />Sells before closing</span>
              </div>
            </div>
            <div className={`grid ${COLS} border-t border-line bg-cream/60 px-4 py-2.5 text-right text-[12px] text-muted sm:px-6 sm:text-[13px]`}>
              <span className="text-left">Item</span><span className="hidden text-left sm:block">Surplus forecast and reasoning</span>
              <span>On hand</span><span>Expected</span><span><span className="sm:hidden">Guar.</span><span className="hidden sm:inline">Guaranteed</span></span>
            </div>
            {board.items.map((i) => <Row key={i.item_id} item={i} scale={scale} />)}
            <p className="border-t border-line px-4 py-3 text-[12px] text-muted sm:px-6">All amounts in kg.</p>
          </div>

          <div className="mt-6">
            {board.published ? (
              <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-insight px-5 py-4">
                <Check size={18} className="text-insight-ink" />
                <p className="flex-1 text-[15px]">
                  Published. Buyers can reserve these {board.items.length} items until closing.{' '}
                  <span className="text-muted">{published.length} of {stores.length} stores are live.</span>
                </p>
                {published.length < stores.length && (
                  <Button variant="ghost" onClick={() => publish(stores.map((s) => s.store_id))}>Publish the other stores too</Button>
                )}
                <Button onClick={() => onNavigate('marketplace')}>Open the marketplace <ArrowRight size={16} /></Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button className="h-12" onClick={() => publish([storeId])}>Publish {board.items.length} items to the marketplace</Button>
                <Button variant="ghost" onClick={() => publish(stores.map((s) => s.store_id))}
                  title="Demo shortcut: puts every store's board on the marketplace">Publish all stores</Button>
                <p className="w-full text-[13px] text-muted">Buyers see the guaranteed and expected kilograms. Pickup is tomorrow 08:00 to 10:00.</p>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
