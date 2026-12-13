# ラストック prototype spec

The single reference for what the app shows, what data it reads and which functions the pages call. Owners are in `CLAUDE.md`.

## 1. Screens

The sidebar has a role switch. Each role sees its own pages.

| Role | Page | File |
|---|---|---|
| Store | Surplus board (14:00) | `pages/1_board.py` |
| Buyer | Marketplace | `pages/2_marketplace.py` |
| Store | Evening count | `pages/3_evening.py` |
| Results | Net value | `pages/4_results.py` |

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

**items.csv**: `item_id, name, category, list_price_per_kg`
- category is one of `produce, bakery, meat, seafood`.

**stores.csv**: `store_id, name, area`

**board.csv** (demo day, 14:00): `date, store_id, item_id, rain, temp_c, on_hand_kg, expected_surplus_kg, guaranteed_kg, reason, reason_ai`
- `rain` is True or False (forecast for the afternoon).
- `reason_ai` may be empty; the page then shows `reason`.

**evening.csv**: `date, store_id, item_id, actual_surplus_kg`

## 3. Functions the pages call (`src/lastock/`)

Import with `from lastock import data, logic, config`.

`data.load_items() -> DataFrame` (columns of items.csv)
`data.load_stores() -> DataFrame` (columns of stores.csv)
`data.load_board() -> DataFrame` (board.csv joined with item name, category, list price and store name)
`data.load_evening() -> DataFrame` (evening.csv)

`logic.buyer_price_per_kg(list_price_per_kg, category, buyer_type, after_1600=False) -> float`

`logic.allocate(reservations, actual) -> DataFrame`
- `reservations` columns: `order, buyer, buyer_type, store_id, item_id, guaranteed_kg, extra_kg`
- `actual` columns: `store_id, item_id, actual_surplus_kg`
- returns columns: `store_id, item_id, buyer, buyer_type, kind, kg` with kind in `guaranteed, extra, donation` (buyer is `"donation"` for donation rows)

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
- buyer_spend = sum of kg × buyer price
- store_revenue = buyer_spend × 0.85; commission = buyer_spend × 0.15
- disposal_avoided = kg sold × ¥95
- staff_cost = stores in the demo × 25 min × ¥1,400/h (≈ ¥583 per store)
- net_value = store_revenue + disposal_avoided − staff_cost

Example: 10 kg sold at ¥200/kg at one store. Spend ¥2,000, store keeps ¥1,700, commission ¥300, disposal avoided ¥950, staff ¥583, net ≈ ¥2,067.

### 4.4 Pilot projection (deck arithmetic)
- kg sold = 5 kg × 5 stores × 84 days = 2,100 kg (≈ 2 t)
- store value per kg = ¥200 × 0.85 + ¥95 = ¥265
- store value = 2,100 × ¥265 = ¥556,500
- staff cost = 5 × 84 × ¥583.33 = ¥245,000
- net value ≈ ¥311,500 (deck: ≈ ¥0.3m)

## 5. Open questions
- Extras and shortfalls are filled in reservation order. Pro rata is the alternative.
- Donated kg also avoid disposal (¥95/kg). The deck counts only sold kg, so `net_value` excludes donations for now.
- Today's prices use item list prices and buyer rules, so the average ¥/kg will differ from the deck's ¥200 blend. The pilot projection uses ¥200 so it matches the deck.
