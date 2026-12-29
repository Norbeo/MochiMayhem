// HUD de partie et écrans superposés : choix de niveau, pause, résurrection, résultat.
import { app } from '../app.js';
import { $, show, bindActions } from './dom.js';
import { t, fmtNum, fmtTime, tn } from '../core/i18n.js';
import { CONFIG } from '../config.js';
import { PETS } from '../data/cosmetics.js';
import { EVO_LEVEL } from '../data/weapons.js';
import { describeChoice, buildItems, weaponIcon } from './describe.js';
import { hasVip } from '../services/iap.js';
import { rewardedAvailable } from '../services/ads.js';
import { ic, COIN, artURL, heroImage } from '../art.js';
import { HEROES } from '../data/heroes.js';
import { sensRow, changeSens } from './settings.js';
import { nextGoal } from '../meta/progress.js';
import { heroProgress } from '../meta/heroLevels.js';
import { sfx } from '../core/audio.js';

let shownAt = 0;
const cache = {};
function setText(id, v) {
  if (cache[id] === v) return;
  cache[id] = v;
  $('#' + id).textContent = v;
}

export function initRun() {
  $('#fury').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    app.game?.startFury();
  });
  $('#btnPause').addEventListener('click', () => app.actions.pause());
  bindActions($('#overlay'), {
    choose: (i) => {
      if (performance.now() - shownAt > 280) app.actions.choose(+i); // évite le choix involontaire quand l'écran surgit sous le doigt
    },
    reroll: () => app.actions.reroll(),
    sens: (d, b) => {
      changeSens(+d);
      b.closest('.sens').outerHTML = sensRow();
    },
    resume: () => app.actions.resume(),
    quit: () => app.actions.askQuit(),
    revive: () => app.actions.revive(),
    'revive-no': () => app.actions.declineRevive(),
    double: () => app.actions.doubleCoins(),
    home: () => app.actions.goHome(),
    again: () => app.actions.startRun(app.game?.mode === 'daily' ? 'daily' : undefined),
    chest: () => openChest(),
  });
}

export function showHud(on) {
  $('#lowhp').classList.remove('on');
  $('#banner').classList.remove('show');
  $('#cine').classList.remove('on');
  show($('#hud'), on);
  show($('#menu'), !on);
  for (const k in cache) delete cache[k];
}

export function updateHud(g) {
  setText('hudTime', fmtTime(g.t));
  setText('hudCoins', fmtNum(g.coins));
  setText('hudKills', fmtNum(g.kills));
  setText('lvlTxt', t('lvl.lv', { n: g.p.level }));
  const xp = `${Math.min(100, (g.p.xp / g.p.xpNeed) * 100).toFixed(1)}%`;
  if (cache.xp !== xp) {
    cache.xp = xp;
    $('#xpFill').style.width = xp;
  }
  const low = g.state === 'run' && g.p.hp / g.p.maxHp < 0.3;
  if (cache.low !== low) {
    cache.low = low;
    $('#lowhp').classList.toggle('on', low);
  }
  const f = Math.floor(g.fury * 100); // jamais 100 avant d'être vraiment prête
  if (cache.fury !== f) {
    cache.fury = f;
    const el = $('#fury');
    show(el, f > 0);
    el.classList.toggle('ready', f >= 100 && g.furyT <= 0);
    el.classList.toggle('active', g.furyT > 0);
    $('#furyRing').style.strokeDashoffset = 270 - 2.7 * f;
  }
  const b = g.boss;
  const bb = $('#bossBar');
  if (b && !b.dead) {
    show(bb, true);
    const w = `${Math.max(0, (b.hp / b.maxHp) * 100).toFixed(1)}%`;
    if (cache.boss !== w) {
      cache.boss = w;
      $('#bossFill').style.width = w;
    }
    setText('bossName', tn(b.bossDef.name));
  } else show(bb, false);
}

let bannerTimer = null;
export function banner(text, img, small) {
  const el = $('#banner');
  if (small && el.classList.contains('show')) return; // une annonce mineure ne coupe jamais une annonce importante
  el.classList.toggle('small', !!small);
  el.innerHTML = small ? `${text} ${COIN}` : text;
  if (img) {
    const i = new Image();
    i.src = img;
    el.prepend(i);
  }
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

/** Entrée en scène d'un boss : bandes de cinéma et nom en grand, le temps de sa chute. */
let cineTimer = null;
export function bossEntrance(name, d = 1.9) {
  const el = $('#cine');
  el.innerHTML = `<div class="cine-name"><small>${t('warn.bossIn')}</small><b>${name}</b></div>`;
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
  $('#banner').classList.remove('show');
  clearTimeout(cineTimer);
  cineTimer = setTimeout(() => el.classList.remove('on'), d * 1000);
}

export function hurtFlash() {
  const el = $('#hurt');
  el.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('on')));
}

/** on : 'move' | 'auto' | 'gems' | false */
export function showTutorial(on) {
  const el = $('#tutorial');
  if (on) el.textContent = t('tut.' + on);
  show(el, !!on);
}

