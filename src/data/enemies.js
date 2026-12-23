// Ennemis. Valeurs de base avant mise à l'échelle par le temps et le niveau.
// beh : chase | zigzag | ranged | charge | fly | split (moteur). gait : walk | hop | roll | fly (animation). tint : couleur des éclats.
export const ENEMIES = {
  gumdrop: { id: 'gumdrop', name: 'Gumdrop', hp: 8, speed: 40, dmg: 6, r: 10, xp: 1, beh: 'chase', gait: 'hop', tint: '#ff7aa8' },
  lemonlet: { id: 'lemonlet', name: 'Lemonlet', hp: 6, speed: 64, dmg: 5, r: 9, xp: 1, beh: 'zigzag', gait: 'walk', tint: '#ffe14d' },
  pickleton: { id: 'pickleton', name: 'Pickleton', hp: 30, speed: 30, dmg: 10, r: 13, xp: 3, beh: 'chase', gait: 'walk', tint: '#7cc04a' },
  brocco: { id: 'brocco', name: 'Brocco', hp: 46, speed: 36, dmg: 12, r: 14, xp: 4, beh: 'chase', gait: 'walk', tint: '#55b850' },
  cupcake: { id: 'cupcake', name: 'Cupcake Spitter', hp: 14, speed: 36, dmg: 6, r: 11, xp: 2, beh: 'ranged', shot: 8, gait: 'walk', tint: '#c08cff' },
  bat: { id: 'bat', name: 'Sour Bat', hp: 9, speed: 88, dmg: 7, r: 9, xp: 2, beh: 'fly', gait: 'fly', tint: '#a274ff' },
  jelly: { id: 'jelly', name: 'Jelly Splitter', hp: 22, speed: 42, dmg: 8, r: 12, xp: 2, beh: 'split', gait: 'hop', tint: '#5ab9ff' },
  jellyMini: { id: 'jellyMini', name: 'Jelly Bit', hp: 8, speed: 54, dmg: 5, r: 8, xp: 1, beh: 'chase', gait: 'hop', tint: '#5ab9ff' },
  donut: { id: 'donut', name: 'Donut Roller', hp: 26, speed: 42, dmg: 11, r: 12, xp: 3, beh: 'charge', gait: 'roll', tint: '#f0a050' },
  // Monde 4 : Volcan Caramel
  chili: { id: 'chili', name: 'Chili Hothead', hp: 18, speed: 48, dmg: 8, r: 11, xp: 2, beh: 'chase', gait: 'walk', tint: '#ff4a3a' },
  ember: { id: 'ember', name: 'Emberling', hp: 11, speed: 70, dmg: 7, r: 9, xp: 1, beh: 'zigzag', gait: 'hop', tint: '#ffa53a' },
  walnut: { id: 'walnut', name: 'Walnut Bandit', hp: 58, speed: 32, dmg: 13, r: 14, xp: 4, beh: 'chase', gait: 'walk', tint: '#b9824c' },
  sauce: { id: 'sauce', name: 'Hot Sauce', hp: 22, speed: 36, dmg: 8, r: 11, xp: 3, beh: 'ranged', shot: 9, gait: 'hop', tint: '#ff4a3a' },
  ginger: { id: 'ginger', name: 'Ginger Brute', hp: 34, speed: 42, dmg: 12, r: 13, xp: 3, beh: 'charge', gait: 'walk', tint: '#e0b070' },
  emberBat: { id: 'emberBat', name: 'Ember Bat', hp: 13, speed: 92, dmg: 8, r: 9, xp: 2, beh: 'fly', gait: 'fly', tint: '#ff6a2a' },
};

// Boss : deux images chacun (normale et attaque). `patterns` = capacités ; la première est son attaque signature.
export const BOSSES = {
  lemonKing: { id: 'lemonKing', name: 'Lemon King', r: 34, speed: 34, dmg: 16, patterns: ['lemonRain', 'dash'], tint: '#ffe14d' },
  broccoliTitan: { id: 'broccoliTitan', name: 'Broccoli Titan', r: 40, speed: 28, dmg: 20, patterns: ['roots', 'summon'], tint: '#55b850' },
  queenCupcake: { id: 'queenCupcake', name: 'Queen Cupcake', r: 38, speed: 26, dmg: 18, patterns: ['gapRing', 'spiral'], tint: '#e08cff' },
  pickleBaron: { id: 'pickleBaron', name: 'Pickle Baron', r: 38, speed: 30, dmg: 20, patterns: ['tripleDash', 'summon'], tint: '#7cc04a' },
  jellyKing: { id: 'jellyKing', name: 'Jelly King', r: 42, speed: 28, dmg: 18, patterns: ['leap', 'ring'], tint: '#5ab9ff' },
  gumdropGiant: { id: 'gumdropGiant', name: 'Gumdrop Giant', r: 46, speed: 26, dmg: 24, patterns: ['encircle', 'slam'], tint: '#ff4a5a' },
  chiliDragon: { id: 'chiliDragon', name: 'Chili Dragon', r: 42, speed: 32, dmg: 22, patterns: ['breath', 'dash'], tint: '#ff4a3a' },
  caramelGolem: { id: 'caramelGolem', name: 'Caramel Golem', r: 48, speed: 25, dmg: 26, patterns: ['lava', 'slam', 'ring'], tint: '#ffa53a' },
};
