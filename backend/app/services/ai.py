"""Explain numbers in plain English. Gemini first, Groq second, rule-based fallback.

The system rule below keeps the app on the education side of SEBI rules. Do not weaken it.
"""
from __future__ import annotations

import hashlib
import json

import httpx

from app.config import get_settings
from app.services import cache

SYSTEM_RULE = (
    "You are an investment EDUCATION assistant for Indian retail investors, not a SEBI-registered adviser. "
    "Explain in plain, simple English with short sentences, for a first-time investor. "
    "Never say buy, sell, invest in, accumulate, exit, target price, or promise or guarantee any return. "
    "Only explain what the given numbers mean: returns, risk, worst fall (drawdown), strengths and points to watch. "
    "When talking about the future, only describe ranges seen in past data, never a promise. "
    "End with exactly: 'This is for education only. Please consult a SEBI-registered adviser before investing.' "
    "Maximum 120 words."
)


def _fmt_pct(x):
    return "N/A" if x is None else f"{x * 100:.1f}%"


def rule_based_explanation(facts: dict) -> str:
    """Used when no AI key is set or the AI call fails."""
    lines = []
    is_stock = facts.get("type") == "stock"
    name = facts.get("name") or ("This stock" if is_stock else "This fund")
    r1, r3, r5 = facts.get("cagr_1y"), facts.get("cagr_3y"), facts.get("cagr_5y")
    if r3 is not None:
        lines.append(f"{name} returned about {_fmt_pct(r3)} a year over the last 3 years.")
    elif r1 is not None:
        lines.append(f"{name} returned {_fmt_pct(r1)} over the last year.")
    if r5 is not None:
        lines.append(f"Over 5 years the yearly return was {_fmt_pct(r5)}.")
    n1 = facts.get("nifty_1y")
    if r1 is not None and n1 is not None:
        lines.append(f"For comparison, the Nifty 50 moved {_fmt_pct(n1)} in the last year.")
    vol = facts.get("volatility")
    if vol is not None:
        what = "price" if is_stock else "NAV"
        lines.append(f"Its {what} typically swings about {_fmt_pct(vol)} in a year (volatility).")
    mdd = facts.get("max_drawdown")
    if mdd is not None:
        lines.append(f"The worst fall from a peak was {_fmt_pct(abs(mdd))}, so temporary losses of that size have happened.")
    b = facts.get("beta")
    if b is not None:
        lines.append(f"Beta is {b:.2f}: when the market moves 1%, this has moved about {b:.1f}%.")
    risk = facts.get("risk_level")
    if risk and risk != "Unknown":
        lines.append(f"Overall risk level: {risk}.")
    sharpe = facts.get("sharpe")
    if sharpe is not None:
        quality = "good" if sharpe > 1 else "fair" if sharpe > 0.5 else "weak"
        lines.append(f"The Sharpe ratio is {sharpe:.2f}, meaning return for the risk taken was {quality}.")
    lines.append("This is for education only. Please consult a SEBI-registered adviser before investing.")
    return " ".join(lines)


async def _gemini(prompt: str) -> str | None:
    s = get_settings()
    if not s.gemini_api_key:
        return None
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{s.gemini_model}:generateContent"
    body = {
        "system_instruction": {"parts": [{"text": SYSTEM_RULE}]},
        "contents": [{"parts": [{"text": prompt}]}],
    }
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(url, json=body, headers={"x-goog-api-key": s.gemini_api_key})
        r.raise_for_status()
        data = r.json()
    return data["candidates"][0]["content"]["parts"][0]["text"].strip()


async def _groq(prompt: str) -> str | None:
    s = get_settings()
    if not s.groq_api_key:
        return None
    async with httpx.AsyncClient(timeout=30) as c:
        r = await c.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {s.groq_api_key}"},
            json={
                "model": s.groq_model,
                "messages": [
                    {"role": "system", "content": SYSTEM_RULE},
                    {"role": "user", "content": prompt},
                ],
                "temperature": 0.3,
            },
        )
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()


BANNED = (
    "guaranteed", "guarantee", "must buy", "buy now", "sell now", "strong buy", "target price",
    "you should buy", "you should sell", "good time to buy", "good time to sell", "accumulate",
    "kharido", "kharid lo", "khareed lo", "kharidna chahiye", "becho", "bech do", "bechna chahiye",
    "invest karo", "invest kar do", "pakka return", "100% return",
)


def _safe(text: str) -> bool:
    t = text.lower()
    return not any(b in t for b in BANNED)


async def explain(facts: dict) -> dict:
    key = "ai:" + hashlib.sha1(json.dumps(facts, sort_keys=True, default=str).encode()).hexdigest()
    hit = await cache.get(key)
    if hit:
        return hit
    prompt = "Explain these numbers to a new investor:\n" + json.dumps(facts, ensure_ascii=False, default=str)
    for source, fn in (("gemini", _gemini), ("groq", _groq)):
        try:
            text = await fn(prompt)
        except Exception:
            text = None
        if text and _safe(text):
            result = {"source": source, "text": text}
            await cache.set(key, result, ttl_seconds=24 * 3600)
            return result
    return {"source": "rules", "text": rule_based_explanation(facts)}


NEWS_RULE = (
    "You summarise Indian market news headlines for retail investors, for education only. "
    "Write 3 short bullet points in plain English about what the headlines say. Neutral tone. "
    "Do not give buy/sell views, price targets or predictions. Do not invent facts that are not in the headlines. "
    "Maximum 80 words."
)


async def summarize_headlines(topic: str, titles: list[str]) -> dict:
    if not titles:
        return {"source": "none", "text": ""}
    key = "ainews:" + hashlib.sha1((topic + "|".join(titles)).encode()).hexdigest()
    hit = await cache.get(key)
    if hit:
        return hit
    prompt = f"Headlines about {topic}:\n" + "\n".join(f"- {t}" for t in titles[:12])
    s = get_settings()
    text = None
    if s.gemini_api_key:
        try:
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{s.gemini_model}:generateContent"
            async with httpx.AsyncClient(timeout=30) as c:
                r = await c.post(url, headers={"x-goog-api-key": s.gemini_api_key}, json={
                    "system_instruction": {"parts": [{"text": NEWS_RULE}]},
                    "contents": [{"parts": [{"text": prompt}]}]})
                r.raise_for_status()
                text = r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
        except Exception:
            text = None
    if text and _safe(text):
        result = {"source": "gemini", "text": text}
        await cache.set(key, result, ttl_seconds=6 * 3600)
        return result
    return {"source": "none", "text": ""}
