import { useState } from 'react';
import type { OrdersApi } from '../api/api';
import { money } from '../format';
import { offeredItems, paymentMessage, totalKopecks } from '../model/status';
import type { Order } from '../model/types';
import { DownloadIcon } from './icons';

interface Props {
  order: Order;
  api: Pick<OrdersApi, 'invoiceHref' | 'fetchInvoice'>;
}

function totalNote(order: Order, offered: number): string {
  if (offered === 0) return 'Посчитаем, когда подберём товары.';
  switch (order.openItems) {
    case 'excluded':
      return 'Сумма окончательная. Позиция без предложения в заказ не вошла.';
    case 'unavailable':
      return 'Сумма не изменится, если продолжить без неподобранной позиции.';
    case 'searching':
      return 'Цена пока известна не для всех позиций, поэтому итог может вырасти. Закончим подбор и обновим сумму и счёт.';
  }
}

export function SummaryCard({ order, api }: Props) {
  const [failed, setFailed] = useState(false);
  const offered = offeredItems(order).length;
  const payment = paymentMessage(order);
  const { invoice } = order;
  const fileName = `Счёт-${invoice?.number}.pdf`;
  const buttonClass = `button ${payment.tone === 'attention' ? 'primary' : ''}`;
  const buttonText = <><DownloadIcon /> Скачать счёт, PDF</>;

  const download = async () => {
    setFailed(false);
    try {
      const link = document.createElement('a');
      link.href = await api.fetchInvoice(order);
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
    } catch {
      setFailed(true);
    }
  };

  return (
    <section className="card summary" aria-label="Сумма, оплата и счёт">
      <p className="caption">
        {offered === 0 ? 'Итого' : order.openItems === 'excluded' ? `Итого, ${offered} позиций` : `Итого по ${offered} из ${order.items.length} позиций`}
      </p>
      <p className={`total ${offered === 0 ? 'total-empty' : ''}`}>{offered === 0 ? 'Ещё не рассчитано' : money(totalKopecks(order))}</p>
      <p className="note">{totalNote(order, offered)}</p>

      <div className="payment">
        <span className="caption">Оплата</span>
        <span className={`badge badge-${payment.tone}`}>{payment.label}</span>
        <p className="note">{payment.hint}</p>
      </div>

      {invoice && (
        <div className="invoice">
          {api.invoiceHref ? (
            <a className={buttonClass} href={api.invoiceHref} download={fileName}>{buttonText}</a>
          ) : (
            <button type="button" className={buttonClass} onClick={() => void download()}>{buttonText}</button>
          )}
          {failed && <p className="error" role="alert">Не получилось скачать счёт. Попробуйте ещё раз.</p>}
          <p className="note">№ {invoice.number}, на {offered} подобранных позиций. {invoice.note}</p>
        </div>
      )}
    </section>
  );
}
