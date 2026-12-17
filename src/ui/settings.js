// Réglages : son, musique, vibrations, langue, confidentialité (UMP), mentions.
import { app } from '../app.js';
import { $, show, modal, closeModal, toast } from './dom.js';
import { t, setLang, detectLang, getLang } from '../core/i18n.js';
import { persist, resetSave, persistNow } from '../core/storage.js';
import { setAudioPrefs, sfx } from '../core/audio.js';
import { CONFIG } from '../config.js';
import { showPrivacyOptions, privacyOptionsRequired } from '../services/consent.js';

function html() {
  const s = app.save.settings;
  const sw = (id, on) => `<button class="sw ${on ? 'on' : ''}" data-sw="${id}" aria-label="${id}"></button>`;
  const lang = s.lang || '';
  return `<div class="panel"><h1>⚙️ ${t('set.title')}</h1>
    <div class="toggle">${t('set.sound')}${sw('sound', s.sound)}</div>
    <div class="toggle">${t('set.music')}${sw('music', s.music)}</div>
    <div class="toggle">${t('set.vibrate')}${sw('vibrate', s.vibrate)}</div>
    <div class="toggle">${t('set.lang')}<select class="sel" data-lang><option value="" ${lang === '' ? 'selected' : ''}>${t('set.auto')}</option><option value="en" ${lang === 'en' ? 'selected' : ''}>English</option><option value="fr" ${lang === 'fr' ? 'selected' : ''}>Français</option></select></div>
    <div class="btns">
      ${privacyOptionsRequired() ? `<button class="btn white sm" data-do="privacy">🔒 ${t('set.privacy')}</button>` : ''}
      <button class="btn white sm" data-do="policy">📄 ${t('set.policy')}</button>
      <button class="btn white sm" data-do="reset">🗑️ ${t('set.reset')}</button>
      <button class="btn" data-do="close">${t('set.close')}</button>
    </div>
    <div class="muted" style="margin-top:8px">${t('set.version', { v: CONFIG.version })}</div></div>`;
}

export function openSettings() {
  const root = $('#modal');
  const render = () => {
    root.innerHTML = html();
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
    } else if (act === 'privacy') {
      await showPrivacyOptions();
    } else if (act === 'policy') {
      window.open(CONFIG.privacyUrl, '_blank');
    } else if (act === 'reset') {
      closeModal();
      const yes = await modal({ title: '⚠️', body: `<p>${t('set.resetConfirm')}</p>`, buttons: [{ label: t('no'), cls: 'white', value: false }, { label: t('yes'), value: true }] });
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
