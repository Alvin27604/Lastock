"""FastAPI server for the React frontend. Contract: docs/spec.md section 6.

Run with: uv run uvicorn lastock.api:app --reload
Docs: http://localhost:8000/docs

Demo state (published stores, reservations, allocations) lives in memory
and is cleared by POST /api/reset. All business logic comes from
lastock.logic; this file only translates between JSON and those functions.
"""

import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from lastock import config, data, logic, menu_fit

app = FastAPI(title="Lastock API", version="0.1.0")

# The Vite dev server proxies /api, so CORS is only a fallback for direct calls.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

BOARD = data.load_board()
ITEMS = data.load_items()
STORES = data.load_stores()
EVENING = data.load_evening()

RES_COLS = ["order", "buyer", "buyer_type", "store_id", "item_id", "guaranteed_kg", "extra_kg", "price_per_kg"]
STATE: dict = {"published": [], "reservations": [], "allocations": {}, "menu_fit": {}}
BUYERS = menu_fit.load_buyers()


def _kg(x: float) -> float:
    return round(float(x), 1)


def _yen(x: float) -> int:
    return int(round(float(x)))


def _reason(row) -> str:
    return row["reason_ai"] or row["reason"]


def _fits_for(buyer: str | None) -> dict:
    """{item_id: fit} for a buyer: a live analysis wins over the precomputed one."""
    if not buyer:
        return {}
    # Read the file on each call so a new data/menu_fit.json works without a restart.
    result = STATE["menu_fit"].get(buyer) or menu_fit.load_precomputed().get(buyer)
    return {f["item_id"]: f for f in result["fits"]} if result else {}


def _store(store_id: str) -> dict:
    match = STORES[STORES.store_id == store_id]
    if match.empty:
        raise HTTPException(400, f"Unknown store_id {store_id}")
    return match.iloc[0].to_dict()


def _board_row(store_id: str, item_id: str):
    match = BOARD[(BOARD.store_id == store_id) & (BOARD.item_id == item_id)]
    if match.empty:
        raise HTTPException(400, f"No listing for {store_id}/{item_id}")
    return match.iloc[0]


def _reserved(store_id: str, item_id: str, field: str) -> float:
    return sum(
        r[field] for r in STATE["reservations"]
        if r["store_id"] == store_id and r["item_id"] == item_id
    )


def _guaranteed_left(row) -> float:
    return max(row["guaranteed_kg"] - _reserved(row["store_id"], row["item_id"], "guaranteed_kg"), 0.0)


def _check_buyer_type(buyer_type: str) -> None:
    if buyer_type not in ("restaurant", "processor"):
        raise HTTPException(400, "buyer_type must be 'restaurant' or 'processor'")


# ---------- 6.1 Stores ----------

@app.get("/api/stores")
def get_stores() -> list[dict]:
    return STORES.to_dict("records")


# ---------- 6.2 Surplus board ----------

@app.get("/api/board")
def get_board(store_id: str) -> dict:
    store = _store(store_id)
    rows = BOARD[BOARD.store_id == store_id]
    first = rows.iloc[0]
    return {
        "date": first["date"],
        "rain": bool(first["rain"]),
        "temp_c": _kg(first["temp_c"]),
        "store": store,
        "published": store_id in STATE["published"],
        "rows": [
            {
                "item_id": r["item_id"], "name": r["name"], "name_ja": r["name_ja"],
                "category": r["category"],
                "list_price_per_kg": _yen(r["list_price_per_kg"]),
                "on_hand_kg": _kg(r["on_hand_kg"]),
                "expected_surplus_kg": _kg(r["expected_surplus_kg"]),
                "guaranteed_kg": _kg(r["guaranteed_kg"]),
                "reason": _reason(r),
                "reason_ja": r["reason_ja"],
            }
            for _, r in rows.iterrows()
        ],
    }


class PublishIn(BaseModel):
    store_ids: list[str]


