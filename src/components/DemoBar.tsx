import { SCENARIOS, type ScenarioId } from '../model/status';

interface Props {
  current: ScenarioId;
  onChange: (id: ScenarioId) => void;
}

/** Панель для проверяющего. В настоящем кабинете её не будет: статус придёт с сервера. */
export function DemoBar({ current, onChange }: Props) {
  return (
    <nav className="demo" aria-label="Демонстрация состояний">
      <div className="page demo-inner">
        <span className="demo-title">Демо: состояние заявки</span>
        <div className="demo-options">
          {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => (
            <button key={id} type="button" aria-pressed={id === current} onClick={() => onChange(id)}>
              {SCENARIOS[id].label}
            </button>
          ))}
        </div>
      </div>
    </nav>
  );
}
