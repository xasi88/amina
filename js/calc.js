// Расчёты «Амины»: без экрана и базы, их проверяют тесты (tests/calc.test.mjs).
// Деньги: целые рубли. Даты: строки ГГГГ-ММ-ДД.

export const LIMITS = { minPrice: 10000, maxPrice: 1000000 };

// Наценка в месяц от остатка, проценты (ТЗ, Т-69).
export const RATE = { withDown: 3, noDown: 4 };

// Взнос по калькулятору заказчика: 25% цены, вниз до 100 ₽.
export const autoDown = (cost) => Math.floor(cost / 400) * 100;

// Срок, который приложение подставляет само, по остатку. Человек меняет его от 3 до 12 месяцев.
export function autoMonths(rest) {
  if (rest < 10500) return 4;
  if (rest < 15000) return 5;
  if (rest <= 37500) return 6;
  if (rest < 45000) return 7;
  return 8;
}

// Платёж в месяц: остаток / срок + наценка, вверх до 50 ₽.
// Считаем дробью из целых чисел (ставка в сотых процента), чтобы округление не ошибалось.
export const autoMonthly = (rest, months, rate) => Math.ceil((rest * (10000 + Math.round(rate * 100) * months)) / (500000 * months)) * 50;

// Полный расчёт. down и months можно не давать: тогда они по калькулятору.
// own: своя ставка для клиента (ТЗ, Т-81), с ней пределы цены не действуют.
export function quote(cost, down = null, months = null, own = null) {
  if (!(cost > 0)) return { ok: false, why: 'empty' };
  if (own === null && cost < LIMITS.minPrice) return { ok: false, why: 'low' };
  if (own === null && cost > LIMITS.maxPrice) return { ok: false, why: 'high' };
  const d = down === null ? autoDown(cost) : down;
  if (d >= cost) return { ok: false, why: 'down' };
  const rest = cost - d;
  const rate = own ?? (d > 0 ? RATE.withDown : RATE.noDown);
  const m = months === null ? autoMonths(rest) : months;
  const price = rate === 0 ? cost : d + autoMonthly(rest, m, rate) * m;
  const monthly = monthlyOf({ price, down: d, months: m });
  return { ok: true, down: d, months: m, rate, monthly, price, income: price - cost, perMonth: Math.round((price - cost) / m) };
}

// Ставка сделки: своя или обычная, если цена по ней и вышла. Цену ставили вручную: сколько получилось, до десятых.
export function rateOf({ cost, down, months, price, rate = null }) {
  const rest = cost - down;
  if (rest <= 0 || !months) return null;
  for (const r of [rate, null]) { const q = quote(cost, down, months, r); if (q.ok && q.price === price) return q.rate; }
  return Math.round((((price - down) / rest - 1) * 1000) / months) / 10;
}

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// То же число через n месяцев. 31 января + 1 = 28 (29) февраля.
export function addMonths(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(y, m + n, 0).getDate();
  return iso(new Date(y, m - 1 + n, Math.min(d, last)));
}

// Срок месяца n: по графику или тот, на который договорились (ТЗ, Т-80).
export const dueOf = (deal, n) => deal.dues?.[n] || addMonths(deal.date, n);

export const daysBetween = (a, b) => {
  const t = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 864e5);
};

// Платёж при цене вручную: поровну, вверх до 50 ₽. Последний месяц забирает разницу.
export function monthlyOf(deal) {
  const rest = Math.max(0, deal.price - deal.down);
  const even = rest / deal.months;
  return Number.isInteger(even) ? even : Math.min(rest, Math.ceil(even / 50) * 50);
}

