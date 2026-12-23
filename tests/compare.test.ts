import { describe, expect, it } from 'vitest';
import training from '../data/order.json';
import { compareNames } from '../src/model/compare';

const compareItem = (id: number) => {
  const item = training.items.find((i) => i.id === id)!;
  return compareNames(item.clientName, item.supplierName!);
};

describe('сравнение названий', () => {
  it.each([
    [1, ['Ду110 = DN110', 'SN4', '3 м = 3000 мм'], ['стенка 3,2 мм']],
    [2, ['Ду110 = DN110', 'SN4', '2 м = 2000 мм'], []],
    [3, ['DN110', '45°'], []],
    [4, ['DN110', '87°'], []],
    [5, ['DN110', '45°'], []],
    [6, ['DN110'], []],
    [7, ['DN110'], []],
    [8, ['DN160', '3 м = 3000 мм'], ['SN4']],
    [9, ['DN110'], []],
  ])('позиция %i', (id, same, added) => {
    expect(compareItem(id)).toEqual({ same, different: [], added, missing: [] });
  });

  it('замечает другое значение и потерянный параметр', () => {
    expect(compareNames('Труба DN110 SN8, 3 м', 'Труба ПВХ DN110, 2000 мм')).toEqual({
      same: ['DN110'],
      different: ['3 м → 2000 мм'],
      added: [],
      missing: ['SN8'],
    });
  });

  it('различает переходные диаметры', () => {
    expect(compareNames('Тройник DN160/110 45°', 'Тройник DN160 45°').different).toEqual(['DN160/110 → DN160']);
  });

  it('молчит, если параметров в названии нет', () => {
    expect(compareNames('Смазка', 'Смазка силиконовая')).toEqual({ same: [], different: [], added: [], missing: [] });
  });
});
