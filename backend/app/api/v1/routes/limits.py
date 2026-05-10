from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.file_limits import (
    ALLOWED_MIME_TYPES,
    MAX_FILENAME_LENGTH,
    MAX_FILE_SIZE_BYTES,
    MAX_FILES_PER_BIN,
    MAX_PDF_PAGES,
    MAX_STORAGE_PER_USER,
)

router = APIRouter(prefix="/limits", tags=["limits"])


class LimitsResponse(BaseModel):
    max_file_size_bytes: int
    max_file_size_mb: int
    max_files_per_bin: int
    max_storage_bytes: int
    max_storage_mb: int
    max_pdf_pages: int
    max_filename_length: int
    allowed_extensions: list[str]
    allowed_mime_types: list[str]


@router.get("", response_model=LimitsResponse, summary="Get upload limits")
async def get_limits() -> LimitsResponse:
    return LimitsResponse(
        max_file_size_bytes=MAX_FILE_SIZE_BYTES,
        max_file_size_mb=MAX_FILE_SIZE_BYTES // (1024 * 1024),
        max_files_per_bin=MAX_FILES_PER_BIN,
        max_storage_bytes=MAX_STORAGE_PER_USER,
        max_storage_mb=MAX_STORAGE_PER_USER // (1024 * 1024),
        max_pdf_pages=MAX_PDF_PAGES,
        max_filename_length=MAX_FILENAME_LENGTH,
        allowed_extensions=list(ALLOWED_MIME_TYPES.values()),
        allowed_mime_types=list(ALLOWED_MIME_TYPES.keys()),
    )
