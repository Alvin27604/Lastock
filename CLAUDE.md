# CLAUDE.md: ラストック prototype

Stable rules for this project. Two people work on it, each with their own Claude Code session, and both sessions read this file. The full spec (screens, data, functions, business rules, API) is in `docs/spec.md`.

## Project
NextGen Hackacase 2026, Day 2 prototype for Case 02 (food waste at the fictional supermarket chain Yamabuki). The judges need a working primary user journey tied to the business model; simulated data and mock integrations are allowed.

ラストック is a B2B marketplace for fresh supermarket surplus (produce, bakery, meat, seafood; deli is out of scope). At 14:00 the store sees its forecast surplus, buyers (restaurants and processors) reserve it, the evening count allocates it, and buyers collect the next morning. Free to join, 15% commission per sale, forecasting as an optional paid upgrade.

## Architecture
```
React + JavaScript + Tailwind (Vite)   web/          Alvin
        │  fetch, JSON over HTTP (/api/...)
FastAPI                                src/lastock/api.py
        │
Python: data, forecast, pricing, allocation, store gains   src/lastock/   Ishaan
        │
CSV files in data/ (simulated)
```
- **No database.** Data comes from the CSV files in `data/`. Demo state (published listings, reservations, allocations) lives in the API's memory and is cleared by `POST /api/reset`.
- **All business logic is Python.** The frontend only displays data and sends user actions to the API. It never calculates prices, allocations or money.
- The API contract (every endpoint, request and response) is in `docs/spec.md` section 6. It is the interface between frontend and backend.
- Forecasts and AI wording are computed ahead of time and saved in `data/`. Nothing trains a model or calls ai& during the demo.
- **Streamlit fallback:** `app.py` and `pages/` hold a working Streamlit version of the same journey. It stays on `main` as the backup demo. Only fix bugs there; do not delete it.

## Team
- **Ishaan:** backend. `src/lastock/` (including `api.py`), `data/`, `tests/`, the API contract in `docs/spec.md`. Works on `main`.
- **Alvin:** frontend. `web/` (React app) with its own `web/CLAUDE.md` for frontend rules. Works on the branch `design/front-end-journey`.

## Branches and merging
- `main` must always run. The demo video is recorded from `main`.
- Alvin merges his branch into `main` at checkpoints (when a screen works), with a normal merge commit. Never squash.
- Alvin picks up backend changes with `git merge main` on his branch.
- Never delete or rename the other person's files on your branch: a later merge would delete them on `main` too.
- This root `CLAUDE.md` and `docs/spec.md` are edited on `main` only.
- Pull before starting work, commit small changes often.
- Endpoint paths, request fields and response fields in `docs/spec.md` are fixed. Fields may be added; changing or removing one needs both to agree, with the spec updated in the same commit.
- CSV columns in `data/` are fixed. New columns may be added; existing ones are not renamed or removed.
- Before `uv add`: pull first, then commit and push straight after.

## Deliverables (Day 2)
- Submission form closes at 17:15. Needed: the GitHub repo link and the slide deck.
- The deck contains a demo video (recorded locally) or a link/QR to a live demo. Plan: video.

## Constants (must match the pitch deck)
All live in `src/lastock/config.py`. Never hard-code these numbers elsewhere.
- Price to buyers, blended: ¥200/kg (deck assumption A2)
- Commission: 15%; the store keeps 85% (A3)
- Disposal cost avoided: ¥95/kg (case Exh. 8)
- Staff time: 25 min per store per day at ¥1,400/h (A7)
- Surplus sold: 5 kg per store per day (A1)
- Pilot: 5 stores, 84 days (12 weeks)

## Fixed terms
| Term | Meaning | Avoid |
|---|---|---|
| surplus | fresh food left at closing that is still good to eat | waste, leftovers (in the UI) |
| expected surplus | forecast median (P50) of surplus at closing | prediction |
| guaranteed | surplus the store promises; on hand minus 90th-percentile afternoon demand | minimum, safe amount |
| extra | reserved beyond the guarantee; filled only if the count allows | bonus |
| evening count | the store's actual count at closing | stocktake |
| buyer | restaurant or processor | customer (customers are shoppers) |
| store gains | headline metric: 85% of sales plus disposal avoided; staff time is not deducted (decided 13 Dec) | profit, net value |

## Phases
- Phase 1 (core journey): sample data, API, all four screens working end to end in React (Streamlit as fallback).
- Phase 2 (bonus, only after phase 1 works): GradientBoostingRegressor forecast, AI-polished reasons via ai&.

## Working with Claude
- Get explicit permission before creating or changing files; small agreed fixes may go ahead, then report exactly which files changed.
- No em dashes and no "X, not Y" constructions in UI text or docs.
- Never commit `.env`, case PDFs, the pitch deck or other case material. The repo is public.

## Environment
- Python 3.12, managed with uv: `uv sync`, `uv run pytest`.
- API: `uv run uvicorn lastock.api:app --reload` (http://localhost:8000, docs at /docs).
- Frontend: in `web/`, `npm install` then `npm run dev` (http://localhost:5173). Vite forwards `/api` to port 8000.
- Streamlit fallback: `uv run streamlit run app.py`.
- Windows and PowerShell. Run uv, npm and git from your own machine.
- ai& key: `AIAND_API_KEY` in `.env` (copy `.env.example`). Only the offline scripts use it.
- Repo: `Alvin27604/Lastock` (public). The demo runs locally.
