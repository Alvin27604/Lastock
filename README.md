# ラストック (rasutokku)

Prototype for NextGen Hackacase 2026 (Case 02, food waste at Yamabuki).

ラストック is a B2B marketplace for fresh supermarket surplus. At 14:00 each store sees how much surplus it will have at closing. Restaurants and food processors reserve it, and they collect it the next morning. Stores join for free and keep 85% of each sale; ラストック takes a 15% commission.

## The demo journey

1. **Surplus board (store, 14:00):** forecast surplus per item, with a guaranteed amount and a short reason.
2. **Marketplace (buyer):** buyers reserve guaranteed plus extra kilograms.
3. **Evening count (store):** the actual leftovers are allocated: guarantees first, then extras, then donation.
4. **Net value:** what the store gains today, and the projection for the 5-store pilot.

All data is simulated. Forecasts and AI-written reasons are computed ahead of time and saved in `data/`, so the app never trains a model or calls an API live.

## Run it

Needs [uv](https://docs.astral.sh/uv/).

```
uv sync
uv run streamlit run app.py
```

Run the tests with `uv run pytest`.

## Layout

```
app.py              entry point: role switch and navigation
pages/              the four screens
src/lastock/        data loading, forecast and business logic
data/               CSV files the app reads
docs/spec.md        screens, data format, function signatures, business rules
tests/              pytest tests for src/lastock
.streamlit/         theme
```
