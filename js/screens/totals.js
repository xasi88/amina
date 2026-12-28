// Итоги: деньги по месяцам, доход, листы, самые большие долги.
import { totals, status } from '../calc.js?v=684128bc';
import { rub, esc, chart, withStatus, plural, empty } from '../ui.js?v=684128bc';

export function totalsScreen(state, today, wide) {
  if (!state.deals.length) return `<header class="bar"><h1>Итоги</h1></header><div class="sheet full">${empty('Считать пока нечего', 'Итоги появятся после первой сделки.', '<a class="main" href="#/new">Новая сделка</a>')}</div>`;
  const T = totals(state.deals, today);
  const c = chart(state.deals, today, wide ? 8 : 5, wide ? 5 : 2);
  const got = Math.round(state.deals.reduce((s, d) => { const x = status(d, today); return s + (x.income * Math.min(x.got, d.price)) / d.price; }, 0));
  const owe = withStatus(state.deals, today).filter((d) => d.s.left).sort((a, b) => b.s.left - a.s.left).slice(0, 6);
  const lists = state.lists.map((l) => ({ l, t: totals(state.deals.filter((d) => d.list === l.id), today) })).filter((x) => x.t.count);
  const bar = (v, max) => `<span class="hbar"><i style="width:${Math.max(0, (v / Math.max(1, max)) * 100)}%"></i></span>`;
  return `<section class="hero"><div class="sumbox"><p class="lab">Доход по всем сделкам</p><h1>${rub(T.income)}</h1><p class="now-text">Уже получено <b>${rub(got)}</b></p><div class="track"><i style="width:${Math.max(0, Math.min(100, (got / Math.max(1, T.income)) * 100))}%"></i></div></div><div class="gr">${c.html}</div></section>
<div class="cols even"><section class="sheet"><h2>Все сделки <small>${T.count}, закрыто ${T.doneCount}</small></h2><dl class="lines"><div><dt>Закупка</dt><dd>${rub(T.cost)}</dd></div><div><dt>Продажи</dt><dd>${rub(T.price)}</dd></div><div><dt>Первые взносы</dt><dd>${rub(T.down)}</dd></div><div><dt>Получено всего</dt><dd>${rub(T.got)}</dd></div><div><dt>Осталось получить</dt><dd>${rub(T.left)}</dd></div><div><dt>Просрочено</dt><dd class="${T.late ? 'red' : ''}">${rub(T.late)}</dd></div></dl>
<h2>По листам</h2><ul class="rank">${lists.map(({ l, t }) => `<li><span class="who"><b>${esc(l.name)}</b><span>${t.count} ${plural(t.count, 'сделка', 'сделки', 'сделок')}, доход ${rub(t.income)}</span></span><b>${rub(t.left)}</b>${bar(t.left, Math.max(...lists.map((x) => x.t.left)))}</li>`).join('')}</ul></section>
<section class="sheet"><h2>Кто должен больше всех</h2>${owe.length ? `<ul class="rank">${owe.map((d) => `<li><a class="who" href="#/deal/${d.id}"><b>${esc(d.name)}</b><span>${esc(d.item)}</span></a><b>${rub(d.s.left)}</b>${bar(d.s.left, owe[0].s.left)}</li>`).join('')}</ul>` : '<p class="quiet">Никто не должен.</p>'}</section></div>`;
}
