"""Правила переходов между статусами. Единственное место, где меняется состояние заявки."""

from app.models import OpenItems, Order, OrderEvent, Payment, Stage


class TransitionError(Exception):
    """Действие недоступно в текущем состоянии заявки."""


def _require(condition: bool, message: str) -> None:
    if not condition:
        raise TransitionError(message)


def _log(order: Order, text: str) -> None:
    order.events.append(OrderEvent(text=text))


def _open_names(order: Order) -> str:
    return ", ".join(f"«{item.client_name}»" for item in order.items if item.supplier_name is None)


# Действия покупателя


def confirm_items(order: Order) -> None:
    _require(order.stage == Stage.AGREEMENT, "Состав сейчас не согласовывается")
    _require(not _open_names(order), "Сначала решите, что делать с неподобранной позицией")
    order.stage = Stage.ASSEMBLY
    _log(order, "Вы подтвердили состав заказа")


def exclude_open_items(order: Order) -> None:
    _require(order.stage == Stage.AGREEMENT, "Состав сейчас не согласовывается")
    _require(bool(_open_names(order)), "Все позиции подобраны")
    order.open_items = OpenItems.EXCLUDED
    order.stage = Stage.ASSEMBLY
    _log(order, f"Вы продолжили без позиции {_open_names(order)}")


def keep_searching(order: Order) -> None:
    _require(order.stage == Stage.AGREEMENT, "Состав сейчас не согласовывается")
    _require(bool(_open_names(order)), "Все позиции подобраны")
    order.open_items = OpenItems.SEARCHING
    order.stage = Stage.MATCHING
    _log(order, f"Вы попросили искать дальше: {_open_names(order)}")


# События учётной системы


def start_matching(order: Order) -> None:
    _require(order.stage == Stage.ACCEPTED, "Подбор уже начат")
    order.stage = Stage.MATCHING
    _log(order, "Начали подбирать товары")


def report_matched(order: Order) -> None:
    _require(order.stage == Stage.MATCHING, "Подбор сейчас не идёт")
    _require(not _open_names(order), "Есть неподобранные позиции")
    order.stage = Stage.AGREEMENT
    _log(order, "Подобрали все товары")


def report_unavailable(order: Order) -> None:
    _require(order.stage == Stage.MATCHING, "Подбор сейчас не идёт")
    _require(bool(_open_names(order)), "Все позиции подобраны")
    order.open_items = OpenItems.UNAVAILABLE
    order.stage = Stage.AGREEMENT
    _log(order, f"Не нашли у поставщиков: {_open_names(order)}")


def receive_payment(order: Order) -> None:
    _require(order.stage == Stage.ASSEMBLY, "Состав заказа ещё не согласован")
    _require(order.payment == Payment.UNPAID, "Заказ уже оплачен")
    order.payment = Payment.PAID
    _log(order, "Получили оплату")


def ship_items(order: Order, positions: set[int]) -> None:
    _require(order.payment == Payment.PAID, "До оплаты отгружать нельзя")
    offered = {item.position: item for item in order.items if item.supplier_name is not None}
    _require(bool(positions) and positions <= offered.keys(), "Можно отгрузить только позиции из заказа")
    _require(not any(offered[p].shipped for p in positions), "Часть позиций уже отгружена")
    for position in positions:
        offered[position].shipped = True
    order.stage = Stage.SHIPPING
    _log(order, f"Отгрузили позиций: {len(positions)}")
