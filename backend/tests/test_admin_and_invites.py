from collections.abc import AsyncGenerator
from pathlib import Path

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.main import create_app
from app.services.bootstrap import ensure_initial_admin


@pytest_asyncio.fixture
async def admin_client(tmp_path: Path) -> AsyncGenerator[AsyncClient, None]:
    test_settings = Settings(
        app_env="test",
        app_domain="http://localhost:8080",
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

    app = create_app()

    async def override_get_db() -> AsyncGenerator[AsyncSession, None]:
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_settings] = lambda: test_settings

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://localhost:8080") as ac:
        yield ac

    await engine.dispose()


@pytest.mark.asyncio
async def test_full_invite_lifecycle_and_single_use(admin_client: AsyncClient) -> None:
    # Login como Admin
    res = await admin_client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin", "password": "AdminPassword123!"},
    )
    assert res.status_code == 200

    # Gera convite Player
    inv_res = await admin_client.post(
        "/api/v1/admin/invites",
        json={
            "note": "Convite para o Guerreiro",
            "can_dm": False,
            "is_admin": False,
            "expires_in_hours": 48,
        },
    )
    assert inv_res.status_code == 201
    raw_token = inv_res.json()["raw_token"]
    assert inv_res.json()["invite_url"] == f"http://localhost:8080/convite/{raw_token}"

    # Gera segundo convite e revoga
    rev_target = await admin_client.post(
        "/api/v1/admin/invites",
        json={"note": "Convite cancelado", "expires_in_hours": 24},
    )
    assert rev_target.status_code == 201
    rev_id = rev_target.json()["invite"]["id"]
    rev_token = rev_target.json()["raw_token"]
    assert (await admin_client.delete(f"/api/v1/admin/invites/{rev_id}")).status_code == 200
    assert (await admin_client.get(f"/api/v1/auth/invites/{rev_token}")).status_code == 404

    # Logout do Admin para simular visitante aceitando o primeiro convite
    await admin_client.post("/api/v1/auth/logout")
    admin_client.cookies.clear()

    preview = await admin_client.get(f"/api/v1/auth/invites/{raw_token}")
    assert preview.status_code == 200
    assert preview.json()["valid"] is True
    assert preview.json()["can_dm"] is False

    accepted = await admin_client.post(
        "/api/v1/auth/accept-invite",
        json={
            "token": raw_token,
            "username": "kaelen",
            "email": "kaelen@example.com",
            "display_name": "Kaelen",
            "password": "PlayerPassword123!",
        },
    )
    assert accepted.status_code == 201
    new_user = accepted.json()["user"]
    assert new_user["default_workspace"] == "player"
    assert new_user["allowed_workspaces"] == ["player"]

    # Link de uso único não pode ser reutilizado
    assert (await admin_client.get(f"/api/v1/auth/invites/{raw_token}")).status_code == 404

    # Novo usuário Player é bloqueado no painel Admin (403)
    assert (await admin_client.get("/api/v1/admin/users")).status_code == 403
    assert (await admin_client.post("/api/v1/admin/invites", json={})).status_code == 403


@pytest.mark.asyncio
async def test_admin_user_management_permissions_and_deactivation(
    admin_client: AsyncClient,
) -> None:
    await admin_client.post(
        "/api/v1/auth/login",
        json={"identifier": "admin", "password": "AdminPassword123!"},
    )

    me = (await admin_client.get("/api/v1/auth/me")).json()["user"]

    # Admin não pode remover o próprio admin nem desativar a própria conta
    assert (
        await admin_client.patch(f"/api/v1/admin/users/{me['id']}", json={"is_admin": False})
    ).status_code == 400
    assert (
        await admin_client.patch(f"/api/v1/admin/users/{me['id']}", json={"is_active": False})
    ).status_code == 400

    # Admin cria conta Player diretamente
    created = await admin_client.post(
        "/api/v1/admin/users",
        json={
            "username": "lyra",
            "email": "lyra@example.com",
            "display_name": "Lyra",
            "password": "LyraPassword123!",
            "can_dm": False,
            "is_admin": False,
        },
    )
    assert created.status_code == 201
    lyra_id = created.json()["id"]

    # Promove Lyra para DM
    promoted = await admin_client.patch(
        f"/api/v1/admin/users/{lyra_id}",
        json={"can_dm": True},
    )
    assert promoted.status_code == 200
    assert promoted.json()["allowed_workspaces"] == ["player", "dm"]

    # Desativa Lyra
    deactivated = await admin_client.patch(
        f"/api/v1/admin/users/{lyra_id}",
        json={"is_active": False},
    )
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False

    # Lyra desativada não consegue logar (403)
    await admin_client.post("/api/v1/auth/logout")
    admin_client.cookies.clear()
    login_blocked = await admin_client.post(
        "/api/v1/auth/login",
        json={"identifier": "lyra", "password": "LyraPassword123!"},
    )
    assert login_blocked.status_code == 403
