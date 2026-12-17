// Améliorations permanentes achetées avec des pièces. `per` = bonus par niveau, max 10 niveaux.
export const META_ORDER = ['vitality', 'strength', 'swiftness', 'haste', 'magnet', 'wisdom', 'greed', 'luck'];
export const META_MAX = 10;

export const META_UPGRADES = {
  vitality: { id: 'vitality', icon: '❤️', stat: 'hp', per: 0.04, base: 80, growth: 1.42, fmt: 'pct' },
  strength: { id: 'strength', icon: '💪', stat: 'dmg', per: 0.03, base: 100, growth: 1.45, fmt: 'pct' },
  swiftness: { id: 'swiftness', icon: '👟', stat: 'speed', per: 0.02, base: 90, growth: 1.4, fmt: 'pct' },
  haste: { id: 'haste', icon: '⏩', stat: 'cd', per: 0.015, base: 140, growth: 1.5, fmt: 'pct' },
  magnet: { id: 'magnet', icon: '🧲', stat: 'magnet', per: 0.08, base: 60, growth: 1.35, fmt: 'pct' },
  wisdom: { id: 'wisdom', icon: '📚', stat: 'xp', per: 0.03, base: 120, growth: 1.45, fmt: 'pct' },
  greed: { id: 'greed', icon: '💰', stat: 'coins', per: 0.05, base: 150, growth: 1.5, fmt: 'pct' },
  luck: { id: 'luck', icon: '🎲', stat: 'crit', per: 0.01, base: 130, growth: 1.45, fmt: 'pct' },
};

export function metaCost(id, level) {
  const u = META_UPGRADES[id];
  return Math.round((u.base * Math.pow(u.growth, level)) / 5) * 5;
}
