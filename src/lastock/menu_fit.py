"""Menu fit: ai& reads a buyer's menu and says where each surplus item fits.

analyse() calls ai& once per buyer (all items in one prompt) and returns one
entry per item. Precomputed results live in data/menu_fit.json (written by
scripts/menu_fit.py); load_precomputed() reads them for the API.
"""

import json
from datetime import datetime, timezone
from pathlib import Path

from lastock import ai_client, data

FIT_FILE = Path(__file__).resolve().parents[2] / "data" / "menu_fit.json"
BUYERS_FILE = Path(__file__).resolve().parents[2] / "data" / "buyers.json"
FIT_LEVELS = ("high", "medium", "low")

SYSTEM = (
    "You help Japanese supermarkets sell fresh surplus food to restaurants and food processors. "
    "You answer only with JSON, no other text."
)

PROMPT = """A {buyer_type} called "{buyer}" ({cuisine}) has this menu or product list:
{menu}

These fresh surplus items are available for pickup tomorrow morning:
{items}

For EVERY item, say how well it fits this buyer's menu.
Return a JSON array with one object per item, in this exact shape:
[{{"item_id": "I01", "fit": "high", "dishes": ["dish from the menu"], "note": "one short sentence in English", "note_ja": "同じ内容の短い日本語の一文"}}]

Rules:
- "fit" is "high" (goes straight into a menu dish), "medium" (usable for a side, staff meal or with small changes) or "low" (no natural use).
- "dishes" lists at most 3 dishes or products copied from the menu above; empty if fit is "low".
- "note" is under 15 words, plain and practical, addressed to the buyer.
- "note_ja" is the same note in natural Japanese.
"""


def load_buyers() -> list[dict]:
    return json.loads(BUYERS_FILE.read_text(encoding="utf-8"))


def _items_text() -> str:
    items = data.load_items()
    return "\n".join(f"- {r.item_id}: {r.name} ({r.category})" for r in items.itertuples())


def clean(raw, item_ids: list[str]) -> list[dict]:
    """Validate ai& output: keep known items, fix fit levels, cap dish lists."""
    if isinstance(raw, dict):
        raw = raw.get("items") or raw.get("fits") or next(iter(raw.values()), [])
    by_id = {}
    for entry in raw if isinstance(raw, list) else []:
        if not isinstance(entry, dict) or entry.get("item_id") not in item_ids:
            continue
        fit = str(entry.get("fit", "low")).lower()
        fit = fit if fit in FIT_LEVELS else "low"
        dishes = [str(d) for d in entry.get("dishes") or []][:3]
        by_id[entry["item_id"]] = {
            "item_id": entry["item_id"],
            "fit": fit,
            "dishes": dishes if fit != "low" else [],
            "note": str(entry.get("note", "")).strip(),
            "note_ja": str(entry.get("note_ja", "")).strip(),
        }
    return [by_id[i] for i in item_ids if i in by_id]


def analyse(buyer: str, buyer_type: str, cuisine: str, menu: list[str]) -> dict:
    """Call ai& once and return {"buyer", "generated_at", "model", "fits": [...]}."""
    prompt = PROMPT.format(
        buyer=buyer, buyer_type=buyer_type, cuisine=cuisine or buyer_type,
        menu="\n".join(f"- {m}" for m in menu), items=_items_text(),
    )
    raw = ai_client.ask_json(prompt, system=SYSTEM)
    fits = clean(raw, list(data.load_items().item_id))
    if not fits:
        raise ValueError("ai& returned no usable menu fits")
    return {
        "buyer": buyer,
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "model": ai_client.MODEL,
        "fits": fits,
    }


def load_precomputed() -> dict:
    """{buyer name: result} from data/menu_fit.json, or {} if not generated yet."""
    if not FIT_FILE.exists():
        return {}
    return json.loads(FIT_FILE.read_text(encoding="utf-8"))
