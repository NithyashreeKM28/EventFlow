from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Samagama"
    environment: str = "local"
    database_url: str = "sqlite+aiosqlite:///./eventspot.db"
    frontend_origin: str = "http://localhost:5173"
    admin_portal_url: str = "http://localhost:5174"
    host_portal_url: str = "http://localhost:5175"
    jwt_secret: str = "dev-access-secret"
    jwt_refresh_secret: str = "dev-refresh-secret"
    portal_jwt_secret: str = "dev-portal-secret"
    portal_session_max_days: int = 1
    portal_access_token_minutes: int = 60
    portal_lockout_attempts: int = 5
    portal_lockout_window_minutes: int = 10
    fernet_key: str = ""
    ticket_secret: str = "dev-ticket-secret"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    redis_url: str = "redis://localhost:6379/0"
    smtp_from: str = "tickets@samagama.local"
    vite_google_maps_key: str = ""
    google_maps_server_key: str = ""
    stripe_secret_key: str = ""
    razorpay_key_id: str = ""
    razorpay_key_secret: str = ""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")


@lru_cache
def get_settings() -> Settings:
    return Settings()
