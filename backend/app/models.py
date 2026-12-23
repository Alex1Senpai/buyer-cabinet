from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import BigInteger, CheckConstraint, DateTime, Enum, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Stage(StrEnum):
    ACCEPTED = "accepted"
    MATCHING = "matching"
    AGREEMENT = "agreement"
    ASSEMBLY = "assembly"
    SHIPPING = "shipping"


class Payment(StrEnum):
    UNPAID = "unpaid"
    PAID = "paid"


class OpenItems(StrEnum):
    """Что с позициями, для которых нет предложения."""

    SEARCHING = "searching"
    UNAVAILABLE = "unavailable"
    EXCLUDED = "excluded"


def enum_column(enum: type[StrEnum], name: str) -> Enum:
    """Храним значение строкой с CHECK: новый статус добавляется обычной миграцией."""
    return Enum(
        enum,
        name=name,
        native_enum=False,
        create_constraint=True,
        length=20,
        values_callable=lambda e: [member.value for member in e],
    )


def now() -> datetime:
    return datetime.now(UTC)


class Company(Base):
    __tablename__ = "companies"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    inn: Mapped[str] = mapped_column(String(12))
    kpp: Mapped[str] = mapped_column(String(9))
    address: Mapped[str] = mapped_column(String(300))
    email: Mapped[str] = mapped_column(String(200))
    note: Mapped[str] = mapped_column(String(300), default="")
    # Сам токен не храним, только SHA-256 от него.
    token_hash: Mapped[str] = mapped_column(String(64), unique=True)


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(primary_key=True)
    number: Mapped[str] = mapped_column(String(20), unique=True)
    company_id: Mapped[int] = mapped_column(ForeignKey("companies.id"), index=True)
    stage: Mapped[Stage] = mapped_column(enum_column(Stage, "order_stage"))
    payment: Mapped[Payment] = mapped_column(enum_column(Payment, "order_payment"))
    open_items: Mapped[OpenItems] = mapped_column(enum_column(OpenItems, "order_open_items"))
    is_example: Mapped[bool] = mapped_column(default=False)
    invoice_number: Mapped[str | None] = mapped_column(String(50))
    invoice_file: Mapped[str | None] = mapped_column(String(200))
    invoice_note: Mapped[str | None] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)

    company: Mapped[Company] = relationship()
    items: Mapped[list["OrderItem"]] = relationship(
        order_by="OrderItem.position", cascade="all, delete-orphan"
    )
    events: Mapped[list["OrderEvent"]] = relationship(order_by="OrderEvent.id", cascade="all, delete-orphan")
    questions: Mapped[list["Question"]] = relationship(order_by="Question.id", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"
    __table_args__ = (
        UniqueConstraint("order_id", "position", name="uq_order_items_position"),
        CheckConstraint("quantity > 0", name="ck_order_items_quantity"),
        # Предложение есть целиком или его нет совсем: товара без цены и цены без товара не бывает.
        CheckConstraint(
            "(supplier_name IS NULL) = (unit_price_kopecks IS NULL)", name="ck_order_items_offer_complete"
        ),
        CheckConstraint("unit_price_kopecks > 0", name="ck_order_items_price"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"))
    position: Mapped[int]
    client_name: Mapped[str] = mapped_column(String(500))
    supplier_name: Mapped[str | None] = mapped_column(String(500))
    supplier_sku: Mapped[str | None] = mapped_column(String(100))
    quantity: Mapped[int]
    unit: Mapped[str] = mapped_column(String(20))
    # Деньги в целых копейках. Сумму строки не храним: это всегда цена × количество.
    unit_price_kopecks: Mapped[int | None] = mapped_column(BigInteger)
    shipping_eta: Mapped[str | None] = mapped_column(String(100))
    shipped: Mapped[bool] = mapped_column(default=False)

    @property
    def line_total_kopecks(self) -> int | None:
        return None if self.unit_price_kopecks is None else self.unit_price_kopecks * self.quantity


class OrderEvent(Base):
    """История заявки. Записи только добавляются."""

    __tablename__ = "order_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    text: Mapped[str] = mapped_column(String(300))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True)
    text: Mapped[str] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
