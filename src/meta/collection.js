// Album de créatures, compagnons, tenues et traînées.
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { PETS, PET_ORDER, PET_NEED, SKINS, SKIN_COST, SKIN_LEVEL, TRAILS } from '../data/cosmetics.js';
import { heroProgress } from './heroLevels.js';

// paliers de l'album : nombre de victoires et récompense
const STEPS = [[50, 15], [500, 50], [3000, 200]];
const BOSS_STEPS = [[1, 20], [5, 70], [20, 250]];
export const ALBUM = [...Object.keys(ENEMIES).filter((id) => id !== 'jellyMini'), ...Object.keys(BOSSES)];

export function albumState(save, id) {
  const steps = BOSSES[id] ? BOSS_STEPS : STEPS;
  const n = save.killsBy[id] || 0;
  const got = save.album[id] || 0;
  const next = steps[got];
  return { n, got, max: steps.length, need: next?.[0], reward: next?.[1], ready: !!next && n >= next[0] };
}
export const albumReady = (save) => ALBUM.filter((id) => albumState(save, id).ready).length;

export function claimAlbum(save, id) {
  const st = albumState(save, id);
  if (!st.ready) return 0;
  save.album[id] = st.got + 1;
  save.coins += st.reward;
  return st.reward;
}

export const ownsPet = (save, id) => (save.killsBy[id] || 0) >= PET_NEED;
export const activePet = (save) => (save.selPet && ownsPet(save, save.selPet) ? save.selPet : null);
export function addPet(save, bonus) {
  const id = activePet(save);
  if (id) for (const k in PETS[id].bonus) bonus[k] = (bonus[k] || 0) + PETS[id].bonus[k];
  return bonus;
}

/** Ajoute les victoires d'une partie. Retourne les compagnons qui viennent de rejoindre le joueur. */
export function addKills(save, killsBy) {
  const before = PET_ORDER.filter((id) => ownsPet(save, id));
  for (const id in killsBy) save.killsBy[id] = (save.killsBy[id] || 0) + killsBy[id];
  const fresh = PET_ORDER.filter((id) => ownsPet(save, id) && !before.includes(id));
  if (fresh.length && !activePet(save)) save.selPet = fresh[0]; // le premier compagnon suit tout de suite
  return fresh;
}

export const skinReady = (save, hero) => heroProgress(save, hero).level >= SKIN_LEVEL;
export function buySkin(save, hero) {
  if (save.skins.includes(hero) || !skinReady(save, hero) || save.coins < SKIN_COST) return false;
  save.coins -= SKIN_COST;
  save.skins.push(hero);
  save.wear[hero] = true;
  return true;
}
/** Nom de l'illustration du héros, avec sa tenue si elle est portée. */
export const heroLook = (save, hero) => (save.wear[hero] && SKINS.includes(hero) && save.skins.includes(hero) ? `${hero}_skin` : hero);

export function ownsTrail(save, id) {
  const [cur, need] = TRAILS[id].prog(save);
  return cur >= need;
}
export const activeTrail = (save) => (save.selTrail && TRAILS[save.selTrail] && ownsTrail(save, save.selTrail) ? save.selTrail : null);
