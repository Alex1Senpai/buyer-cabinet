from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints
from pydantic.alias_generators import to_camel

from app.models import OpenItems, Order, Payment, Stage


class ApiModel(BaseModel):
    """В JSON поля в camelCase: фронтенд использует те же имена."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)


class PayerOut(ApiModel):
    name: str
    inn: str
    kpp: str
    address: str
    email: str
    note: str


class InvoiceOut(ApiModel):
    number: str
    note: str


class ItemOut(ApiModel):
    id: int = Field(validation_alias="position")
    client_name: str
    supplier_name: str | None
    supplier_sku: str | None
    quantity: int
    unit: str
    unit_price_kopecks: int | None
    line_total_kopecks: int | None
    shipping_eta: str | None
    shipped: bool


class EventOut(ApiModel):
    text: str
    at: datetime = Field(validation_alias="created_at")


class OrderOut(ApiModel):
    number: str
    is_example: bool
    stage: Stage
    payment: Payment
    open_items: OpenItems
    payer: PayerOut
    invoice: InvoiceOut | None
    items: list[ItemOut]
    events: list[EventOut]
    questions: list[EventOut]

    @classmethod
    def of(cls, order: Order) -> "OrderOut":
        invoice = None
        if order.invoice_number is not None and order.stage != Stage.ACCEPTED:
            invoice = InvoiceOut(number=order.invoice_number, note=order.invoice_note or "")
        return cls(
            number=order.number,
            is_example=order.is_example,
            stage=order.stage,
            payment=order.payment,
            open_items=order.open_items,
            payer=PayerOut.model_validate(order.company),
            invoice=invoice,
            items=[ItemOut.model_validate(item) for item in order.items],
            events=[EventOut.model_validate(event) for event in order.events],
            questions=[EventOut.model_validate(question) for question in order.questions],
        )


class DecisionIn(ApiModel):
    decision: Literal["confirm", "exclude", "search"]


class QuestionIn(ApiModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=3, max_length=1000)]


class SystemEventIn(ApiModel):
    event: Literal["start_matching", "matched", "unavailable", "paid", "shipped"]
    items: set[int] = Field(default_factory=set, description="Номера позиций, только для shipped")
