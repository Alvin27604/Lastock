"""Net value: today and the pilot projection. Placeholder (owner: Ishaan, design: Alvin). Spec 1.4."""

import streamlit as st

from lastock import logic

st.title("Net value")
st.caption("Placeholder: pilot projection from the deck's assumptions.")
p = logic.pilot_projection()
col1, col2, col3 = st.columns(3)
col1.metric("Surplus sold in the pilot", f"{p['kg_sold'] / 1000:.1f} t")
col2.metric("Store value per kg", f"¥{p['store_value_per_kg']:.0f}")
col3.metric("Pilot net value", f"¥{p['net_value'] / 1e6:.2f}m")
