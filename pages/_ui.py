"""Shared look for every page: styles, the day rail and small HTML helpers.

Design: Alvin. Not a page itself; app.py and the pages import it.
No business logic here: prices and allocation come from lastock.logic.
"""

import html
from datetime import date

import streamlit as st

# Palette (pitch deck colours plus two working tones)
FOREST = "#13302A"   # text, guaranteed kg
RED = "#C2412D"      # prices, primary action
PAPER = "#F7F5EE"    # page
SAND = "#EAE6DA"     # panels, extra kg
MUSTARD = "#E3B23C"  # stickers, donation
INK = "#4A5A55"      # secondary text

ICONS = {
    "Lettuce": "🥬", "Tomatoes": "🍅", "Spinach": "🌿", "Bananas": "🍌",
    "Bread loaf": "🍞", "Croissants": "🥐", "Chicken thigh": "🍗",
    "Pork mince": "🥩", "Salmon fillet": "🐟", "Mackerel": "🐟",
}

# Sample buyers for the demo (name -> buyer type used by lastock.logic)
BUYERS = {
    "Trattoria Kita": "restaurant",
    "Kitchen Hoshi": "restaurant",
    "Osaka Pickles Co.": "processor",
    "Naniwa Soup Works": "processor",
}

PICKUP = "tomorrow 08:00 to 10:00"
FILL_TARGET = 0.80  # pilot KPI: at least 80% of reserved kg filled (spec 4.2)

PAGES = {
    "board": "pages/1_board.py",
    "marketplace": "pages/2_marketplace.py",
    "evening": "pages/3_evening.py",
    "results": "pages/4_results.py",
}


def esc(value) -> str:
    return html.escape(str(value))


def kg(value: float) -> str:
    return f"{value:,.1f} kg"


def yen(value: float) -> str:
    sign = "−" if value < 0 else ""
    return f"{sign}¥{abs(value):,.0f}"


def icon(name: str) -> str:
    return ICONS.get(name, "🛒")


def demo_day(iso: str) -> str:
    d = date.fromisoformat(iso)
    return f"{d:%A} {d.day} {d:%B}"


def reset_demo() -> None:
    st.session_state["listings"] = None
    st.session_state["reservations"] = []
    st.session_state["allocation"] = None


# ---------------------------------------------------------------- styles

