import { useEffect, useState } from 'react'
import { ArrowRight, Check, CloudRain, Sun } from 'lucide-react'
import { api } from '../api.js'
import { Button, PageHead, Photo, Select, Skeleton } from '../components/ui.jsx'
import { cap, demoDay, kg } from '../lib/format.js'

function Row({ item, scale }) {
  const pct = (v) => `${(v / scale) * 100}%`
  return (
    <div className="grid grid-cols-[1fr_repeat(3,48px)] items-center gap-x-2 gap-y-3 border-t border-line py-4
      sm:grid-cols-[minmax(170px,220px)_1fr_repeat(3,88px)] sm:gap-x-5">
      <div className="flex min-w-0 items-center gap-3">
        <Photo itemId={item.item_id} name={item.name} category={item.category} iconSize={22}
          className="aspect-[4/3] w-11 shrink-0 rounded-lg sm:w-16" />
        <div className="min-w-0">
          <p className="text-[15px] font-medium leading-tight sm:text-[16px]">{item.name}</p>
          <p className="text-[13px] text-muted">{cap(item.category)}</p>
        </div>
      </div>
      <div className="col-span-4 row-start-2 sm:col-span-1 sm:row-start-auto">
        <div className="relative h-[9px] rounded-full" role="img"
          aria-label={`${item.on_hand_kg} kg on hand, ${item.expected_surplus_kg} kg expected surplus, ${item.guaranteed_kg} kg guaranteed`}>
          <span className="absolute inset-y-0 left-0 rounded-full bg-[#E6E3D7]" style={{ width: pct(item.on_hand_kg) }} />
          <span className="absolute inset-y-0 rounded-r-full bg-expected"
            style={{ left: pct(item.on_hand_kg - item.expected_surplus_kg), width: pct(item.expected_surplus_kg) }} />
          <span className="absolute inset-y-0 rounded-r-full bg-guaranteed"
            style={{ left: pct(item.on_hand_kg - item.guaranteed_kg), width: pct(item.guaranteed_kg) }} />
        </div>
        <p className="mt-2.5 text-[13px] leading-snug text-muted">{item.reason}</p>
      </div>
      <span className="num text-right text-[16px]">{item.on_hand_kg.toFixed(1)}</span>
      <span className="num text-right text-[16px]">{item.expected_surplus_kg.toFixed(1)}</span>
      <span className="num text-right text-[16px] font-semibold">{item.guaranteed_kg.toFixed(1)}</span>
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
  const Weather = board?.rain ? CloudRain : Sun
  return (
    <>
      <Select label="Store" value={storeId} onChange={setStoreId} className="mb-6 w-full sm:w-64"
        options={stores.map((s) => ({ value: s.store_id, label: s.name }))} />
      {!board ? <Skeleton className="h-96" /> : (
        <>
          <PageHead title={`Surplus board, ${board.store_name}`}>
            <span className="inline-flex items-center gap-1.5 align-[-2px]"><Weather size={16} /></span>{' '}
            {demoDay(board.date)} at 14:00. {board.rain ? 'Rain' : 'Dry'} this afternoon, {board.temp_c}°C.
            Expected surplus at closing is <b className="font-semibold text-forest">{kg(board.expected_surplus_kg)}</b>,
            and you can promise buyers <b className="font-semibold text-forest">{kg(board.guaranteed_kg)}</b>.
          </PageHead>

          <div className="rounded-2xl border border-line bg-white px-4 pb-2 sm:px-6">
            <div className="flex flex-wrap gap-x-5 gap-y-1 py-4 text-[13px] text-muted">
              <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-[#E6E3D7]" />Sells before closing</span>
              <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-expected" />Expected surplus</span>
              <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-guaranteed" />Guaranteed to buyers</span>
            </div>
            <div className="grid grid-cols-[1fr_repeat(3,48px)] gap-x-2 pb-2 text-right text-[12px] text-muted
              sm:grid-cols-[minmax(170px,220px)_1fr_repeat(3,88px)] sm:gap-x-5 sm:text-[13px]">
              <span className="text-left">Item</span><span className="hidden sm:block" />
              <span>On hand</span><span>Expected</span><span><span className="sm:hidden">Guar.</span><span className="hidden sm:inline">Guaranteed</span></span>
            </div>
            {board.items.map((i) => <Row key={i.item_id} item={i} scale={scale} />)}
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
