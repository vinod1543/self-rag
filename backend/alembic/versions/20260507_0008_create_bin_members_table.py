"""create bin_members table

Revision ID: 20260507_0008
Revises: 20260507_0007
Create Date: 2026-05-07 01:10:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision: str = "20260507_0008"
down_revision: Union[str, Sequence[str], None] = "20260507_0007"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    member_role = postgresql.ENUM("owner", "editor", "viewer", name="bin_member_role", create_type=False)
    member_status = postgresql.ENUM(
        "pending",
        "active",
        "declined",
        "revoked",
        name="bin_member_status",
        create_type=False,
    )
    member_role.create(op.get_bind(), checkfirst=True)
    member_status.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "bin_members",
        sa.Column("id", postgresql.UUID(as_uuid=True), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("bin_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("invited_by_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("role", member_role, nullable=False),
        sa.Column("status", member_status, server_default="pending", nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("accepted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["bin_id"], ["bins.id"], name=op.f("fk_bin_members_bin_id_bins"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], name=op.f("fk_bin_members_user_id_users"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["invited_by_id"],
            ["users.id"],
            name=op.f("fk_bin_members_invited_by_id_users"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_bin_members")),
    )
    op.create_index(op.f("ix_bin_members_bin_id"), "bin_members", ["bin_id"], unique=False)
    op.create_index(op.f("ix_bin_members_user_id"), "bin_members", ["user_id"], unique=False)
    op.create_index(
        "uq_bin_members_active",
        "bin_members",
        ["bin_id", "user_id"],
        unique=True,
        postgresql_where=sa.text("status = 'active'"),
    )


def downgrade() -> None:
    op.drop_index("uq_bin_members_active", table_name="bin_members")
    op.drop_index(op.f("ix_bin_members_user_id"), table_name="bin_members")
    op.drop_index(op.f("ix_bin_members_bin_id"), table_name="bin_members")
    op.drop_table("bin_members")
    sa.Enum(name="bin_member_status").drop(op.get_bind(), checkfirst=True)
    sa.Enum(name="bin_member_role").drop(op.get_bind(), checkfirst=True)
