# Backend requests from the frontend

Things the React app would like from the API. None of these are implemented by the frontend; the
backend team decides. Until then the frontend works without them as described.

## 1. Store locations for the marketplace map

**Why:** the marketplace map places one pin per store and filters by distance. `GET /api/stores`
returns `{store_id, name, area}` with no coordinates, so the frontend uses approximate demo positions
from `web/src/demo/storeLocations.js`, labelled "approximate demo locations" in the UI.

**Request (additive, no existing field changes):** add to each store in `GET /api/stores`

| Field | Type | Example |
|---|---|---|
| `lat` | number | `34.7025` |
| `lng` | number | `135.4959` |
| `address` | string | `"Umeda, Kita-ku, Osaka"` |
| `address_ja` | string, optional | `"大阪市北区梅田"` |

The same fields could also be added to `data/stores.csv` as new columns (existing columns unchanged).

**Frontend change when available:** read the fields in `storeLocation()` (one function, in
`web/src/demo/storeLocations.js`), delete the demo positions and remove the "demo location" labels.

## 2. Optional: distance filtering on the server

Not needed for 5 stores: the frontend computes straight-line distance in the browser. With many
stores, `GET /api/listings?near=lat,lng&radius_km=3` would keep responses small.

## 3. Still open from earlier

- `GET /api/net-value` `today`: `commission_rate`, `disposal_cost_per_kg`, `staff_min_per_day`, `date`
  (the receipt shows these rates when present).
- `GET /api/reservations`: a money total (`estimated_cost`) so "Your reservations" can show it
  without the browser adding up money.
