// Héros jouables. `trait` = bonus de stats permanent propre au héros.
export const HERO_ORDER = ['mochi', 'boba', 'pudding', 'matcha', 'cocoa'];

export const HEROES = {
  mochi: { id: 'mochi', name: 'Mochi', start: 'wand', cost: 0, trait: { xp: 0.1 }, traitKey: 'trait.xp', traitVal: '+10%' },
  boba: { id: 'boba', name: 'Boba', start: 'orbit', startLevel: 2, cost: 800, trait: { speed: 0.12 }, traitKey: 'trait.speed', traitVal: '+12%' },
  pudding: { id: 'pudding', name: 'Pudding', start: 'slash', startLevel: 2, cost: 2200, trait: { hp: 0.25 }, traitKey: 'trait.hp', traitVal: '+25%' },
  matcha: { id: 'matcha', name: 'Matcha', start: 'leaf', cost: 4500, trait: { area: 0.15 }, traitKey: 'trait.area', traitVal: '+15%' },
  cocoa: { id: 'cocoa', name: 'Cocoa', start: 'bomb', cost: 8000, trait: { dmg: 0.15 }, traitKey: 'trait.dmg', traitVal: '+15%' },
};

export const HERO_BASE = { hp: 100, speed: 108, magnet: 52, regen: 0.4, crit: 0.05 };
