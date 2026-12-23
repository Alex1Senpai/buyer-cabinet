import { TRAINING_ORDER } from './api/demo';

export type Route = { page: 'orders' } | { page: 'order'; number: string; state: string | null };

/** Экран и состояние демо хранятся в адресе: ссылку можно переслать, «Назад» работает. */
export function parseRoute(search: string): Route {
  const params = new URLSearchParams(search);
  if (params.get('view') === 'orders') return { page: 'orders' };
  return { page: 'order', number: params.get('order') ?? TRAINING_ORDER, state: params.get('state') };
}

/** Состояние в адресе относится к той заявке, которая открыта. */
export function orderUrl(number: string, state?: string): string {
  const params = new URLSearchParams();
  if (number !== TRAINING_ORDER) params.set('order', number);
  if (state) params.set('state', state);
  return `?${params}`;
}
