# Nivesh AI

Indian retail investors ke liye mutual fund aur SIP ka **educational** analysis, simple Hinglish mein.
Ye investment advice nahi hai (SEBI rules ke hisaab se, dekho `CLAUDE.md`).

## Features (v1)
- **Risk-profile quiz** (7 sawaal) → Conservative / Moderate / Aggressive
- **Mutual fund analyzer**: 1/3/5 saal return, volatility, sabse buri giravat, Sharpe ratio,
  Low/Medium/High risk meter, pichhle rolling returns ki range, NAV chart
- **SIP goal calculator**: best / average / worst range (fund ke pichhle data se), step-up SIP,
  goal ke liye kitna SIP chahiye
- **AI explanation** Hinglish mein (Gemini free tier, phir Groq, aur bina key ke rule-based)
- Supabase schema (users, risk profiles, watchlist, NAV tables) + daily AMFI NAV refresh (GitHub Actions)

## v3 mein kya naya hai (Stocks)
- **Apna stock database**: NSE ki daily bhavcopy se (splits/bonus apne aap adjust)
- **Stock health report**: 1/3/5 saal return vs Nifty 50, beta, volatility, sabse buri giravat,
  52-week range, roz ki trading, risk meter, "achhi baatein" aur "dhyan dene wali baatein"
- **Compare**: 2-5 stocks ek table aur ek chart mein

### Stock data bharne ke steps (ek baar)
```bash
cd backend
.venv\Scripts\activate            # Mac/Linux: source .venv/bin/activate
python -m scripts.ingest_nse --from 2023-12-01   # ~3 saal ka data, 20-30 minute
```
Supabase keys `backend/.env` mein hain to data Supabase mein jaayega, warna laptop pe
`backend/data/market.db` mein. Uske baad roz ka data GitHub Actions khud laata hai
(agar NSE GitHub ko block kare to roz shaam 7 baje ke baad `python -m scripts.ingest_nse` chala lo).

Supabase free plan mein 500 MB jagah hai; 3 saal ka data lagbhag 250-300 MB leta hai.
Pehle se bana Supabase hai to `supabase/schema.sql` dobara poora run karo (safe hai).

## v2 mein kya naya hai
- **Login** email link se (password nahi), Supabase Auth
- **Quiz result** account mein save hota hai, Account page pe history
- **Watchlist**: fund page pe "Watchlist mein daalo", Watchlist page pe sabka return aur risk ek saath

### Login chalu karne ke steps (ek baar)
1. supabase.com pe free project banao (region: Mumbai).
2. **SQL Editor** → `supabase/schema.sql` ka poora content paste karke **Run**.
3. **Project Settings → API**: "Project URL" aur "publishable / anon" key copy karo.
4. `frontend/.env.local` mein daalo:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxxx
   ```
5. **Authentication → URL Configuration**: Site URL `http://localhost:3000`, aur Redirect URLs mein
   `http://localhost:3000/**` add karo (website live hone pe Vercel URL bhi).
6. Frontend restart karo (`npm run dev`). Ab menu mein "Login" dikhega.

Supabase keys na hon to bhi app chalta hai, bas Login/Watchlist chhup jaate hain.

## Local pe chalao
```bash
# 1. Backend
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env          # keys optional hain
uvicorn app.main:app --reload # http://localhost:8000/docs
pytest -q                     # tests

# 2. Frontend (naya terminal)
cd frontend
npm install
cp .env.example .env.local
npm run dev                   # http://localhost:3000
```

## Aapko ye free accounts khud banane hain
| Kya | Kahan | Kya milega | Kahan daalna hai |
|---|---|---|---|
| GitHub | github.com | Code + daily cron | already hai |
| Gemini API key | aistudio.google.com → Get API key | `GEMINI_API_KEY` | backend `.env` / Render |
| Groq (backup AI, optional) | console.groq.com → API Keys | `GROQ_API_KEY` | backend `.env` / Render |
| Supabase | supabase.com → New project | Project URL, anon key, service_role key | SQL editor mein `supabase/schema.sql` chalao. URL + service_role → GitHub repo Secrets (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`). URL + anon → Vercel env |
| Upstash Redis | upstash.com → Create Redis DB | REST URL + token | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (Render) |
| Render | render.com → New → Blueprint → is repo ko chuno | Backend URL (`https://...onrender.com`) | `render.yaml` sab set kar dega; keys Render dashboard mein daalo |
| Vercel | vercel.com → Import repo → Root directory `frontend` | Website URL | env `NEXT_PUBLIC_API_URL` = Render URL. Phir Render mein `CORS_ORIGINS` = Vercel URL |

**Kabhi bhi** `.env` ya service_role key GitHub pe commit mat karna.

## Website live karna
Poore steps: [DEPLOY.md](DEPLOY.md)

## Data sources
- AMFI daily NAV (`NAVAll.txt`) → apna database (daily job)
- NAV history: mfapi.in (free)
- Aage: NSE Bhavcopy (stocks EOD), Angel One / Upstox API (live prices)

## Aage kya (roadmap)
`CLAUDE.md` mein roadmap hai. Claude Code mein bolo: "CLAUDE.md padho aur v2 (Supabase login + watchlist) banao".
