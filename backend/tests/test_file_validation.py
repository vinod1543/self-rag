from __future__ import annotations

import io
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.core.file_limits import MAX_FILE_SIZE_BYTES, MAX_FILES_PER_BIN, MAX_PDF_PAGES, MAX_STORAGE_PER_USER
from app.services.file_validation import validate_upload

DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"


class FakeResult:
    def __init__(self, value):
        self.value = value

    def scalar_one(self):
        return self.value

    def scalar_one_or_none(self):
        return self.value


class FakeSession:
    def __init__(self, values: list[object | None]) -> None:
        self.values = values
        self.execute_count = 0

    async def execute(self, _statement):
        value = self.values[self.execute_count]
        self.execute_count += 1
        return FakeResult(value)


def _session(*values: object | None) -> FakeSession:
    return FakeSession(list(values))


async def _validate(
    file_bytes: bytes,
    filename: str,
    *,
    db: FakeSession | None = None,
):
    return await validate_upload(file_bytes, filename, db or _session(0, 0, None), uuid4(), uuid4())


def _error_code(exc: HTTPException) -> str:
    return exc.detail["error"]


def _valid_pdf(page_count: int = 1) -> bytes:
    import fitz  # type: ignore[import-not-found]

    document = fitz.open()
    for _ in range(page_count):
        document.new_page()
    return document.tobytes()


def _valid_docx() -> bytes:
    from docx import Document  # type: ignore[import-not-found]

    buffer = io.BytesIO()
    document = Document()
    document.add_paragraph("valid docx")
    document.save(buffer)
    return buffer.getvalue()


@pytest.mark.asyncio
async def test_valid_pdf_upload_passes_all_checks() -> None:
    file_bytes = _valid_pdf()

    result = await _validate(file_bytes, "valid.pdf")

    assert result.mime_type == "application/pdf"
    assert result.file_size_bytes == len(file_bytes)
    assert result.page_count == 1
    assert len(result.sha256) == 64


@pytest.mark.asyncio
async def test_valid_docx_upload_passes_all_checks() -> None:
    file_bytes = _valid_docx()

    result = await _validate(file_bytes, "valid.docx")

    assert result.mime_type == DOCX_MIME_TYPE
    assert result.file_size_bytes == len(file_bytes)
    assert result.page_count is None


@pytest.mark.asyncio
async def test_valid_txt_upload_passes_all_checks() -> None:
    file_bytes = b"hello validation"

    result = await _validate(file_bytes, "valid.txt")

    assert result.mime_type == "text/plain"
    assert result.file_size_bytes == len(file_bytes)
    assert result.page_count is None


@pytest.mark.asyncio
async def test_file_exceeding_20_mb_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"a" * (MAX_FILE_SIZE_BYTES + 1), "large.txt")

    assert exc_info.value.status_code == 413
    assert _error_code(exc_info.value) == "FILE_TOO_LARGE"


@pytest.mark.asyncio
async def test_empty_file_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"", "empty.txt")

    assert _error_code(exc_info.value) == "FILE_EMPTY"


@pytest.mark.asyncio
async def test_pdf_extension_with_docx_bytes_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(_valid_docx(), "wrong.pdf")

    assert _error_code(exc_info.value) == "FILE_EXTENSION_MISMATCH"


@pytest.mark.asyncio
async def test_corrupted_pdf_with_valid_header_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"%PDF-1.7\nbroken body", "broken.pdf")

    assert _error_code(exc_info.value) == "FILE_CORRUPT"


@pytest.mark.asyncio
async def test_pdf_exceeding_500_pages_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(_valid_pdf(MAX_PDF_PAGES + 1), "too-many-pages.pdf")

    assert _error_code(exc_info.value) == "PDF_TOO_MANY_PAGES"


@pytest.mark.asyncio
async def test_duplicate_file_in_same_bin_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"same text", "same.txt", db=_session(0, 0, uuid4()))

    assert exc_info.value.status_code == 409
    assert _error_code(exc_info.value) == "FILE_DUPLICATE"


@pytest.mark.asyncio
async def test_bin_at_50_file_limit_rejects_new_upload() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"new text", "new.txt", db=_session(MAX_FILES_PER_BIN))

    assert _error_code(exc_info.value) == "BIN_FILE_LIMIT_REACHED"


@pytest.mark.asyncio
async def test_user_at_storage_limit_rejects_new_upload() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"new text", "new.txt", db=_session(0, MAX_STORAGE_PER_USER))

    assert _error_code(exc_info.value) == "STORAGE_LIMIT_REACHED"


@pytest.mark.asyncio
async def test_non_allowed_file_type_is_rejected() -> None:
    with pytest.raises(HTTPException) as exc_info:
        await _validate(b"MZ\x00\x00fake executable", "virus.exe")

    assert _error_code(exc_info.value) == "FILE_TYPE_NOT_ALLOWED"
