// Héros jouables, chacun avec son arme exclusive (`start`). `trait` = bonus de stats permanent propre au héros.
export const HERO_ORDER = ['mochi', 'boba', 'pudding', 'matcha', 'macaron', 'cocoa', 'dango', 'sundae'];

export const HEROES = {
  mochi: { id: 'mochi', name: 'Mochi', start: 'wand', cost: 0, trait: { xp: 0.1 }, share: { xp: 0.05 }, traitKey: 'trait.xp', traitVal: '+10%' },
  boba: { id: 'boba', name: 'Boba', start: 'orbit', startLevel: 3, cost: 400, trait: { speed: 0.12 }, share: { speed: 0.04 }, traitKey: 'trait.speed', traitVal: '+12%' },
  pudding: { id: 'pudding', name: 'Pudding', start: 'slash', startLevel: 3, cost: 1000, trait: { hp: 0.25 }, share: { hp: 0.08 }, traitKey: 'trait.hp', traitVal: '+25%' },
  matcha: { id: 'matcha', name: 'Matcha', start: 'leaf', startLevel: 2, cost: 1900, trait: { area: 0.15 }, share: { area: 0.05 }, traitKey: 'trait.area', traitVal: '+15%' },
  macaron: { id: 'macaron', name: 'Macaron', start: 'bow', startLevel: 2, cost: 3000, trait: { crit: 0.15 }, share: { crit: 0.04 }, traitKey: 'trait.crit', traitVal: '+15%' },
  cocoa: { id: 'cocoa', name: 'Cocoa', start: 'bomb', startLevel: 2, cost: 4200, trait: { dmg: 0.15 }, share: { dmg: 0.06 }, traitKey: 'trait.dmg', traitVal: '+15%' },
  dango: { id: 'dango', name: 'Dango', start: 'spear', startLevel: 3, cost: 5600, trait: { cd: 0.12 }, share: { cd: 0.04 }, traitKey: 'trait.cd', traitVal: '-12%' },
  sundae: { id: 'sundae', name: 'Sundae', start: 'zap', startLevel: 2, cost: 7500, trait: { regen: 1.2 }, share: { regen: 0.5 }, traitKey: 'trait.regen', traitVal: '+1.2/s' },
};

/** Le héros à qui appartient une arme. */
export const weaponOwner = (weapon) => HERO_ORDER.find((id) => HEROES[id].start === weapon);

export const HERO_BASE = { hp: 100, speed: 108, magnet: 52, regen: 0.4, crit: 0.05 };
