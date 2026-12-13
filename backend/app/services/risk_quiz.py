"""Risk-profile quiz. Score -> Conservative / Moderate / Aggressive."""
from __future__ import annotations

QUESTIONS = [
    {
        "id": "age",
        "text": "How old are you?",
        "options": [
            {"label": "Over 55", "score": 1},
            {"label": "40 - 55", "score": 2},
            {"label": "25 - 40", "score": 3},
            {"label": "Under 25", "score": 4},
        ],
    },
    {
        "id": "horizon",
        "text": "When will you need this money?",
        "options": [
            {"label": "Within 1 year", "score": 1},
            {"label": "In 1 - 3 years", "score": 2},
            {"label": "In 3 - 7 years", "score": 3},
            {"label": "After 7+ years", "score": 4},
        ],
    },
    {
        "id": "income",
        "text": "How stable is your income?",
        "options": [
            {"label": "Not stable / no income yet", "score": 1},
            {"label": "It varies month to month", "score": 2},
            {"label": "Stable salary or business", "score": 3},
            {"label": "Stable, plus other income", "score": 4},
        ],
    },
    {
        "id": "emergency",
        "text": "Do you have an emergency fund?",
        "options": [
            {"label": "No", "score": 1},
            {"label": "1 - 3 months of expenses", "score": 2},
            {"label": "3 - 6 months of expenses", "score": 3},
            {"label": "More than 6 months", "score": 4},
        ],
    },
    {
        "id": "experience",
        "text": "Have you invested in the market before?",
        "options": [
            {"label": "Never", "score": 1},
            {"label": "Only FDs / RDs", "score": 2},
            {"label": "Mutual funds / SIPs", "score": 3},
            {"label": "Direct stocks too", "score": 4},
        ],
    },
    {
        "id": "drop",
        "text": "Your ₹1,00,000 falls to ₹80,000 in one month. What do you do?",
        "options": [
            {"label": "Withdraw everything", "score": 1},
            {"label": "Withdraw some", "score": 2},
            {"label": "Wait it out", "score": 3},
            {"label": "Invest more", "score": 4},
        ],
    },
    {
        "id": "goal",
        "text": "What matters most to you?",
        "options": [
            {"label": "Keeping my money safe", "score": 1},
            {"label": "Some growth, low risk", "score": 2},
            {"label": "Good growth, some risk is fine", "score": 3},
            {"label": "Maximum growth, high risk is fine", "score": 4},
        ],
    },
]

PROFILES = {
    "Conservative": {
        "summary": "You prefer stability over high returns. Options that move up and down less will feel more comfortable.",
        "suits_risk_levels": ["Low"],
        "example_mix": {"Debt / FD-like": 70, "Equity": 20, "Gold": 10},
    },
    "Moderate": {
        "summary": "You can take some risk for better growth, but large falls would worry you.",
        "suits_risk_levels": ["Low", "Medium"],
        "example_mix": {"Debt / FD-like": 40, "Equity": 50, "Gold": 10},
    },
    "Aggressive": {
        "summary": "You can stay invested through big ups and downs for long-term growth.",
        "suits_risk_levels": ["Low", "Medium", "High"],
        "example_mix": {"Debt / FD-like": 15, "Equity": 75, "Gold": 10},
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
        notes.append("You need the money within a year, so the profile is set to Conservative.")
    if answers["emergency"] == 0 and profile == "Aggressive":
        profile = "Moderate"
        notes.append("You have no emergency fund yet, so building one first is the sensible step.")
    return {"score": pct, "profile": profile, **PROFILES[profile], "notes": notes,
            "disclaimer": "This is an educational risk profile, not investment advice."}
