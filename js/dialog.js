// Окна поверх экрана: ввод и подтверждение. Закрываются крестиком, кнопкой «Отмена» и клавишей Esc.
import { ic } from './ui.js?v=4b0a98aa';

const box = document.createElement('dialog');
let done = null;
document.body.append(box);
const finish = (v) => { const d = done; done = null; if (box.open) box.close(); if (d) d(v); };
box.addEventListener('close', () => { if (!box.open) finish(null); });
box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('[data-close]')) finish(null); });

// check(values) возвращает текст ошибки или пусто. Ответ: значения полей или null.
export function ask({ title, body = '', ok, danger = false, check = () => '' }) {
  finish(null);
  box.innerHTML = `<form method="dialog"><div class="hd"><h2>${title}</h2><button type="button" class="ib" data-close aria-label="Закрыть">${ic('close')}</button></div>${body}<p class="err" role="alert"></p><button class="${danger ? 'main kill' : 'main'}" type="submit">${ok}</button><button type="button" class="plain" data-close>Отмена</button></form>`;
  const f = box.querySelector('form');
  f.onsubmit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    const err = check(v);
    if (err) { f.querySelector('.err').textContent = err; return; }
    finish(v);
  };
  box.showModal();
  if (!body) f.querySelector('.plain').focus();
  return new Promise((r) => { done = r; });
}

const t = document.createElement('div');
t.className = 'toast'; t.setAttribute('role', 'status');
document.body.append(t);
let timer;
export function toast(text) { t.textContent = text; t.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => t.classList.remove('on'), 3200); }
