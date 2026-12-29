// Écrans de menu : accueil, héros/armurerie, améliorations permanentes. Boutique et quêtes sont dans shopQuests.js.
import { app } from '../app.js';
import { $, $$, bindActions, toast, modal } from './dom.js';
import { t, fmtNum, fmtTime, tn } from '../core/i18n.js';
import { persist } from '../core/storage.js';
import { sfx } from '../core/audio.js';
import { HEROES, HERO_ORDER, weaponOwner } from '../data/heroes.js';
import { BOSSES } from '../data/enemies.js';
import { WEAPONS, WEAPON_ORDER } from '../data/weapons.js';
import { STAGE_ORDER, TIERS } from '../data/stages.js';
import { META_UPGRADES, META_ORDER, META_MAX, metaCost } from '../data/metaUpgrades.js';
import { ENDLESS, endlessOpen, buyHero, buyMeta, metaLevel, stageUnlocked, maxTier, playTier, ownsHero, ownsWeapon, canBuyMeta } from '../meta/progress.js';
import { heroProgress, SHARE_LEVEL, MAX_HERO_LEVEL } from '../meta/heroLevels.js';
import { PETS, PET_ORDER, PET_NEED, SKINS, SKIN_COST, SKIN_LEVEL, TRAILS, TRAIL_ORDER } from '../data/cosmetics.js';
import { ownsPet, activePet, buySkin, skinReady, heroLook, ownsTrail, activeTrail } from '../meta/collection.js';
import { todayChallenge } from '../meta/missions.js';
import { DAILY_REWARD } from '../data/daily.js';
import { heroImage, artURL, image, ic, COIN } from '../art.js';
import { PASSIVES } from '../data/passives.js';
import { weaponIcon, passiveIcon } from './describe.js';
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
    daily: () => openDaily(),
    'hero-select': (id) => {
      app.save.selHero = id;
      app.warmHero();
      persist();
      renderAll();
    },
    seg: (id) => {
      heroTab = id;
      $('#s-heroes').scrollTop = 0;
      renderAll();
    },
    skin: (id) => {
      const s = app.save;
      if (s.skins.includes(id)) s.wear[id] = !s.wear[id];
      else if (buySkin(s, id)) sfx('buy');
      else toast(t(skinReady(s, id) ? 'coins.no' : 'skin.level', { n: SKIN_LEVEL }));
      app.warmHero();
      persist();
      renderAll();
    },
    pet: (id) => {
      const s = app.save;
      if (!ownsPet(s, id)) {
        toast(t('pet.how', { n: PET_NEED, b: tn(BOSSES[id].name) }));
        return;
      }
      s.selPet = activePet(s) === id ? null : id;
      persist();
      renderAll();
    },
    trail: (id) => {
      const s = app.save;
      if (id === 'none') s.selTrail = null;
      else if (ownsTrail(s, id)) s.selTrail = id;
      else return;
      persist();
      renderAll();
    },
    'hero-buy': (id) => {
      if (buyHero(app.save, id)) {
        sfx('buy');
        app.save.selHero = id;
        persist();
        toast(t('hero.unlocked', { n: HEROES[id].name, w: `${weaponIcon(HEROES[id].start)} ${tn(WEAPONS[HEROES[id].start].name)}` }));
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
  renderScreen(tab);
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

async function openDaily() {
  const c = todayChallenge(app.save);
  const h = HEROES[c.heroId];
  const { won } = app.save.challenge;
  const go = await modal({
    title: t('daily.title'),
    body: `<div class="daily" style="background-image:url('${artURL('stage_' + c.stageId)}')"><img src="${heroImage(c.heroId)}" alt="${h.name}"></div>
      <h3 class="rule">${t('rule.' + c.rule)}</h3><p>${t(`rule.${c.rule}.d`)}</p>
      <div class="chips" style="justify-content:center"><span class="chip">${h.name}</span><span class="chip">${weaponIcon(h.start)} ${tn(WEAPONS[h.start].name)}</span></div>
      <p class="muted">${t(c.rule === 'solo' ? 'daily.noteSolo' : 'daily.note')}</p>
      <div class="chip unlock">${won ? `${t('daily.done')} ✓` : `${t('daily.reward')} +${DAILY_REWARD} ${COIN}`}</div>`,
    buttons: [{ label: t('home.play'), value: true }, { label: t('daily.later'), cls: 'white sm', value: false }],
  });
  if (go) app.actions.startRun('daily');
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
  renderScreen(app.tab || 'home');
  renderNav();
  placeMenuArt();
}

/** Seul l'écran affiché est reconstruit : les menus répondent tout de suite. */
function renderScreen(id) {
  const scr = { home: renderHome, heroes: renderHeroes, upgrades: renderUpgrades, shop: renderShop, quests: renderQuests };
  const el = $(`#s-${id}`);
  const top = el.scrollTop;
  el.innerHTML = scr[id](app.save);
  el.scrollTop = top;
}

function renderHome(save) {
  const sid = save.selStage;
  const unlocked = stageUnlocked(save, sid);
  const { best, wins, tier, endless } = save.stages[sid];
  const cur = playTier(save);
  const sub = cur === ENDLESS ? t('home.best', { t: endless ? fmtTime(endless) : '-' }) : !unlocked ? t('home.locked') : wins ? t('home.cleared', { t: fmtTime(best) }) : best ? t('home.best', { t: fmtTime(best) }) : t('home.new');
  const hero = HEROES[save.selHero];
  const login = !save.login.claimed;
  const gems = TIERS.map((_, i) => {
    const n = i + 1;
    const open = unlocked && n <= maxTier(save, sid);
    return `<button class="tier ${n <= tier ? 'won' : ''} ${open && n === cur ? 'on' : ''} ${open ? '' : 'off'}" data-act="tier" data-arg="${n}" aria-label="${t('tier.' + n)}">${open ? ic(`item/gem${i}`) : ic('icon/ui_lock')}<span>${t('tier.' + n)}</span></button>`;
  }).join('') + (() => {
    const open = endlessOpen(save, sid);
    return `<button class="tier won ${cur === ENDLESS ? 'on' : ''} ${open ? '' : 'off'}" data-act="tier" data-arg="${ENDLESS}" aria-label="${t('tier.4')}">${open ? ic('icon/w_orbit_evo') : ic('icon/ui_lock')}<span>${t('tier.4')}</span></button>`;
  })();
  todayChallenge(save);
  const todo = !save.challenge.won;
  return `
    <div class="logo"><span class="l1">Mochi</span><span class="l2">Mayhem</span></div>
    <div class="hero-stage"><img class="hero-big" data-act="nav" data-arg="heroes" alt="${hero.name}" src="${heroImage(heroLook(save, save.selHero))}">${activePet(save) ? `<img class="pet-home" src="${artURL('pet/' + activePet(save))}" alt="">` : ''}</div>
    <div class="stage-pick">
      <button class="icon-btn arrow" data-act="stage-prev" aria-label="&lt;"></button>
      <div class="nm ${unlocked ? '' : 'locked'}" style="background-image:url('${artURL('stage_' + sid)}')">${unlocked ? '' : ic('icon/ui_lock', 'big')}<b>${t('stage.' + sid)}</b><small>${sub}</small></div>
      <button class="icon-btn arrow next" data-act="stage-next" aria-label="&gt;"></button>
    </div>
    <div class="tiers">${gems}</div>
    <button class="btn play ${unlocked ? '' : 'off'}" data-act="play">${t('home.play')}</button>
    <button class="daily-btn ${todo ? 'todo' : ''}" data-act="daily">${ic('item/chest')}<span>${t('daily.btn')}</span></button>
    ${login ? `<button class="gift-btn" data-act="nav" data-arg="quests" aria-label="${t('home.login')}">${ic('icon/ui_gift')}</button>` : ''}`;
}

let heroTab = 'heroes';
const segs = (cur, list, act = 'seg') => `<div class="segs">${list.map(([id, key]) => `<button class="${cur === id ? 'on' : ''}" data-act="${act}" data-arg="${id}">${t(key)}</button>`).join('')}</div>`;
const pct = (stat, val) => `+${stat === 'regen' ? `${val}/s` : `${Math.round(val * 100)}%`} ${t(stat === 'coins' ? 'coins' : 'p.' + stat)}`;

function renderHeroes(save) {
  const tabs = segs(heroTab, [['heroes', 'nav.heroes'], ['weapons', 'seg.weapons'], ['pets', 'seg.pets'], ['trails', 'seg.trails']]);
  return tabs + { heroes: heroCards, weapons: weaponCards, pets: petCards, trails: trailCards }[heroTab](save);
}

function petCards(save) {
  const cur = activePet(save);
  const cards = PET_ORDER.map((id) => {
    const own = ownsPet(save, id);
    const n = Math.min(PET_NEED, save.killsBy[id] || 0);
    const [stat, val] = Object.entries(PETS[id].bonus)[0];
    return `<button class="card tile ${own ? '' : 'locked'} ${cur === id ? 'sel' : ''}" data-act="pet" data-arg="${id}"><img src="${artURL('pet/' + id)}" alt=""><b>${own ? tn(PETS[id].name) : tn(BOSSES[id].name)}</b>
      ${own ? `<small>${pct(stat, val)}</small>` : `<div class="prog"><i style="width:${(n / PET_NEED) * 100}%"></i></div><small>${n} / ${PET_NEED}</small>`}</button>`;
  }).join('');
  return `<div class="muted note">${t('pet.note', { n: PET_NEED })}</div><div class="tiles">${cards}</div>`;
}

function trailCards(save) {
  const cur = activeTrail(save);
  const none = `<button class="card tile ${cur ? '' : 'sel'}" data-act="trail" data-arg="none"><span class="none"></span><b>${t('trail.none')}</b></button>`;
  const cards = TRAIL_ORDER.map((id) => {
    const own = ownsTrail(save, id);
    const [n, need] = TRAILS[id].prog(save);
    return `<button class="card tile ${own ? '' : 'locked'} ${cur === id ? 'sel' : ''}" data-act="trail" data-arg="${id}"><img src="${artURL(TRAILS[id].art)}" alt=""><b>${t('trail.' + id)}</b>
      <small>${t(`trail.${id}.d`)}</small>${own ? '' : `<div class="prog"><i style="width:${Math.min(100, (n / need) * 100)}%"></i></div>`}</button>`;
  }).join('');
  return `<div class="muted note">${t('trail.note')}</div><div class="tiles">${none}${cards}</div>`;
}

function heroCards(save) {
  const heroes = HERO_ORDER.map((id) => {
    const h = HEROES[id];
    const owned = ownsHero(save, id);
    const sel = save.selHero === id;
    const w = WEAPONS[h.start];
    const lv = heroProgress(save, id);
    const [stat, val] = Object.entries(h.share)[0];
    const gift = `+${stat === 'regen' ? `${val}/s` : `${Math.round(val * 100)}%`} ${t('p.' + stat)}`;
    const next = lv.level >= MAX_HERO_LEVEL ? t('hl.max') : lv.level >= SHARE_LEVEL ? t('hl.next10') : t('hl.next5', { b: gift });
    let btn;
    if (!owned) btn = `<button class="btn gold sm ${save.coins >= h.cost ? '' : 'off'}" data-act="hero-buy" data-arg="${id}">${COIN} ${fmtNum(h.cost)}</button>${app.demo ? ` <button class="btn mint sm" data-act="hero-select" data-arg="${id}">${t(sel ? 'hero.selected' : 'hero.try')}</button>` : ''}`;
    else if (sel) btn = `<span class="chip" style="background:var(--mint)">${t('hero.selected')}</span>`;
    else btn = `<button class="btn mint sm" data-act="hero-select" data-arg="${id}">${t('hero.select')}</button>`;
    return `<div class="card hero-card ${owned ? '' : 'locked'} ${sel ? 'sel' : ''}">
      <div class="col face-col"><img class="face" src="${heroImage(heroLook(save, id))}" alt="${h.name}">${owned && SKINS.includes(id) ? skinBtn(save, id) : ''}</div>
      <div class="info"><b>${h.name}</b>
        <div class="chips"><span class="chip">${t(h.traitKey)} ${h.traitVal}</span><span class="chip">${weaponIcon(w.id)} ${tn(w.name)}</span></div>
        ${owned ? `<div class="hero-xp"><b>${t('lvl.lv', { n: lv.level })}</b><div class="prog"><i style="width:${lv.pct}%"></i></div></div><small class="muted">${next}</small>` : ''}
        <div style="margin-top:4px">${btn}</div></div></div>`;
  }).join('');
  return `<div class="muted note">${t('hl.note')}</div>${heroes}`;
}

/** Tenue : à débloquer au niveau 3, puis à porter ou retirer librement. */
function skinBtn(save, id) {
  const own = save.skins.includes(id);
  const src = heroImage(own && save.wear[id] ? id : `${id}_skin`);
  const txt = own ? t(save.wear[id] ? 'skin.off' : 'skin.on') : skinReady(save, id) ? `${COIN} ${fmtNum(SKIN_COST)}` : `${ic('icon/ui_lock')} ${t('lvl.lv', { n: SKIN_LEVEL })}`;
  return `<button class="skin ${own ? 'own' : ''}" data-act="skin" data-arg="${id}"><img src="${src}" alt=""><span>${txt}</span></button>`;
}

function weaponCards(save) {
  const weapons = WEAPON_ORDER.map((id) => {
    const w = WEAPONS[id];
    const owned = ownsWeapon(save, id);
    const h = weaponOwner(id);
    const btn = owned ? `<span class="chip" style="background:var(--mint)">${t('armory.owned')}</span>`
      : `<span class="chip need"><img class="ic" src="${heroImage(h)}" alt="">${HEROES[h].name}</span>`;
    return `<div class="card w-row ${owned ? '' : 'locked'}"><div class="wi">${weaponIcon(id)}</div><div class="col" style="flex:1;min-width:0"><b style="font-size:19px;font-weight:800">${tn(w.name)}</b><span class="muted">${t(`w.${id}.d`)}</span><span class="recipe">${weaponIcon(id, true)} ${t('armory.evo')} ${passiveIcon(w.evo.with)} ${tn(PASSIVES[w.evo.with].name)}</span></div>${btn}</div>`;
  }).join('');
  return `<div class="muted note">${t('armory.note')}</div>${weapons}`;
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
