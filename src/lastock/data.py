"""Load the CSV files in data/. See docs/spec.md section 2 for the columns."""

from pathlib import Path

import pandas as pd

DATA_DIR = Path(__file__).resolve().parents[2] / "data"


def load_items() -> pd.DataFrame:
    return pd.read_csv(DATA_DIR / "items.csv")


def load_stores() -> pd.DataFrame:
    return pd.read_csv(DATA_DIR / "stores.csv")


def load_board() -> pd.DataFrame:
    """Board rows for the demo day, joined with item and store details."""
    board = pd.read_csv(DATA_DIR / "board.csv", keep_default_na=False)
    items = load_items()
    stores = load_stores().rename(columns={"name": "store_name", "name_ja": "store_name_ja"})
    return (
        board.merge(items, on="item_id", how="left")
        .merge(stores[["store_id", "store_name", "store_name_ja"]], on="store_id", how="left")
    )


def load_evening() -> pd.DataFrame:
    return pd.read_csv(DATA_DIR / "evening.csv")
