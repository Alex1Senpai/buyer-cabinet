import { useState } from 'react';
import type { OrdersApi } from '../api/api';
import { money, positions } from '../format';
import { offeredItems, openItem, paymentMessage, totalKopecks } from '../model/status';
import type { Order } from '../model/types';
import { DownloadIcon } from './icons';

interface Props {
  order: Order;
  api: Pick<OrdersApi, 'invoiceHref' | 'fetchInvoice'>;
}

function totalNote(order: Order, offered: number): string {
  if (offered === 0) return 'Посчитаем, когда подберём товары.';
  if (!openItem(order)) return order.stage === 'matching' || order.stage === 'agreement' ? 'Цены известны для всех позиций.' : 'Сумма окончательная.';
  switch (order.openItems) {
    case 'excluded':
      return 'Сумма окончательная.';
    case 'unavailable':
      return 'Сумма не изменится, если продолжить без неподобранной позиции.';
    case 'searching':
      return 'Итог может вырасти, когда найдём товар. Тогда обновим сумму и счёт.';
  }
}

const OPEN_PRICE = { searching: 'уточняется', unavailable: 'нет цены', excluded: 'не в заказе' } as const;

export function SummaryCard({ order, api }: Props) {
  const [failed, setFailed] = useState(false);
  const offered = offeredItems(order).length;
  const payment = paymentMessage(order);
  const { invoice } = order;
  const open = openItem(order);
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
        {offered === 0 ? 'Итого' : !open || order.openItems === 'excluded' ? `Итого, ${positions(offered)}` : `Итого по ${offered} из ${order.items.length} позиций`}
      </p>
      <p className={`total ${offered === 0 ? 'total-empty' : ''}`}>{offered === 0 ? 'Ещё не рассчитано' : money(totalKopecks(order))}</p>
      {offered > 0 && open && (
        <dl className="breakdown">
          <div><dt>{positions(offered)} с ценой</dt><dd>{money(totalKopecks(order))}</dd></div>
          <div className={`breakdown-${order.openItems}`}><dt>{open.clientName}, {open.quantity}{'\u00a0'}{open.unit}</dt><dd>{OPEN_PRICE[order.openItems]}</dd></div>
        </dl>
      )}
      <p className="note">{totalNote(order, offered)}</p>

      <div className="payment">
        <span className="caption">Оплата</span>
        <span className={`badge badge-${payment.tone}`}>{payment.label}</span>
        <p className="note">{payment.hint}</p>
      </div>

      {!invoice && offered > 0 && <p className="note">PDF-счёт есть только у учебной заявки №{'\u00a0'}853933.</p>}
      {invoice && (
        <div className="invoice">
          {api.invoiceHref ? (
            <a className={buttonClass} href={api.invoiceHref} download={fileName}>{buttonText}</a>
          ) : (
            <button type="button" className={buttonClass} onClick={() => void download()}>{buttonText}</button>
          )}
          {failed && <p className="error" role="alert">Не получилось скачать счёт. Попробуйте ещё раз.</p>}
          <p className="note">№ {invoice.number}, на {positions(offered)}. {invoice.note}</p>
        </div>
      )}
    </section>
  );
}
