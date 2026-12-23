import { money } from '../format';
import { type ItemView, itemView } from '../model/status';
import type { Order, OrderItem } from '../model/types';
import { ProductIcon } from './icons';

const NO_OFFER: Record<Exclude<ItemView, 'offered'>, { offer: string; price: string; eta: string }> = {
  queued: { offer: 'Ждёт подбора', price: 'Позже', eta: 'После подбора' },
  searching: { offer: 'Ищем подходящий товар', price: 'Уточняется', eta: 'После подбора' },
  unavailable: { offer: 'Не нашли у поставщиков', price: 'Нет цены', eta: 'Неизвестно' },
  excluded: { offer: 'Не вошла в заказ', price: 'Не в счёте', eta: 'Не отгружаем' },
};

export function ItemsTable({ order }: { order: Order }) {
  return (
    <section className="card items" aria-labelledby="items-title">
      <h2 id="items-title">Товары <span className="count">позиций в заявке: {order.items.length}</span></h2>
      <table>
        <thead>
          <tr>
            <th scope="col">Что запросили и что предлагаем</th>
            <th scope="col" className="num">Кол-во</th>
            <th scope="col" className="num">Цена</th>
            <th scope="col" className="num">Сумма</th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item) => <ItemRow key={item.id} item={item} view={itemView(item, order)} />)}
        </tbody>
      </table>
    </section>
  );
}

function ItemRow({ item, view }: { item: OrderItem; view: ItemView }) {
  const empty = view === 'offered' ? null : NO_OFFER[view];

  return (
    <tr id={`item-${item.id}`} className={`row-${view}`}>
      <td className="cell-offer">
        <div className="product">
          <span className="product-icon"><ProductIcon name={item.clientName} /></span>
          <div>
            <p className="requested"><span>{item.id}. Вы запросили:</span> {item.clientName}</p>
            {empty ? (
              <span className="badge badge-pending">{empty.offer}</span>
            ) : (
              <>
                <p className="offer"><span>Предлагаем:</span> {item.supplierName}</p>
                <p className="sku">Артикул {item.supplierSku}</p>
              </>
            )}
          </div>
        </div>
      </td>
      <td className="num" data-label="Кол-во">{item.quantity} {item.unit}</td>
      <td className="num" data-label="Цена">{empty ? <span className="muted">{empty.price}</span> : money(item.unitPriceKopecks ?? 0)}</td>
      <td className="num cell-sum" data-label="Сумма">{empty ? <span className="muted">{empty.price}</span> : money(item.lineTotalKopecks ?? 0)}</td>
      <td className="cell-eta" data-label="Отгрузка">
        {empty ? <span className="muted">{empty.eta}</span>
          : item.shipped ? <span className="badge badge-success">Отгружено</span>
          : (item.shippingEta ?? 'Срок уточняется')}
      </td>
    </tr>
  );
}
