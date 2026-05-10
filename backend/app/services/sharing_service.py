from __future__ import annotations

import secrets
from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

import httpx
from fastapi import HTTPException, status
from sqlalchemy import or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.permissions import get_bin_access, require_editor_or_above, require_owner
from app.models.bin import Bin
from app.models.bin_member import BinMember, BinMemberRole, BinMemberStatus
from app.models.chat_message import ChatMessage
from app.models.chat_session import ChatSession
from app.models.notification import Notification, NotificationType
from app.models.session_share import SessionShare
from app.models.user import User


@dataclass(slots=True)
class ClerkUserLookup:
    clerk_user_id: str


def sharing_error(error: str, detail: str, status_code: int, field: str | None = None) -> HTTPException:
    return HTTPException(status_code=status_code, detail={"error": error, "detail": detail, "field": field})


async def lookup_clerk_user_by_email(email: str) -> ClerkUserLookup | None:
    settings = get_settings()
    if not settings.clerk_secret_key:
        return None

    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(
            "https://api.clerk.com/v1/users",
            params={"email_address": [email]},
            headers={"Authorization": f"Bearer {settings.clerk_secret_key}"},
        )
    if response.status_code == 404:
        return None
    response.raise_for_status()
    payload = response.json()
    records = payload if isinstance(payload, list) else payload.get("data", [])
    if not records:
        return None
    clerk_id = records[0].get("id")
    if not clerk_id:
        return None
    return ClerkUserLookup(clerk_user_id=str(clerk_id))


async def _get_membership(db: AsyncSession, membership_id: UUID) -> BinMember:
    result = await db.execute(
        select(BinMember)
        .where(BinMember.id == membership_id)
        .options(selectinload(BinMember.user), selectinload(BinMember.invited_by))
    )
    membership = result.scalar_one_or_none()
    if membership is None:
        raise sharing_error("MEMBERSHIP_NOT_FOUND", "No active membership found for this user", status.HTTP_404_NOT_FOUND)
    return membership


async def invite_member(
    bin_id: UUID,
    inviter_user: User,
    invitee_email: str,
    role: BinMemberRole | str,
    db: AsyncSession,
) -> BinMember:
    access = await get_bin_access(bin_id, inviter_user, db)
    if access.role != "owner":
        raise sharing_error("INVITE_NOT_OWNER", "Only the bin owner can invite members", status.HTTP_403_FORBIDDEN)

    role_value = role.value if isinstance(role, BinMemberRole) else role
    if role_value not in {BinMemberRole.EDITOR.value, BinMemberRole.VIEWER.value}:
        raise sharing_error("ACCESS_DENIED", "Only editor or viewer roles can be invited", status.HTTP_403_FORBIDDEN, "role")

    clerk_user = await lookup_clerk_user_by_email(invitee_email)
    if clerk_user is None:
        raise sharing_error("USER_NOT_FOUND", "No account found with that email.", status.HTTP_404_NOT_FOUND, "invitee_email")

    user_result = await db.execute(select(User).where(User.clerk_user_id == clerk_user.clerk_user_id))
    invitee = user_result.scalar_one_or_none()
    if invitee is None:
        raise sharing_error("USER_NOT_FOUND", "No account found with that email.", status.HTTP_404_NOT_FOUND, "invitee_email")
    if invitee.id == access.bin.user_id:
        raise sharing_error("INVITE_ALREADY_EXISTS", "User already has access or a pending invite", status.HTTP_409_CONFLICT)

    existing_result = await db.execute(
        select(BinMember).where(
            BinMember.bin_id == bin_id,
            BinMember.user_id == invitee.id,
            BinMember.status.in_([BinMemberStatus.ACTIVE, BinMemberStatus.PENDING]),
        )
    )
    if existing_result.scalar_one_or_none() is not None:
        raise sharing_error("INVITE_ALREADY_EXISTS", "User already has access or a pending invite", status.HTTP_409_CONFLICT)

    membership = BinMember(
        bin_id=bin_id,
        user_id=invitee.id,
        invited_by_id=inviter_user.id,
        role=BinMemberRole(role_value),
        status=BinMemberStatus.PENDING,
    )
    db.add(membership)
    await db.flush()
    db.add(
        Notification(
            user_id=invitee.id,
            type=NotificationType.INVITE_RECEIVED,
            title="Bin invite received",
            message=f"You were invited to {access.bin.title}.",
            metadata_={
                "bin_id": str(bin_id),
                "bin_title": access.bin.title,
                "membership_id": str(membership.id),
                "role": role_value,
            },
        )
    )
    await db.commit()
    await db.refresh(membership)
    return await _get_membership(db, membership.id)


async def accept_invite(membership_id: UUID, current_user: User, db: AsyncSession) -> BinMember:
    membership = await _get_membership(db, membership_id)
    if membership.user_id != current_user.id:
        raise sharing_error("ACCESS_DENIED", "Insufficient role for this action", status.HTTP_403_FORBIDDEN)
    if membership.status != BinMemberStatus.PENDING:
        raise sharing_error("INVITE_NOT_PENDING", "This invite has already been accepted or declined", status.HTTP_422_UNPROCESSABLE_ENTITY)

    membership.status = BinMemberStatus.ACTIVE
    membership.accepted_at = datetime.now(UTC)
    db.add(membership)
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.metadata_["membership_id"].astext == str(membership_id))
        .values(read=True)
    )
    await db.commit()
    await db.refresh(membership)
    return await _get_membership(db, membership.id)


