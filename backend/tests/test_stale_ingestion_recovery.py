from __future__ import annotations

from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest
from sqlalchemy import Select, Update

from app.models.ingestion_job import IngestionJob, IngestionStatus
from app.services.ingestion.service import requeue_stale_running_jobs


class _FakeScalars:
    def __init__(self, rows: list[IngestionJob]) -> None:
        self._rows = rows

    def all(self) -> list[IngestionJob]:
        return list(self._rows)


class _FakeSelectResult:
    def __init__(self, rows: list[IngestionJob]) -> None:
        self._rows = rows

    def scalars(self) -> _FakeScalars:
        return _FakeScalars(self._rows)


class _FakeSession:
    """Simulates DB: first execute is SELECT returning `select_jobs`; UPDATEs adjust item_status."""

    def __init__(self, select_jobs: list[IngestionJob], item_status: dict[object, IngestionStatus]) -> None:
        self._select_jobs = select_jobs
        self._item_status = item_status
        self.committed = False

    async def execute(self, stmt: object) -> _FakeSelectResult | None:
        if isinstance(stmt, Select):
            return _FakeSelectResult(list(self._select_jobs))
        if isinstance(stmt, Update):
            item_id = _extract_uuid_eq(stmt.whereclause, "id")
            status = _extract_set_ingest_status(stmt)
            if item_id is not None and status is not None:
                self._item_status[item_id] = status
            return None
        raise AssertionError(f"unexpected statement type: {type(stmt)}")

    async def commit(self) -> None:
        self.committed = True


def _extract_uuid_eq(whereclause: object, column_name: str) -> object | None:
    if whereclause is None:
        return None
    op = getattr(whereclause, "operator", None)
    if op is not None and getattr(op, "__name__", "") == "and_":
        for clause in getattr(whereclause, "clauses", ()) or ():
            found = _extract_uuid_eq(clause, column_name)
            if found is not None:
                return found
        return None
    left = getattr(whereclause, "left", None)
    right = getattr(whereclause, "right", None)
    if getattr(left, "name", None) == column_name:
        return getattr(right, "value", None)
    return None


def _coerce_bound_value(value: object) -> object:
    if isinstance(value, IngestionStatus):
        return value
    inner = getattr(value, "value", None)
    if isinstance(inner, IngestionStatus):
        return inner
    return value


def _extract_set_ingest_status(stmt: Update) -> IngestionStatus | None:
    values = getattr(stmt, "_values", None)
    if not values:
        return None
    if hasattr(values, "items"):
        for col, value in values.items():
            if getattr(col, "name", None) == "ingest_status":
                coerced = _coerce_bound_value(value)
                return coerced if isinstance(coerced, IngestionStatus) else None
        return None
    return None


@pytest.mark.asyncio
async def test_requeue_stale_running_jobs_requeues_old_running() -> None:
    now = datetime.now(UTC)
    old_start = now - timedelta(hours=1)
    item_id = uuid4()
    user_id = uuid4()
    bin_id = uuid4()
    job = IngestionJob(
        id=uuid4(),
        user_id=user_id,
        bin_id=bin_id,
        item_id=item_id,
        source_name="f.txt",
        status=IngestionStatus.RUNNING,
        attempt_count=1,
        max_attempts=3,
        last_error=None,
        queued_at=old_start,
        next_attempt_at=old_start,
        started_at=old_start,
        completed_at=None,
        updated_at=old_start,
    )
    item_status: dict[object, IngestionStatus] = {item_id: IngestionStatus.RUNNING}
    session = _FakeSession([job], item_status)

    count = await requeue_stale_running_jobs(session, stale_before=now)

    assert count == 1
    assert job.status == IngestionStatus.QUEUED
    assert job.last_error == "Recovered stale RUNNING job after restart"
    assert item_status[item_id] == IngestionStatus.QUEUED
    assert session.committed is True


@pytest.mark.asyncio
async def test_requeue_stale_running_jobs_skips_recent_running() -> None:
    """DB would return no rows for a RUNNING job still inside the stale window; job row unchanged."""
    now = datetime.now(UTC)
    recent_start = now - timedelta(seconds=30)
    item_id = uuid4()
    job = IngestionJob(
        id=uuid4(),
        user_id=uuid4(),
        bin_id=uuid4(),
        item_id=item_id,
        source_name="f.txt",
        status=IngestionStatus.RUNNING,
        attempt_count=1,
        max_attempts=3,
        last_error=None,
        queued_at=recent_start,
        next_attempt_at=recent_start,
        started_at=recent_start,
        completed_at=None,
        updated_at=recent_start,
    )
    item_status = {item_id: IngestionStatus.RUNNING}
    session = _FakeSession([], item_status)

    cutoff = now - timedelta(minutes=10)
    count = await requeue_stale_running_jobs(session, stale_before=cutoff)

    assert count == 0
    assert job.status == IngestionStatus.RUNNING
    assert item_status[item_id] == IngestionStatus.RUNNING
    assert session.committed is False


@pytest.mark.asyncio
async def test_requeue_stale_running_jobs_fails_when_max_attempts_reached() -> None:
    now = datetime.now(UTC)
    old_start = now - timedelta(hours=1)
    item_id = uuid4()
    job = IngestionJob(
        id=uuid4(),
        user_id=uuid4(),
        bin_id=uuid4(),
        item_id=item_id,
        source_name="f.txt",
        status=IngestionStatus.RUNNING,
        attempt_count=3,
        max_attempts=3,
        last_error=None,
        queued_at=old_start,
        next_attempt_at=old_start,
        started_at=old_start,
        completed_at=None,
        updated_at=old_start,
    )
    item_status = {item_id: IngestionStatus.RUNNING}
    session = _FakeSession([job], item_status)

    count = await requeue_stale_running_jobs(session, stale_before=now)

    assert count == 1
    assert job.status == IngestionStatus.FAILED
    assert "max attempts" in (job.last_error or "").lower()
    assert item_status[item_id] == IngestionStatus.FAILED
    assert session.committed is True
