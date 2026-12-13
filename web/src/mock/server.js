// In-browser stand-in for the FastAPI backend, used while USE_MOCK is true.
// It returns the same JSON shapes as the real API (see web/CLAUDE.md).
// The numbers here only exist so the screens can be built: the real rules
// live in src/lastock/ and replace all of this once the API is live.

import data from './data.json'

const C = {
  COMMISSION: 0.15, DISPOSAL_COST_PER_KG: 95, STAFF_MIN_PER_DAY: 25, STAFF_RATE_PER_HOUR: 1400,
  RESTAURANT_SHARE: 0.5, LATE_DROP: 0.1, FLOOR: 0.2, PRICE_PER_KG: 200, KG_PER_STORE_PER_DAY: 5,
  PILOT_STORES: 5, PILOT_DAYS: 84, FILL_TARGET: 0.8,
  PROCESSOR: { produce: 40, bakery: 30, meat: 80, seafood: 70 },
}
const BUYERS = [
  { buyer: 'Trattoria Kita', buyer_type: 'restaurant' },
  { buyer: 'Kitchen Hoshi', buyer_type: 'restaurant' },
  { buyer: 'Osaka Pickles Co.', buyer_type: 'processor' },
  { buyer: 'Naniwa Soup Works', buyer_type: 'processor' },
]

const items = Object.fromEntries(data.items.map((i) => [i.item_id, i]))
const stores = Object.fromEntries(data.stores.map((s) => [s.store_id, s]))
const r1 = (x) => Math.round(x * 10) / 10

let state = fresh()
function fresh() {
  return { published: [], reservations: [], allocation: {}, counts: {} }
}

function price(item, buyerType, after1600) {
  if (buyerType === 'processor') return C.PROCESSOR[item.category]
  let share = C.RESTAURANT_SHARE - (after1600 ? C.LATE_DROP : 0)
  return Math.round(item.list_price_per_kg * Math.max(share, C.FLOOR))
}
const reservedFor = (sid, iid) => state.reservations.filter((r) => r.store_id === sid && r.item_id === iid)
const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0)

function boardRow(b) {
  const it = items[b.item_id]
  return {
    store_id: b.store_id, store_name: stores[b.store_id].name, item_id: b.item_id,
    name: it.name, category: it.category, list_price_per_kg: it.list_price_per_kg,
    on_hand_kg: b.on_hand_kg, expected_surplus_kg: b.expected_surplus_kg, guaranteed_kg: b.guaranteed_kg,
    reason: b.reason_ai || b.reason,
  }
}

function listing(b, buyerType, after1600) {
  const row = boardRow(b)
  const res = reservedFor(b.store_id, b.item_id)
  const late = after1600 && buyerType === 'restaurant' && res.length === 0
  const left = r1(Math.max(b.guaranteed_kg - sum(res, (r) => r.guaranteed_kg), 0))
  return { ...row, price_per_kg: price(items[b.item_id], buyerType, late), price_dropped: late,
    guaranteed_left_kg: left }
}

function allocate(storeId, counts) {
  const out = []
  let reservedKg = 0
  for (const { item_id, actual_surplus_kg } of counts) {
    let left = actual_surplus_kg
    const res = reservedFor(storeId, item_id).sort((a, b) => a.order - b.order)
    reservedKg += sum(res, (r) => r.guaranteed_kg + r.extra_kg)
    for (const kind of ['guaranteed', 'extra']) {
      for (const r of res) {
        const kg = r1(Math.min(r[`${kind}_kg`], Math.max(left, 0)))
        left = r1(left - kg)
        if (kg > 0) out.push({ store_id: storeId, item_id, name: items[item_id].name, buyer: r.buyer,
          buyer_type: r.buyer_type, kind, kg })
      }
    }
    if (left > 0) out.push({ store_id: storeId, item_id, name: items[item_id].name, buyer: 'donation',
      buyer_type: 'donation', kind: 'donation', kg: r1(left) })
  }
  const toBuyers = r1(sum(out.filter((a) => a.kind !== 'donation'), (a) => a.kg))
  const below = counts.filter((c) =>
    c.actual_surplus_kg < sum(reservedFor(storeId, c.item_id), (r) => r.guaranteed_kg)).map((c) => c.item_id)
  return {
    store_id: storeId, store_name: stores[storeId].name, allocation: out,
    kg_to_buyers: toBuyers, kg_donated: r1(sum(out.filter((a) => a.kind === 'donation'), (a) => a.kg)),
    fill_rate: reservedKg ? toBuyers / reservedKg : null, fill_target: C.FILL_TARGET,
    below_guarantee: below,
  }
}

function netValue() {
  const all = Object.values(state.allocation).flatMap((a) => a.allocation)
  if (!all.length) return null
  const sold = all.filter((a) => a.kind !== 'donation')
  const kgSold = sum(sold, (a) => a.kg)
  const spend = kgSold * C.PRICE_PER_KG
  const n = Object.keys(state.allocation).length
  const staff = n * C.STAFF_MIN_PER_DAY / 60 * C.STAFF_RATE_PER_HOUR
  const revenue = spend * (1 - C.COMMISSION)
  const disposal = kgSold * C.DISPOSAL_COST_PER_KG
  return {
    date: data.board[0].date, stores: n, kg_sold: kgSold,
    kg_donated: sum(all.filter((a) => a.kind === 'donation'), (a) => a.kg),
    buyer_spend: spend, commission: spend * C.COMMISSION, store_revenue: revenue,
    disposal_avoided: disposal, staff_cost: staff, net_value: revenue + disposal - staff,
    commission_rate: C.COMMISSION, disposal_cost_per_kg: C.DISPOSAL_COST_PER_KG,
    staff_min_per_day: C.STAFF_MIN_PER_DAY,
  }
}

