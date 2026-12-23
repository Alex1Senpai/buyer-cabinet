"""Загружает учебные данные из data/. Повторный запуск ничего не меняет."""

import json

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import SessionLocal
from app.main import hash_token
from app.models import Company, OpenItems, Order, OrderEvent, OrderItem, Payment, Stage


def _item(raw: dict, shipped: bool = False) -> OrderItem:
    item = OrderItem(
        position=raw["id"],
        client_name=raw["clientName"],
        supplier_name=raw.get("supplierName"),
        supplier_sku=raw.get("supplierSku"),
        quantity=raw["quantity"],
        unit=raw["unit"],
        unit_price_kopecks=raw.get("unitPriceKopecks"),
        shipping_eta=raw.get("shippingEta"),
        shipped=shipped,
    )
    if item.line_total_kopecks != raw.get("lineTotalKopecks"):
        raise ValueError(f"Сумма позиции {item.position} не сходится")
    return item


def seed(db: Session) -> None:
    if db.scalar(select(Order.id).limit(1)) is not None:
        return
    training = json.loads((settings.data_dir / "order.json").read_text("utf-8"))
    examples = json.loads((settings.data_dir / "examples.json").read_text("utf-8"))
    payer = training["payer"]
    company = Company(
        name=payer["name"],
        inn=payer["inn"],
        kpp=payer["kpp"],
        address=payer["address"],
        email=payer["email"],
        note=payer["note"],
        token_hash=hash_token(settings.demo_token),
    )
    db.add(company)
    db.add(
        Order(
            number=training["number"],
            company=company,
            stage=Stage.MATCHING,
            payment=Payment(training["paymentStatus"]),
            open_items=OpenItems.SEARCHING,
            is_example=False,
            invoice_number=training["invoice"]["number"],
            invoice_file=training["invoice"]["filename"],
            invoice_note=training["invoice"]["note"],
            items=[_item(raw) for raw in training["items"]],
            events=[OrderEvent(text="Получили заявку"), OrderEvent(text="Начали подбирать товары")],
        )
    )
    for example in examples:
        db.add(
            Order(
                number=example["number"],
                company=company,
                stage=Stage(example["stage"]),
                payment=Payment(example["payment"]),
                open_items=OpenItems(example["openItems"]),
                is_example=True,
                items=[_item(raw, raw["id"] in example["shippedItems"]) for raw in example["items"]],
                events=[OrderEvent(text=text) for text in example["events"]],
            )
        )
    db.commit()


if __name__ == "__main__":
    with SessionLocal() as session:
        seed(session)
