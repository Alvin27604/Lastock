# ラストック prototype spec

The single reference for what the app shows, what data it reads and which functions the pages call. Owners are in `CLAUDE.md`.

## 1. Screens

The sidebar has a role switch. Each role sees its own pages.

| Role | Page | File |
|---|---|---|
| Store | Surplus board (14:00) | `pages/1_board.py` |
| Buyer | Marketplace | `pages/2_marketplace.py` |
| Store | Evening count | `pages/3_evening.py` |
| Results | Store gains | `pages/4_results.py` |

### 1.1 Surplus board (store, 14:00)
- Store picker (5 stores). Shows the demo date and weather.
- One card or row per item: on hand kg, expected surplus kg, guaranteed kg, reason.
- Reason text: use `reason_ai` if it is filled, otherwise `reason`.
- A "Publish to marketplace" button. It stores the store's board rows in `st.session_state["listings"]`.

### 1.2 Marketplace (buyer)
- Buyer picker: buyer name and type (restaurant or processor).
- Lists published items across stores with price per kg for that buyer type (`buyer_price_per_kg`).
- For each item the buyer enters guaranteed kg (up to the guaranteed amount still free) and extra kg.
- "Reserve" appends to `st.session_state["reservations"]` with a running order number.
- Shows the buyer's reservations and estimated cost.

### 1.3 Evening count (store)
- Store picker. Prefills actual surplus per item from `load_evening()`; the user may edit the numbers.
- "Confirm count" runs `allocate()` and shows who gets what: guaranteed, extra, donation.
- Saves the result in `st.session_state["allocation"]`.

### 1.4 Net value (results)
- Today: `day_net_value()` on the allocation, as metric tiles plus a small breakdown.
- Pilot projection: `pilot_projection()`, shown next to the deck's numbers (≈ 2 t, ≈ ¥0.3m).

## 2. Data files (`data/`)

All weights in kg, all prices in yen. Columns may be added; existing columns are never renamed or removed.

**items.csv**: `item_id, name, category, list_price_per_kg, name_ja`
- category is one of `produce, bakery, meat, seafood`.

**stores.csv**: `store_id, name, area, name_ja, area_ja`

**board.csv** (demo day, 14:00): `date, store_id, item_id, rain, temp_c, on_hand_kg, expected_surplus_kg, guaranteed_kg, reason, reason_ai, reason_ja`
- `rain` is True or False (forecast for the afternoon).
- `reason_ai` may be empty; the page then shows `reason`.

**evening.csv**: `date, store_id, item_id, actual_surplus_kg`

**buyers.json**: demo buyers with `buyer, buyer_type, cuisine, menu` (list of dishes or products).

**menu_fit.json**: ai& menu analysis per buyer, written by `scripts/menu_fit.py`. Missing until that script has run.

## 3. Functions the pages call (`src/lastock/`)

Import with `from lastock import data, logic, config`.

`data.load_items() -> DataFrame` (columns of items.csv)
`data.load_stores() -> DataFrame` (columns of stores.csv)
`data.load_board() -> DataFrame` (board.csv joined with item name, category, list price and store name)
`data.load_evening() -> DataFrame` (evening.csv)

`logic.buyer_price_per_kg(list_price_per_kg, category, buyer_type, after_1600=False) -> float`

`logic.allocate(reservations, actual) -> DataFrame`
- `reservations` columns: `order, buyer, buyer_type, store_id, item_id, guaranteed_kg, extra_kg`, optional `price_per_kg` (the price the buyer agreed)
- `actual` columns: `store_id, item_id, actual_surplus_kg`
- returns columns: `store_id, item_id, buyer, buyer_type, kind, kg, price_per_kg` with kind in `guaranteed, extra, donation` (buyer is `"donation"` for donation rows; `price_per_kg` is empty for donations and when the reservation had no price)

`logic.day_net_value(allocation, items) -> dict` with keys `kg_sold, kg_donated, buyer_spend, store_revenue, commission, disposal_avoided, staff_cost, net_value`

`logic.pilot_projection() -> dict` with keys `stores, days, kg_sold, store_value_per_kg, store_value, staff_cost, net_value`

## 4. Business rules

