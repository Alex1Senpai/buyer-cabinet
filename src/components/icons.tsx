import type { ReactNode } from 'react';

function Icon({ children, size = 24 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export const Logo = () => <Icon size={26}><path d="M4 8h9a5 5 0 0 1 5 5v7M4 14h6a2 2 0 0 1 2 2v4M2.5 6.5v9M10.5 21.5h9" /></Icon>;
export const DownloadIcon = () => <Icon size={20}><path d="M12 4v11m0 0 4-4m-4 4-4-4M5 20h14" /></Icon>;
export const CheckIcon = () => <Icon size={20}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>;

/** Рисунки фасонных частей. Тип определяем по первому слову названия. */
const FITTINGS: Record<string, ReactNode> = {
  труба: <path d="M7 8.5h13v7H7M7 8.5c-1.7 0-3 1.6-3 3.5s1.3 3.5 3 3.5 3-1.6 3-3.5-1.3-3.5-3-3.5Z" />,
  отвод: <path d="M4 6h5a9 9 0 0 1 9 9v5M4 13h4a3 3 0 0 1 3 3v4M4 4.5v10M9.5 20h10" />,
  тройник: <path d="M3 13h18M3 20h18M3 11.5v10M21 11.5v10M8.5 13l4-8M15.5 13l3-6M11.5 4l8 4" />,
  муфта: <path d="M3 9h4M3 15h4M17 9h4M17 15h4M7 6.5h10v11H7zM12 6.5v11" />,
  заглушка: <path d="M4 8.5h9M4 15.5h9M13 6h4a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-4z" />,
  клапан: <path d="M3 8h18v8H3zM9 8l5 8M9 5v3M6.5 5h5" />,
};
const OTHER = <path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" />;

export function ProductIcon({ name }: { name: string }) {
  return <Icon size={26}>{FITTINGS[name.split(' ')[0].toLowerCase()] ?? OTHER}</Icon>;
}
