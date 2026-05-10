from __future__ import annotations

import hashlib
import io
import zipfile
from dataclasses import dataclass
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.file_limits import (
    ALLOWED_MIME_TYPES,
    MAGIC_BYTES,
    MAX_FILENAME_LENGTH,
    MAX_FILE_SIZE_BYTES,
    MAX_FILES_PER_BIN,
    MAX_PDF_PAGES,
    MAX_STORAGE_PER_USER,
)
from app.models.ingestion_job import IngestionStatus
from app.models.item import Item, ItemSourceType

DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


@dataclass(frozen=True, slots=True)
class FileValidationResult:
    mime_type: str
    sha256: str
    file_size_bytes: int
    page_count: int | None


def _validation_error(error: str, detail: str, *, status_code: int = status.HTTP_422_UNPROCESSABLE_ENTITY) -> HTTPException:
    return HTTPException(
        status_code=status_code,
        detail={
            "error": error,
            "detail": detail,
            "field": "file",
        },
    )


def _detect_mime_type(file_bytes: bytes) -> str:
    detected: str | None = None
    try:
        import magic  # type: ignore[import-not-found]

        detected = magic.from_buffer(file_bytes[:2048], mime=True)
    except ImportError:
        detected = None

    if detected and detected.startswith("text/"):
        return "text/plain"
    if detected == DOCX_MIME_TYPE:
        return DOCX_MIME_TYPE
    if detected == "application/pdf":
        return "application/pdf"

    if file_bytes.startswith(MAGIC_BYTES["application/pdf"]):
        return "application/pdf"
    if file_bytes.startswith(MAGIC_BYTES[DOCX_MIME_TYPE]) and _looks_like_docx(file_bytes):
        return DOCX_MIME_TYPE
    if _looks_like_text(file_bytes):
        return "text/plain"

    return detected or "application/octet-stream"


def _looks_like_docx(file_bytes: bytes) -> bool:
    try:
        with zipfile.ZipFile(io.BytesIO(file_bytes)) as archive:
            names = set(archive.namelist())
    except zipfile.BadZipFile:
        return False
    return "[Content_Types].xml" in names and any(name.startswith("word/") for name in names)


def _looks_like_text(file_bytes: bytes) -> bool:
    try:
        file_bytes.decode("utf-8")
    except UnicodeDecodeError:
        try:
            file_bytes.decode("latin-1")
        except UnicodeDecodeError:
            return False
    return b"\x00" not in file_bytes[:2048]


def _validate_extension(filename: str, mime_type: str) -> None:
    expected_extension = ALLOWED_MIME_TYPES[mime_type]
    actual_extension = Path(filename).suffix.lower()
    if actual_extension != expected_extension:
        raise _validation_error(
            "FILE_EXTENSION_MISMATCH",
            f"File extension must be {expected_extension} for detected MIME type {mime_type}.",
        )


def _validate_magic_bytes(file_bytes: bytes, mime_type: str) -> None:
    expected_magic = MAGIC_BYTES.get(mime_type)
    if expected_magic is not None and not file_bytes.startswith(expected_magic):
        raise _validation_error(
            "FILE_CORRUPT_HEADER",
            "File signature does not match the detected file type.",
        )


def _parse_pdf(file_bytes: bytes) -> int:
    try:
        import fitz  # type: ignore[import-not-found]

        with fitz.open(stream=file_bytes, filetype="pdf") as document:
            page_count = document.page_count
            if page_count:
                document.load_page(0)
            return page_count
    except Exception as exc:
        raise _validation_error("FILE_CORRUPT", "PDF file appears to be corrupt or unreadable.") from exc


def _parse_docx(file_bytes: bytes) -> None:
    try:
        from docx import Document  # type: ignore[import-not-found]

        document = Document(io.BytesIO(file_bytes))
        _ = len(document.paragraphs)
    except Exception as exc:
        raise _validation_error("FILE_CORRUPT", "DOCX file appears to be corrupt or unreadable.") from exc


