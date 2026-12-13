import { useEffect, useState } from 'react'
import { ArrowRight, TriangleAlert } from 'lucide-react'
import { api } from '../api.js'
import { Button, PageHead, Photo, Select, Skeleton } from '../components/ui.jsx'
import { cap, kg, pct } from '../lib/format.js'

const KINDS = [
  ['guaranteed', 'Guaranteed', 'bg-guaranteed'],
  ['extra', 'Extra', 'bg-expected'],
  ['donation', 'Donation', 'bg-donation'],
]

function Result({ result, items, onNavigate }) {
  const byItem = items.map((it) => {
    const rows = result.allocation.filter((a) => a.item_id === it.item_id)
    const parts = Object.fromEntries(KINDS.map(([k]) => [k, rows.filter((r) => r.kind === k).reduce((s, r) => s + r.kg, 0)]))
    return { ...it, parts, total: parts.guaranteed + parts.extra + parts.donation }
  }).sort((a, b) => b.total - a.total)
  const scale = Math.max(...byItem.map((i) => i.total), 0.1)
  const sold = result.allocation.filter((a) => a.kind !== 'donation')
  const ok = result.fill_rate === null || result.fill_rate >= result.fill_target

  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl font-bold">Who collects what tomorrow</h2>
      <dl className="mt-4 flex flex-wrap gap-x-12 gap-y-4">
        <div><dd className="num text-3xl font-semibold">{kg(result.kg_to_buyers)}</dd><dt className="text-sm text-muted">to buyers</dt></div>
        <div><dd className="num text-3xl font-semibold">{kg(result.kg_donated)}</dd><dt className="text-sm text-muted">to donation</dt></div>
        {result.fill_rate !== null && (
          <div><dd className={`num text-3xl font-semibold ${ok ? 'text-guaranteed' : 'text-vermilion'}`}>{pct(result.fill_rate)}</dd>
            <dt className="text-sm text-muted">of guaranteed kg delivered, target {pct(result.fill_target)}</dt></div>
        )}
      </dl>

      <div className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          {KINDS.map(([k, l, c]) => <span key={k} className="inline-flex items-center gap-2"><i className={`h-2 w-4 rounded-full ${c}`} />{l}</span>)}
        </div>
        <div className="space-y-3">
          {byItem.map((it) => (
            <div key={it.item_id} className="grid grid-cols-[110px_1fr_56px] items-center gap-3 sm:grid-cols-[180px_1fr_64px]">
              <span className="truncate text-[15px]">
                {it.name}
                {result.below_guarantee.includes(it.item_id) && <small className="block text-[12px] text-vermilion">below the guarantee</small>}
              </span>
              <span className="flex h-3 overflow-hidden rounded-full">
                {KINDS.map(([k, l, c]) => it.parts[k] > 0 && (
                  <i key={k} className={`${c} h-full`} style={{ width: `${(it.parts[k] / scale) * 100}%` }} title={`${l}: ${kg(it.parts[k])}`} />
                ))}
              </span>
              <span className="num text-right text-[15px]">{kg(it.total)}</span>
            </div>
          ))}
        </div>
      </div>

      {sold.length > 0 && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full min-w-[480px] text-left text-[15px]">
            <thead className="bg-insight text-[13px] text-muted">
              <tr><th className="px-4 py-3 font-normal">Buyer</th><th className="px-4 py-3 font-normal">Item</th>
                <th className="px-4 py-3 font-normal">Filled as</th><th className="px-4 py-3 text-right font-normal">Kilograms</th></tr>
            </thead>
            <tbody>
              {sold.map((a, i) => (
                <tr key={i} className="border-t border-line">
                  <td className="px-4 py-3">{a.buyer}</td><td className="px-4 py-3">{a.name}</td>
                  <td className="px-4 py-3">{cap(a.kind)}</td><td className="num px-4 py-3 text-right">{kg(a.kg)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Button variant="secondary" className="mt-6" onClick={() => onNavigate('results')}>
        See what the store gained today <ArrowRight size={16} />
      </Button>
    </section>
  )
}

export default function Evening({ onNavigate, onChanged, toast, storeId, setStoreId }) {
  const [stores, setStores] = useState([])
  const [data, setData] = useState(null)
  const [counts, setCounts] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => { api.stores().then(setStores) }, [])
  useEffect(() => {
    setData(null)
    api.evening(storeId).then((d) => {
      setData(d)
      setCounts(Object.fromEntries(d.items.map((i) => [i.item_id, i.actual_surplus_kg])))
    })
  }, [storeId])

  async function confirm() {
    setBusy(true)
    const result = await api.confirmCount(storeId, data.items.map((i) => ({ item_id: i.item_id, actual_surplus_kg: Number(counts[i.item_id]) || 0 })), data.items)
    setData({ ...data, result }); setBusy(false)
    toast(`Count confirmed for ${data.store_name}`); onChanged()
  }

  const reserved = data?.items.some((i) => i.reserved_guaranteed_kg + i.reserved_extra_kg > 0)
  return (
    <>
      <Select label="Store" value={storeId} onChange={setStoreId} className="mb-6 w-full sm:w-64"
        options={stores.map((s) => ({ value: s.store_id, label: s.name }))} />
      {!data ? <Skeleton className="h-96" /> : (
        <>
          <PageHead title={`Evening count, ${data.store_name}`}>
            Weigh what is left at closing. Guaranteed reservations are filled first, then extras in reservation order.
            Anything left goes to donation. Buyers collect tomorrow 08:00 to 10:00.
          </PageHead>
          {!reserved && (
            <p className="mb-5 flex items-start gap-2 rounded-xl bg-insight px-4 py-3 text-[15px]">
              <TriangleAlert size={17} className="mt-0.5 shrink-0 text-insight-ink" />
              Nobody has reserved from this store yet, so everything counted tonight goes to donation.
            </p>
          )}

          <div className="overflow-x-auto rounded-2xl border border-line bg-white">
            <table className="w-full min-w-[560px] text-[15px]">
              <thead className="bg-insight text-[13px] text-muted">
                <tr><th className="px-4 py-3 text-left font-normal">Item</th>
                  <th className="px-4 py-3 text-right font-normal">Guaranteed reserved</th>
                  <th className="px-4 py-3 text-right font-normal">Extra reserved</th>
                  <th className="px-4 py-3 text-right font-normal">Counted tonight</th></tr>
              </thead>
              <tbody className="num">
                {data.items.map((i) => (
                  <tr key={i.item_id} className="border-t border-line">
                    <td className="px-4 py-2.5">
                      <span className="flex items-center gap-3">
                        <Photo itemId={i.item_id} name={i.name} category={i.category} iconSize={16} className="aspect-[4/3] w-10 shrink-0 rounded-md" />
                        {i.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">{kg(i.reserved_guaranteed_kg)}</td>
                    <td className="px-4 py-2.5 text-right">{kg(i.reserved_extra_kg)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1.5">
                        <input type="number" min="0" step="0.1" value={counts[i.item_id] ?? ''} aria-label={`${i.name} counted kg`}
                          onChange={(e) => setCounts({ ...counts, [i.item_id]: e.target.value })}
                          className="h-9 w-20 rounded-lg border border-line bg-cream/60 px-2 text-right transition-colors hover:border-forest/40 focus:border-forest focus:bg-white focus:outline-none" />
                        <span className="text-muted">kg</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button className="mt-5 h-12" onClick={confirm} disabled={busy}>{busy ? 'Confirming…' : 'Confirm count'}</Button>

          {data.result && <Result result={data.result} items={data.items} onNavigate={onNavigate} />}
        </>
      )}
    </>
  )
}
