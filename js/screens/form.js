// Новая сделка и правка: расчёт, потом покупатель. Черновик живёт, пока открыт экран.
import { quote, monthlyOf, autoDown, rateOf, LIMITS } from '../calc.js?v=483aa849';
import { sameTerms } from '../pays.js?v=483aa849';
import { rub, num, pct, esc, field, MONEY, ic } from '../ui.js?v=483aa849';

// Ползунок срока и пределы для особого клиента (ТЗ, Т-83).
const TERM = { min: 3, max: 12, hand: 60 };
const RATES = { max: 10, step: 0.5, hand: 100 };
export const fresh = (today, list) => ({ id: '', step: 1, cost: 0, down: null, months: null, rate: null, price: null, date: today, name: '', phone: '', item: '', list, note: '' });
// Цена вышла по ставке: открываем со ставкой, тогда новый срок или взнос пересчитает цену. Иначе цена стоит как была.
export function fromDeal(d) {
  const rate = d.rate ?? null; const q = quote(d.cost, d.down, d.months, rate);
  return { ...d, rate, price: q.ok && q.price === d.price ? null : d.price, step: 1, edit: true, was: d };
}
// Ставка и цена связаны: последнее, что поставил человек, главное.
export function set(f, name, v) {
  f[name] = v;
  if (name === 'rate') f.price = null;
  if (name === 'price') f.rate = null;
}

// Итог черновика: по ставке или с ценой, которую поставил человек.
export function result(f) {
  const r = count(f);
  const got = (r.down || 0) + (f.pays || []).reduce((s, p) => s + p.sum, 0);
  return r.ok && f.edit && r.price < got ? { ...r, ok: false, text: `Покупатель уже внёс ${rub(got)}. Цена продажи не может быть меньше` } : r;
}
function count(f) {
  const down = f.down ?? autoDown(f.cost);
  if (!f.cost) return { ok: false, text: 'Введите цену закупки' };
  if (down >= f.cost && f.price === null) return { ok: false, text: 'Взнос должен быть меньше цены закупки' };
  if (f.months !== null && (f.months < 1 || f.months > TERM.hand)) return { ok: false, text: `Срок: от 1 до ${TERM.hand} месяцев` };
  if (f.rate > RATES.hand) return { ok: false, text: `Наценка: до ${RATES.hand}% в месяц` };
  const q = quote(f.cost, f.down, f.months, f.rate);
  const plain = quote(f.cost, f.down, f.months);
  const auto = plain.ok ? plain.price : 0;
  const months = f.months ?? (q.ok ? q.months : 4);
  if (f.price === null) {
    if (q.ok) return { ...q, auto, usual: plain.ok ? plain.rate : null };
    const text = `Калькулятор считает ${q.why === 'low' ? `от ${rub(LIMITS.minPrice)}` : `до ${rub(LIMITS.maxPrice)}`}. Поставьте наценку или цену продажи сами`;
    return { ok: false, text, down, months };
  }
  if (f.price <= down) return { ok: false, text: 'Цена продажи должна быть больше взноса', down, months, auto };
  return { ok: true, down, months, price: f.price, rate: rateOf({ cost: f.cost, down, months, price: f.price }), monthly: monthlyOf({ price: f.price, down, months }), income: f.price - f.cost, auto, usual: plain.ok ? plain.rate : null };
}

export const resBlock = (f) => {
  const r = result(f);
  if (!r.ok) return `<p class="need">${r.text}</p>`;
  const own = r.auto && r.price !== r.auto;
  return `<p>Платёж в месяц</p><p class="huge">${rub(r.monthly)}</p><div class="pair"><span>Продажа<b>${rub(r.price)}</b></span><span>Доход<b>${rub(r.income)}</b></span><span>Срок<b>${r.months} мес</b></span>${r.rate === null ? '' : `<span>Наценка<b>${pct(r.rate)}</b></span>`}</div>${own ? `<p class="own">Обычная наценка ${pct(r.usual)}, продажа ${rub(r.auto)} <button data-act="autoprice">Вернуть</button></p>` : r.auto ? `<p class="own">Обычная наценка ${r.down ? 'со взносом' : 'без взноса'}</p>` : ''}${r.income < 0 ? '<p class="own">Продажа ниже закупки: будет убыток</p>' : ''}`;
};
// Ползунки: круглые цифры (ТЗ, Т-76). В поле рядом можно вписать любую, ползунок встанет на ближайшую.
export function sliders(f) {
  const r = result(f); const off = !f.cost;
  const step = f.cost > 200000 ? 5000 : 1000;
  const top = Math.max(step, Math.floor((f.cost * 0.9) / step) * step);
  const low = Math.ceil(f.cost / step) * step || step;
  return {
    cost: { min: LIMITS.minPrice, max: LIMITS.maxPrice, step: 5000, value: f.cost || LIMITS.minPrice, off: false },
    down: { min: 0, max: top, step, value: f.down ?? autoDown(f.cost), off },
    months: { min: TERM.min, max: TERM.max, step: 1, value: f.months ?? r.months ?? TERM.min, off },
    rate: { min: 0, max: RATES.max, step: RATES.step, value: r.rate ?? f.rate ?? 0, off },
    price: { min: low, max: low * 2, step, value: f.price ?? r.price ?? low, off },
  };
}
export const fill = (x) => `${Math.max(0, Math.min(100, ((x.value - x.min) / (x.max - x.min)) * 100))}%`;
export const shown = (f) => ({ cost: f.cost ? num(f.cost) : '', down: downShown(f), months: monthsShown(f), rate: rateShown(f), price: priceShown(f) });
const slider = (f, name, label) => { const x = sliders(f)[name]; return `<div class="slide"><input type="range" class="range" data-range="${name}" aria-label="${label}, ползунок" min="${x.min}" max="${x.max}" step="${x.step}" value="${x.value}" style="--p:${fill(x)}" ${x.off ? 'disabled' : ''}></div>`; };
const monthsShown = (f) => { if (f.months !== null) return String(f.months); const r = result(f); return f.cost && r.months ? String(r.months) : ''; };
const rateShown = (f) => { const v = f.rate ?? result(f).rate ?? null; return v === null ? '' : pct(v).slice(0, -1); };
const downShown = (f) => (f.cost ? num(f.down ?? autoDown(f.cost)) : '');
const priceShown = (f) => { const v = f.price ?? result(f).price; return v ? num(v) : ''; };
export const downChips = (f) => [['0', 'Без взноса', 0], ['25', '25%', autoDown(f.cost)], ['50', 'Половина', Math.floor(f.cost / 200) * 100]].map(([v, t, sum]) => { const on = f.cost > 0 && (f.down ?? autoDown(f.cost)) === sum; return `<button class="${on ? 'on' : ''}" data-act="down" data-v="${sum}" aria-pressed="${on}">${t}</button>`; }).join('');

