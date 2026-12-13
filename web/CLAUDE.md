# web/CLAUDE.md: ラストック frontend

Rules for the React frontend. The root `CLAUDE.md` still applies (terms, no em dashes, no "X, not Y" in UI text).

## Scope
- Everything in this folder belongs to the frontend (Alvin). Do not edit `src/`, `data/`, `tests/`, `docs/`, `app.py` or `pages/` from here; ask Ishaan.
- The Streamlit app (`app.py`, `pages/`) is the fallback demo. Never delete or rename it on a frontend branch.
- Stack: React 19, JavaScript (no TypeScript), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, the Fetch API, Leaflet + React Leaflet for the map. No router, no state library, no UI kit.

## Run
- Node is in `~/.local/node/bin` on Alvin's Mac (add it to PATH). From `web/`: `npm install`, `npm run dev` (http://localhost:5173), `npm run build`, `npx oxlint src`.
- Backend: `uv run uvicorn lastock.api:app --reload` from the repo root. Vite proxies `/api` to `http://localhost:8000`.

## Data flow
- Every backend call goes through `src/api.js`. Pages never call `fetch` themselves.
- `USE_MOCK` in `src/api.js` switches between the in-browser mock (`src/mock/server.js`, data from `src/mock/data.json`, generated from `data/*.csv`) and the real API. Switching to the API is that one line.
- The frontend never calculates prices, allocations, fill rates or money. It shows what the API returns. Allowed: display formatting (`src/lib/format.js`), sorting and filtering the list on screen, bar widths from returned kg, and the markdown sticker label read from `price_per_kg / list_price_per_kg`.
- The API contract is `docs/spec.md` section 6. If it differs from the shapes below, change `src/api.js` (and the mock) to match the spec; do not change the pages' expectations silently.

## API shapes the screens use (mock = these)
| Call | Returns |
|---|---|
| `GET /api/state` | `{published_store_ids[], reservation_count, counted_store_ids[], pickup}` |
| `POST /api/reset` | `{ok}` |
| `GET /api/stores` | `[{store_id, name, area}]` |
| `GET /api/buyers` | `[{buyer, buyer_type}]` |
| `GET /api/board?store_id=` | `{store_id, store_name, date, rain, temp_c, published, expected_surplus_kg, guaranteed_kg, items[{store_id, store_name, item_id, name, category, list_price_per_kg, on_hand_kg, expected_surplus_kg, guaranteed_kg, reason}]}` |
| `POST /api/publish {store_ids[]}` | `{published_store_ids[]}` |
| `GET /api/listings?buyer_type=&after_1600=` | `{listings[{...board item, price_per_kg, price_dropped, guaranteed_left_kg}], store_count, guaranteed_left_kg, pickup}` |
| `POST /api/reservations {buyer, buyer_type, store_id, item_id, guaranteed_kg, extra_kg, after_1600}` | `{order, buyer, buyer_type, store_id, store_name, item_id, name, guaranteed_kg, extra_kg, price_per_kg, estimated_cost}` |
| `GET /api/reservations?buyer=` | `{reservations[], guaranteed_kg, extra_kg, estimated_cost}` |
| `GET /api/evening?store_id=` | `{store_id, store_name, items[{item_id, name, category, reserved_guaranteed_kg, reserved_extra_kg, actual_surplus_kg}], result}` (`result` as below, or null) |
| `POST /api/evening-count {store_id, counts[{item_id, actual_surplus_kg}]}` | `{store_id, store_name, allocation[{store_id, item_id, name, buyer, buyer_type, kind, kg}], kg_to_buyers, kg_donated, fill_rate, fill_target, below_guarantee[item_id]}` |
| `GET /api/net-value` | `{today: {date, stores, kg_sold, kg_donated, buyer_spend, commission, store_revenue, disposal_avoided, staff_cost, net_value, commission_rate, disposal_cost_per_kg, staff_min_per_day} or null, pilot: {stores, days, kg_sold, store_value_per_kg, store_value, staff_cost, net_value, kg_per_store_per_day, price_per_kg, deck{kg_sold, net_value}}}` |

## Design system
- Follow the approved reference card: white card, 1px border `line`, radius 16px, 16:9 photo, name, "Yamabuki · Branch", price with struck list price, divider, "Predicted availability", two-tone bar (guaranteed `#3A9A6A` over expected `#BCD8B6`), sage "Forecast insight" panel with the Lucide Sparkles icon, full-width dark pill button.
- Tokens live in `src/index.css` (`@theme`): forest `#13302A`, cream `#F7F5EE`, vermilion `#C2412D` (sparingly: current timeline step, price-drop sticker), salmon `#F2A08F`.
- Fonts: Zen Kaku Gothic New for headings (`font-display`), DM Sans for everything else. Numbers use the `num` class (tabular figures).
- Shared pieces are in `src/components/ui.jsx` (Photo, AvailabilityBar, Insight, Button, Select, Pills, Segmented, Dialog, PageHead, Empty, Skeleton). Reuse them before adding new ones.
- Photos: `public/img/<item_id>.jpg`, 16:9, warm neutral background. Add the id to `PHOTOS` in `ui.jsx`; items without a photo get a tinted tile with a Lucide icon. All ten items have photos. I01, I02, I04, I05 are cropped from the approved mockup; I03 and I06 to I10 are cut from one generated 3x2 grid and widened to 16:9 with their own background.
- Language: every UI string lives in `src/lib/strings.js` (English and Japanese). Components read them with `const { t } = usePrefs()` from `src/lib/prefs.jsx`; never hard-code UI text in a component. Item, category and store names, and the two forecast reason templates, are translated for display by id in `prefs.jsx`; anything else from the API shows as sent.
- Dark mode: the `dark` class on `<html>`. Use the theme tokens (`bg-page`, `bg-card`, `text-ink`, `bg-primary`/`text-on-primary`, `border-rule`, `bg-track`) instead of white, cream or forest for surfaces and text. The header and marketplace hero stay brand forest in both themes. Language and theme are saved in localStorage; the theme starts from the system setting.
- Marketplace map: `src/components/map/` (MarketMap, SupplierPreview, LocationToolbar) on Leaflet + React Leaflet with standard OpenStreetMap tiles (keep the attribution; tinted per theme by `.lt-tiles` in `index.css`). Store positions come from `storeLocation()` in `src/demo/storeLocations.js`: approximate demo data, always labelled as such in the UI, to be replaced by API fields (see `BACKEND-REQUESTS.md`). Distances and map-area filtering are display filtering in `src/lib/geo.js`; pin kilograms are sums of the listings' `guaranteed_left_kg`.
- Menu ideas (`#menu`, `src/pages/MenuIdeas.jsx`, `src/components/menu/`): Japanese dishes matched against one store's listings. Recipes are demo data in `src/demo/recipes.js` (say so in the UI; never call them AI). `src/lib/recipes.js` works out servings and the guaranteed/extra kilograms to reserve; reserving calls the existing `POST /api/reservations` once per ingredient. No money totals in the browser. Dish photos go in `public/img/dishes/<id>.jpg` (add the id to `DISH_PHOTOS` in `DishPhoto.jsx`); until then a card shows its ingredient photos.
- Motion: only image zoom on card hover, button colour transitions, dialog fade, loading shimmer. All off under `prefers-reduced-motion`.
- Responsive: cards 1 column on phones, 2 on tablets, 3 to 4 on desktop. Check 390, 820 and 1440 px wide before committing.
