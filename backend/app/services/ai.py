"""Explain numbers in simple Hinglish. Gemini first, Groq second, rule-based fallback.

The system rule below keeps the app on the education side of SEBI rules. Do not weaken it.
"""
from __future__ import annotations

import hashlib
import json

import httpx

from app.config import get_settings
from app.services import cache

SYSTEM_RULE = (
    "Tum ek Indian investment EDUCATION assistant ho, SEBI registered adviser nahi. "
    "Simple Hinglish (Roman script) mein, chhote sentences mein samjhao. "
    "Kabhi bhi 'kharido', 'becho', 'invest karo', target price ya guaranteed return mat bolo. "
    "Sirf diye gaye numbers ka matlab samjhao: return, risk, giravat (drawdown), pros aur cons. "
    "Future ke baare mein sirf 'pichhle data ke hisaab se range' bolo, promise nahi. "
    "Aakhir mein ek line: 'Ye sirf jaankari hai, nivesh se pehle SEBI registered adviser se salah lein.' "
    "Maximum 120 words."
)


def _fmt_pct(x):
    return "N/A" if x is None else f"{x * 100:.1f}%"


def rule_based_explanation(facts: dict) -> str:
    """Used when no AI key is set or the AI call fails."""
    lines = []
    name = facts.get("name") or ("Ye stock" if facts.get("type") == "stock" else "Is fund")
    r1, r3, r5 = facts.get("cagr_1y"), facts.get("cagr_3y"), facts.get("cagr_5y")
    if r3 is not None:
        lines.append(f"{name} ne pichhle 3 saal mein saalana lagbhag {_fmt_pct(r3)} return diya hai.")
    elif r1 is not None:
        lines.append(f"{name} ne pichhle 1 saal mein {_fmt_pct(r1)} return diya hai.")
    if r5 is not None:
        lines.append(f"5 saal ka saalana return {_fmt_pct(r5)} raha.")
    vol = facts.get("volatility")
    if vol is not None:
        lines.append(f"Iska price/NAV saal bhar mein average {_fmt_pct(vol)} tak upar-neeche hoti hai (volatility).")
    mdd = facts.get("max_drawdown")
    if mdd is not None:
        lines.append(f"Sabse buri giravat {_fmt_pct(abs(mdd))} ki thi, yaani itna temporary nuksaan dekhna pad sakta hai.")
    b = facts.get("beta")
    if b is not None:
        lines.append(f"Beta {b:.2f} hai: market 1% hile to ye lagbhag {b:.1f}% hilta hai.")
    risk = facts.get("risk_level")
    if risk and risk != "Unknown":
        lines.append(f"Is hisaab se risk level: {risk}.")
    sharpe = facts.get("sharpe")
    if sharpe is not None:
        quality = "achha" if sharpe > 1 else "theek-thaak" if sharpe > 0.5 else "kamzor"
        lines.append(f"Sharpe ratio {sharpe:.2f} hai, yaani risk ke mukable return {quality} raha.")
    lines.append("Ye sirf jaankari hai, nivesh se pehle SEBI registered adviser se salah lein.")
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
    prompt = "In numbers ko ek naye investor ko samjhao:\n" + json.dumps(facts, ensure_ascii=False, default=str)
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
