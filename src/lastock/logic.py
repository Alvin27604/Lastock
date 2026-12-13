"""Business logic the pages call. See docs/spec.md sections 3 and 4.

Status: buyer_price_per_kg and pilot_projection follow the spec.
allocate and day_net_value are PLACEHOLDERS: their arguments and return
shapes are final, so pages can be built against them, but the insides
will be replaced (owner: Ishaan).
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


def allocate(reservations: pd.DataFrame, actual: pd.DataFrame) -> pd.DataFrame:
    """PLACEHOLDER. Fills every reservation in full and donates the rest.

    The real version applies the waterfall in spec 4.2, including shortfalls.
    """
    columns = ["store_id", "item_id", "buyer", "buyer_type", "kind", "kg"]
    rows = []
    for _, r in reservations.iterrows():
        rows.append([r.store_id, r.item_id, r.buyer, r.buyer_type, "guaranteed", r.guaranteed_kg])
        if r.extra_kg > 0:
            rows.append([r.store_id, r.item_id, r.buyer, r.buyer_type, "extra", r.extra_kg])
    for _, a in actual.iterrows():
        mask = (reservations.store_id == a.store_id) & (reservations.item_id == a.item_id)
        reserved = (reservations.loc[mask, "guaranteed_kg"] + reservations.loc[mask, "extra_kg"]).sum()
        left = round(a.actual_surplus_kg - reserved, 2)
        if left > 0:
            rows.append([a.store_id, a.item_id, "donation", "donation", "donation", left])
    return pd.DataFrame(rows, columns=columns)


def day_net_value(allocation: pd.DataFrame, items: pd.DataFrame) -> dict:
    """PLACEHOLDER. Values sold kg at the blended deck price.

    The real version prices each row with buyer_price_per_kg (spec 4.3).
    """
    sold = allocation[allocation.kind != "donation"]
    kg_sold = float(sold.kg.sum())
    kg_donated = float(allocation.loc[allocation.kind == "donation", "kg"].sum())
    buyer_spend = kg_sold * config.PRICE_PER_KG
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
