"""Business logic the pages call. See docs/spec.md sections 3 and 4.

All four functions follow the spec. Owner: Ishaan.
"""

import pandas as pd

from lastock import config


def buyer_price_per_kg(
    list_price_per_kg: float,
    category: str,
    buyer_type: str,
    after_1600: bool = False,
) -> float:
    """Price per kg for a buyer type (spec 4.1)."""
    if buyer_type == "processor":
        return float(config.PROCESSOR_PRICE_PER_KG[category])
    share = config.RESTAURANT_SHARE_OF_LIST
    if after_1600:
        share -= config.LATE_DROP
    share = max(share, config.PRICE_FLOOR_SHARE)
    return round(list_price_per_kg * share, 0)


def _tenths(kg: float) -> int:
    """Work in whole tenths of a kg so the waterfall never drifts on float maths."""
    return int(round(float(kg) * 10))


def allocate(reservations: pd.DataFrame, actual: pd.DataFrame) -> pd.DataFrame:
    """Evening waterfall per store and item (spec 4.2).

    1. Guaranteed kg, in reservation order, up to what was counted.
    2. Extra kg, in reservation order, from what is left.
    3. The rest goes to donation.

    An item with reservations but no count is treated as 0 kg counted.
    If reservations carry price_per_kg, it is passed through to the rows,
    so day_net_value can use the price each buyer agreed.
    """
    columns = ["store_id", "item_id", "buyer", "buyer_type", "kind", "kg", "price_per_kg"]
    if len(reservations):
        res = reservations.sort_values("order")
    else:
        res = pd.DataFrame(columns=["order", "buyer", "buyer_type", "store_id", "item_id",
                                    "guaranteed_kg", "extra_kg"])
    has_price = "price_per_kg" in res.columns

    counted = {(r.store_id, r.item_id): r.actual_surplus_kg for r in actual.itertuples()}
    keys = sorted(set(counted) | set(zip(res.store_id, res.item_id)))

    rows = []
    for store_id, item_id in keys:
        left = _tenths(counted.get((store_id, item_id), 0.0))
        mine = res[(res.store_id == store_id) & (res.item_id == item_id)]
        for kind, field in (("guaranteed", "guaranteed_kg"), ("extra", "extra_kg")):
            for r in mine.itertuples():
                give = min(_tenths(getattr(r, field)), left)
                left -= give
                if give > 0:
                    price = float(r.price_per_kg) if has_price and pd.notna(r.price_per_kg) else None
                    rows.append([store_id, item_id, r.buyer, r.buyer_type, kind, give / 10, price])
        if left > 0:
            rows.append([store_id, item_id, "donation", "donation", "donation", left / 10, None])
    return pd.DataFrame(rows, columns=columns)


def day_net_value(allocation: pd.DataFrame, items: pd.DataFrame) -> dict:
    """What the stores gain today from the confirmed allocations (spec 4.3).

    Each sold kg is valued at the price the buyer agreed (price_per_kg on the
    allocation row). Rows without a price fall back to buyer_price_per_kg
    without the 16:00 drop. Donated kg are reported but carry no value.
    """
    sold = allocation[allocation.kind != "donation"].merge(
        items[["item_id", "category", "list_price_per_kg"]], on="item_id", how="left")
    price = pd.to_numeric(sold.get("price_per_kg"), errors="coerce") if len(sold) else pd.Series(dtype=float)
    fallback = [
        buyer_price_per_kg(r.list_price_per_kg, r.category, r.buyer_type) for r in sold.itertuples()
    ]
    price = price.fillna(pd.Series(fallback, index=sold.index, dtype=float)) if len(sold) else price

    kg_sold = float(sold.kg.sum())
    kg_donated = float(allocation.loc[allocation.kind == "donation", "kg"].sum())
    buyer_spend = float((sold.kg * price).sum()) if len(sold) else 0.0
    n_stores = allocation.store_id.nunique()
    staff_cost = n_stores * config.STAFF_MIN_PER_DAY / 60 * config.STAFF_RATE_PER_HOUR
    store_revenue = buyer_spend * (1 - config.COMMISSION)
    disposal_avoided = kg_sold * config.DISPOSAL_COST_PER_KG
    return {
        "kg_sold": kg_sold,
        "kg_donated": kg_donated,
        "buyer_spend": buyer_spend,
        "store_revenue": store_revenue,
        "commission": buyer_spend * config.COMMISSION,
        "disposal_avoided": disposal_avoided,
        "store_gains": store_revenue + disposal_avoided,  # before staff time
        "staff_cost": staff_cost,
        "net_value": store_revenue + disposal_avoided - staff_cost,
    }


def pilot_projection() -> dict:
    """Deck arithmetic for the 5-store, 12-week pilot (spec 4.4)."""
    stores, days = config.PILOT_STORES, config.PILOT_DAYS
    kg_sold = config.KG_PER_STORE_PER_DAY * stores * days
    value_per_kg = config.PRICE_PER_KG * (1 - config.COMMISSION) + config.DISPOSAL_COST_PER_KG
    store_value = kg_sold * value_per_kg
    staff_cost = stores * days * config.STAFF_MIN_PER_DAY / 60 * config.STAFF_RATE_PER_HOUR
    return {
        "stores": stores,
        "days": days,
        "kg_sold": kg_sold,
        "store_value_per_kg": value_per_kg,
        "store_value": store_value,
        "staff_cost": staff_cost,
        "net_value": store_value - staff_cost,
    }
