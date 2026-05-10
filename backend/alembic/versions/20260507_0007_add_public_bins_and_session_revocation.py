"""add is_public to bins and access_revoked to chat_sessions

Revision ID: 20260507_0007
Revises: 20260507_0006
Create Date: 2026-05-07 01:00:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20260507_0007"
down_revision: Union[str, Sequence[str], None] = "20260507_0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("bins", sa.Column("is_public", sa.Boolean(), server_default=sa.text("false"), nullable=False))
    op.add_column(
        "chat_sessions",
        sa.Column("access_revoked", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )


def downgrade() -> None:
    op.drop_column("chat_sessions", "access_revoked")
    op.drop_column("bins", "is_public")
