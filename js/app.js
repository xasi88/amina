// Запуск: какой экран открыт и что делают кнопки.
import * as store from './store.js?v=483aa849';
import { status, dueOf } from './calc.js?v=483aa849';
import { investor, KINDS } from './cash.js?v=483aa849';
import { sheets, workbook } from './xlsx.js?v=483aa849';
import { rub, num, digits, esc, field, MONEY, ic, nowSum, dayY } from './ui.js?v=483aa849';
import { ask, toast } from './dialog.js?v=483aa849';
import { home } from './screens/home.js?v=483aa849';
import { deals, rows } from './screens/deals.js?v=483aa849';
import { deal } from './screens/deal.js?v=483aa849';
import { month } from './screens/month.js?v=483aa849';
import * as P from './pays.js?v=483aa849';
import { cash } from './screens/cash.js?v=483aa849';
import { totalsScreen } from './screens/totals.js?v=483aa849';
import { more } from './screens/more.js?v=483aa849';
import * as F from './screens/form.js?v=483aa849';
import { drags } from './drag.js?v=483aa849';

const $ = (s) => document.querySelector(s);
const wide = matchMedia('(min-width: 1000px)');
const view = { list: '', kind: '', q: '', all: false };
let draft = null;
const TABS = [['', 'home', 'Главная'], ['deals', 'list', 'Сделки'], ['new', 'plus', 'Новая'], ['cash', 'cash', 'Касса'], ['totals', 'chart', 'Итоги']];

