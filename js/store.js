// Хранение. Экраны знают только эти функции: общая база в России заменит один этот файл.
import { primer } from './primer.js?v=b2d2a604';
import { iso } from './calc.js?v=b2d2a604';

const KEY = 'amina-data-1';
let state = null;
const subs = new Set();

export const today = () => iso(new Date());
// Время правки на этом устройстве, для истории изменений.
export const now = () => { const d = new Date(); return `${iso(d)}T${d.toTimeString().slice(0, 5)}`; };
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const good = (s) => s && Array.isArray(s.deals) && Array.isArray(s.lists) && s.lists.length > 0 && Array.isArray(s.moves);

export function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (good(s)) { state = s; return state; }
  } catch { /* память закрыта или испорчена: ставим примеры */ }
  state = primer(today());
  return state;
}
export const get = () => state;
export const deal = (id) => state.deals.find((d) => d.id === id);
export const onChange = (fn) => subs.add(fn);

// Любая правка идёт сюда. Возвращает false, если запомнить не вышло.
export function change(fn) {
  const next = structuredClone(state);
  fn(next);
  let saved = true;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { saved = false; }
  state = next;
  subs.forEach((f) => f(state));
  return saved;
}
export const setPrimer = () => change((s) => Object.assign(s, primer(today())));
export const clear = () => change((s) => Object.assign(s, { sample: false, deals: [], moves: [], lists: [{ id: 'my', name: 'Мои', investor: false }] }));

// Вторая вкладка того же браузера видит правку сразу.
if (typeof addEventListener === 'function') {
  addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { load(); subs.forEach((f) => f(state)); } });
}
