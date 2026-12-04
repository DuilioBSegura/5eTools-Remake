import logging

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.core.security import hash_password
from app.models.user import User

logger = logging.getLogger(__name__)


async def ensure_initial_admin(db: AsyncSession, settings: Settings) -> User | None:
    """Cria o primeiro administrador de forma idempotente se nenhum admin existir no banco."""
    if not (
        settings.initial_admin_username
        and settings.initial_admin_email
        and settings.initial_admin_password
    ):
        return None

    admin_count = (
        await db.execute(select(func.count(User.id)).where(User.is_admin.is_(True)))
    ).scalar_one()
    if admin_count > 0:
        return None

    admin = User(
        username=settings.initial_admin_username.strip().lower(),
        email=settings.initial_admin_email.strip().lower(),
        password_hash=hash_password(settings.initial_admin_password),
        display_name=settings.initial_admin_display_name,
        can_dm=True,
        is_admin=True,
        default_workspace="admin",
        is_active=True,
    )
    db.add(admin)
    await db.commit()
    await db.refresh(admin)
    logger.info("Admin inicial '%s' criado com sucesso.", admin.username)
    return admin