async def decline_invite(membership_id: UUID, current_user: User, db: AsyncSession) -> BinMember:
    membership = await _get_membership(db, membership_id)
    if membership.user_id != current_user.id:
        raise sharing_error("ACCESS_DENIED", "Insufficient role for this action", status.HTTP_403_FORBIDDEN)
    if membership.status != BinMemberStatus.PENDING:
        raise sharing_error("INVITE_NOT_PENDING", "This invite has already been accepted or declined", status.HTTP_422_UNPROCESSABLE_ENTITY)

    membership.status = BinMemberStatus.DECLINED
    db.add(membership)
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.metadata_["membership_id"].astext == str(membership_id))
        .values(read=True)
    )
    await db.commit()
    await db.refresh(membership)
    return await _get_membership(db, membership.id)


async def revoke_member(bin_id: UUID, target_user_id: UUID, current_user: User, db: AsyncSession) -> None:
    access = require_owner(await get_bin_access(bin_id, current_user, db))
    result = await db.execute(
        select(BinMember).where(
            BinMember.bin_id == bin_id,
            BinMember.user_id == target_user_id,
            BinMember.status == BinMemberStatus.ACTIVE,
        )
    )
    membership = result.scalar_one_or_none()
    if membership is None:
        raise sharing_error("MEMBERSHIP_NOT_FOUND", "No active membership found for this user", status.HTTP_404_NOT_FOUND)

    now = datetime.now(UTC)
    membership.status = BinMemberStatus.REVOKED
    membership.revoked_at = now
    db.add(membership)

    await db.execute(
        update(ChatSession)
        .where(ChatSession.user_id == target_user_id, ChatSession.last_active_bin_ids.any(bin_id))
        .values(access_revoked=True)
    )
    db.add(
        Notification(
            user_id=target_user_id,
            type=NotificationType.ACCESS_REVOKED,
            title="Bin access revoked",
            message=f"Your access to {access.bin.title} was revoked.",
            metadata_={"bin_id": str(bin_id), "bin_title": access.bin.title},
        )
    )
    await db.commit()


async def toggle_public(bin_id: UUID, is_public: bool, current_user: User, db: AsyncSession) -> Bin:
    access = require_owner(await get_bin_access(bin_id, current_user, db))
    access.bin.is_public = is_public
    db.add(access.bin)
    await db.commit()
    await db.refresh(access.bin)
    return access.bin


async def list_members(bin_id: UUID, current_user: User, db: AsyncSession) -> list[BinMember]:
    require_owner(await get_bin_access(bin_id, current_user, db))
    result = await db.execute(
        select(BinMember)
        .where(BinMember.bin_id == bin_id, BinMember.status.in_([BinMemberStatus.PENDING, BinMemberStatus.ACTIVE]))
        .options(selectinload(BinMember.user), selectinload(BinMember.invited_by))
        .order_by(BinMember.created_at.asc())
    )
    return list(result.scalars().all())


async def create_session_share(session_id: UUID, current_user: User, db: AsyncSession) -> SessionShare:
    result = await db.execute(select(ChatSession).where(ChatSession.id == session_id, ChatSession.user_id == current_user.id))
    session_record = result.scalar_one_or_none()
    if session_record is None:
        raise sharing_error("SESSION_SHARE_INVALID", "Share link is invalid or has expired", status.HTTP_404_NOT_FOUND)

    for bin_id in session_record.last_active_bin_ids:
        require_editor_or_above(await get_bin_access(bin_id, current_user, db))

    share = SessionShare(session_id=session_id, created_by=current_user.id, share_token=secrets.token_urlsafe(48)[:64])
    db.add(share)
    await db.commit()
    await db.refresh(share)
    return share


async def get_session_by_share_token(token: str, db: AsyncSession) -> ChatSession:
    now = datetime.now(UTC)
    result = await db.execute(
        select(SessionShare)
        .where(
            SessionShare.share_token == token,
            SessionShare.is_active.is_(True),
            or_(SessionShare.expires_at.is_(None), SessionShare.expires_at > now),
        )
        .options(selectinload(SessionShare.session).selectinload(ChatSession.messages))
    )
    share = result.scalar_one_or_none()
    if share is None:
        raise sharing_error("SESSION_SHARE_INVALID", "Share link is invalid or has expired", status.HTTP_404_NOT_FOUND)
    return share.session


async def notify_bin_deleted(bin: Bin, member_user_ids: list[UUID], db: AsyncSession) -> None:
    for user_id in member_user_ids:
        db.add(
            Notification(
                user_id=user_id,
                type=NotificationType.BIN_DELETED,
                title="Shared bin deleted",
                message=f"The shared bin {bin.title} was deleted.",
                metadata_={"bin_id": str(bin.id), "bin_title": bin.title},
            )
        )
    await db.flush()


async def list_notifications(current_user: User, db: AsyncSession) -> list[Notification]:
    result = await db.execute(
        select(Notification).where(Notification.user_id == current_user.id).order_by(Notification.created_at.desc())
    )
    return list(result.scalars().all())


async def mark_notification_read(notification_id: UUID, current_user: User, db: AsyncSession) -> Notification:
    result = await db.execute(select(Notification).where(Notification.id == notification_id))
    notification = result.scalar_one_or_none()
    if notification is None:
        raise sharing_error("ACCESS_DENIED", "Insufficient role for this action", status.HTTP_403_FORBIDDEN)
    if notification.user_id != current_user.id:
        raise sharing_error("ACCESS_DENIED", "Insufficient role for this action", status.HTTP_403_FORBIDDEN)
    notification.read = True
    db.add(notification)
    await db.commit()
    await db.refresh(notification)
    return notification


async def mark_all_notifications_read(current_user: User, db: AsyncSession) -> None:
    await db.execute(update(Notification).where(Notification.user_id == current_user.id).values(read=True))
    await db.commit()
