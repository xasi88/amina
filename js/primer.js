// Выдуманные сделки пробной версии. Настоящих людей и телефонов здесь нет: кода 000 не бывает.
import { quote, addMonths } from './calc.js?v=b2d2a604';

// имя, товар, закупка, взнос, срок, сколько месяцев назад, сдвиг дня, внесено платежей, лист
const RAW = [
  ['Магомед Исаев', 'iPhone 17 Pro', 101000, 0, 12, 8, 0, 7, 'my'],
  ['Зарема Тагирова', 'MacBook Air 13 M5', 92000, 20000, 8, 5, 0, 4, 'my'],
  ['Ислам Бекаев', 'AirPods Pro 3', 19500, 4500, 6, 3, 0, 2, 'umar'],
  ['Аминат Саидова', 'iPhone 16', 61000, 10000, 8, 7, -6, 5, 'my'],
  ['Рустам Гадаев', 'PlayStation 5 Slim', 48000, 12000, 6, 4, -11, 3, 'beslan'],
  ['Мадина Эльдарова', 'iPad Air 11 M4', 56500, 14000, 7, 4, 2, 3, 'umar'],
  ['Саид Хасанов', 'Apple Watch Ultra 3 49 мм', 72000, 15000, 8, 6, 3, 5, 'my'],
  ['Лейла Мусаева', 'Холодильник', 78500, 18500, 8, 3, 6, 2, 'beslan'],
  ['Адам Джабраилов', 'iPhone 15', 47000, 11500, 6, 7, -3, 6, 'my'],
  ['Хеда Арсанова', 'Стиральная машина', 38000, 9000, 6, 3, 8, 2, 'umar'],
  ['Турпал Ибрагимов', 'iPhone 17 Pro Max', 124000, 24000, 12, 10, -9, 10, 'beslan'],
  ['Марьям Висаева', 'iPad 11 (2025)', 36000, 9000, 6, 2, 14, 1, 'my'],
];
const shift = (date, days) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

export function primer(today) {
  const deals = RAW.map(([name, item, cost, down, months, ago, days, done, list], i) => {
    const q = quote(cost, down, months);
    const date = shift(addMonths(today, -ago), days);
    const pays = [];
    for (let n = 1; n <= done; n++) pays.push({ id: `p${i}-${n}`, sum: q.monthly - (name === 'Лейла Мусаева' && n === done ? 4000 : 0), date: addMonths(date, n) });
    return { id: `s${i + 1}`, name, phone: `+7 000 000-00-${String(i + 1).padStart(2, '0')}`, item, cost, price: q.price, down, downDate: date, months, date, list, note: '', pays };
  });
  const start = addMonths(today, -11);
  return {
    sample: true,
    deals,
    lists: [{ id: 'my', name: 'Мои', investor: false }, { id: 'umar', name: 'Умар', investor: true, start }, { id: 'beslan', name: 'Беслан', investor: true, start }],
    moves: [
      { id: 'm1', kind: 'invest', sum: 250000, date: start, list: 'umar', note: '' },
      { id: 'm2', kind: 'invest', sum: 300000, date: start, list: 'beslan', note: '' },
      { id: 'm3', kind: 'payout', sum: 1500, date: addMonths(today, -1), list: 'umar', note: '' },
      { id: 'm4', kind: 'out', sum: 3500, date: addMonths(today, -2), list: '', note: 'Доставка' },
    ],
  };
}
