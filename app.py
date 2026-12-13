"""ラストック prototype: entry point. Run with: uv run streamlit run app.py"""

import streamlit as st

from pages import _ui as ui

st.set_page_config(page_title="ラストック", page_icon="🥬", layout="wide")

# Shared demo state (see docs/spec.md section 1)
st.session_state.setdefault("listings", None)
st.session_state.setdefault("reservations", [])
st.session_state.setdefault("allocation", None)

# The day rail at the top stands in for logging in: each step names its role
# (Store, Buyer, Results), and a step's page is that role's view.
pages = [
    st.Page(ui.PAGES["board"], title="Surplus board", url_path="board", default=True),
    st.Page(ui.PAGES["marketplace"], title="Marketplace", url_path="marketplace"),
    st.Page(ui.PAGES["evening"], title="Evening count", url_path="evening"),
    st.Page(ui.PAGES["results"], title="Net value", url_path="results"),
]
page = st.navigation(pages, position="hidden")

ui.style()
ui.rail(page.url_path or "board")
page.run()
