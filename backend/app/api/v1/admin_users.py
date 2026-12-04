from datetime import timedelta
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import desc, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.deps import require_admin
from app.core.security import (
    generate_opaque_token,
    hash_opaque_token,
    hash_password,
    utc_now,
)
from app.models.user import InviteToken, User, UserSession
from app.schemas.admin import (
    AdminUserCreateRequest,
    AdminUserUpdateRequest,
    InviteCreatedResponse,
    InviteCreateRequest,
    InvitePublic,
)
from app.schemas.auth import UserPublic

router = APIRouter()


@router.get("/users", response_model=list[UserPublic])
async def list_users(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> list[UserPublic]:
    users = (await db.execute(select(User).order_by(desc(User.created_at)))).scalars().all()
    return [UserPublic.model_validate(u) for u in users]


@router.post("/users", response_model=UserPublic, status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: AdminUserCreateRequest,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> UserPublic:
    username = payload.username.strip().lower()
    email = payload.email.strip().lower()

    exists = (
        await db.execute(select(User).where(or_(User.username == username, User.email == email)))
    ).scalar_one_or_none()
    if exists is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Já existe um usuário com este username ou e-mail.",
        )

    default_workspace = "admin" if payload.is_admin else ("dm" if payload.can_dm else "player")
    user = User(
        username=username,
        email=email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name.strip(),
        can_dm=payload.can_dm or payload.is_admin,
        is_admin=payload.is_admin,
        default_workspace=default_workspace,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return UserPublic.model_validate(user)


@router.patch("/users/{user_id}", response_model=UserPublic)
async def update_user(
    user_id: UUID,
    payload: AdminUserUpdateRequest,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> UserPublic:
    target = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if target is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado.",
        )

    if target.id == admin.id:
        if payload.is_admin is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Você não pode remover sua própria permissão de Administrador.",
            )
        if payload.is_active is False:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Você não pode desativar sua própria conta.",
            )

    if payload.display_name is not None:
        target.display_name = payload.display_name.strip()
    if payload.can_dm is not None:
        target.can_dm = payload.can_dm
    if payload.is_admin is not None:
        target.is_admin = payload.is_admin
        if target.is_admin:
            target.can_dm = True
    if payload.is_active is not None:
        target.is_active = payload.is_active
        if not target.is_active:
            await db.execute(
                update(UserSession)
                .where(UserSession.user_id == target.id, UserSession.revoked_at.is_(None))
                .values(revoked_at=utc_now())
            )

    if target.default_workspace not in target.allowed_workspaces:
        target.default_workspace = "player"

    await db.commit()
    await db.refresh(target)
    return UserPublic.model_validate(target)


@router.get("/invites", response_model=list[InvitePublic])
async def list_invites(
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> list[InvitePublic]:
    invites = (
        await db.execute(select(InviteToken).order_by(desc(InviteToken.created_at)).limit(50))
    ).scalars().all()
    return [InvitePublic.model_validate(inv) for inv in invites]


@router.post("/invites", response_model=InviteCreatedResponse, status_code=status.HTTP_201_CREATED)
async def create_invite(
    payload: InviteCreateRequest,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> InviteCreatedResponse:
    raw_token = generate_opaque_token(24)
    invite = InviteToken(
        token_hash=hash_opaque_token(raw_token),
        created_by=admin.id,
        note=payload.note.strip() if payload.note else None,
        can_dm=payload.can_dm or payload.is_admin,
        is_admin=payload.is_admin,
        expires_at=utc_now() + timedelta(hours=payload.expires_in_hours),
    )
    db.add(invite)
    await db.commit()
    await db.refresh(invite)

    invite_url = f"{settings.app_domain.rstrip('/')}/convite/{raw_token}"
    return InviteCreatedResponse(
        invite=InvitePublic.model_validate(invite),
        raw_token=raw_token,
        invite_url=invite_url,
    )


@router.delete("/invites/{invite_id}")
async def revoke_invite(
    invite_id: UUID,
    _admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
) -> dict[str, bool]:
    invite = (
        await db.execute(select(InviteToken).where(InviteToken.id == invite_id))
    ).scalar_one_or_none()
    if invite is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Convite não encontrado.",
        )
    if invite.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Convite já foi utilizado e não pode ser revogado.",
        )
    invite.revoked_at = utc_now()
    await db.commit()
    return {"ok": True}