const overlay = () => $('#overlay');
export function hideOverlay() {
  show(overlay(), false);
  overlay().innerHTML = '';
}

export function rerollsLeft(g) {
  const max = hasVip() ? 4 : CONFIG.ads.maxRerollsPerRun;
  return max - g.rerollsUsed;
}

const buildRow = (g) => `<div class="build">${buildItems(g)
  .map((i) => `<span class="${i.passive ? 'pas' : ''} ${i.evo ? 'evo' : ''}">${i.icon}<i>${i.level}</i></span>`).join('')}</div>`;

/** Coffre : il tremble, s'ouvre (tout seul ou d'un appui), puis montre son contenu. */
let chest = null;
export function showChest(g) {
  chest = { g, timer: setTimeout(openChest, 900) };
  overlay().innerHTML = `<div class="chest-scene" data-act="chest"><i class="rays"></i><img class="chest-img" src="${artURL('item/chest')}" alt=""></div>`;
  show(overlay(), true);
  sfx('creak');
}

function openChest() {
  if (!chest || chest.open) return;
  chest.open = true;
  clearTimeout(chest.timer);
  const { g } = chest;
  const scene = $('.chest-scene');
  if (!scene || g !== app.game || g.state !== 'levelup') return;
  scene.classList.add('open');
  if (g.lucky) scene.classList.add('lucky');
  $('.chest-img', scene).src = artURL('item/chest_open');
  sfx(g.lucky ? 'jackpot' : 'chest');
  setTimeout(() => {
    if (g === app.game && g.state === 'levelup' && $('.chest-scene')) showLevelUp(g);
  }, g.lucky ? 850 : 480);
}

/** Part de chaque arme dans les dégâts : aide à comprendre ce qui marche. */
function damageRows(by, evolved) {
  const list = Object.entries(by).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]);
  if (!list.length) return '';
  const total = list.reduce((n, [, v]) => n + v, 0);
  return `<div class="dmg"><small>${t('res.dmg')}</small>${list.map(([id, v]) => `<div>${id === 'fury' ? ic('icon/w_zap_evo') : weaponIcon(id, evolved.includes(id))}<div class="prog"><i style="width:${(v / list[0][1]) * 100}%"></i></div><b>${Math.round((v / total) * 100)}%</b></div>`).join('')}</div>`;
}
const evolvedOf = (g) => g.p.weapons.filter((w) => w.level >= EVO_LEVEL).map((w) => w.id);

export function showLevelUp(g) {
  shownAt = performance.now();
  const isChest = g.chestPick;
  const { lucky } = g;
  const cards = g.choices.map((c, i) => {
    const d = describeChoice(c, g);
    const tag = d.evo ? `<span class="cl evo">${t('lvl.evo')}</span>` : d.level ? `<span class="cl ${d.isNew ? 'new' : ''}">${d.isNew ? t('lvl.new') : t('lvl.lv', { n: d.level })}</span>` : '';
    return `<button class="choice ${d.evo ? 'evo' : ''} ${lucky ? 'got' : ''}" data-act="choose" data-arg="${i}">${tag}<div class="ci">${d.icon}</div><div style="flex:1;min-width:0"><div class="cn">${d.name}</div><div class="cd">${d.desc}</div>${d.hint ? `<div class="ch">${d.hint}</div>` : ''}</div></button>`;
  }).join('');
  const canReroll = !lucky && rerollsLeft(g) > 0 && (hasVip() || rewardedAvailable());
  overlay().innerHTML = `<div class="panel"><h1>${lucky ? t('lvl.jackpot') : isChest ? ic('item/chest_open') + ' ' + t('lvl.chest') : t('lvl.up')}</h1><div class="muted">${t(lucky ? 'lvl.jackpotD' : 'lvl.pick')}</div>
    <div class="choices">${cards}</div>${buildRow(g)}
    ${lucky ? `<div class="btns"><button class="btn" data-act="choose" data-arg="0">${t('lvl.takeAll')}</button></div>` : ''}
    ${canReroll ? `<div class="btns"><button class="btn gold sm" data-act="reroll">${ic('icon/ui_reroll')} ${hasVip() ? t('lvl.reroll') : t('lvl.rerollAd')} (${rerollsLeft(g)})</button></div>` : ''}</div>`;
  show(overlay(), true);
}

export function showPause(g) {
  overlay().innerHTML = `<div class="panel"><h1>${t('pause.title')}</h1><div class="muted">${t('pause.build')}</div>${buildRow(g)}${damageRows(g.dmgBy, evolvedOf(g))}${sensRow()}
    <div class="btns"><button class="btn" data-act="resume">${t('pause.resume')}</button><button class="btn white sm" data-act="quit">${t('pause.quit')}</button></div></div>`;
  show(overlay(), true);
}

