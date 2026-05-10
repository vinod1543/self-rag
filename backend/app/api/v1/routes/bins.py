from uuid import UUID
from datetime import datetime

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.auth.dependencies import get_current_user
from app.core.permissions import get_bin_access, require_owner, require_viewer_or_above
from app.core.pipeline_config import get_pipeline_config
from app.db.session import get_db_session
from app.models.bin import Bin
from app.models.bin_member import BinMember, BinMemberStatus
from app.models.ingestion_job import IngestionStatus
from app.models.item import Item, ItemSourceType
from app.models.user import User
from app.services.sharing_service import notify_bin_deleted

router = APIRouter(prefix="/bins", tags=["bins"])


class BinCreateRequest(BaseModel):
    title: str
    description: str | None = None
    vector_namespace: str
    user_id: UUID | None = None


class BinResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    title: str
    description: str | None
    vector_namespace: str
    is_public: bool = False
    current_user_role: str | None = None
    member_count: int = 0
    documents_count: int = 0
    created_at: datetime | None = None


class BinUpdateRequest(BaseModel):
    title: str | None = None
    description: str | None = None


class BinItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    bin_id: UUID
    source_name: str
    source_type: ItemSourceType
    file_size_bytes: int | None
    mime_type: str | None
    page_count: int | None
    ingest_status: IngestionStatus
    created_at: datetime


async def _active_member_count(session: AsyncSession, bin_id: UUID) -> int:
    result = await session.execute(
        select(func.count(BinMember.id)).where(
            BinMember.bin_id == bin_id,
            BinMember.status == BinMemberStatus.ACTIVE,
        )
    )
    if hasattr(result, "scalar_one"):
        try:
            return int(result.scalar_one() or 0)
        except Exception:
            pass
    if hasattr(result, "scalar_one_or_none"):
        return int(result.scalar_one_or_none() or 0)
    return 0


async def _documents_count(session: AsyncSession, bin_id: UUID) -> int:
    result = await session.execute(select(func.count(Item.id)).where(Item.bin_id == bin_id))
    if hasattr(result, "scalar_one"):
        try:
            return int(result.scalar_one() or 0)
        except Exception:
            pass
    if hasattr(result, "scalar_one_or_none"):
        return int(result.scalar_one_or_none() or 0)
    return 0


async def _bin_response(session: AsyncSession, bin_record: Bin, role: str | None) -> BinResponse:
    response = BinResponse.model_validate(bin_record)
    response.current_user_role = role
    response.member_count = await _active_member_count(session, bin_record.id)
    response.documents_count = await _documents_count(session, bin_record.id)
    return response


@router.get(
    "",
    response_model=list[BinResponse],
    summary="List bins",
    description="Lists bins owned by the authenticated user.",
)
async def list_bins(
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> list[BinResponse]:
    result = await session.execute(
        select(Bin, BinMember.role)
        .outerjoin(
            BinMember,
            (BinMember.bin_id == Bin.id)
            & (BinMember.user_id == current_user.id)
            & (BinMember.status == BinMemberStatus.ACTIVE),
        )
        .where(or_(Bin.user_id == current_user.id, BinMember.id.is_not(None)))
        .order_by(Bin.created_at.desc())
    )
    responses: list[BinResponse] = []
    for bin_record, member_role in result.all():
        role = "owner" if bin_record.user_id == current_user.id else member_role.value
        responses.append(await _bin_response(session, bin_record, role))
    return responses


@router.post(
    "",
    response_model=BinResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create bin",
    description="Creates a new bin owned by the authenticated user.",
)
async def create_bin(
    payload: BinCreateRequest,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> BinResponse:
    pipeline_config = get_pipeline_config()
    bin_record = Bin(
        user_id=current_user.id,
        title=payload.title,
        description=payload.description,
        vector_namespace=payload.vector_namespace,
        embedding_provider=pipeline_config.embedding.active_provider,
        embedding_model=pipeline_config.embedding.active_model,
        embedding_dimensions=pipeline_config.embedding.dimensions,
        is_public=False,
    )
    session.add(bin_record)
    await session.commit()
    await session.refresh(bin_record)
    return await _bin_response(session, bin_record, "owner")


@router.get(
    "/{bin_id}",
    response_model=BinResponse,
    summary="Get bin",
    description="Returns a bin owned by the authenticated user.",
)
async def get_bin(
    bin_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> BinResponse:
    access = require_viewer_or_above(await get_bin_access(bin_id, current_user, session))
    return await _bin_response(session, access.bin, access.role)


@router.get(
    "/{bin_id}/items",
    response_model=list[BinItemResponse],
    summary="List bin items",
    description="Lists items uploaded to a bin.",
)
async def list_bin_items(
    bin_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> list[BinItemResponse]:
    require_viewer_or_above(await get_bin_access(bin_id, current_user, session))
    result = await session.execute(
        select(Item)
        .where(Item.bin_id == bin_id)
        .order_by(Item.created_at.desc())
    )
    return [BinItemResponse.model_validate(item) for item in result.scalars().all()]


@router.patch(
    "/{bin_id}",
    response_model=BinResponse,
    summary="Update bin",
    description="Updates a bin owned by the authenticated user.",
)
async def update_bin(
    bin_id: UUID,
    payload: BinUpdateRequest,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> BinResponse:
    access = require_owner(await get_bin_access(bin_id, current_user, session))
    if payload.title is not None:
        access.bin.title = payload.title
    if payload.description is not None:
        access.bin.description = payload.description
    session.add(access.bin)
    await session.commit()
    await session.refresh(access.bin)
    return await _bin_response(session, access.bin, access.role)


@router.delete(
    "/{bin_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete bin",
    description="Deletes a bin owned by the authenticated user.",
)
async def delete_bin(
    bin_id: UUID,
    session: AsyncSession = Depends(get_db_session),
    current_user: User = Depends(get_current_user),
) -> None:
    access = require_owner(await get_bin_access(bin_id, current_user, session))
    member_result = await session.execute(
        select(BinMember.user_id).where(
            BinMember.bin_id == bin_id,
            BinMember.status == BinMemberStatus.ACTIVE,
        )
    )
    member_user_ids = list(member_result.scalars().all())
    await notify_bin_deleted(access.bin, member_user_ids, session)
    await session.delete(access.bin)
    await session.commit()
