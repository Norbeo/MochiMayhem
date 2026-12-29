// Sauvegarde locale versionnée (localStorage). Les champs manquants sont complétés avec les valeurs par défaut.
let KEY = 'mochimayhem.save';

export function defaultSave() {
  return {
    v: 1,
    coins: 0,
    heroes: ['mochi'],
    metaLv: {},
    heroXp: {}, // expérience par héros
    challenge: { date: '', tries: 0, won: false }, // défi du jour
    // tier = plus haute difficulté gagnée (0 à 3)
    stages: Object.fromEntries(['meadow', 'cave', 'frosty', 'volcano'].map((id) => [id, { wins: 0, best: 0, tier: 0, endless: 0 }])),
    selHero: 'mochi',
    selStage: 'meadow',
    selTier: 1,
    stats: { runs: 0, kills: 0, wins: 0, bosses: 0, playTime: 0, maxLevel: 0, coinsEarned: 0, gems: 0, revives: 0, rerolls: 0, doubled: 0 },
    settings: { sound: true, music: true, vibrate: true, shake: true, numbers: true, sens: 3, lang: null },
    daily: { date: '', missions: [] },
    login: { date: '', streak: 0, claimed: false },
    achievements: {},
    iap: { starter: false, vip: false },
    ads: { runsSinceInter: 0, totalRuns: 0, lastInterAt: 0, bonusDate: '', bonusCount: 0 },
    consent: { done: false },
    tutorialDone: false,
    seenBosses: [],
    killsBy: {}, // victoires par créature (album et compagnons)
    album: {}, // paliers d'album déjà récupérés
    selPet: null,
    skins: [], // héros dont la tenue est achetée
    wear: {}, // tenue portée, par héros
    selTrail: null,
  };
}

function merge(def, src) {
  if (src === null || typeof src !== 'object' || Array.isArray(def)) return src === undefined ? def : src;
  const out = { ...def };
  for (const k in src) out[k] = k in def && def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) ? merge(def[k], src[k]) : src[k];
  return out;
}

let cache = null;

export function loadSave(suffix = '') {
  if (cache) return cache;
  KEY += suffix;
  let raw = null;
  try {
    raw = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {
    raw = null;
  }
  cache = merge(defaultSave(), raw || {});
  delete cache.weapons; // anciennes sauvegardes : les armes suivent maintenant les héros
  // sauvegardes d'avant les difficultés : un monde déjà gagné compte pour la première
  for (const s of Object.values(cache.stages)) if (s.wins > 0 && !s.tier) s.tier = 1;
  return cache;
}

let pending = null;
export function persist() {
  if (pending) return;
  pending = setTimeout(() => {
    pending = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch (e) {
      /* stockage plein ou indisponible : on continue sans sauvegarde */
    }
  }, 150);
}

export function persistNow() {
  if (!cache) return;
  clearTimeout(pending);
  pending = null;
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch (e) {
    /* ignore */
  }
}

export function resetSave() {
  cache = defaultSave();
  persistNow();
  return cache;
}

export function todayStr(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
