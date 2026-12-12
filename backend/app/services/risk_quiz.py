"""Risk-profile quiz. Score -> Conservative / Moderate / Aggressive."""
from __future__ import annotations

QUESTIONS = [
    {
        "id": "age",
        "text": "Aapki umar kitni hai?",
        "options": [
            {"label": "55 se zyada", "score": 1},
            {"label": "40 - 55", "score": 2},
            {"label": "25 - 40", "score": 3},
            {"label": "25 se kam", "score": 4},
        ],
    },
    {
        "id": "horizon",
        "text": "Ye paisa aapko kitne saal baad chahiye?",
        "options": [
            {"label": "1 saal se kam", "score": 1},
            {"label": "1 - 3 saal", "score": 2},
            {"label": "3 - 7 saal", "score": 3},
            {"label": "7 saal se zyada", "score": 4},
        ],
    },
    {
        "id": "income",
        "text": "Aapki income kitni stable hai?",
        "options": [
            {"label": "Stable nahi / abhi income nahi", "score": 1},
            {"label": "Thodi upar-neeche hoti hai", "score": 2},
            {"label": "Stable salary / business", "score": 3},
            {"label": "Stable + extra income bhi", "score": 4},
        ],
    },
    {
        "id": "emergency",
        "text": "Kya aapke paas 6 mahine ka emergency fund hai?",
        "options": [
            {"label": "Nahi", "score": 1},
            {"label": "1 - 3 mahine ka", "score": 2},
            {"label": "3 - 6 mahine ka", "score": 3},
            {"label": "6 mahine se zyada", "score": 4},
        ],
    },
    {
        "id": "experience",
        "text": "Market mein pehle kabhi invest kiya hai?",
        "options": [
            {"label": "Kabhi nahi", "score": 1},
            {"label": "Sirf FD / RD", "score": 2},
            {"label": "Mutual fund / SIP", "score": 3},
            {"label": "Stocks bhi", "score": 4},
        ],
    },
    {
        "id": "drop",
        "text": "Agar aapka ₹1,00,000 ek mahine mein ₹80,000 ho jaaye, to aap kya karoge?",
        "options": [
            {"label": "Turant sab nikaal lunga", "score": 1},
            {"label": "Thoda nikaal lunga", "score": 2},
            {"label": "Wait karunga", "score": 3},
            {"label": "Aur invest karunga", "score": 4},
        ],
    },
    {
        "id": "goal",
        "text": "Aapka main goal kya hai?",
        "options": [
            {"label": "Paisa safe rahe", "score": 1},
            {"label": "Thoda badhe, risk kam", "score": 2},
            {"label": "Achha growth, thoda risk chalega", "score": 3},
            {"label": "Maximum growth, zyada risk chalega", "score": 4},
        ],
    },
]

PROFILES = {
    "Conservative": {
        "summary": "Aap risk kam lena pasand karte ho. Aapke liye kam upar-neeche hone wale options zyada comfortable rahenge.",
        "suits_risk_levels": ["Low"],
        "example_mix": {"Debt / FD jaise": 70, "Equity": 20, "Gold": 10},
    },
    "Moderate": {
        "summary": "Aap thoda risk le sakte ho achhe growth ke liye, par badi giravat se pareshani hogi.",
        "suits_risk_levels": ["Low", "Medium"],
        "example_mix": {"Debt / FD jaise": 40, "Equity": 50, "Gold": 10},
    },
    "Aggressive": {
        "summary": "Aap lambe samay ke liye zyada risk le sakte ho aur giravat mein ghabraate nahi.",
        "suits_risk_levels": ["Low", "Medium", "High"],
        "example_mix": {"Debt / FD jaise": 15, "Equity": 75, "Gold": 10},
    },
}


def score_answers(answers: dict[str, int]) -> dict:
    """answers: question id -> chosen option index (0-based)."""
    by_id = {q["id"]: q for q in QUESTIONS}
    missing = [qid for qid in by_id if qid not in answers]
    if missing:
        raise ValueError(f"Missing answers: {', '.join(missing)}")
    total = 0
    for qid, idx in answers.items():
        q = by_id.get(qid)
        if q is None:
            raise ValueError(f"Unknown question: {qid}")
        if not 0 <= idx < len(q["options"]):
            raise ValueError(f"Bad option for {qid}")
        total += q["options"][idx]["score"]
    max_score = 4 * len(QUESTIONS)
    pct = round(100 * (total - len(QUESTIONS)) / (max_score - len(QUESTIONS)))
    # Safety caps: short horizon or no emergency fund pulls the profile down
    profile = "Conservative" if pct < 40 else "Moderate" if pct < 70 else "Aggressive"
    notes = []
    if answers["horizon"] == 0 and profile != "Conservative":
        profile = "Conservative"
        notes.append("Paisa 1 saal mein chahiye, isliye profile Conservative rakha gaya.")
    if answers["emergency"] == 0 and profile == "Aggressive":
        profile = "Moderate"
        notes.append("Emergency fund nahi hai, isliye pehle wo banana samajhdaari hai.")
    return {"score": pct, "profile": profile, **PROFILES[profile], "notes": notes,
            "disclaimer": "Ye sirf ek educational risk profile hai, investment advice nahi."}
