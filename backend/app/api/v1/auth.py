from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import (
    clear_auth_cookies,
    create_access_token,
    ensure_utc,
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    set_auth_cookies,
    utc_now,
    verify_password,
)
from app.models.user import InviteToken, User, UserSession
from app.schemas.auth import (
    AcceptInviteRequest,
    AuthResponse,
    InvitePreviewResponse,
    LoginRequest,
    UserPublic,
    WorkspaceUpdateRequest,
)

router = APIRouter()


async def _issue_session_cookies(
    db: AsyncSession,
    user: User,
    request: Request,
    response: Response,
    settings: Settings,
) -> None:
    raw_refresh = generate_opaque_token(32)
    session = UserSession(
        user_id=user.id,
        refresh_token_hash=hash_opaque_token(raw_refresh),
        user_agent=(request.headers.get("user-agent") or "")[:255] or None,
        ip_address=request.client.host if request.client else None,
        expires_at=utc_now() + timedelta(days=settings.refresh_token_expire_days),
    )
    db.add(session)
    await db.commit()

    access_token = create_access_token(user.id, settings)
    set_auth_cookies(response, access_token, raw_refresh, settings)


@router.post("/login", response_model=AuthResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    identifier = payload.identifier.strip().lower()
    user = (
        await db.execute(
            select(User).where(or_(User.username == identifier, User.email == identifier))
        )
    ).scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuário/e-mail ou senha inválidos.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Esta conta foi desativada pelo administrador.",
        )

    await _issue_session_cookies(db, user, request, response, settings)
    return AuthResponse(user=UserPublic.model_validate(user))


@router.post("/refresh", response_model=AuthResponse)
async def refresh_session(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    raw_refresh = request.cookies.get(settings.refresh_cookie_name)
    if not raw_refresh:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de renovação ausente.",
        )

    token_hash = hash_opaque_token(raw_refresh)
    session = (
        await db.execute(select(UserSession).where(UserSession.refresh_token_hash == token_hash))
    ).scalar_one_or_none()

    if (
        session is None
        or session.revoked_at is not None
        or ensure_utc(session.expires_at) <= utc_now()
    ):
        clear_auth_cookies(response, settings)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sessão expirada ou revogada. Faça login novamente.",
        )

    user = (await db.execute(select(User).where(User.id == session.user_id))).scalar_one_or_none()
    if user is None or not user.is_active:
        clear_auth_cookies(response, settings)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Conta inativa.",
        )

    session.revoked_at = utc_now()
    await _issue_session_cookies(db, user, request, response, settings)
    return AuthResponse(user=UserPublic.model_validate(user))


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> dict[str, bool]:
    raw_refresh = request.cookies.get(settings.refresh_cookie_name)
    if raw_refresh:
        token_hash = hash_opaque_token(raw_refresh)
        session = (
            await db.execute(
                select(UserSession).where(UserSession.refresh_token_hash == token_hash)
            )
        ).scalar_one_or_none()
        if session and session.revoked_at is None:
            session.revoked_at = utc_now()
            await db.commit()

    clear_auth_cookies(response, settings)
    return {"ok": True}


@router.get("/me", response_model=AuthResponse)
async def get_me(user: User = Depends(get_current_user)) -> AuthResponse:
    return AuthResponse(user=UserPublic.model_validate(user))


@router.patch("/me/workspace", response_model=AuthResponse)
async def update_workspace(
    payload: WorkspaceUpdateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> AuthResponse:
    if payload.workspace not in user.allowed_workspaces:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Você não tem permissão para alternar para o modo '{payload.workspace}'.",
        )
    user.default_workspace = payload.workspace
    await db.commit()
    await db.refresh(user)
    return AuthResponse(user=UserPublic.model_validate(user))


async def _get_valid_invite(db: AsyncSession, raw_token: str) -> InviteToken:
    token_hash = hash_opaque_token(raw_token)
    invite = (
        await db.execute(select(InviteToken).where(InviteToken.token_hash == token_hash))
    ).scalar_one_or_none()
    if (
        invite is None
        or invite.used_at is not None
        or invite.revoked_at is not None
        or ensure_utc(invite.expires_at) <= utc_now()
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Convite inválido, revogado ou expirado.",
        )
    return invite


@router.get("/invites/{raw_token}", response_model=InvitePreviewResponse)
async def preview_invite(
    raw_token: str,
    db: AsyncSession = Depends(get_db),
) -> InvitePreviewResponse:
    invite = await _get_valid_invite(db, raw_token)
    return InvitePreviewResponse(
        valid=True,
        can_dm=invite.can_dm,
        is_admin=invite.is_admin,
        note=invite.note,
        expires_at=invite.expires_at,
    )


@router.post("/accept-invite", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
async def accept_invite(
    payload: AcceptInviteRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    invite = await _get_valid_invite(db, payload.token)

    username = payload.username.strip().lower()
    email = payload.email.strip().lower()

    existing = (
        await db.execute(select(User).where(or_(User.username == username, User.email == email)))
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe uma conta com este username ou e-mail.",
        )

    default_workspace = "admin" if invite.is_admin else ("dm" if invite.can_dm else "player")
    user = User(
        username=username,
        email=email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name.strip(),
        can_dm=invite.can_dm or invite.is_admin,
        is_admin=invite.is_admin,
        default_workspace=default_workspace,
        is_active=True,
    )
    db.add(user)
    await db.flush()

    invite.used_at = utc_now()
    invite.used_by = user.id
    await db.flush()

    await _issue_session_cookies(db, user, request, response, settings)
    await db.refresh(user)
    return AuthResponse(user=UserPublic.model_validate(user))
