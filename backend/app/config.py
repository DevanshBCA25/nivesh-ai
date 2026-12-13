from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    gemini_api_key: str = ""
    gemini_model: str = "gemini-3.8-flash"
    groq_api_key: str = ""
    groq_model: str = "llama-3.3-70b-versatile"
    upstash_redis_rest_url: str = ""
    upstash_redis_rest_token: str = ""
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    cors_origins: str = "http://localhost:3000"
    # Vercel gives every deploy its own URL (nivesh-ai-ten.vercel.app, nivesh-ai-git-...vercel.app)
    cors_origin_regex: str = r"https://nivesh-ai[a-z0-9\-]*\.vercel\.app"
    risk_free_rate: float = 0.065
    mfapi_base: str = "https://api.mfapi.in"
    amfi_nav_url: str = "https://portal.amfiindia.com/spages/NAVAll.txt"
    local_db_path: str = "data/market.db"
    rate_limit_per_minute: int = 90

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
