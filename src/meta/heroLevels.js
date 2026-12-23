// Niveaux de héros : jouer un héros le fait progresser (1 à 10).
// Chaque niveau : +2 % de dégâts et de PV pour lui. Niveau 5 : bonus partagé avec TOUS les héros. Niveau 10 : son talent est doublé.
import { HEROES, HERO_ORDER } from '../data/heroes.js';

export const MAX_HERO_LEVEL = 10;
export const SHARE_LEVEL = 5;
export const heroXpNeed = (level) => 60 + 50 * level;

export function heroProgress(save, id) {
  let xp = save.heroXp[id] || 0;
  let level = 1;
  while (level < MAX_HERO_LEVEL && xp >= heroXpNeed(level)) {
    xp -= heroXpNeed(level);
    level++;
  }
  const need = heroXpNeed(level);
  return { level, xp, need, pct: level >= MAX_HERO_LEVEL ? 100 : (xp / need) * 100 };
}

export const heroRunXp = (s) => Math.max(5, Math.round(s.time / 6 + s.kills / 60 + s.bosses * 10 + (s.won ? 40 : 0)));

/** Ajoute l'expérience d'une partie. Retourne { gain, from, to }. */
export function gainHeroXp(save, summary) {
  const id = summary.heroId;
  const from = heroProgress(save, id).level;
  const gain = heroRunXp(summary);
  save.heroXp[id] = (save.heroXp[id] || 0) + gain;
  return { gain, from, to: heroProgress(save, id).level };
}

/** Bonus partagés par les héros de niveau 5 et plus, ajoutés à un objet de bonus. */
export function addShared(save, bonus) {
  for (const id of HERO_ORDER) {
    if (!save.heroes.includes(id) || heroProgress(save, id).level < SHARE_LEVEL) continue;
    const s = HEROES[id].share;
    for (const k in s) bonus[k] = (bonus[k] || 0) + s[k];
  }
  return bonus;
}
