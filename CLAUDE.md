# Nivesh AI — project guide for Claude Code

Free-tier web app for Indian retail investors: AI-based **analysis and education** for
stocks, mutual funds and SIPs. Shows performance, a Low/Medium/High risk score, and
best/average/worst ranges built from historical returns. UI and explanations are in simple English.

## Hard rules (SEBI, India)
- The owner has **no SEBI RIA / RA licence**. This is an analysis/education tool only.
- Never output "buy", "sell", "invest in X", target prices, or "guaranteed" returns.
  Show data, risk score, pros/cons and historical ranges instead.
- Every page shows the disclaimer component (`frontend/src/components/Disclaimer.tsx`).
- Every AI prompt carries the same rule in its system instruction
  (`backend/app/services/ai.py`). Do not weaken it.
- Future ranges are always labelled "based on past data, not a promise".

## Stack (all free tier)
| Layer | Tool |
|---|---|
| Frontend | Next.js (App Router) + Tailwind + Recharts, hosted on Vercel |
| Backend | FastAPI (Python, pandas/numpy), hosted on Render or Railway |
| DB + auth | Supabase (Postgres + Auth) — schema in `supabase/schema.sql` |
| Cache | Upstash Redis (REST); in-memory fallback when env vars are missing |
| AI | Gemini API (free tier) or Groq; optional, app works without keys |
| Jobs | GitHub Actions cron (`.github/workflows/daily-refresh.yml`) |

## Data sources: "build what we can, take what we can't"
- **Mutual funds:** AMFI daily NAV file (`https://www.amfiindia.com/spages/NAVAll.txt`)
  → own DB. NAV history from `https://api.mfapi.in/mf/{scheme_code}`.
- **Stocks (next phase):** NSE Bhavcopy daily EOD → own DB. Company results from NSE/BSE filings.
- **Live prices (later):** Angel One SmartAPI or Upstox free API.
- **yfinance:** only for local testing/backup. Yahoo ToS bars commercial use; never ship it.

## Layout
```
backend/   FastAPI app (app/), tests (tests/), data scripts (scripts/)
frontend/  Next.js app (src/app, src/components, src/lib)
supabase/  SQL schema + RLS policies
.github/   daily data refresh workflow
```

## Commands
```
# backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload          # http://localhost:8000/docs
pytest -q

# frontend
cd frontend && npm install
npm run dev                            # http://localhost:3000
npm run build
```

## Roadmap
- [x] v1: structure, risk-profile quiz, MF analyzer (returns, volatility, Sharpe,
      drawdown, risk level), SIP goal calculator with best/avg/worst range, AI explain
- [x] v2: Supabase login (email magic link), save quiz result, MF watchlist
- [x] v3: NSE Bhavcopy ingest (own DB, split/bonus adjusted), stock health report, beta/volatility
      risk meter, compare stocks. Next for stocks: fundamentals from NSE/BSE result filings
- [x] v4 (most): premium dark/gold English UI, portfolio tracker (local holdings), screener
      (`stock_metrics` table), market + company news from publisher RSS feeds with AI summary. Pending: alerts
- [x] v4.5: Yahoo-style menus — Markets (indices, sectors, ETFs, gold & silver, G-Sec bonds, currencies via
      ECB/Frankfurter), news sections, advanced charts, watchlists, calculators (`frontend/src/lib/calc.ts`,
      tests in `frontend/tests`, run `npm test`), learn guides (`frontend/src/lib/learn.ts`)
- [ ] v5: live prices via broker API

## Conventions
- Metrics live in `backend/app/services/metrics.py` as pure functions with tests.
- Any new number shown to users needs a test and a one-line plain-language explanation.
- Stock data lives in our own DB: `app/services/stock_store.py` (Supabase in prod, SQLite
  `backend/data/market.db` locally). Fill it with `python -m scripts.ingest_nse`.
- Keep all secrets in env vars (`.env`, never committed). See `.env.example` files.
