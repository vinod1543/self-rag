"""add file validation columns to items

Revision ID: 20260507_0006
Revises: 20260321_0005
Create Date: 2026-05-07 00:00:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20260507_0006"
down_revision: Union[str, Sequence[str], None] = "20260321_0005"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("items", sa.Column("sha256_checksum", sa.String(length=64), nullable=True))
    op.add_column("items", sa.Column("file_size_bytes", sa.BigInteger(), nullable=True))
    op.add_column("items", sa.Column("page_count", sa.Integer(), nullable=True))
    op.add_column("items", sa.Column("mime_type", sa.String(length=128), nullable=True))
    op.create_index(
        "uq_content_items_bin_sha256",
        "items",
        ["bin_id", "sha256_checksum"],
        unique=True,
        postgresql_where=sa.text("sha256_checksum IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index("uq_content_items_bin_sha256", table_name="items")
    op.drop_column("items", "mime_type")
    op.drop_column("items", "page_count")
    op.drop_column("items", "file_size_bytes")
    op.drop_column("items", "sha256_checksum")
