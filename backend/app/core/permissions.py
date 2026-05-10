from __future__ import annotations

from dataclasses import dataclass
from typing import Literal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.bin import Bin
from app.models.bin_member import BinMember, BinMemberRole, BinMemberStatus
from app.models.user import User

AccessRole = Literal["owner", "editor", "viewer"]


@dataclass(slots=True)
class BinAccessContext:
    bin: Bin
    role: AccessRole
    membership: BinMember | None


def access_error(error: str, detail: str, status_code: int = status.HTTP_403_FORBIDDEN, field: str | None = None) -> HTTPException:
    return HTTPException(status_code=status_code, detail={"error": error, "detail": detail, "field": field})


async def get_bin_access(bin_id: UUID, current_user: User, db: AsyncSession) -> BinAccessContext:
    result = await db.execute(select(Bin).where(Bin.id == bin_id))
    bin_record = result.scalar_one_or_none()
    if bin_record is None:
        raise access_error("BIN_NOT_FOUND", "Bin does not exist", status.HTTP_404_NOT_FOUND)

    if bin_record.user_id == current_user.id:
        return BinAccessContext(bin=bin_record, role="owner", membership=None)

    membership_result = await db.execute(
        select(BinMember).where(
            BinMember.bin_id == bin_id,
            BinMember.user_id == current_user.id,
            BinMember.status == BinMemberStatus.ACTIVE,
        )
    )
    membership = membership_result.scalar_one_or_none()
    if membership is not None:
        role = membership.role.value
        if role in {"owner", "editor", "viewer"}:
            return BinAccessContext(bin=bin_record, role=role, membership=membership)  # type: ignore[arg-type]

    if bin_record.is_public:
        return BinAccessContext(bin=bin_record, role="viewer", membership=None)

    raise access_error("ACCESS_DENIED", "Insufficient role for this action")


def require_owner(access: BinAccessContext) -> BinAccessContext:
    if access.role != BinMemberRole.OWNER.value:
        raise access_error("ACCESS_DENIED", "Insufficient role for this action")
    return access


def require_editor_or_above(access: BinAccessContext) -> BinAccessContext:
    if access.role not in {BinMemberRole.OWNER.value, BinMemberRole.EDITOR.value}:
        raise access_error("ACCESS_DENIED", "Insufficient role for this action")
    return access


def require_viewer_or_above(access: BinAccessContext) -> BinAccessContext:
    if access.role not in {BinMemberRole.OWNER.value, BinMemberRole.EDITOR.value, BinMemberRole.VIEWER.value}:
        raise access_error("ACCESS_DENIED", "Insufficient role for this action")
    return access
