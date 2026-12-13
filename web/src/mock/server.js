// In-browser stand-in for the FastAPI backend while USE_MOCK is true.
// Paths and JSON shapes follow docs/spec.md section 6 exactly, so switching
// to the real API changes nothing else. The numbers here only exist so the
// screens can be built: the real rules live in src/lastock/.

import data from './data.json'

const C = {
  COMMISSION: 0.15, DISPOSAL_COST_PER_KG: 95, STAFF_MIN_PER_DAY: 25, STAFF_RATE_PER_HOUR: 1400,
  RESTAURANT_SHARE: 0.5, LATE_DROP: 0.1, FLOOR: 0.2, PRICE_PER_KG: 200, KG_PER_STORE_PER_DAY: 5,
  PILOT_STORES: 5, PILOT_DAYS: 84,
  PROCESSOR: { produce: 40, bakery: 30, meat: 80, seafood: 70 },
}

const items = Object.fromEntries(data.items.map((i) => [i.item_id, i]))
const stores = Object.fromEntries(data.stores.map((s) => [s.store_id, s]))
const r1 = (x) => Math.round(x * 10) / 10
const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0)

let state = fresh()
function fresh() { return { published: [], reservations: [], allocation: {} } }

class HttpError extends Error {
  constructor(status, detail) { super(detail); this.status = status; this.detail = detail }
}

const reservedFor = (sid, iid) => state.reservations.filter((r) => r.store_id === sid && r.item_id === iid)
function price(item, buyerType, late) {
  if (buyerType === 'processor') return C.PROCESSOR[item.category]
  return Math.round(item.list_price_per_kg * Math.max(C.RESTAURANT_SHARE - (late ? C.LATE_DROP : 0), C.FLOOR))
}
const leftOf = (b) => r1(Math.max(b.guaranteed_kg - sum(reservedFor(b.store_id, b.item_id), (r) => r.guaranteed_kg), 0))
const reasonOf = (b) => b.reason_ai || b.reason

function allocate(storeId, counts) {
  const out = []
  for (const { item_id, actual_surplus_kg } of counts) {
    let left = actual_surplus_kg
    const res = reservedFor(storeId, item_id).sort((a, b) => a.order - b.order)
    for (const kind of ['guaranteed', 'extra']) {
      for (const r of res) {
        const kg = r1(Math.min(r[`${kind}_kg`], Math.max(left, 0)))
        left = r1(left - kg)
        if (kg > 0) out.push({ store_id: storeId, item_id, buyer: r.buyer, buyer_type: r.buyer_type, kind, kg })
      }
    }
    if (left > 0) out.push({ store_id: storeId, item_id, buyer: 'donation', buyer_type: 'donation', kind: 'donation', kg: r1(left) })
  }
  const res = state.reservations.filter((r) => r.store_id === storeId)
  const promised = sum(res, (r) => r.guaranteed_kg)
  const delivered = sum(out.filter((a) => a.kind === 'guaranteed'), (a) => a.kg)
  const missed = counts.filter((c) => c.actual_surplus_kg < sum(reservedFor(storeId, c.item_id), (r) => r.guaranteed_kg))
    .map((c) => c.item_id)
  return { allocation: out, fill_rate: promised ? delivered / promised : null, missed_guarantees: missed }
}

