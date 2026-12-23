const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const rublesWithKopecks = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });

/** 13178600 → «131 786 ₽». Копейки показываем, только если они есть. */
export function money(kopecks: number): string {
  return (kopecks % 100 === 0 ? rubles : rublesWithKopecks).format(kopecks / 100);
}
