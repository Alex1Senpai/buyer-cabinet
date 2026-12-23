import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { type ScenarioId, createDemoApi, demoOrder, scenariosFor } from '../src/api/demo';
import { OrderPage } from '../src/pages/OrderPage';
import { OrdersPage } from '../src/pages/OrdersPage';

const noop = () => undefined;
const asyncNoop = async () => undefined;
const api = createDemoApi(noop);

/** Весь экран текстом: без тегов и с обычными пробелами. */
const toText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function render(id: ScenarioId, number = '853933') {
  const html = renderToStaticMarkup(
    <OrderPage order={demoOrder(number, id)} navigate={noop} decide={asyncNoop} ask={asyncNoop} api={api} />,
  );
  return { html, text: toText(html) };
}

describe('экраны', () => {
  const all = ['853933', '853951', '853940'].flatMap((number) => scenariosFor(number).map((id) => [number, id] as const));

  it.each(all)('%s, %s: все позиции на месте, нулевых цен нет', (number, id) => {
    const { html, text } = render(id, number);
    for (const item of demoOrder(number, id).items) expect(html).toContain(`id="item-${item.id}"`);
    expect(text).not.toMatch(/(^|\D)0 ₽/);
    expect(text).not.toMatch(/undefined|null|(^|\D)[1-4] позиций с|В заказе [1-4] позиций/);
  });

  it('до подбора нет ни цен, ни счёта', () => {
    const { html, text } = render('accepted');
    expect(text).not.toContain('₽');
    expect(html).not.toContain('.pdf');
  });

  it('счёт доступен, как только появились цены', () => {
    const { html, text } = render('matching');
    expect(html).toContain('href="./invoice-demo.pdf"');
    expect(text).toContain('Итого по 9 из 10 позиций 131 786 ₽');
  });

  it('кнопки решения есть только там, где решение нужно', () => {
    expect(render('decision').text).toContain('Продолжить без неё');
    expect(render('matching').text).not.toContain('Продолжить без неё');
  });

  it('если подобрано всё, покупатель подтверждает состав', () => {
    const { text } = render('decision', '853951');
    expect(text).toContain('Подтвердить состав');
    expect(text).not.toContain('Искать дальше');
  });

  it('в списке заявок у каждой своя сумма', async () => {
    const text = toText(renderToStaticMarkup(<OrdersPage orders={await api.list()} navigate={noop} hrefOf={(number) => number} />));
    for (const sum of ['131 786 ₽', '43 980 ₽', '12 390 ₽']) expect(text).toContain(sum);
  });
});