function pilot() {
  const kg = C.KG_PER_STORE_PER_DAY * C.PILOT_STORES * C.PILOT_DAYS
  const perKg = C.PRICE_PER_KG * (1 - C.COMMISSION) + C.DISPOSAL_COST_PER_KG
  const staff = C.PILOT_STORES * C.PILOT_DAYS * C.STAFF_MIN_PER_DAY / 60 * C.STAFF_RATE_PER_HOUR
  return { stores: C.PILOT_STORES, days: C.PILOT_DAYS, kg_sold: kg, store_value_per_kg: perKg,
    store_value: kg * perKg, staff_cost: staff, net_value: kg * perKg - staff,
    kg_per_store_per_day: C.KG_PER_STORE_PER_DAY, price_per_kg: C.PRICE_PER_KG,
    deck: { kg_sold: 2000, net_value: 300000 } }
}

const routes = {
  'GET /state': () => ({
    published_store_ids: state.published, reservation_count: state.reservations.length,
    counted_store_ids: Object.keys(state.allocation), pickup: '08:00 to 10:00',
  }),
  'POST /reset': () => { state = fresh(); return { ok: true } },
  'GET /stores': () => data.stores,
  'GET /buyers': () => BUYERS,
  'GET /board': (q) => {
    const rows = data.board.filter((b) => b.store_id === q.store_id)
    return {
      store_id: q.store_id, store_name: stores[q.store_id].name, date: rows[0].date,
      rain: rows[0].rain === true || rows[0].rain === 'True', temp_c: rows[0].temp_c,
      published: state.published.includes(q.store_id),
      expected_surplus_kg: r1(sum(rows, (r) => r.expected_surplus_kg)),
      guaranteed_kg: r1(sum(rows, (r) => r.guaranteed_kg)),
      items: rows.map(boardRow).sort((a, b) => b.expected_surplus_kg - a.expected_surplus_kg),
    }
  },
  'POST /publish': (_, body) => {
    for (const id of body.store_ids) if (!state.published.includes(id)) state.published.push(id)
    return { published_store_ids: state.published }
  },
  'GET /listings': (q) => {
    const after = q.after_1600 === 'true'
    const rows = data.board.filter((b) => state.published.includes(b.store_id))
      .map((b) => listing(b, q.buyer_type, after))
    return {
      listings: rows, store_count: new Set(rows.map((r) => r.store_id)).size,
      guaranteed_left_kg: r1(sum(rows, (r) => r.guaranteed_left_kg)), pickup: '08:00 to 10:00',
    }
  },
  'POST /reservations': (_, b) => {
    const it = items[b.item_id]
    const res = reservedFor(b.store_id, b.item_id)
    const late = b.after_1600 && b.buyer_type === 'restaurant' && res.length === 0
    const p = price(it, b.buyer_type, late)
    const r = { order: state.reservations.length + 1, buyer: b.buyer, buyer_type: b.buyer_type,
      store_id: b.store_id, store_name: stores[b.store_id].name, item_id: b.item_id, name: it.name,
      guaranteed_kg: b.guaranteed_kg, extra_kg: b.extra_kg, price_per_kg: p,
      estimated_cost: (b.guaranteed_kg + b.extra_kg) * p }
    state.reservations.push(r)
    return r
  },
  'GET /reservations': (q) => {
    const mine = state.reservations.filter((r) => r.buyer === q.buyer)
    return { reservations: mine, guaranteed_kg: r1(sum(mine, (r) => r.guaranteed_kg)),
      extra_kg: r1(sum(mine, (r) => r.extra_kg)), estimated_cost: sum(mine, (r) => r.estimated_cost) }
  },
  'GET /evening': (q) => ({
    store_id: q.store_id, store_name: stores[q.store_id].name,
    items: data.evening.filter((e) => e.store_id === q.store_id).map((e) => {
      const res = reservedFor(e.store_id, e.item_id)
      return { item_id: e.item_id, name: items[e.item_id].name, category: items[e.item_id].category,
        reserved_guaranteed_kg: r1(sum(res, (r) => r.guaranteed_kg)),
        reserved_extra_kg: r1(sum(res, (r) => r.extra_kg)),
        actual_surplus_kg: state.counts[q.store_id]?.[e.item_id] ?? e.actual_surplus_kg }
    }),
    result: state.allocation[q.store_id] ?? null,
  }),
  'POST /evening-count': (_, b) => {
    state.counts[b.store_id] = Object.fromEntries(b.counts.map((c) => [c.item_id, c.actual_surplus_kg]))
    state.allocation[b.store_id] = allocate(b.store_id, b.counts)
    return state.allocation[b.store_id]
  },
  'GET /net-value': () => ({ today: netValue(), pilot: pilot() }),
}

export async function handle(method, path, body) {
  const [p, qs] = path.split('?')
  const fn = routes[`${method} ${p}`]
  if (!fn) throw new Error(`Mock has no route for ${method} ${p}`)
  await new Promise((r) => setTimeout(r, 180)) // feel of a network call, shows skeletons
  return structuredClone(fn(Object.fromEntries(new URLSearchParams(qs || '')), body))
}
