// Every backend call goes through this file.
// USE_MOCK = true: the in-browser mock in ./mock/server.js answers.
// USE_MOCK = false: fetch("/api/...") goes to FastAPI (Vite proxies /api to :8000).
import { handle } from './mock/server.js'

export const USE_MOCK = true

async function http(method, path, body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`${method} /api${path} failed (${res.status}) ${detail}`)
  }
  return res.json()
}

const call = (method, path, body) => (USE_MOCK ? handle(method, path, body) : http(method, path, body))
const qs = (params) => new URLSearchParams(params).toString()

export const api = {
  state: () => call('GET', '/state'),
  reset: () => call('POST', '/reset'),
  stores: () => call('GET', '/stores'),
  buyers: () => call('GET', '/buyers'),
  board: (storeId) => call('GET', `/board?${qs({ store_id: storeId })}`),
  publish: (storeIds) => call('POST', '/publish', { store_ids: storeIds }),
  listings: (buyerType, after1600) =>
    call('GET', `/listings?${qs({ buyer_type: buyerType, after_1600: after1600 })}`),
  reserve: (body) => call('POST', '/reservations', body),
  reservations: (buyer) => call('GET', `/reservations?${qs({ buyer })}`),
  evening: (storeId) => call('GET', `/evening?${qs({ store_id: storeId })}`),
  confirmCount: (storeId, counts) => call('POST', '/evening-count', { store_id: storeId, counts }),
  netValue: () => call('GET', '/net-value'),
}