@app.post("/api/listings/publish")
def publish(body: PublishIn) -> dict:
    for sid in body.store_ids:
        _store(sid)
        if sid not in STATE["published"]:
            STATE["published"].append(sid)
    return {"published_store_ids": STATE["published"]}


# ---------- 6.3 Marketplace ----------

@app.get("/api/listings")
def get_listings(buyer_type: str = "restaurant", after_1600: bool = False,
                 buyer: str | None = None) -> list[dict]:
    _check_buyer_type(buyer_type)
    rows = BOARD[BOARD.store_id.isin(STATE["published"])]
    fits = _fits_for(buyer)
    return [
        {
            "store_id": r["store_id"], "store_name": r["store_name"],
            "store_name_ja": r["store_name_ja"],
            "item_id": r["item_id"], "name": r["name"], "name_ja": r["name_ja"],
            "category": r["category"],
            "list_price_per_kg": _yen(r["list_price_per_kg"]),
            "price_per_kg": _yen(logic.buyer_price_per_kg(
                r["list_price_per_kg"], r["category"], buyer_type, after_1600)),
            "guaranteed_left_kg": _kg(_guaranteed_left(r)),
            "expected_surplus_kg": _kg(r["expected_surplus_kg"]),
            "reason": _reason(r),
            "reason_ja": r["reason_ja"],
            "menu_fit": fits.get(r["item_id"]),
        }
        for _, r in rows.iterrows()
    ]


class ReservationIn(BaseModel):
    buyer: str = Field(min_length=1)
    buyer_type: str
    store_id: str
    item_id: str
    guaranteed_kg: float = Field(ge=0)
    extra_kg: float = Field(ge=0)
    after_1600: bool = False


@app.post("/api/reservations")
def create_reservation(body: ReservationIn) -> dict:
    _check_buyer_type(body.buyer_type)
    if body.store_id not in STATE["published"]:
        raise HTTPException(400, f"Store {body.store_id} has not published its listings")
    row = _board_row(body.store_id, body.item_id)
    if body.guaranteed_kg + body.extra_kg <= 0:
        raise HTTPException(400, "Reserve more than 0 kg")
    left = _guaranteed_left(row)
    if body.guaranteed_kg > left + 1e-9:
        raise HTTPException(400, f"Only {left:.1f} kg guaranteed left")
    price = logic.buyer_price_per_kg(row["list_price_per_kg"], row["category"],
                                     body.buyer_type, body.after_1600)
    res = {
        "order": len(STATE["reservations"]) + 1,
        "buyer": body.buyer, "buyer_type": body.buyer_type,
        "store_id": body.store_id, "item_id": body.item_id,
        "guaranteed_kg": _kg(body.guaranteed_kg), "extra_kg": _kg(body.extra_kg),
        "price_per_kg": _yen(price),
        "estimated_cost": _yen((body.guaranteed_kg + body.extra_kg) * price),
    }
    STATE["reservations"].append(res)
    return res


@app.get("/api/reservations")
def get_reservations(buyer: str | None = None) -> list[dict]:
    return [r for r in STATE["reservations"] if buyer is None or r["buyer"] == buyer]


# ---------- 6.4 Evening count ----------

@app.get("/api/evening")
def get_evening(store_id: str) -> list[dict]:
    _store(store_id)
    rows = EVENING[EVENING.store_id == store_id].merge(ITEMS[["item_id", "name", "name_ja"]], on="item_id")
    return [
        {
            "item_id": r["item_id"], "name": r["name"], "name_ja": r["name_ja"],
            "actual_surplus_kg": _kg(r["actual_surplus_kg"]),
            "reserved_guaranteed_kg": _kg(_reserved(store_id, r["item_id"], "guaranteed_kg")),
            "reserved_extra_kg": _kg(_reserved(store_id, r["item_id"], "extra_kg")),
        }
        for _, r in rows.iterrows()
    ]


class CountIn(BaseModel):
    item_id: str
    actual_surplus_kg: float = Field(ge=0)


