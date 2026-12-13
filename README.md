# ラストック (rasutokku)

**A B2B marketplace that sells a supermarket's fresh surplus to restaurants and food processors, before it becomes waste.**

Built in two days for the NextGen Hackacase 2026 (Tokyo Student Network × Deloitte Tohmatsu Venture Support), Case 02: food waste at the fictional supermarket chain Yamabuki.

## The problem in one line

Supermarkets forecast demand, but some fresh food is always left at closing. Today it is marked down at 8:30 p.m. or thrown away, because there is no channel that sells it to businesses in time.

## How ラストック works

At 14:00 each store sees how much fresh surplus it will have at closing. It promises a cautious **guaranteed** amount, and restaurants and processors reserve it. After closing, the evening count decides who gets what, and buyers collect the next morning.

```mermaid
flowchart LR
    A["14:00<br/>Store sees its<br/>surplus forecast"] --> B["Buyers reserve<br/>guaranteed + extra kg"]
    B --> C["Closing<br/>Evening count<br/>allocates the food"]
    C --> D["Next morning<br/>Buyers collect,<br/>rest is donated"]
    D --> E["Store keeps 85%<br/>and saves disposal cost"]
```

**Business model:** free to join, 15% commission on each sale. The store keeps 85% of the sale and avoids about ¥95/kg in disposal cost.

## What the prototype shows

| Screen | Who | What happens |
|---|---|---|
| Surplus board (14:00) | Store | Expected and guaranteed kg per item, with the reason, then publish to the marketplace |
| Marketplace | Buyer | Listings priced for restaurants or processors, **menu fit by AI**, store map, reserve guaranteed + extra kg |
| Evening count | Store | Enter the real count; surplus is allocated and missed guarantees are flagged |
| Store gains | Store | What the store gained today, and the 12-week pilot projection |

The app has an English / 日本語 switch and a light / dark mode.

### AI menu fit (ai&)

Each buyer has a menu or product list. An LLM (GLM, hosted on [ai&](https://aiand.com)) reads it and says, for every surplus item, how well it fits, which dishes it could go into, and why, in English and Japanese.

> **Mackerel** at Kitchen Hoshi (teishoku): *high fit*, "Perfect for your saba misoni teishoku."
> **Mackerel** at Osaka Pickles Co.: *low fit*, "Strong smell and no product use; better to skip."

The same surplus gets a different recommendation for each buyer. Results for the demo buyers are generated in advance; the API can also analyse a new menu live.

## Architecture

```mermaid
flowchart TB
    UI["Frontend<br/>React + Vite + Tailwind<br/>(web/)"] -- "fetch /api/..." --> API["FastAPI<br/>(src/lastock/api.py)"]
    API --> LOGIC["Business logic in Python<br/>pricing · allocation · store gains<br/>(src/lastock/logic.py)"]
    API --> DATA["Simulated data<br/>CSV + JSON (data/)"]
    SCRIPT["scripts/menu_fit.py"] -- "one call per buyer" --> AIAND["ai& · GLM"]
    SCRIPT --> DATA
    API -. "optional live analysis" .-> AIAND
```

- **All business rules live in Python.** The frontend only shows what the API returns.
- **No database.** Demo state (listings, reservations, allocations) is kept in memory and cleared with the Reset button.
- **AI output is precomputed**, so the demo does not depend on a live AI call.

## The core logic

**Pricing.** Restaurants pay 50% of the list price (40% if still unreserved at 16:00, never below 20%). Processors pay ¥30 to ¥80/kg by category.

**Allocation after the evening count** (a waterfall, in reservation order):

1. Guaranteed kg first
2. Then extra kg
3. Whatever is left goes to donation

Example: lettuce counted at 1.8 kg, with two buyers who reserved 1.5 kg and 0.5 kg guaranteed. The first gets 1.5 kg, the second 0.3 kg, and the 0.2 kg shortfall is flagged. The fill rate is 90%, above the pilot target of 80%.

**Store gains** = 85% of sales + ¥95/kg disposal avoided. Staff time is not deducted: the 14:00 board and evening count take a few minutes of work that stores already do today for evening markdowns.

**Pilot projection** (5 stores, 12 weeks, 5 kg/store/day at ¥200/kg): 2.1 t sold, ¥265 of value per kg, about ¥0.56m gained by the stores.

## Run it locally

You need [uv](https://docs.astral.sh/uv/) and [Node.js](https://nodejs.org/).

```bash
# 1. Backend (from the repo root)
uv sync
uv run uvicorn lastock.api:app --reload     # http://localhost:8000/docs

# 2. Frontend (second terminal)
cd web
npm install
npm run dev                                 # http://localhost:5173
```

The precomputed AI results are in the repo, so no API key is needed to run the demo. To regenerate them or use live menu analysis, copy `.env.example` to `.env`, add an ai& key, and run `uv run python scripts/menu_fit.py`.

Tests: `uv run pytest` (25 tests: pricing, the allocation waterfall, store gains, the API journey and menu fit).

## What is simulated

- Stores, items, prices, the 14:00 forecast and the evening counts are sample data for one rainy Friday.
- Store locations on the map are approximate.
- Buyers and their menus are fictional.
- The forecast model is the next step: in the product, the 14:00 numbers come from the store's own forecast or from our optional forecasting upgrade.

## Repository layout

```
web/                 React frontend
src/lastock/         FastAPI app, business logic, ai& client, menu fit
data/                sample data and precomputed AI results
scripts/             menu_fit.py (calls ai&)
tests/               pytest tests
docs/spec.md         screens, data, API contract and business rules
app.py, pages/       earlier Streamlit version of the same journey (backup)
```

## Team

- **Ishaan Fartyal**: backend, business logic, AI integration
- **Alvin**: frontend and design