CSS = f"""
<style>
:root {{
  --forest: {FOREST}; --red: {RED}; --paper: {PAPER}; --sand: {SAND};
  --mustard: {MUSTARD}; --ink: {INK}; --rule: #D9D3C3;
  --display: 'Zen Kaku Gothic New', sans-serif;
}}
header[data-testid="stHeader"] {{ display: none; }}
[data-testid="stMainBlockContainer"] {{ padding-top: 1.25rem; padding-bottom: 4rem; max-width: 1320px; }}
.lk-num {{ font-variant-numeric: tabular-nums; }}

/* Day rail */
.st-key-rail {{
  flex-wrap: nowrap !important; overflow-x: auto; align-items: flex-end;
  border-bottom: 1px solid var(--rule); padding-bottom: .6rem; margin-bottom: 1.4rem; gap: 0 !important;
}}
.st-key-rail > div {{ flex: 0 0 auto; }}
.st-key-rail [class*="st-key-step_"] {{ min-width: 150px; gap: 0 !important; }}
.lk-mark {{ font-family: var(--display); font-weight: 900; font-size: 1.55rem; letter-spacing: .02em;
  color: var(--forest); padding: 0 2.2rem .35rem 0; white-space: nowrap; line-height: 1; }}
.lk-step {{ position: relative; padding-right: 1rem; }}
.lk-step .t {{ display: block; font-size: .78rem; color: var(--ink); margin-bottom: .3rem; white-space: nowrap; }}
.lk-step .line {{ position: relative; height: 12px; margin-bottom: .15rem; }}
.lk-step .line::before {{ content: ""; position: absolute; left: 6px; right: 0; top: 5px; height: 2px; background: var(--rule); }}
.lk-step.done .line::before {{ background: var(--forest); }}
.lk-step .dot {{ position: absolute; left: 0; top: 0; width: 12px; height: 12px; border-radius: 50%;
  background: var(--paper); border: 2px solid var(--rule); box-sizing: border-box; }}
.lk-step.done .dot {{ background: var(--forest); border-color: var(--forest); }}
.lk-step.here .dot {{ background: var(--red); border-color: var(--red); box-shadow: 0 0 0 4px rgba(194,65,45,.18); }}
.lk-step .role {{ display: block; font-size: .75rem; color: var(--ink); }}
.st-key-rail [data-testid="stPageLink"] a {{ padding: .1rem 0; background: none !important; }}
.st-key-rail [data-testid="stPageLink"] a p {{ font-weight: 700; font-size: .98rem; color: var(--forest); }}
.st-key-rail [class*="st-key-step_"]:not(.st-key-step_here) [data-testid="stPageLink"] a p {{ font-weight: 400; }}
.st-key-rail [data-testid="stPageLink"] a:hover p {{ color: var(--red); }}
.st-key-rail .stButton {{ margin-left: 1rem; }}
.st-key-rail .stButton button {{ white-space: nowrap; }}
@media (max-width: 640px) {{
  .st-key-rail {{ display: grid !important; grid-template-columns: repeat(4, minmax(0, 1fr));
    overflow-x: visible; row-gap: .5rem !important; align-items: start !important; }}
  .st-key-rail > * {{ width: auto !important; min-width: 0 !important; }}
  .st-key-rail > div:first-child, .st-key-rail > div:last-child {{ grid-column: 1 / -1; }}
  .st-key-rail [class*="st-key-step_"] {{ min-width: 0; width: 100% !important; }}
  .lk-step {{ padding-right: .4rem; }}
  .lk-step .role {{ display: none; }}
  .st-key-rail [data-testid="stPageLink"] a p {{ font-size: .74rem; white-space: normal; line-height: 1.2;
    overflow-wrap: normal; word-break: keep-all; }}
  .st-key-rail .stButton {{ margin-left: 0; }}
  .st-key-rail > div:last-child .stButton button {{ padding-left: 0; }}
  .lk-step .t {{ font-size: .68rem; }}
  .st-key-rail > div:last-child {{ justify-self: start; }}
  .lk-row.head {{ font-size: .68rem; }}
}}

/* Page head */
.lk-head h1 {{ font-family: var(--display); font-weight: 900; font-size: 2.3rem; line-height: 1.15;
  color: var(--forest); margin: 0 0 .35rem 0; padding: 0; letter-spacing: .01em; }}
.lk-head p {{ color: var(--ink); font-size: 1.02rem; margin: 0; max-width: 68ch; line-height: 1.6; }}
.lk-head p b {{ color: var(--forest); }}
.lk-empty {{ border: 1.5px dashed var(--rule); border-radius: 10px; padding: 2rem 2rem 1.6rem; max-width: 60ch; }}
.lk-empty h3 {{ font-family: var(--display); font-weight: 700; margin: 0 0 .4rem 0; padding: 0; font-size: 1.25rem; color: var(--forest); }}
.lk-empty p {{ color: var(--ink); margin: 0; }}

/* Surplus board rows */
.lk-legend {{ display: flex; flex-wrap: wrap; gap: 1.2rem; font-size: .82rem; color: var(--ink); margin: .2rem 0 .2rem; }}
.lk-legend i {{ display: inline-block; width: 14px; height: 10px; border-radius: 2px; margin-right: .4rem; vertical-align: -1px; }}
.lk-rows {{ border-top: 1px solid var(--rule); }}
.lk-row {{ display: grid; grid-template-columns: minmax(150px, 210px) 1fr repeat(3, 92px); column-gap: 1.2rem;
  align-items: center; padding: .85rem 0 .8rem; border-bottom: 1px solid var(--rule); }}
.lk-row.head {{ padding: .5rem 0; font-size: .78rem; color: var(--ink); }}
.lk-row.head span:nth-child(n+3) {{ text-align: right; }}
.lk-item {{ display: flex; align-items: center; gap: .7rem; }}
.lk-item .e {{ font-size: 1.6rem; width: 2.4rem; height: 2.4rem; display: grid; place-items: center;
  background: var(--sand); border-radius: 8px; }}
.lk-item b {{ display: block; font-size: 1rem; }}
.lk-item small {{ color: var(--ink); font-size: .8rem; }}
.lk-track {{ height: 14px; background: transparent; border-radius: 3px; position: relative; }}
.lk-track .onhand {{ position: absolute; left: 0; top: 0; bottom: 0; background: #E2DDCF; border-radius: 3px; }}
.lk-track .exp {{ position: absolute; top: 0; bottom: 0; background: #BDB396; border-radius: 0 3px 3px 0; }}
.lk-track .gua {{ position: absolute; top: 0; bottom: 0; background: var(--forest); border-radius: 0 3px 3px 0; }}
.lk-row .n {{ text-align: right; font-size: 1.05rem; font-variant-numeric: tabular-nums; }}
.lk-row .n.g {{ font-weight: 700; }}
.lk-row .why {{ grid-column: 2 / -1; font-size: .84rem; color: var(--ink); margin: .45rem 0 0; }}
@media (max-width: 760px) {{
  .lk-row {{ grid-template-columns: 1fr repeat(3, 64px); column-gap: .6rem; }}
  .lk-row .bar {{ grid-column: 1 / -1; grid-row: 2; margin-top: .6rem; }}
  .lk-row .why {{ grid-column: 1 / -1; }}
  .lk-row.head span:nth-child(2) {{ display: none; }}
}}

/* Marketplace cards */
[class*="st-key-card_"] {{ background: #FFFDF8; }}
.lk-card .pic {{ position: relative; height: 104px; background: var(--sand); border-radius: 8px;
  display: grid; place-items: center; font-size: 3rem; margin-bottom: .8rem; }}
.lk-sticker {{ position: absolute; top: -10px; right: -8px; width: 68px; height: 68px; border-radius: 50%;
  background: var(--mustard); color: var(--red); display: flex; flex-direction: column; align-items: center;
  justify-content: center; transform: rotate(-9deg); border: 3px solid #FFFDF8;
  box-shadow: 0 1px 0 rgba(19,48,42,.25); line-height: 1; }}
.lk-sticker b {{ font-family: var(--display); font-weight: 900; font-size: 1.2rem; letter-spacing: .02em; }}
.lk-sticker span {{ font-size: .58rem; font-weight: 700; margin-top: 3px; color: var(--forest); }}
.lk-sticker.proc {{ background: var(--forest); color: var(--paper); }}
.lk-sticker.proc span {{ color: var(--mustard); }}
.lk-card h4 {{ font-family: var(--display); font-weight: 700; font-size: 1.15rem; margin: 0; padding: 0; color: var(--forest); }}
.lk-card .store {{ font-size: .84rem; color: var(--ink); margin: .1rem 0 .55rem; }}
.lk-card .price {{ font-size: 1.6rem; font-weight: 700; color: var(--red); line-height: 1.1; font-variant-numeric: tabular-nums; }}
.lk-card .price small {{ font-size: .85rem; font-weight: 400; color: var(--ink); }}
.lk-card .list {{ font-size: .8rem; color: var(--ink); }}
.lk-card .list s {{ text-decoration-thickness: 1px; }}
.lk-card .kg {{ display: flex; gap: .45rem; flex-wrap: wrap; margin: .7rem 0 .55rem; font-size: .8rem; }}
.lk-card .kg span {{ border-radius: 4px; padding: .2rem .5rem; background: var(--sand); }}
.lk-card .kg span.g {{ background: var(--forest); color: var(--paper); }}
.lk-card .kg span.g.out {{ background: transparent; color: var(--ink); border: 1px dashed #B8B09A; }}
.lk-card .why {{ font-size: .8rem; color: var(--ink); line-height: 1.5; min-height: 3.6em; margin: 0; }}

/* Evening count allocation bars */
.lk-alloc {{ display: grid; grid-template-columns: minmax(130px, 190px) 1fr 70px; column-gap: 1rem; row-gap: .55rem; align-items: center; }}
.lk-alloc .name {{ font-size: .95rem; }}
.lk-alloc .name small {{ display: block; font-size: .75rem; color: var(--red); }}
.lk-alloc .stack {{ display: flex; height: 18px; border-radius: 3px; overflow: hidden; background: transparent; }}
.lk-alloc .stack i {{ display: block; height: 100%; }}
.lk-alloc .tot {{ text-align: right; font-variant-numeric: tabular-nums; }}
.seg-g {{ background: var(--forest); }}
.seg-e {{ background: #BDB396; }}
.seg-d {{ background: var(--mustard); }}
.lk-flag {{ border-left: 3px solid var(--red); background: #FBEDE9; padding: .6rem .9rem; border-radius: 4px;
  font-size: .9rem; margin: .4rem 0 .8rem; }}
.lk-kpi {{ display: flex; flex-wrap: wrap; gap: 2.4rem; margin: .2rem 0 1rem; }}
.lk-kpi div b {{ display: block; font-size: 1.7rem; font-variant-numeric: tabular-nums; }}
.lk-kpi div span {{ font-size: .82rem; color: var(--ink); }}
.lk-kpi .ok b {{ color: var(--forest); }}
.lk-kpi .miss b {{ color: var(--red); }}

/* Results receipt */
.lk-receipt {{ background: #FFFDF8; border: 1px solid var(--rule); border-radius: 4px; padding: 1.4rem 1.6rem 1.2rem;
  max-width: 460px; font-variant-numeric: tabular-nums;
  -webkit-mask: radial-gradient(circle 6px at 50% 100%, transparent 98%, #000) 0 0 / 16px 100% repeat-x; }}
.lk-receipt h3 {{ font-family: var(--display); font-weight: 700; font-size: 1.05rem; text-align: center; margin: 0 0 .2rem; padding: 0; }}
.lk-receipt .sub {{ text-align: center; font-size: .78rem; color: var(--ink); margin-bottom: 1rem; }}
.lk-receipt .ln {{ display: flex; justify-content: space-between; gap: 1rem; padding: .28rem 0; font-size: .95rem; }}
.lk-receipt .ln span:first-child {{ color: var(--ink); }}
.lk-receipt .ln span:last-child {{ white-space: nowrap; }}
.lk-receipt .ln.sub2 {{ border-top: 1px dashed #B8B09A; margin-top: .3rem; padding-top: .5rem; }}
.lk-receipt .ln.total {{ border-top: 2px solid var(--forest); margin-top: .5rem; padding-top: .6rem; font-weight: 700; font-size: 1.25rem; }}
.lk-receipt .ln.total span:first-child {{ color: var(--forest); }}
.lk-receipt .foot {{ font-size: .76rem; color: var(--ink); margin-top: .9rem; text-align: center; padding-bottom: .5rem; }}
.lk-pilot {{ width: 100%; max-width: 640px; border-collapse: collapse; font-variant-numeric: tabular-nums; }}
.lk-pilot th {{ text-align: right; font-weight: 400; font-size: .8rem; color: var(--ink); padding: .4rem 0; border-bottom: 1px solid var(--rule); }}
.lk-pilot th:first-child, .lk-pilot td:first-child {{ text-align: left; padding-left: 0; }}
.lk-pilot th + th, .lk-pilot td + td {{ padding-left: 1.6rem; white-space: nowrap; }}
.lk-pilot td {{ text-align: right; padding: .6rem 0; border-bottom: 1px solid var(--rule); font-size: 1rem; }}
.lk-pilot td.us {{ font-weight: 700; font-size: 1.15rem; }}
.lk-pilot td .ok {{ color: var(--forest); font-size: .85rem; margin-left: .3rem; }}
.lk-h2 {{ font-family: var(--display); font-weight: 700; font-size: 1.35rem; margin: 2rem 0 .3rem; padding: 0; color: var(--forest); }}
.lk-note {{ font-size: .85rem; color: var(--ink); max-width: 68ch; margin: 0 0 .8rem; }}

@media (prefers-reduced-motion: reduce) {{ * {{ transition: none !important; animation: none !important; }} }}
</style>
"""


