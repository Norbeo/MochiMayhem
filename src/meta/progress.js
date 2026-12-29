// Méta-progression : pièces, déblocages, améliorations permanentes, récompenses de fin de partie.
import { HEROES, HERO_ORDER, weaponOwner } from '../data/heroes.js';
import { WEAPON_ORDER } from '../data/weapons.js';
import { STAGES, STAGE_ORDER, TIERS } from '../data/stages.js';
import { META_UPGRADES, META_MAX, metaCost } from '../data/metaUpgrades.js';
import { bonusFromLevels } from './bonuses.js';
import { addPet } from './collection.js';
import { addShared } from './heroLevels.js';
import { DAILY_REWARD } from '../data/daily.js';
import { CONFIG } from '../config.js';

export const currentBonus = (save) => addPet(save, addShared(save, bonusFromLevels(save.metaLv)));
export const metaLevel = (save, id) => save.metaLv[id] || 0;

export function ownsHero(save, id) {
  return save.heroes.includes(id);
}

/** Une arme est débloquée quand son héros l'est. */
export function ownsWeapon(save, id) {
  return ownsHero(save, weaponOwner(id));
}

export function unlockedWeapons(save) {
  return WEAPON_ORDER.filter((w) => ownsWeapon(save, w));
}

export function stageUnlocked(save, id) {
  const i = STAGE_ORDER.indexOf(id);
  if (i <= 0) return true;
  return save.stages[STAGE_ORDER[i - 1]].wins > 0;
}

/** Difficulté la plus haute jouable dans un monde (1 à 3). */
export const maxTier = (save, id) => Math.min(TIERS.length, save.stages[id].tier + 1);
export const ENDLESS = 4; // « difficulté » 4 du sélecteur : le mode sans fin, ouvert dès que le monde est gagné
export const endlessOpen = (save, id) => save.stages[id].tier > 0;
export function playTier(save) {
  const id = save.selStage;
  if (save.selTier === ENDLESS && endlessOpen(save, id)) return ENDLESS;
  return Math.min(save.selTier, maxTier(save, id));
}

export function buyHero(save, id) {
  const h = HEROES[id];
  if (!h || ownsHero(save, id) || save.coins < h.cost) return false;
  save.coins -= h.cost;
  save.heroes.push(id);
  return true;
}

export function buyMeta(save, id) {
  const lv = metaLevel(save, id);
  if (!META_UPGRADES[id] || lv >= META_MAX) return false;
  const cost = metaCost(id, lv);
  if (save.coins < cost) return false;
  save.coins -= cost;
  save.metaLv[id] = lv + 1;
  return true;
}

/** Pièces gagnées à l'issue d'une partie (avant doublement éventuel). */
export function runReward(summary, save, vip) {
  const stage = STAGES[summary.stageId];
  const idx = STAGE_ORDER.indexOf(summary.stageId);
  const bonus = currentBonus(save);
  let c = summary.coinsPicked * 0.4 + summary.kills / 30 + summary.time / 20 + (summary.won ? 80 + idx * 40 : 0) + summary.bosses * 12;
  c *= stage.coinMult * TIERS[summary.tier - 1].coin * (1 + bonus.coins);
  c = Math.max(5, Math.round(c));
  const s = summary;
  if (s.mode === 'endless') return { base: c, vipBonus: vip ? c : 0, first: 0, record: s.time > save.stages[s.stageId].endless };
  if (s.mode === 'daily') return { base: c, vipBonus: vip ? c : 0, first: s.won && !save.challenge.won ? DAILY_REWARD : 0 };
  // prime de première victoire à cette difficulté
  const first = summary.won && save.stages[summary.stageId].tier < summary.tier ? Math.round(TIERS[summary.tier - 1].bonus * (1 + idx * 0.5)) : 0;
  return { base: c, vipBonus: vip ? c : 0, first };
}

/** Applique le résultat d'une partie aux stats et à la sauvegarde. Retourne les pièces créditées. */
export function applyRun(save, summary, coins) {
  const s = save.stats;
  s.runs++;
  s.kills += summary.kills;
  s.bosses += summary.bosses;
  s.playTime += summary.time;
  s.maxLevel = Math.max(s.maxLevel, summary.level);
  s.gems += summary.gems;
  s.coinsEarned += coins;
  const st = save.stages[summary.stageId];
  if (summary.won) s.wins++;
  if (summary.mode === 'endless') st.endless = Math.max(st.endless, Math.floor(summary.time));
  if (summary.mode === 'daily' && summary.won) {
    save.challenge.won = true;
    s.challenges = (s.challenges || 0) + 1;
  }
  if (summary.mode === 'normal' && summary.won) {
    st.wins++;
    st.tier = Math.max(st.tier, summary.tier);
  }
  if (summary.mode === 'normal') st.best = Math.max(st.best, Math.floor(summary.time));
  save.ads.totalRuns++;
  save.ads.runsSinceInter++;
  save.coins += coins;
}

/** Octroie le contenu du Starter Pack une seule fois. */
export function applyEntitlements(save) {
  if (save.iap.starter && !save.iap.starterGranted) {
    save.iap.starterGranted = true;
    save.coins += CONFIG.starterPack.coins;
    const hero = CONFIG.starterPack.hero;
    if (!save.heroes.includes(hero)) save.heroes.push(hero);
    return true;
  }
  return false;
}

/** Prochain achat visé (le moins cher non possédé), affiché en fin de partie. */
export function nextGoal(save) {
  const list = [];
  for (const id in META_UPGRADES) if (metaLevel(save, id) < META_MAX) list.push({ key: 'upg.' + id, cost: metaCost(id, metaLevel(save, id)) });
  for (const id of HERO_ORDER) if (!ownsHero(save, id)) list.push({ name: HEROES[id].name, cost: HEROES[id].cost });
  if (!list.length) return null;
  list.sort((a, b) => a.cost - b.cost);
  // le plus cher déjà abordable, sinon le premier hors de portée
  const g = list.filter((x) => x.cost <= save.coins).pop() || list[0];
  return { ...g, missing: Math.max(0, g.cost - save.coins), pct: Math.min(100, (save.coins / g.cost) * 100) };
}

/** Une amélioration permanente est-elle abordable ? (pastille de la barre de navigation) */
export const canBuyMeta = (save) => Object.keys(META_UPGRADES).some((id) => metaLevel(save, id) < META_MAX && metaCost(id, metaLevel(save, id)) <= save.coins);
