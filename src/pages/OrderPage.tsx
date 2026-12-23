import type { OrdersApi } from '../api/api';
import { ItemsTable } from '../components/ItemsTable';
import { Link } from '../components/Link';
import { HistoryCard, PayerCard, QuestionCard } from '../components/SideCards';
import { StatusPanel } from '../components/StatusPanel';
import { SummaryCard } from '../components/SummaryCard';
import type { Decision, Order } from '../model/types';

interface Props {
  order: Order;
  navigate: (url: string) => void;
  decide: (decision: Decision) => Promise<void>;
  ask: (text: string) => Promise<void>;
  api: Pick<OrdersApi, 'invoiceHref' | 'fetchInvoice'>;
}

/** Порядок в разметке совпадает с порядком на телефоне: статус, деньги, товары, остальное. */
export function OrderPage({ order, navigate, decide, ask, api }: Props) {
  return (
    <>
      <div className="heading">
        <Link to="?view=orders" navigate={navigate} className="back">← Все заявки</Link>
        <h1 tabIndex={-1}>Заявка № {order.number}</h1>
        {order.isExample && <span className="badge">Пример</span>}
      </div>
      <div className="layout">
        <StatusPanel order={order} decide={decide} />
        <SummaryCard order={order} api={api} />
        <ItemsTable order={order} />
        <div className="side">
          <HistoryCard events={order.events} />
          <QuestionCard questions={order.questions} ask={ask} />
        </div>
        <PayerCard payer={order.payer} />
      </div>
    </>
  );
}
