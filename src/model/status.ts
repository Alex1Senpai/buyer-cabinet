import { positions } from '../format';
import type { Order, OrderItem, Stage } from './types';

/** Этапы обработки заявки. Оплаты здесь нет намеренно: это отдельный процесс. */
export const STAGES: readonly { id: Stage; label: string }[] = [
  { id: 'accepted', label: 'Заявка принята' },
  { id: 'matching', label: 'Подбираем товары' },
  { id: 'agreement', label: 'Согласуем состав' },
  { id: 'assembly', label: 'Готовим к отгрузке' },
  { id: 'shipping', label: 'Отгрузка' },
];

export type ItemView = 'queued' | 'offered' | 'searching' | 'unavailable' | 'excluded';

export function itemView(item: OrderItem, order: Order): ItemView {
  if (order.stage === 'accepted') return 'queued';
  return item.supplierName === null ? order.openItems : 'offered';
}

export const offeredItems = (order: Order) => order.items.filter((item) => itemView(item, order) === 'offered');
export const openItem = (order: Order) => order.items.find((item) => item.supplierName === null);

/** Сумма только по позициям с ценой. Считаем в целых копейках, чтобы не терять точность. */
export function totalKopecks(order: Order): number {
  return offeredItems(order).reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0);
}

export function isFullyShipped(order: Order): boolean {
  const offered = offeredItems(order);
  return order.stage === 'shipping' && offered.length > 0 && offered.every((item) => item.shipped);
}

/** Что ещё не уехало, по срокам: [{ eta: '2-3 рабочих дня после оплаты', count: 7 }, …]. */
export function pendingShipments(order: Order): { eta: string; count: number }[] {
  const groups = new Map<string, number>();
  for (const item of offeredItems(order)) {
    if (item.shipped) continue;
    const eta = item.shippingEta ?? 'Срок уточняется';
    groups.set(eta, (groups.get(eta) ?? 0) + 1);
  }
  return [...groups].map(([eta, count]) => ({ eta, count }));
}

/** `blocked`: этап следующий по очереди, но начнётся только после оплаты. */
export type StepView = 'done' | 'current' | 'blocked' | 'upcoming';

export function stepView(stage: Stage, order: Order): StepView {
  const position = STAGES.findIndex((s) => s.id === stage);
  const current = STAGES.findIndex((s) => s.id === order.stage);
  if (position < current || isFullyShipped(order)) return 'done';
  if (position > current) return 'upcoming';
  return stage === 'assembly' && order.payment === 'unpaid' ? 'blocked' : 'current';
}

export interface BuyerMessage {
  title: string;
  now: string;
  next: string;
  /** null: от покупателя сейчас ничего не требуется. */
  action: string | null;
}

/** Переводит внутреннее состояние на язык покупателя: что происходит, что дальше, что делать. */
export function buyerMessage(order: Order): BuyerMessage {
  const total = order.items.length;
  const offered = offeredItems(order).length;
  const shipped = order.items.filter((item) => item.shipped).length;
  const open = openItem(order)?.clientName;

  switch (order.stage) {
    case 'accepted':
      return {
        title: 'Заявка у нас, скоро начнём подбор',
        now: `Позиций в заявке: ${total}. Цены появятся, когда подберём товары.`,
        next: 'Подберём товары у поставщиков и покажем цены и сроки отгрузки.',
        action: null,
      };
    case 'matching':
      return {
        title: `Подобрали ${offered} из ${total} позиций`,
        now: open
          ? `Ищем товар для позиции «${open}». Цены и сроки по остальным уже можно посмотреть.`
          : 'Товары нашлись для всех позиций, цены и сроки уже можно посмотреть.',
        next: 'Закончим подбор и попросим вас проверить состав заказа.',
        action: null,
      };
    case 'agreement':
      if (!open) {
        return {
          title: 'Всё подобрали, проверьте состав',
          now: 'Товары нашлись для всех позиций. Сверьте названия, количество и цены.',
          next: 'Когда подтвердите состав, заказ можно будет оплатить.',
          action: 'Проверьте список товаров и подтвердите состав.',
        };
      }
      return {
        title: 'Одну позицию подобрать не удалось',
        now: `Остальные ${offered} готовы к заказу. Решите, что делать с позицией «${open}».`,
        next: 'Если продолжить без неё, состав закрепится и заказ можно будет оплатить.',
        action: 'Выберите, как поступить с заказом.',
      };
    case 'assembly':
      return order.payment === 'paid'
        ? {
            title: 'Оплата получена, готовим отгрузку',
            now: 'Собираем заказ. Срок отгрузки указан у каждой позиции и считается от дня оплаты.',
            next:
              pendingShipments(order).length > 1
                ? 'Сроки у позиций разные, поэтому заказ может уехать частями. Отметим каждую отгруженную позицию.'
                : 'Отгрузим заказ и отметим каждую позицию в списке.',
            action: null,
          }
        : {
            title: 'Состав согласован, ждём оплату',
            now: `В заказе ${positions(offered)}. Готовить отгрузку начнём, когда поступит оплата.`,
            next: 'После оплаты соберём заказ и отгрузим в указанные сроки.',
            action: order.invoice ? 'Скачайте счёт и оплатите его.' : 'Оплатите заказ по счёту.',
          };
    case 'shipping':
      return isFullyShipped(order)
        ? {
            title: 'Заказ отгружен',
            now: `Отгрузили все позиции заказа: ${offered} из ${offered}.`,
            next: 'Примите товар и сверьте его со списком ниже.',
            action: null,
          }
        : {
            title: `Отгрузили ${shipped} из ${offered} позиций`,
            now: 'Остальное ещё готовим: срок отгрузки там дольше.',
            next: 'Отгрузим остальное, и заказ будет завершён.',
            action: null,
          };
  }
}

export interface PaymentMessage {
  label: string;
  hint: string;
  tone: 'neutral' | 'attention' | 'success';
}

export function paymentMessage(order: Order): PaymentMessage {
  if (order.payment === 'paid') return { label: 'Оплачено', hint: 'Оплата по счёту получена.', tone: 'success' };
  switch (order.stage) {
    case 'accepted':
      return { label: 'Пока не требуется', hint: 'Счёт появится вместе с ценами.', tone: 'neutral' };
    case 'assembly':
      return { label: 'Ждёт оплаты', hint: order.invoice ? 'Оплатите по счёту, он ниже.' : 'Начнём готовить отгрузку после оплаты.', tone: 'attention' };
    default:
      return { label: 'Не оплачено', hint: 'Платить рано: состав ещё не согласован.', tone: 'neutral' };
  }
}
