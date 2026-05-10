from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import get_current_user
from app.db.session import get_db_session
from app.models.user import User
from app.schemas.sharing import NotificationResponse
from app.services.sharing_service import list_notifications, mark_all_notifications_read, mark_notification_read

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationResponse])
async def list_notifications_route(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> list[NotificationResponse]:
    notifications = await list_notifications(current_user, session)
    return [NotificationResponse.model_validate(item) for item in notifications]


@router.patch("/read-all", status_code=status.HTTP_204_NO_CONTENT)
async def mark_all_read_route(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> None:
    await mark_all_notifications_read(current_user, session)


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
async def mark_read_route(
    notification_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> NotificationResponse:
    notification = await mark_notification_read(notification_id, current_user, session)
    return NotificationResponse.model_validate(notification)
