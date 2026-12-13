"""ラストック prototype: entry point. Run with: uv run streamlit run app.py"""

import streamlit as st

st.set_page_config(page_title="ラストック", layout="wide")

# Shared demo state (see docs/spec.md section 1)
st.session_state.setdefault("listings", None)
st.session_state.setdefault("reservations", [])
st.session_state.setdefault("allocation", None)

st.sidebar.markdown("## ラストック")
role = st.sidebar.radio("View as", ["Store", "Buyer", "Results"], key="role")

pages = {
    "Store": [
        st.Page("pages/1_board.py", title="Surplus board (14:00)"),
        st.Page("pages/3_evening.py", title="Evening count"),
    ],
    "Buyer": [
        st.Page("pages/0_marketplace_demo.py", title="Marketplace (look test)"),
        st.Page("pages/2_marketplace.py", title="Marketplace"),
    ],
    "Results": [st.Page("pages/4_results.py", title="Net value")],
}

st.navigation(pages[role], position="top").run()
