const rubles = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const rublesWithKopecks = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const dateTime = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** 13178600 → «131 786 ₽». Копейки показываем, только если они есть. */
export function money(kopecks: number): string {
  return (kopecks % 100 === 0 ? rubles : rublesWithKopecks).format(kopecks / 100);
}

const pluralRules = new Intl.PluralRules('ru-RU');
const POSITION_FORMS: Partial<Record<Intl.LDMLPluralRule, string>> = { one: 'позиция', few: 'позиции' };

/** 2 → «2 позиции», 9 → «9 позиций». */
export const positions = (count: number) => `${count} ${POSITION_FORMS[pluralRules.select(count)] ?? 'позиций'}`;

export const time = (iso: string) => dateTime.format(new Date(iso));