// График сделки (ТЗ, Т-25). state: paid, short, part, late, next, wait.
// Деньги закрывают месяцы по порядку. Принёс меньше, и срок месяца прошёл: недостача (moved) уходит в общий остаток,
// её ждём вместе с последним платежом. from: какие платежи попали в месяц и сколько от каждого. Просрочка: за месяц не принёс ничего (остаток прошлого платежа не в счёт).
export function schedule(deal, today) {
  const monthly = monthlyOf(deal);
  let rest = Math.max(0, deal.price - deal.down);
  const rows = [];
  for (let n = 1; n <= deal.months; n++) {
    const sum = n === deal.months ? rest : Math.min(monthly, rest);
    rest -= sum;
    rows.push({ n, due: dueOf(deal, n), sum, paid: 0, moved: 0, paidDate: null, from: [], own: false });
  }
  const last = rows[rows.length - 1];
  const need = (r) => r.sum - r.paid - r.moved;
  const moved = () => rows.reduce((s, r) => s + r.moved, 0);
  const settle = (date) => { for (const r of rows) if (r !== last && r.own && r.due < date) r.moved = r.sum - r.paid; };
  const pays = [...(deal.pays || [])].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  for (const p of pays) {
    settle(p.date);
    let have = p.sum;
    const give = (r, max) => { const t = Math.min(have, max); if (t > 0) { r.paid += t; have -= t; r.paidDate = p.date; const f = r.from.find((x) => x.id === p.id); if (f) f.sum += t; else r.from.push({ id: p.id, sum: t }); } return t; };
    const cover = () => { for (const r of rows) if (r.moved) r.moved -= give(r, r.moved); };
    const first = rows.find((r) => need(r) > 0);
    // Ровно недостача: человек её и вернул. Иначе сначала месяц по очереди и все наступившие, потом недостача, потом вперёд.
    if (moved() === have && !(first && need(first) === have)) cover();
    if (first && have) { give(first, need(first)); first.own = true; }
    for (const r of rows) if (have && r.due <= p.date) give(r, need(r));
    cover();
    for (const r of rows) give(r, need(r));
  }
  settle(today);
  const extra = moved();
  let nextFound = false;
  return rows.map(({ own, ...r }) => {
    const add = r.n === last.n ? extra : 0;
    const left = r.sum - r.paid - r.moved + add;
    let state;
    if (left === 0) state = r.moved ? 'short' : 'paid';
    else if (r.due < today) state = 'late';
    else if (!nextFound) { state = r.paid > 0 ? 'part' : 'next'; nextFound = true; } else state = 'wait';
    return { ...r, extra: add, left, state };
  });
}

// Сводка одной сделки: сколько внёс, сколько осталось, что просрочено, что следующее.
export function status(deal, today) {
  const rows = schedule(deal, today);
  const got = deal.down + (deal.pays || []).reduce((s, p) => s + p.sum, 0);
  const left = Math.max(0, deal.price - got);
  const late = rows.filter((r) => r.state === 'late');
  const open = rows.find((r) => r.left > 0) || null;
  return {
    rows, got, left, open,
    monthly: monthlyOf(deal),
    income: deal.price - deal.cost,
    short: rows.reduce((s, r) => s + r.moved, 0),
    lateSum: late.reduce((s, r) => s + r.left, 0),
    lateDays: late.length ? daysBetween(late[0].due, today) : 0,
    kind: left === 0 ? 'done' : late.length ? 'late' : 'ok',
  };
}

// Итоги по списку сделок.
export function totals(deals, today) {
  const t = { count: deals.length, cost: 0, price: 0, income: 0, down: 0, got: 0, left: 0, late: 0, lateCount: 0, doneCount: 0 };
  for (const d of deals) {
    const s = status(d, today);
    t.cost += d.cost; t.price += d.price; t.income += s.income; t.down += d.down;
    t.got += s.got; t.left += s.left; t.late += s.lateSum;
    if (s.kind === 'late') t.lateCount++;
    if (s.kind === 'done') t.doneCount++;
  }
  return t;
}

// Деньги по месяцам: план по графику и что пришло (взносы и платежи).
export function byMonth(deals, today, back = 5, ahead = 6) {
  const base = today.slice(0, 7) + '-01';
  const list = [];
  for (let k = -back; k <= ahead; k++) list.push({ month: addMonths(base, k).slice(0, 7), plan: 0, got: 0 });
  const at = new Map(list.map((x) => [x.month, x]));
  const add = (date, key, sum) => { const x = at.get(date.slice(0, 7)); if (x) x[key] += sum; };
  for (const d of deals) {
    if (d.down) { add(d.downDate || d.date, 'plan', d.down); add(d.downDate || d.date, 'got', d.down); }
    for (const p of d.pays || []) add(p.date, 'got', p.sum);
    for (const r of schedule(d, today)) add(r.due, 'plan', r.sum);
  }
  return list;
}
