"""Evening count and allocation, store view. Placeholder (owner: Ishaan, design: Alvin). Spec 1.3."""

import streamlit as st

from lastock import data

st.title("Evening count")
st.caption("Placeholder: the store confirms the count, then surplus is allocated.")
st.dataframe(data.load_evening(), hide_index=True)
