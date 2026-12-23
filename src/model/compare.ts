/** Сравнивает параметры, которые прямо написаны в двух названиях. Ничего не додумывает: не нашли параметр, молчим. */

interface Param {
  key: string;
  /** Значение в единой записи: по нему сравниваем. */
  value: string;
  /** Как написано в названии: это показываем. */
  text: string;
}

export interface Comparison {
  /** «Ду110 = DN110», если записано по-разному, иначе просто «DN110». */
  same: string[];
  different: string[];
  /** Есть только в предложении: покупатель этого не указывал. */
  added: string[];
  /** Есть только в запросе: в названии поставщика этого нет. */
  missing: string[];
}

const number = (text: string) => String(Number(text.replace(',', '.')));

const RULES: readonly { key: string; pattern: RegExp; read: (match: RegExpExecArray) => Omit<Param, 'key'> }[] = [
  { key: 'диаметр', pattern: /(DN|Ду)\s*(\d+(?:\/\d+)?)/iu, read: ([, prefix, size]) => ({ value: size, text: prefix + size }) },
  { key: 'стенка', pattern: /(?:DN|Ду)\s*\d+\s*[×x]\s*(\d+(?:[.,]\d+)?)/iu, read: ([, wall]) => ({ value: number(wall), text: `стенка ${wall} мм` }) },
  { key: 'жёсткость', pattern: /SN\s*(\d+)/iu, read: ([, sn]) => ({ value: sn, text: `SN${sn}` }) },
  { key: 'угол', pattern: /(\d+)\s*°/u, read: ([, angle]) => ({ value: angle, text: `${angle}°` }) },
  {
    key: 'длина',
    pattern: /(\d+(?:[.,]\d+)?)\s*(мм|м)(?!\p{L})/iu,
    read: ([, length, unit]) => ({
      value: String(Math.round(Number(length.replace(',', '.')) * (unit.toLowerCase() === 'м' ? 1000 : 1))),
      text: `${length} ${unit}`,
    }),
  },
];

function parse(name: string): Map<string, Param> {
  const params = new Map<string, Param>();
  for (const { key, pattern, read } of RULES) {
    const match = pattern.exec(name);
    if (match) params.set(key, { key, ...read(match) });
  }
  return params;
}

export function compareNames(requested: string, offered: string): Comparison {
  const wanted = parse(requested);
  const given = parse(offered);
  const result: Comparison = { same: [], different: [], added: [], missing: [] };
  for (const { key } of RULES) {
    const a = wanted.get(key);
    const b = given.get(key);
    if (a && b && a.value === b.value) result.same.push(a.text === b.text ? a.text : `${a.text} = ${b.text}`);
    else if (a && b) result.different.push(`${a.text} → ${b.text}`);
    else if (b) result.added.push(b.text);
    else if (a) result.missing.push(a.text);
  }
  return result;
}
