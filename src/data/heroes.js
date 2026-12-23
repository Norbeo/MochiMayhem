// Héros jouables, chacun avec son arme exclusive (`start`). `trait` = bonus de stats permanent propre au héros.
export const HERO_ORDER = ['mochi', 'boba', 'pudding', 'matcha', 'macaron', 'cocoa', 'dango', 'sundae'];

export const HEROES = {
  mochi: { id: 'mochi', name: 'Mochi', start: 'wand', cost: 0, trait: { xp: 0.1 }, traitKey: 'trait.xp', traitVal: '+10%' },
  boba: { id: 'boba', name: 'Boba', start: 'orbit', startLevel: 3, cost: 400, trait: { speed: 0.12 }, traitKey: 'trait.speed', traitVal: '+12%' },
  pudding: { id: 'pudding', name: 'Pudding', start: 'slash', startLevel: 3, cost: 1400, trait: { hp: 0.25 }, traitKey: 'trait.hp', traitVal: '+25%' },
  matcha: { id: 'matcha', name: 'Matcha', start: 'leaf', startLevel: 2, cost: 3200, trait: { area: 0.15 }, traitKey: 'trait.area', traitVal: '+15%' },
  macaron: { id: 'macaron', name: 'Macaron', start: 'bow', startLevel: 2, cost: 5500, trait: { crit: 0.15 }, traitKey: 'trait.crit', traitVal: '+15%' },
  cocoa: { id: 'cocoa', name: 'Cocoa', start: 'bomb', startLevel: 2, cost: 8000, trait: { dmg: 0.15 }, traitKey: 'trait.dmg', traitVal: '+15%' },
  dango: { id: 'dango', name: 'Dango', start: 'spear', startLevel: 3, cost: 11000, trait: { cd: 0.12 }, traitKey: 'trait.cd', traitVal: '-12%' },
  sundae: { id: 'sundae', name: 'Sundae', start: 'zap', startLevel: 2, cost: 15000, trait: { regen: 1.2 }, traitKey: 'trait.regen', traitVal: '+1.2/s' },
};

/** Le héros à qui appartient une arme. */
export const weaponOwner = (weapon) => HERO_ORDER.find((id) => HEROES[id].start === weapon);

export const HERO_BASE = { hp: 100, speed: 108, magnet: 52, regen: 0.4, crit: 0.05 };
