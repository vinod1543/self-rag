"""add item ingest status for dedup

Revision ID: 20260507_0010
Revises: 20260507_0009
Create Date: 2026-05-07 00:00:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "20260507_0010"
down_revision: Union[str, Sequence[str], None] = "20260507_0009"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    ingest_status_enum = sa.Enum(
        "queued",
        "running",
        "succeeded",
        "failed",
        name="ingestion_status",
        create_type=False,
    )

    op.add_column("items", sa.Column("ingest_status", ingest_status_enum, nullable=True))

    op.execute(
        """
        UPDATE items
        SET ingest_status = latest.status
        FROM (
            SELECT DISTINCT ON (item_id) item_id, status
            FROM ingestion_jobs
            WHERE item_id IS NOT NULL
            ORDER BY item_id, created_at DESC
        ) AS latest
        WHERE items.id = latest.item_id
        """
    )

    op.execute("UPDATE items SET ingest_status = 'succeeded' WHERE ingest_status IS NULL")

    op.alter_column(
        "items",
        "ingest_status",
        nullable=False,
        server_default="queued",
        existing_type=ingest_status_enum,
    )

    op.drop_index("uq_content_items_bin_sha256", table_name="items")
    op.create_index(
        "uq_content_items_bin_sha256",
        "items",
        ["bin_id", "sha256_checksum"],
        unique=True,
        postgresql_where=sa.text("ingest_status != 'failed'"),
    )


def downgrade() -> None:
    op.drop_index("uq_content_items_bin_sha256", table_name="items")
    op.create_index(
        "uq_content_items_bin_sha256",
        "items",
        ["bin_id", "sha256_checksum"],
        unique=True,
        postgresql_where=sa.text("sha256_checksum IS NOT NULL"),
    )
    op.drop_column("items", "ingest_status")
