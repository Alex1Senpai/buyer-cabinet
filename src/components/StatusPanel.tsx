import { useRef } from 'react';
import type { Order } from '../model/order';
import { type OrderState, STAGES, buyerMessage, isShipped, itemView, stepView } from '../model/status';

interface Props {
  order: Order;
  state: OrderState;
  onContinue: () => void;
  onWait: () => void;
}

const STEP_TEXT = { done: 'пройден', current: 'сейчас', blocked: 'ждёт оплаты', upcoming: 'впереди' } as const;

export function StatusPanel({ order, state, onContinue, onWait }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  // Кнопки после решения исчезают: переводим фокус на новый статус, чтобы не потерять место на странице.
  const decide = (action: () => void) => () => {
    action();
    title.current?.focus();
  };

  const offered = order.items.filter((item) => itemView(item, state) === 'offered').length;
  const openItem = order.items.find((item) => item.status === 'pending');
  const message = buyerMessage(state, {
    total: order.totalCount,
    offered,
    shipped: order.items.filter((item) => isShipped(item, state)).length,
    openItem: openItem?.clientName ?? '',
  });
  const showItemLink = openItem && (state.stage === 'matching' || state.stage === 'agreement');

  return (
    <section className="card status" aria-labelledby="status-title">
      <ol className="steps">
        {STAGES.map((stage) => {
          const view = stepView(stage.id, state);
          return (
            <li key={stage.id} className={`step step-${view}`} aria-current={view === 'current' || view === 'blocked' ? 'step' : undefined}>
              <span className="step-label">{stage.label}</span>
              <span className={view === 'blocked' ? 'step-hint' : 'visually-hidden'}><span className="visually-hidden">, </span>{STEP_TEXT[view]}</span>
            </li>
          );
        })}
      </ol>

      <div aria-live="polite">
        <h2 id="status-title" ref={title} tabIndex={-1}>{message.title}</h2>
        <p className="lead">
          {message.now}
          {showItemLink && <> <a href={`#item-${openItem.id}`}>Показать в списке</a></>}
        </p>

        {message.action ? (
          <div className="action">
            <strong>Нужно ваше действие</strong>
            <p>{message.action}</p>
            {state.openItems === 'unavailable' && (
              <div className="buttons">
                <button type="button" className="button primary" onClick={decide(onContinue)}>Продолжить без неё</button>
                <button type="button" className="button" onClick={decide(onWait)}>Искать дальше</button>
              </div>
            )}
          </div>
        ) : (
          <p className="no-action">От вас сейчас ничего не требуется.</p>
        )}

        <p className="next"><span>Что дальше</span>{message.next}</p>
      </div>
    </section>
  );
}
