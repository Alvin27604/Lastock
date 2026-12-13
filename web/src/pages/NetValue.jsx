import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { api } from '../api.js'
import { Button, Empty, PageHead, Skeleton } from '../components/ui.jsx'
import { kg, pct, yen } from '../lib/format.js'
import { usePrefs } from '../lib/prefs.jsx'

// Pitch deck headline figures, shown next to the model for comparison.
const DECK = { kg_sold: '≈ 2 t', net_value: { en: '≈ ¥0.3m', ja: '≈ 30万円' } }
// Show a rate only when the API sends it.
const rate = (label, value, fmt) => (value == null ? label : `${label}, ${fmt(value)}`)

function Line({ label, value, strong, rule }) {
  return (
    <div className={`flex justify-between gap-4 py-1.5 ${rule === 'dashed' ? 'mt-1 border-t border-dashed border-rule pt-2.5' : ''}
      ${rule === 'total' ? 'mt-2 border-t-2 border-ink pt-3' : ''}`}>
      <span className={strong ? 'text-lg font-semibold' : 'text-muted'}>{label}</span>
      <span className={`num whitespace-nowrap ${strong ? 'text-xl font-semibold' : ''}`}>{value}</span>
    </div>
  )
}

// Today's result as a till receipt: every figure comes from the API.
function Receipt({ t: today }) {
  const { t } = usePrefs()
  const d = today
  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-card px-6 pb-5 pt-6 text-[15px] sm:px-7">
      <div className="mb-4 text-center">
        <img src="/logo.png" alt="ラストック" className="mx-auto h-7 w-auto dark:hidden" />
        <img src="/logo-light.png" alt="ラストック" className="mx-auto hidden h-7 w-auto dark:block" />
        <p className="mt-2 text-[13px] text-muted">{t('net.receipt')}</p>
      </div>
      <Line label={t('net.sales', { kg: kg(d.kg_sold) })} value={yen(d.buyer_spend)} />
      <Line label={rate(t('net.commission'), d.commission_rate, pct)} value={yen(-d.commission)} />
      <Line label={t('net.keeps')} value={yen(d.store_revenue)} rule="dashed" />
      <Line label={rate(t('net.disposal'), d.disposal_cost_per_kg, (v) => `¥${v}/kg`)} value={yen(d.disposal_avoided)} />
      <Line label={rate(t('net.staff'), d.staff_min_per_day, (v) => t('net.staffRate', { v }))} value={yen(-d.staff_cost)} />
      <Line label={t('net.title')} value={yen(d.net_value)} strong rule="total" />
      <p className="mt-4 text-center text-[13px] text-muted">{t('net.free')}</p>
    </div>
  )
}

function Pilot({ p }) {
  const { t, lang } = usePrefs()
  const net = lang === 'ja' ? `${Math.round(p.net_value / 1e4).toLocaleString('en-US')}万円` : `¥${(p.net_value / 1e6).toFixed(2)}m`
  const rows = [
    [t('pilot.sold'), `${(p.kg_sold / 1000).toFixed(1)} t`, DECK.kg_sold],
    [t('pilot.perKg'), yen(p.store_value_per_kg), null],
    [t('pilot.staff'), yen(-p.staff_cost), null],
    [t('pilot.net'), net, DECK.net_value[lang]],
  ]
  return (
    <section className="mt-14">
      <h2 className="font-display text-2xl font-bold">{t('pilot.title', { s: p.stores, w: p.days / 7 })}</h2>
      <p className="mt-1.5 text-[15px] text-muted">
        {t('pilot.lead', { s: p.stores, d: p.days })}
      </p>
      <div className="mt-5 max-w-2xl overflow-hidden rounded-2xl border border-line bg-card">
        <table className="w-full text-[15px]">
          <thead className="bg-insight text-[13px] text-muted">
            <tr><th className="px-5 py-3 text-left font-normal" /><th className="px-5 py-3 text-right font-normal">{t('pilot.model')}</th>
              <th className="px-5 py-3 text-right font-normal">{t('pilot.deck')}</th></tr>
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
  const { t: tr } = usePrefs()
  const [data, setData] = useState(null)
  useEffect(() => { api.netValue().then(setData) }, [])
  if (!data) return <Skeleton className="h-96" />
  const t = data.today
  return (
    <>
      {!t ? (
        <>
          <PageHead title={tr('net.title')}>{tr('net.emptyLead')}</PageHead>
          <Empty title={tr('net.emptyTitle')}
            action={<Button onClick={() => onNavigate('evening')}>{tr('net.emptyGo')} <ArrowRight size={16} /></Button>}>
            {tr('net.emptyBody')}
          </Empty>
        </>
      ) : (
        <>
          <PageHead title={tr('net.title')}>
            {tr('net.lead', { sold: <b className="font-semibold text-ink">{kg(t.kg_sold)}</b>,
              don: <b className="font-semibold text-ink">{kg(t.kg_donated)}</b> })}
          </PageHead>
          <div className="flex flex-wrap items-start gap-x-12 gap-y-6">
            <Receipt t={t} />
            <div className="max-w-md space-y-4 pt-1 text-[15px] leading-relaxed text-muted">
              <p><span className="font-medium text-ink">{tr('net.howTitle')}</span> {tr('net.how')}</p>
              {t.kg_donated > 0 && <p>{tr('net.donated', { kg: kg(t.kg_donated) })}</p>}
              <Button variant="ghost" className="-ml-3" onClick={() => onNavigate('marketplace')}>
                <ArrowLeft size={16} /> {tr('net.back')}
              </Button>
            </div>
          </div>
        </>
      )}
      <Pilot p={data.pilot} />
    </>
  )
}
