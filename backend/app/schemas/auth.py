from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

WorkspaceMode = Literal["player", "dm", "admin"]


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=2, max_length=255, description="Username ou e-mail")
    password: str = Field(min_length=6, max_length=128)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    username: str
    email: str
    display_name: str
    avatar_path: str | None = None
    can_dm: bool
    is_admin: bool
    default_workspace: WorkspaceMode
    allowed_workspaces: list[WorkspaceMode]
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    user: UserPublic


class WorkspaceUpdateRequest(BaseModel):
    workspace: WorkspaceMode


class InvitePreviewResponse(BaseModel):
    valid: bool
    can_dm: bool
    is_admin: bool
    note: str | None = None
    expires_at: datetime


class AcceptInviteRequest(BaseModel):
    token: str = Field(min_length=16, max_length=256)
    username: str = Field(min_length=3, max_length=50, pattern=r"^[a-zA-Z0-9_.-]+$")
    email: EmailStr
    display_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)
