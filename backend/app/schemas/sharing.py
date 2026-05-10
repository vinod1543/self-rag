from __future__ import annotations

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, computed_field

from app.core.config import get_settings
from app.models.bin_member import BinMemberRole, BinMemberStatus
from app.models.notification import NotificationType


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str | None = None
    name: str | None = None


class BinMemberResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    bin_id: UUID
    user_id: UUID
    role: BinMemberRole
    status: BinMemberStatus
    created_at: datetime
    accepted_at: datetime | None
    invited_by: UserSummary | None = None
    user: UserSummary


class InviteRequest(BaseModel):
    invitee_email: str
    role: Literal["editor", "viewer"]


class TogglePublicRequest(BaseModel):
    is_public: bool


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    type: NotificationType
    title: str
    message: str
    read: bool
    metadata: dict[str, Any] | None = Field(validation_alias="metadata_")
    created_at: datetime


class SessionShareResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    session_id: UUID
    share_token: str
    is_active: bool
    created_at: datetime
    expires_at: datetime | None

    @computed_field
    @property
    def share_url(self) -> str:
        return f"{get_settings().api_base_url.rstrip('/')}/api/v1/shared/{self.share_token}"
