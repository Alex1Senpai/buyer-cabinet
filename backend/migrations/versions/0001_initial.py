"""Начальная схема

Revision ID: 0001
Revises:
"""

import sqlalchemy as sa
from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None


def enum(name: str, *values: str) -> sa.Enum:
    return sa.Enum(*values, name=name, native_enum=False, create_constraint=True, length=20)


def upgrade() -> None:
    op.create_table(
        "companies",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("name", sa.String(200), nullable=False),
        sa.Column("inn", sa.String(12), nullable=False),
        sa.Column("kpp", sa.String(9), nullable=False),
        sa.Column("address", sa.String(300), nullable=False),
        sa.Column("email", sa.String(200), nullable=False),
        sa.Column("note", sa.String(300), nullable=False),
        sa.Column("token_hash", sa.String(64), nullable=False, unique=True),
    )
    op.create_table(
        "orders",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("number", sa.String(20), nullable=False, unique=True),
        sa.Column("company_id", sa.Integer, sa.ForeignKey("companies.id"), nullable=False),
        sa.Column(
            "stage",
            enum("order_stage", "accepted", "matching", "agreement", "assembly", "shipping"),
            nullable=False,
        ),
        sa.Column("payment", enum("order_payment", "unpaid", "paid"), nullable=False),
        sa.Column(
            "open_items", enum("order_open_items", "searching", "unavailable", "excluded"), nullable=False
        ),
        sa.Column("is_example", sa.Boolean, nullable=False),
        sa.Column("invoice_number", sa.String(50)),
        sa.Column("invoice_file", sa.String(200)),
        sa.Column("invoice_note", sa.String(300)),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_orders_company_id", "orders", ["company_id"])
    op.create_table(
        "order_items",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("order_id", sa.Integer, sa.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False),
        sa.Column("position", sa.Integer, nullable=False),
        sa.Column("client_name", sa.String(500), nullable=False),
        sa.Column("supplier_name", sa.String(500)),
        sa.Column("supplier_sku", sa.String(100)),
        sa.Column("quantity", sa.Integer, nullable=False),
        sa.Column("unit", sa.String(20), nullable=False),
        sa.Column("unit_price_kopecks", sa.BigInteger),
        sa.Column("shipping_eta", sa.String(100)),
        sa.Column("shipped", sa.Boolean, nullable=False),
        sa.UniqueConstraint("order_id", "position", name="uq_order_items_position"),
        sa.CheckConstraint("quantity > 0", name="ck_order_items_quantity"),
        sa.CheckConstraint(
            "(supplier_name IS NULL) = (unit_price_kopecks IS NULL)", name="ck_order_items_offer_complete"
        ),
        sa.CheckConstraint("unit_price_kopecks > 0", name="ck_order_items_price"),
    )
    op.create_table(
        "order_events",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("order_id", sa.Integer, sa.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False),
        sa.Column("text", sa.String(300), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_order_events_order_id", "order_events", ["order_id"])
    op.create_table(
        "questions",
        sa.Column("id", sa.Integer, primary_key=True),
        sa.Column("order_id", sa.Integer, sa.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False),
        sa.Column("text", sa.Text, nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_questions_order_id", "questions", ["order_id"])


def downgrade() -> None:
    for table in ("questions", "order_events", "order_items", "orders", "companies"):
        op.drop_table(table)
