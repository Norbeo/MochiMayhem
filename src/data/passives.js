// Passifs : 5 niveaux. `per` = bonus par niveau appliqué sur la stat correspondante.
export const PASSIVE_ORDER = ['heart', 'sneaker', 'magnet', 'power', 'quick', 'bubble', 'regen', 'wisdom', 'clover'];
export const MAX_PASSIVE_LEVEL = 5;
export const MAX_PASSIVE_SLOTS = 4;

export const PASSIVES = {
  heart: { id: 'heart', name: 'Heart Candy', icon: '💖', stat: 'hp', per: 0.2, fmt: 'pct' },
  sneaker: { id: 'sneaker', name: 'Sneaker', icon: '👟', stat: 'speed', per: 0.08, fmt: 'pct' },
  magnet: { id: 'magnet', name: 'Magnet Pop', icon: '🧲', stat: 'magnet', per: 0.3, fmt: 'pct' },
  power: { id: 'power', name: 'Power Pop', icon: '🍭', stat: 'dmg', per: 0.1, fmt: 'pct' },
  quick: { id: 'quick', name: 'Quick Tick', icon: '⏱️', stat: 'cd', per: 0.07, fmt: 'pct' },
  bubble: { id: 'bubble', name: 'Big Bubble', icon: '🫧', stat: 'area', per: 0.1, fmt: 'pct' },
  regen: { id: 'regen', name: 'Mint Regen', icon: '🌿', stat: 'regen', per: 0.6, fmt: 'hps' },
  wisdom: { id: 'wisdom', name: 'Wisdom Cookie', icon: '🍪', stat: 'xp', per: 0.12, fmt: 'pct' },
  clover: { id: 'clover', name: 'Lucky Clover', icon: '🍀', stat: 'crit', per: 0.06, fmt: 'pct' },
};
