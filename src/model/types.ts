/** Те же имена полей отдаёт бэкенд, см. backend/app/schemas.py. */
export type Stage = 'accepted' | 'matching' | 'agreement' | 'assembly' | 'shipping';
export type Payment = 'unpaid' | 'paid';
/** Что происходит с позициями, на которые нет предложения. */
export type OpenItems = 'searching' | 'unavailable' | 'excluded';
export type Decision = 'exclude' | 'search';

export interface OrderItem {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  shipped: boolean;
}

export interface LogEntry {
  text: string;
  /** null в демо: в учебных данных нет дат, а выдумывать их не стоит. */
  at: string | null;
}

export interface Order {
  number: string;
  /** Заявка-пример для списка, её нет в учебных данных. */
  isExample: boolean;
  stage: Stage;
  payment: Payment;
  openItems: OpenItems;
  payer: { name: string; inn: string; kpp: string; address: string; email: string; note: string };
  invoice: { number: string; note: string } | null;
  items: OrderItem[];
  events: LogEntry[];
  questions: LogEntry[];
}
