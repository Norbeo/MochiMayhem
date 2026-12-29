// Collections : compagnons (bébés des boss), tenues des héros et traînées.

/** Un compagnon rejoint le joueur après `NEED` victoires contre son boss. Il ramasse les gemmes et donne un petit bonus quand il est choisi. */
export const PET_NEED = 3;
export const PETS = {
  lemonKing: { name: 'Zesty', bonus: { coins: 0.12 } },
  broccoliTitan: { name: 'Sprout', bonus: { hp: 0.08 } },
  queenCupcake: { name: 'Frosting', bonus: { regen: 0.5 } },
  pickleBaron: { name: 'Crunch', bonus: { dmg: 0.06 } },
  jellyKing: { name: 'Wobble', bonus: { magnet: 0.25 } },
  gumdropGiant: { name: 'Sugar', bonus: { area: 0.06 } },
  chiliDragon: { name: 'Spicy', bonus: { crit: 0.05 } },
  caramelGolem: { name: 'Toffee', bonus: { cd: 0.05 } },
};
export const PET_ORDER = Object.keys(PETS);

/** Tenue alternative : une par héros, purement visuelle. */
export const SKINS = ['mochi', 'boba', 'pudding', 'matcha', 'macaron', 'cocoa', 'dango', 'sundae']; // héros dont la tenue est dessinée (public/art/hero/<héros>_skin.webp)
export const SKIN_LEVEL = 3;
export const SKIN_COST = 1500;

/** Traînées laissées derrière le héros. `prog` retourne [actuel, objectif]. */
export const TRAILS = {
  hearts: { art: 'item/heart', r: 7, prog: (s) => [Math.max(0, ...Object.values(s.stages).map((x) => x.wins)), 3] },
  coins: { art: 'item/coin', r: 6, prog: (s) => [s.stats.coinsEarned, 5000] },
  gems: { art: 'item/gem0', r: 6, prog: (s) => [Object.values(s.stages).reduce((n, x) => n + x.tier, 0), 5] },
  leaves: { art: 'shot/leaf', r: 8, prog: (s) => [Math.max(...Object.values(s.stages).map((x) => x.endless)), 420] },
  stars: { art: 'shot/star', r: 8, prog: (s) => [s.stats.challenges || 0, 3] },
  rainbow: { art: 'shot/star_evo', r: 10, prog: (s) => [Object.values(s.stages).reduce((n, x) => n + x.tier, 0), 12] },
};
export const TRAIL_ORDER = Object.keys(TRAILS);
