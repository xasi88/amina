// Новая сделка и правка: расчёт, потом покупатель. Черновик живёт, пока открыт экран.
import { quote, monthlyOf, autoDown, LIMITS } from '../calc.js?v=b2d2a604';
import { rub, num, esc, field, MONEY, ic } from '../ui.js?v=b2d2a604';

const TERM = { min: 3, max: 12 };
export const fresh = (today, list) => ({ id: '', step: 1, cost: 0, down: null, months: null, price: null, date: today, name: '', phone: '', item: '', list, note: '' });
export const fromDeal = (d) => ({ ...d, step: 1, edit: true });

// Итог черновика: по калькулятору или с ценой, которую поставил человек.
export function result(f) {
  const q = quote(f.cost, f.down, f.months);
  const down = f.down ?? autoDown(f.cost);
  if (!f.cost) return { ok: false, text: 'Введите цену закупки' };
  if (down >= f.cost && f.price === null) return { ok: false, text: 'Взнос должен быть меньше цены закупки' };
  const months = f.months ?? (q.ok ? q.months : 4);
  if (months < TERM.min || months > TERM.max) return { ok: false, text: `Срок: от ${TERM.min} до ${TERM.max} месяцев` };
  if (f.price === null) {
    if (q.ok) return { ...q, auto: q.price, byRate: true };
    const text = q.why === 'low' ? `Калькулятор считает от ${rub(LIMITS.minPrice)}. Поставьте цену продажи сами` : `Калькулятор считает до ${rub(LIMITS.maxPrice)}. Поставьте цену продажи сами`;
    return { ok: false, text, down, months };
  }
  if (f.price <= down) return { ok: false, text: 'Цена продажи должна быть больше взноса', down, months, auto: q.ok ? q.price : 0 };
  return { ok: true, down, months, price: f.price, monthly: monthlyOf({ price: f.price, down, months }), income: f.price - f.cost, auto: q.ok ? q.price : 0 };
}

export const resBlock = (f) => {
  const r = result(f);
  const own = f.price !== null && r.auto && f.price !== r.auto;
  if (!r.ok) return `<p class="need">${r.text}</p>`;
  return `<p>Платёж в месяц</p><p class="huge">${rub(r.monthly)}</p><div class="pair"><span>Продажа<b>${rub(r.price)}</b></span><span>Доход<b>${rub(r.income)}</b></span><span>Срок<b>${r.months} мес</b></span></div>${r.byRate ? `<p class="own">Наценка ${r.rate}% в месяц, ${r.down ? 'со взносом' : 'без взноса'}</p>` : ''}${own ? `<p class="own">По калькулятору ${rub(r.auto)} <button data-act="autoprice">Вернуть</button></p>` : ''}${r.income < 0 ? '<p class="own">Продажа ниже закупки: будет убыток</p>' : ''}`;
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
    price: { min: low, max: low * 2, step, value: f.price ?? (r.ok ? r.price : low), off },
  };
}
export const fill = (x) => `${Math.max(0, Math.min(100, ((x.value - x.min) / (x.max - x.min)) * 100))}%`;
export const shown = (f) => ({ cost: f.cost ? num(f.cost) : '', down: downShown(f), months: monthsShown(f), price: priceShown(f) });
const slider = (f, name, label) => { const x = sliders(f)[name]; return `<input type="range" class="range" data-range="${name}" aria-label="${label}, ползунок" min="${x.min}" max="${x.max}" step="${x.step}" value="${x.value}" style="--p:${fill(x)}" ${x.off ? 'disabled' : ''}>`; };
const monthsShown = (f) => { if (f.months !== null) return String(f.months); const r = result(f); return f.cost && r.months ? String(r.months) : ''; };
const downShown = (f) => (f.cost ? num(f.down ?? autoDown(f.cost)) : '');
const priceShown = (f) => { const r = result(f); return f.price !== null ? num(f.price) : r.ok ? num(r.price) : ''; };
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
<div class="duo">${field('Цена продажи, ₽', 'price', priceShown(f), MONEY)}${slider(f, 'price', 'Цена продажи')}</div><p class="quiet tip">Цена продажи считается сама. Её можно исправить.</p></div>
<div><div class="res" id="res" aria-live="polite">${resBlock(f)}</div><button class="main" data-act="tobuyer">${f.edit ? 'Дальше' : 'Оформить сделку'}</button></div></div>`;
  }
  const r = result(f);
  return `${head(f.edit ? 'Изменить сделку' : 'Покупатель', `<button class="ib" data-act="tocalc" aria-label="Назад к расчёту">${ic('back')}</button>`)}<div class="sheet full narrow"><p class="brief">${rub(r.monthly)} × ${r.months} мес${r.down ? `, взнос ${rub(r.down)}` : ', без взноса'}</p>
${field('Имя и фамилия', 'name', f.name, 'autocapitalize="words" required')}${field('Телефон', 'phone', f.phone, 'type="tel" inputmode="tel" placeholder="+7"')}${field('Товар', 'item', f.item, 'required placeholder="Например: iPhone 17"')}
${field('Дата сделки', 'date', f.date, 'type="date" required')}<label class="field"><span>Лист</span><select name="list">${state.lists.map((l) => `<option value="${esc(l.id)}" ${l.id === f.list ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></label>
<label class="field"><span>Заметка</span><textarea name="note" rows="2">${esc(f.note)}</textarea></label><p class="err" id="err" role="alert"></p>
<button class="main" data-act="savedeal">${f.edit ? 'Сохранить' : 'Создать сделку'}</button>${f.edit ? `<button class="danger" data-act="deldeal" data-id="${f.id}">${ic('bin', 20)}Удалить сделку</button>` : ''}</div>`;
}
