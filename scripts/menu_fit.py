"""Precompute menu fits with ai& for the demo buyers in data/buyers.json.

  uv run python scripts/menu_fit.py --test    one small test call
  uv run python scripts/menu_fit.py           all buyers -> data/menu_fit.json
"""

import json
import sys

from lastock import ai_client, menu_fit

if "--test" in sys.argv:
    print(ai_client.ask("Reply with exactly: ai& works"))
    sys.exit()

results = menu_fit.load_precomputed()
for b in menu_fit.load_buyers():
    print(f"Analysing {b['buyer']} ...", flush=True)
    try:
        results[b["buyer"]] = menu_fit.analyse(b["buyer"], b["buyer_type"], b["cuisine"], b["menu"])
        fits = results[b["buyer"]]["fits"]
        print(f"  {len(fits)} items: " + ", ".join(f"{f['item_id']} {f['fit']}" for f in fits))
    except Exception as e:  # keep earlier results for this buyer if the call fails
        print(f"  failed: {e}")

menu_fit.FIT_FILE.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Saved {menu_fit.FIT_FILE}")
