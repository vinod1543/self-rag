# File Validation and Limit Enforcement

Status: Implemented
Type: Backend security and integrity
Date: 2026-05-07

## Overview

Uploads are validated synchronously before an item record is created and before an ingestion job is queued. A failed validation returns a structured HTTP error immediately, and the background ingestion worker never receives invalid files.

This feature covers two concerns:

- File corruption checks: byte-based MIME detection, file signature checks, and structural parsing.
- Hard upload limits: file size, files per bin, user storage, PDF page count, and filename length.

## Code Map

| File | Purpose |
| --- | --- |
| `backend/app/core/file_limits.py` | Single source of truth for file limits and allowed file types. |
| `backend/app/services/file_validation.py` | Validation pipeline used by upload ingestion. |
| `backend/app/api/v1/routes/ingestion.py` | Reads upload bytes, calls validation, and queues only validated files. |
| `backend/app/api/v1/routes/limits.py` | Exposes current limits at `GET /api/v1/limits`. |
| `backend/app/models/item.py` | Stores upload metadata on `items`. |
| `backend/app/schemas/document.py` | Defines response fields for content item metadata. |
| `backend/alembic/versions/20260507_0006_add_file_validation_columns_to_items.py` | Adds metadata columns and initial checksum index. |
| `backend/alembic/versions/20260507_0010_add_item_ingest_status_for_dedup.py` | Adds item ingest status and updates the dedup index. |

The project schema uses `items` rather than `content_items`, so the implementation maps the requested content item metadata onto the existing `items` table.

## Validation Order

The upload endpoint reads the file once, then `validate_upload()` runs these checks in fail-fast order:

1. Filename length is at most `MAX_FILENAME_LENGTH`.
2. File is not empty.
3. Actual byte size is at most `MAX_FILE_SIZE_BYTES`.
4. MIME type is detected from file bytes with `python-magic`, with safe fallbacks for PDF, DOCX, and text.
5. Detected MIME type must be allowed.
6. Filename extension must match the detected MIME type.
7. Magic bytes must match formats that have signatures.
8. Existing upload count in the bin must be below `MAX_FILES_PER_BIN`.
9. Existing user upload storage plus the new file must be within `MAX_STORAGE_PER_USER`.
10. File is structurally parsed:
    - PDF: PyMuPDF opens the document and reads the page count.
    - DOCX: python-docx opens the package and parses the document object.
    - TXT: UTF-8 decode is attempted first, then latin-1.
11. PDF page count must be at most `MAX_PDF_PAGES`.
12. SHA256 checksum is computed.
13. Duplicate checksum in the same bin is rejected when the linked ingestion job has not failed.

## Limits

All limits are read from environment variables by `backend/app/core/file_limits.py`.

| Limit | Default | Env Variable |
| --- | ---: | --- |
| Max file size | 20 MB | `MAX_FILE_SIZE_MB` |
| Max files per bin | 50 | `MAX_FILES_PER_BIN` |
| Max storage per user | 500 MB | `MAX_STORAGE_MB` |
| Max PDF pages | 500 | `MAX_PDF_PAGES` |
| Max filename length | 255 | `MAX_FILENAME_LENGTH` |

Allowed MIME types and extensions:

| MIME type | Extension |
| --- | --- |
| `application/pdf` | `.pdf` |
| `text/plain` | `.txt` |
| `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | `.docx` |

## Error Contract

Validation failures raise `HTTPException` with this body shape:

```json
{
  "error": "ERROR_CODE",
  "detail": "Human readable explanation",
  "field": "file"
}
```

Status codes:

- `413`: `FILE_TOO_LARGE`
- `409`: `FILE_DUPLICATE`
- `422`: all other validation failures

Error codes:

| Code | Meaning |
| --- | --- |
| `FILE_NAME_TOO_LONG` | Filename exceeds the configured maximum length. |
| `FILE_EMPTY` | File has zero bytes. |
| `FILE_TOO_LARGE` | File exceeds the configured max file size. |
| `FILE_TYPE_NOT_ALLOWED` | Detected MIME type is not allowed. |
| `FILE_EXTENSION_MISMATCH` | File extension does not match detected MIME type. |
| `FILE_CORRUPT_HEADER` | File signature does not match the detected format. |
| `FILE_CORRUPT` | File header passed, but structural parsing failed. |
| `FILE_ENCODING_INVALID` | Text file could not be decoded. |
| `BIN_FILE_LIMIT_REACHED` | Bin already has the maximum allowed uploads. |
| `STORAGE_LIMIT_REACHED` | User storage quota would be exceeded. |
| `PDF_TOO_MANY_PAGES` | PDF page count exceeds the configured maximum. |
| `FILE_DUPLICATE` | Same SHA256 already exists in the bin with a non-failed ingestion job. |

## Database Changes

The migration adds these nullable columns to `items`:

| Column | Type | Purpose |
| --- | --- | --- |
| `sha256_checksum` | `VARCHAR(64)` | SHA256 hex digest of raw file bytes. |
| `file_size_bytes` | `BIGINT` | Actual uploaded byte count. |
| `page_count` | `INTEGER` | PDF page count; null for TXT and DOCX. |
| `mime_type` | `VARCHAR(128)` | Server-detected MIME type. |
| `ingest_status` | `ingestion_status` | Latest ingestion status for the item. |

It also creates:

```sql
CREATE UNIQUE INDEX uq_content_items_bin_sha256
  ON items (bin_id, sha256_checksum)
  WHERE ingest_status != 'failed';
```

Duplicate validation checks item ingestion status so failed uploads can be retried without blocking on the index.

## Limits Endpoint

`GET /api/v1/limits` is unauthenticated and returns the active server limits.

## Dependency Notes

`python-magic` is used for MIME detection and requires the native `libmagic` library:

```bash
# Linux / WSL / Docker
apt-get install libmagic1

# macOS
brew install libmagic
```

Install Python dependencies after pulling this change:

```bash
cd backend
uv sync
```

## Local Verification

Run focused tests:

```bash
cd backend
uv run pytest tests/test_file_validation.py -v
```

Run the full backend suite:

```bash
make test
```
