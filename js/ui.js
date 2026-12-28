// Общие кусочки экранов: числа, даты, значки, строки.
import { FOTO } from './foto.js?v=684128bc';
import { status, byMonth } from './calc.js?v=684128bc';

export const MON = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const FULL = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const num = (n) => Math.round(n).toLocaleString('ru-RU').replace(/\s/g, '\u00a0');
export const rub = (n) => `${num(n)}\u00a0₽`;
export const pct = (r) => `${String(r).replace('.', ',').replace('-', '\u2212')}%`;
export const digits = (s) => Number(String(s).replace(/\D/g, '').slice(0, 9)) || 0;
export const day = (s) => `${+s.slice(8)}\u00a0${s.slice(5, 7) === '05' ? 'мая' : MON[+s.slice(5, 7) - 1]}`;
export const dayY = (s) => `${day(s)} ${s.slice(0, 4)}`;
export const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);

const I = {
  home: '<path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  cash: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M15 15h2"/>',
  chart: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  phone: '<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
  chat: '<path d="M4 20l1.4-4A8 8 0 1 1 9 19z"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>', next: '<path d="M9 5l7 7-7 7"/>', check: '<path d="M5 12.5 10 17l9-10"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
  edit: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  save: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
  smart: '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  laptop: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M3 19h18"/>',
  ears: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  watch: '<rect x="7" y="7" width="10" height="10" rx="3"/><path d="M9 7l.6-4h4.8L15 7M9 17l.6 4h4.8l.6-4"/>',
  fridge: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v1.5M9 13v3"/>',
  washer: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="4.5"/><path d="M7 6.5h3"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
  box: '<path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8"/>',
};
export const ic = (n, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

const KIND = [[/холодил|мороз/i, 'fridge'], [/стирал|сушил|посудом/i, 'washer'], [/телевиз|монитор/i, 'tv'], [/ноут|macbook|laptop/i, 'laptop'], [/airpods|науш|колонк/i, 'ears'], [/watch|часы/i, 'watch'], [/iphone|samsung|galaxy|redmi|xiaomi|honor|телефон|poco|ipad|планш/i, 'smart']];
// Самое длинное совпадение: «iPhone 17 Pro Max» не станет «iPhone 17».
const fotoOf = (item) => { const t = item.toLowerCase(); const k = Object.keys(FOTO).filter((x) => t.startsWith(x.toLowerCase())).sort((a, b) => b.length - a.length)[0]; return k ? FOTO[k] : ''; };
export const pic = (d, cls = '') => {
  const src = fotoOf(d.item);
  const icon = ic((KIND.find(([r]) => r.test(d.item)) || [0, 'box'])[1], cls ? 48 : 24);
  return `<span class="pic ${cls}">${icon}${src ? `<img src="${esc(src)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span>`;
};
export const strip = (rows) => `<span class="strip${rows.length > 12 ? ' many' : ''}" role="img" aria-label="Оплачено ${rows.filter((r) => !r.left).length} из ${rows.length}">${rows.map((r) => `<i class="${r.state}"></i>`).join('')}</span>`;
export const lateText = (n) => `Долг ${n} ${plural(n, 'день', 'дня', 'дней')}`;
export const tag = (d, today) => {
  if (d.s.kind === 'done') return `<span class="tag t-ok">${ic('check', 16)}Закрыта</span>`;
  if (d.s.kind === 'late') return `<span class="tag t-bad">${lateText(d.s.lateDays)}</span>`;
  return d.s.open.due === today ? '<span class="tag t-now">Сегодня</span>' : `<span class="tag">${day(d.s.open.due)}</span>`;
};
export const withStatus = (deals, today) => deals.map((d) => ({ ...d, s: status(d, today) }));
export const nowSum = (d) => d.s.lateSum || (d.s.open ? d.s.open.left : 0);

// Столбцы по месяцам. Нажатие показывает числа месяца строкой под графиком (js/app.js, act.month).
export function chart(deals, today, back, ahead) {
  const list = byMonth(deals, today, back, ahead);
  const top = Math.max(1, ...list.map((m) => Math.max(m.plan, m.got)));
  const text = (m) => `В ${FULL[+m.month.slice(5) - 1]} пришло ${rub(m.got)} из ${rub(Math.max(m.plan, m.got))}`;
  const cur = list[back];
  const cols = list.map((m) => {
    const rest = Math.max(0, m.plan - m.got);
    return `<button class="col${m === cur ? ' cur' : ''}" data-act="month" data-text="${esc(text(m))}" aria-label="${esc(text(m))}"><span class="bars">${rest ? `<b class="rest" style="height:${(rest / top) * 100}%"></b>` : ''}${m.got ? `<b class="got" style="height:${(m.got / top) * 100}%"></b>` : ''}</span><span>${MON[+m.month.slice(5) - 1]}</span></button>`;
  }).join('');
  return { now: cur, text: text(cur), html: `<div class="chart">${cols}</div><div class="legend"><p class="month-text" aria-live="polite">Нажмите на месяц</p><span><i class="g"></i>пришло</span><span><i class="r"></i>ждём</span></div>` };
}

const wa = (p) => { let d = String(p).replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = `7${d.slice(1)}`; if (d.length === 10) d = `7${d}`; return /^7[3-9]\d{9}$/.test(d) ? d : ''; };
export const phoneOk = (p) => !!wa(p);
export const telLink = (p) => `tel:+${wa(p)}`;
// Напоминание: готовый текст, отправляет человек. Номер выдуманный: WhatsApp сам спросит, кому.
export function remind(d, today) {
  const first = d.name.split(' ')[0];
  const t = d.s.kind === 'late'
    ? `${first}, ассаламу алайкум! Напоминаю о платеже за ${d.item}: ${rub(d.s.lateSum)}. Срок был ${day(d.s.rows.find((r) => r.state === 'late').due)}.`
    : `${first}, ассаламу алайкум! Напоминаю: ${d.s.open.due === today ? 'сегодня' : day(d.s.open.due)} платёж за ${d.item}, ${rub(d.s.open.left)}.`;
  return `https://wa.me/${wa(d.phone)}?text=${encodeURIComponent(t)}`;
}
export const field = (label, name, value, extra = '', hint = '') => `<label class="field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${extra} autocomplete="off">${hint ? `<small>${hint}</small>` : ''}</label>`;
export const MONEY = 'inputmode="numeric" data-money';
export const empty = (title, text, btn = '') => `<div class="empty">${ic('box', 40)}<h2>${title}</h2><p>${text}</p>${btn}</div>`;
