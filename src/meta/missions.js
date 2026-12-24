// Missions quotidiennes (3 par jour, tirées au sort à partir de la date) et récompense de connexion.
import { mulberry32, hashStr } from '../game/rng.js';
import { dailyChallenge } from '../data/daily.js';
import { todayStr } from '../core/storage.js';

// metric : kills (cumulé) | level (max sur une partie) | time (max sur une partie) | bosses | gems | runs | wins | coins
const POOL = [
  { id: 'kills', metric: 'kills', tiers: [[150, 60], [300, 90], [500, 130]] },
  { id: 'level', metric: 'level', tiers: [[10, 60], [14, 90], [18, 130]] },
  { id: 'time', metric: 'time', tiers: [[180, 60], [240, 90], [300, 130]] },
  { id: 'bosses', metric: 'bosses', tiers: [[1, 70], [2, 100], [3, 140]] },
  { id: 'gems', metric: 'gems', tiers: [[120, 60], [220, 90], [350, 130]] },
  { id: 'chests', metric: 'chests', tiers: [[2, 60], [4, 90], [6, 130]] },
  { id: 'runs', metric: 'runs', tiers: [[2, 50], [3, 70], [5, 110]] },
  { id: 'wins', metric: 'wins', tiers: [[1, 100], [1, 100], [2, 160]] },
  { id: 'coins', metric: 'coins', tiers: [[25, 60], [45, 90], [70, 130]] },
];

export const LOGIN_REWARDS = [50, 75, 100, 150, 200, 300, 500];

export function ensureDaily(save, now = new Date()) {
  const today = todayStr(now);
  if (save.daily.date === today && save.daily.missions.length) return false;
  const rng = mulberry32(hashStr('mochi' + today));
  const pool = POOL.slice();
  const missions = [];
  for (let i = 0; i < 3; i++) {
    const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    const [target, reward] = m.tiers[i];
    missions.push({ id: m.id, metric: m.metric, target, reward, progress: 0, claimed: false });
  }
  save.daily = { date: today, missions };
  return true;
}

/** Défi du jour : remis à zéro à minuit. */
export function todayChallenge(save, now = new Date()) {
  const date = todayStr(now);
  if (save.challenge.date !== date) save.challenge = { date, tries: 0, won: false };
  return dailyChallenge(date);
}

export function updateMissions(save, summary) {
  for (const m of save.daily.missions) {
    switch (m.metric) {
      case 'kills': m.progress += summary.kills; break;
      case 'level': m.progress = Math.max(m.progress, summary.level); break;
      case 'time': m.progress = Math.max(m.progress, Math.floor(summary.time)); break;
      case 'bosses': m.progress += summary.bosses; break;
      case 'chests': m.progress += summary.chests; break;
      case 'gems': m.progress += summary.gems; break;
      case 'runs': m.progress += 1; break;
      case 'wins': m.progress += summary.won ? 1 : 0; break;
      case 'coins': m.progress += summary.coinsPicked; break;
      default: break;
    }
    m.progress = Math.min(m.progress, m.target * 10);
  }
}

export const missionDone = (m) => m.progress >= m.target;

export function claimMission(save, idx) {
  const m = save.daily.missions[idx];
  if (!m || m.claimed || !missionDone(m)) return 0;
  m.claimed = true;
  save.coins += m.reward;
  save.stats.missionsDone = (save.stats.missionsDone || 0) + 1;
  return m.reward;
}

function daysBetween(a, b) {
  const da = new Date(a + 'T00:00:00');
  const db = new Date(b + 'T00:00:00');
  return Math.round((db - da) / 86400000);
}

/** Met à jour la série de connexion. Retourne true si une récompense est disponible aujourd'hui. */
export function refreshLogin(save, now = new Date()) {
  const today = todayStr(now);
  const L = save.login;
  if (L.date === today) return !L.claimed;
  if (L.date && daysBetween(L.date, today) === 1) L.streak = (L.streak % 7) + 1;
  else L.streak = 1;
  L.date = today;
  L.claimed = false;
  return true;
}

export function claimLogin(save) {
  const L = save.login;
  if (L.claimed) return 0;
  L.claimed = true;
  const r = LOGIN_REWARDS[(L.streak - 1) % 7];
  save.coins += r;
  return r;
}