export function form(state, f) {
  const back = f.edit ? `#/deal/${f.id}` : '#/';
  const head = (t, left) => `<header class="bar">${left}<h1>${t}</h1></header>`;
  if (f.step === 1) {
    return `${head(f.edit ? 'Изменить расчёт' : 'Расчёт', `<a class="ib" href="${back}" aria-label="Закрыть без сохранения">${ic('close')}</a>`)}<div class="sheet full calc"><div>
<label class="big-in"><span>Цена закупки</span><span class="money"><input name="cost" value="${f.cost ? num(f.cost) : ''}" ${MONEY} placeholder="0" autocomplete="off">₽</span></label>
${slider(f, 'cost', 'Цена закупки')}
<div class="duo">${field('Первый взнос, ₽', 'down', downShown(f), MONEY)}${slider(f, 'down', 'Первый взнос')}</div><div class="chips" id="downs">${downChips(f)}</div>
<div class="duo">${field('Срок, месяцев', 'months', monthsShown(f), 'inputmode="numeric" maxlength="2"')}${slider(f, 'months', 'Срок')}</div>
<div class="duo">${field('% в месяц', 'rate', rateShown(f), 'inputmode="decimal" maxlength="6"')}${slider(f, 'rate', 'Наценка в месяц')}</div>
<div class="duo">${field('Цена продажи, ₽', 'price', priceShown(f), MONEY)}${slider(f, 'price', 'Цена продажи')}</div><p class="quiet tip">Поменяйте процент, и цена посчитается сама. Поменяйте цену, и увидите процент.</p></div>
<div><div class="res" id="res" aria-live="polite">${resBlock(f)}</div><button class="main" data-act="tobuyer">${f.edit ? 'Дальше' : 'Оформить сделку'}</button></div></div>`;
  }
  const r = result(f);
  return `${head(f.edit ? 'Изменить сделку' : 'Покупатель', `<button class="ib" data-act="tocalc" aria-label="Назад к расчёту">${ic('back')}</button>`)}<div class="sheet full narrow"><p class="brief">${rub(r.monthly)} × ${r.months} мес${r.down ? `, взнос ${rub(r.down)}` : ', без взноса'}${r.rate === null ? '' : `, наценка ${pct(r.rate)}`}</p>
${field('Имя и фамилия', 'name', f.name, 'autocapitalize="words" required')}${field('Телефон', 'phone', f.phone, 'type="tel" inputmode="tel" placeholder="+7"')}${field('Товар', 'item', f.item, 'required placeholder="Например: iPhone 17"')}
${field('Дата сделки', 'date', f.date, 'type="date" required')}<label class="field"><span>Лист</span><select name="list">${state.lists.map((l) => `<option value="${esc(l.id)}" ${l.id === f.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
<label class="field"><span>Заметка</span><textarea name="note" rows="2">${esc(f.note)}</textarea></label>${f.edit && !sameTerms(f.was, { ...r, cost: f.cost }) ? field('Почему изменили условия', 'why', f.why || '', '', 'Можно не писать. Останется в истории') : ''}<p class="err" id="err" role="alert"></p>
<button class="main" data-act="savedeal">${f.edit ? 'Сохранить' : 'Создать сделку'}</button>${f.edit ? `<button class="danger" data-act="deldeal" data-id="${f.id}">${ic('bin', 20)}Удалить сделку</button>` : ''}</div>`;
}
