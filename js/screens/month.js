// Один месяц сделки: срок, деньги, правка задним числом, история. Историю показывает и экран сделки.
import { status, addMonths } from '../calc.js?v=684128bc';
import { logOf } from '../pays.js?v=684128bc';
import { rub, pct, esc, day, dayY, ic, empty } from '../ui.js?v=684128bc';

const WHAT = { add: 'Записан задним числом', edit: 'Платёж изменён', del: 'Платёж удалён', due: 'Срок перенесён', note: 'Комментарий', terms: 'Условия изменены', reset: 'Сроки снова по графику: изменили сделку' };
const say = (x) => (x.price !== undefined ? `${x.rate === null ? '' : `${pct(x.rate)} в месяц, `}${x.months} мес, взнос ${rub(x.down)}, закупка ${rub(x.cost)}, продажа ${rub(x.price)}` : x.sum === undefined ? dayY(x.date) : `${rub(x.sum)}, ${dayY(x.date)}`);
export const history = (log) => `<ul class="hist">${[...log].reverse().map((x) => {
  const both = ['edit', 'due', 'terms'].includes(x.what);
  const one = x.now || x.was;
  return `<li><p><b>${WHAT[x.what]}</b><time>${dayY(x.at.slice(0, 10))}, ${x.at.slice(11, 16)}</time></p>${both ? `<p>Было: ${say(x.was)}</p><p>Стало: ${say(x.now)}</p>` : one ? `<p>${say(one)}</p>` : ''}${x.note ? `<p class="why">${esc(x.note)}</p>` : ''}</li>`;
}).join('')}</ul>`;

export const payRow = (d, p, part = p.sum) => `<li><span>${dayY(p.date)}${part < p.sum ? `<small>часть от ${rub(p.sum)}</small>` : ''}${p.note ? `<small>${esc(p.note)}</small>` : ''}</span><b>${rub(part)}</b><button class="ib" data-act="editpay" data-id="${d.id}" data-p="${p.id}" aria-label="Изменить платёж ${rub(p.sum)}, ${dayY(p.date)}">${ic('edit', 20)}</button></li>`;

const WORD = { paid: 'Оплачен', short: 'Внесён не полностью', late: 'Просрочен', next: 'Следующий платёж', part: 'Внесена часть', wait: 'Впереди' };

export function month(state, today, id, no) {
  const d = state.deals.find((x) => x.id === id);
  const s = d && status(d, today);
  const r = s && s.rows[no - 1];
  if (!r) return `<header class="bar"><a class="ib" href="#/deals" aria-label="Назад">${ic('back')}</a><h1>Платёж</h1></header><div class="sheet full">${empty('Такого платежа нет', 'Возможно, сделку изменили.', '<a class="main" href="#/deals">Все сделки</a>')}</div>`;
  const plan = addMonths(d.date, r.n);
  const log = logOf(d, r);
  const pays = r.from.map((f) => payRow(d, d.pays.find((p) => p.id === f.id), f.sum)).join('');
  const mine = s.open && s.open.n === r.n;
  const go = !s.open ? '' : mine ? `<div class="foot"><button class="main" data-act="pay" data-id="${d.id}" data-sum="${r.left}">Принять ${rub(r.left)}</button></div>`
    : r.left ? `<p class="note">Новые деньги сначала закрывают более ранний платёж: ${day(s.open.due)}.</p>` : '';
  return `<header class="bar"><a class="ib" href="#/deal/${d.id}" aria-label="Назад к сделке">${ic('back')}</a><h1>Платёж ${r.n} из ${d.months}</h1></header>
<div class="sheet full narrow"><p class="quiet">${esc(d.name)}, ${esc(d.item)}</p>
<div class="term"><div><span>Срок</span><p class="huge">${dayY(r.due)}</p></div>${r.state === 'paid' ? '' : `<button class="soft" data-act="movedue" data-id="${d.id}" data-n="${r.n}">${ic('edit', 20)}Перенести</button>`}</div>
<p class="state ${r.state}">${WORD[r.state]}${r.due !== plan ? `. По графику было ${dayY(plan)}` : ''}</p>
<dl class="lines"><div><dt>По графику</dt><dd>${rub(r.sum)}</dd></div>${r.extra ? `<div><dt>Недостача прошлых месяцев</dt><dd>${rub(r.extra)}</dd></div>` : ''}<div><dt>Пришло</dt><dd>${rub(r.paid)}</dd></div>${r.moved ? `<div><dt>Ушло в общий остаток</dt><dd>${rub(r.moved)}</dd></div>` : ''}<div><dt>Осталось</dt><dd>${rub(r.left)}</dd></div></dl>
<h2>Деньги за этот месяц</h2>${pays ? `<ul class="log">${pays}</ul>` : '<p class="quiet">Денег пока не было.</p>'}
${log.length ? `<h2>Изменения</h2>${history(log)}` : ''}${go}</div>`;
}
