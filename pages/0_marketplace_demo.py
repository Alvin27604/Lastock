"""Marketplace look test: can Streamlit look like a real marketplace?

Throwaway test page built to decide between Streamlit and a JS stack.
If we keep Streamlit, Alvin can take this over as the base for spec 1.2.
"""

import streamlit as st

from lastock import data, logic

ICONS = {
    "Lettuce": "🥬", "Tomatoes": "🍅", "Spinach": "🌿", "Bananas": "🍌",
    "Bread loaf": "🍞", "Croissants": "🥐", "Chicken thigh": "🍗",
    "Pork mince": "🥩", "Salmon fillet": "🐟", "Mackerel": "🐟",
}
DEFAULT_BUYER = {"Restaurant": "Trattoria Kita", "Processor": "Osaka Pickles Co."}

st.html("""
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Zen+Kaku+Gothic+New:wght@500;700&display=swap');
html, body, [class*="st-"], .stMarkdown { font-family: 'DM Sans', sans-serif; }
#MainMenu, footer, .stAppDeployButton { visibility: hidden; }
.lt-hero { background: #13302A; color: #F7F5EE; border-radius: 18px; padding: 28px 32px; margin-bottom: 8px; }
.lt-hero h1 { font-family: 'Zen Kaku Gothic New', sans-serif; color: #F7F5EE; font-size: 2.1rem; margin: 0; padding: 0; }
.lt-hero p { color: #F2A08F; margin: 4px 0 0 0; font-size: 1.05rem; }
.lt-stats { display: flex; gap: 36px; margin-top: 18px; }
.lt-stat b { display: block; font-size: 1.5rem; color: #F7F5EE; }
.lt-stat span { font-size: .85rem; color: #cfd8d3; }
.lt-icon { font-size: 2.6rem; text-align: center; background: #F7F5EE; border-radius: 12px; padding: 14px 0; margin-bottom: 10px; }
.lt-title { font-weight: 700; font-size: 1.1rem; color: #13302A; }
.lt-store { font-size: .85rem; color: #5b6b66; margin-bottom: 8px; }
.lt-price { font-weight: 700; font-size: 1.45rem; color: #C2412D; }
.lt-price span { font-size: .85rem; font-weight: 500; color: #5b6b66; }
.lt-list { font-size: .8rem; color: #5b6b66; text-decoration: line-through; }
.lt-badges { margin: 10px 0 6px 0; }
.lt-badge { display: inline-block; font-size: .75rem; border-radius: 999px; padding: 3px 10px; margin: 0 4px 4px 0; background: #EAE6DA; color: #13302A; }
.lt-badge.g { background: #13302A; color: #F7F5EE; }
.lt-reason { font-size: .8rem; color: #13302A; background: #FBEDE9; border-left: 3px solid #C2412D; padding: 6px 8px; border-radius: 6px; min-height: 52px; }
</style>
""")

board = data.load_board()
reservations = st.session_state.get("reservations", [])


def guaranteed_left(store_id: str, item_id: str, guaranteed_kg: float) -> float:
    taken = sum(
        r["guaranteed_kg"] for r in reservations
        if r["store_id"] == store_id and r["item_id"] == item_id
    )
    return round(max(guaranteed_kg - taken, 0.0), 1)


@st.dialog("Reserve surplus")
def reserve_dialog(row: dict, price: float, buyer: str, buyer_type: str) -> None:
    left = guaranteed_left(row["store_id"], row["item_id"], row["guaranteed_kg"])
    st.markdown(f"### {ICONS.get(row['name'], '')} {row['name']}")
    st.caption(f"{row['store_name']} · pickup tomorrow 08:00 to 10:00")
    g = st.number_input("Guaranteed kg", 0.0, max(left, 0.0), left, 0.1,
                        help="The store promises this amount.")
    e = st.number_input("Extra kg", 0.0, float(row["expected_surplus_kg"]), 0.0, 0.1,
                        help="Filled only if the evening count allows.")
    st.markdown(f"**Estimated cost ¥{(g + e) * price:,.0f}** at ¥{price:,.0f}/kg")
    if st.button("Confirm reservation", type="primary", width="stretch", disabled=(g + e) == 0):
        reservations.append({
            "order": len(reservations) + 1, "buyer": buyer, "buyer_type": buyer_type.lower(),
            "store_id": row["store_id"], "item_id": row["item_id"],
            "guaranteed_kg": g, "extra_kg": e,
        })
        st.session_state["reservations"] = reservations
        st.session_state["just_reserved"] = f"Reserved {g + e:.1f} kg {row['name'].lower()} from {row['store_name']}"
        st.rerun()


