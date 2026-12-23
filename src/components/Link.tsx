import type { MouseEvent, ReactNode } from 'react';

interface Props {
  to: string;
  navigate: (url: string) => void;
  className?: string;
  children: ReactNode;
}

/** Обычная ссылка, но без перезагрузки страницы. Ctrl+клик и средняя кнопка работают как всегда. */
export function Link({ to, navigate, className, children }: Props) {
  const onClick = (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(to);
  };
  return <a href={to} className={className} onClick={onClick}>{children}</a>;
}
