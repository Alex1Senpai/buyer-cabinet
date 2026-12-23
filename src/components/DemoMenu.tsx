import { SCENARIOS, SCENARIO_IDS, type ScenarioId } from '../api/demo';

interface Props {
  current: ScenarioId;
  onChange: (id: ScenarioId) => void;
}

/** Для проверяющего: в сборке с бэкендом этого меню нет, статус меняет учётная система. */
export function DemoMenu({ current, onChange }: Props) {
  return (
    <details className="demo">
      <summary>Демо<span className="demo-state">, состояние: {SCENARIOS[current].label}</span></summary>
      <div className="demo-options" role="group" aria-label="Состояние заявки">
        {SCENARIO_IDS.map((id) => (
          <button key={id} type="button" aria-pressed={id === current} onClick={() => onChange(id)}>
            {SCENARIOS[id].label}
          </button>
        ))}
      </div>
    </details>
  );
}
