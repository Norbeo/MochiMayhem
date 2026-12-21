// Illustrations optionnelles (Canva) : si public/art/<nom>.png existe, il est utilisé ; sinon dessin procédural.
import { app } from './app.js';
import { heroPortraitURL } from './render/sprites.js';

const BASE = import.meta.env.BASE_URL || './';
const NAMES = ['title', 'hero_mochi', 'hero_boba', 'hero_pudding', 'hero_matcha', 'hero_cocoa',
  'boss_lemonKing', 'boss_broccoliTitan', 'boss_queenCupcake', 'boss_pickleBaron', 'boss_jellyKing', 'boss_gumdropGiant',
  'stage_meadow', 'stage_cave', 'stage_frosty'];
const found = {};
const procedural = {};

export function preloadArt() {
  return Promise.all(NAMES.map((n) => new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      // Vérifie que le serveur n'a pas renvoyé une page HTML de repli (naturalWidth > 0 suffit pour une vraie image).
      found[n] = `${BASE}art/${n}.png`;
      res();
    };
    img.onerror = () => res();
    img.src = `${BASE}art/${n}.png`;
  })));
}

/** Image d'un boss : illustration si elle existe, sinon sprite du jeu. */
export function bossImage(id) {
  const k = `boss_${id}`;
  if (found[k]) return found[k];
  if (!procedural[k]) procedural[k] = app.sprites.boss[id].c.toDataURL();
  return procedural[k];
}

export const artURL = (name) => found[name] || null;

export function heroImage(id) {
  if (found[`hero_${id}`]) return found[`hero_${id}`];
  if (!procedural[id]) procedural[id] = heroPortraitURL(app.sprites, id);
  return procedural[id];
}
