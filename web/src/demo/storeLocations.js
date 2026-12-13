// DEMO DATA, FRONTEND ONLY. Not verified store locations.
//
// The API (GET /api/stores) has no coordinates yet, so the marketplace map uses these
// approximate neighbourhood positions for the five fictional Yamabuki stores. They are
// shown in the UI as "approximate demo locations" and must never be presented as real
// addresses. When the backend adds lat/lng/address to /api/stores, delete this file and
// read the fields from the API instead (see web/BACKEND-REQUESTS.md).
export const DEMO_LOCATIONS = {
  S1: { lat: 34.7025, lng: 135.4959, address: { en: 'Umeda, Kita-ku, Osaka', ja: '大阪市北区梅田' } },
  S2: { lat: 34.6661, lng: 135.5010, address: { en: 'Namba, Chuo-ku, Osaka', ja: '大阪市中央区難波' } },
  S3: { lat: 34.6466, lng: 135.5133, address: { en: 'Tennoji-ku, Osaka', ja: '大阪市天王寺区' } },
  S4: { lat: 34.6967, lng: 135.5340, address: { en: 'Kyobashi, Miyakojima-ku, Osaka', ja: '大阪市都島区京橋' } },
  S5: { lat: 34.8075, lng: 135.4950, address: { en: 'Senri, Toyonaka', ja: '豊中市新千里' } },
}

export const IS_DEMO_LOCATION = true

// One place to swap in real data later: return null when a store has no position.
export function storeLocation(storeId) {
  return DEMO_LOCATIONS[storeId] ?? null
}
