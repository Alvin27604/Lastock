"""Runs the demo journey through the API: publish, reserve, count, net value."""

import pytest
from fastapi.testclient import TestClient

from lastock.api import app

client = TestClient(app)


@pytest.fixture(autouse=True)
def fresh_state():
    client.post("/api/reset")
    yield


def test_stores_and_board():
    stores = client.get("/api/stores").json()
    assert len(stores) == 5
    board = client.get("/api/board", params={"store_id": "S1"}).json()
    assert board["store"]["store_id"] == "S1"
    assert board["published"] is False
    assert len(board["rows"]) == 10
    assert all(r["reason"] for r in board["rows"])


def test_unknown_store_is_400():
    assert client.get("/api/board", params={"store_id": "S9"}).status_code == 400


def test_listings_only_after_publish():
    assert client.get("/api/listings").json() == []
    client.post("/api/listings/publish", json={"store_ids": ["S1"]})
    listings = client.get("/api/listings", params={"buyer_type": "restaurant"}).json()
    assert len(listings) == 10
    salmon = next(x for x in listings if x["item_id"] == "I09")
    assert salmon["price_per_kg"] == 1250  # spec 4.1 example
    proc = client.get("/api/listings", params={"buyer_type": "processor"}).json()
    assert next(x for x in proc if x["item_id"] == "I09")["price_per_kg"] == 70


def test_reservation_limits():
    client.post("/api/listings/publish", json={"store_ids": ["S1"]})
    lettuce = next(x for x in client.get("/api/listings").json() if x["item_id"] == "I01")
    too_much = {"buyer": "A", "buyer_type": "restaurant", "store_id": "S1", "item_id": "I01",
                "guaranteed_kg": lettuce["guaranteed_left_kg"] + 1, "extra_kg": 0}
    assert client.post("/api/reservations", json=too_much).status_code == 400
    ok = dict(too_much, guaranteed_kg=lettuce["guaranteed_left_kg"])
    r = client.post("/api/reservations", json=ok)
    assert r.status_code == 200 and r.json()["order"] == 1
    after = next(x for x in client.get("/api/listings").json() if x["item_id"] == "I01")
    assert after["guaranteed_left_kg"] == 0


def test_reserve_unpublished_is_400():
    body = {"buyer": "A", "buyer_type": "restaurant", "store_id": "S2", "item_id": "I01",
            "guaranteed_kg": 0.1, "extra_kg": 0}
    assert client.post("/api/reservations", json=body).status_code == 400


def test_full_journey():
    client.post("/api/listings/publish", json={"store_ids": ["S1"]})
    client.post("/api/reservations", json={
        "buyer": "Trattoria Kita", "buyer_type": "restaurant", "store_id": "S1",
        "item_id": "I01", "guaranteed_kg": 0.5, "extra_kg": 0.2})
    counts = [{"item_id": r["item_id"], "actual_surplus_kg": r["actual_surplus_kg"]}
              for r in client.get("/api/evening", params={"store_id": "S1"}).json()]
    out = client.post("/api/evening/confirm", json={"store_id": "S1", "counts": counts}).json()
    kinds = {a["kind"] for a in out["allocation"]}
    assert {"guaranteed", "extra", "donation"} <= kinds
    assert out["fill_rate"] == 1.0
    nv = client.get("/api/net-value").json()
    assert nv["today"]["kg_sold"] == pytest.approx(0.7)
    assert nv["pilot"]["net_value"] == 311500  # deck: about 0.3m yen
    assert nv["today"]["commission_rate"] == 0.15
    assert nv["today"]["disposal_cost_per_kg"] == 95 and nv["today"]["staff_min_per_day"] == 25
    assert nv["today"]["date"] == "2026-12-11"


def test_net_value_before_count():
    assert client.get("/api/net-value").json()["today"] is None
