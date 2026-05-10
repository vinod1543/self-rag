from __future__ import annotations

import os


def _read_int_env(name: str, default: int) -> int:
    raw_value = os.getenv(name)
    if raw_value is None:
        return default
    try:
        return int(raw_value)
    except ValueError:
        return default


MAX_FILE_SIZE_BYTES = _read_int_env("MAX_FILE_SIZE_MB", 20) * 1024 * 1024
MAX_FILES_PER_BIN = _read_int_env("MAX_FILES_PER_BIN", 50)
MAX_STORAGE_PER_USER = _read_int_env("MAX_STORAGE_MB", 500) * 1024 * 1024
MAX_PDF_PAGES = _read_int_env("MAX_PDF_PAGES", 500)
MAX_FILENAME_LENGTH = _read_int_env("MAX_FILENAME_LENGTH", 255)

ALLOWED_MIME_TYPES = {
    "application/pdf": ".pdf",
    "text/plain": ".txt",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
}

MAGIC_BYTES = {
    "application/pdf": b"%PDF",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": b"PK\x03\x04",
}
