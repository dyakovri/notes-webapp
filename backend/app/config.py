from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore", env_ignore_empty=True)

    database_url: str
    secret_key: str
    authentik_url: str
    authentik_client_id: str
    authentik_client_secret: str
    backend_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:3000"

    access_token_ttl: int = 900
    refresh_token_ttl: int = 604800
    api_token_default_ttl: int | None = None


settings = Settings()
