import { useRef, useState } from 'react';
import { money, positions } from '../format';
import { STAGES, buyerMessage, offeredItems, openItem, pendingShipments, stepView, totalKopecks } from '../model/status';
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
  const shipments = pendingShipments(order);
  const needsDecision = order.stage === 'agreement';

  const onDecide = async (decision: Decision) => {
    setBusy(true);
    setError(null);
    try {
      await decide(decision);
      title.current?.focus(); // кнопки исчезли, переводим фокус на новый статус
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Сервер не ответил');
      title.current?.focus();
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
            {needsDecision && !open && (
              <div className="buttons">
                <div>
                  <button type="button" className="button primary" disabled={busy} aria-describedby="confirm-hint" onClick={() => void onDecide('confirm')}>Подтвердить состав</button>
                  <p id="confirm-hint" className="note">{positions(offeredItems(order).length)} на {money(totalKopecks(order))}. Можно сразу оплатить.</p>
                </div>
              </div>
            )}
            {needsDecision && open && (
              <div className="buttons">
                <div>
                  <button type="button" className="button primary" disabled={busy} aria-describedby="exclude-hint" onClick={() => void onDecide('exclude')}>Продолжить без неё</button>
                  <p id="exclude-hint" className="note">{positions(offeredItems(order).length)} на {money(totalKopecks(order))}. Можно сразу оплатить.</p>
                </div>
                <div>
                  <button type="button" className="button" disabled={busy} aria-describedby="search-hint" onClick={() => void onDecide('search')}>Искать дальше</button>
                  <p id="search-hint" className="note">Весь заказ подождёт. Оплатить пока нельзя.</p>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="no-action"><CheckIcon /> От вас сейчас ничего не требуется</p>
        )}
      </div>

      {error && <p className="action" role="alert"><strong>Решение не сохранено.</strong> {error}. Выше показан текущий статус.</p>}

      {order.stage !== 'accepted' && shipments.length > 0 && (
        <dl className="shipments" aria-label="Когда отгрузим">
          {shipments.map(({ eta, count }) => <div key={eta}><dt>Отгрузим {positions(count)}</dt><dd>{eta}</dd></div>)}
        </dl>
      )}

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
