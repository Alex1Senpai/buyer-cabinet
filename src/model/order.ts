import data from './order.json';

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
  status: 'matched' | 'pending';
}

export interface Order {
  number: string;
  totalCount: number;
  totalKopecks: number;
  payer: { name: string; inn: string; kpp: string; address: string; email: string; note: string };
  invoice: { number: string; filename: string; note: string };
  items: OrderItem[];
}

// Единственное место, где приложение узнаёт о данных. С бэкендом здесь будет запрос к API.
export const order = data as Order;

/** Сумма только по позициям с ценой. Считаем в целых копейках, чтобы не терять точность. */
export function sumKopecks(items: OrderItem[]): number {
  return items.reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0);
}
