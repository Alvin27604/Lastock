"""Surplus board, store view at 14:00. Placeholder (owner: Ishaan, design: Alvin). Spec 1.1."""

import streamlit as st

from lastock import data

st.title("Surplus board (14:00)")
st.caption("Placeholder: shows the sample data the real screen will use.")
st.dataframe(data.load_board(), hide_index=True)
