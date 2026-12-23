// Méta-progression : pièces, déblocages, améliorations permanentes, récompenses de fin de partie.
import { HEROES, HERO_ORDER } from '../data/heroes.js';
import { WEAPONS, WEAPON_ORDER } from '../data/weapons.js';
import { STAGES, STAGE_ORDER, TIERS } from '../data/stages.js';
import { META_UPGRADES, META_MAX, metaCost } from '../data/metaUpgrades.js';
import { bonusFromLevels } from './bonuses.js';
import { CONFIG } from '../config.js';

export const currentBonus = (save) => bonusFromLevels(save.metaLv);
export const metaLevel = (save, id) => save.metaLv[id] || 0;

export function ownsHero(save, id) {
  return save.heroes.includes(id);
}

export function ownsWeapon(save, id) {
  return save.weapons.includes(id);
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
export const playTier = (save) => Math.min(save.selTier, maxTier(save, save.selStage));

export function buyHero(save, id) {
  const h = HEROES[id];
  if (!h || ownsHero(save, id) || save.coins < h.cost) return false;
  save.coins -= h.cost;
  save.heroes.push(id);
  if (!save.weapons.includes(h.start)) save.weapons.push(h.start);
  return true;
}

export function buyWeapon(save, id) {
  const w = WEAPONS[id];
  if (!w || ownsWeapon(save, id) || save.coins < w.cost) return false;
  save.coins -= w.cost;
  save.weapons.push(id);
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
  let c = summary.coinsPicked * 0.5 + summary.kills / 15 + summary.time / 20 + (summary.won ? 80 + idx * 40 : 0) + summary.bosses * 12;
  c *= stage.coinMult * TIERS[summary.tier - 1].coin * (1 + bonus.coins);
  c = Math.max(5, Math.round(c));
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
  if (summary.won) {
    s.wins++;
    const st = save.stages[summary.stageId];
    st.wins++;
    st.tier = Math.max(st.tier, summary.tier);
  }
  save.stages[summary.stageId].best = Math.max(save.stages[summary.stageId].best, Math.floor(summary.time));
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
    if (!save.weapons.includes(HEROES[hero].start)) save.weapons.push(HEROES[hero].start);
    if (!save.weapons.includes(CONFIG.starterPack.weapon)) save.weapons.push(CONFIG.starterPack.weapon);
    return true;
  }
  return false;
}

/** Prochain achat visé (le moins cher non possédé), affiché en fin de partie. */
export function nextGoal(save) {
  const list = [];
  for (const id in META_UPGRADES) if (metaLevel(save, id) < META_MAX) list.push({ key: 'upg.' + id, cost: metaCost(id, metaLevel(save, id)) });
  for (const id of WEAPON_ORDER) if (!ownsWeapon(save, id)) list.push({ name: WEAPONS[id].name, cost: WEAPONS[id].cost });
  for (const id of HERO_ORDER) if (!ownsHero(save, id)) list.push({ name: HEROES[id].name, cost: HEROES[id].cost });
  if (!list.length) return null;
  list.sort((a, b) => a.cost - b.cost);
  // le plus cher déjà abordable, sinon le premier hors de portée
  const g = list.filter((x) => x.cost <= save.coins).pop() || list[0];
  return { ...g, missing: Math.max(0, g.cost - save.coins), pct: Math.min(100, (save.coins / g.cost) * 100) };
}

/** Une amélioration permanente est-elle abordable ? (pastille de la barre de navigation) */
export const canBuyMeta = (save) => Object.keys(META_UPGRADES).some((id) => metaLevel(save, id) < META_MAX && metaCost(id, metaLevel(save, id)) <= save.coins);
