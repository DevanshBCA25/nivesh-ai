# QA report: 12 Dec 2026

Tested with **real data** (AMFI NAV file, mfapi.in history, NSE bhavcopy 1 Sep 2025 to 11 Dec 2026,
~3,000 stocks, 316 trading days) in headless Chrome, desktop (1280px) and mobile (375px).

## Result
- Backend tests: **42 pass**
- Browser checks: **21 / 21 pass** (`qa/e2e.mjs`)
- Lint + production build: clean
- Not tested: login / watchlist with a real Supabase project (needs owner's keys), Gemini AI text
  (no key; rule-based Hinglish explanation was tested), Render/Vercel deploy.

## Bugs found and fixed
| # | Severity | Bug | Fix |
|---|---|---|---|
| 1 | High | AMFI changed NAVAll.txt layout (added Plan, Option columns). NAV and date were read from wrong columns, so the daily NAV job would save wrong numbers. | Parser now reads columns from the header line; both layouts tested. |
| 2 | High | AMFI moved the file to portal.amfiindia.com (redirect). | New URL as default, redirects followed. |
| 3 | High | SIP "bura case" was too optimistic (e.g. 17.6%/yr for Parag Parikh 10-yr SIP) because only a few lucky 10-year windows were used. | Uses 5-year rolling windows with ≥36 samples, average capped at since-inception return. Now 12% / 18.2% / 25.6%. |
| 4 | High | Fund search showed closed/merged schemes from mfapi, and the 11 MB list could not fit in Upstash free tier, so every search would re-download it. | Search list comes from AMFI (active schemes only), kept in memory, refreshed daily; mfapi as fallback. |
| 5 | Medium | Stocks with `&` in the symbol (M&M, M&MFIN) broke on stock page, compare link and compare API. | URL-encoding everywhere. |
| 6 | Medium | Local SQLite store shared one connection across API threads (could crash under parallel requests). | Lock around every DB call. |
| 7 | Medium | No rate limit: one client could exhaust mfapi / Gemini free quotas. | Per-IP limit (90/min, `RATE_LIMIT_PER_MINUTE`). |
| 8 | Medium | AI safety filter missed Hinglish advice words (kharido, becho, invest karo, target price...). | Banned-words list extended; unsafe AI text falls back to rule-based text. |
| 9 | Low | Charts animated in, so screenshots/slow phones showed half-drawn charts. | Animations off. |
| 10 | Low | Mobile header: logo broke into 2 lines, links crowded. | Logo on one line, links in a scrollable row. |
| 11 | Low | "52-week high se -19.3% par" read badly. | "52-week high se 19.3% neeche". |
| 12 | Low | Compare chart did not say when data is shorter than the chosen period. | Shows actual date range under the chart. |

## Checked and OK
Risk quiz flow, back button, short-horizon safety cap; fund search (real), fund page numbers,
risk meter, rolling range, chart; SIP with fund and without fund; HTML validation (years > 40);
friendly errors for unknown fund / stock; stock report (RELIANCE, M&M); compare 3 stocks + period
toggle; disclaimer on all 9 pages; no sideways scroll on mobile for 5 key pages; no JS errors
(only expected 404s for the "not found" tests).

## Notes for later
- Stock returns for 3/5 years need more history: run `python -m scripts.ingest_nse --from 2021-12-01`.
- NSE main site returns 403 to scripts but the archive files download fine; watch the daily job.
- Expense ratio and company fundamentals (PE, profit) are still missing.
