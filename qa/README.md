# Browser QA (end-to-end)

Runs 44 checks (Learn check covers all 8 guide charts) in a real Chrome against a running app (backend :8000, website :3000).

```bash
cd qa
npm init -y && npm i playwright
# backend: RATE_LIMIT_PER_MINUTE=1000 uvicorn app.main:app --port 8000
# website: npm run build && npx next start -p 3000
node e2e.mjs ./shots        # screenshots + results.json in ./shots
```
Edit `executablePath` in `e2e.mjs` if Chrome is not at /usr/bin/google-chrome
(or remove it and run `npx playwright install chromium`).
Stock checks need NSE data in the DB (`python -m scripts.ingest_nse --from <date>`).
