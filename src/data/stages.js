// Niveaux : palette, difficulté, vagues (pools pondérés par palier de temps), évènements et boss.
export const STAGE_ORDER = ['meadow', 'cave', 'frosty', 'volcano'];

// Difficultés d'un monde : chaque niveau gagné rapporte une gemme et une prime unique, et ouvre le suivant.
export const TIERS = [
  { hp: 1, dmg: 1, coin: 1, bonus: 100 },
  { hp: 1.55, dmg: 1.3, coin: 1.5, bonus: 300 },
  { hp: 2.15, dmg: 1.6, coin: 2.2, bonus: 700 },
];

export const STAGES = {
  meadow: {
    id: 'meadow', name: 'Candy Meadow',
    base: '#c9f2c7',
    dens0: 5, densK: 0.42, cap: 220,
    hpK: 1.75, dmgK: 0.9, speedK: 0.25, xpMult: 1, coinMult: 1,
    pools: [
      { from: 0, w: { gumdrop: 10 } },
      { from: 25, w: { gumdrop: 8, lemonlet: 4 } },
      { from: 65, w: { gumdrop: 6, lemonlet: 5, pickleton: 2 } },
      { from: 105, w: { gumdrop: 5, lemonlet: 4, pickleton: 2, cupcake: 2, bat: 2 } },
      { from: 150, w: { gumdrop: 4, lemonlet: 4, pickleton: 3, cupcake: 3, bat: 3, jelly: 2 } },
      { from: 210, w: { gumdrop: 3, lemonlet: 3, pickleton: 3, cupcake: 3, bat: 3, jelly: 3, donut: 3, brocco: 2 } },
    ],
    events: [
      { t: 55, type: 'swarm', enemy: 'lemonlet', count: 18 },
      { t: 80, type: 'elite', enemy: 'pickleton' },
      { t: 125, type: 'swarm', enemy: 'bat', count: 16 },
      { t: 165, type: 'elite', enemy: 'brocco' },
      { t: 225, type: 'swarm', enemy: 'gumdrop', count: 30 },
      { t: 245, type: 'elite', enemy: 'donut' },
    ],
    bosses: [
      { t: 105, id: 'lemonKing', hp: 650 },
      { t: 195, id: 'broccoliTitan', hp: 1500 },
      { t: 285, id: 'queenCupcake', hp: 3000, final: true },
    ],
  },
  cave: {
    id: 'cave', name: 'Choco Cave',
    base: '#d9b99a',
    dens0: 8, densK: 0.55, cap: 235,
    hpK: 2.6, dmgK: 1.3, speedK: 0.3, xpMult: 1.12, coinMult: 1.4,
    pools: [
      { from: 0, w: { gumdrop: 6, lemonlet: 4, pickleton: 3 } },
      { from: 30, w: { gumdrop: 4, lemonlet: 4, pickleton: 3, bat: 3, cupcake: 2 } },
      { from: 80, w: { gumdrop: 3, lemonlet: 3, pickleton: 3, bat: 3, cupcake: 3, donut: 3, jelly: 2 } },
      { from: 150, w: { lemonlet: 3, pickleton: 3, bat: 3, cupcake: 3, donut: 3, jelly: 3, brocco: 3 } },
    ],
    events: [
      { t: 45, type: 'swarm', enemy: 'bat', count: 20 },
      { t: 75, type: 'elite', enemy: 'brocco' },
      { t: 120, type: 'swarm', enemy: 'lemonlet', count: 26 },
      { t: 160, type: 'elite', enemy: 'donut' },
      { t: 215, type: 'swarm', enemy: 'jelly', count: 14 },
      { t: 240, type: 'elite', enemy: 'brocco' },
    ],
    bosses: [
      { t: 105, id: 'pickleBaron', hp: 1100 },
      { t: 195, id: 'jellyKing', hp: 2400 },
      { t: 285, id: 'gumdropGiant', hp: 4800, final: true },
    ],
  },
  frosty: {
    id: 'frosty', name: 'Frosty Fizz',
    base: '#d6ecff',
    dens0: 7, densK: 0.62, cap: 250,
    hpK: 2.45, dmgK: 1.05, speedK: 0.35, xpMult: 1.2, coinMult: 1.9,
    pools: [
      { from: 0, w: { lemonlet: 5, bat: 4, cupcake: 3, pickleton: 3 } },
      { from: 40, w: { lemonlet: 3, bat: 4, cupcake: 3, pickleton: 3, donut: 3, jelly: 3 } },
      { from: 110, w: { lemonlet: 3, bat: 4, cupcake: 3, pickleton: 3, donut: 3, jelly: 3 } },
      { from: 175, w: { bat: 4, cupcake: 4, pickleton: 3, donut: 4, jelly: 3, brocco: 4 } },
    ],
    events: [
      { t: 40, type: 'swarm', enemy: 'bat', count: 24 },
      { t: 70, type: 'elite', enemy: 'donut' },
      { t: 135, type: 'swarm', enemy: 'lemonlet', count: 26 },
      { t: 165, type: 'elite', enemy: 'brocco' },
      { t: 220, type: 'swarm', enemy: 'cupcake', count: 16 },
      { t: 250, type: 'elite', enemy: 'jelly' },
    ],
    bosses: [
      { t: 105, id: 'queenCupcake', hp: 1500 },
      { t: 195, id: 'lemonKing', hp: 3400 },
      { t: 285, id: 'broccoliTitan', hp: 6800, final: true },
    ],
  },
  volcano: {
    id: 'volcano', name: 'Caramel Volcano',
    base: '#b89a96',
    dens0: 11, densK: 0.7, cap: 260,
    hpK: 4.1, dmgK: 1.7, speedK: 0.35, xpMult: 1.2, coinMult: 2.5,
    pools: [
      { from: 0, w: { chili: 6, ember: 6 } },
      { from: 30, w: { chili: 5, ember: 5, emberBat: 3, walnut: 2 } },
      { from: 75, w: { chili: 4, ember: 4, emberBat: 4, walnut: 3, sauce: 3 } },
      { from: 130, w: { chili: 4, ember: 3, emberBat: 4, walnut: 4, sauce: 3, ginger: 4 } },
    ],
    events: [
      { t: 40, type: 'swarm', enemy: 'ember', count: 24 },
      { t: 70, type: 'elite', enemy: 'walnut' },
      { t: 125, type: 'swarm', enemy: 'emberBat', count: 24 },
      { t: 160, type: 'elite', enemy: 'ginger' },
      { t: 220, type: 'swarm', enemy: 'chili', count: 30 },
      { t: 250, type: 'elite', enemy: 'walnut' },
    ],
    bosses: [
      { t: 105, id: 'jellyKing', hp: 1900 },
      { t: 195, id: 'chiliDragon', hp: 4300 },
      { t: 285, id: 'caramelGolem', hp: 8600, final: true },
    ],
  },
};
