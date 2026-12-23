// HUD de partie et écrans superposés : choix de niveau, pause, résurrection, résultat.
import { app } from '../app.js';
import { $, show, bindActions } from './dom.js';
import { t, fmtNum, fmtTime } from '../core/i18n.js';
import { CONFIG } from '../config.js';
import { describeChoice, buildItems } from './describe.js';
import { hasVip } from '../services/iap.js';
import { rewardedAvailable } from '../services/ads.js';
import { ic, COIN, artURL, bossImage, heroImage } from '../art.js';
import { HEROES } from '../data/heroes.js';
import { sensRow, changeSens } from './settings.js';
import { nextGoal } from '../meta/progress.js';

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
    again: () => app.actions.startRun(),
  });
}

export function showHud(on) {
  $('#lowhp').classList.remove('on');
  $('#banner').classList.remove('show');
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

export const bossBanner = (id, name) => banner(t('warn.boss', { n: name }), bossImage(id));

export function hurtFlash() {
  const el = $('#hurt');
  el.classList.add('on');
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('on')));
}

export function showTutorial(on) {
  const el = $('#tutorial');
  el.textContent = t('tut.move');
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

const buildRow = (g) => `<div class="build">${buildItems(g)
  .map((i) => `<span class="${i.passive ? 'pas' : ''} ${i.evo ? 'evo' : ''}">${i.icon}<i>${i.level}</i></span>`).join('')}</div>`;

export function showLevelUp(g) {
  const chest = g.chestPick;
  const cards = g.choices.map((c, i) => {
    const d = describeChoice(c, g);
    const tag = d.evo ? `<span class="cl evo">${t('lvl.evo')}</span>` : d.level ? `<span class="cl ${d.isNew ? 'new' : ''}">${d.isNew ? t('lvl.new') : t('lvl.lv', { n: d.level })}</span>` : '';
    return `<button class="choice ${d.evo ? 'evo' : ''}" data-act="choose" data-arg="${i}">${tag}<div class="ci">${d.icon}</div><div style="flex:1;min-width:0"><div class="cn">${d.name}</div><div class="cd">${d.desc}</div>${d.hint ? `<div class="ch">${d.hint}</div>` : ''}</div></button>`;
  }).join('');
  const canReroll = rerollsLeft(g) > 0 && (hasVip() || rewardedAvailable());
  overlay().innerHTML = `<div class="panel"><h1>${chest ? ic('item/chest_open') + ' ' + t('lvl.chest') : t('lvl.up')}</h1><div class="muted">${t('lvl.pick')}</div>
    <div class="choices">${cards}</div>${buildRow(g)}
    ${canReroll ? `<div class="btns"><button class="btn gold sm" data-act="reroll">${ic('icon/ui_reroll')} ${hasVip() ? t('lvl.reroll') : t('lvl.rerollAd')} (${rerollsLeft(g)})</button></div>` : ''}</div>`;
  show(overlay(), true);
}

export function showPause(g) {
  overlay().innerHTML = `<div class="panel"><h1>${t('pause.title')}</h1><div class="muted">${t('pause.build')}</div>${buildRow(g)}${sensRow()}
    <div class="btns"><button class="btn" data-act="resume">${t('pause.resume')}</button><button class="btn white sm" data-act="quit">${t('pause.quit')}</button></div></div>`;
  show(overlay(), true);
}

export function showRevive(g) {
  const vip = hasVip();
  overlay().innerHTML = `<div class="panel"><img class="panel-hero sad" src="${heroImage(g.heroId)}" alt="${HEROES[g.heroId].name}"><h1>${t('revive.title')}</h1><div class="muted">${t('revive.text')}</div>
    <div class="btns"><button class="btn mint" data-act="revive">${vip ? ic('icon/ui_vip') + ' ' + t('revive.free') : ic('icon/ui_ad') + ' ' + t('revive.ad')}</button>
    <button class="btn white sm" data-act="revive-no">${t('revive.no')}</button></div></div>`;
  show(overlay(), true);
}

/** r = {won, summary, coins, vip, unlockedStage, canDouble, doubled, bossArt} */
export function showResult(r) {
  const s = r.summary;
  const goal = nextGoal(app.save);
  const goalTxt = goal && t(goal.missing > 0 ? 'res.next' : 'res.can', { n: fmtNum(goal.missing), w: goal.name || t(goal.key) });
  overlay().innerHTML = `<div class="panel"><img class="panel-hero ${r.won ? 'joy' : 'sad'}" src="${heroImage(s.heroId)}" alt=""><h1 class="${r.won ? 'win' : ''}">${t(r.won ? 'res.win' : 'res.lose')}</h1>
    <div class="stats"><div>${t('res.time')}<b>${fmtTime(s.time)}</b></div><div>${t('res.kills')}<b>${fmtNum(s.kills)}</b></div>
    <div>${t('res.level')}<b>${s.level}</b></div><div>${t('res.bosses')}<b>${s.bosses}</b></div></div>
    <div class="muted">${t('res.coins')}${r.vip ? ' · ' + ic('icon/ui_vip') + ' ' + t('res.vipx2') : ''}</div>
    <div class="big-coins" id="resCoins">+${fmtNum(r.coins)} ${COIN}</div>
    ${r.first ? `<div class="chip unlock">${ic(`item/gem${s.tier - 1}`)} ${t('res.first', { n: t('tier.' + s.tier) })} +${fmtNum(r.first)} ${COIN}</div>` : ''}
    ${r.unlockedStage ? `<div class="unlock-stage" style="background-image:url('${artURL('stage_' + r.unlockedStage)}')"><b>${t('res.unlock', { n: t('stage.' + r.unlockedStage) })}</b></div>` : ''}
    ${goalTxt ? `<div class="goal"><div class="prog"><i style="width:${goal.pct}%"></i></div><small>${goalTxt}</small></div>` : ''}
    <div class="btns">
      ${r.canDouble ? `<button class="btn mint" data-act="double" id="btnDouble">${ic('icon/ui_ad')} ${t('res.double')}</button>` : ''}
      <div class="btns h"><button class="btn white" data-act="home">${t('res.home')}</button><button class="btn" data-act="again">${t('res.again')}</button></div>
    </div></div>`;
  show(overlay(), true);
}

export function markDoubled(total) {
  const b = $('#btnDouble');
  if (b) b.remove();
  const c = $('#resCoins');
  if (c) c.innerHTML = `+${fmtNum(total)} ${COIN}`;
}
