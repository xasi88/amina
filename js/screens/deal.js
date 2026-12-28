// Одна сделка: остаток, месяцы, принятые деньги.
import { status, rateOf } from '../calc.js?v=483aa849';
import { rub, num, pct, esc, pic, day, dayY, ic, remind, phoneOk, telLink, nowSum, empty, plural } from '../ui.js?v=483aa849';
import { history, payRow } from './month.js?v=483aa849';

const cell = (d, r) => {
  const word = { paid: 'оплачен', short: 'внесён не полностью', late: 'просрочен', next: 'следующий', part: 'внесена часть', wait: 'впереди' }[r.state];
  const inner = r.state === 'paid' ? ic('check', 20) : num(r.state === 'short' ? r.paid : r.left);
  return `<a class="cell ${r.state}" href="#/month/${d.id}/${r.n}"><span>${day(r.due)}</span><b>${inner}</b>${r.state === 'short' ? `<small>\u2212${num(r.moved)}</small>` : r.paid && r.state !== 'paid' ? `<small>внёс ${num(r.paid)}</small>` : ''}<span class="vh">${word}, открыть</span></a>`;
};

export function deal(state, today, id) {
  const raw = state.deals.find((d) => d.id === id);
  if (!raw) return `<header class="bar"><a class="ib" href="#/deals" aria-label="Назад">${ic('back')}</a><h1>Сделка</h1></header><div class="sheet full">${empty('Такой сделки нет', 'Возможно, её удалили.', '<a class="main" href="#/deals">Все сделки</a>')}</div>`;
  const d = { ...raw, s: status(raw, today) };
  const s = d.s;
  const list = state.lists.find((l) => l.id === d.list);
  const paid = s.rows.filter((r) => !r.left).length;
  const pays = [...d.pays].sort((a, b) => (a.date > b.date ? -1 : 1));
  const call = phoneOk(d.phone) ? `<a class="white" href="${telLink(d.phone)}">${ic('phone', 20)}Позвонить</a>` : `<button class="white" data-act="nophone">${ic('phone', 20)}Позвонить</button>`;
  return `<header class="bar"><a class="ib" href="#/deals" aria-label="Назад">${ic('back')}</a><h1>Сделка от ${day(d.date)}</h1><a class="ib" href="#/edit/${d.id}" aria-label="Изменить сделку">${ic('edit')}</a></header>
<div class="two"><section class="buyer-head">${pic(d, 'big')}<div><h2>${esc(d.name)}</h2><p>${esc(d.item)}</p><p class="quiet">${esc(d.phone) || 'Телефона нет'}. Лист «${esc(list ? list.name : 'Без листа')}»</p>
<div class="contact">${call}${s.open ? `<a class="white" href="${esc(remind(d, today))}" target="_blank" rel="noopener">${ic('chat', 20)}Напомнить</a>` : ''}</div></div></section>
<section class="sheet"><div class="left"><div><span>Осталось</span><p class="huge">${rub(s.left)}</p></div><div class="r"><span>Внёс</span><b>${rub(s.got)}</b></div></div>
<div class="track big"><i style="width:${Math.min(100, (s.got / d.price) * 100)}%"></i></div>
${s.kind === 'late' ? `<p class="alarm">Просрочено ${rub(s.lateSum)}, ${s.lateDays} ${plural(s.lateDays, 'день', 'дня', 'дней')}</p>` : ''}
<h2>Платежи <small>${paid} из ${d.months}</small></h2><div class="cells">${s.rows.map((r) => cell(d, r)).join('')}</div><p class="quiet">Нажмите на месяц: там сумма, дата и комментарий.</p>
${s.short ? `<p class="note">Недостача ${rub(s.short)} в общем остатке. Её можно вернуть в любой день, самое позднее с последним платежом.</p>` : ''}
<dl class="facts"><div><dt>Закупка</dt><dd>${rub(d.cost)}</dd></div><div><dt>Продажа</dt><dd>${rub(d.price)}</dd></div><div><dt>Доход</dt><dd>${rub(s.income)}</dd></div>${rateOf(d) === null ? '' : `<div><dt>Наценка в месяц</dt><dd>${pct(rateOf(d))}</dd></div>`}</dl>
${d.note ? `<p class="note">${esc(d.note)}</p>` : ''}
<h2>Принятые деньги</h2><ul class="log">${pays.map((p) => payRow(d, p)).join('')}${d.down ? `<li><span>${dayY(d.downDate || d.date)}</span><b>${rub(d.down)}</b><small>взнос</small></li>` : ''}</ul>${!pays.length && !d.down ? '<p class="quiet">Денег пока не было.</p>' : ''}
${d.log?.length ? `<h2>История изменений</h2>${history(d.log)}` : ''}
${s.open ? `<div class="foot"><button class="main" data-act="pay" data-id="${d.id}">Принять ${rub(nowSum(d))}</button></div>` : `<p class="closed">${ic('check')}Сделка закрыта, всё оплачено</p>`}</section></div>`;
}
