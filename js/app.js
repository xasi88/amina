// Запуск: какой экран открыт и что делают кнопки.
import * as store from './store.js?v=4b0a98aa';
import { status } from './calc.js?v=4b0a98aa';
import { investor, KINDS } from './cash.js?v=4b0a98aa';
import { sheets, workbook } from './xlsx.js?v=4b0a98aa';
import { rub, num, digits, esc, field, MONEY, ic, nowSum } from './ui.js?v=4b0a98aa';
import { ask, toast } from './dialog.js?v=4b0a98aa';
import { home } from './screens/home.js?v=4b0a98aa';
import { deals, rows } from './screens/deals.js?v=4b0a98aa';
import { deal } from './screens/deal.js?v=4b0a98aa';
import { cash } from './screens/cash.js?v=4b0a98aa';
import { totalsScreen } from './screens/totals.js?v=4b0a98aa';
import { more } from './screens/more.js?v=4b0a98aa';
import * as F from './screens/form.js?v=4b0a98aa';

const $ = (s) => document.querySelector(s);
const wide = matchMedia('(min-width: 1000px)');
const view = { list: '', kind: '', q: '', all: false };
let draft = null;
const TABS = [['', 'home', 'Главная'], ['deals', 'list', 'Сделки'], ['new', 'plus', 'Новая'], ['cash', 'cash', 'Касса'], ['totals', 'chart', 'Итоги']];

const route = () => location.hash.replace(/^#\/?/, '').split('/');
function draw(top) {
  const [page, id] = route();
  const s = store.get(); const t = store.today();
  if (page !== 'new' && page !== 'edit') draft = null;
  let html;
  if (page === 'deals') html = deals(s, t, view);
  else if (page === 'deal') html = deal(s, t, id);
  else if (page === 'new' || (page === 'edit' && store.deal(id))) {
    if (!draft || (page === 'edit' ? draft.id !== id : draft.edit)) draft = page === 'edit' ? F.fromDeal(store.deal(id)) : F.fresh(t, view.list || s.lists[0].id);
    html = F.form(s, draft);
  } else if (page === 'cash') html = cash(s, t, view);
  else if (page === 'totals') html = totalsScreen(s, t, wide.matches);
  else if (page === 'more') html = more(s);
  else html = home(s, t, wide.matches);
  $('#screen').innerHTML = html;
  document.body.classList.toggle('solo', ['new', 'edit', 'deal'].includes(page));
  const on = page === 'deal' || page === 'edit' ? 'deals' : page;
  $('#tabs').innerHTML = `<div class="logo"><img src="icons/icon.svg" alt="" width="36" height="36">Амина</div>${TABS.map(([k, i, n]) => `<a href="#/${k}" class="${k === on ? 'on' : ''}${k === 'new' ? ' new' : ''}" ${k === on ? 'aria-current="page"' : ''}><i>${ic(i)}</i><span>${n}${k === 'new' ? '<em> сделка</em>' : ''}</span></a>`).join('')}<a href="#/more" class="gear ${on === 'more' ? 'on' : ''}"><i>${ic('gear')}</i><span>Ещё</span></a>`;
  if (top) scrollTo(0, 0);
}
const save = (fn, text) => toast(store.change(fn) ? text : 'Запомнить не вышло: память устройства закрыта или полна');
const go = (h) => { if (location.hash === h) draw(true); else location.hash = h; };
const patch = (skip) => {
  $('#res').innerHTML = F.resBlock(draft); $('#mon').innerHTML = F.monthsBlock(draft); $('#downs').innerHTML = F.downChips(draft);
  if (skip !== 'down' && draft.down === null) $('[name=down]').value = F.downShown(draft);
  if (skip !== 'price' && draft.price === null) $('[name=price]').value = F.priceShown(draft);
};
const dateField = (label = 'Дата') => field(label, 'date', store.today(), `type="date" required max="${store.today()}"`);
const badDate = (d) => (!/^\d{4}-\d\d-\d\d$/.test(d) ? 'Укажите дату' : d > store.today() ? 'Дата ещё не наступила' : '');

const act = {
  async pay(b) {
    const d = store.deal(b.dataset.id); const s = status(d, store.today());
    if (!s.open) return;
    const v = await ask({
      title: esc(d.name), ok: 'Принять', body: `<p class="quiet">${esc(d.item)}. Осталось ${rub(s.left)}</p>${field('Сколько внёс, ₽', 'sum', num(nowSum({ s })), MONEY)}${dateField('Когда')}`,
      check: (x) => { const n = digits(x.sum); return !n ? 'Введите сумму' : n > s.left ? `Больше остатка: осталось ${rub(s.left)}` : badDate(x.date); },
    });
    if (v) save((x) => { x.deals.find((y) => y.id === d.id).pays.push({ id: store.newId(), sum: digits(v.sum), date: v.date }); }, `Принято ${rub(digits(v.sum))}`);
  },
  async delpay(b) {
    const p = store.deal(b.dataset.id).pays.find((x) => x.id === b.dataset.p);
    if (await ask({ title: `Удалить платёж ${rub(p.sum)}?`, ok: 'Удалить', danger: true })) save((s) => { const d = s.deals.find((x) => x.id === b.dataset.id); d.pays = d.pays.filter((x) => x.id !== p.id); }, 'Платёж удалён');
  },
  async deldeal(b) {
    const d = store.deal(b.dataset.id);
    if (await ask({ title: 'Удалить сделку?', body: `<p>${esc(d.name)}, ${esc(d.item)}. Вместе с ней пропадут её платежи.</p>`, ok: 'Удалить', danger: true })) { draft = null; history.replaceState(null, '', '#/deals'); save((s) => { s.deals = s.deals.filter((x) => x.id !== d.id); }, 'Сделка удалена'); }
  },
  months(b) { draft.months = +b.dataset.v; patch(); },
  down(b) { if (!draft.cost) return; draft.down = +b.dataset.v; $('[name=down]').value = num(draft.down); patch(); },
  autoprice() { draft.price = null; patch(); },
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
  const v = i.value ? digits(i.value) : null;
  if (i.name === 'cost') draft.cost = v || 0; else draft[i.name] = v;
  patch(i.name);
});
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
