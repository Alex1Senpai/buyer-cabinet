import examples from '../../data/examples.json';
import training from '../../data/order.json';
import type { LogEntry, Order, OrderItem } from '../model/types';
import type { OrdersApi } from './api';

export const TRAINING_ORDER = training.number;
const INVOICE_HREF = `./${training.invoice.filename}`;
const OPEN_NAME = training.items.find((item) => item.supplierName === null)?.clientName;
/** Для частичной отгрузки: первыми уехали позиции со сроком 2-3 дня. */
const SHIPPED_FIRST = [1, 2, 3, 4, 5, 6, 7];

type OrderState = Pick<Order, 'stage' | 'payment' | 'openItems'> & { shipped: 'none' | 'partial' | 'all' };

/** `matching` соответствует учебным данным, остальные состояния смоделированы. `event` попадает в историю. */
export const SCENARIOS = {
  accepted: { label: 'Принята', event: 'Получили заявку', state: { stage: 'accepted', payment: 'unpaid', openItems: 'searching', shipped: 'none' } },
  matching: { label: 'Идёт подбор', event: 'Начали подбирать товары', state: { stage: 'matching', payment: 'unpaid', openItems: 'searching', shipped: 'none' } },
  decision: { label: 'Нужно решение', event: `Не нашли у поставщиков: «${OPEN_NAME}»`, state: { stage: 'agreement', payment: 'unpaid', openItems: 'unavailable', shipped: 'none' } },
  payment: { label: 'Ждёт оплаты', event: `Вы продолжили без позиции «${OPEN_NAME}»`, state: { stage: 'assembly', payment: 'unpaid', openItems: 'excluded', shipped: 'none' } },
  assembly: { label: 'Оплачена', event: 'Получили оплату', state: { stage: 'assembly', payment: 'paid', openItems: 'excluded', shipped: 'none' } },
  partial: { label: 'Отгружена частично', event: 'Отгрузили позиций: 7', state: { stage: 'shipping', payment: 'paid', openItems: 'excluded', shipped: 'partial' } },
  shipped: { label: 'Отгружена', event: 'Отгрузили позиций: 2', state: { stage: 'shipping', payment: 'paid', openItems: 'excluded', shipped: 'all' } },
} as const satisfies Record<string, { label: string; event: string; state: OrderState }>;

export type ScenarioId = keyof typeof SCENARIOS;
export const SCENARIO_IDS = Object.keys(SCENARIOS) as ScenarioId[];
export const DEFAULT_SCENARIO: ScenarioId = 'matching';

export const isScenario = (id: string | null): id is ScenarioId => id !== null && Object.hasOwn(SCENARIOS, id);

export function trainingOrder(scenario: ScenarioId): Order {
  const { shipped, ...state } = SCENARIOS[scenario].state as OrderState;
  const passed = SCENARIO_IDS.slice(0, SCENARIO_IDS.indexOf(scenario) + 1);
  return {
    number: training.number,
    isExample: false,
    ...state,
    payer: training.payer,
    invoice: state.stage === 'accepted' ? null : { number: training.invoice.number, note: training.invoice.note },
    items: training.items.map((item) => ({
      ...item,
      shipped: item.supplierName !== null && (shipped === 'all' || (shipped === 'partial' && SHIPPED_FIRST.includes(item.id))),
    })),
    events: passed.map((id) => ({ text: SCENARIOS[id].event, at: null })),
    questions: [],
  };
}

function exampleOrder(example: (typeof examples)[number]): Order {
  const empty = { supplierName: null, supplierSku: null, unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null, shipped: false };
  return {
    number: example.number,
    isExample: true,
    stage: 'accepted',
    payment: 'unpaid',
    openItems: 'searching',
    payer: training.payer,
    invoice: null,
    items: example.items.map((item): OrderItem => ({ ...item, ...empty })),
    events: [{ text: SCENARIOS.accepted.event, at: null }],
    questions: [],
  };
}

export interface DemoApi extends OrdersApi {
  setScenario(id: ScenarioId): void;
}

/** Работает без сервера, хранит действия покупателя в памяти до перезагрузки страницы. */
export function createDemoApi(scenario: ScenarioId, onScenario: (id: ScenarioId) => void): DemoApi {
  let current = scenario;
  let extraEvents: LogEntry[] = [];
  const questions = new Map<string, LogEntry[]>();
  const nowIso = () => new Date().toISOString();

  const orders = () =>
    [trainingOrder(current), ...examples.map(exampleOrder)].map((order) => {
      const asked = questions.get(order.number) ?? [];
      return {
        ...order,
        questions: asked,
        events: [
          ...order.events,
          ...(order.isExample ? [] : extraEvents),
          ...asked.map(({ at }) => ({ text: 'Вы задали вопрос менеджеру', at })),
        ],
      };
    });
  const find = (number: string) => {
    const order = orders().find((o) => o.number === number);
    if (!order) throw new Error('Заявка не найдена');
    return order;
  };

  return {
    setScenario(id) {
      if (id !== current) extraEvents = [];
      current = id;
    },
    list: async () => orders(),
    async decide(number, decision) {
      if (decision === 'exclude') {
        current = 'payment';
        extraEvents = [];
      } else {
        current = 'matching';
        extraEvents = [
          { text: SCENARIOS.decision.event, at: null },
          { text: `Вы попросили искать дальше: «${OPEN_NAME}»`, at: nowIso() },
        ];
      }
      onScenario(current);
      return find(number);
    },
    async ask(number, text) {
      questions.set(number, [...(questions.get(number) ?? []), { text, at: nowIso() }]);
      return find(number);
    },
    invoiceHref: INVOICE_HREF,
    fetchInvoice: async () => INVOICE_HREF,
  };
}
