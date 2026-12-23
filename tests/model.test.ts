import { describe, expect, it } from 'vitest';
import training from '../data/order.json';
import { SCENARIOS, SCENARIO_IDS, createDemoApi, trainingOrder } from '../src/api/demo';
import { money } from '../src/format';
import { buyerMessage, isFullyShipped, itemView, paymentMessage, pendingShipments, stepView, totalKopecks } from '../src/model/status';
import { keepScenario, parseRoute, parseScenario } from '../src/route';

describe('суммы заявки', () => {
  it('цена × количество даёт сумму каждой позиции', () => {
    for (const item of training.items) {
      if (item.unitPriceKopecks === null) expect(item.lineTotalKopecks).toBeNull();
      else expect(item.unitPriceKopecks * item.quantity).toBe(item.lineTotalKopecks);
    }
  });

  it('итог сходится с данными и равен 131 786 ₽', () => {
    const total = totalKopecks(trainingOrder('matching'));
    expect(total).toBe(training.totalKopecks);
    expect(money(total).replace(/\s/g, ' ')).toBe('131 786 ₽');
  });

  it('до подбора суммы нет', () => {
    expect(totalKopecks(trainingOrder('accepted'))).toBe(0);
  });
});

describe('статусы', () => {
  it('в учебных данных подобраны 9 позиций из 10', () => {
    const order = trainingOrder('matching');
    const views = order.items.map((item) => itemView(item, order));
    expect(views.filter((view) => view === 'offered')).toHaveLength(9);
    expect(views.filter((view) => view === 'searching')).toHaveLength(1);
  });

  it('действие требуется только при выборе по позиции и при оплате', () => {
    const waiting = SCENARIO_IDS.filter((id) => buyerMessage(trainingOrder(id)).action !== null);
    expect(waiting).toEqual(['decision', 'payment']);
  });

  it('оплата меняется отдельно от этапа обработки', () => {
    expect(SCENARIOS.payment.state.stage).toBe(SCENARIOS.assembly.state.stage);
    expect(paymentMessage(trainingOrder('payment')).label).toBe('Ждёт оплаты');
    expect(paymentMessage(trainingOrder('assembly')).label).toBe('Оплачено');
  });

  it('подготовка к отгрузке не начинается до оплаты', () => {
    expect(stepView('assembly', trainingOrder('payment'))).toBe('blocked');
    expect(stepView('assembly', trainingOrder('assembly'))).toBe('current');
  });

  it('частично отгружены только позиции с коротким сроком', () => {
    const order = trainingOrder('partial');
    const sent = order.items.filter((item) => item.shipped);
    expect(sent).toHaveLength(7);
    expect(sent.every((item) => item.shippingEta?.startsWith('2-3'))).toBe(true);
    expect(isFullyShipped(order)).toBe(false);
  });

  it('сроки отгрузки сгруппированы, уехавшие позиции не считаются', () => {
    expect(pendingShipments(trainingOrder('matching'))).toEqual([
      { eta: '2-3 рабочих дня после оплаты', count: 7 },
      { eta: '5-7 рабочих дней после оплаты', count: 2 },
    ]);
    expect(pendingShipments(trainingOrder('partial'))).toEqual([{ eta: '5-7 рабочих дней после оплаты', count: 2 }]);
    expect(pendingShipments(trainingOrder('shipped'))).toEqual([]);
  });

  it('после отгрузки все этапы пройдены, исключённая позиция не отгружена', () => {
    const order = trainingOrder('shipped');
    expect(stepView('shipping', order)).toBe('done');
    expect(order.items[9].shipped).toBe(false);
  });
});

describe('адрес страницы', () => {
  it('по умолчанию открывается заявка в состоянии из учебных данных', () => {
    expect(parseRoute('')).toEqual({ page: 'order', number: '853933' });
    expect(parseScenario('')).toBe('matching');
    expect(parseScenario('?state=unknown')).toBe('matching');
    expect(parseScenario('?state=toString')).toBe('matching');
    expect(parseScenario('?state=shipped')).toBe('shipped');
  });

  it('переход к списку сохраняет состояние демо', () => {
    expect(keepScenario('?view=orders', '?state=payment')).toBe('?view=orders&state=payment');
    expect(parseRoute('?view=orders&state=payment')).toEqual({ page: 'orders' });
  });
});

describe('демо без сервера', () => {
  const start = (id: Parameters<typeof createDemoApi>[0]) => {
    const seen: string[] = [];
    return { api: createDemoApi(id, (next) => seen.push(next)), seen };
  };

  it('«Продолжить без неё» закрепляет состав и ведёт к оплате', async () => {
    const { api, seen } = start('decision');
    const order = await api.decide('853933', 'exclude');
    expect([order.stage, order.payment, order.openItems]).toEqual(['assembly', 'unpaid', 'excluded']);
    expect(seen).toEqual(['payment']);
  });

  it('«Искать дальше» возвращает к подбору и остаётся в истории', async () => {
    const { api, seen } = start('decision');
    const order = await api.decide('853933', 'search');
    expect([order.stage, order.openItems]).toEqual(['matching', 'searching']);
    expect(order.events.at(-1)?.text).toContain('искать дальше');
    expect(seen).toEqual(['matching']);
  });

  it('вопрос сохраняется в своей заявке', async () => {
    const { api } = start('matching');
    await api.ask('853951', 'Когда начнёте подбор?');
    const orders = await api.list();
    expect(orders.map((order) => order.questions.length)).toEqual([0, 1, 0]);
  });
});
