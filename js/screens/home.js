// Главная: сколько должны, кто просрочил, кто платит сегодня.
import { totals } from '../calc.js?v=483aa849';
import { rub, esc, pic, day, plural, chart, withStatus, nowSum, lateText, empty, ic } from '../ui.js?v=483aa849';
import { table } from './deals.js?v=483aa849';

const person = (d, note, cls = '') => `<li class="person ${cls}"><a href="#/deal/${d.id}">${pic(d)}<span class="who"><b>${esc(d.name)}</b><span><strong>${rub(nowSum(d))}</strong>, ${note}</span></span></a><button class="soft" data-act="pay" data-id="${d.id}">Оплатил</button></li>`;

export function home(state, today, wide) {
  if (!state.deals.length) return `<section class="hero"><p class="lab">Мне должны</p><h1>${rub(0)}</h1></section><div class="sheet">${empty('Сделок пока нет', 'Посчитайте первую рассрочку, и она появится здесь.', '<a class="main" href="#/new">Новая сделка</a>')}</div>`;
  const all = withStatus(state.deals, today);
  const T = totals(state.deals, today);
  const c = chart(state.deals, today, wide ? 7 : 5, wide ? 4 : 2);
  const late = all.filter((d) => d.s.kind === 'late').sort((a, b) => b.s.lateDays - a.s.lateDays);
  const now = all.filter((d) => d.s.kind === 'ok' && d.s.open.due === today);
  const soon = all.filter((d) => d.s.kind === 'ok' && d.s.open.due > today).sort((a, b) => (a.s.open.due < b.s.open.due ? -1 : 1)).slice(0, 4);
  const order = [...late, ...now, ...all.filter((d) => d.s.kind === 'ok' && d.s.open.due > today).sort((a, b) => (a.s.open.due < b.s.open.due ? -1 : 1))];
  const pct = Math.min(100, (c.now.got / Math.max(1, c.now.plan)) * 100);
  return `<section class="hero"><div class="sumbox"><p class="lab">Мне должны</p><h1>${rub(T.left)}</h1>
<p class="now-text">${c.text}</p><div class="track"><i style="width:${pct}%"></i></div>
${T.late ? `<p class="debt">Просрочено <b>${rub(T.late)}</b>, ${T.lateCount} ${plural(T.lateCount, 'человек', 'человека', 'человек')}</p>` : ''}</div><div class="gr">${c.html}</div></section>
<div class="cols"><section class="sheet only-wide"><div class="hd"><h2>Кто платит дальше</h2><a class="link" href="#/deals">Все сделки ${ic('next', 18)}</a></div>${table(order.slice(0, 9), today)}</section>
<section class="sheet">${late.length ? `<h2>Просрочили <em>${rub(T.late)}</em></h2><ul>${late.map((d) => person(d, lateText(d.s.lateDays).toLowerCase(), 'late')).join('')}</ul>` : ''}
<h2>Платят сегодня</h2>${now.length ? `<ul>${now.map((d) => person(d, esc(d.item))).join('')}</ul>` : '<p class="quiet">Сегодня платежей нет.</p>'}
${soon.length ? `<h2>Скоро</h2><ul class="soon">${soon.map((d) => `<li><a href="#/deal/${d.id}"><span>${day(d.s.open.due)}</span><b>${esc(d.name)}</b><span>${rub(d.s.open.left)}</span></a></li>`).join('')}</ul>` : ''}</section></div>`;
}
