import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { SCENARIO_IDS, type ScenarioId, createDemoApi, trainingOrder } from '../src/api/demo';
import { OrderPage } from '../src/pages/OrderPage';
import { OrdersPage } from '../src/pages/OrdersPage';

const noop = () => undefined;
const asyncNoop = async () => undefined;
const api = createDemoApi('matching', noop);

beforeAll(() => void vi.stubGlobal('location', { search: '' }));

/** Весь экран текстом: без тегов и с обычными пробелами. */
const toText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function render(id: ScenarioId) {
  const html = renderToStaticMarkup(
    <OrderPage order={trainingOrder(id)} navigate={noop} decide={asyncNoop} ask={asyncNoop} api={api} />,
  );
  return { html, text: toText(html) };
}

describe('экраны', () => {
  it.each(SCENARIO_IDS)('%s: все 10 позиций на месте, нулевых цен нет', (id) => {
    const { html, text } = render(id);
    for (const item of trainingOrder(id).items) expect(html).toContain(`id="item-${item.id}"`);
    expect(text).not.toMatch(/(^|\D)0 ₽/);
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

  it('в списке заявок суммы есть только у подобранных', async () => {
    const text = toText(renderToStaticMarkup(<OrdersPage orders={await api.list()} navigate={noop} />));
    expect(text).toContain('131 786 ₽');
    expect(text.match(/Сумма позже/g)).toHaveLength(2);
  });
});