def _parse_text(file_bytes: bytes) -> None:
    try:
        file_bytes.decode("utf-8")
        return
    except UnicodeDecodeError:
        pass

    try:
        file_bytes.decode("latin-1")
    except UnicodeDecodeError as exc:
        raise _validation_error("FILE_ENCODING_INVALID", "Text file must be valid UTF-8 or latin-1.") from exc


async def _scalar_int(session: AsyncSession, statement) -> int:
    result = await session.execute(statement)
    value = result.scalar_one()
    return int(value or 0)


async def validate_upload(
    file_bytes: bytes,
    filename: str,
    db: AsyncSession,
    bin_id: UUID,
    user_id: UUID,
) -> FileValidationResult:
    if len(filename) > MAX_FILENAME_LENGTH:
        raise _validation_error(
            "FILE_NAME_TOO_LONG",
            f"Filename exceeds the maximum length of {MAX_FILENAME_LENGTH} characters.",
        )

    file_size_bytes = len(file_bytes)
    if file_size_bytes == 0:
        raise _validation_error("FILE_EMPTY", "Uploaded file is empty.")
    if file_size_bytes > MAX_FILE_SIZE_BYTES:
        raise _validation_error(
            "FILE_TOO_LARGE",
            f"Uploaded file exceeds the maximum size of {MAX_FILE_SIZE_BYTES} bytes.",
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
        )

    mime_type = _detect_mime_type(file_bytes)
    if mime_type not in ALLOWED_MIME_TYPES:
        raise _validation_error(
            "FILE_TYPE_NOT_ALLOWED",
            "Only PDF, TXT, and DOCX uploads are supported.",
        )

    _validate_extension(filename, mime_type)
    _validate_magic_bytes(file_bytes, mime_type)

    file_count = await _scalar_int(
        db,
        select(func.count(Item.id)).where(Item.bin_id == bin_id, Item.source_type == ItemSourceType.UPLOAD),
    )
    if file_count >= MAX_FILES_PER_BIN:
        raise _validation_error(
            "BIN_FILE_LIMIT_REACHED",
            f"This bin already has the maximum allowed {MAX_FILES_PER_BIN} files.",
        )

    used_storage_bytes = await _scalar_int(
        db,
        select(func.coalesce(func.sum(Item.file_size_bytes), 0)).where(
            Item.user_id == user_id,
            Item.source_type == ItemSourceType.UPLOAD,
        ),
    )
    if used_storage_bytes + file_size_bytes > MAX_STORAGE_PER_USER:
        raise _validation_error(
            "STORAGE_LIMIT_REACHED",
            f"Uploading this file would exceed the user storage limit of {MAX_STORAGE_PER_USER} bytes.",
        )

    page_count: int | None = None
    if mime_type == "application/pdf":
        page_count = _parse_pdf(file_bytes)
    elif mime_type == DOCX_MIME_TYPE:
        _parse_docx(file_bytes)
    elif mime_type == "text/plain":
        _parse_text(file_bytes)

    if page_count is not None and page_count > MAX_PDF_PAGES:
        raise _validation_error(
            "PDF_TOO_MANY_PAGES",
            f"PDF exceeds the maximum allowed {MAX_PDF_PAGES} pages.",
        )

    checksum = hashlib.sha256(file_bytes).hexdigest()
    duplicate_result = await db.execute(
        select(Item.id)
        .where(
            Item.bin_id == bin_id,
            Item.sha256_checksum == checksum,
            Item.ingest_status != IngestionStatus.FAILED,
        )
        .limit(1)
    )
    if duplicate_result.scalar_one_or_none() is not None:
        raise _validation_error(
            "FILE_DUPLICATE",
            "This file has already been uploaded to the selected bin.",
            status_code=status.HTTP_409_CONFLICT,
        )

    return FileValidationResult(
        mime_type=mime_type,
        sha256=checksum,
        file_size_bytes=file_size_bytes,
        page_count=page_count,
    )