const routes = {
  'GET /stores': () => data.stores,
  // Spec 6.7: buyer profiles. The mock has no menus, so menu matching simply shows nothing.
  'GET /buyers': () => [],

  'GET /board': (q) => {
    const rows = data.board.filter((b) => b.store_id === q.store_id)
    if (!rows.length) throw new HttpError(400, `Unknown store ${q.store_id}`)
    return {
      date: rows[0].date, rain: rows[0].rain === true || rows[0].rain === 'True', temp_c: rows[0].temp_c,
      store: stores[q.store_id], published: state.published.includes(q.store_id),
      rows: rows.map((b) => {
        const it = items[b.item_id]
        return { item_id: b.item_id, name: it.name, category: it.category, list_price_per_kg: it.list_price_per_kg,
          on_hand_kg: b.on_hand_kg, expected_surplus_kg: b.expected_surplus_kg, guaranteed_kg: b.guaranteed_kg,
          reason: reasonOf(b) }
      }),
    }
  },

  'POST /listings/publish': (_, body) => {
    for (const id of body.store_ids) if (!state.published.includes(id)) state.published.push(id)
    return { published_store_ids: state.published }
  },

  'GET /listings': (q) => data.board.filter((b) => state.published.includes(b.store_id)).map((b) => {
    const it = items[b.item_id]
    const late = q.after_1600 === 'true' && q.buyer_type === 'restaurant' && reservedFor(b.store_id, b.item_id).length === 0
    return { store_id: b.store_id, store_name: stores[b.store_id].name, item_id: b.item_id, name: it.name,
      category: it.category, list_price_per_kg: it.list_price_per_kg, price_per_kg: price(it, q.buyer_type, late),
      guaranteed_left_kg: leftOf(b), expected_surplus_kg: b.expected_surplus_kg, reason: reasonOf(b) }
  }),

  'POST /reservations': (_, b) => {
    const row = data.board.find((x) => x.store_id === b.store_id && x.item_id === b.item_id)
    if (!row) throw new HttpError(400, 'Unknown listing')
    if (b.guaranteed_kg > leftOf(row) + 1e-9) throw new HttpError(400, `Only ${leftOf(row)} kg guaranteed is left`)
    const p = price(items[b.item_id], b.buyer_type, false)
    const r = { order: state.reservations.length + 1, ...b, price_per_kg: p,
      estimated_cost: Math.round((b.guaranteed_kg + b.extra_kg) * p) }
    state.reservations.push(r)
    return r
  },

  'GET /reservations': (q) => state.reservations.filter((r) => !q.buyer || r.buyer === q.buyer),

  'GET /evening': (q) => data.evening.filter((e) => e.store_id === q.store_id).map((e) => {
    const res = reservedFor(e.store_id, e.item_id)
    return { item_id: e.item_id, name: items[e.item_id].name, actual_surplus_kg: e.actual_surplus_kg,
      reserved_guaranteed_kg: r1(sum(res, (r) => r.guaranteed_kg)), reserved_extra_kg: r1(sum(res, (r) => r.extra_kg)) }
  }),

  'POST /evening/confirm': (_, b) => {
    const result = allocate(b.store_id, b.counts)
    state.allocation[b.store_id] = result.allocation
    return result
  },

  'GET /net-value': () => {
    const kgPilot = C.KG_PER_STORE_PER_DAY * C.PILOT_STORES * C.PILOT_DAYS
    const perKg = C.PRICE_PER_KG * (1 - C.COMMISSION) + C.DISPOSAL_COST_PER_KG
    const staffPilot = C.PILOT_STORES * C.PILOT_DAYS * C.STAFF_MIN_PER_DAY / 60 * C.STAFF_RATE_PER_HOUR
    const pilot = { stores: C.PILOT_STORES, days: C.PILOT_DAYS, kg_sold: kgPilot, store_value_per_kg: perKg,
      store_value: kgPilot * perKg, staff_cost: staffPilot, net_value: kgPilot * perKg - staffPilot }
    const all = Object.values(state.allocation).flat()
    if (!all.length) return { today: null, pilot }
    const kgSold = sum(all.filter((a) => a.kind !== 'donation'), (a) => a.kg)
    const spend = Math.round(kgSold * C.PRICE_PER_KG)
    const staff = Math.round(Object.keys(state.allocation).length * C.STAFF_MIN_PER_DAY / 60 * C.STAFF_RATE_PER_HOUR)
    const revenue = Math.round(spend * (1 - C.COMMISSION))
    const disposal = Math.round(kgSold * C.DISPOSAL_COST_PER_KG)
    return { today: { kg_sold: r1(kgSold), kg_donated: r1(sum(all.filter((a) => a.kind === 'donation'), (a) => a.kg)),
      buyer_spend: spend, store_revenue: revenue, commission: spend - revenue, disposal_avoided: disposal,
      staff_cost: staff, net_value: revenue + disposal - staff }, pilot }
  },

  'POST /reset': () => { state = fresh(); return { ok: true } },
}

export async function handle(method, path, body) {
  const [p, qs] = path.split('?')
  const fn = routes[`${method} ${p}`]
  if (!fn) throw new HttpError(404, `Mock has no route for ${method} /api${p}`)
  await new Promise((r) => setTimeout(r, 180)) // feel of a network call, shows the skeletons
  return structuredClone(fn(Object.fromEntries(new URLSearchParams(qs || '')), body))
}
