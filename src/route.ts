import { DEFAULT_SCENARIO, type ScenarioId, TRAINING_ORDER, isScenario } from './api/demo';

export type Route = { page: 'orders' } | { page: 'order'; number: string };

/** Экран и состояние демо хранятся в адресе: ссылку можно переслать, «Назад» работает. */
export function parseRoute(search: string): Route {
  const params = new URLSearchParams(search);
  if (params.get('view') === 'orders') return { page: 'orders' };
  return { page: 'order', number: params.get('order') ?? TRAINING_ORDER };
}

export function parseScenario(search: string): ScenarioId {
  const id = new URLSearchParams(search).get('state');
  return isScenario(id) ? id : DEFAULT_SCENARIO;
}

/** Переходы внутри кабинета не сбрасывают выбранное состояние демо. */
export function keepScenario(url: string, search = location.search): string {
  const params = new URLSearchParams(url);
  const state = new URLSearchParams(search).get('state');
  if (state) params.set('state', state);
  return `?${params}`;
}

export const orderUrl = (number: string) => (number === TRAINING_ORDER ? '?' : `?order=${number}`);
