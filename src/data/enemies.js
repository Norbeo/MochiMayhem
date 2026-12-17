// Ennemis. Valeurs de base avant mise à l'échelle par le temps et le niveau.
// beh : chase | zigzag | ranged | charge | fly | split
export const ENEMIES = {
  gumdrop: { id: 'gumdrop', name: 'Gumdrop', hp: 8, speed: 40, dmg: 6, r: 10, xp: 1, beh: 'chase' },
  lemonlet: { id: 'lemonlet', name: 'Lemonlet', hp: 6, speed: 64, dmg: 5, r: 9, xp: 1, beh: 'zigzag' },
  pickleton: { id: 'pickleton', name: 'Pickleton', hp: 30, speed: 30, dmg: 10, r: 13, xp: 3, beh: 'chase' },
  brocco: { id: 'brocco', name: 'Brocco', hp: 46, speed: 36, dmg: 12, r: 14, xp: 4, beh: 'chase' },
  cupcake: { id: 'cupcake', name: 'Cupcake Spitter', hp: 14, speed: 36, dmg: 6, r: 11, xp: 2, beh: 'ranged', shot: 8 },
  bat: { id: 'bat', name: 'Sour Bat', hp: 9, speed: 88, dmg: 7, r: 9, xp: 2, beh: 'fly' },
  jelly: { id: 'jelly', name: 'Jelly Splitter', hp: 22, speed: 42, dmg: 8, r: 12, xp: 2, beh: 'split' },
  jellyMini: { id: 'jellyMini', name: 'Jelly Bit', hp: 8, speed: 54, dmg: 5, r: 8, xp: 1, beh: 'chase', sprite: 'jelly' },
  donut: { id: 'donut', name: 'Donut Roller', hp: 26, speed: 42, dmg: 11, r: 12, xp: 3, beh: 'charge' },
};

// Boss : `base` = sprite de l'ennemi dont ils sont la version géante. `patterns` = capacités.
export const BOSSES = {
  lemonKing: { id: 'lemonKing', name: 'Lemon King', base: 'lemonlet', r: 34, speed: 34, dmg: 16, patterns: ['dash', 'ring'] },
  broccoliTitan: { id: 'broccoliTitan', name: 'Broccoli Titan', base: 'brocco', r: 40, speed: 28, dmg: 20, patterns: ['slam', 'summon'] },
  queenCupcake: { id: 'queenCupcake', name: 'Queen Cupcake', base: 'cupcake', r: 38, speed: 26, dmg: 18, patterns: ['spiral', 'ring'] },
  pickleBaron: { id: 'pickleBaron', name: 'Pickle Baron', base: 'pickleton', r: 38, speed: 30, dmg: 20, patterns: ['dash', 'summon'] },
  jellyKing: { id: 'jellyKing', name: 'Jelly King', base: 'jelly', r: 42, speed: 28, dmg: 18, patterns: ['summon', 'slam'] },
  gumdropGiant: { id: 'gumdropGiant', name: 'Gumdrop Giant', base: 'gumdrop', r: 46, speed: 26, dmg: 24, patterns: ['ring', 'slam'] },
};
