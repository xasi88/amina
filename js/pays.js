// Правка платежей и сроков задним числом (ТЗ, Т-77 - Т-80). Каждая правка оставляет запись в истории сделки (log).
// Функции меняют сделку на месте: зовут их внутри store.change. at: когда правили, «ГГГГ-ММ-ДДTЧЧ:ММ».
import { addMonths, dueOf, rateOf } from './calc.js?v=684128bc';

const write = (d, rec) => { (d.log ||= []).push(rec); };
const only = (p) => ({ sum: p.sum, date: p.date });

export function addPay(d, pay, at) {
  d.pays.push(pay);
  if (pay.date < at.slice(0, 10)) write(d, { at, what: 'add', pay: pay.id, now: only(pay), note: pay.note || '' });
}
export function editPay(d, id, next, note, at) {
  const p = d.pays.find((x) => x.id === id);
  const was = only(p);
  Object.assign(p, only(next));
  const same = was.sum === p.sum && was.date === p.date;
  write(d, { at, what: same ? 'note' : 'edit', pay: id, was, now: only(p), note });
}
export function delPay(d, id, note, at) {
  const p = d.pays.find((x) => x.id === id);
  d.pays = d.pays.filter((x) => x !== p);
  write(d, { at, what: 'del', pay: id, was: only(p), note });
}

// Срок двигается только между соседними месяцами: иначе порядок платежей сломается.
export function dueError(d, n, date) {
  const from = n === 1 ? d.date : dueOf(d, n - 1);
  if (date <= from) return { from };
  const to = n < d.months ? dueOf(d, n + 1) : '';
  return to && date >= to ? { to } : null;
}
export function moveDue(d, n, date, note, at) {
  const was = dueOf(d, n);
  d.dues = { ...d.dues, [n]: date };
  if (date === addMonths(d.date, n)) delete d.dues[n];
  write(d, { at, what: was === date ? 'note' : 'due', n, was: { date: was }, now: { date }, note });
}
// Условия сделки изменили (ТЗ, Т-82): в историю идёт, что было и что стало.
const terms = (d) => ({ rate: rateOf(d), months: d.months, down: d.down, price: d.price, cost: d.cost });
export const sameTerms = (a, b) => ['months', 'down', 'price', 'cost'].every((k) => a[k] === b[k]);
export function logTerms(old, d, note, at) {
  if (sameTerms(old, d)) return;
  d.log = [...(d.log || [])];
  write(d, { at, what: 'terms', was: terms(old), now: terms(d), note });
}

// Изменили дату сделки или число месяцев: перенесённые сроки больше не подходят, возвращаем график.
export function keepDues(old, d, at) {
  d.log = old.log || [];
  if (!old.dues || !Object.keys(old.dues).length) return;
  if (old.date === d.date && old.months === d.months) d.dues = old.dues;
  else { d.log = [...d.log]; write(d, { at, what: 'reset', note: '' }); }
}
// История одного месяца: его срок и платежи, которые в него попали.
export const logOf = (d, row) => (d.log || []).filter((x) => x.n === row.n || row.from.some((f) => f.id && f.id === x.pay));
