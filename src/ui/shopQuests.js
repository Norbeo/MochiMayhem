// Boutique (achats intégrés + pièces gratuites par pub) et quêtes (connexion, missions, succès).
import { app } from '../app.js';
import { $, toast, modal } from './dom.js';
import { t, fmtNum, tn } from '../core/i18n.js';
import { persist } from '../core/storage.js';
import { sfx } from '../core/audio.js';
import { CONFIG } from '../config.js';
import { hasVip, hasStarter, priceOf, purchase, restore, iapAvailable } from '../services/iap.js';
import { showRewarded, bonusAdsLeft, useBonusAd, rewardedAvailable } from '../services/ads.js';
import { isNative } from '../services/platform.js';
import { applyEntitlements } from '../meta/progress.js';
import { claimMission, missionDone, LOGIN_REWARDS, claimLogin } from '../meta/missions.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { ALBUM, albumState, albumReady, claimAlbum } from '../meta/collection.js';
import { ACHIEVEMENTS, achievementState, claimAchievement, claimableCount } from '../meta/achievements.js';
import { ic, COIN, artURL, heroImage } from '../art.js';
import { weaponIcon } from './describe.js';
import { WEAPONS } from '../data/weapons.js';
import { HEROES } from '../data/heroes.js';

const FREE_COINS = 60;

export function renderShop(save) {
  const sp = CONFIG.starterPack;
  const starter = hasStarter();
  const vip = hasVip();
  const left = bonusAdsLeft();
  const avail = iapAvailable();
  const buyBtn = (key, owned) => owned
    ? `<span class="chip" style="background:var(--mint)">${t('shop.owned')}</span>`
    : `<button class="btn ${avail ? '' : 'off'}" data-act="shop-buy" data-arg="${key}">${t('shop.buy', { p: priceOf(key) })}</button>`;
  return `<h2>${t('shop.title')}</h2>
    <div class="card shop-hero"><img class="shop-art" src="${artURL('shop/starter')}" alt=""><h3>${t('shop.starter')}</h3>
      <div class="muted" style="margin:2px 0 6px">${t('shop.starterD', { c: fmtNum(sp.coins) })}</div>
      <div class="chips"><span class="chip">${COIN} ${fmtNum(sp.coins)}</span><span class="chip"><img class="ic" src="${heroImage(sp.hero)}" alt=""> ${HEROES[sp.hero].name}</span><span class="chip">${weaponIcon(HEROES[sp.hero].start)} ${tn(WEAPONS[HEROES[sp.hero].start].name)}</span></div>
      <div style="margin-top:8px;text-align:right">${buyBtn('starter', starter)}</div></div>
    <div class="card shop-vip"><img class="shop-art" src="${artURL('shop/vip')}" alt=""><h3>${t('shop.vip')}</h3>
      <div class="col" style="margin:4px 0 6px">${[1, 2, 3, 4].map((i) => `<div class="perk">${ic('icon/ui_vip')} ${t('shop.vipD' + i)}</div>`).join('')}</div>
      <div style="text-align:right">${buyBtn('vip', vip)}</div></div>
    <div class="card shop-free"><img class="shop-art" src="${artURL('shop/coins')}" alt=""><h3>${t('shop.free')}</h3>
      <div class="muted" style="margin:2px 0 6px">${t('shop.freeD', { c: FREE_COINS, n: left })}</div>
      <div style="text-align:right">${left > 0 && rewardedAvailable() ? `<button class="btn mint sm" data-act="shop-free">${ic('icon/ui_ad')} ${t('shop.watch')}</button>` : `<span class="muted">${t('shop.noMore')}</span>`}</div></div>
    <div style="text-align:center;margin-top:8px"><button class="btn white sm" data-act="shop-restore">${t('shop.restore')}</button></div>
    ${(!isNative() || CONFIG.ads.testMode) ? `<div class="muted" style="text-align:center;margin-top:8px">${t('shop.testNote')}</div>` : ''}`;
}

export function shopHandlers(refresh) {
  return {
    'shop-buy': async (key) => {
      const res = await purchase(key);
      if (res.ok) {
        applyEntitlements(app.save);
        persist();
        sfx('buy');
        toast(t('shop.thanks'));
      } else if (!res.cancelled) toast(t('shop.fail'));
      refresh();
    },
    'shop-free': async () => {
      if (bonusAdsLeft() <= 0) return;
      const ok = await showRewarded('shop');
      if (ok) {
        useBonusAd();
        app.save.coins += FREE_COINS;
        persist();
        sfx('coin');
        toast(`+${FREE_COINS} ${COIN}`);
      }
      refresh();
    },
    'shop-restore': async () => {
      const r = await restore();
      if (!r.ok) toast(t('shop.unavailable'));
      else if (r.found) {
        applyEntitlements(app.save);
        persist();
        toast(t('shop.restored'));
      } else toast(t('shop.nothing'));
      refresh();
    },
  };
}

export function questBadge(save) {
  const mission = save.daily.missions.some((m) => !m.claimed && missionDone(m));
  return !save.login.claimed || mission || claimableCount(save) > 0 || albumReady(save) > 0;
}

let questTab = 'quests';

