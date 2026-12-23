import { Link } from '../components/Link';
import { money } from '../format';
import { STAGES, buyerMessage, isFullyShipped, offeredItems, paymentMessage, totalKopecks } from '../model/status';
import type { Order } from '../model/types';

interface Props {
  orders: Order[];
  navigate: (url: string) => void;
  hrefOf: (number: string) => string;
}

export function OrdersPage({ orders, navigate, hrefOf }: Props) {
  return (
    <>
      <h1 tabIndex={-1}>Заявки</h1>
      <ul className="orders">
        {orders.map((order) => {
          const { action } = buyerMessage(order);
          const payment = paymentMessage(order);
          return (
            <li key={order.number} className="card order">
              <div>
                <h2>
                  <Link to={hrefOf(order.number)} navigate={navigate}>№ {order.number}</Link>
                  {order.isExample && <span className="badge example">Пример</span>}
                </h2>
                <p className="note">Позиций: {order.items.length}</p>
              </div>
              <div>
                <p>{isFullyShipped(order) ? 'Заказ отгружен' : STAGES.find((stage) => stage.id === order.stage)?.label}</p>
                <p className={action ? 'attention' : 'note'}>{action ? 'Нужно ваше действие' : 'Действий не требуется'}</p>
              </div>
              <div className="order-sum">
                <p className="order-total">{offeredItems(order).length > 0 ? money(totalKopecks(order)) : 'Сумма позже'}</p>
                <p className="note">Оплата: <span className={`badge badge-${payment.tone}`}>{payment.label}</span></p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="note">Заявки с пометкой «Пример» составлены из товаров учебной заявки по тем же ценам. PDF-счёта у них нет.</p>
    </>
  );
}
