"""Marketplace, buyer view (owner: Ishaan, design: Alvin). Spec 1.2."""

import pandas as pd
import streamlit as st

from lastock import config, logic
from pages import _ui as ui

listings = st.session_state.get("listings")
reservations = st.session_state["reservations"]

if listings is None:
    ui.head("Marketplace", "Fresh surplus from Yamabuki stores, collected " + ui.PICKUP + ".")
    ui.empty(
        "Nothing is listed yet",
        "Stores publish their surplus board at 14:00. Publish one from the store view and it appears here.",
        "board", "Go to the surplus board",
    )
    st.stop()


def taken(store_id: str, item_id: str, field: str) -> float:
    return sum(r[field] for r in reservations if r["store_id"] == store_id and r["item_id"] == item_id)


def guaranteed_left(row: dict) -> float:
    return round(max(row["guaranteed_kg"] - taken(row["store_id"], row["item_id"], "guaranteed_kg"), 0.0), 1)


# Heading first, filled in once the buyer is known
head_slot = st.container()

# Buyer and filters
c1, c2, c3, c4, c5 = st.columns([1.4, 2.6, 1.2, 1.2, 1.1], vertical_alignment="bottom")
buyer = c1.selectbox("Buying as", list(ui.BUYERS), key="buyer")
buyer_type = ui.BUYERS[buyer]
cats = c2.pills("Category", ["produce", "bakery", "meat", "seafood"], selection_mode="multi",
                default=["produce", "bakery", "meat", "seafood"], format_func=str.capitalize)
store_names = sorted(listings.store_name.unique())
store = c3.selectbox("Store", ["All stores", *store_names])
sort = c4.selectbox("Sort by", ["Most guaranteed", "Lowest price", "Item name"])
clock = c5.segmented_control("Demo clock", ["14:00", "16:00"], default="14:00", required=True,
                             help="At 16:00 the restaurant price drops on items nobody has reserved yet.")

# Price every listing for this buyer
view = listings.copy()
view["late"] = [
    clock == "16:00" and taken(r.store_id, r.item_id, "guaranteed_kg") + taken(r.store_id, r.item_id, "extra_kg") == 0
    for r in view.itertuples()
]
view["price"] = [
    logic.buyer_price_per_kg(r.list_price_per_kg, r.category, buyer_type, after_1600=r.late)
    for r in view.itertuples()
]
view["left"] = [guaranteed_left(r) for r in view.to_dict("records")]
view = view[view.category.isin(cats or [])]
if store != "All stores":
    view = view[view.store_name == store]
view = {
    "Most guaranteed": view.sort_values(["left", "expected_surplus_kg"], ascending=False),
    "Lowest price": view.sort_values("price"),
    "Item name": view.sort_values(["name", "store_name"]),
}[sort]

lede = (
    f"{len(listings)} listings from {listings.store_id.nunique()} Yamabuki stores. "
    f"<b>{ui.kg(sum(guaranteed_left(r) for r in listings.to_dict('records')))}</b> guaranteed is still free. "
    f"Collect {ui.PICKUP}. "
)
if buyer_type == "processor":
    lede += "As a processor you pay a fixed price per kilogram for each category."
else:
    lede += f"As a restaurant you pay {config.RESTAURANT_SHARE_OF_LIST:.0%} of the list price."
with head_slot:
    ui.head("Marketplace", lede)
st.write("")


@st.dialog("Reserve surplus")
def reserve_dialog(row: dict) -> None:
    left = row["left"]
    st.markdown(f"### {ui.icon(row['name'])} {row['name']}")
    st.caption(f"{row['store_name']}. Collect {ui.PICKUP}.")
    g = st.number_input("Guaranteed kg", 0.0, max(left, 0.0), left, 0.1, format="%.1f",
                        disabled=left == 0,
                        help="The store promises this amount.")
    e = st.number_input("Extra kg", 0.0, float(row["expected_surplus_kg"]), 0.0, 0.1, format="%.1f",
                        help="Filled only if the evening count allows.")
    st.markdown(f"**Estimated cost {ui.yen((g + e) * row['price'])}** at {ui.yen(row['price'])}/kg")
    if st.button("Reserve", type="primary", width="stretch", disabled=(g + e) == 0):
        reservations.append({
            "order": len(reservations) + 1, "buyer": buyer, "buyer_type": buyer_type,
            "store_id": row["store_id"], "item_id": row["item_id"],
            "guaranteed_kg": round(g, 1), "extra_kg": round(e, 1),
            "price_per_kg": row["price"],
        })
        st.session_state["just_reserved"] = (
            f"Reserved {g + e:.1f} kg {row['name'].lower()} from {row['store_name']}"
        )
        st.rerun()