class ConfirmIn(BaseModel):
    store_id: str
    counts: list[CountIn]


@app.post("/api/evening/confirm")
def confirm_evening(body: ConfirmIn) -> dict:
    _store(body.store_id)
    res = pd.DataFrame(
        [{k: r[k] for k in RES_COLS} for r in STATE["reservations"] if r["store_id"] == body.store_id],
        columns=RES_COLS,
    )
    actual = pd.DataFrame(
        [{"store_id": body.store_id, "item_id": c.item_id, "actual_surplus_kg": c.actual_surplus_kg}
         for c in body.counts],
        columns=["store_id", "item_id", "actual_surplus_kg"],
    )
    alloc = logic.allocate(res, actual)
    STATE["allocations"][body.store_id] = alloc

    # Fill rate and missed guarantees, per reservation
    missed, reserved_g, delivered_g = [], 0.0, 0.0
    for _, r in res.iterrows():
        got = alloc[(alloc.buyer == r["buyer"]) & (alloc.item_id == r["item_id"])
                    & (alloc.kind == "guaranteed")].kg.sum()
        reserved_g += r["guaranteed_kg"]
        delivered_g += got
        if got + 1e-9 < r["guaranteed_kg"]:
            missed.append({"order": int(r["order"]), "buyer": r["buyer"], "item_id": r["item_id"],
                           "reserved_kg": _kg(r["guaranteed_kg"]), "delivered_kg": _kg(got)})

    return {
        "allocation": [
            {"store_id": a["store_id"], "item_id": a["item_id"], "buyer": a["buyer"],
             "buyer_type": a["buyer_type"], "kind": a["kind"], "kg": _kg(a["kg"])}
            for _, a in alloc.iterrows()
        ],
        "fill_rate": round(delivered_g / reserved_g, 3) if reserved_g > 0 else None,
        "missed_guarantees": missed,
    }


# ---------- 6.5 Net value ----------

@app.get("/api/net-value")
def get_net_value() -> dict:
    allocs = list(STATE["allocations"].values())
    today = None
    if allocs:
        v = logic.day_net_value(pd.concat(allocs, ignore_index=True), ITEMS)
        today = {k: (_kg(x) if k.startswith("kg") else _yen(x)) for k, x in v.items()}
        # The rates behind the numbers, so the receipt can print them
        today.update({
            "commission_rate": config.COMMISSION,
            "disposal_cost_per_kg": config.DISPOSAL_COST_PER_KG,
            "staff_min_per_day": config.STAFF_MIN_PER_DAY,
            "date": str(BOARD["date"].iloc[0]),
        })
    p = logic.pilot_projection()
    pilot = {k: (int(x) if k in ("stores", "days") else _yen(x)) for k, x in p.items()}
    return {"today": today, "pilot": pilot}


# ---------- 6.7 Buyers and menu fit ----------

@app.get("/api/buyers")
def get_buyers() -> list[dict]:
    return [dict(b, has_menu_fit=bool(_fits_for(b["buyer"]))) for b in BUYERS]


class MenuIn(BaseModel):
    buyer: str = Field(min_length=1)
    buyer_type: str
    cuisine: str = ""
    menu: list[str] = Field(min_length=1)


@app.post("/api/menu-fit/analyse")
def analyse_menu(body: MenuIn) -> dict:
    """Live ai& call: reads the menu and returns where each item fits."""
    _check_buyer_type(body.buyer_type)
    try:
        result = menu_fit.analyse(body.buyer, body.buyer_type, body.cuisine, body.menu)
    except Exception as e:
        raise HTTPException(503, f"Menu analysis is unavailable right now ({type(e).__name__}).")
    STATE["menu_fit"][body.buyer] = result
    return result


# ---------- 6.6 Reset ----------

@app.post("/api/reset")
def reset() -> dict:
    STATE["published"].clear()
    STATE["reservations"].clear()
    STATE["allocations"].clear()
    STATE["menu_fit"].clear()
    return {"ok": True}
