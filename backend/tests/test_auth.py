from collections.abc import AsyncGenerator
from pathlib import Path

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import create_app
from app.models.user import User
from app.services.bootstrap import ensure_initial_admin


@pytest_asyncio.fixture
async def auth_client(tmp_path: Path) -> AsyncGenerator[AsyncClient, None]:
    test_settings = Settings(
        app_env="test",
        app_domain="http://test.example.com",
        database_url="sqlite+aiosqlite:///:memory:",
        secret_key="test-secret-key-with-at-least-32-characters-long",
        cookie_secure=False,
        initial_admin_username="admin",
        initial_admin_email="admin@example.com",
        initial_admin_password="AdminPassword123!",
        initial_admin_display_name="Administrador",
        fivetools_data_path=tmp_path,
        fivetools_img_path=tmp_path,
        uploads_path=tmp_path,
    )

    engine = create_async_engine(test_settings.database_url, echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(
        bind=engine, class_=AsyncSession, expire_on_commit=False, autoflush=False
    )

    async with session_factory() as seed_session:
        await ensure_initial_admin(seed_session, test_settings)
        # Idempotência: chamar uma segunda vez não deve duplicar nem falhar
        assert await ensure_initial_admin(seed_session, test_settings) is None
        seed_session.add(
            User(
                username="player1",
                email="player1@example.com",
                password_hash=hash_password("PlayerPassword123!"),
                display_name="Jogador Teste",
                can_dm=False,
                is_admin=False,
                default_workspace="player",
                is_active=True,
            )
        )
        await seed_session.commit()

    app = create_app()

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: test_settings

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test.example.com") as ac:
        yield ac

    await engine.dispose()


@pytest.mark.asyncio
async def test_unauthenticated_me_returns_401(auth_client: AsyncClient) -> None:
    res = await auth_client.get("/api/v1/auth/me")
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_login_refresh_rotation_and_logout(auth_client: AsyncClient) -> None:
    # Senha inválida falha
    bad = await auth_client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin", "password": "WrongPassword!"},
    )
    assert bad.status_code == 401

    # Login por e-mail funciona e emite cookies HttpOnly
    res = await auth_client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin@example.com", "password": "AdminPassword123!"},
    )
    assert res.status_code == 200
    assert res.json()["user"]["username"] == "admin"
    assert res.json()["user"]["is_admin"] is True

    first_refresh = auth_client.cookies.get("ft_refresh_token")
    assert first_refresh is not None
    assert auth_client.cookies.get("ft_access_token") is not None

    # /me autenticado
    me = await auth_client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "admin@example.com"

    # Refresh rotaciona o token
    refreshed = await auth_client.post("/api/v1/auth/refresh")
    assert refreshed.status_code == 200
    second_refresh = auth_client.cookies.get("ft_refresh_token")
    assert second_refresh is not None
    assert second_refresh != first_refresh

    # Reuso do refresh token antigo é bloqueado
    auth_client.cookies.clear()
    auth_client.cookies.set("ft_refresh_token", first_refresh, path="/api/v1/auth")
    reused = await auth_client.post("/api/v1/auth/refresh")
    assert reused.status_code == 401

    # Novo login por username + logout revoga sessão
    auth_client.cookies.clear()
    login_user = await auth_client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin", "password": "AdminPassword123!"},
    )
    assert login_user.status_code == 200
    current_refresh = auth_client.cookies.get("ft_refresh_token", path="/api/v1/auth")
    assert current_refresh is not None

    out = await auth_client.post("/api/v1/auth/logout")
    assert out.status_code == 200

    # Após logout, /me e tentativa de reusar o refresh falham com 401
    assert (await auth_client.get("/api/v1/auth/me")).status_code == 401
    auth_client.cookies.clear()
    auth_client.cookies.set("ft_refresh_token", current_refresh, path="/api/v1/auth")
    assert (await auth_client.post("/api/v1/auth/refresh")).status_code == 401


@pytest.mark.asyncio
async def test_workspace_switch_persists_and_enforces_permissions(auth_client: AsyncClient) -> None:
    # Admin pode alternar entre admin, dm e player com persistência
    await auth_client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin", "password": "AdminPassword123!"},
    )
    dm_res = await auth_client.patch("/api/v1/auth/me/workspace", json={"workspace": "dm"})
    assert dm_res.status_code == 200
    assert dm_res.json()["user"]["default_workspace"] == "dm"

    me = await auth_client.get("/api/v1/auth/me")
    assert me.status_code == 200
    assert me.json()["user"]["default_workspace"] == "dm"

    await auth_client.post("/api/v1/auth/logout")

    # Conta somente Player é bloqueada (403) ao tentar trocar para DM ou Admin
    auth_client.cookies.clear()
    login_player = await auth_client.post(
        "/api/v1/auth/login",
        json={"identifier": "player1", "password": "PlayerPassword123!"},
    )
    assert login_player.status_code == 200
    assert login_player.json()["user"]["allowed_workspaces"] == ["player"]

    assert (await auth_client.patch("/api/v1/auth/me/workspace", json={"workspace": "dm"})).status_code == 403
    assert (await auth_client.patch("/api/v1/auth/me/workspace", json={"workspace": "admin"})).status_code == 403
    assert (await auth_client.patch("/api/v1/auth/me/workspace", json={"workspace": "player"})).status_code == 200
