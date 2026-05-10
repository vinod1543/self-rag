from __future__ import annotations

from dataclasses import dataclass
from uuid import uuid4

import pytest
from fastapi import HTTPException

from app.core.permissions import BinAccessContext, get_bin_access
from app.models.bin import Bin
from app.models.bin_member import BinMember, BinMemberRole, BinMemberStatus
from app.models.user import User
from app.services import sharing_service


@dataclass
class _ScalarResult:
    value: object | None

    def scalar_one_or_none(self):
        return self.value

    def scalar_one(self):
        if self.value is None:
            raise RuntimeError("no row found")
        return self.value

    def scalars(self):
        return self

    def all(self):
        return list(self.value or [])


class FakeSession:
    def __init__(self, *, bins: list[Bin] | None = None, members: list[BinMember] | None = None, users: list[User] | None = None) -> None:
        self.bins = {bin_record.id: bin_record for bin_record in bins or []}
        self.members = list(members or [])
        self.users = {user.id: user for user in users or []}
        self.users_by_clerk_id = {user.clerk_user_id: user for user in users or []}

    async def execute(self, statement):
        entity = statement.column_descriptions[0].get("entity")
        if entity is Bin:
            bin_id = _extract_filter_value(statement, "id")
            return _ScalarResult(self.bins.get(bin_id))

        if entity is BinMember:
            bin_id = _extract_filter_value(statement, "bin_id")
            user_id = _extract_filter_value(statement, "user_id")
            status_value = _extract_filter_value(statement, "status")
            status_in = _extract_filter_values(statement, "status")

            matches = []
            for member in self.members:
                if bin_id is not None and member.bin_id != bin_id:
                    continue
                if user_id is not None and member.user_id != user_id:
                    continue
                if status_value is not None and member.status != status_value:
                    continue
                if status_in is not None and member.status not in status_in:
                    continue
                matches.append(member)

            return _ScalarResult(matches[0] if matches else None)

        if entity is User:
            clerk_user_id = _extract_filter_value(statement, "clerk_user_id")
            if clerk_user_id is not None:
                return _ScalarResult(self.users_by_clerk_id.get(clerk_user_id))
            user_id = _extract_filter_value(statement, "id")
            return _ScalarResult(self.users.get(user_id))

        return _ScalarResult(None)


def _extract_filter_value(statement, column_name: str):
    for criterion in statement._where_criteria:  # noqa: SLF001
        left = getattr(criterion, "left", None)
        right = getattr(criterion, "right", None)
        if getattr(left, "name", None) != column_name:
            continue
        value = getattr(right, "value", None)
        if not isinstance(value, (list, tuple, set)):
            return value
    return None


def _extract_filter_values(statement, column_name: str):
    for criterion in statement._where_criteria:  # noqa: SLF001
        left = getattr(criterion, "left", None)
        right = getattr(criterion, "right", None)
        if getattr(left, "name", None) != column_name:
            continue
        value = getattr(right, "value", None)
        if isinstance(value, (list, tuple, set)):
            return set(value)
    return None


@pytest.mark.asyncio
async def test_get_bin_access_owner() -> None:
    owner = User(id=uuid4(), clerk_user_id="owner_1", email="owner@example.com")
    bin_record = Bin(id=uuid4(), user_id=owner.id, title="Bin", description=None, vector_namespace="ns")
    session = FakeSession(bins=[bin_record])

    access = await get_bin_access(bin_record.id, owner, session)  # type: ignore[arg-type]

    assert access.role == "owner"
    assert access.bin.id == bin_record.id


@pytest.mark.asyncio
async def test_get_bin_access_editor_member() -> None:
    owner = User(id=uuid4(), clerk_user_id="owner_2", email="owner2@example.com")
    editor = User(id=uuid4(), clerk_user_id="editor_1", email="editor@example.com")
    bin_record = Bin(id=uuid4(), user_id=owner.id, title="Bin", description=None, vector_namespace="ns")
    member = BinMember(
        id=uuid4(),
        bin_id=bin_record.id,
        user_id=editor.id,
        invited_by_id=owner.id,
        role=BinMemberRole.EDITOR,
        status=BinMemberStatus.ACTIVE,
    )
    session = FakeSession(bins=[bin_record], members=[member])

    access = await get_bin_access(bin_record.id, editor, session)  # type: ignore[arg-type]

    assert access.role == "editor"
    assert access.membership is member


@pytest.mark.asyncio
async def test_get_bin_access_public_bin() -> None:
    owner = User(id=uuid4(), clerk_user_id="owner_3", email="owner3@example.com")
    viewer = User(id=uuid4(), clerk_user_id="viewer_1", email="viewer@example.com")
    bin_record = Bin(
        id=uuid4(),
        user_id=owner.id,
        title="Public Bin",
        description=None,
        vector_namespace="ns",
        is_public=True,
    )
    session = FakeSession(bins=[bin_record])

    access = await get_bin_access(bin_record.id, viewer, session)  # type: ignore[arg-type]

    assert access.role == "viewer"


@pytest.mark.asyncio
async def test_get_bin_access_denied_for_private_bin() -> None:
    owner = User(id=uuid4(), clerk_user_id="owner_4", email="owner4@example.com")
    outsider = User(id=uuid4(), clerk_user_id="outsider", email="outsider@example.com")
    bin_record = Bin(id=uuid4(), user_id=owner.id, title="Private Bin", description=None, vector_namespace="ns")
    session = FakeSession(bins=[bin_record])

    with pytest.raises(HTTPException) as exc_info:
        await get_bin_access(bin_record.id, outsider, session)  # type: ignore[arg-type]

    assert exc_info.value.status_code == 403
    assert exc_info.value.detail["error"] == "ACCESS_DENIED"


@pytest.mark.asyncio
async def test_invite_member_requires_owner(monkeypatch) -> None:
    owner = User(id=uuid4(), clerk_user_id="owner_5", email="owner5@example.com")
    editor = User(id=uuid4(), clerk_user_id="editor_5", email="editor5@example.com")
    bin_record = Bin(id=uuid4(), user_id=owner.id, title="Bin", description=None, vector_namespace="ns")

    async def fake_get_bin_access(_bin_id, _user, _db):
        return BinAccessContext(bin=bin_record, role="editor", membership=None)

    monkeypatch.setattr(sharing_service, "get_bin_access", fake_get_bin_access)

    with pytest.raises(HTTPException) as exc_info:
        await sharing_service.invite_member(bin_record.id, editor, "invitee@example.com", "viewer", FakeSession())

    assert exc_info.value.status_code == 403
    assert exc_info.value.detail["error"] == "INVITE_NOT_OWNER"