export function showRevive(g) {
  const vip = hasVip();
  overlay().innerHTML = `<div class="panel"><img class="panel-hero sad" src="${heroImage(app.renderer.look)}" alt="${HEROES[g.heroId].name}"><h1>${t('revive.title')}</h1><div class="muted">${t('revive.text')}</div>
    <div class="btns"><button class="btn mint" data-act="revive">${vip ? ic('icon/ui_vip') + ' ' + t('revive.free') : ic('icon/ui_ad') + ' ' + t('revive.ad')}</button>
    <button class="btn white sm" data-act="revive-no">${t('revive.no')}</button></div></div>`;
  show(overlay(), true);
}

/** r = {won, summary, coins, vip, unlockedStage, canDouble, doubled, bossArt} */
export function showResult(r) {
  const s = r.summary;
  const goal = nextGoal(app.save);
  const endless = s.mode === 'endless';
  const good = r.won || r.record;
  const hp = heroProgress(app.save, s.heroId);
  const title = endless ? t(r.record ? 'res.record' : 'res.endless') : t(r.won ? (s.mode === 'daily' ? 'res.daily' : 'res.win') : 'res.lose');
  const firstTxt = r.first ? (s.mode === 'daily' ? `${ic('item/chest_open')} ${t('daily.reward')}` : `${ic(`item/gem${s.tier - 1}`)} ${t('res.first', { n: t('tier.' + s.tier) })}`) : '';
  const goalTxt = goal && t(goal.missing > 0 ? 'res.next' : 'res.can', { n: fmtNum(goal.missing), w: goal.name || t(goal.key) });
  overlay().innerHTML = `<div class="panel"><img class="panel-hero ${good ? 'joy' : 'sad'}" src="${heroImage(app.renderer.look)}" alt=""><h1 class="${good ? 'win' : ''}">${title}</h1>
    <div class="stats"><div>${t('res.time')}<b>${fmtTime(s.time)}</b></div><div>${t('res.kills')}<b>${fmtNum(s.kills)}</b></div>
    <div>${t('res.level')}<b>${s.level}</b></div><div>${t('res.bosses')}<b>${s.bosses}</b></div></div>
    <div class="muted">${t('res.coins')}${r.vip ? ' · ' + ic('icon/ui_vip') + ' ' + t('res.vipx2') : ''}</div>
    <div class="big-coins" id="resCoins">+${fmtNum(r.coins)} ${COIN}</div>
    ${r.first ? `<div class="chip unlock">${firstTxt} +${fmtNum(r.first)} ${COIN}</div>` : ''}
    <div class="hero-xp ${r.hero.to > r.hero.from ? 'up' : ''}"><b>${HEROES[s.heroId].name}</b><span>${t(r.hero.to > r.hero.from ? 'hl.up' : 'hl.lv', { n: hp.level })}</span><div class="prog"><i style="width:${hp.pct}%"></i></div><span>+${r.hero.gain} XP</span></div>
    ${r.pets.map((id) => `<div class="pet-new"><img src="${artURL('pet/' + id)}" alt=""><div><b>${t('pet.new', { n: tn(PETS[id].name) })}</b><small>${t('pet.newD')}</small></div></div>`).join('')}
    ${r.unlockedStage ? `<div class="unlock-stage" style="background-image:url('${artURL('stage_' + r.unlockedStage)}')"><b>${t('res.unlock', { n: t('stage.' + r.unlockedStage) })}</b></div>` : ''}
    ${endless && !r.record ? `<div class="muted">${t('res.best', { t: fmtTime(app.save.stages[s.stageId].endless) })}</div>` : ''}
    ${damageRows(s.dmgBy, evolvedOf(app.game))}
    ${goalTxt ? `<div class="goal"><div class="prog"><i style="width:${goal.pct}%"></i></div><small>${goalTxt}</small></div>` : ''}
    <div class="btns">
      ${r.canDouble ? `<button class="btn mint" data-act="double" id="btnDouble">${ic('icon/ui_ad')} ${t('res.double')}</button>` : ''}
      <div class="btns h"><button class="btn white" data-act="home">${t('res.home')}</button><button class="btn" data-act="again">${t('res.again')}</button></div>
    </div></div>`;
  show(overlay(), true);
  countUp($('#resCoins'), r.coins);
}

/** Compteur de pièces qui défile ; la valeur finale est écrite dès le départ pour les lecteurs d'écran. */
function countUp(el, total) {
  const t0 = performance.now();
  const tick = () => {
    if (!el.isConnected || el.dataset.done) return;
    const k = Math.min(1, (performance.now() - t0) / 700);
    el.innerHTML = `+${fmtNum(total * (1 - (1 - k) ** 3))} ${COIN}`;
    if (k < 1) requestAnimationFrame(tick);
  };
  el.setAttribute('aria-label', `+${total}`);
  tick();
}

export function markDoubled(total) {
  const b = $('#btnDouble');
  if (b) b.remove();
  const c = $('#resCoins');
  if (c) c.dataset.done = 1;
  if (c) c.innerHTML = `+${fmtNum(total)} ${COIN}`;
}
