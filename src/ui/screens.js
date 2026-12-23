// Écrans de menu : accueil, héros/armurerie, améliorations permanentes. Boutique et quêtes sont dans shopQuests.js.
import { app } from '../app.js';
import { $, $$, bindActions, toast } from './dom.js';
import { t, fmtNum, fmtTime } from '../core/i18n.js';
import { persist } from '../core/storage.js';
import { sfx } from '../core/audio.js';
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { WEAPONS, WEAPON_ORDER } from '../data/weapons.js';
import { STAGE_ORDER, TIERS } from '../data/stages.js';
import { META_UPGRADES, META_ORDER, META_MAX, metaCost } from '../data/metaUpgrades.js';
import { buyHero, buyWeapon, buyMeta, metaLevel, stageUnlocked, maxTier, playTier, ownsHero, ownsWeapon, canBuyMeta } from '../meta/progress.js';
import { heroImage, artURL, image, ic, COIN } from '../art.js';
import { weaponIcon } from './describe.js';
import { renderShop, shopHandlers } from './shopQuests.js';
import { renderQuests, questHandlers, questBadge } from './shopQuests.js';
import { openSettings } from './settings.js';
import { hasVip } from '../services/iap.js';

const TABS = [
  ['home', 'nav.home'],
  ['heroes', 'nav.heroes'],
  ['upgrades', 'nav.upgrades'],
  ['shop', 'nav.shop'],
  ['quests', 'nav.quests'],
];
const NAV_ICON = { upgrades: 'boosts' };

export function initMenu() {
  const menu = $('#menu');
  $('#screens').innerHTML = TABS.map(([id]) => `<section class="screen ${id === 'home' ? 'home' : ''}" id="s-${id}"></section>`).join('');
  bindActions(menu, {
    nav: (tab) => showTab(tab),
    settings: () => openSettings(),
    'stage-prev': () => pickStage(-1),
    'stage-next': () => pickStage(1),
    tier: (n) => {
      app.save.selTier = +n;
      persist();
      renderAll();
    },
    play: () => app.actions.startRun(),
    'hero-select': (id) => {
      app.save.selHero = id;
      persist();
      renderAll();
    },
    'hero-buy': (id) => {
      if (buyHero(app.save, id)) {
        sfx('buy');
        app.save.selHero = id;
        persist();
        toast(`${HEROES[id].name} ✓`);
      } else toast(t('coins.no'));
      renderAll();
    },
    'weapon-buy': (id) => {
      if (buyWeapon(app.save, id)) {
        sfx('buy');
        persist();
        toast(`${WEAPONS[id].name} ✓`);
      } else toast(t('coins.no'));
      renderAll();
    },
    'meta-buy': (id) => {
      if (buyMeta(app.save, id)) {
        sfx('buy');
        persist();
      } else toast(t('coins.no'));
      renderAll();
    },
    ...shopHandlers(renderAll),
    ...questHandlers(renderAll),
  });
  app.refresh.menu = renderAll;
  renderAll();
  showTab(app.tab || 'home');
}

export function showTab(tab) {
  app.tab = tab;
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === `s-${tab}`));
  $('#menu').classList.toggle('at-home', tab === 'home');
  placeMenuArt();
  renderNav();
}

const CLEARING = 0.638; // hauteur de la clairière dans l'illustration du menu (le héros s'y tient)

/** Cale l'illustration du menu pour que la clairière arrive sous les pieds du héros, quelle que soit la taille d'écran. */
export function placeMenuArt() {
  const menu = $('#menu');
  const img = image('menu');
  const zone = $('.hero-stage');
  if (app.tab !== 'home' || !zone) {
    menu.style.backgroundImage = '';
    return;
  }
  const box = menu.getBoundingClientRect();
  const feet = zone.getBoundingClientRect().bottom - box.top - 16;
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const k = Math.max(box.width / iw, feet / (CLEARING * ih), (box.height - feet) / ((1 - CLEARING) * ih));
  menu.style.backgroundImage = `url('${artURL('menu')}')`;
  menu.style.backgroundSize = `${iw * k}px ${ih * k}px`;
  menu.style.backgroundPosition = `${(box.width - iw * k) / 2}px ${feet - CLEARING * ih * k}px`;
}

function renderNav() {
  $('#nav').innerHTML = TABS.map(([id, key]) => {
    const dot = (id === 'quests' && questBadge(app.save)) || (id === 'upgrades' && canBuyMeta(app.save)) ? '<span class="dot"></span>' : '';
    return `<button data-act="nav" data-arg="${id}" class="${app.tab === id ? 'on' : ''}">${ic(`icon/ui_${NAV_ICON[id] || id}`, 'ni')}${t(key)}${dot}</button>`;
  }).join('');
}

function pickStage(dir) {
  const i = STAGE_ORDER.indexOf(app.save.selStage);
  const n = (i + dir + STAGE_ORDER.length) % STAGE_ORDER.length;
  app.save.selStage = STAGE_ORDER[n];
  persist();
  renderAll();
}

export function renderAll() {
  const save = app.save;
  $('#coinVal').textContent = fmtNum(save.coins);
  $('#vipBadge').classList.toggle('hidden', !hasVip());
  const scr = { home: renderHome, heroes: renderHeroes, upgrades: renderUpgrades, shop: renderShop, quests: renderQuests };
  for (const id in scr) {
    const el = $(`#s-${id}`);
    const top = el.scrollTop;
    el.innerHTML = scr[id](save);
    el.scrollTop = top;
  }
  renderNav();
  placeMenuArt();
}

