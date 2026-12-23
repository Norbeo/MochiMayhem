import { t } from '../core/i18n.js';
import { sfx } from '../core/audio.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let toastTimer = null;
export function toast(msg) {
  const el = $('#toast');
  el.innerHTML = msg; // textes internes uniquement (peuvent contenir une icône)
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}

/** Délégation d'évènements : <button data-act="x" data-arg="y"> appelle handlers.x('y', element). */
export function bindActions(root, handlers) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b || b.disabled || b.classList.contains('off')) return;
    const fn = handlers[b.dataset.act];
    if (fn) {
      sfx('click');
      fn(b.dataset.arg, b, e);
    }
  });
}

export function applyI18n(root = document) {
  $$('[data-i18n]', root).forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
}

export function show(el, on = true) {
  el.classList.toggle('hidden', !on);
}

/** Fenêtre modale générique. buttons: [{label, cls, value}] -> promesse résolue avec value. */
export function modal({ title, body = '', buttons = [{ label: t('ok'), value: true }], panelCls = '' }) {
  const root = $('#modal');
  return new Promise((resolve) => {
    root.innerHTML = `<div class="panel ${panelCls}"><h1>${title}</h1><div class="mbody">${body}</div><div class="btns">${buttons
      .map((b, i) => `<button class="btn ${b.cls || ''}" data-i="${i}">${b.label}</button>`).join('')}</div></div>`;
    show(root, true);
    root.onclick = (e) => {
      const b = e.target.closest('button[data-i]');
      if (!b) return;
      sfx('click');
      show(root, false);
      root.innerHTML = '';
      root.onclick = null;
      resolve(buttons[+b.dataset.i].value);
    };
  });
}

export function closeModal() {
  const root = $('#modal');
  show(root, false);
  root.innerHTML = '';
  root.onclick = null;
}
