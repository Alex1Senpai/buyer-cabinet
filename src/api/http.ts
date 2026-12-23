import type { Order } from '../model/types';
import type { OrdersApi } from './api';

/** Клиент бэкенда. Входа в прототипе нет, поэтому токен учебного покупателя задаётся при сборке. */
export function createHttpApi(baseUrl: string, token: string): OrdersApi {
  async function request(path: string, body?: unknown): Promise<Response> {
    const response = await fetch(`${baseUrl}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { Authorization: `Bearer ${token}`, ...(body !== undefined && { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const { detail } = await response.json().catch(() => ({ detail: null }));
      throw new Error(typeof detail === 'string' ? detail : 'Сервер не смог выполнить запрос');
    }
    return response;
  }
  const json = async <T>(path: string, body?: unknown) => (await request(path, body)).json() as Promise<T>;

  return {
    list: () => json<Order[]>('/orders'),
    decide: (number, decision) => json<Order>(`/orders/${number}/decision`, { decision }),
    ask: (number, text) => json<Order>(`/orders/${number}/questions`, { text }),
    invoiceHref: null,
    fetchInvoice: async (order) => URL.createObjectURL(await (await request(`/orders/${order.number}/invoice`)).blob()),
  };
}
