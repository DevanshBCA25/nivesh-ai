# Website live karna (sab free)

Order: **Supabase → Render (backend) → Vercel (website) → wapas Render + Supabase mein website ka URL**.
Kul time: lagbhag 30-40 minute.

## 1. Supabase (pehle se bana hai to sirf check karo)
- SQL Editor mein `supabase/schema.sql` poora run ho chuka ho (purana project hai to `supabase/grants.sql` bhi run karo).
- Project Settings → API se 3 cheezein note karo:
  - Project URL
  - publishable / anon key (website ke liye)
  - service_role / secret key (sirf backend ke liye, **kabhi website ya GitHub pe nahi**)

## 2. Render (backend API)
1. render.com pe GitHub se sign up karo.
2. **New → Blueprint** → `nivesh-ai` repo chuno. Render `render.yaml` padh ke service bana dega.
3. Ye values maangega, bharo:
   | Key | Value |
   |---|---|
   | `SUPABASE_URL` | Supabase Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key |
   | `GEMINI_API_KEY` | aistudio.google.com se |
   | `CORS_ORIGINS` | abhi `http://localhost:3000` (step 4 mein badlenge) |
   | `GROQ_API_KEY`, `UPSTASH_*` | optional, khaali chhod sakte ho |
4. Deploy hone do (5-10 min). Aapko URL milega jaise `https://nivesh-ai-api.onrender.com`.
5. Check: `https://<render-url>/health` kholo → `{"ok":true}` dikhna chahiye.

> Free plan mein 15 minute koi na aaye to backend so jaata hai. Agla pehla request ~1 minute leta hai, phir normal.
> Stock data Supabase mein hona chahiye (laptop se `python -m scripts.ingest_nse --from ...` chalate waqt `backend/.env` mein Supabase keys ho).

## 3. Vercel (website)
1. vercel.com pe GitHub se sign up → **Add New → Project** → `nivesh-ai` import.
2. **Root Directory: `frontend`** (zaroori).
3. Environment Variables:
   | Key | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | Render URL (end mein `/` nahi) |
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable / anon key |
4. Deploy. URL milega jaise `https://nivesh-ai.vercel.app`.

## 4. Sab ko jodna
- **Render** → service → Environment → `CORS_ORIGINS` = `https://nivesh-ai.vercel.app,http://localhost:3000` → Save (redeploy hoga).
- **Supabase** → Authentication → URL Configuration:
  - Site URL = `https://nivesh-ai.vercel.app`
  - Redirect URLs mein add: `https://nivesh-ai.vercel.app/**`

## 5. Daily data (GitHub Actions)
GitHub repo → Settings → Secrets and variables → Actions → New repository secret:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Phir Actions tab → "Daily data refresh" → **Run workflow** se ek baar test karo.

## Check list
- [ ] `<render-url>/health` → ok
- [ ] Website pe quiz chalta hai
- [ ] Fund search + fund page
- [ ] Stock page (RELIANCE)
- [ ] Login email aata hai aur link se login hota hai
- [ ] Watchlist save hoti hai
