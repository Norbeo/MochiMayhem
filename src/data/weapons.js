// Armes : 6 niveaux + 1 évolution (niveau 7), débloquée en partie si l'arme est au niveau 6
// et que le passif `evo.with` est possédé. Les valeurs sont des bases avant multiplicateurs (dégâts, recharge, zone).
// Chaque arme appartient à un seul héros (HEROES[..].start) : acheter le héros la débloque pour toutes les parties.
export const WEAPON_ORDER = ['wand', 'orbit', 'slash', 'leaf', 'bow', 'bomb', 'spear', 'zap'];

export const WEAPONS = {
  wand: {
    id: 'wand', name: 'Sparkle Wand',
    evo: { name: 'Starfall Wand', with: 'quick' },
    levels: [
      { dmg: 9, cd: 0.8, count: 1, pierce: 0 },
      { dmg: 10, cd: 0.78, count: 2, pierce: 0 },
      { dmg: 11, cd: 0.74, count: 2, pierce: 1 },
      { dmg: 13, cd: 0.72, count: 3, pierce: 1 },
      { dmg: 14, cd: 0.68, count: 3, pierce: 1 },
      { dmg: 17, cd: 0.62, count: 4, pierce: 2 },
      { dmg: 22, cd: 0.5, count: 6, pierce: 3 },
    ],
  },
  orbit: {
    id: 'orbit', name: 'Pearl Orbit',
    evo: { name: 'Galaxy Pearls', with: 'bubble' },
    levels: [
      { dmg: 13, count: 2, radius: 69, spin: 3.6 },
      { dmg: 15, count: 3, radius: 74, spin: 3.8 },
      { dmg: 18, count: 4, radius: 81, spin: 4 },
      { dmg: 22, count: 5, radius: 87, spin: 4.2 },
      { dmg: 26, count: 6, radius: 93, spin: 4.5 },
      { dmg: 32, count: 7, radius: 102, spin: 4.7 },
      { dmg: 44, count: 9, radius: 120, spin: 5.2 },
    ],
  },
  slash: {
    id: 'slash', name: 'Sugar Slash',
    evo: { name: 'Candy Cyclone', with: 'power' },
    levels: [
      { dmg: 21, cd: 1.05, range: 85, arc: 2.2, double: 0 },
      { dmg: 25, cd: 1, range: 93, arc: 2.3, double: 0 },
      { dmg: 29, cd: 1, range: 99, arc: 2.4, double: 1 },
      { dmg: 35, cd: 0.93, range: 105, arc: 2.5, double: 1 },
      { dmg: 42, cd: 0.85, range: 113, arc: 2.6, double: 1 },
      { dmg: 53, cd: 0.76, range: 124, arc: 2.8, double: 1 },
      { dmg: 72, cd: 0.6, range: 144, arc: 3.3, double: 1 },
    ],
  },
  leaf: {
    id: 'leaf', name: 'Leaf Boomerang',
    evo: { name: 'Jade Tempest', with: 'sneaker' },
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
  bow: {
    id: 'bow', name: 'Berry Bow',
    evo: { name: 'Sunburst Volley', with: 'wisdom' },
    levels: [
      { dmg: 15, cd: 1.2, count: 1, dist: 290 },
      { dmg: 18, cd: 1.15, count: 1, dist: 300 },
      { dmg: 18, cd: 1.15, count: 2, dist: 305 },
      { dmg: 21, cd: 1.08, count: 2, dist: 315 },
      { dmg: 22, cd: 1.02, count: 3, dist: 325 },
      { dmg: 27, cd: 0.94, count: 3, dist: 340 },
      { dmg: 34, cd: 0.78, count: 5, dist: 380 },
    ],
  },
  bomb: {
    id: 'bomb', name: 'Cocoa Bomb',
    evo: { name: 'Choco Meteor', with: 'heart' },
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
  spear: {
    id: 'spear', name: 'Dango Spear',
    evo: { name: 'Festival Spear', with: 'regen' },
    levels: [
      { dmg: 13, cd: 1.05, range: 88, strikes: 1 },
      { dmg: 14, cd: 1, range: 92, strikes: 2 },
      { dmg: 16, cd: 0.96, range: 96, strikes: 2 },
      { dmg: 17, cd: 0.94, range: 101, strikes: 3 },
      { dmg: 20, cd: 0.9, range: 106, strikes: 3 },
      { dmg: 24, cd: 0.84, range: 113, strikes: 4 },
      { dmg: 31, cd: 0.72, range: 130, strikes: 6 },
    ],
  },
  zap: {
    id: 'zap', name: 'Zap Sprinkles',
    evo: { name: 'Rainbow Storm', with: 'clover' },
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
export const EVO_TIME = 105; // les évolutions arrivent à partir du premier boss (secondes)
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
