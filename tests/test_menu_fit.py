"""Menu fit without calling ai&: the ai& reply is faked."""

from fastapi.testclient import TestClient

from lastock import api, menu_fit

client = TestClient(api.app)
ITEMS = [f"I{n:02d}" for n in range(1, 11)]

FAKE_REPLY = [
    {"item_id": "I01", "fit": "HIGH", "dishes": ["Insalata mista", "Panini", "Minestrone", "Extra"],
     "note": "Straight into your mixed salad.", "note_ja": "ミックスサラダにそのまま使えます。"},
    {"item_id": "I06", "fit": "weird", "dishes": ["Tart"], "note": "x", "note_ja": "x"},
    {"item_id": "I99", "fit": "high", "dishes": [], "note": "unknown item", "note_ja": ""},
    "not a dict",
]


def test_clean_validates_ai_output():
    fits = menu_fit.clean(FAKE_REPLY, ITEMS)
    assert [f["item_id"] for f in fits] == ["I01", "I06"]       # unknown item dropped
    assert fits[0]["fit"] == "high" and len(fits[0]["dishes"]) == 3  # lowercased, capped at 3
    assert fits[1]["fit"] == "low" and fits[1]["dishes"] == []      # bad level becomes low


def test_clean_accepts_wrapped_object():
    assert menu_fit.clean({"items": FAKE_REPLY}, ITEMS)[0]["item_id"] == "I01"


def test_buyers_endpoint():
    buyers = client.get("/api/buyers").json()
    assert {b["buyer"] for b in buyers} >= {"Trattoria Kita", "Kitchen Hoshi"}
    assert all(b["menu"] for b in buyers)


def test_live_analysis_feeds_listings(monkeypatch):
    client.post("/api/reset")
    monkeypatch.setattr(menu_fit.ai_client, "ask_json", lambda *a, **k: FAKE_REPLY)
    body = {"buyer": "Test Bistro", "buyer_type": "restaurant", "cuisine": "bistro", "menu": ["Salad"]}
    out = client.post("/api/menu-fit/analyse", json=body).json()
    assert out["fits"][0]["item_id"] == "I01"
    client.post("/api/listings/publish", json={"store_ids": ["S1"]})
    rows = client.get("/api/listings", params={"buyer_type": "restaurant", "buyer": "Test Bistro"}).json()
    lettuce = next(r for r in rows if r["item_id"] == "I01")
    assert lettuce["menu_fit"]["fit"] == "high"
    assert next(r for r in rows if r["item_id"] == "I02")["menu_fit"] is None
    assert lettuce["name_ja"] == "レタス" and lettuce["reason_ja"]


def test_analysis_failure_is_503(monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("no key")
    monkeypatch.setattr(menu_fit.ai_client, "ask_json", boom)
    body = {"buyer": "X", "buyer_type": "restaurant", "menu": ["Salad"]}
    assert client.post("/api/menu-fit/analyse", json=body).status_code == 503


def test_reset_clears_live_analysis(monkeypatch):
    monkeypatch.setattr(menu_fit.ai_client, "ask_json", lambda *a, **k: FAKE_REPLY)
    client.post("/api/menu-fit/analyse", json={"buyer": "Y", "buyer_type": "restaurant", "menu": ["Salad"]})
    client.post("/api/reset")
    client.post("/api/listings/publish", json={"store_ids": ["S1"]})
    rows = client.get("/api/listings", params={"buyer": "Y"}).json()
    assert all(r["menu_fit"] is None for r in rows)
