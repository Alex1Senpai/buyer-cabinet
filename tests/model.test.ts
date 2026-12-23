import { describe, expect, it } from 'vitest';
import { money } from '../src/format';
import { order, sumKopecks } from '../src/model/order';
import { SCENARIOS, buyerMessage, itemView, parseScenario, paymentMessage, shippingText, stepView } from '../src/model/status';

describe('суммы заявки', () => {
  it('цена × количество даёт сумму каждой позиции', () => {
    for (const item of order.items) {
      if (item.unitPriceKopecks === null) expect(item.lineTotalKopecks).toBeNull();
      else expect(item.unitPriceKopecks * item.quantity).toBe(item.lineTotalKopecks);
    }
  });

  it('итог сходится с данными и равен 131 786 ₽', () => {
    expect(sumKopecks(order.items)).toBe(order.totalKopecks);
    expect(money(order.totalKopecks).replace(/\s/g, ' ')).toBe('131 786 ₽');
  });
});

describe('статусы', () => {
  it('по умолчанию открывается состояние из учебных данных', () => {
    expect(parseScenario('')).toBe('matching');
    expect(parseScenario('?state=unknown')).toBe('matching');
    expect(parseScenario('?state=toString')).toBe('matching');
    expect(parseScenario('?state=shipped')).toBe('shipped');
  });

  it('в учебных данных подобраны 9 позиций из 10', () => {
    const views = order.items.map((item) => itemView(item, SCENARIOS.matching.state));
    expect(views.filter((v) => v === 'offered')).toHaveLength(9);
    expect(views.filter((v) => v === 'searching')).toHaveLength(1);
  });

  it('до подбора цены не показываются ни для одной позиции', () => {
    expect(order.items.every((item) => itemView(item, SCENARIOS.accepted.state) === 'queued')).toBe(true);
  });

  it('действие требуется только при выборе по позиции и при оплате', () => {
    const waiting = Object.entries(SCENARIOS).filter(([, s]) => buyerMessage(s.state, 9, 10, 'Тройник').action !== null);
    expect(waiting.map(([id]) => id)).toEqual(['decision', 'payment']);
  });

  it('оплата меняется отдельно от этапа обработки', () => {
    expect(SCENARIOS.payment.state.stage).toBe(SCENARIOS.assembly.state.stage);
    expect(paymentMessage(SCENARIOS.payment.state).label).toBe('Ждёт оплаты');
    expect(paymentMessage(SCENARIOS.assembly.state).label).toBe('Оплачено');
  });

  it('подготовка к отгрузке не начинается до оплаты', () => {
    expect(stepView('assembly', SCENARIOS.payment.state)).toBe('blocked');
    expect(stepView('assembly', SCENARIOS.assembly.state)).toBe('current');
  });

  it('после отгрузки срок не показывается', () => {
    expect(shippingText(order.items[0], SCENARIOS.assembly.state)).toBe('2-3 рабочих дня после оплаты');
    expect(shippingText(order.items[0], SCENARIOS.shipped.state)).toBe('Отгружено');
  });

  it('после отгрузки все этапы пройдены', () => {
    expect(stepView('shipped', SCENARIOS.shipped.state)).toBe('done');
    expect(stepView('assembly', SCENARIOS.matching.state)).toBe('upcoming');
  });
});
