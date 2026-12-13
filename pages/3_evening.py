"""Evening count and allocation, store view (owner: Ishaan, design: Alvin). Spec 1.3."""

import pandas as pd
import streamlit as st

from lastock import data, logic
from pages import _ui as ui

RES_COLS = ["order", "buyer", "buyer_type", "store_id", "item_id", "guaranteed_kg", "extra_kg"]

items = data.load_items()
stores = data.load_stores()
evening = data.load_evening()
store_names = dict(zip(stores.store_id, stores.name))
reservations = pd.DataFrame(st.session_state["reservations"], columns=RES_COLS)

# Default to a store that has reservations, so the demo lands on something to allocate
reserved_stores = list(dict.fromkeys(reservations.store_id))
default = st.session_state.get("store_id", "S1")
if reserved_stores and default not in reserved_stores:
    default = reserved_stores[0]

pick_col, _ = st.columns([1, 2])
store_id = pick_col.selectbox(
    "Store", list(store_names), index=list(store_names).index(default),
    format_func=lambda s: f"{store_names[s]}{'  (has reservations)' if s in reserved_stores else ''}",
)
st.session_state["store_id"] = store_id

res = reservations[reservations.store_id == store_id]
counted = evening[evening.store_id == store_id].merge(items[["item_id", "name"]], on="item_id")
sums = res.groupby("item_id")[["guaranteed_kg", "extra_kg"]].sum()
counted["reserved_g"] = counted.item_id.map(sums.guaranteed_kg).fillna(0.0)
counted["reserved_e"] = counted.item_id.map(sums.extra_kg).fillna(0.0)

ui.head(
    f"Evening count, {store_names[store_id]}",
    f"Weigh what is left at closing. Guaranteed reservations are filled first, then extras in "
    f"reservation order. Anything left goes to donation. Buyers collect {ui.PICKUP}.",
)
if res.empty:
    st.info(
        "Nobody has reserved from this store yet, so everything counted tonight goes to donation.",
        icon=":material/info:",
    )

edited = st.data_editor(
    counted[["name", "reserved_g", "reserved_e", "actual_surplus_kg"]],
    key=f"count_{store_id}", hide_index=True, width="stretch",
    disabled=["name", "reserved_g", "reserved_e"],
    column_config={
        "name": st.column_config.TextColumn("Item"),
        "reserved_g": st.column_config.NumberColumn("Guaranteed reserved", format="%.1f kg"),
        "reserved_e": st.column_config.NumberColumn("Extra reserved", format="%.1f kg"),
        "actual_surplus_kg": st.column_config.NumberColumn(
            "Counted tonight", format="%.1f kg", min_value=0.0, step=0.1, required=True,
            help="Prefilled from the scale. Edit any number before you confirm."),
    },
)

short = edited[edited.actual_surplus_kg < edited.reserved_g]
if not short.empty:
    lines = ", ".join(f"{r.name} ({r.actual_surplus_kg:.1f} of {r.reserved_g:.1f} kg)" for r in short.itertuples())
    st.html(f'<div class="lk-flag"><b>Below the guarantee:</b> {ui.esc(lines)}. '
            f"These buyers get less than promised, which counts against the pilot fill rate.</div>")


def confirm() -> None:
    actual = counted[["store_id", "item_id"]].assign(actual_surplus_kg=edited.actual_surplus_kg.values)
    result = logic.allocate(res, actual)
    previous = st.session_state.get("allocation")
    if previous is not None:
        result = pd.concat([previous[previous.store_id != store_id], result], ignore_index=True)
    st.session_state["allocation"] = result


st.button("Confirm count", type="primary", on_click=confirm)

allocation = st.session_state.get("allocation")
if allocation is None or store_id not in set(allocation.store_id):
    st.stop()

# Result for this store
alloc = allocation[allocation.store_id == store_id].merge(items[["item_id", "name"]], on="item_id")
sold = alloc[alloc.kind != "donation"]
reserved_total = res.guaranteed_kg.sum() + res.extra_kg.sum()
fill = sold.kg.sum() / reserved_total if reserved_total else None

st.html('<h2 class="lk-h2">Who collects what tomorrow</h2>')
kpi = [
    f'<div><b>{ui.kg(sold.kg.sum())}</b><span>to buyers</span></div>',
    f'<div><b>{ui.kg(alloc.loc[alloc.kind == "donation", "kg"].sum())}</b><span>to donation</span></div>',
]
if fill is not None:
    cls = "ok" if fill >= ui.FILL_TARGET else "miss"
    kpi.append(f'<div class="{cls}"><b>{fill:.0%}</b><span>of reserved kg filled, target {ui.FILL_TARGET:.0%}</span></div>')
st.html(f'<div class="lk-kpi">{"".join(kpi)}</div>')

by_item = alloc.pivot_table(index="name", columns="kind", values="kg", aggfunc="sum", fill_value=0.0)
for k in ["guaranteed", "extra", "donation"]:
    if k not in by_item:
        by_item[k] = 0.0
by_item["total"] = by_item[["guaranteed", "extra", "donation"]].sum(axis=1)
by_item = by_item.sort_values("total", ascending=False)
scale = by_item.total.max() or 1
short_names = set(short.name)
bars = [
    '<div class="lk-legend" style="margin-bottom:.8rem">'
    f'<span><i class="seg-g"></i>Guaranteed</span><span><i class="seg-e"></i>Extra</span>'
    f'<span><i class="seg-d"></i>Donation</span></div><div class="lk-alloc">'
]
for name, r in by_item.iterrows():
    flag = "<small>below the guarantee</small>" if name in short_names else ""
    segs = "".join(
        f'<i class="seg-{k[0]}" style="width:{r[k] / scale * 100:.1f}%" title="{k}: {r[k]:.1f} kg"></i>'
        for k in ["guaranteed", "extra", "donation"] if r[k] > 0
    )
    bars.append(f'<div class="name">{ui.icon(name)} {ui.esc(name)}{flag}</div>'
                f'<div class="stack">{segs}</div><div class="tot">{r.total:.1f} kg</div>')
bars.append("</div>")
st.html("".join(bars))

if not sold.empty:
    pickup = (sold.groupby(["buyer", "name", "kind"], as_index=False).kg.sum()
              .rename(columns={"buyer": "Buyer", "name": "Item", "kind": "Filled as", "kg": "Kilograms"}))
    pickup["Filled as"] = pickup["Filled as"].str.capitalize()
    st.dataframe(pickup, hide_index=True,
                 column_config={"Kilograms": st.column_config.NumberColumn(format="%.1f kg")})

st.page_link(ui.PAGES["results"], label="See what the store gained today", icon=":material/arrow_forward:")
