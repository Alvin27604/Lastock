"""Surplus board, store view at 14:00 (owner: Ishaan, design: Alvin). Spec 1.1."""

import pandas as pd
import streamlit as st

from lastock import data
from pages import _ui as ui

board = data.load_board()
stores = data.load_stores()
store_names = dict(zip(stores.store_id, stores.name))

pick_col, _ = st.columns([1, 2])
store_id = pick_col.selectbox(
    "Store", list(store_names), format_func=store_names.get,
    index=list(store_names).index(st.session_state.get("store_id", "S1")),
)
st.session_state["store_id"] = store_id

rows = board[board.store_id == store_id].sort_values("expected_surplus_kg", ascending=False)
first = rows.iloc[0]
weather = f"Rain this afternoon, {first.temp_c}°C" if first.rain else f"Dry this afternoon, {first.temp_c}°C"

ui.head(
    f"Surplus board, {store_names[store_id]}",
    f"{ui.demo_day(first.date)} at 14:00. {weather}. "
    f"Expected surplus at closing is <b>{ui.kg(rows.expected_surplus_kg.sum())}</b>, "
    f"and you can promise buyers <b>{ui.kg(rows.guaranteed_kg.sum())}</b>.",
)

# Item rows: one bar per item, on hand with expected surplus and guarantee at its end
scale = rows.on_hand_kg.max()
html_rows = [
    '<div class="lk-legend">'
    '<span><i style="background:#E2DDCF"></i>Sells before closing</span>'
    '<span><i style="background:#BDB396"></i>Expected surplus</span>'
    f'<span><i style="background:{ui.FOREST}"></i>Guaranteed to buyers</span></div>',
    '<div class="lk-rows"><div class="lk-row head"><span>Item</span><span></span>'
    "<span>On hand</span><span>Expected surplus</span><span>Guaranteed</span></div>",
]
for r in rows.itertuples():
    on = r.on_hand_kg / scale * 100
    exp = r.expected_surplus_kg / scale * 100
    gua = r.guaranteed_kg / scale * 100
    reason = r.reason_ai or r.reason
    html_rows.append(f"""
    <div class="lk-row">
      <div class="lk-item"><span class="e">{ui.icon(r.name)}</span>
        <div><b>{ui.esc(r.name)}</b><small>{ui.esc(r.category.capitalize())}</small></div></div>
      <div class="bar"><div class="lk-track" role="img"
        aria-label="{r.on_hand_kg} kg on hand, {r.expected_surplus_kg} kg expected surplus, {r.guaranteed_kg} kg guaranteed">
        <span class="onhand" style="width:{on:.1f}%"></span>
        <span class="exp" style="left:{on - exp:.1f}%;width:{exp:.1f}%"></span>
        <span class="gua" style="left:{on - gua:.1f}%;width:{gua:.1f}%"></span>
      </div></div>
      <span class="n">{r.on_hand_kg:.1f}</span>
      <span class="n">{r.expected_surplus_kg:.1f}</span>
      <span class="n g">{r.guaranteed_kg:.1f}</span>
      <p class="why">{ui.esc(reason)}</p>
    </div>""")
html_rows.append("</div>")
st.html("".join(html_rows))

# Publish
listings = st.session_state.get("listings")
published = listings is not None and store_id in set(listings.store_id)


def publish(store_ids: list[str]) -> None:
    current = st.session_state.get("listings")
    new = board[board.store_id.isin(store_ids)]
    if current is not None:
        new = new[~new.store_id.isin(current.store_id)]
        new = pd.concat([current, new], ignore_index=True)
    st.session_state["listings"] = new.reset_index(drop=True)


st.write("")
if published:
    n_live = listings.store_id.nunique()
    st.success(
        f"Published. Buyers can reserve these {len(rows)} items until closing. "
        f"{n_live} of {len(store_names)} stores are live on the marketplace.",
        icon=":material/check_circle:",
    )
    with st.container(horizontal=True):
        st.page_link(ui.PAGES["marketplace"], label="Open the marketplace as a buyer",
                     icon=":material/arrow_forward:")
        if n_live < len(store_names):
            st.button("Publish the other stores too", type="tertiary",
                      on_click=publish, args=(list(store_names),),
                      help="Demo shortcut: puts every store's board on the marketplace.")
else:
    with st.container(horizontal=True, vertical_alignment="center"):
        st.button(f"Publish {len(rows)} items to the marketplace", type="primary",
                  on_click=publish, args=([store_id],))
        st.button("Publish all stores", type="tertiary",
                  on_click=publish, args=(list(store_names),),
                  help="Demo shortcut: puts every store's board on the marketplace.")
    st.caption("Buyers see the guaranteed and expected kilograms. Pickup is " + ui.PICKUP + ".")
