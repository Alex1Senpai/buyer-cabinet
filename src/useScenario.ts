import { useEffect, useState } from 'react';
import { type ScenarioId, parseScenario } from './model/status';

/** Состояние демо хранится в адресе: ссылку на любой экран можно переслать, «Назад» работает. */
export function useScenario(): [ScenarioId, (id: ScenarioId) => void] {
  const [scenario, setScenario] = useState(() => parseScenario(location.search));

  useEffect(() => {
    const onPopState = () => setScenario(parseScenario(location.search));
    addEventListener('popstate', onPopState);
    return () => removeEventListener('popstate', onPopState);
  }, []);

  const change = (id: ScenarioId) => {
    history.pushState(null, '', `?state=${id}`);
    setScenario(id);
  };
  return [scenario, change];
}
