from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.models.item import ItemSourceType


class ContentItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    bin_id: UUID
    source_type: ItemSourceType
    source_name: str
    media_type: str | None
    storage_path: str | None
    raw_text: str | None
    content_hash: str | None
    sha256_checksum: str | None
    file_size_bytes: int | None
    page_count: int | None
    mime_type: str | None
    chunk_count: int
    created_at: datetime
    updated_at: datetime
