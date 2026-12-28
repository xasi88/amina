// Расчёты «Амины»: без экрана и базы, их проверяют тесты (tests/calc.test.mjs).
// Деньги: целые рубли. Даты: строки ГГГГ-ММ-ДД.

export const LIMITS = { minPrice: 6000, minRest: 4000, maxPrice: 1000000 };

// Взнос по калькулятору заказчика: 25% цены, вниз до 100 ₽.
export const autoDown = (cost) => Math.floor(cost / 400) * 100;

// Срок по остатку. Меньше предела файла: null.
// В файле последняя строка до 200 000 ₽. Выше тот же срок, пока заказчик не ответит (ТЗ, В-14).
export function autoMonths(rest) {
  if (rest < LIMITS.minRest) return null;
  if (rest < 10500) return 4;
  if (rest < 15000) return 5;
  if (rest <= 37500) return 6;
  if (rest < 45000) return 7;
  return 8;
}

// Платёж в месяц: остаток / срок + наценка (5⅓%, с 37 500 ₽ 4%), вверх до 50 ₽.
// Считаем дробью из целых чисел, чтобы округление не ошибалось.
export function autoMonthly(rest, months) {
  return rest < 37500
    ? Math.ceil((rest * (300 + 16 * months)) / (15000 * months)) * 50
    : Math.ceil((rest * (100 + 4 * months)) / (5000 * months)) * 50;
}

// Полный расчёт. down и months можно не давать: тогда они по калькулятору.
export function quote(cost, down = null, months = null) {
  if (!(cost > 0)) return { ok: false, why: 'empty' };
  if (cost < LIMITS.minPrice) return { ok: false, why: 'low' };
  if (cost > LIMITS.maxPrice) return { ok: false, why: 'high' };
  const d = down === null ? autoDown(cost) : down;
  if (d >= cost) return { ok: false, why: 'down' };
  const rest = cost - d;
  const m = months === null ? autoMonths(rest) : months;
  if (!m) return { ok: false, why: 'low' };
  const monthly = autoMonthly(rest, m);
  const price = d + monthly * m;
  return { ok: true, down: d, months: m, monthly, price, income: price - cost, perMonth: Math.round((price - cost) / m) };
}

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

// То же число через n месяцев. 31 января + 1 = 28 (29) февраля.
export function addMonths(date, n) {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(y, m + n, 0).getDate();
  return iso(new Date(y, m - 1 + n, Math.min(d, last)));
}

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

// График сделки. Деньги закрывают месяцы по порядку (ТЗ, «Временные решения»).
// state: paid, part, late, next, wait.
export function schedule(deal, today) {
  const monthly = monthlyOf(deal);
  let rest = Math.max(0, deal.price - deal.down);
  const pays = [...(deal.pays || [])].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  let i = 0;
  let have = pays.length ? pays[0].sum : 0;
  let nextFound = false;
  const rows = [];
  for (let n = 1; n <= deal.months; n++) {
    const sum = n === deal.months ? rest : Math.min(monthly, rest);
    rest -= sum;
    let paid = 0;
    let paidDate = null;
    while (paid < sum && i < pays.length) {
      const take = Math.min(sum - paid, have);
      paid += take;
      have -= take;
      if (take > 0) paidDate = pays[i].date;
      if (have === 0) { i++; have = i < pays.length ? pays[i].sum : 0; }
    }
    const due = addMonths(deal.date, n);
    let state;
    if (paid >= sum) state = 'paid';
    else if (due < today) state = 'late';
    else if (!nextFound) { state = paid > 0 ? 'part' : 'next'; nextFound = true; } else state = 'wait';
    rows.push({ n, due, sum, paid, left: sum - paid, paidDate, state });
  }
  return rows;
}

// Сводка одной сделки: сколько внёс, сколько осталось, что просрочено, что следующее.
export function status(deal, today) {
  const rows = schedule(deal, today);
  const got = deal.down + (deal.pays || []).reduce((s, p) => s + p.sum, 0);
  const left = Math.max(0, deal.price - got);
  const late = rows.filter((r) => r.state === 'late');
  const open = rows.find((r) => r.state !== 'paid') || null;
  return {
    rows, got, left, open,
    monthly: monthlyOf(deal),
    income: deal.price - deal.cost,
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
