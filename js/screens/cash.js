// Касса и инвесторы.
import { flow, balance, investor } from '../cash.js?v=b2d2a604';
import { rub, esc, dayY, ic, plural } from '../ui.js?v=b2d2a604';

const signed = (n) => `${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${rub(Math.abs(n))}`;

export function cash(state, today, view) {
  const all = flow(state);
  const shown = view.all ? all : all.slice(0, 12);
  const month = all.filter((r) => r.date.slice(0, 7) === today.slice(0, 7));
  const plus = month.filter((r) => r.sum > 0).reduce((s, r) => s + r.sum, 0);
  const minus = month.filter((r) => r.sum < 0).reduce((s, r) => s - r.sum, 0);
  const cards = state.lists.filter((l) => l.investor).map((l) => {
    const x = investor(state, l, today);
    return `<li class="inv"><div class="hd"><h3>${esc(l.name)}</h3><button class="ib" data-act="editlist" data-id="${esc(l.id)}" aria-label="Изменить: ${esc(l.name)}">${ic('edit', 20)}</button></div>
<p class="quiet">${x.end <= today ? `<b class="red">Договор закончился ${dayY(x.end)}, пора рассчитаться</b>` : `Расчёт в конце договора, ${dayY(x.end)}`}. ${x.count} ${plural(x.count, 'сделка', 'сделки', 'сделок')}</p>
<dl class="facts"><div><dt>Вложил</dt><dd>${rub(x.invested)}</dd></div><div><dt>Заработал</dt><dd>${rub(x.earned)}</dd></div><div><dt>Получил</dt><dd>${rub(x.paid)}</dd></div></dl>
<div class="track big"><i style="width:${x.share ? Math.min(100, (x.earned / x.share) * 100) : 0}%"></i></div><p class="quiet">Когда все заплатят, его половина: ${rub(x.share)}</p>
<button class="soft wide" data-act="payout" data-id="${esc(l.id)}">${!x.due ? 'Записать выплату' : `Рассчитаться${x.end <= today ? '' : ' сейчас'}, ${rub(x.due)}`}</button></li>`;
  }).join('');
  return `<section class="hero small"><div class="sumbox"><p class="lab">В кассе</p><h1>${signed(balance(state)).replace('+', '')}</h1></div><dl class="facts"><div><dt>Пришло за месяц</dt><dd>${rub(plus)}</dd></div><div><dt>Ушло за месяц</dt><dd>${rub(minus)}</dd></div></dl><div class="hero-act"><button class="bright" data-act="move" data-kind="invest">${ic('plus', 20)}Приход</button><button class="ghost" data-act="move" data-kind="out">Расход</button></div></section>
<div class="cols even"><section class="sheet"><h2>Движения</h2>${all.length ? `<ul class="log">${shown.map((r) => `<li><span class="who"><b>${r.what}</b><span>${dayY(r.date)}${r.who ? `, ${esc(r.who)}` : ''}</span></span><b class="${r.sum > 0 ? 'in' : ''}">${signed(r.sum)}</b>${r.move ? `<button class="ib" data-act="delmove" data-id="${r.move}" aria-label="Удалить запись">${ic('bin', 20)}</button>` : `<a class="ib" href="#/deal/${r.deal}" aria-label="Открыть сделку">${ic('next', 20)}</a>`}</li>`).join('')}</ul>${all.length > shown.length ? `<button class="soft wide" data-act="allflow">Показать все ${all.length}</button>` : ''}` : '<p class="quiet">Движений пока нет.</p>'}</section>
<section class="sheet"><h2>Инвесторы <small>доход 50 на 50</small></h2><ul class="invs">${cards || '<li class="quiet">Инвесторов пока нет.</li>'}</ul><button class="soft wide" data-act="addlist">${ic('plus', 20)}Добавить инвестора или лист</button></section></div>`;
}
