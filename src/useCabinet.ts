import { useCallback, useEffect, useState } from 'react';
import { type ScenarioId, createDemoApi, resolveScenario, scenariosFor } from './api/demo';
import { createHttpApi } from './api/http';
import type { Decision, Order } from './model/types';
import { orderUrl, parseRoute } from './route';

const API_URL: string | undefined = import.meta.env.VITE_API_URL;

/** Состояние кабинета: открытый экран, заявки и действия покупателя. */
export function useCabinet() {
  const [search, setSearch] = useState(location.search);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const route = parseRoute(search);

  const go = useCallback((url: string) => {
    history.pushState(null, '', url);
    setSearch(location.search);
  }, []);

  // Без адреса сервера работаем на учебных данных: так собрано публичное демо.
  const [{ api, demo }] = useState(() => {
    if (API_URL) return { api: createHttpApi(API_URL, import.meta.env.VITE_API_TOKEN ?? ''), demo: null };
    const demoApi = createDemoApi((number, id) => go(orderUrl(number, id)));
    return { api: demoApi, demo: demoApi };
  });

  const reload = useCallback(async () => {
    try {
      setOrders(await api.list());
      setError(null);
    } catch {
      setError('Не удалось загрузить заявки. Проверьте соединение и попробуйте ещё раз.');
    }
  }, [api]);

  useEffect(() => {
    const current = parseRoute(search);
    if (current.page === 'order') demo?.setScenario(current.number, resolveScenario(current.number, current.state));
    void reload();
  }, [demo, search, reload]);

  useEffect(() => {
    const onPopState = () => setSearch(location.search);
    const onFocus = () => void reload(); // статус мог измениться, пока вкладка была не активна
    addEventListener('popstate', onPopState);
    addEventListener('focus', onFocus);
    return () => {
      removeEventListener('popstate', onPopState);
      removeEventListener('focus', onFocus);
    };
  }, [reload]);

  const navigate = (url: string) => {
    go(url);
    scrollTo(0, 0);
  };

  const replace = (updated: Order) => setOrders((list) => list?.map((o) => (o.number === updated.number ? updated : o)) ?? null);
  const decide = async (number: string, decision: Decision) => {
    try {
      replace(await api.decide(number, decision));
    } catch (e) {
      await reload(); // решение мог принять кто-то другой: показываем свежий статус
      throw e;
    }
  };
  const ask = async (number: string, text: string) => replace(await api.ask(number, text));

  /** Из списка заявка открывается в том состоянии, в котором её оставили. */
  const hrefOf = (number: string) => orderUrl(number, demo?.scenarioOf(number));

  const demoMenu = demo && route.page === 'order' && scenariosFor(route.number).length > 0 && {
    current: resolveScenario(route.number, route.state),
    options: scenariosFor(route.number),
    onChange: (id: ScenarioId) => go(orderUrl(route.number, id)),
  };

  return { route, orders, error, reload, navigate, decide, ask, api, hrefOf, demoMenu };
}
