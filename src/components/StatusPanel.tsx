import { useRef, useState } from 'react';
import { STAGES, buyerMessage, openItem, stepView } from '../model/status';
import type { Decision, Order } from '../model/types';
import { CheckIcon } from './icons';

interface Props {
  order: Order;
  decide: (decision: Decision) => Promise<void>;
}

const STEP_TEXT = { done: 'пройден', current: 'сейчас', blocked: 'ждёт оплаты', upcoming: 'впереди' } as const;

export function StatusPanel({ order, decide }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const message = buyerMessage(order);
  const open = openItem(order);
  const needsDecision = order.stage === 'agreement';

  const onDecide = async (decision: Decision) => {
    setBusy(true);
    setError(null);
    try {
      await decide(decision);
      title.current?.focus(); // кнопки исчезли, переводим фокус на новый статус
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не получилось сохранить решение');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="status" aria-labelledby="status-title">
      <div aria-live="polite">
        <h2 id="status-title" ref={title} tabIndex={-1}>{message.title}</h2>
        <p className="lead">
          {message.now}
          {open && (order.stage === 'matching' || needsDecision) && <> <a href={`#item-${open.id}`}>Показать в списке</a></>}
        </p>

        {message.action ? (
          <div className="action">
            <strong>Нужно ваше действие</strong>
            <p>{message.action}</p>
            {needsDecision && (
              <div className="buttons">
                <button type="button" className="button primary" disabled={busy} onClick={() => void onDecide('exclude')}>Продолжить без неё</button>
                <button type="button" className="button" disabled={busy} onClick={() => void onDecide('search')}>Искать дальше</button>
              </div>
            )}
            {error && <p className="error" role="alert">{error}</p>}
          </div>
        ) : (
          <p className="no-action"><CheckIcon /> От вас сейчас ничего не требуется</p>
        )}
      </div>

      <ol className="steps">
        {STAGES.map((stage) => {
          const view = stepView(stage.id, order);
          return (
            <li key={stage.id} className={`step step-${view}`} aria-current={view === 'current' || view === 'blocked' ? 'step' : undefined}>
              <span className="step-label">{stage.label}</span>
              <span className={view === 'blocked' ? 'step-hint' : 'visually-hidden'}><span className="visually-hidden">, </span>{STEP_TEXT[view]}</span>
            </li>
          );
        })}
      </ol>
      <p className="next"><strong>Что дальше.</strong> {message.next}</p>
    </section>
  );
}
