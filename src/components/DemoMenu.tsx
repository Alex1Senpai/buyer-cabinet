import { useEffect, useRef } from 'react';
import { SCENARIOS, type ScenarioId } from '../api/demo';

interface Props {
  current: ScenarioId;
  options: ScenarioId[];
  onChange: (id: ScenarioId) => void;
}

/** Для проверяющего: в сборке с бэкендом этого меню нет, статус меняет учётная система. */
export function DemoMenu({ current, options, onChange }: Props) {
  const menu = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = () => menu.current?.removeAttribute('open');
    const onPointer = (event: PointerEvent) => {
      if (!menu.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !menu.current?.open) return;
      close();
      menu.current.querySelector('summary')?.focus();
    };
    addEventListener('pointerdown', onPointer);
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('pointerdown', onPointer);
      removeEventListener('keydown', onKey);
    };
  }, []);

  const choose = (id: ScenarioId) => {
    onChange(id);
    // На телефоне открытое меню закрывает полэкрана.
    if (matchMedia('(max-width: 600px)').matches) menu.current?.removeAttribute('open');
  };

  return (
    <details className="demo" ref={menu}>
      <summary>Демо<span className="demo-state">, состояние: {SCENARIOS[current].label}</span></summary>
      <div className="demo-options" role="group" aria-label="Состояние заявки">
        {options.map((id) => (
          <button key={id} type="button" aria-pressed={id === current} onClick={() => choose(id)}>
            {SCENARIOS[id].label}
          </button>
        ))}
      </div>
    </details>
  );
}