const route = () => location.hash.replace(/^#\/?/, '').split('/');
function draw(top) {
  const [page, id, no] = route();
  const s = store.get(); const t = store.today();
  if (page !== 'new' && page !== 'edit') draft = null;
  let html;
  if (page === 'deals') html = deals(s, t, view);
  else if (page === 'deal') html = deal(s, t, id);
  else if (page === 'month') html = month(s, t, id, +no);
  else if (page === 'new' || (page === 'edit' && store.deal(id))) {
    if (!draft || (page === 'edit' ? draft.id !== id : draft.edit)) draft = page === 'edit' ? F.fromDeal(store.deal(id)) : F.fresh(t, view.list || s.lists[0].id);
    html = F.form(s, draft);
  } else if (page === 'cash') html = cash(s, t, view);
  else if (page === 'totals') html = totalsScreen(s, t, wide.matches);
  else if (page === 'more') html = more(s);
  else html = home(s, t, wide.matches);
  $('#screen').innerHTML = html;
  document.body.classList.toggle('solo', ['new', 'edit', 'deal', 'month'].includes(page));
  const on = ['deal', 'edit', 'month'].includes(page) ? 'deals' : page;
  $('#tabs').innerHTML = `<div class="logo"><img src="icons/icon.svg" alt="" width="36" height="36">Амина</div>${TABS.map(([k, i, n]) => `<a href="#/${k}" class="${k === on ? 'on' : ''}${k === 'new' ? ' new' : ''}" ${k === on ? 'aria-current="page"' : ''}><i>${ic(i)}</i><span>${n}${k === 'new' ? '<em> сделка</em>' : ''}</span></a>`).join('')}<a href="#/more" class="gear ${on === 'more' ? 'on' : ''}"><i>${ic('gear')}</i><span>Ещё</span></a>`;
  if (top) scrollTo(0, 0);
}
const save = (fn, text) => toast(store.change(fn) ? text : 'Запомнить не вышло: память устройства закрыта или полна');
const go = (h) => { if (location.hash === h) draw(true); else location.hash = h; };
// skip: поле, в котором пишут. held: ползунок под пальцем, его кружок ведёт js/drag.js.
const patch = (skip, held) => {
  $('#res').innerHTML = F.resBlock(draft); $('#downs').innerHTML = F.downChips(draft);
  for (const [k, v] of Object.entries(F.shown(draft))) if (k !== skip) $(`[name=${k}]`).value = v;
  for (const [k, x] of Object.entries(F.sliders(draft))) { const r = $(`[data-range=${k}]`); r.min = x.min; r.max = x.max; r.disabled = x.off; if (k === held) continue; r.step = x.step; r.value = x.value; r.style.setProperty('--p', F.fill(x)); }
};
const dateField = (label = 'Дата', value = store.today()) => field(label, 'date', value, `type="date" required max="${store.today()}"`);
const badDate = (d) => (!/^\d{4}-\d\d-\d\d$/.test(d) ? 'Укажите дату' : d > store.today() ? 'Дата ещё не наступила' : '');
const WHY = field('Комментарий', 'note', '', 'placeholder="Почему изменили"', 'Можно не писать');
const inDeal = (s, id) => s.deals.find((x) => x.id === id);
const payError = (d, max, x) => { const n = digits(x.sum); return !n ? 'Введите сумму' : n > max ? `Больше остатка: можно до ${rub(max)}` : badDate(x.date) || (x.date < d.date ? `Раньше сделки: она от ${dayY(d.date)}` : ''); };

const act = {
  async pay(b) {
    const d = store.deal(b.dataset.id); const s = status(d, store.today());
    if (!s.open) return;
    const v = await ask({
      title: esc(d.name), ok: 'Принять', body: `<p class="quiet">${esc(d.item)}. Осталось ${rub(s.left)}</p>${field('Сколько внёс, ₽', 'sum', num(+b.dataset.sum || nowSum({ s })), MONEY)}${dateField('Когда')}${field('Комментарий', 'note', '', '', 'Можно не писать')}`,
      check: (x) => payError(d, s.left, x),
    });
    if (v) save((x) => P.addPay(inDeal(x, d.id), { id: store.newId(), sum: digits(v.sum), date: v.date, note: v.note.trim() }, store.now()), `Принято ${rub(digits(v.sum))}`);
  },
  async editpay(b) {
    const d = store.deal(b.dataset.id); const p = d.pays.find((x) => x.id === b.dataset.p);
    const v = await ask({
      title: 'Изменить платёж', ok: 'Сохранить', more: 'Удалить платёж', body: `<p class="quiet">Сейчас: ${rub(p.sum)}, ${dayY(p.date)}</p>${field('Сумма, ₽', 'sum', num(p.sum), MONEY)}${dateField('Дата', p.date)}${WHY}`,
      check: (x) => payError(d, status(d, store.today()).left + p.sum, x) || (digits(x.sum) === p.sum && x.date === p.date && !x.note.trim() ? 'Вы ничего не изменили' : ''),
    });
    if (!v) return;
    if (!v.more) { save((s) => P.editPay(inDeal(s, d.id), p.id, { sum: digits(v.sum), date: v.date }, v.note.trim(), store.now()), 'Изменение записано'); return; }
    const w = await ask({ title: `Удалить платёж ${rub(p.sum)}?`, body: `<p>Запись об удалении останется в истории.</p>${WHY}`, ok: 'Удалить', danger: true });
    if (w) save((s) => P.delPay(inDeal(s, d.id), p.id, w.note.trim(), store.now()), 'Платёж удалён');
  },
  async movedue(b) {
    const d = store.deal(b.dataset.id); const n = +b.dataset.n; const old = dueOf(d, n);
    const v = await ask({
      title: `Срок платежа ${n}`, ok: 'Сохранить', body: `<p class="quiet">Сейчас: ${dayY(old)}</p>${field('Новый срок', 'date', old, 'type="date" required')}${WHY}`,
      check: (x) => {
        if (!/^\d{4}-\d\d-\d\d$/.test(x.date)) return 'Укажите дату';
        const e = P.dueError(d, n, x.date);
        if (e) return e.from ? `Нужно позже, чем ${dayY(e.from)}` : `Нужно раньше следующего срока, ${dayY(e.to)}. Сначала перенесите следующий месяц`;
        return x.date === old && !x.note.trim() ? 'Вы ничего не изменили' : '';
      },
    });
    if (v) save((s) => P.moveDue(inDeal(s, d.id), n, v.date, v.note.trim(), store.now()), 'Изменение записано');
  },
  async deldeal(b) {
    const d = store.deal(b.dataset.id);
    if (await ask({ title: 'Удалить сделку?', body: `<p>${esc(d.name)}, ${esc(d.item)}. Вместе с ней пропадут её платежи.</p>`, ok: 'Удалить', danger: true })) { draft = null; history.replaceState(null, '', '#/deals'); save((s) => { s.deals = s.deals.filter((x) => x.id !== d.id); }, 'Сделка удалена'); }
  },
  down(b) { if (!draft.cost) return; draft.down = +b.dataset.v; patch(); },
  autoprice() { F.set(draft, 'rate', null); patch(); },
  tobuyer() { if (!F.result(draft).ok) { $('#res').classList.add('shake'); setTimeout(() => $('#res').classList.remove('shake'), 400); return; } draft.step = 2; draw(true); },
  tocalc() { draft.step = 1; draw(true); },
  savedeal() {
    const f = draft; const r = F.result(f);
    document.querySelectorAll('#screen [name]').forEach((i) => { f[i.name] = i.value.trim(); });
    const err = !f.name ? 'Напишите имя покупателя' : !f.item ? 'Напишите товар' : badDate(f.date);
    if (err) { $('#err').textContent = err; return; }
    const old = f.edit ? store.deal(f.id) : null;
    const id = old ? old.id : store.newId();
    const downDate = old && old.downDate !== old.date ? old.downDate : f.date;
    const d = { id, name: f.name, phone: f.phone, item: f.item, cost: f.cost, price: r.price, down: r.down, downDate, months: r.months, date: f.date, list: f.list, note: f.note, pays: old ? old.pays : [] };
    if (f.rate !== null) d.rate = f.rate;
    if (old) { P.keepDues(old, d, store.now()); P.logTerms(old, d, f.why || '', store.now()); }
    draft = null; history.replaceState(null, '', `#/deal/${id}`);
    save((s) => { const i = s.deals.findIndex((x) => x.id === id); if (i < 0) s.deals.unshift(d); else s.deals[i] = d; }, old ? 'Сделка изменена' : 'Сделка создана');
    scrollTo(0, 0);
  },
  list(b) { view.list = b.dataset.v; draw(); },
  kind(b) { view.kind = b.dataset.v; draw(); },
  allflow() { view.all = true; draw(); },
  month(b) { const g = b.closest('.gr'); g.querySelectorAll('.col').forEach((c) => c.classList.toggle('cur', c === b)); g.querySelector('.month-text').textContent = b.dataset.text; },
  nophone() { toast('Настоящего номера в этой сделке нет'); },
  async move(b, kind = b.dataset.kind, list = '') {
    const inv = store.get().lists.filter((l) => l.investor);
    if (kind === 'invest' && !inv.length) { toast('Сначала добавьте инвестора'); return; }
    const l = inv.find((x) => x.id === list);
    const due = l ? investor(store.get(), l, store.today()).due : 0;
    const who = kind === 'invest' ? `<label class="field"><span>Инвестор</span><select name="list">${inv.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select></label>` : kind === 'out' ? field('На что', 'note', '', 'placeholder="Например: доставка"') : '';
    const v = await ask({ title: l ? `Выплата: ${esc(l.name)}` : KINDS[kind].name, ok: 'Записать', body: `${who}${field('Сумма, ₽', 'sum', due ? num(due) : '', MONEY)}${dateField()}`, check: (x) => (digits(x.sum) ? badDate(x.date) : 'Введите сумму') });
    if (v) save((s) => s.moves.push({ id: store.newId(), kind, sum: digits(v.sum), date: v.date, list: list || v.list || '', note: (v.note || '').trim() }), 'Записано в кассу');
  },
  payout(b) { return act.move(b, 'payout', b.dataset.id); },
  async delmove(b) { if (await ask({ title: 'Удалить запись из кассы?', ok: 'Удалить', danger: true })) save((s) => { s.moves = s.moves.filter((m) => m.id !== b.dataset.id); }, 'Запись удалена'); },
  async addlist() {
    const v = await ask({ title: 'Новый лист', ok: 'Добавить', body: `${field('Имя', 'name', '')}<label class="tick"><input type="checkbox" name="investor" checked><span>Это инвестор, доход 50 на 50</span></label>${dateField('Начало договора')}`, check: (x) => (x.name.trim() ? badDate(x.date) : 'Напишите имя') });
    if (v) save((s) => s.lists.push({ id: store.newId(), name: v.name.trim(), investor: !!v.investor, start: v.date }), 'Лист добавлен');
  },
  async editlist(b) {
    const l = store.get().lists.find((x) => x.id === b.dataset.id);
    const v = await ask({ title: 'Инвестор', ok: 'Сохранить', body: field('Имя', 'name', l.name) + field('Начало договора', 'date', l.start, 'type="date" required'), check: (x) => (x.name.trim() ? badDate(x.date) : 'Напишите имя') });
    if (v) save((s) => Object.assign(s.lists.find((x) => x.id === l.id), { name: v.name.trim(), start: v.date }), 'Сохранено');
  },
  excel() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([workbook(sheets(store.get(), store.today()))], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `Амина ${store.today()}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Таблица скачана');
  },
  async clear() { if (await ask({ title: 'Стереть примеры?', body: '<p>Все сделки и записи кассы на этом устройстве пропадут.</p>', ok: 'Стереть', danger: true })) { view.list = ''; store.clear(); go('#/'); } },
  async primer() { if (await ask({ title: 'Стереть всё?', body: '<p>Ваши сделки на этом устройстве пропадут, вернуть их нельзя. Вместо них встанут примеры.</p>', ok: 'Стереть', danger: true })) { view.list = ''; store.setPrimer(); go('#/'); } },
};

document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](b); });
document.addEventListener('input', (e) => {
  const i = e.target;
  if (i.matches('[data-money]')) { const n = digits(i.value); i.value = i.value.replace(/\D/g, '') ? num(n) : ''; }
  if (i.id === 'q') { view.q = i.value; $('#rows').innerHTML = rows(store.get(), store.today(), view); return; }
  if (!draft || !i.closest('#screen')) return;
  if (draft.step === 2) { draft[i.name] = i.value; return; }
  if (i.dataset.range) { F.set(draft, i.dataset.range, +i.value); patch(); return; }
  if (i.name === 'months') i.value = i.value.replace(/\D/g, '');
  if (i.name === 'rate') i.value = i.value.replace(/[^\d.,]/g, '').replace('.', ',').replace(/^(\d*,\d{0,2}).*$/, '$1');
  const v = !/\d/.test(i.value) ? null : i.name === 'rate' ? Number(i.value.replace(',', '.')) : digits(i.value);
  F.set(draft, i.name, i.name === 'cost' ? v || 0 : v);
  patch(i.name);
});
drags($('#screen'), (name, v, held) => { if (!draft) return; F.set(draft, name, v); patch('', held ? name : ''); }, () => { if (draft && $('.slide')) patch(); });
document.addEventListener('error', (e) => { if (e.target.matches?.('.pic img')) e.target.remove(); }, true);
document.addEventListener('load', (e) => { if (e.target.matches?.('.pic img')) e.target.parentElement.classList.add('has'); }, true);
addEventListener('hashchange', () => draw(true));
wide.addEventListener('change', () => { if (!draft) draw(); });
store.onChange(() => draw());
store.load();
draw();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const had = !!navigator.serviceWorker.controller; let once = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once && !draft) { once = true; location.reload(); } });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
