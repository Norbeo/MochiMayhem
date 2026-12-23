// Prépare les illustrations pour le canvas : chaque image est réduite une seule fois à sa taille de jeu.
import { image } from '../art.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { STAGE_ORDER } from '../data/stages.js';

const SC = 3; // pixels par unité de jeu (net jusqu'aux écrans haute densité)
export const OL = '#4a2c5a';

/** Taille à l'écran par rapport au rayon de collision (1 par défaut) : ailes et silhouettes fines. */
const SIZE = { bat: 1.3, emberBat: 1.35, pickleton: 1.15, sauce: 1.15, ginger: 1.1, jellyMini: 0.95, ember: 1.2 };

/** Taille (plus grand côté) des 8 décors de chaque monde, dans l'ordre des planches. */
const DECO = {
  meadow: [72, 56, 40, 44, 42, 54, 46, 34],
  cave: [66, 54, 50, 48, 48, 52, 34, 64],
  frosty: [70, 52, 40, 48, 36, 50, 52, 46],
  volcano: [58, 48, 54, 66, 52, 54, 42, 60],
};
const FLAT = { cave2: 1, volcano2: 1 }; // flaques posées au sol

/** Point d'ancrage des tirs qui ont une traînée : centre du projectile, en fraction de la largeur. */
const HEAD = { star: 0.63, star_evo: 0.53, pearl: 0.63, pearl_evo: 0.66, leaf: 0.6, leaf_evo: 0.55, bomb_evo: 0.66, spit: 0.68, arrow: 0.8, arrow_evo: 0.75 };

function bake(img, k) {
  const c = document.createElement('canvas');
  const w = img.naturalWidth * k;
  const h = img.naturalHeight * k;
  c.width = Math.max(1, Math.round(w * SC));
  c.height = Math.max(1, Math.round(h * SC));
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, 0, 0, c.width, c.height);
  return { c, w, h, white: null };
}

/** size = plus grand côté, en unités de jeu. */
const fit = (name, size) => {
  const img = image(name);
  return bake(img, size / Math.max(img.naturalWidth, img.naturalHeight));
};

export function buildSprites() {
  const S = { enemy: {}, boss: {}, shot: {}, item: {}, deco: {} };
  for (const id in ENEMIES) S.enemy[id] = fit(`enemy/${id}`, ENEMIES[id].r * 3.2 * (SIZE[id] || 1));
  for (const id in BOSSES) {
    // même échelle pour les deux poses : le boss ne change pas de taille quand il attaque
    const img = image(`boss/${id}`);
    const k = (BOSSES[id].r * 3) / img.naturalHeight;
    S.boss[id] = { idle: bake(img, k), atk: bake(image(`boss/${id}_atk`), k) };
  }
  const shots = { star: 30, star_evo: 42, pearl: 31, pearl_evo: 38, leaf: 32, leaf_evo: 46, bomb: 32, bomb_evo: 46, spit: 27, slash: 80, boom: 100, bolt: 60, arrow: 44, arrow_evo: 54, skewer: 100, skewer_evo: 100 };
  for (const id in shots) S.shot[id] = Object.assign(fit(`shot/${id}`, shots[id]), { head: HEAD[id] || 0.5 });
  const items = { gem0: 17, gem1: 20, gem2: 20, coin: 19, heart: 26, magnet: 28, chest: 40 };
  for (const id in items) S.item[id] = fit(`item/${id}`, items[id]);
  for (const st of STAGE_ORDER) S.deco[st] = DECO[st].map((size, i) => Object.assign(fit(`deco/${st}${i}`, size), { flat: !!FLAT[st + i] }));
  return S;
}

/** Silhouette blanche d'un sprite, pour l'éclair d'impact. */
export function whiteOf(sp) {
  if (sp.white) return sp.white;
  const c = document.createElement('canvas');
  c.width = sp.c.width;
  c.height = sp.c.height;
  const x = c.getContext('2d');
  x.drawImage(sp.c, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = '#fff';
  x.fillRect(0, 0, c.width, c.height);
  sp.white = c;
  return c;
}
