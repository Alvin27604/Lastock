import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { api } from '../api.js'
import { Button, Empty, PageHead, Skeleton } from '../components/ui.jsx'
import { kg, pct, yen } from '../lib/format.js'

// Pitch deck headline figures, shown next to the model for comparison.
const DECK = { kg_sold: '≈ 2 t', net_value: '≈ ¥0.3m' }
// Show a rate only when the API sends it.
const rate = (label, value, fmt) => (value == null ? label : `${label}, ${fmt(value)}`)

function Line({ label, value, strong, rule }) {
  return (
    <div className={`flex justify-between gap-4 py-1.5 ${rule === 'dashed' ? 'mt-1 border-t border-dashed border-[#CFCBBD] pt-2.5' : ''}
      ${rule === 'total' ? 'mt-2 border-t-2 border-forest pt-3' : ''}`}>
      <span className={strong ? 'text-lg font-semibold' : 'text-muted'}>{label}</span>
      <span className={`num whitespace-nowrap ${strong ? 'text-xl font-semibold' : ''}`}>{value}</span>
    </div>
  )
}

// Today's result as a till receipt: every figure comes from the API.
function Receipt({ t }) {
  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-white px-6 pb-5 pt-6 text-[15px] sm:px-7">
      <div className="mb-4 text-center">
        <img src="/logo.png" alt="ラストック" className="mx-auto h-7 w-auto" />
        <p className="mt-2 text-[13px] text-muted">Today&rsquo;s evening count</p>
      </div>
      <Line label={`Sales to buyers, ${kg(t.kg_sold)}`} value={yen(t.buyer_spend)} />
      <Line label={rate('Commission to ラストック', t.commission_rate, pct)} value={yen(-t.commission)} />
      <Line label="Store keeps" value={yen(t.store_revenue)} rule="dashed" />
      <Line label={rate('Disposal avoided', t.disposal_cost_per_kg, (v) => `¥${v}/kg`)} value={yen(t.disposal_avoided)} />
      <Line label={rate('Staff time', t.staff_min_per_day, (v) => `${v} min per store`)} value={yen(-t.staff_cost)} />
      <Line label="Net value" value={yen(t.net_value)} strong rule="total" />
      <p className="mt-4 text-center text-[13px] text-muted">Free to join. ラストック earns only when the store sells.</p>
    </div>
  )
}

function Pilot({ p }) {
  const rows = [
    ['Surplus sold', `${(p.kg_sold / 1000).toFixed(1)} t`, DECK.kg_sold],
    ['Value to the store per kg', yen(p.store_value_per_kg), null],
    ['Staff time over the pilot', yen(-p.staff_cost), null],
    ['Net value over the pilot', `¥${(p.net_value / 1e6).toFixed(2)}m`, DECK.net_value],
  ]
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl font-bold">The {p.stores}-store pilot, {p.days / 7} weeks</h2>
      <p className="mt-1.5 text-[15px] text-muted">
        {p.stores} stores over {p.days} days, using the same assumptions and arithmetic as the pitch deck.
      </p>
      <div className="mt-5 max-w-2xl overflow-hidden rounded-2xl border border-line bg-white">
        <table className="w-full text-[15px]">
          <thead className="bg-insight text-[13px] text-muted">
            <tr><th className="px-5 py-3 text-left font-normal" /><th className="px-5 py-3 text-right font-normal">This model</th>
              <th className="px-5 py-3 text-right font-normal">Pitch deck</th></tr>
          </thead>
          <tbody className="num">
            {rows.map(([l, v, d]) => (
              <tr key={l} className="border-t border-line">
                <td className="px-5 py-3.5">{l}</td>
                <td className="px-5 py-3.5 text-right text-lg font-semibold">{v}</td>
                <td className="px-5 py-3.5 text-right text-muted">
                  {d && <span className="inline-flex items-center gap-1.5 whitespace-nowrap">{d}<Check size={15} className="text-guaranteed" /></span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export default function NetValue({ onNavigate }) {
  const [data, setData] = useState(null)
  useEffect(() => { api.netValue().then(setData) }, [])
  if (!data) return <Skeleton className="h-96" />
  const t = data.today
  return (
    <>
      {!t ? (
        <>
          <PageHead title="Net value">What the store gains from selling surplus through ラストック.</PageHead>
          <Empty title="No evening count yet"
            action={<Button onClick={() => onNavigate('evening')}>Go to the evening count <ArrowRight size={16} /></Button>}>
            Today&rsquo;s net value appears once a store confirms its evening count. The pilot projection below works from the deck&rsquo;s assumptions.
          </Empty>
        </>
      ) : (
        <>
          <PageHead title="Net value">
            Today the stores sold <b className="font-semibold text-forest">{kg(t.kg_sold)}</b> of
            surplus and donated <b className="font-semibold text-forest">{kg(t.kg_donated)}</b>. Here is what that is worth to the store.
          </PageHead>
          <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
            <Receipt t={t} />
            <div className="max-w-md space-y-4 pt-1 text-[15px] leading-relaxed text-muted">
              <p><span className="font-medium text-forest">How to read it.</span> The store keeps most of every sale after
                the ラストック commission, and no longer pays to have the surplus incinerated. The only cost is a few minutes of
                staff time a day for the 14:00 board and the evening count.</p>
              {t.kg_donated > 0 && <p>{kg(t.kg_donated)} went to donation. It avoids disposal too, but the deck counts only sold
                kilograms, so it is left out of the net value.</p>}
              <Button variant="ghost" className="-ml-3" onClick={() => onNavigate('marketplace')}>
                <ArrowLeft size={16} /> Back to the marketplace
              </Button>
            </div>
          </div>
        </>
      )}
      <Pilot p={data.pilot} />
    </>
  )
}
