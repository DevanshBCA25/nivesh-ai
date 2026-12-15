<div align="center">

# Nivesh AI

**Clear, data-driven research for Indian investors: mutual funds, SIPs and stocks, explained in plain English.**

[![Live site](https://img.shields.io/badge/Live-nivesh--ai--ten.vercel.app-6366f1?style=for-the-badge)](https://nivesh-ai-ten.vercel.app)
[![API docs](https://img.shields.io/badge/API-docs-10b981?style=for-the-badge)](https://nivesh-ai-api.onrender.com/docs)
[![CI](https://github.com/DevanshBCA25/nivesh-ai/actions/workflows/ci.yml/badge.svg)](https://github.com/DevanshBCA25/nivesh-ai/actions/workflows/ci.yml)

🌐 **Live:** https://nivesh-ai-ten.vercel.app · ⚙️ **API:** https://nivesh-ai-api.onrender.com/docs

</div>

> **Education only, not investment advice.** Nivesh AI is not a SEBI-registered investment adviser or research analyst.
> It shows data, risk scores and historical ranges. It never says buy, sell or hold, and never promises returns.

![Home page](docs/screenshots/home.png)

## Features

| Area | What you get |
|---|---|
| **Markets** | Nifty and sector indices with 1-year trends, gainers / losers / most active, market breadth donut, sector bar chart, all NSE indices (1D–5Y), ETFs, gold & silver, G-Sec bonds, currencies with converter |
| **Stocks** | Health report for any NSE stock: returns vs Nifty 50, beta, volatility, worst fall, 52-week range, risk meter, strengths and points to watch, advanced chart (moving averages, volume, Nifty overlay), company news |
| **Mutual funds** | Analyzer for every AMFI scheme: 1/3/5-year returns, volatility, Sharpe ratio, worst fall, rolling-return range, NAV chart, fund watchlist |
| **Tools** | Stock screener, compare up to 5 stocks, SIP range calculator from real fund history, 10 calculators (EMI, FD, RD, PPF, tax FY 2026-27, retirement, goal, inflation, CAGR, lump sum), risk-profile quiz |
| **My money** | Portfolio tracker, multiple stock watchlists, **paper trading** with ₹10 lakh of virtual money |
| **Learn** | 8 illustrated guides with charts, worked examples, FAQs, quizzes, progress and badges |
| **Everywhere** | AI explanations in plain English, bright 3D design with page transitions, Hindi toggle, mobile friendly, [how we work](https://nivesh-ai-ten.vercel.app/about) page with every formula |

<table>
<tr><td><img src="docs/screenshots/markets.png" alt="Markets"/></td><td><img src="docs/screenshots/stock.png" alt="Stock report"/></td></tr>
<tr><td><img src="docs/screenshots/learn.png" alt="Learn guide"/></td><td><img src="docs/screenshots/paper.png" alt="Paper trading"/></td></tr>
<tr><td><img src="docs/screenshots/screener.png" alt="Screener"/></td><td align="center"><img src="docs/screenshots/mobile.png" alt="Mobile" width="45%"/></td></tr>
</table>

## How it works

```
NSE bhavcopy + AMFI NAV ──► GitHub Actions (daily, 11 PM IST) ──► Supabase Postgres
                                                                    │
Browser ──► Next.js on Vercel ──► /api/x (CDN cache, 30 min) ──► FastAPI on Render ──► Gemini (AI text)
```

- **Fast by design:** read-only API answers are cached on Vercel's CDN and in the browser, the most-used pages are preloaded, and AI text loads after the numbers.
- **Own data:** stock prices come from NSE's end-of-day files (split and bonus adjusted) stored in our database; fund NAVs from AMFI.
- **Tested:** backend `pytest` suite, calculator and paper-trading unit tests, and a 49-check browser QA suite (`qa/e2e.mjs`).

## Tech stack

**Frontend:** Next.js 16 (App Router), React 19, Tailwind CSS 4, Recharts · **Backend:** FastAPI, pandas, numpy ·
**Data & auth:** Supabase (Postgres + Auth) · **AI:** Gemini (Groq fallback) · **Hosting:** Vercel + Render · **Jobs:** GitHub Actions. All on free tiers.

## Run locally

```bash
# Backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # keys are optional
uvicorn app.main:app --reload   # http://localhost:8000/docs
pytest -q

# Frontend (new terminal)
cd frontend
npm install
cp .env.example .env.local
npm run dev                     # http://localhost:3000
npm test                        # calculator + paper trading tests
```

Fill the local stock database once with `python -m scripts.ingest_nse --from 2025-09-01` (inside `backend`).
Deployment steps are in [DEPLOY.md](DEPLOY.md). A step-by-step setup guide in Hinglish is in [docs/SETUP_HINGLISH.md](docs/SETUP_HINGLISH.md).

## Data sources

NSE (bhavcopy, index closes) · AMFI and mfapi.in (NAVs) · ECB via Frankfurter (currencies) ·
Economic Times, Mint and Business Standard RSS (headlines link to the publisher).

## Disclaimer

Investments in securities markets and mutual funds are subject to market risks. Read all scheme-related documents carefully.
Past returns do not guarantee future returns. Please consult a SEBI-registered adviser before investing.

---
Made by [Devansh Singhal](https://github.com/DevanshBCA25).
