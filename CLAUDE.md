# CLAUDE.md: ラストック prototype

Stable rules for this project. Two people work on it, each with their own Claude Code session, and both sessions read this file. The full spec (screens, data, functions, business rules) is in `docs/spec.md`.

## Project
NextGen Hackacase 2026, Day 2 prototype for Case 02 (food waste at the fictional supermarket chain Yamabuki). The judges need a working primary user journey tied to the business model; simulated data and mock integrations are allowed.

ラストック is a B2B marketplace for fresh supermarket surplus (produce, bakery, meat, seafood; deli is out of scope). At 14:00 the store sees its forecast surplus, buyers (restaurants and processors) reserve it, the evening count allocates it, and buyers collect the next morning. Free to join, 15% commission per sale, forecasting as an optional paid upgrade.

## Architecture
- Everything is Python. Streamlit for the UI, pandas for data, scikit-learn for the forecast (phase 2).
- No database, no login, no live API calls. State lives in `st.session_state`; a sidebar role switch (Store / Buyer / Results) stands in for logging in.
- Forecasts and AI wording are computed ahead of time and saved as CSV in `data/`. The app only reads them.
- Pages never contain business logic. They call functions in `src/lastock/` (see `docs/spec.md`).

## Team
Two people work on this repo, each with their own Claude Code session.
- **Ishaan** writes most of the code: data, forecast, business logic, app and pages.
- **Alvin** works on the visual design of the front end: layout, colours, fonts, CSS, images (mainly `.streamlit/config.toml` and `assets/`).

Because both push to the same repo:
- Pull before starting work, and commit small changes often.
- Check before changing something the other person is working on, especially page styling and the theme.
- Function names, arguments and return columns in `docs/spec.md` are fixed. Change them only after both agree, and update the spec in the same commit.
- CSV columns in `data/` are fixed. New columns may be added; existing ones are not renamed or removed.
- Before `uv add`: pull first, then commit and push straight after.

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
| net value | what the store gains: 85% of sales plus disposal avoided, minus staff time | profit |

## Phases
- Phase 1 (core journey): sample data, simple quantile forecast, all four screens working end to end.
- Phase 2 (bonus, only after phase 1 works): GradientBoostingRegressor forecast, AI-polished reasons via ai&.

## Working with Claude
- Get explicit permission before creating or changing files; small agreed fixes may go ahead, then report exactly which files changed.
- No em dashes and no "X, not Y" constructions in UI text or docs.
- Never commit `.env`, case PDFs, the pitch deck or other case material. The repo is public.

## Environment
- Python 3.12, managed with uv: `uv sync`, `uv run streamlit run app.py`, `uv run pytest`.
- Windows and PowerShell. Run uv and git from your own machine.
- ai& key: `AIAND_API_KEY` in `.env` (copy `.env.example`). Only the offline scripts use it.
- Deploy: Streamlit Community Cloud from the GitHub repo `Alvin27604/Lastock`.
