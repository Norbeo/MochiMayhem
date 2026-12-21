// Armes : 6 niveaux + 1 évolution (niveau 7), débloquée en partie si l'arme est au niveau 6
// et que le passif `evo.with` est possédé. Les valeurs sont des bases avant multiplicateurs (dégâts, recharge, zone).
// `free` : disponible dès le départ. `cost` : prix d'achat dans l'Armory (pièces).
export const WEAPON_ORDER = ['wand', 'orbit', 'slash', 'leaf', 'bomb', 'zap'];

export const WEAPONS = {
  wand: {
    id: 'wand', name: 'Sparkle Wand', icon: '🪄', free: true, cost: 0,
    evo: { name: 'Starfall Wand', icon: '🌠', with: 'quick' },
    levels: [
      { dmg: 9, cd: 0.8, count: 1, pierce: 0 },
      { dmg: 11, cd: 0.78, count: 2, pierce: 0 },
      { dmg: 12, cd: 0.72, count: 2, pierce: 1 },
      { dmg: 15, cd: 0.68, count: 3, pierce: 1 },
      { dmg: 17, cd: 0.62, count: 3, pierce: 2 },
      { dmg: 22, cd: 0.52, count: 5, pierce: 3 },
      { dmg: 27, cd: 0.4, count: 7, pierce: 5 },
    ],
  },
  orbit: {
    id: 'orbit', name: 'Pearl Orbit', icon: '🧋', free: true, cost: 0,
    evo: { name: 'Galaxy Pearls', icon: '🪐', with: 'bubble' },
    levels: [
      { dmg: 9, count: 2, radius: 52, spin: 3.6 },
      { dmg: 10, count: 3, radius: 56, spin: 3.7 },
      { dmg: 12, count: 4, radius: 60, spin: 3.9 },
      { dmg: 14, count: 5, radius: 64, spin: 4.1 },
      { dmg: 17, count: 6, radius: 68, spin: 4.4 },
      { dmg: 20, count: 7, radius: 74, spin: 4.6 },
      { dmg: 26, count: 9, radius: 86, spin: 5 },
    ],
  },
  slash: {
    id: 'slash', name: 'Sugar Slash', icon: '🍬', free: true, cost: 0,
    evo: { name: 'Candy Cyclone', icon: '🌀', with: 'power' },
    levels: [
      { dmg: 16, cd: 1.05, range: 66, arc: 2.2, double: 0 },
      { dmg: 19, cd: 1, range: 72, arc: 2.3, double: 0 },
      { dmg: 21, cd: 1, range: 76, arc: 2.4, double: 1 },
      { dmg: 25, cd: 0.95, range: 80, arc: 2.5, double: 1 },
      { dmg: 30, cd: 0.86, range: 86, arc: 2.6, double: 1 },
      { dmg: 38, cd: 0.78, range: 94, arc: 2.8, double: 1 },
      { dmg: 50, cd: 0.62, range: 108, arc: 3.3, double: 1 },
    ],
  },
  leaf: {
    id: 'leaf', name: 'Leaf Boomerang', icon: '🍃', free: false, cost: 500,
    evo: { name: 'Jade Tempest', icon: '🍀', with: 'sneaker' },
    levels: [
      { dmg: 12, cd: 1.45, count: 1, dist: 140 },
      { dmg: 13, cd: 1.4, count: 2, dist: 145 },
      { dmg: 15, cd: 1.35, count: 2, dist: 150 },
      { dmg: 16, cd: 1.35, count: 3, dist: 155 },
      { dmg: 18, cd: 1.3, count: 3, dist: 165 },
      { dmg: 21, cd: 1.2, count: 4, dist: 178 },
      { dmg: 27, cd: 1.05, count: 6, dist: 200 },
    ],
  },
  bomb: {
    id: 'bomb', name: 'Cocoa Bomb', icon: '💣', free: false, cost: 1200,
    evo: { name: 'Choco Meteor', icon: '☄️', with: 'heart' },
    levels: [
      { dmg: 20, cd: 2.2, count: 1, radius: 52 },
      { dmg: 24, cd: 2.2, count: 1, radius: 58 },
      { dmg: 24, cd: 2.1, count: 2, radius: 58 },
      { dmg: 30, cd: 1.9, count: 2, radius: 64 },
      { dmg: 30, cd: 1.9, count: 3, radius: 70 },
      { dmg: 42, cd: 1.7, count: 3, radius: 80 },
      { dmg: 58, cd: 1.45, count: 5, radius: 96 },
    ],
  },
  zap: {
    id: 'zap', name: 'Zap Sprinkles', icon: '⚡', free: false, cost: 2500,
    evo: { name: 'Rainbow Storm', icon: '🌈', with: 'clover' },
    levels: [
      { dmg: 12, cd: 1.6, chain: 3, strikes: 1 },
      { dmg: 14, cd: 1.6, chain: 4, strikes: 1 },
      { dmg: 14, cd: 1.5, chain: 4, strikes: 2 },
      { dmg: 17, cd: 1.5, chain: 5, strikes: 2 },
      { dmg: 17, cd: 1.4, chain: 5, strikes: 3 },
      { dmg: 22, cd: 1.2, chain: 7, strikes: 3 },
      { dmg: 30, cd: 0.95, chain: 10, strikes: 5 },
    ],
  },
};

export const MAX_WEAPON_LEVEL = 6;
export const EVO_LEVEL = 7;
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