if msg := st.session_state.pop("just_reserved", None):
    st.toast(msg, icon=":material/check_circle:")


def sticker(row: dict) -> str:
    """Supermarket markdown sticker: 半額 (half price) or N割引 (N tenths off)."""
    if buyer_type == "processor":
        return '<div class="lk-sticker proc" title="Processor price"><b>加工用</b><span>processing</span></div>'
    off = 1 - row["price"] / row["list_price_per_kg"]
    if round(off, 2) == 0.5:
        return '<div class="lk-sticker" title="Half price"><b>半額</b><span>half price</span></div>'
    return (f'<div class="lk-sticker" title="{off:.0%} off list price">'
            f'<b>{round(off * 10)}割引</b><span>{off:.0%} off</span></div>')


if view.empty:
    st.info("No listings match these filters.", icon=":material/filter_alt_off:")

rows = view.to_dict("records")
COLS = 4
for start in range(0, len(rows), COLS):
    cols = st.columns(COLS)
    for col, row in zip(cols, rows[start:start + COLS]):
        left = row["left"]
        reason = row["reason_ai"] or row["reason"]
        g_chip = (f'<span class="g">{left:.1f} kg guaranteed free</span>' if left > 0
                  else '<span class="g out">Guarantee fully reserved</span>')
        with col.container(border=True, key=f"card_{row['store_id']}_{row['item_id']}"):
            st.html(f"""
            <div class="lk-card">
              <div class="pic">{ui.icon(row['name'])}{sticker(row)}</div>
              <h4>{ui.esc(row['name'])}</h4>
              <div class="store">{ui.esc(row['store_name'])}</div>
              <div class="price">{ui.yen(row['price'])}<small> /kg</small></div>
              <div class="list">list price <s>{ui.yen(row['list_price_per_kg'])}/kg</s></div>
              <div class="kg">{g_chip}<span>{row['expected_surplus_kg']:.1f} kg expected</span></div>
              <p class="why">{ui.esc(reason)}</p>
            </div>""")
            label = "Reserve" if left > 0 else "Reserve extra"
            if st.button(label, key=f"res_{row['store_id']}_{row['item_id']}",
                         type="primary" if left > 0 else "secondary", width="stretch"):
                reserve_dialog(row)

# This buyer's reservations
mine = [r for r in reservations if r["buyer"] == buyer]
st.html(f'<h2 class="lk-h2">Your reservations</h2>')
if not mine:
    st.caption(f"{buyer} has not reserved anything yet.")
else:
    names = listings.set_index(["store_id", "item_id"])[["name", "store_name"]]
    table = pd.DataFrame([
        {
            "Order": r["order"],
            "Item": names.loc[(r["store_id"], r["item_id"]), "name"],
            "Store": names.loc[(r["store_id"], r["item_id"]), "store_name"],
            "Guaranteed": r["guaranteed_kg"],
            "Extra": r["extra_kg"],
            "Price": r["price_per_kg"],
            "Estimated cost": (r["guaranteed_kg"] + r["extra_kg"]) * r["price_per_kg"],
        }
        for r in mine
    ])
    st.dataframe(
        table, hide_index=True,
        column_config={
            "Guaranteed": st.column_config.NumberColumn(format="%.1f kg"),
            "Extra": st.column_config.NumberColumn(format="%.1f kg"),
            "Price": st.column_config.NumberColumn("Price per kg", format="¥%d"),
            "Estimated cost": st.column_config.NumberColumn(format="¥%d"),
        },
    )
    st.markdown(
        f"**{ui.kg(table.Guaranteed.sum())} guaranteed and {ui.kg(table.Extra.sum())} extra, "
        f"about {ui.yen(table['Estimated cost'].sum())}.** Extra kilograms are filled only if the "
        f"evening count allows, so the final bill can be lower."
    )
    st.page_link(ui.PAGES["evening"], label="Stores close: run the evening count",
                 icon=":material/arrow_forward:")