### 4.1 Pricing (draft from the Day 1 chat)
- Restaurants pay 50% of list price.
- If an item is still unreserved at 16:00, the restaurant price drops by 10 points of list price (50% to 40%).
- The restaurant price never goes below 20% of list price.
- Processors pay a fixed price per kg by category, within the case's ¥30–80/kg range (Exh. 3): produce ¥40, bakery ¥30, meat ¥80, seafood ¥70. The split by category is our assumption.

Example: salmon, list ¥2,500/kg. Restaurant ¥1,250/kg; after 16:00 ¥1,000/kg; processor ¥70/kg.

### 4.2 Allocation after the evening count (waterfall)
1. Guaranteed reservations, in reservation order.
2. Extra reservations, in reservation order.
3. Whatever is left goes to donation.

Example: lettuce at one store, actual 3.0 kg. Order 1 (restaurant) reserved 1.5 guaranteed + 1.0 extra; order 2 (processor) reserved 0.5 guaranteed + 1.5 extra.
- Guarantees: 1.5 + 0.5 = 2.0 kg, all filled; 1.0 kg left.
- Extras: order 1 gets 1.0 kg; order 2 gets 0 kg.
- Donation: 0 kg.

Example with a shortfall: actual 1.8 kg, same reservations. Order 1 gets 1.5 guaranteed, order 2 gets 0.3 of its 0.5 guaranteed, no extras, no donation. A missed guarantee counts against the pilot KPI (≥ 80% of reservations filled).

### 4.3 Net value
- buyer_spend = sum of kg × the price each buyer agreed when reserving (if missing: `buyer_price_per_kg` without the 16:00 drop)
- store_revenue = buyer_spend × 0.85; commission = buyer_spend × 0.15
- disposal_avoided = kg sold × ¥95
- staff_cost = stores in the demo × 25 min × ¥1,400/h (≈ ¥583 per store)
- store_gains = store_revenue + disposal_avoided. **This is the headline metric in the app.**
- net_value = store_gains − staff_cost. Still returned by the API, but not shown: staff work during their shift anyway, and the few minutes for the board and count replace part of today's evening markdown work (decided 13 Dec).

Example: 10 kg sold at ¥200/kg at one store. Spend ¥2,000, store keeps ¥1,700, commission ¥300, disposal avoided ¥950, staff ¥583, net ≈ ¥2,067.

### 4.4 Pilot projection (deck arithmetic)
- kg sold = 5 kg × 5 stores × 84 days = 2,100 kg (≈ 2 t)
- store value per kg = ¥200 × 0.85 + ¥95 = ¥265
- store value = 2,100 × ¥265 = ¥556,500
- staff cost = 5 × 84 × ¥583.33 = ¥245,000
- net value ≈ ¥311,500 (deck: ≈ ¥0.3m)

## 5. Decisions and notes
- Decided: extras and shortfalls are filled in reservation order (first come, first served). Pro rata was the alternative.
- Decided: donated kg carry no value in `net_value`, matching the deck, which counts only sold kg. Donations also avoid the ¥95/kg disposal cost, so including them would be defensible.
- Today's prices use item list prices and buyer rules, so the average ¥/kg differs from the deck's ¥200 blend. The pilot projection uses ¥200 so it matches the deck.
- Demo sizing: one store's staff time is ¥583 a day. With the sample data, a restaurant reserving every guaranteed kg at S1 (4.2 kg) gives a net value of about ¥1,480; a processor doing the same gives about −¥5.

## 6. API for the React frontend (FastAPI)

Base path `/api`. The API runs on http://localhost:8000; the Vite dev server forwards `/api` there, so the frontend calls relative paths such as `fetch("/api/stores")`. Interactive docs: http://localhost:8000/docs.

Conventions: JSON in and out; kg as numbers with one decimal; yen as whole numbers; `buyer_type` is `"restaurant"` or `"processor"`; errors return HTTP 400 with `{"detail": "message"}`. State lives in memory and is cleared by `POST /api/reset`.

### 6.1 Stores
`GET /api/stores`
```json
[{"store_id": "S1", "name": "Yamabuki Umeda", "area": "Osaka"}]
```

### 6.2 Surplus board (screen 1)
`GET /api/board?store_id=S1`
```json
{
  "date": "2026-12-11", "rain": true, "temp_c": 9,
  "store": {"store_id": "S1", "name": "Yamabuki Umeda", "area": "Osaka"},
  "published": false,
  "rows": [
    {"item_id": "I01", "name": "Lettuce", "category": "produce", "list_price_per_kg": 400,
     "on_hand_kg": 4.4, "expected_surplus_kg": 1.2, "guaranteed_kg": 0.8,
     "reason": "Rain forecast: fewer shoppers this afternoon, lettuce surplus likely."}
  ]
}
```
`reason` is the AI wording when available, otherwise the template text.

