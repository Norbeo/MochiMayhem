// Simulations navigateur : consentement UMP, publicités et achats (en natif, les vrais SDK prennent le relais).
import { hooks } from '../services/platform.js';
import { $, show } from './dom.js';
import { ic } from '../art.js';
import { t } from '../core/i18n.js';
import { sfx } from '../core/audio.js';

function panel(html) {
  const root = $('#modal');
  root.innerHTML = `<div class="panel">${html}</div>`;
  show(root, true);
  return root;
}

function close() {
  const root = $('#modal');
  show(root, false);
  root.innerHTML = '';
  root.onclick = null;
}

export function installMocks() {
  hooks.consent = (fromSettings) => new Promise((resolve) => {
    if (window.__autoReward) return resolve(true);
    const root = panel(`<h1>${ic('icon/ui_lock')} ${t('consent.title')}</h1><p>${t('consent.text')}</p>
      <div class="btns h">${fromSettings ? `<button class="btn" data-v="1">${t('consent.close')}</button>`
    : `<button class="btn white" data-v="0">${t('consent.refuse')}</button><button class="btn" data-v="1">${t('consent.accept')}</button>`}</div>`);
    root.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      sfx('click');
      close();
      resolve(b.dataset.v === '1');
    };
  });

  hooks.ad = (kind) => new Promise((resolve) => {
    let left = kind === 'rewarded' ? 3 : 2;
    const root = panel(`<h1>${ic('icon/ui_ad')} ${t('ad.title')}</h1><div class="adfake">${t('ad.text')}</div><div class="muted" id="adCount"></div>
      <div class="btns"><button class="btn white sm" id="adClose">${t('ad.skip')}</button></div>`);
    const count = $('#adCount');
    let rewarded = false;
    const tick = () => {
      if (left > 0) {
        count.textContent = t('ad.wait', { n: left });
        left--;
        setTimeout(tick, 1000);
      } else {
        rewarded = true;
        count.textContent = '✓';
      }
    };
    tick();
    root.onclick = (e) => {
      if (!e.target.closest('#adClose')) return;
      close();
      resolve(kind === 'rewarded' ? rewarded : true);
    };
  });

  hooks.purchase = (key) => new Promise((resolve) => {
    const name = key === 'vip' ? t('shop.vip') : t('shop.starter');
    const root = panel(`<h1>${ic('icon/ui_shop')} ${t('buy.confirmTitle')}</h1><p>${t('buy.confirm', { n: name })}</p>
      <div class="btns h"><button class="btn white" data-v="0">${t('buy.cancel')}</button><button class="btn" data-v="1">${t('buy.ok')}</button></div>`);
    root.onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      close();
      resolve(b.dataset.v === '1');
    };
  });
}
