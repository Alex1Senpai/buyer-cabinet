import examples from '../../data/examples.json';
import training from '../../data/order.json';
import type { Decision, LogEntry, Order, OrderItem } from '../model/types';
import type { OrdersApi } from './api';

export const TRAINING_ORDER = training.number;
const INVOICE_HREF = `./${training.invoice.filename}`;

type OrderState = Pick<Order, 'stage' | 'payment' | 'openItems'> & { shipped: 'none' | 'partial' | 'all' };

/** У учебной заявки `matching` соответствует исходным данным, остальные состояния смоделированы. */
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
export const SCENARIO_IDS = Object.keys(SCENARIOS) as ScenarioId[];

interface Source {
  number: string;
  isExample: boolean;
  defaultScenario: ScenarioId;
  invoice: Order['invoice'];
  items: Omit<OrderItem, 'shipped'>[];
}

const SOURCES: readonly Source[] = [
  {
    number: training.number,
    isExample: false,
    defaultScenario: 'matching',
    invoice: { number: training.invoice.number, note: training.invoice.note },
    items: training.items,
  },
  ...examples.map((example) => ({
    number: example.number,
    isExample: true,
    defaultScenario: example.demoState as ScenarioId,
    invoice: null,
    items: example.items,
  })),
];

const findSource = (number: string) => SOURCES.find((source) => source.number === number);

/** Сроки отгрузки от короткого к длинному. */
const etas = (source: Source) => [...new Set(source.items.flatMap((item) => item.shippingEta ?? []))].sort();

/** Частичная отгрузка бывает, только если сроки у позиций разные. */
export function scenariosFor(number: string): ScenarioId[] {
  const source = findSource(number);
  if (!source) return [];
  return SCENARIO_IDS.filter((id) => id !== 'partial' || etas(source).length > 1);
}

export const defaultScenario = (number: string): ScenarioId => findSource(number)?.defaultScenario ?? 'matching';

/** Состояние из адреса. Если его нет или оно заявке не подходит, берём исходное. */
export function resolveScenario(number: string, id: string | null): ScenarioId {
  return scenariosFor(number).find((known) => known === id) ?? defaultScenario(number);
}

/** Что попадает в историю при переходе в каждое состояние. Те же тексты пишет бэкенд. */
function eventTexts(source: Source): Record<ScenarioId, string> {
  const open = source.items.find((item) => item.supplierName === null)?.clientName;
  const offered = source.items.filter((item) => item.supplierName !== null);
  const first = offered.filter((item) => item.shippingEta === etas(source)[0]).length;
  return {
    accepted: 'Получили заявку',
    matching: 'Начали подбирать товары',
    decision: open ? `Не нашли у поставщиков: «${open}»` : 'Подобрали все товары',
    payment: open ? `Вы продолжили без позиции «${open}»` : 'Вы подтвердили состав заказа',
    assembly: 'Получили оплату',
    partial: `Отгрузили позиций: ${first}`,
    shipped: `Отгрузили позиций: ${etas(source).length > 1 ? offered.length - first : offered.length}`,
  };
}

export function demoOrder(number: string, scenario: ScenarioId): Order {
  const source = findSource(number);
  if (!source) throw new Error('Заявка не найдена');
  const { shipped, ...state } = SCENARIOS[scenario].state as OrderState;
  const known = scenariosFor(number);
  const texts = eventTexts(source);
  return {
    number,
    isExample: source.isExample,
    ...state,
    payer: training.payer,
    invoice: state.stage === 'accepted' ? null : source.invoice,
    items: source.items.map((item) => ({
      ...item,
      shipped: item.supplierName !== null && (shipped === 'all' || (shipped === 'partial' && item.shippingEta === etas(source)[0])),
    })),
    events: known.slice(0, known.indexOf(scenario) + 1).map((id) => ({ text: texts[id], at: null })),
    questions: [],
  };
}

export const trainingOrder = (scenario: ScenarioId) => demoOrder(TRAINING_ORDER, scenario);

export interface DemoApi extends OrdersApi {
  scenarioOf(number: string): ScenarioId;
  setScenario(number: string, id: ScenarioId): void;
}

/** Работает без сервера, хранит состояния и действия покупателя в памяти до перезагрузки страницы. */
export function createDemoApi(onScenario: (number: string, id: ScenarioId) => void): DemoApi {
  const scenarios = new Map<string, ScenarioId>();
  const extraEvents = new Map<string, LogEntry[]>();
  const questions = new Map<string, LogEntry[]>();
  const nowIso = () => new Date().toISOString();
  const scenarioOf = (number: string) => scenarios.get(number) ?? defaultScenario(number);

  function read(number: string): Order {
    const order = demoOrder(number, scenarioOf(number));
    const asked = questions.get(number) ?? [];
    const askedEvents = asked.map(({ at }) => ({ text: 'Вы задали вопрос менеджеру', at }));
    return { ...order, questions: asked, events: [...order.events, ...(extraEvents.get(number) ?? []), ...askedEvents] };
  }

  function setScenario(number: string, id: ScenarioId) {
    if (id !== scenarioOf(number)) extraEvents.delete(number);
    scenarios.set(number, id);
  }

  return {
    scenarioOf,
    setScenario,
    list: async () => SOURCES.map((source) => read(source.number)),
    async decide(number: string, decision: Decision) {
      if (decision === 'search') {
        const open = read(number).items.find((item) => item.supplierName === null)?.clientName;
        setScenario(number, 'matching');
        extraEvents.set(number, [
          { text: `Не нашли у поставщиков: «${open}»`, at: null },
          { text: `Вы попросили искать дальше: «${open}»`, at: nowIso() },
        ]);
      } else {
        setScenario(number, 'payment');
      }
      onScenario(number, scenarioOf(number));
      return read(number);
    },
    async ask(number, text) {
      questions.set(number, [...(questions.get(number) ?? []), { text, at: nowIso() }]);
      return read(number);
    },
    invoiceHref: INVOICE_HREF,
    fetchInvoice: async () => INVOICE_HREF,
  };
}
