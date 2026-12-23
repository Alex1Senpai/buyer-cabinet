import { money } from '../format';
import { type Order, sumKopecks } from '../model/order';
import { type OrderState, itemView, paymentMessage } from '../model/status';

interface Props {
  order: Order;
  state: OrderState;
}

function totalNote(state: OrderState): string {
  if (state.openItems === 'excluded') return 'Сумма окончательная. Позиция без предложения в заказ не вошла.';
  if (state.openItems === 'unavailable') return 'Сумма не изменится, если продолжить без неподобранной позиции.';
  return `Цена пока известна не для всех позиций, поэтому итог может вырасти. Закончим подбор и обновим сумму и счёт.`;
}

export function SummaryCard({ order, state }: Props) {
  const offered = order.items.filter((item) => itemView(item, state) === 'offered');
  const payment = paymentMessage(state);
  const hasPrices = offered.length > 0;

  return (
    <aside className="card summary" aria-label="Сумма, оплата и счёт">
      {hasPrices ? (
        <>
          <p className="caption">
            {state.openItems === 'excluded' ? `Итого, ${offered.length} позиций` : `Итого по ${offered.length} из ${order.totalCount} позиций`}
          </p>
          <p className="total">{money(sumKopecks(offered))}</p>
          <p className="note">{totalNote(state)}</p>
        </>
      ) : (
        <>
          <p className="caption">Итого</p>
          <p className="total total-empty">Ещё не рассчитано</p>
          <p className="note">Посчитаем, когда подберём товары.</p>
        </>
      )}

      <div className="payment">
        <span className="caption">Оплата</span>
        <span className={`badge badge-${payment.tone}`}>{payment.label}</span>
        <p className="note">{payment.hint}</p>
      </div>

      {hasPrices && (
        <div className="invoice">
          <a
            className={`button ${payment.tone === 'attention' ? 'primary' : ''}`}
            href={`./${order.invoice.filename}`}
            download={`Счёт-${order.invoice.number}.pdf`}
          >
            Скачать счёт, PDF
          </a>
          <p className="note">№ {order.invoice.number}, на {offered.length} подобранных позиций. {order.invoice.note}</p>
        </div>
      )}
    </aside>
  );
}
