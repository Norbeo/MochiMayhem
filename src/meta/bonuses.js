// Conversion des niveaux d'améliorations permanentes en bonus appliqués au moteur.
import { META_UPGRADES } from '../data/metaUpgrades.js';

export function bonusFromLevels(levels) {
  const b = { hp: 0, dmg: 0, speed: 0, cd: 0, magnet: 0, xp: 0, coins: 0, crit: 0 };
  for (const id in META_UPGRADES) {
    const u = META_UPGRADES[id];
    b[u.stat] += u.per * (levels[id] || 0);
  }
  return b;
}
