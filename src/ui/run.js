// HUD de partie et écrans superposés : choix de niveau, pause, résurrection, résultat.
import { app } from '../app.js';
import { $, show, bindActions } from './dom.js';
import { t, fmtNum, fmtTime } from '../core/i18n.js';
import { CONFIG } from '../config.js';
import { describeChoice } from './describe.js';
import { hasVip } from '../services/iap.js';
import { rewardedAvailable } from '../services/ads.js';
import { artURL } from '../art.js';

const cache = {};
function setText(id, v) {
  if (cache[id] === v) return;
  cache[id] = v;
  $('#' + id).textContent = v;
}

export function initRun() {
  $('#btnPause').addEventListener('click', () => app.actions.pause());
  bindActions($('#overlay'), {
    choose: (i) => app.actions.choose(+i),
    reroll: () => app.actions.reroll(),
    resume: () => app.actions.resume(),
    quit: () => app.actions.quitRun(),
    revive: () => app.actions.revive(),
    'revive-no': () => app.actions.declineRevive(),
    double: () => app.actions.doubleCoins(),
    home: () => app.actions.goHome(),
    again: () => app.actions.startRun(),
  });
}

export function showHud(on) {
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
  const b = g.boss;
  const bb = $('#bossBar');
  if (b && !b.dead) {
    show(bb, true);
    const w = `${Math.max(0, (b.hp / b.maxHp) * 100).toFixed(1)}%`;
    if (cache.boss !== w) {
      cache.boss = w;
      $('#bossFill').style.width = w;
    }
    setText('bossName', b.bossDef.name);
  } else show(bb, false);
}

let bannerTimer = null;
export function banner(text) {
  const el = $('#banner');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), 2300);
}

export function hurtFlash() {
  const el = $('#hurt');
  el.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('on')));
}

export function showTutorial(on) {
  const el = $('#tutorial');
  el.textContent = `☝️ ${t('tut.move')}`;
  show(el, on);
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

export function showLevelUp(g) {
  const chest = g.chestPick;
  const cards = g.choices.map((c, i) => {
    const d = describeChoice(c);
    const tag = d.level ? `<span class="cl ${d.isNew ? 'new' : ''}">${d.isNew ? t('lvl.new') : t('lvl.lv', { n: d.level })}</span>` : '';
    return `<button class="choice" data-act="choose" data-arg="${i}">${tag}<div class="ci">${d.icon}</div><div style="flex:1;min-width:0"><div class="cn">${d.name}</div><div class="cd">${d.desc}</div></div></button>`;
  }).join('');
  const canReroll = rerollsLeft(g) > 0 && (hasVip() || rewardedAvailable());
  overlay().innerHTML = `<div class="panel"><h1>${chest ? '🎁 ' + t('lvl.chest') : '⭐ ' + t('lvl.up')}</h1><div class="muted">${t('lvl.pick')}</div>
    <div class="choices">${cards}</div>
    ${canReroll ? `<div class="btns"><button class="btn gold sm" data-act="reroll">🔄 ${hasVip() ? t('lvl.reroll') : t('lvl.rerollAd')} (${rerollsLeft(g)})</button></div>` : ''}</div>`;
  show(overlay(), true);
}

export function showPause() {
  overlay().innerHTML = `<div class="panel"><h1>⏸ ${t('pause.title')}</h1>
    <div class="btns"><button class="btn" data-act="resume">▶ ${t('pause.resume')}</button><button class="btn white sm" data-act="quit">${t('pause.quit')}</button></div></div>`;
  show(overlay(), true);
}

export function showRevive(g) {
  const vip = hasVip();
  overlay().innerHTML = `<div class="panel"><h1>💔 ${t('revive.title')}</h1><div class="muted">${t('revive.text')}</div>
    <div class="btns"><button class="btn mint" data-act="revive">${vip ? '👑 ' + t('revive.free') : '📺 ' + t('revive.ad')}</button>
    <button class="btn white sm" data-act="revive-no">${t('revive.no')}</button></div></div>`;
  show(overlay(), true);
}

/** r = {won, summary, coins, vip, unlockedStage, canDouble, doubled, bossArt} */
export function showResult(r) {
  const s = r.summary;
  const img = r.won && artURL('title') ? '' : '';
  overlay().innerHTML = `<div class="panel"><h1 class="${r.won ? 'win' : ''}">${r.won ? '🏆 ' + t('res.win') : t('res.lose')}</h1>${img}
    <div class="stats"><div>${t('res.time')}<b>${fmtTime(s.time)}</b></div><div>${t('res.kills')}<b>${fmtNum(s.kills)}</b></div>
    <div>${t('res.level')}<b>${s.level}</b></div><div>${t('res.bosses')}<b>${s.bosses}</b></div></div>
    <div class="muted">${t('res.coins')}${r.vip ? ' · 👑 ' + t('res.vipx2') : ''}</div>
    <div class="big-coins" id="resCoins">+${fmtNum(r.coins)} 🪙</div>
    ${r.unlockedStage ? `<div class="chip" style="background:var(--gold);font-size:15px">🔓 ${t('res.unlock', { n: t('stage.' + r.unlockedStage) })}</div>` : ''}
    <div class="btns">
      ${r.canDouble ? `<button class="btn mint" data-act="double" id="btnDouble">📺 ${t('res.double')}</button>` : ''}
      <div class="btns h"><button class="btn white" data-act="home">🏠 ${t('res.home')}</button><button class="btn" data-act="again">▶ ${t('res.again')}</button></div>
    </div></div>`;
  show(overlay(), true);
}

export function markDoubled(total) {
  const b = $('#btnDouble');
  if (b) b.remove();
  const c = $('#resCoins');
  if (c) c.textContent = `+${fmtNum(total)} 🪙 ✨`;
}
