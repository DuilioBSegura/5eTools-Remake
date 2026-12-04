from pathlib import Path

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_db

router = APIRouter()


def _has_real_files(directory: Path) -> bool:
    if not directory.exists() or not directory.is_dir():
        return False
    return any(entry.name != ".gitkeep" for entry in directory.iterdir())


@router.get("/health")
async def health_check(
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict:
    await db.execute(text("SELECT 1"))

    dialect = db.bind.dialect.name if db.bind is not None else "unknown"
    extensions: list[str] = []
    if dialect == "postgresql":
        rows = await db.execute(
            text("SELECT extname FROM pg_extension WHERE extname IN ('pg_trgm', 'unaccent') ORDER BY extname")
        )
        extensions = [row[0] for row in rows.fetchall()]

    data_mounted = settings.fivetools_data_path.is_dir()
    data_json_count = (
        sum(1 for _ in settings.fivetools_data_path.rglob("*.json")) if data_mounted else 0
    )

    return {
        "status": "ok",
        "sprint": 4,
        "service": settings.app_name,
        "version": settings.app_version,
        "env": settings.app_env,
        "database": {
            "status": "connected",
            "dialect": dialect,
            "extensions": extensions,
        },
        "mounts": {
            "fivetools_data": data_mounted,
            "fivetools_json_files": data_json_count,
            "fivetools_img_pack": _has_real_files(settings.fivetools_img_path),
            "uploads_ready": settings.uploads_path.exists(),
        },
    }
