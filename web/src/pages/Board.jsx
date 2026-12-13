import { useEffect, useState } from 'react'
import { ArrowRight, Check, CloudRain, Sun, TrendingUp } from 'lucide-react'
import { api, PICKUP } from '../api.js'
import { Button, PageHead, Photo, Select, Skeleton } from '../components/ui.jsx'
import { kg } from '../lib/format.js'
import { usePrefs } from '../lib/prefs.jsx'

const COLS = 'grid-cols-[1fr_repeat(3,52px)] gap-x-2 sm:grid-cols-[minmax(180px,230px)_1fr_repeat(3,96px)] sm:gap-x-6'

function Row({ item, scale }) {
  const { itemName, category, reason } = usePrefs()
  const name = itemName(item.item_id, item.name)
  const pct = (v) => `${(v / scale) * 100}%`
  const ReasonIcon = /rain/i.test(item.reason) ? CloudRain : TrendingUp
  return (
    <div className={`grid ${COLS} items-center gap-y-3 border-t border-line px-4 py-4 sm:px-6`}>
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <Photo itemId={item.item_id} name={name} category={item.category} iconSize={22}
          className="aspect-[2/1] w-14 shrink-0 rounded-lg sm:w-[88px]" />
        <div className="min-w-0">
          <p className="text-[15px] font-semibold leading-tight sm:text-[16px]">{name}</p>
          <p className="mt-0.5 text-[13px] text-muted">{category(item.category)}</p>
        </div>
      </div>
      <div className="col-span-4 row-start-2 sm:col-span-1 sm:row-start-auto">
        <div className="relative h-2.5 rounded-full bg-track" role="img"
          aria-label={`${item.on_hand_kg} kg on hand, ${item.expected_surplus_kg} kg expected surplus, ${item.guaranteed_kg} kg guaranteed`}>
          <span className="absolute inset-y-0 left-0 rounded-full bg-track-2" style={{ width: pct(item.on_hand_kg) }} />
          <span className="absolute inset-y-0 rounded-r-full bg-expected"
            style={{ left: pct(item.on_hand_kg - item.expected_surplus_kg), width: pct(item.expected_surplus_kg) }} />
          <span className="absolute inset-y-0 rounded-r-full bg-guaranteed"
            style={{ left: pct(item.on_hand_kg - item.guaranteed_kg), width: pct(item.guaranteed_kg) }} />
        </div>
        <p className="mt-2.5 flex items-start gap-1.5 text-[13px] leading-snug text-muted">
          <ReasonIcon size={14} className="mt-[2px] shrink-0 text-insight-ink" aria-hidden />
          {reason(item.reason)}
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
  const { t } = usePrefs()
  const Icon = board.rain ? CloudRain : Sun
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card px-4 py-3">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-insight text-insight-ink"><Icon size={20} /></span>
      <div>
        <p className="text-[15px] font-semibold">{board.rain ? t('weather.rain') : t('weather.dry')}, {board.temp_c}°C</p>
        <p className="text-[13px] text-muted">{board.rain ? t('weather.rainNote') : t('weather.dryNote')}</p>
      </div>
    </div>
  )
}

export default function Board({ onNavigate, onChanged, toast, storeId, setStoreId }) {
  const { t, storeName, day, pickup } = usePrefs()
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
    toast(ids.length > 1 ? t('toast.publishedAll') : t('toast.published', { store: storeName(board.store_id, board.store_name) }))
    load(); onChanged()
  }

  const scale = board ? Math.max(...board.items.map((i) => i.on_hand_kg)) : 1
  return (
    <>
      <Select label={t('store')} value={storeId} onChange={setStoreId} className="mb-6 w-full sm:w-64"
        options={stores.map((s) => ({ value: s.store_id, label: storeName(s.store_id, s.name) }))} />
      {!board ? <Skeleton className="h-96" /> : (
        <>
          <p className="mb-2 text-[13px] font-medium text-insight-ink">{t('board.eyebrow', { day: day(board.date) })}</p>
          <PageHead title={t('board.title')} aside={<WeatherCard board={board} />}>
            {t('board.lead', { store: storeName(board.store_id, board.store_name),
              exp: <b className="font-semibold text-ink">{kg(board.expected_surplus_kg)}</b>,
              g: <b className="font-semibold text-ink">{kg(board.guaranteed_kg)}</b> })}
          </PageHead>

          <div className="overflow-hidden rounded-2xl border border-line bg-card">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 sm:px-6">
              <h2 className="font-display text-[19px] font-bold">{t('board.card')}</h2>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
                <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-guaranteed" />{t('legend.guaranteed')}</span>
                <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-expected" />{t('legend.expected')}</span>
                <span className="inline-flex items-center gap-2"><i className="h-2 w-4 rounded-full bg-track-2" />{t('legend.sells')}</span>
              </div>
            </div>
            <div className={`grid ${COLS} border-t border-line bg-page/60 px-4 py-2.5 text-right text-[12px] text-muted sm:px-6 sm:text-[13px]`}>
              <span className="text-left">{t('item')}</span><span className="hidden text-left sm:block">{t('col.reason')}</span>
              <span>{t('col.onHand')}</span><span>{t('expected')}</span>
              <span><span className="sm:hidden">{t('col.guarShort')}</span><span className="hidden sm:inline">{t('guaranteed')}</span></span>
            </div>
            {board.items.map((i) => <Row key={i.item_id} item={i} scale={scale} />)}
            <p className="border-t border-line px-4 py-3 text-[12px] text-muted sm:px-6">{t('board.kgNote')}</p>
          </div>

          <div className="mt-6">
            {board.published ? (
              <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-insight px-5 py-4">
                <Check size={18} className="text-insight-ink" />
                <p className="flex-1 text-[15px]">
                  {t('board.published', { n: board.items.length })}{' '}
                  <span className="text-muted">{t('board.live', { a: published.length, b: stores.length })}</span>
                </p>
                {published.length < stores.length && (
                  <Button variant="ghost" onClick={() => publish(stores.map((s) => s.store_id))}>{t('board.publishOthers')}</Button>
                )}
                <Button onClick={() => onNavigate('marketplace')}>{t('board.openMarket')} <ArrowRight size={16} /></Button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Button className="h-12" onClick={() => publish([storeId])}>{t('board.publish', { n: board.items.length })}</Button>
                <Button variant="ghost" onClick={() => publish(stores.map((s) => s.store_id))}
                  title={t('board.publishAllTip')}>{t('board.publishAll')}</Button>
                <p className="w-full text-[13px] text-muted">{t('board.hint', { pickup: pickup(PICKUP) })}</p>
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}
