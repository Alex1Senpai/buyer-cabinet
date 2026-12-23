import { money } from '../format';
import type { Order, OrderItem } from '../model/order';
import { type ItemView, type OrderState, isShipped, itemView, shippingText } from '../model/status';

interface Props {
  order: Order;
  state: OrderState;
}

const NO_OFFER: Record<Exclude<ItemView, 'offered'>, { offer: string; price: string; eta: string }> = {
  queued: { offer: 'Ждёт подбора', price: 'Позже', eta: 'После подбора' },
  searching: { offer: 'Ищем подходящий товар', price: 'Уточняется', eta: 'После подбора' },
  unavailable: { offer: 'Не нашли у поставщиков', price: 'Нет цены', eta: 'Неизвестно' },
  excluded: { offer: 'Не вошла в заказ', price: 'Не в счёте', eta: 'Не отгружаем' },
};

export function ItemsTable({ order, state }: Props) {
  return (
    <section className="card items" aria-labelledby="items-title">
      <h2 id="items-title">Товары <span className="count">{order.totalCount} позиций в заявке</span></h2>
      <table>
        <thead>
          <tr>
            <th scope="col">№</th>
            <th scope="col">Вы запросили</th>
            <th scope="col">Мы предлагаем</th>
            <th scope="col" className="num">Кол-во</th>
            <th scope="col" className="num">Цена</th>
            <th scope="col" className="num">Сумма</th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => (
            <ItemRow key={item.id} item={item} view={itemView(item, state)} shipping={shippingText(item, state)} shipped={isShipped(item, state)} />
          ))}
        </tbody>
      </table>
    </section>
  );
}

interface RowProps {
  item: OrderItem;
  view: ItemView;
  shipping: string;
  shipped: boolean;
}

function ItemRow({ item, view, shipping, shipped }: RowProps) {
  const offered = view === 'offered' && item.unitPriceKopecks !== null && item.lineTotalKopecks !== null;
  const empty = view === 'offered' ? null : NO_OFFER[view];

  return (
    <tr id={`item-${item.id}`} className={`row-${view}`}>
      <td className="cell-id">{item.id}</td>
      <td className="cell-client" data-label="Вы запросили">{item.clientName}</td>
      <td className="cell-offer" data-label="Мы предлагаем">
        {offered ? (
          <>
            {item.supplierName}
            <span className="sku">Артикул {item.supplierSku}</span>
          </>
        ) : (
          <span className="badge badge-pending">{empty?.offer}</span>
        )}
      </td>
      <td className="num" data-label="Кол-во">{item.quantity} {item.unit}</td>
      <td className="num" data-label="Цена">{offered ? `${money(item.unitPriceKopecks!)} / ${item.unit}` : <span className="muted">{empty?.price}</span>}</td>
      <td className="num cell-sum" data-label="Сумма">{offered ? money(item.lineTotalKopecks!) : <span className="muted">{empty?.price}</span>}</td>
      <td data-label="Отгрузка">{offered ? <span className={shipped ? 'badge badge-success' : undefined}>{shipping}</span> : <span className="muted">{empty?.eta}</span>}</td>
    </tr>
  );
}
