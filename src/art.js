// Illustrations du jeu : découpées depuis les planches Canva par scripts/art/build.py, rangées dans public/art.
import { ENEMIES, BOSSES } from './data/enemies.js';
import { SKINS } from './data/cosmetics.js';
import { HERO_ORDER } from './data/heroes.js';
import { STAGE_ORDER } from './data/stages.js';

const BASE = import.meta.env.BASE_URL || './';

/** Adresse d'une illustration, par exemple artURL('icon/ui_home'). */
export const artURL = (name) => `${BASE}art/${name}.webp`;

/** Balise <img> d'une icône, à insérer dans le texte de l'interface. */
export const ic = (name, cls = '') => `<img class="ic ${cls}" src="${artURL(name)}" alt="" draggable="false">`;
export const COIN = ic('item/coin');

export const heroImage = (id) => artURL(`hero/${id}`);
export const bossImage = (id) => artURL(`boss/${id}`);

const SHOTS = ['star', 'star_evo', 'pearl', 'pearl_evo', 'leaf', 'leaf_evo', 'bomb', 'bomb_evo', 'spit', 'slash', 'boom', 'bolt', 'arrow', 'arrow_evo', 'skewer', 'skewer_evo'];
const ITEMS = ['gem0', 'gem1', 'gem2', 'coin', 'heart', 'magnet', 'chest'];

/** Images dessinées dans le canvas (les icônes de menu sont chargées par le navigateur). */
const GAME_ART = [
  ...HERO_ORDER.map((id) => `hero/${id}`),
  ...SKINS.map((id) => `hero/${id}_skin`),
  ...Object.keys(BOSSES).map((id) => `pet/${id}`),
  ...Object.keys(ENEMIES).map((id) => `enemy/${id}`),
  ...Object.keys(BOSSES).flatMap((id) => [`boss/${id}`, `boss/${id}_atk`]),
  ...SHOTS.map((id) => `shot/${id}`),
  ...ITEMS.map((id) => `item/${id}`),
  ...STAGE_ORDER.flatMap((id) => [`ground_${id}`, ...Array.from({ length: 8 }, (_, i) => `deco/${id}${i}`)]),
  'menu',
];

const images = {};
export const image = (name) => images[name];

function load(name, retry = 2) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      images[name] = img;
      resolve();
    };
    img.onerror = () => (retry > 0 ? setTimeout(() => load(name, retry - 1).then(resolve, reject), 600) : reject(new Error(`image ${name}`)));
    img.src = artURL(name);
  });
}

/** Charge toutes les images du jeu. onProgress reçoit une valeur de 0 à 1. */
export function loadArt(onProgress) {
  let done = 0;
  return Promise.all(GAME_ART.map((n) => load(n).then(() => onProgress(++done / GAME_ART.length))));
}
