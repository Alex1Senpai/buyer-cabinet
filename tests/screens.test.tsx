import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ItemsTable } from '../src/components/ItemsTable';
import { StatusPanel } from '../src/components/StatusPanel';
import { SummaryCard } from '../src/components/SummaryCard';
import { order } from '../src/model/order';
import { SCENARIOS, type ScenarioId } from '../src/model/status';

const noop = () => undefined;

/** Весь экран текстом: без тегов и с обычными пробелами. */
function render(id: ScenarioId) {
  const { state } = SCENARIOS[id];
  const html = renderToStaticMarkup(
    <>
      <StatusPanel order={order} state={state} onContinue={noop} onWait={noop} />
      <SummaryCard order={order} state={state} />
      <ItemsTable order={order} state={state} />
    </>,
  );
  return { html, text: html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') };
}

describe('экраны', () => {
  it.each(Object.keys(SCENARIOS) as ScenarioId[])('%s: все 10 позиций на месте, нулевых цен нет', (id) => {
    const { html, text } = render(id);
    for (const item of order.items) expect(html).toContain(`id="item-${item.id}"`);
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
});
