// Every backend call goes through this file. Paths follow docs/spec.md section 6.
// USE_MOCK = true: the in-browser mock in ./mock/server.js answers (same shapes as the spec).
// USE_MOCK = false: fetch("/api/...") goes to FastAPI (Vite proxies /api to :8000).
//
// The functions below reshape responses for the screens: they look things up,
// group rows and add up kilograms. They never compute prices, allocations or money.
import { handle } from './mock/server.js'

export const USE_MOCK = false

// Demo buyers to pick from (names only; the API decides prices by buyer_type).
export const BUYERS = [
  { buyer: 'Trattoria Kita', buyer_type: 'restaurant' },
  { buyer: 'Kitchen Hoshi', buyer_type: 'restaurant' },
  { buyer: 'Osaka Pickles Co.', buyer_type: 'processor' },
  { buyer: 'Naniwa Soup Works', buyer_type: 'processor' },
]
export const PICKUP = '08:00 to 10:00'
export const FILL_TARGET = 0.8 // pilot KPI from docs/spec.md 6.4, shown as the target

async function http(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let detail = `${method} /api${path} failed (${res.status})`
    try { detail = (await res.json()).detail || detail } catch { /* not JSON */ }
    const err = new Error(detail); err.status = res.status; throw err
  }
  return res.json()
}

const call = (method, path, body) => (USE_MOCK ? handle(method, path, body) : http(method, path, body))
const qs = (params) => new URLSearchParams(params).toString()
const r1 = (x) => Math.round(x * 10) / 10
const sumKg = (rows, key) => r1(rows.reduce((a, r) => a + (Number(r[key]) || 0), 0))

let storesCache = null
let buyersCache = null
const lastCount = {} // evening result per store, so it is still shown after leaving the page

export const api = {
  stores: () => (storesCache ??= call('GET', '/stores')),

  // Buyer profiles with their menus (spec 6.7). Older backends without this route give [].
  buyers: () => (buyersCache ??= call('GET', '/buyers').catch(() => [])),

  async board(storeId) {
    const b = await call('GET', `/board?${qs({ store_id: storeId })}`)
    const rows = [...b.rows].sort((x, y) => y.expected_surplus_kg - x.expected_surplus_kg)
    return { ...b, store_id: b.store.store_id, store_name: b.store.name, items: rows,
      expected_surplus_kg: sumKg(rows, 'expected_surplus_kg'), guaranteed_kg: sumKg(rows, 'guaranteed_kg') }
  },

  publish: (storeIds) => call('POST', '/listings/publish', { store_ids: storeIds }),

  // buyer (optional): adds each row's menu_fit for that buyer (spec 6.7).
  async listings(buyerType, after1600, buyer) {
    const rows = await call('GET', `/listings?${qs({ buyer_type: buyerType, after_1600: after1600, ...(buyer ? { buyer } : {}) })}`)
    return { listings: rows, store_count: new Set(rows.map((r) => r.store_id)).size,
      guaranteed_left_kg: sumKg(rows, 'guaranteed_left_kg'), pickup: PICKUP }
  },

  // Live ai& menu analysis (spec 6.7). Slow; 503 with a detail message when ai& is unavailable.
  analyseMenu: (body) => call('POST', '/menu-fit/analyse', body),

  async reserve(body) {
    return call('POST', '/reservations', body)
  },

  async reservations(buyer) {
    const [rows, stores] = await Promise.all([call('GET', `/reservations?${qs({ buyer })}`), api.stores()])
    const storeName = Object.fromEntries(stores.map((s) => [s.store_id, s.name]))
    const itemName = await itemNames()
    const list = rows.map((r) => ({ ...r, store_name: r.store_name ?? storeName[r.store_id], name: r.name ?? itemName[r.item_id] }))
    return { reservations: list, guaranteed_kg: sumKg(list, 'guaranteed_kg'), extra_kg: sumKg(list, 'extra_kg') }
  },

  async evening(storeId) {
    const [rows, stores, cats] = await Promise.all([call('GET', `/evening?${qs({ store_id: storeId })}`), api.stores(), itemCategories()])
    return { store_id: storeId, store_name: stores.find((s) => s.store_id === storeId)?.name ?? storeId,
      items: rows.map((r) => ({ ...r, category: r.category ?? cats[r.item_id] })), result: lastCount[storeId] ?? null }
  },

  async confirmCount(storeId, counts, items) {
    const res = await call('POST', '/evening/confirm', { store_id: storeId, counts })
    const name = Object.fromEntries(items.map((i) => [i.item_id, i.name]))
    const allocation = res.allocation.map((a) => ({ ...a, name: a.name ?? name[a.item_id] }))
    const missed = (res.missed_guarantees || []).map((m) => (typeof m === 'string' ? m : m.item_id))
    const result = { allocation, fill_rate: res.fill_rate ?? null, fill_target: FILL_TARGET, below_guarantee: missed,
      kg_to_buyers: sumKg(allocation.filter((a) => a.kind !== 'donation'), 'kg'),
      kg_donated: sumKg(allocation.filter((a) => a.kind === 'donation'), 'kg') }
    lastCount[storeId] = result
    return result
  },

  netValue: () => call('GET', '/net-value'),

  async reset() {
    for (const k of Object.keys(lastCount)) delete lastCount[k]
    return call('POST', '/reset')
  },

  // Timeline status, read from the spec's endpoints (no extra endpoint needed).
  async state() {
    const [listings, reservations, net] = await Promise.all([
      call('GET', `/listings?${qs({ buyer_type: 'restaurant', after_1600: false })}`),
      call('GET', '/reservations'),
      call('GET', '/net-value'),
    ])
    return { published_store_ids: [...new Set(listings.map((l) => l.store_id))],
      reservation_count: reservations.length, counted: !!net.today }
  },
}

// Item names and categories come from the board (any store lists every item).
let boardItems = null
async function boardRows() {
  boardItems ??= call('GET', `/board?${qs({ store_id: 'S1' })}`).then((b) => b.rows)
  return boardItems
}
async function itemNames() { return Object.fromEntries((await boardRows()).map((r) => [r.item_id, r.name])) }
async function itemCategories() { return Object.fromEntries((await boardRows()).map((r) => [r.item_id, r.category])) }
