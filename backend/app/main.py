import hashlib
import secrets
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app import workflow
from app.config import settings
from app.db import get_session
from app.models import Company, Order, OrderEvent, Question, Stage
from app.schemas import DecisionIn, OrderOut, QuestionIn, SystemEventIn

app = FastAPI(title="Кабинет покупателя", version="1.0.0")
bearer = HTTPBearer(auto_error=False)
Db = Annotated[Session, Depends(get_session)]


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def current_company(
    db: Db, credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]
) -> Company:
    token = credentials.credentials if credentials else ""
    company = db.scalar(select(Company).where(Company.token_hash == hash_token(token)))
    if company is None:
        raise HTTPException(401, "Нужен действующий токен", {"WWW-Authenticate": "Bearer"})
    return company


Buyer = Annotated[Company, Depends(current_company)]


def own_order(number: str, db: Db, company: Buyer) -> Order:
    """Чужая заявка и несуществующая отвечают одинаково: по номеру нельзя узнать, есть ли она."""
    order = db.scalar(select(Order).where(Order.number == number, Order.company_id == company.id))
    if order is None:
        raise HTTPException(404, "Заявка не найдена")
    return order


def lock(db: Session, order: Order) -> None:
    """Блокирует строку заявки, чтобы два одновременных действия не прошли из одного состояния."""
    db.refresh(order, with_for_update=True)


@app.exception_handler(workflow.TransitionError)
def transition_error(_: Request, error: workflow.TransitionError) -> JSONResponse:
    return JSONResponse({"detail": str(error)}, status_code=409)


@app.get("/api/health")
def health(db: Db) -> dict[str, str]:
    db.execute(text("SELECT 1"))
    return {"status": "ok"}


@app.get("/api/orders")
def list_orders(db: Db, company: Buyer) -> list[OrderOut]:
    orders = db.scalars(select(Order).where(Order.company_id == company.id).order_by(Order.id))
    return [OrderOut.of(order) for order in orders]


@app.get("/api/orders/{number}")
def get_order(order: Annotated[Order, Depends(own_order)]) -> OrderOut:
    return OrderOut.of(order)


@app.post("/api/orders/{number}/decision")
def decide(body: DecisionIn, db: Db, order: Annotated[Order, Depends(own_order)]) -> OrderOut:
    lock(db, order)
    match body.decision:
        case "confirm":
            workflow.confirm_items(order)
        case "exclude":
            workflow.exclude_open_items(order)
        case "search":
            workflow.keep_searching(order)
    db.commit()
    return OrderOut.of(order)


@app.post("/api/orders/{number}/questions", status_code=201)
def ask(body: QuestionIn, db: Db, order: Annotated[Order, Depends(own_order)]) -> OrderOut:
    order.questions.append(Question(text=body.text))
    order.events.append(OrderEvent(text="Вы задали вопрос менеджеру"))
    db.commit()
    return OrderOut.of(order)


@app.get("/api/orders/{number}/invoice")
def invoice(order: Annotated[Order, Depends(own_order)]) -> FileResponse:
    if order.invoice_file is None or order.stage == Stage.ACCEPTED:
        raise HTTPException(404, "Счёт ещё не выставлен")
    return FileResponse(
        settings.invoice_dir / order.invoice_file,
        media_type="application/pdf",
        filename=f"Счёт-{order.invoice_number}.pdf",
    )


@app.post("/api/internal/orders/{number}/events")
def system_event(
    number: str, body: SystemEventIn, db: Db, x_internal_key: Annotated[str, Header()] = ""
) -> OrderOut:
    """Сюда учётная система сообщает об изменениях. Покупателю этот метод недоступен."""
    if not secrets.compare_digest(x_internal_key.encode(), settings.internal_key.encode()):
        raise HTTPException(403, "Неверный ключ")
    order = db.scalar(select(Order).where(Order.number == number))
    if order is None:
        raise HTTPException(404, "Заявка не найдена")
    lock(db, order)
    match body.event:
        case "start_matching":
            workflow.start_matching(order)
        case "matched":
            workflow.report_matched(order)
        case "unavailable":
            workflow.report_unavailable(order)
        case "paid":
            workflow.receive_payment(order)
        case "shipped":
            workflow.ship_items(order, body.items)
    db.commit()
    return OrderOut.of(order)