# Hero
total_g = sum(guaranteed_left(r.store_id, r.item_id, r.guaranteed_kg) for r in board.itertuples())
st.html(f"""
<div class="lt-hero">
  <h1>ラストック</h1>
  <p>Today's fresh surplus from Kansai supermarkets, collected tomorrow morning</p>
  <div class="lt-stats">
    <div class="lt-stat"><b>{len(board)}</b><span>listings</span></div>
    <div class="lt-stat"><b>{total_g:.1f} kg</b><span>guaranteed, still free</span></div>
    <div class="lt-stat"><b>{board.store_id.nunique()}</b><span>stores</span></div>
    <div class="lt-stat"><b>08:00</b><span>pickup tomorrow</span></div>
  </div>
</div>
""")

if msg := st.session_state.pop("just_reserved", None):
    st.toast(msg, icon="✅")

# Buyer and filters
c1, c2, c3, c4 = st.columns([1.2, 1.4, 2.2, 1.4])
buyer_type = c1.segmented_control("I am a", ["Restaurant", "Processor"], default="Restaurant") or "Restaurant"
buyer = c2.text_input("Business", DEFAULT_BUYER[buyer_type])
cats = c3.pills("Category", ["produce", "bakery", "meat", "seafood"], selection_mode="multi",
                default=["produce", "bakery", "meat", "seafood"], format_func=str.capitalize)
store = c4.selectbox("Store", ["All stores", *sorted(board.store_name.unique())])

view = board[board.category.isin(cats or [])]
if store != "All stores":
    view = view[view.store_name == store]
view = view.sort_values("guaranteed_kg", ascending=False)

# Card grid
rows = view.to_dict("records")
COLS = 4
for start in range(0, len(rows), COLS):
    cols = st.columns(COLS)
    for col, row in zip(cols, rows[start:start + COLS]):
        price = logic.buyer_price_per_kg(row["list_price_per_kg"], row["category"], buyer_type.lower())
        left = guaranteed_left(row["store_id"], row["item_id"], row["guaranteed_kg"])
        reason = row["reason_ai"] or row["reason"]
        with col.container(border=True):
            st.html(f"""
            <div class="lt-icon">{ICONS.get(row['name'], '🛒')}</div>
            <div class="lt-title">{row['name']}</div>
            <div class="lt-store">{row['store_name']}</div>
            <div class="lt-price">¥{price:,.0f}<span> /kg</span></div>
            <div class="lt-list">list ¥{row['list_price_per_kg']:,.0f}/kg</div>
            <div class="lt-badges">
              <span class="lt-badge g">Guaranteed {left:.1f} kg</span>
              <span class="lt-badge">Expected {row['expected_surplus_kg']:.1f} kg</span>
            </div>
            <div class="lt-reason">{reason}</div>
            """)
            if st.button("Reserve", key=f"res_{row['store_id']}_{row['item_id']}",
                         type="primary", width="stretch"):
                reserve_dialog(row, price, buyer, buyer_type)

# The buyer's reservations
mine = [r for r in reservations if r["buyer"] == buyer]
with st.expander(f"Your reservations ({len(mine)})", expanded=bool(mine)):
    if mine:
        st.dataframe(mine, hide_index=True)
    else:
        st.caption("Nothing reserved yet.")