function renderAlbum(save) {
  const cards = ALBUM.map((id) => {
    const st = albumState(save, id);
    const boss = !!BOSSES[id];
    const def = boss ? BOSSES[id] : ENEMIES[id];
    const pips = Array.from({ length: st.max }, (_, i) => `<i class="${i < st.got ? 'on' : ''}"></i>`).join('');
    const foot = st.ready ? `<span class="btn gold sm">${COIN} ${st.reward}</span>` : st.need ? `<div class="prog"><i style="width:${Math.min(100, (st.n / st.need) * 100)}%"></i></div><small>${fmtNum(st.n)} / ${fmtNum(st.need)}</small>` : `<small>${fmtNum(st.n)} ✓</small>`;
    return `<button class="card tile ${st.n ? '' : 'unknown'} ${st.ready ? 'sel' : ''}" data-act="album" data-arg="${id}"><img src="${artURL(`${boss ? 'boss' : 'enemy'}/${id}`)}" alt=""><b>${st.n ? tn(def.name) : '???'}</b><div class="pips">${pips}</div>${foot}</button>`;
  }).join('');
  const seen = ALBUM.filter((id) => save.killsBy[id]).length;
  return `<div class="muted note">${t('album.note', { a: seen, b: ALBUM.length })}</div><div class="tiles">${cards}</div>`;
}

export function renderQuests(save) {
  const n = albumReady(save);
  const tabs = `<div class="segs"><button class="${questTab === 'quests' ? 'on' : ''}" data-act="qseg" data-arg="quests">${t('nav.quests')}</button><button class="${questTab === 'album' ? 'on' : ''}" data-act="qseg" data-arg="album">${t('seg.album')}${n ? '<span class="dot"></span>' : ''}</button></div>`;
  return tabs + (questTab === 'album' ? renderAlbum(save) : renderQuestList(save));
}

function renderQuestList(save) {
  const L = save.login;
  const days = LOGIN_REWARDS.map((r, i) => {
    const cur = i + 1 === L.streak;
    const past = i + 1 < L.streak || (cur && L.claimed);
    return `<div class="day ${cur ? 'cur' : ''} ${past ? 'past' : ''}">${t('q.day', { n: i + 1 })}<br>${COIN}${r}${past ? ' ✓' : ''}</div>`;
  }).join('');
  const missions = save.daily.missions.map((m, i) => {
    const done = missionDone(m);
    const pct = Math.min(100, (m.progress / m.target) * 100);
    const action = m.claimed ? `<span class="chip" style="background:var(--mint)">${t('q.done')} ✓</span>`
      : done ? `<button class="btn gold sm" data-act="mission-claim" data-arg="${i}">${COIN} ${m.reward}</button>`
        : `<span class="chip">${COIN} ${m.reward}</span>`;
    return `<div class="card m-row"><div class="col"><b>${t('m.' + m.id, { n: fmtNum(m.target) })}</b>
      <div class="prog"><i style="width:${pct}%"></i></div><span class="muted">${fmtNum(Math.min(m.progress, m.target))} / ${fmtNum(m.target)}</span></div>${action}</div>`;
  }).join('');
  // à récupérer d'abord, puis les plus avancés ; les succès déjà pris passent à la fin
  const rank = ({ st }) => (st.claimed ? -1 : st.done ? 2 : st.cur / st.target);
  const list = ACHIEVEMENTS.map((a) => ({ a, st: achievementState(save, a) })).sort((x, y) => rank(y) - rank(x));
  const achv = list.map(({ a, st }) => {
    const [title, desc] = t('a.' + a.id).split('|');
    const action = st.claimed ? `<span class="chip" style="background:var(--mint)">✓</span>`
      : st.done ? `<button class="btn gold sm" data-act="ach-claim" data-arg="${a.id}">${COIN} ${a.reward}</button>`
        : `<span class="chip">${COIN} ${a.reward}</span>`;
    return `<div class="card m-row" style="margin:7px 0"><div class="col"><b>${title}</b><span class="muted">${desc}</span>
      <div class="prog"><i style="width:${(st.cur / st.target) * 100}%"></i></div></div>${action}</div>`;
  }).join('');
  return `<div class="card"><div class="row"><b style="flex:1;font-size:19px">${ic('icon/ui_gift')} ${t('q.login')}</b>${L.claimed ? `<span class="chip" style="background:var(--mint)">✓</span>` : `<button class="btn gold sm" data-act="login-claim">${COIN} ${LOGIN_REWARDS[(L.streak - 1) % 7]}</button>`}</div><div class="days">${days}</div></div>
    <h2 style="font-size:22px;margin-top:12px">${t('q.daily')}</h2>${missions}<div class="muted" style="text-align:center">${t('q.resets')}</div>
    <h2 style="font-size:22px;margin-top:14px">${t('q.achv')}</h2>${achv}`;
}

export function questHandlers(refresh) {
  return {
    qseg: (id) => {
      questTab = id;
      $('#s-quests').scrollTop = 0;
      refresh();
    },
    album: (id) => {
      const c = claimAlbum(app.save, id);
      if (!c) return;
      sfx('coin');
      toast(`+${c} ${COIN}`);
      persist();
      refresh();
    },
    'login-claim': () => {
      const r = claimLogin(app.save);
      if (r) {
        sfx('coin');
        toast(`+${r} ${COIN}`);
      }
      persist();
      refresh();
    },
    'mission-claim': (i) => {
      const r = claimMission(app.save, +i);
      if (r) {
        sfx('coin');
        toast(`+${r} ${COIN}`);
      }
      persist();
      refresh();
    },
    'ach-claim': (id) => {
      const r = claimAchievement(app.save, id);
      if (r) {
        sfx('coin');
        toast(`+${r} ${COIN}`);
      }
      persist();
      refresh();
    },
  };
}
