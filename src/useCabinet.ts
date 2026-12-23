import { useCallback, useEffect, useState } from 'react';
import { type ScenarioId, createDemoApi } from './api/demo';
import { createHttpApi } from './api/http';
import type { Decision, Order } from './model/types';
import { type Route, parseRoute, parseScenario } from './route';

const API_URL: string | undefined = import.meta.env.VITE_API_URL;

/** Состояние кабинета: открытый экран, заявки и действия покупателя. */
export function useCabinet() {
  const [route, setRoute] = useState<Route>(() => parseRoute(location.search));
  const [scenario, setScenario] = useState(() => parseScenario(location.search));
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const showScenario = useCallback((id: ScenarioId) => {
    history.pushState(null, '', `?state=${id}`);
    setScenario(id);
    setRoute(parseRoute(location.search));
  }, []);

  // Без адреса сервера работаем на учебных данных: так собрано публичное демо.
  const [{ api, demo }] = useState(() => {
    if (API_URL) return { api: createHttpApi(API_URL, import.meta.env.VITE_API_TOKEN ?? ''), demo: null };
    const demoApi = createDemoApi(scenario, showScenario);
    return { api: demoApi, demo: demoApi };
  });

  const reload = useCallback(
    async () => {
      try {
        setOrders(await api.list());
        setError(null);
      } catch {
        setError('Не удалось загрузить заявки. Проверьте соединение и попробуйте ещё раз.');
      }
    },
    [api],
  );

  useEffect(() => {
    demo?.setScenario(scenario);
    void reload();
  }, [demo, scenario, reload]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(location.search));
      setScenario(parseScenario(location.search));
    };
    const onFocus = () => void reload(); // статус мог измениться, пока вкладка была не активна
    addEventListener('popstate', onPopState);
    addEventListener('focus', onFocus);
    return () => {
      removeEventListener('popstate', onPopState);
      removeEventListener('focus', onFocus);
    };
  }, [reload]);

  const navigate = (url: string) => {
    history.pushState(null, '', url);
    setRoute(parseRoute(location.search));
    setScenario(parseScenario(location.search));
    scrollTo(0, 0);
  };

  const replace = (updated: Order) => setOrders((list) => list?.map((o) => (o.number === updated.number ? updated : o)) ?? null);
  const decide = async (number: string, decision: Decision) => replace(await api.decide(number, decision));
  const ask = async (number: string, text: string) => replace(await api.ask(number, text));

  return { route, orders, error, reload, navigate, decide, ask, api, demo: demo && { scenario, showScenario } };
}
