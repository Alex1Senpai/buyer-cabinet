import type { Decision, Order } from '../model/types';

/** Интерфейс не знает, откуда данные: из учебного файла или с сервера. */
export interface OrdersApi {
  list(): Promise<Order[]>;
  decide(number: string, decision: Decision): Promise<Order>;
  ask(number: string, text: string): Promise<Order>;
  /** Прямая ссылка на PDF. null, если файл отдаётся только с токеном: тогда нужен fetchInvoice. */
  invoiceHref: string | null;
  /** Загружает PDF и возвращает временный blob-адрес. */
  fetchInvoice(order: Order): Promise<string>;
}
