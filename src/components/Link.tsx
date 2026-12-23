import type { MouseEvent, ReactNode } from 'react';
import { keepScenario } from '../route';

interface Props {
  to: string;
  navigate: (url: string) => void;
  className?: string;
  children: ReactNode;
}

/** Обычная ссылка, но без перезагрузки страницы. Ctrl+клик и средняя кнопка работают как всегда. */
export function Link({ to, navigate, className, children }: Props) {
  const url = keepScenario(to);
  const onClick = (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(url);
  };
  return <a href={url} className={className} onClick={onClick}>{children}</a>;
}
