from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "5etools Remake API"
    app_version: str = "0.4.0"
    app_env: Literal["development", "production", "test"] = "development"
    app_domain: str = "http://localhost:8080"

    database_url: str = (
        "postgresql+asyncpg://fivetools:fivetools_local_password@localhost:5432/fivetools_remake"
    )

    # Segurança & Sessão (Sprint 2)
    secret_key: str = "dev-secret-change-me-in-production-use-at-least-32-chars"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 30
    cookie_secure: bool = False
    access_cookie_name: str = "ft_access_token"
    refresh_cookie_name: str = "ft_refresh_token"

    # Bootstrap do Admin inicial (executado apenas se não existir nenhum admin)
    initial_admin_username: str | None = "admin"
    initial_admin_email: str | None = "admin@fivetools.dev"
    initial_admin_password: str | None = "ChangeMe123!"
    initial_admin_display_name: str = "Administrador"

    fivetools_data_path: Path = Path("../5etools/data")
    fivetools_img_path: Path = Path("./data/5etools-img")
    uploads_path: Path = Path("./data/uploads")

    @property
    def allowed_origins(self) -> list[str]:
        origins = [self.app_domain.rstrip("/")]
        if self.app_env == "development":
            for dev_origin in (
                "http://localhost:8080",
                "http://127.0.0.1:8080",
                "http://localhost:5173",
                "http://127.0.0.1:5173",
            ):
                if dev_origin not in origins:
                    origins.append(dev_origin)
        return origins


@lru_cache
def get_settings() -> Settings:
    return Settings()
