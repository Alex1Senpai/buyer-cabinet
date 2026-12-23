import type { Order } from '../model/order';
import { type OrderState, STAGES, buyerMessage, itemView, stepView } from '../model/status';

interface Props {
  order: Order;
  state: OrderState;
  onContinue: () => void;
  onWait: () => void;
}

const STEP_TEXT = { done: 'пройден', current: 'сейчас', upcoming: 'впереди' } as const;

export function StatusPanel({ order, state, onContinue, onWait }: Props) {
  const offered = order.items.filter((item) => itemView(item, state) === 'offered').length;
  const openItem = order.items.find((item) => item.status === 'pending');
  const message = buyerMessage(state, offered, order.totalCount, openItem?.clientName ?? '');

  return (
    <section className="card status" aria-labelledby="status-title">
      <ol className="steps">
        {STAGES.map((stage) => {
          const view = stepView(stage.id, state);
          return (
            <li key={stage.id} className={`step step-${view}`} aria-current={view === 'current' ? 'step' : undefined}>
              <span className="step-label">{stage.label}</span>
              <span className="visually-hidden">, {STEP_TEXT[view]}</span>
            </li>
          );
        })}
      </ol>

      <div aria-live="polite">
        <h2 id="status-title">{message.title}</h2>
        <p className="lead">{message.now}</p>

        {message.action ? (
          <div className="action">
            <strong>Нужно ваше действие</strong>
            <p>{message.action}</p>
            {state.openItems === 'unavailable' && (
              <div className="buttons">
                <button type="button" className="button primary" onClick={onContinue}>Продолжить без неё</button>
                <button type="button" className="button" onClick={onWait}>Искать дальше</button>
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
