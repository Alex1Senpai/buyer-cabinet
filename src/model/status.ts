import type { OrderItem } from './order';

/** Этапы обработки заявки. Оплаты здесь нет намеренно: это отдельный процесс. */
export const STAGES = [
  { id: 'accepted', label: 'Заявка принята' },
  { id: 'matching', label: 'Подбираем товары' },
  { id: 'agreement', label: 'Согласуем состав' },
  { id: 'assembly', label: 'Готовим к отгрузке' },
  { id: 'shipping', label: 'Отгрузка' },
] as const;

export type Stage = (typeof STAGES)[number]['id'];
export type Payment = 'unpaid' | 'paid';
/** Что происходит с позициями, на которые в данных нет предложения. */
export type OpenItems = 'searching' | 'unavailable' | 'excluded';

export type Shipped = 'none' | 'partial' | 'all';

export interface OrderState {
  stage: Stage;
  payment: Payment;
  openItems: OpenItems;
  shipped: Shipped;
}

/** Для демо частичной отгрузки: первыми уехали позиции со сроком 2-3 дня. */
const SHIPPED_FIRST: readonly number[] = [1, 2, 3, 4, 5, 6, 7];

/** Состояния для демонстрации. `matching` соответствует учебным данным, остальные смоделированы. */
export const SCENARIOS = {
  accepted: { label: 'Принята', state: { stage: 'accepted', payment: 'unpaid', openItems: 'searching', shipped: 'none' } },
  matching: { label: 'Идёт подбор', state: { stage: 'matching', payment: 'unpaid', openItems: 'searching', shipped: 'none' } },
  decision: { label: 'Нужно решение', state: { stage: 'agreement', payment: 'unpaid', openItems: 'unavailable', shipped: 'none' } },
  payment: { label: 'Ждёт оплаты', state: { stage: 'assembly', payment: 'unpaid', openItems: 'excluded', shipped: 'none' } },
  assembly: { label: 'Оплачена', state: { stage: 'assembly', payment: 'paid', openItems: 'excluded', shipped: 'none' } },
  partial: { label: 'Отгружена частично', state: { stage: 'shipping', payment: 'paid', openItems: 'excluded', shipped: 'partial' } },
  shipped: { label: 'Отгружена', state: { stage: 'shipping', payment: 'paid', openItems: 'excluded', shipped: 'all' } },
} as const satisfies Record<string, { label: string; state: OrderState }>;

export type ScenarioId = keyof typeof SCENARIOS;
export const DEFAULT_SCENARIO: ScenarioId = 'matching';

export function parseScenario(search: string): ScenarioId {
  const id = new URLSearchParams(search).get('state');
  return id !== null && Object.hasOwn(SCENARIOS, id) ? (id as ScenarioId) : DEFAULT_SCENARIO;
}

export type ItemView = 'queued' | 'offered' | OpenItems;

export function itemView(item: OrderItem, state: OrderState): ItemView {
  if (state.stage === 'accepted') return 'queued';
  return item.status === 'matched' ? 'offered' : state.openItems;
}

export function isShipped(item: OrderItem, state: OrderState): boolean {
  if (itemView(item, state) !== 'offered') return false;
  return state.shipped === 'all' || (state.shipped === 'partial' && SHIPPED_FIRST.includes(item.id));
}

/** Срок из данных отсчитывается от оплаты, поэтому после отгрузки он уже не нужен. */
export function shippingText(item: OrderItem, state: OrderState): string {
  return isShipped(item, state) ? 'Отгружено' : (item.shippingEta ?? 'Срок уточняется');
}

/** `blocked`: этап следующий по очереди, но начнётся только после оплаты. */
export type StepView = 'done' | 'current' | 'blocked' | 'upcoming';

export function stepView(stage: Stage, state: OrderState): StepView {
  const position = STAGES.findIndex((s) => s.id === stage);
  const current = STAGES.findIndex((s) => s.id === state.stage);
  if (position < current || state.shipped === 'all') return 'done';
  if (position > current) return 'upcoming';
  return stage === 'assembly' && state.payment === 'unpaid' ? 'blocked' : 'current';
}

export interface BuyerMessage {
  title: string;
  now: string;
  next: string;
  /** null: от покупателя сейчас ничего не требуется. */
  action: string | null;
}

export interface OrderFacts {
  total: number;
  offered: number;
  shipped: number;
  /** Название позиции, для которой нет предложения. */
  openItem: string;
}

/** Переводит внутреннее состояние на язык покупателя: что происходит, что дальше, что делать. */
export function buyerMessage(state: OrderState, { total, offered, shipped, openItem }: OrderFacts): BuyerMessage {
  switch (state.stage) {
    case 'accepted':
      return {
        title: 'Заявка у нас, скоро начнём подбор',
        now: `Получили список из ${total} позиций. Цен пока нет: они появятся, когда подберём товары.`,
        next: 'Подберём товары у поставщиков и покажем цены и сроки отгрузки.',
        action: null,
      };
    case 'matching':
      return {
        title: `Подобрали ${offered} из ${total} позиций`,
        now: `Ищем товар для позиции «${openItem}». Цены и сроки по остальным уже можно посмотреть.`,
        next: 'Закончим подбор и попросим вас проверить состав заказа.',
        action: null,
      };
    case 'agreement':
      return {
        title: 'Одну позицию подобрать не удалось',
        now: `Остальные ${offered} готовы к заказу. Решите, что делать с позицией «${openItem}».`,
        next: 'Если продолжить без неё, состав закрепится и заказ можно будет оплатить.',
        action: 'Выберите: заказать остальное сейчас или подождать, пока мы продолжим поиск.',
      };
    case 'assembly':
      return state.payment === 'paid'
        ? {
            title: 'Оплата получена, готовим отгрузку',
            now: 'Собираем заказ. Срок отгрузки указан у каждой позиции и считается от дня оплаты.',
            next: 'Сроки у позиций разные, поэтому заказ может уехать частями. Отметим каждую отгруженную позицию.',
            action: null,
          }
        : {
            title: 'Состав согласован, ждём оплату',
            now: `В заказе ${offered} позиций. Готовить отгрузку начнём, когда поступит оплата.`,
            next: 'После оплаты соберём заказ и отгрузим в указанные сроки.',
            action: 'Скачайте счёт и оплатите его',
          };
    case 'shipping':
      return state.shipped === 'all'
        ? {
            title: 'Заказ отгружен',
            now: `Отгрузили все позиции заказа: ${offered} из ${offered}.`,
            next: 'Примите товар и сверьте его со списком ниже.',
            action: null,
          }
        : {
            title: `Отгрузили ${shipped} из ${offered} позиций`,
            now: 'Остальные ещё готовим: у них срок отгрузки дольше. Он указан в списке товаров.',
            next: 'Отгрузим оставшиеся позиции, и заказ будет завершён.',
            action: null,
          };
  }
}

export interface PaymentMessage {
  label: string;
  hint: string;
  tone: 'neutral' | 'attention' | 'success';
}

export function paymentMessage(state: OrderState): PaymentMessage {
  if (state.payment === 'paid') return { label: 'Оплачено', hint: 'Оплата по счёту получена.', tone: 'success' };
  if (state.stage === 'assembly') return { label: 'Ждёт оплаты', hint: 'Оплатите по счёту, он ниже.', tone: 'attention' };
  return state.stage === 'accepted'
    ? { label: 'Пока не требуется', hint: 'Счёт появится вместе с ценами.', tone: 'neutral' }
    : { label: 'Не оплачено', hint: 'Платить рано: состав ещё не согласован.', tone: 'neutral' };
}
