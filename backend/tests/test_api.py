from concurrent.futures import ThreadPoolExecutor, wait

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app import workflow
from app.db import SessionLocal, engine
from app.main import app
from app.models import Order, OrderItem
from app.seed import seed

ORDER = "/api/orders/853933"


def test_order_matches_training_data(buyer):
    order = buyer.get(ORDER).json()
    assert order["stage"] == "matching"
    assert order["payment"] == "unpaid"
    assert len(order["items"]) == 10
    assert sum(item["lineTotalKopecks"] or 0 for item in order["items"]) == 13_178_600
    assert order["items"][9]["supplierName"] is None
    assert order["items"][9]["lineTotalKopecks"] is None


def test_list_contains_only_own_orders(buyer, stranger):
    assert {order["number"] for order in buyer.get("/api/orders").json()} == {"853933", "853951", "853940"}
    assert stranger.get("/api/orders").json() == []


@pytest.mark.parametrize("path", ["", "/invoice"])
def test_foreign_order_looks_missing(stranger, path):
    assert stranger.get(ORDER + path).status_code == 404


def test_foreign_order_cannot_be_changed(stranger):
    assert stranger.post(f"{ORDER}/decision", json={"decision": "exclude"}).status_code == 404
    assert stranger.post(f"{ORDER}/questions", json={"text": "Когда отгрузка?"}).status_code == 404


def test_token_is_required():
    client = TestClient(app)
    assert client.get(ORDER).status_code == 401
    assert client.get(ORDER, headers={"Authorization": "Bearer wrong"}).status_code == 401


def test_invoice_is_a_pdf(buyer):
    response = buyer.get(f"{ORDER}/invoice")
    assert response.headers["content-type"] == "application/pdf"
    assert response.content.startswith(b"%PDF")


def test_example_has_no_invoice(buyer):
    assert buyer.get("/api/orders/853951").json()["invoice"] is None
    assert buyer.get("/api/orders/853951/invoice").status_code == 404


def test_full_path_to_shipping(buyer, system):
    assert system("unavailable").json()["stage"] == "agreement"

    decided = buyer.post(f"{ORDER}/decision", json={"decision": "exclude"}).json()
    assert (decided["stage"], decided["payment"], decided["openItems"]) == ("assembly", "unpaid", "excluded")

    assert system("paid").json()["payment"] == "paid"
    partial = system("shipped", items=[1, 2, 3, 4, 5, 6, 7]).json()
    assert partial["stage"] == "shipping"
    assert sum(item["shipped"] for item in partial["items"]) == 7

    done = system("shipped", items=[8, 9]).json()
    assert sum(item["shipped"] for item in done["items"]) == 9
    assert [event["text"] for event in done["events"]][-2:] == [
        "Отгрузили позиций: 7",
        "Отгрузили позиций: 2",
    ]


def test_buyer_can_ask_to_keep_searching(buyer, system):
    system("unavailable")
    order = buyer.post(f"{ORDER}/decision", json={"decision": "search"}).json()
    assert (order["stage"], order["openItems"]) == ("matching", "searching")


def test_fully_matched_order_is_confirmed(buyer):
    path = "/api/orders/853951/decision"
    assert buyer.post(path, json={"decision": "exclude"}).status_code == 409
    assert buyer.post(path, json={"decision": "search"}).status_code == 409
    order = buyer.post(path, json={"decision": "confirm"}).json()
    assert (order["stage"], order["payment"]) == ("assembly", "unpaid")


def test_open_item_cannot_be_confirmed(buyer, system):
    assert system("matched").status_code == 409
    system("unavailable")
    assert buyer.post(f"{ORDER}/decision", json={"decision": "confirm"}).status_code == 409


@pytest.mark.skipif(engine.dialect.name == "sqlite", reason="SQLite не блокирует отдельные строки")
def test_second_simultaneous_decision_is_rejected(buyer, system):
    """Пока первое решение не сохранено, второе ждёт, а потом видит новый этап."""
    system("unavailable")
    with SessionLocal() as db, ThreadPoolExecutor(1) as pool:
        order = db.scalar(select(Order).where(Order.number == "853933").with_for_update())
        second = pool.submit(buyer.post, f"{ORDER}/decision", json={"decision": "search"})
        waiting = not wait([second], timeout=1).done
        workflow.exclude_open_items(order)
        db.commit()
        assert waiting
        assert second.result(timeout=10).status_code == 409
    assert buyer.get(ORDER).json()["openItems"] == "excluded"


def test_wrong_transitions_are_rejected(buyer, system):
    assert buyer.post(f"{ORDER}/decision", json={"decision": "exclude"}).status_code == 409
    assert system("paid").status_code == 409
    assert system("shipped", items=[1]).status_code == 409
    order = buyer.get(ORDER).json()
    assert (order["stage"], order["payment"], len(order["events"])) == ("matching", "unpaid", 2)


@pytest.mark.parametrize("items", [[], [10], [99]])
def test_only_ordered_items_can_be_shipped(buyer, system, items):
    system("unavailable")
    buyer.post(f"{ORDER}/decision", json={"decision": "exclude"})
    system("paid")
    assert system("shipped", items=items).status_code == 409


def test_buyer_cannot_send_system_events(buyer):
    assert buyer.post("/api/internal/orders/853933/events", json={"event": "paid"}).status_code == 403


def test_question_is_saved(buyer):
    response = buyer.post(f"{ORDER}/questions", json={"text": "  Когда подберёте тройник?  "})
    assert response.status_code == 201
    assert buyer.get(ORDER).json()["questions"][0]["text"] == "Когда подберёте тройник?"
    assert buyer.post(f"{ORDER}/questions", json={"text": "   "}).status_code == 422


def test_seed_is_idempotent():
    with SessionLocal() as db:
        seed(db)
        assert db.scalar(select(func.count(Order.id))) == 3


def test_database_rejects_price_without_product():
    with SessionLocal() as db:
        item = db.scalar(select(OrderItem).where(OrderItem.supplier_name.is_(None)))
        item.unit_price_kopecks = 100
        with pytest.raises(IntegrityError):
            db.commit()
