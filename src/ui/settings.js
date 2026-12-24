// Réglages : son, musique, vibrations, langue, confidentialité (UMP), mentions.
import { app } from '../app.js';
import { $, show, modal, closeModal, toast } from './dom.js';
import { ic } from '../art.js';
import { t, setLang, detectLang, getLang } from '../core/i18n.js';
import { persist, resetSave, persistNow } from '../core/storage.js';
import { setAudioPrefs, sfx } from '../core/audio.js';
import { SENS_MAX } from '../core/input.js';
import { CONFIG } from '../config.js';
import { showPrivacyOptions, privacyOptionsRequired } from '../services/consent.js';

/** Réglage de sensibilité (− / +), partagé entre les réglages et le menu pause. */
export function sensRow() {
  const v = app.save.settings.sens;
  const pips = Array.from({ length: SENS_MAX }, (_, i) => `<i class="${i < v ? 'on' : ''}"></i>`).join('');
  return `<div class="toggle sens"><span>${t('set.sens')}</span><div><button class="icon-btn" data-act="sens" data-do="sens" data-arg="-1" aria-label="-">−</button><div class="pips">${pips}</div><button class="icon-btn" data-act="sens" data-do="sens" data-arg="1" aria-label="+">+</button></div></div>`;
}

export function changeSens(d) {
  const s = app.save.settings;
  s.sens = Math.min(SENS_MAX, Math.max(1, s.sens + d));
  app.input.setSensitivity(s.sens);
  persist();
}

function html() {
  const s = app.save.settings;
  const sw = (id, on) => `<button class="sw ${on ? 'on' : ''}" data-sw="${id}" aria-label="${id}"></button>`;
  const lang = s.lang || '';
  return `<div class="panel"><h1>${ic('icon/ui_settings')} ${t('set.title')}</h1>
    <div class="toggle">${t('set.sound')}${sw('sound', s.sound)}</div>
    <div class="toggle">${t('set.music')}${sw('music', s.music)}</div>
    <div class="toggle">${t('set.vibrate')}${sw('vibrate', s.vibrate)}</div>
    <div class="toggle">${t('set.shake')}${sw('shake', s.shake)}</div>
    <div class="toggle">${t('set.numbers')}${sw('numbers', s.numbers)}</div>
    ${sensRow()}
    <div class="toggle">${t('set.lang')}<select class="sel" data-lang><option value="" ${lang === '' ? 'selected' : ''}>${t('set.auto')}</option><option value="en" ${lang === 'en' ? 'selected' : ''}>English</option><option value="fr" ${lang === 'fr' ? 'selected' : ''}>Français</option></select></div>
    <div class="btns">
      ${privacyOptionsRequired() ? `<button class="btn white sm" data-do="privacy">${ic('icon/ui_lock')} ${t('set.privacy')}</button>` : ''}
      <button class="btn white sm" data-do="policy">${t('set.policy')}</button>
      <button class="btn white sm" data-do="reset">${t('set.reset')}</button>
      <button class="btn" data-do="close">${t('set.close')}</button>
    </div>
    <div class="muted" style="margin-top:8px">${t('set.version', { v: CONFIG.version })}</div></div>`;
}

export function openSettings() {
  const root = $('#modal');
  const render = () => {
    const again = !!root.firstChild;
    root.innerHTML = html();
    if (again) root.firstChild.style.animation = 'none'; // pas de clignotement à chaque réglage
  };
  render();
  show(root, true);
  root.onclick = async (e) => {
    const swb = e.target.closest('[data-sw]');
    if (swb) {
      const k = swb.dataset.sw;
      app.save.settings[k] = !app.save.settings[k];
      persist();
      setAudioPrefs(app.save.settings.sound, app.save.settings.music);
      sfx('click');
      render();
      return;
    }
    const d = e.target.closest('[data-do]');
    if (!d) return;
    sfx('click');
    const act = d.dataset.do;
    if (act === 'close') {
      closeModal();
    } else if (act === 'sens') {
      changeSens(+d.dataset.arg);
      render();
    } else if (act === 'privacy') {
      await showPrivacyOptions();
    } else if (act === 'policy') {
      window.open(CONFIG.privacyUrl, '_blank');
    } else if (act === 'reset') {
      closeModal();
      const yes = await modal({ title: t('set.reset'), body: `<p>${t('set.resetConfirm')}</p>`, buttons: [{ label: t('no'), cls: 'white', value: false }, { label: t('yes'), value: true }] });
      if (yes) {
        resetSave();
        persistNow();
        location.reload();
      }
    }
  };
  root.onchange = (e) => {
    if (e.target.matches('[data-lang]')) {
      app.save.settings.lang = e.target.value || null;
      persist();
      setLang(detectLang(app.save.settings.lang));
      render();
      app.refresh.menu?.();
      toast(t('ok'));
    }
  };
}