function renderHome(save) {
  const sid = save.selStage;
  const unlocked = stageUnlocked(save, sid);
  const { best, wins, tier } = save.stages[sid];
  const cur = playTier(save);
  const sub = !unlocked ? t('home.locked') : wins ? t('home.cleared', { t: fmtTime(best) }) : best ? t('home.best', { t: fmtTime(best) }) : t('home.new');
  const hero = HEROES[save.selHero];
  const login = !save.login.claimed;
  const gems = TIERS.map((_, i) => {
    const n = i + 1;
    const open = unlocked && n <= maxTier(save, sid);
    return `<button class="tier ${n <= tier ? 'won' : ''} ${open && n === cur ? 'on' : ''} ${open ? '' : 'off'}" data-act="tier" data-arg="${n}" aria-label="${t('tier.' + n)}">${open ? ic(`item/gem${i}`) : ic('icon/ui_lock')}<span>${t('tier.' + n)}</span></button>`;
  }).join('');
  return `
    <div class="logo"><span class="l1">Mochi</span><span class="l2">Mayhem</span></div>
    <div class="hero-stage"><img class="hero-big" data-act="nav" data-arg="heroes" alt="${hero.name}" src="${heroImage(save.selHero)}"></div>
    <div class="stage-pick">
      <button class="icon-btn arrow" data-act="stage-prev" aria-label="&lt;"></button>
      <div class="nm ${unlocked ? '' : 'locked'}" style="background-image:url('${artURL('stage_' + sid)}')">${unlocked ? '' : ic('icon/ui_lock', 'big')}<b>${t('stage.' + sid)}</b><small>${sub}</small></div>
      <button class="icon-btn arrow next" data-act="stage-next" aria-label="&gt;"></button>
    </div>
    <div class="tiers">${gems}</div>
    <button class="btn play ${unlocked ? '' : 'off'}" data-act="play">${t('home.play')}</button>
    ${login ? `<button class="gift-btn" data-act="nav" data-arg="quests" aria-label="${t('home.login')}">${ic('icon/ui_gift')}</button>` : ''}`;
}

function renderHeroes(save) {
  const heroes = HERO_ORDER.map((id) => {
    const h = HEROES[id];
    const owned = ownsHero(save, id);
    const sel = save.selHero === id;
    const w = WEAPONS[h.start];
    let btn;
    if (!owned) btn = `<button class="btn gold sm ${save.coins >= h.cost ? '' : 'off'}" data-act="hero-buy" data-arg="${id}">${COIN} ${fmtNum(h.cost)}</button>${app.demo ? ` <button class="btn mint sm" data-act="hero-select" data-arg="${id}">${t(sel ? 'hero.selected' : 'hero.try')}</button>` : ''}`;
    else if (sel) btn = `<span class="chip" style="background:var(--mint)">${t('hero.selected')}</span>`;
    else btn = `<button class="btn mint sm" data-act="hero-select" data-arg="${id}">${t('hero.select')}</button>`;
    return `<div class="card hero-card ${owned ? '' : 'locked'} ${sel ? 'sel' : ''}">
      <img class="face" src="${heroImage(id)}" alt="${h.name}">
      <div class="info"><b>${h.name}</b>
        <div class="chips"><span class="chip">${t(h.traitKey)} ${h.traitVal}</span><span class="chip">${weaponIcon(w.id)} ${w.name}</span></div>
        <div style="margin-top:4px">${btn}</div></div></div>`;
  }).join('');
  const weapons = WEAPON_ORDER.map((id) => {
    const w = WEAPONS[id];
    const owned = ownsWeapon(save, id);
    const btn = owned ? `<span class="chip" style="background:var(--mint)">${t('armory.owned')}</span>`
      : `<button class="btn gold sm ${save.coins >= w.cost ? '' : 'off'}" data-act="weapon-buy" data-arg="${id}">${COIN} ${fmtNum(w.cost)}</button>`;
    return `<div class="card w-row"><div class="wi">${weaponIcon(id)}</div><div class="col" style="flex:1;min-width:0"><b style="font-size:19px;font-weight:800">${w.name}</b><span class="muted">${t(`w.${id}.d`)}</span></div>${btn}</div>`;
  }).join('');
  return `<h2>${t('heroes.title')}</h2>${heroes}<h2 style="margin-top:14px">${t('armory.title')}</h2>${weapons}`;
}

function renderUpgrades(save) {
  const rows = META_ORDER.map((id) => {
    const u = META_UPGRADES[id];
    const lv = metaLevel(save, id);
    const max = lv >= META_MAX;
    const cost = max ? 0 : metaCost(id, lv);
    const stat = u.stat === 'hp' ? 'p.hp' : 'p.' + u.stat;
    const nowTxt = `+${Math.round(u.per * lv * 1000) / 10}%`;
    const pips = Array.from({ length: META_MAX }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('');
    const btn = max ? `<span class="chip" style="background:var(--gold)">${t('upg.max')}</span>`
      : `<button class="btn gold sm ${save.coins >= cost ? '' : 'off'}" data-act="meta-buy" data-arg="${id}">${COIN} ${fmtNum(cost)}</button>`;
    return `<div class="card up-row"><div class="ui">${ic(`icon/u_${id}`)}</div>
      <div class="col" style="flex:1;min-width:0"><b style="font-size:19px;font-weight:800">${t('upg.' + id)}</b>
      <span class="muted">${t(stat)} ${nowTxt}</span><div class="pips">${pips}</div></div>${btn}</div>`;
  }).join('');
  return `<h2>${t('upg.title')}</h2>${rows}`;
}
