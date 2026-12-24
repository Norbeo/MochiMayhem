// Défi du jour : un héros, un monde et une règle imposés, identiques pour tout le monde ce jour-là.
import { HERO_ORDER } from './heroes.js';
import { STAGE_ORDER } from './stages.js';

/**
 * Règles amusantes. time : vitesse du jeu · dens : nombre d'ennemis · size / hp / xp : ennemis ·
 * dmg / life : héros · coins : pièces · solo : une seule arme · bosses : liste de boss, presque rien d'autre · levels : niveaux offerts.
 */
export const RULES = {
  fast: { time: 1.6 },
  bosses: {
    dens: 0.3, levels: 6, xp: 2.2,
    bosses: [
      { t: 12, id: 'lemonKing', hp: 550 },
      { t: 60, id: 'pickleBaron', hp: 1100 },
      { t: 110, id: 'queenCupcake', hp: 1700 },
      { t: 160, id: 'jellyKing', hp: 2400 },
      { t: 215, id: 'chiliDragon', hp: 3800, final: true },
    ],
  },
  giants: { dens: 0.6, size: 1.55, hp: 1.9, xp: 1.8 },
  tiny: { dens: 1.7, size: 0.72, hp: 0.6, xp: 0.75 },
  glass: { dmg: 2.4, life: 0.4 },
  solo: { solo: true, dmg: 2.7, life: 1.5 },
  rich: { coins: 3, dens: 1.15 },
};
export const RULE_ORDER = ['fast', 'giants', 'rich', 'bosses', 'tiny', 'glass', 'solo'];
export const DAILY_TIER = { meadow: 2, cave: 2, frosty: 1 }; // défi comparable quel que soit le monde
export const DAILY_REWARD = 500;
export const DAILY_META = 4; // améliorations permanentes prêtées pendant le défi : la même force pour tous

/** date : 'AAAA-MM-JJ' */
export function dailyChallenge(date) {
  const day = Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
  return { date, rule: RULE_ORDER[day % 7], heroId: HERO_ORDER[(day * 3) % 8], stageId: STAGE_ORDER[(day * 3 + 1) % 4 % 3], seed: day * 7919 };
}
