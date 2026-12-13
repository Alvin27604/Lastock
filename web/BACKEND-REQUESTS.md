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

## 3. Menu ideas: recipes and cost totals

**Why:** the "Menu ideas" view (`#menu`) suggests Japanese dishes from tomorrow's surplus at one store.
The recipes are a hand-written demo list in `web/src/demo/recipes.js` (not AI, not from the API), and
the browser only works out servings from kilograms. It does not add up money, so the dish dialog shows
each ingredient's `price_per_kg` and points to "Your reservations" for the estimated cost.

**Requests (all optional, additive):**
- `GET /api/recipes`: the recipe list in the same shape as `web/src/demo/recipes.js`
  (`id, minutes, name{en,ja}, style{en,ja}, uses[{item_id, kg}], extras{en,ja}`), so recipes can be edited
  without a frontend release.
- `POST /api/menu-plan/quote` with `{store_id, buyer_type, after_1600, lines: [{item_id, guaranteed_kg, extra_kg}]}`
  returning `{estimated_cost, list_value, savings}` so a dish card can show its ingredient cost and the
  saving against list price, computed in Python.
- `POST /api/reservations/batch` to reserve all of a dish's ingredients in one call (all or nothing).
  Today the frontend calls `POST /api/reservations` once per ingredient and reports a partial result if one fails.

## 4. Still open from earlier

- `GET /api/net-value` `today`: `commission_rate`, `disposal_cost_per_kg`, `staff_min_per_day`, `date`
  (the receipt shows these rates when present).
- `GET /api/reservations`: a money total (`estimated_cost`) so "Your reservations" can show it
  without the browser adding up money.