def style() -> None:
    st.html(CSS)


# ---------------------------------------------------------------- day rail

def rail(current_url: str) -> None:
    """The demo day as a timeline. Each step is a page; done steps are filled."""
    s = st.session_state
    steps = [
        ("board", "14:00", "Surplus board", "Store", s.get("listings") is not None),
        ("marketplace", "From 14:00", "Marketplace", "Buyer", bool(s.get("reservations"))),
        ("evening", "Closing", "Evening count", "Store", s.get("allocation") is not None),
        ("results", f"Pickup {PICKUP.split()[1]}", "Net value", "Results", False),
    ]
    with st.container(key="rail", horizontal=True, vertical_alignment="bottom"):
        st.html('<div class="lk-mark">ラストック</div>', width="content")
        for url, when, title, role, done in steps:
            here = url == current_url
            cls = "here" if here else ("done" if done else "")
            key = "step_here" if here else f"step_{url}"
            with st.container(key=key, gap=None, width="content"):
                st.html(
                    f'<div class="lk-step {cls}"><span class="t">{when}</span>'
                    f'<div class="line"><span class="dot"></span></div></div>'
                )
                st.page_link(PAGES[url], label=title)
                st.html(f'<div class="lk-step"><span class="role">{role}</span></div>')
        st.button("Reset demo", on_click=reset_demo, type="tertiary", icon=":material/restart_alt:",
                  help="Clear published listings, reservations and the evening count.")


def head(title: str, lede: str) -> None:
    st.html(f'<div class="lk-head"><h1>{esc(title)}</h1><p>{lede}</p></div>')


def empty(title: str, body: str, page: str, label: str) -> None:
    st.html(f'<div class="lk-empty"><h3>{esc(title)}</h3><p>{body}</p></div>')
    st.page_link(PAGES[page], label=label, icon=":material/arrow_forward:")
