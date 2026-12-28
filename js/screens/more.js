// Ещё: таблица, примеры, версии.
import { VERSIONS } from '../version.js?v=684128bc';
import { esc, ic } from '../ui.js?v=684128bc';

const ru = (d) => d.split('-').reverse().join('.');
export const more = (state) => `<header class="bar"><a class="ib" href="#/" aria-label="Назад">${ic('back')}</a><h1>Ещё</h1></header><div class="sheet full narrow">
<h2>Данные</h2><p>Сделки хранятся только на этом устройстве. Общая база для телефона, компьютера и помощника появится следующим шагом.</p>
<button class="soft wide" data-act="excel">${ic('save', 20)}Скачать таблицу Excel</button>
${state.sample ? '<p class="gap">Сейчас стоят выдуманные сделки, чтобы посмотреть, как всё работает.</p><button class="soft wide" data-act="clear">Стереть примеры и начать с пустого</button>' : '<button class="danger" data-act="primer">Стереть всё и вернуть примеры</button>'}
<h2>Что нового</h2>${VERSIONS.map((v) => `<section class="ver"><h3>${esc(v.v)}. ${esc(v.title)}</h3><p class="quiet">${ru(v.date)}</p><ul>${v.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></section>`).join('')}</div>`;
