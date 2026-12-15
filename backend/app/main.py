from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.ratelimit import RateLimitMiddleware
from app.routers import markets, mf, news, portfolio, quiz, screener, stocks
from app.schemas import DISCLAIMER

app = FastAPI(title="Nivesh AI API", version="0.5.0",
              description="Educational analysis of Indian mutual funds, SIPs and stocks. Not investment advice.")

app.add_middleware(RateLimitMiddleware, per_minute=get_settings().rate_limit_per_minute)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_list,
    allow_origin_regex=get_settings().cors_origin_regex or None,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

app.include_router(quiz.router)
app.include_router(mf.router)
app.include_router(markets.router)  # before stocks: /stocks/quotes must win over /stocks/{symbol}
app.include_router(stocks.router)
app.include_router(news.router)
app.include_router(screener.router)
app.include_router(portfolio.router)


@app.api_route("/health", methods=["GET", "HEAD"])
def health():
    return {"ok": True}


@app.get("/disclaimer")
def disclaimer():
    return {"text": DISCLAIMER}
