from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import get_current_user
from app.db.session import get_db_session
from app.models.chat_message import MessageRole, RetrievalMode
from app.models.user import User
from app.schemas.sharing import BinMemberResponse, InviteRequest, SessionShareResponse, TogglePublicRequest
from app.services.sharing_service import (
    accept_invite,
    create_session_share,
    decline_invite,
    get_session_by_share_token,
    invite_member,
    list_members,
    revoke_member,
    toggle_public,
)

members_router = APIRouter(prefix="/bins/{bin_id}/members", tags=["sharing"])
session_share_router = APIRouter(tags=["session-sharing"])


class PublicBinResponse(BaseModel):
    id: UUID
    is_public: bool


class SharedMessageResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    session_id: UUID
    user_id: UUID
    role: MessageRole
    content: str
    bin_ids_used: list[UUID]
    retrieval_mode: RetrievalMode | None
    citations: dict | list[dict]
    provider_metadata: dict
    prompt_versions: dict[str, str]


class SharedSessionResponse(BaseModel):
    id: UUID
    title: str
    messages: list[SharedMessageResponse]


@members_router.post("", response_model=BinMemberResponse, status_code=status.HTTP_201_CREATED)
async def invite_member_route(
    bin_id: UUID,
    payload: InviteRequest,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> BinMemberResponse:
    membership = await invite_member(bin_id, current_user, payload.invitee_email, payload.role, session)
    return BinMemberResponse.model_validate(membership)


@members_router.get("", response_model=list[BinMemberResponse])
async def list_members_route(
    bin_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> list[BinMemberResponse]:
    memberships = await list_members(bin_id, current_user, session)
    return [BinMemberResponse.model_validate(item) for item in memberships]


@members_router.delete("/{member_user_id}", status_code=status.HTTP_204_NO_CONTENT)
async def revoke_member_route(
    bin_id: UUID,
    member_user_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> None:
    await revoke_member(bin_id, member_user_id, current_user, session)


@members_router.patch("/invites/{membership_id}/accept", response_model=BinMemberResponse)
async def accept_invite_route(
    membership_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> BinMemberResponse:
    membership = await accept_invite(membership_id, current_user, session)
    return BinMemberResponse.model_validate(membership)


@members_router.patch("/invites/{membership_id}/decline", response_model=BinMemberResponse)
async def decline_invite_route(
    membership_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> BinMemberResponse:
    membership = await decline_invite(membership_id, current_user, session)
    return BinMemberResponse.model_validate(membership)


@members_router.patch("/public", response_model=PublicBinResponse)
async def toggle_public_route(
    bin_id: UUID,
    payload: TogglePublicRequest,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> PublicBinResponse:
    bin_record = await toggle_public(bin_id, payload.is_public, current_user, session)
    return PublicBinResponse(id=bin_record.id, is_public=bin_record.is_public)


@session_share_router.post("/sessions/{session_id}/share", response_model=SessionShareResponse, status_code=status.HTTP_201_CREATED)
async def create_session_share_route(
    session_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> SessionShareResponse:
    share = await create_session_share(session_id, current_user, session)
    return SessionShareResponse.model_validate(share)


@session_share_router.get("/shared/{token}", response_model=SharedSessionResponse)
async def get_shared_session_route(
    token: str,
    session: AsyncSession = Depends(get_db_session),
) -> SharedSessionResponse:
    session_record = await get_session_by_share_token(token, session)
    messages = sorted(session_record.messages, key=lambda item: item.created_at)
    return SharedSessionResponse(
        id=session_record.id,
        title=session_record.title,
        messages=[SharedMessageResponse.model_validate(item) for item in messages],
    )
