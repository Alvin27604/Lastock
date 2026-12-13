"""Small client for ai& (OpenAI-compatible). Used by offline scripts and the
optional live menu analysis; the rest of the demo never calls it.

Needs AIAND_API_KEY in .env at the repo root (copy .env.example).
Errors from ai&: 402 means the credit balance is empty, 429 means rate limit.
"""

import json
import os
import re
from pathlib import Path

from dotenv import load_dotenv
from openai import OpenAI

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

BASE_URL = "https://api.aiand.com/v1"
MODEL = "zai-org/glm-5.3-flash"

_client: OpenAI | None = None


def client() -> OpenAI:
    global _client
    if _client is None:
        key = os.getenv("AIAND_API_KEY")
        if not key:
            raise RuntimeError("AIAND_API_KEY is missing. Copy .env.example to .env and paste your key.")
        _client = OpenAI(api_key=key, base_url=BASE_URL, timeout=60)
    return _client


def ask(prompt: str, system: str | None = None, model: str = MODEL, temperature: float = 0.3) -> str:
    """Send one prompt and return the reply text."""
    messages = [{"role": "system", "content": system}] if system else []
    messages.append({"role": "user", "content": prompt})
    reply = client().chat.completions.create(model=model, messages=messages, temperature=temperature)
    return reply.choices[0].message.content or ""


def _parse_json(text: str):
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()
    fenced = re.search(r"```(?:json)?\s*(.*?)```", text, flags=re.S)
    if fenced:
        text = fenced.group(1)
    start = min([i for i in (text.find("{"), text.find("[")) if i >= 0], default=0)
    return json.loads(text[start:])


def ask_json(prompt: str, system: str | None = None, model: str = MODEL, retries: int = 1):
    """Like ask, but parses the reply as JSON. Retries once on a parse error."""
    last_error = None
    for _ in range(retries + 1):
        text = ask(prompt, system=system, model=model, temperature=0.2)
        try:
            return _parse_json(text)
        except (json.JSONDecodeError, ValueError) as e:
            last_error = e
    raise ValueError(f"ai& reply was not valid JSON: {last_error}")
