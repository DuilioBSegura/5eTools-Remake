from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class AdminUserCreateRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: EmailStr
    display_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    can_dm: bool = False
    is_admin: bool = False


class AdminUserUpdateRequest(BaseModel):
    display_name: str | None = Field(default=None, min_length=2, max_length=100)
    can_dm: bool | None = None
    is_admin: bool | None = None
    is_active: bool | None = None


class InviteCreateRequest(BaseModel):
    note: str | None = Field(default=None, max_length=160)
    can_dm: bool = False
    is_admin: bool = False
    expires_in_hours: int = Field(default=48, ge=1, le=720)


class InvitePublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    note: str | None
    can_dm: bool
    is_admin: bool
    expires_at: datetime
    used_at: datetime | None
    revoked_at: datetime | None
    created_at: datetime


class InviteCreatedResponse(BaseModel):
    invite: InvitePublic
    raw_token: str
    invite_url: str
