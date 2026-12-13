"""Business rules from docs/spec.md section 4, tested on the worked examples."""

import pandas as pd
import pytest

from lastock import data, logic

RES_COLS = ["order", "buyer", "buyer_type", "store_id", "item_id", "guaranteed_kg", "extra_kg", "price_per_kg"]


def res(*rows):
    return pd.DataFrame(rows, columns=RES_COLS)


def count(*rows):
    return pd.DataFrame(rows, columns=["store_id", "item_id", "actual_surplus_kg"])


def kg(alloc, buyer, kind):
    return round(alloc[(alloc.buyer == buyer) & (alloc.kind == kind)].kg.sum(), 1)


TWO_ORDERS = res(
    [1, "R", "restaurant", "S1", "I01", 1.5, 1.0, 200],
    [2, "P", "processor", "S1", "I01", 0.5, 1.5, 40],
)


# ---------- 4.1 Pricing ----------

def test_salmon_prices():
    assert logic.buyer_price_per_kg(2500, "seafood", "restaurant") == 1250
    assert logic.buyer_price_per_kg(2500, "seafood", "restaurant", after_1600=True) == 1000
    assert logic.buyer_price_per_kg(2500, "seafood", "processor") == 70


# ---------- 4.2 Allocation waterfall ----------

def test_enough_for_guarantees_extras_in_order():
    a = logic.allocate(TWO_ORDERS, count(["S1", "I01", 3.0]))
    assert kg(a, "R", "guaranteed") == 1.5 and kg(a, "P", "guaranteed") == 0.5
    assert kg(a, "R", "extra") == 1.0 and kg(a, "P", "extra") == 0.0
    assert kg(a, "donation", "donation") == 0.0


def test_shortfall_later_guarantee_partly_missed():
    a = logic.allocate(TWO_ORDERS, count(["S1", "I01", 1.8]))
    assert kg(a, "R", "guaranteed") == 1.5
    assert kg(a, "P", "guaranteed") == 0.3
    assert a[a.kind == "extra"].empty and a[a.kind == "donation"].empty


def test_leftover_goes_to_donation():
    a = logic.allocate(TWO_ORDERS, count(["S1", "I01", 5.2]))
    assert kg(a, "R", "extra") == 1.0 and kg(a, "P", "extra") == 1.5
    assert kg(a, "donation", "donation") == 0.7


def test_counted_but_not_reserved_all_donated():
    a = logic.allocate(res(), count(["S1", "I02", 0.9]))
    assert list(a.kind) == ["donation"] and a.kg.iloc[0] == 0.9


def test_reserved_but_not_counted_is_zero():
    a = logic.allocate(TWO_ORDERS, count())
    assert a.empty


def test_total_never_exceeds_count():
    for c in (0.0, 0.4, 1.8, 2.7, 9.9):
        a = logic.allocate(TWO_ORDERS, count(["S1", "I01", c]))
        assert round(a.kg.sum(), 1) == round(c, 1)


def test_price_passed_through():
    a = logic.allocate(TWO_ORDERS, count(["S1", "I01", 3.0]))
    assert set(a[a.buyer == "R"].price_per_kg) == {200}
    assert a[a.kind == "donation"].price_per_kg.isna().all()


# ---------- 4.3 Net value ----------

def test_net_value_spec_example():
    # 10 kg sold at 200 yen/kg at one store: net about 2,067 yen
    alloc = pd.DataFrame([["S1", "I01", "R", "restaurant", "guaranteed", 10.0, 200.0]],
                         columns=["store_id", "item_id", "buyer", "buyer_type", "kind", "kg", "price_per_kg"])
    v = logic.day_net_value(alloc, data.load_items())
    assert v["buyer_spend"] == 2000 and v["store_revenue"] == 1700 and v["commission"] == 300
    assert v["disposal_avoided"] == 950
    assert v["store_gains"] == 2650  # 1,700 kept + 950 disposal, before staff time
    assert v["net_value"] == pytest.approx(2066.67, abs=0.01)


def test_net_value_lettuce_example_and_donation_has_no_value():
    r = res([1, "R", "restaurant", "S1", "I01", 0.5, 0.3, 200])
    v = logic.day_net_value(logic.allocate(r, count(["S1", "I01", 1.3])), data.load_items())
    assert v["kg_sold"] == 0.8 and v["kg_donated"] == 0.5
    assert v["buyer_spend"] == 160
    assert round(v["net_value"]) == -371


def test_net_value_falls_back_to_list_price_rules():
    r = res([1, "R", "restaurant", "S1", "I09", 1.0, 0.0, None])
    v = logic.day_net_value(logic.allocate(r, count(["S1", "I09", 1.0])), data.load_items())
    assert v["buyer_spend"] == 1250  # salmon, restaurant 50% of 2,500


# ---------- 4.4 Pilot ----------

def test_pilot_matches_deck():
    p = logic.pilot_projection()
    assert p["kg_sold"] == 2100 and p["store_value_per_kg"] == 265
    assert round(p["net_value"]) == 311500
