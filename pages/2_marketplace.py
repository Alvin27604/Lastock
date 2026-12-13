"""Marketplace, buyer view. Placeholder (owner: Ishaan, design: Alvin). Spec 1.2."""

import streamlit as st

from lastock import data

st.title("Marketplace")
st.caption("Placeholder: buyers will reserve guaranteed and extra kg here.")
st.dataframe(data.load_items(), hide_index=True)
