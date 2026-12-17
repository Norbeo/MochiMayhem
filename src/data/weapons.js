// Armes : 6 niveaux chacune. Les valeurs sont des bases avant multiplicateurs (dégâts, recharge, zone).
// `free` : disponible dès le départ. `cost` : prix d'achat dans l'Armory (pièces).
export const WEAPON_ORDER = ['wand', 'orbit', 'slash', 'leaf', 'bomb', 'zap'];

export const WEAPONS = {
  wand: {
    id: 'wand', name: 'Sparkle Wand', icon: '🪄', free: true, cost: 0,
    levels: [
      { dmg: 9, cd: 0.8, count: 1, pierce: 0 },
      { dmg: 11, cd: 0.78, count: 2, pierce: 0 },
      { dmg: 12, cd: 0.72, count: 2, pierce: 1 },
      { dmg: 15, cd: 0.68, count: 3, pierce: 1 },
      { dmg: 17, cd: 0.62, count: 3, pierce: 2 },
      { dmg: 22, cd: 0.52, count: 5, pierce: 3 },
    ],
  },
  orbit: {
    id: 'orbit', name: 'Pearl Orbit', icon: '🧋', free: true, cost: 0,
    levels: [
      { dmg: 7, count: 2, radius: 46, spin: 3.4 },
      { dmg: 8, count: 3, radius: 48, spin: 3.4 },
      { dmg: 10, count: 3, radius: 54, spin: 3.8 },
      { dmg: 12, count: 4, radius: 58, spin: 4 },
      { dmg: 15, count: 5, radius: 62, spin: 4.4 },
      { dmg: 19, count: 6, radius: 68, spin: 4.6 },
    ],
  },
  slash: {
    id: 'slash', name: 'Sugar Slash', icon: '🍬', free: true, cost: 0,
    levels: [
      { dmg: 14, cd: 1.15, range: 56, arc: 2, double: 0 },
      { dmg: 17, cd: 1.15, range: 62, arc: 2, double: 0 },
      { dmg: 19, cd: 1, range: 66, arc: 2.2, double: 0 },
      { dmg: 24, cd: 1, range: 72, arc: 2.2, double: 1 },
      { dmg: 29, cd: 0.88, range: 78, arc: 2.5, double: 1 },
      { dmg: 38, cd: 0.78, range: 90, arc: 2.8, double: 1 },
    ],
  },
  leaf: {
    id: 'leaf', name: 'Leaf Boomerang', icon: '🍃', free: false, cost: 500,
    levels: [
      { dmg: 9, cd: 1.7, count: 1, dist: 130 },
      { dmg: 11, cd: 1.7, count: 1, dist: 135 },
      { dmg: 11, cd: 1.6, count: 2, dist: 140 },
      { dmg: 14, cd: 1.6, count: 2, dist: 150 },
      { dmg: 14, cd: 1.4, count: 3, dist: 155 },
      { dmg: 20, cd: 1.3, count: 4, dist: 175 },
    ],
  },
  bomb: {
    id: 'bomb', name: 'Cocoa Bomb', icon: '💣', free: false, cost: 1200,
    levels: [
      { dmg: 20, cd: 2.2, count: 1, radius: 52 },
      { dmg: 24, cd: 2.2, count: 1, radius: 58 },
      { dmg: 24, cd: 2.1, count: 2, radius: 58 },
      { dmg: 30, cd: 1.9, count: 2, radius: 64 },
      { dmg: 30, cd: 1.9, count: 3, radius: 70 },
      { dmg: 42, cd: 1.7, count: 3, radius: 80 },
    ],
  },
  zap: {
    id: 'zap', name: 'Zap Sprinkles', icon: '⚡', free: false, cost: 2500,
    levels: [
      { dmg: 12, cd: 1.6, chain: 3, strikes: 1 },
      { dmg: 14, cd: 1.6, chain: 4, strikes: 1 },
      { dmg: 14, cd: 1.5, chain: 4, strikes: 2 },
      { dmg: 17, cd: 1.5, chain: 5, strikes: 2 },
      { dmg: 17, cd: 1.4, chain: 5, strikes: 3 },
      { dmg: 22, cd: 1.2, chain: 7, strikes: 3 },
    ],
  },
};

export const MAX_WEAPON_LEVEL = 6;
export const MAX_WEAPON_SLOTS = 4;

/** Clés de stats affichables, pour décrire automatiquement une amélioration. */
export const STAT_LABELS = {
  dmg: { key: 'stat.dmg', mode: 'pct' },
  cd: { key: 'stat.cd', mode: 'pct-inv' },
  count: { key: 'stat.count', mode: 'plus' },
  pierce: { key: 'stat.pierce', mode: 'plus' },
  radius: { key: 'stat.area', mode: 'pct' },
  range: { key: 'stat.area', mode: 'pct' },
  dist: { key: 'stat.area', mode: 'pct' },
  chain: { key: 'stat.chain', mode: 'plus' },
  strikes: { key: 'stat.strikes', mode: 'plus' },
  double: { key: 'stat.double', mode: 'flag' },
  spin: { key: 'stat.spin', mode: 'pct' },
};
