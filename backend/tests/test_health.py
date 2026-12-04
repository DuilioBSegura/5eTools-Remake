from collections.abc import AsyncGenerator
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.main import create_app


@pytest.mark.asyncio
async def test_health_endpoint_reports_database_and_mounts(tmp_path: Path) -> None:
    fake_data = tmp_path / "data"
    fake_data.mkdir()
    (fake_data / "books.json").write_text("{}", encoding="utf-8")

    uploads = tmp_path / "uploads"
    uploads.mkdir()

    img_dir = tmp_path / "5etools-img"
    img_dir.mkdir()

    test_settings = Settings(
        app_env="test",
        database_url="sqlite+aiosqlite:///:memory:",
        fivetools_data_path=fake_data,
        fivetools_img_path=img_dir,
        uploads_path=uploads,
    )

    engine = create_async_engine(test_settings.database_url, echo=False)
    session_factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    app = create_app()

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: test_settings

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/health")

    await engine.dispose()

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["sprint"] == 4
    assert body["database"]["status"] == "connected"
    assert body["mounts"]["fivetools_data"] is True
    assert body["mounts"]["fivetools_json_files"] == 1
    assert body["mounts"]["fivetools_img_pack"] is False
    assert body["mounts"]["uploads_ready"] is True