`POST /api/listings/publish` with `{"store_ids": ["S1"]}`
returns `{"published_store_ids": ["S1"]}` (all stores published so far).

### 6.3 Marketplace (screen 2)
`GET /api/listings?buyer_type=restaurant&after_1600=false`
Only items from published stores.
```json
[
  {"store_id": "S1", "store_name": "Yamabuki Umeda", "item_id": "I01", "name": "Lettuce",
   "category": "produce", "list_price_per_kg": 400, "price_per_kg": 200,
   "guaranteed_left_kg": 0.8, "expected_surplus_kg": 1.2,
   "reason": "Rain forecast: fewer shoppers this afternoon, lettuce surplus likely."}
]
```

`POST /api/reservations` with
```json
{"buyer": "Trattoria Kita", "buyer_type": "restaurant", "store_id": "S1", "item_id": "I01",
 "guaranteed_kg": 0.8, "extra_kg": 0.5}
```
returns the saved reservation with its `order` number and `price_per_kg` and `estimated_cost`. Optional field `"after_1600": true` applies the 16:00 price. Returns 400 if the store has not published, if `guaranteed_kg` is more than `guaranteed_left_kg`, or if both amounts are 0.

`GET /api/reservations` (optional `?buyer=Trattoria%20Kita`) returns the list of saved reservations in the same shape.

### 6.4 Evening count (screen 3)
`GET /api/evening?store_id=S1`
```json
[{"item_id": "I01", "name": "Lettuce", "actual_surplus_kg": 1.3,
  "reserved_guaranteed_kg": 0.8, "reserved_extra_kg": 0.5}]
```
`actual_surplus_kg` is the prefilled count; the user may change it.

`POST /api/evening/confirm` with
```json
{"store_id": "S1", "counts": [{"item_id": "I01", "actual_surplus_kg": 1.3}]}
```
returns
```json
{
  "allocation": [
    {"store_id": "S1", "item_id": "I01", "buyer": "Trattoria Kita", "buyer_type": "restaurant", "kind": "guaranteed", "kg": 0.8},
    {"store_id": "S1", "item_id": "I01", "buyer": "Trattoria Kita", "buyer_type": "restaurant", "kind": "extra", "kg": 0.5}
  ],
  "fill_rate": 1.0,
  "missed_guarantees": []
}
```
`fill_rate` is guaranteed kg delivered divided by guaranteed kg reserved (pilot target ≥ 0.8); it is `null` when nothing was reserved. Each entry in `missed_guarantees` is `{"order", "buyer", "item_id", "reserved_kg", "delivered_kg"}`. `kind` is `guaranteed`, `extra` or `donation`.

### 6.5 Net value (screen 4)
`GET /api/net-value`
```json
{
  "today": {"kg_sold": 1.3, "kg_donated": 0.0, "buyer_spend": 260, "store_revenue": 221,
            "commission": 39, "disposal_avoided": 124, "staff_cost": 583, "net_value": -238},
  "pilot": {"stores": 5, "days": 84, "kg_sold": 2100, "store_value_per_kg": 265,
            "store_value": 556500, "staff_cost": 245000, "net_value": 311500}
}
```
`today` is `null` until an evening count has been confirmed. Numbers are illustrative. `today` also carries the rates behind the numbers: `commission_rate` (0.15), `disposal_cost_per_kg` (95), `staff_min_per_day` (25) and `date` (the demo day).

### 6.6 Reset
`POST /api/reset` clears published listings, reservations and allocations. Returns `{"ok": true}`.

### 6.7 Japanese fields (language toggle)
Additions only; every existing field stays as it is. The frontend shows the `_ja` field when Japanese is selected and falls back to the English field when a `_ja` field is empty.
- `GET /api/stores`: each store adds `name_ja`, `area_ja`.
- `GET /api/board`: `store` adds `name_ja`, `area_ja`; each row adds `name_ja`, `reason_ja`.
- `GET /api/listings`: each row adds `name_ja`, `store_name_ja`, `reason_ja`.
- `GET /api/evening`: each row adds `name_ja`.
- `reason_ja` is written ahead of time by ai& (GLM). It may be empty until that script has run.

