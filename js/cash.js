// Касса и инвесторы: расчёты без экрана (tests/cash.test.mjs).
import { status, addMonths } from './calc.js?v=483aa849';

// Виды движений, которые человек записывает сам. Знак: приход или расход.
export const KINDS = {
  invest: { sign: 1, name: 'Инвестиция' },
  payout: { sign: -1, name: 'Выплата инвестору' },
  out: { sign: -1, name: 'Расход' },
};

// Все движения кассы, новые сверху. Закупки и взносы считаем тоже (ТЗ, В-16).
export function flow(state) {
  const rows = [];
  for (const d of state.deals) {
    rows.push({ id: `c${d.id}`, date: d.date, sum: -d.cost, what: 'Закупка', who: d.item, deal: d.id });
    if (d.down) rows.push({ id: `d${d.id}`, date: d.downDate || d.date, sum: d.down, what: 'Первый взнос', who: d.name, deal: d.id });
    for (const p of d.pays) rows.push({ id: p.id, date: p.date, sum: p.sum, what: 'Платёж', who: d.name, deal: d.id });
  }
  for (const m of state.moves) {
    const list = state.lists.find((l) => l.id === m.list);
    rows.push({ id: m.id, date: m.date, sum: KINDS[m.kind].sign * m.sum, what: KINDS[m.kind].name, who: m.note || (list ? list.name : ''), move: m.id });
  }
  return rows.sort((a, b) => (a.date > b.date ? -1 : a.date < b.date ? 1 : 0));
}

export const balance = (state) => flow(state).reduce((s, r) => s + r.sum, 0);

// Инвестор: договор на год, доход пополам (ТЗ, Т-64).
export function investor(state, list, today) {
  const deals = state.deals.filter((d) => d.list === list.id);
  const sumOf = (kind) => state.moves.filter((m) => m.list === list.id && m.kind === kind).reduce((s, m) => s + m.sum, 0);
  let income = 0;
  let got = 0;
  for (const d of deals) {
    const s = status(d, today);
    income += s.income;
    got += (s.income * Math.min(s.got, d.price)) / d.price;
  }
  const earned = Math.max(0, Math.floor(got / 2));
  const paid = sumOf('payout');
  return { count: deals.length, invested: sumOf('invest'), share: Math.max(0, Math.floor(income / 2)), earned, paid, due: Math.max(0, earned - paid), end: addMonths(list.start, 12) };
}
