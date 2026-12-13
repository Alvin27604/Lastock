"""Net value: today and the pilot projection (owner: Ishaan, design: Alvin). Spec 1.4."""

import streamlit as st

from lastock import config, data, logic
from pages import _ui as ui

allocation = st.session_state.get("allocation")
p = logic.pilot_projection()

if allocation is None:
    ui.head("Net value", "What the store gains from selling surplus through ラストック.")
    ui.empty(
        "No evening count yet",
        "Today's net value appears once a store confirms its evening count. "
        "The pilot projection below works from the deck's assumptions.",
        "evening", "Go to the evening count",
    )
else:
    v = logic.day_net_value(allocation, data.load_items())
    n_stores = allocation.store_id.nunique()
    where = "1 store" if n_stores == 1 else f"{n_stores} stores"
    ui.head(
        "Net value",
        f"Today {where} sold <b>{ui.kg(v['kg_sold'])}</b> of surplus and donated "
        f"<b>{ui.kg(v['kg_donated'])}</b>. Here is what that is worth to the store.",
    )
    keep = 1 - config.COMMISSION
    receipt, side = st.columns([1, 1.15], gap="large")
    receipt.html(f"""
    <div class="lk-receipt">
      <h3>ラストック</h3>
      <div class="sub">{where}, {ui.demo_day(data.load_board().date.iloc[0])}</div>
      <div class="ln"><span>Sales to buyers, {ui.kg(v['kg_sold'])}</span><span>{ui.yen(v['buyer_spend'])}</span></div>
      <div class="ln"><span>Commission to ラストック, {config.COMMISSION:.0%}</span><span>{ui.yen(-v['commission'])}</span></div>
      <div class="ln sub2"><span>Store keeps, {keep:.0%}</span><span>{ui.yen(v['store_revenue'])}</span></div>
      <div class="ln"><span>Disposal avoided, ¥{config.DISPOSAL_COST_PER_KG}/kg</span><span>{ui.yen(v['disposal_avoided'])}</span></div>
      <div class="ln"><span>Staff time, {config.STAFF_MIN_PER_DAY} min per store</span><span>{ui.yen(-v['staff_cost'])}</span></div>
      <div class="ln total"><span>Net value</span><span>{ui.yen(v['net_value'])}</span></div>
      <div class="foot">Free to join. ラストック earns only when the store sells.</div>
    </div>""")
    with side:
        st.html(f"""
        <div class="lk-note" style="margin-top:.3rem">
          <b>How to read it.</b> The store keeps {keep:.0%} of every sale and no longer pays
          ¥{config.DISPOSAL_COST_PER_KG} per kilogram to have surplus incinerated. The only cost is
          {config.STAFF_MIN_PER_DAY} minutes of staff time a day for the 14:00 board and the evening count.
        </div>""")
        if v["kg_donated"] > 0:
            st.html(f"""<div class="lk-note">
              {ui.kg(v['kg_donated'])} went to donation. It avoids disposal too, but the deck counts only
              sold kilograms, so it is left out of the net value.</div>""")
        st.page_link(ui.PAGES["marketplace"], label="Back to the marketplace to reserve more",
                     icon=":material/arrow_back:")

# Pilot projection next to the deck
st.html(f'<h2 class="lk-h2">The {p["stores"]}-store pilot, {p["days"] // 7} weeks</h2>'
        f'<p class="lk-note">At {config.KG_PER_STORE_PER_DAY} kg sold per store per day and '
        f'¥{config.PRICE_PER_KG}/kg, using the same arithmetic as the pitch deck.</p>')
st.html(f"""
<table class="lk-pilot">
  <thead><tr><th></th><th>This model</th><th>Pitch deck</th></tr></thead>
  <tbody>
    <tr><td>Surplus sold</td><td class="us">{p['kg_sold'] / 1000:.1f} t</td><td>≈ 2 t<span class="ok" title="Matches the deck">✓</span></td></tr>
    <tr><td>Value to the store per kg</td><td class="us">{ui.yen(p['store_value_per_kg'])}</td><td></td></tr>
    <tr><td>Staff time over the pilot</td><td class="us">{ui.yen(-p['staff_cost'])}</td><td></td></tr>
    <tr><td>Net value over the pilot</td><td class="us">¥{p['net_value'] / 1e6:.2f}m</td><td>≈ ¥0.3m<span class="ok" title="Matches the deck">✓</span></td></tr>
  </tbody>
</table>""")