### 6.8 Menu fit (AI recommendations for buyers)
Each demo buyer has a profile with its menu (restaurants) or product lines (processors). ai& (GLM) reads the profile and says, per item, how well the item fits and which dishes or products it could go into. Results for the demo buyers are computed ahead of time; a live analysis is optional.

`GET /api/buyers`
```json
[{"buyer": "Trattoria Kita", "buyer_type": "restaurant", "cuisine": "Italian trattoria",
  "cuisine_ja": "イタリアン・トラットリア",
  "menu": ["Insalata mista", "Minestrone", "Penne al pomodoro", "Panini"]}]
```
The demo buyers are the four in `web/src/api.js`: Trattoria Kita and Kitchen Hoshi (restaurants), Osaka Pickles Co. and Naniwa Soup Works (processors).

`GET /api/listings?buyer_type=restaurant&after_1600=false&buyer=Trattoria%20Kita`
When `buyer` is given and that buyer has a profile, each row adds `menu_fit`:
```json
"menu_fit": {"score": "high", "dishes": ["Insalata mista", "Panini"],
             "note": "Fresh enough for your salads and panini; also good for staff meals.",
             "note_ja": "サラダやパニーニにそのまま使えます。まかないにも。"}
```
- `score` is `high`, `medium` or `low`. `dishes` has 0 to 3 entries, all taken from the buyer's menu.
- `menu_fit` is `null` when no `buyer` is given, the buyer has no profile, or the analysis has not run yet.
- Suggested display: a "Fits your menu" badge for `high`, and an option to sort by fit (high, medium, low).

`POST /api/menu-fit/analyse` (optional, live call to ai&) with
```json
{"buyer": "My Bistro", "buyer_type": "restaurant", "cuisine": "French bistro",
 "menu": ["Salade niçoise", "Soupe à l'oignon", "Croque monsieur"]}
```
saves the profile for this demo session and returns `[{"item_id": "I01", "score": "high", "dishes": [...], "note": "...", "note_ja": "..."}]` for all 10 items. Afterwards `GET /api/listings?...&buyer=My%20Bistro` includes `menu_fit`. Returns 503 with a `detail` message if ai& is unavailable, so the frontend can show a friendly error. Takes a few seconds; show a loading state.

### 6.7 Japanese text, buyers and menu fit (added)

**Japanese fields** (for the language toggle). These are additions; every English field stays.
- `/api/stores` and `store` in `/api/board`: `name_ja`, `area_ja`
- `/api/board` rows: `name_ja`, `reason_ja`
- `/api/listings` rows: `name_ja`, `store_name_ja`, `reason_ja`
- `/api/evening` rows: `name_ja`
- Allocation rows and reservations carry ids only; look names up from the board or listings.

**Buyers**
`GET /api/buyers`
```json
[{"buyer": "Trattoria Kita", "buyer_type": "restaurant",
  "cuisine": "Italian trattoria, lunch and dinner, 40 seats",
  "menu": ["Insalata mista (mixed leaf salad)", "Minestrone"],
  "has_menu_fit": true}]
```

**Menu fit in listings**
`GET /api/listings?buyer_type=restaurant&after_1600=false&buyer=Trattoria%20Kita`
Each row gains `menu_fit`, or `null` when there is no analysis for that buyer or item:
```json
{"item_id": "I01", "fit": "high", "dishes": ["Insalata mista (mixed leaf salad)"],
 "note": "Goes straight into your mixed salad.", "note_ja": "ミックスサラダにそのまま使えます。"}
```
`fit` is `high`, `medium` or `low`; `dishes` has at most 3 entries and is empty for `low`. Sort by fit on the frontend (high, medium, low, null).

**Live analysis** (optional "Analyse my menu" button)
`POST /api/menu-fit/analyse` with
```json
{"buyer": "Trattoria Kita", "buyer_type": "restaurant", "cuisine": "Italian trattoria", "menu": ["Insalata mista", "Minestrone"]}
```
returns `{"buyer", "generated_at", "model", "fits": [menu_fit objects with item_id]}`. It calls ai& live and takes several seconds; show a loading state. On failure it returns HTTP 503 with a `detail` message, and the precomputed fits stay in place. A live result replaces the precomputed one for that buyer until `POST /api/reset`.
