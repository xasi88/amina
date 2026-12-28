// Сделки: листы как в Excel, поиск, отбор по состоянию.
import { totals } from '../calc.js?v=9e14828b';
import { rub, esc, pic, strip, tag, withStatus, ic, empty } from '../ui.js?v=9e14828b';

export const table = (deals, today) => `<div class="table"><div class="tr th"><span>Покупатель</span><span>Платежи</span><span class="n">В месяц</span><span class="n">Осталось</span><span>Следующий</span></div>${deals.map((d) => `<a class="tr ${d.s.kind}" href="#/deal/${d.id}"><span class="buyer">${pic(d)}<span class="who"><b>${esc(d.name)}</b><span>${esc(d.item)}</span></span></span>${strip(d.s.rows)}<span class="n month">${rub(d.s.monthly)}</span><b class="n">${rub(d.s.left)}</b>${tag(d, today)}</a>`).join('')}</div>`;

const KINDS = [['', 'Все'], ['late', 'Просрочили'], ['ok', 'Платят'], ['done', 'Закрытые']];
const RANK = { late: 0, ok: 1, done: 2 };

export function rows(state, today, view) {
  const q = view.q.trim().toLowerCase();
  const ph = q.replace(/\D/g, '');
  const list = withStatus(state.deals, today)
    .filter((d) => (!view.list || d.list === view.list) && (!view.kind || d.s.kind === view.kind))
    .filter((d) => !q || `${d.name} ${d.item}`.toLowerCase().includes(q) || (ph.length > 2 && d.phone.replace(/\D/g, '').includes(ph)))
    .sort((a, b) => RANK[a.s.kind] - RANK[b.s.kind] || (a.s.open && b.s.open ? (a.s.open.due < b.s.open.due ? -1 : 1) : 0));
  const T = totals(list, today);
  if (!list.length) return empty('Ничего не нашлось', 'Измените поиск или выберите другой лист.');
  return `<dl class="facts"><div><dt>Осталось</dt><dd>${rub(T.left)}</dd></div><div><dt>Просрочено</dt><dd class="${T.late ? 'red' : ''}">${rub(T.late)}</dd></div><div><dt>Продажи</dt><dd>${rub(T.price)}</dd></div><div><dt>Доход</dt><dd>${rub(T.income)}</dd></div></dl>${table(list, today)}`;
}

export function deals(state, today, view) {
  const chip = (act, on, id, text, n) => `<button class="${on ? 'on' : ''}" data-act="${act}" data-v="${esc(id)}" aria-pressed="${on}">${esc(text)}${n === undefined ? '' : `<small>${n}</small>`}</button>`;
  return `<header class="bar"><h1>Сделки</h1><button class="white" data-act="excel">${ic('save', 20)}Excel</button></header><div class="sheet full">
<div class="tools"><div class="seg">${chip('list', !view.list, '', 'Все', state.deals.length)}${state.lists.map((l) => chip('list', view.list === l.id, l.id, l.name, state.deals.filter((d) => d.list === l.id).length)).join('')}</div>
<label class="find">${ic('search', 20)}<input type="search" id="q" value="${esc(view.q)}" placeholder="Имя, товар или телефон" aria-label="Поиск"></label></div>
<div class="chips">${KINDS.map(([k, t]) => chip('kind', view.kind === k, k, t)).join('')}</div><div id="rows">${rows(state, today, view)}</div></div>`;
}
