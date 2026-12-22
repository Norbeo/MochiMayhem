// Animation d'un héros à partir d'UNE seule illustration.
// L'image est déformée en douceur (comme une marionnette) pour fabriquer un cycle de course et un cycle de repos :
// chaque pied se lève à son tour, la tête et les oreilles suivent avec du retard, l'écharpe ou la queue flotte.
export const FRAMES = 16;
const BAKE_H = 176; // hauteur du sprite dans les images précalculées
const PAD = 26; // marge pour que la déformation ne sorte jamais du cadre

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function readPixels(img) {
  const h = BAKE_H;
  const w = Math.round((img.naturalWidth / img.naturalHeight) * h);
  const c = document.createElement('canvas');
  c.width = w + PAD * 2;
  c.height = h + PAD * 2;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingQuality = 'high';
  x.drawImage(img, PAD, PAD, w, h);
  return { data: x.getImageData(0, 0, c.width, c.height), w, h, W: c.width, H: c.height };
}

/** Centre horizontal des pieds : sert à séparer pied gauche et pied droit. */
function feetCenter(src) {
  const { data, W, H, h } = src;
  let s = 0;
  let n = 0;
  for (let y = H - PAD - Math.round(h * 0.12); y < H - PAD; y++) {
    for (let x = 0; x < W; x++) {
      if (data.data[(y * W + x) * 4 + 3] > 128) {
        s += x;
        n++;
      }
    }
  }
  return n ? s / n : W / 2;
}

function warp(src, fx, disp) {
  const { data, W, H, w, h } = src;
  const S = data.data;
  const out = new ImageData(W, H);
  const D = out.data;
  const base = H - PAD;
  for (let y = 0; y < H; y++) {
    const u = (base - y) / h; // 0 aux pieds, 1 au sommet
    for (let x = 0; x < W; x++) {
      const [dx, dy] = disp(u, (x - fx) / w, (x - PAD) / w);
      const sx = x - dx * h;
      const sy = y - dy * h;
      const x0 = Math.floor(sx);
      const y0 = Math.floor(sy);
      if (x0 < 0 || y0 < 0 || x0 >= W - 1 || y0 >= H - 1) continue;
      const ax = sx - x0;
      const ay = sy - y0;
      const i = (y0 * W + x0) * 4;
      const k = [(1 - ax) * (1 - ay), ax * (1 - ay), (1 - ax) * ay, ax * ay];
      const q = [i, i + 4, i + W * 4, i + W * 4 + 4];
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let j = 0; j < 4; j++) {
        const al = S[q[j] + 3] * k[j];
        r += S[q[j]] * al;
        g += S[q[j] + 1] * al;
        b += S[q[j] + 2] * al;
        a += al;
      }
      if (a < 1) continue;
      const o = (y * W + x) * 4;
      D[o] = r / a;
      D[o + 1] = g / a;
      D[o + 2] = b / a;
      D[o + 3] = a;
    }
  }
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  c.getContext('2d').putImageData(out, 0, 0);
  return c;
}

/** Fabrique les deux cycles (course, repos). Environ 32 petites images, une seule fois par héros.
 *  legH : hauteur des jambes (part du sprite) ; plus petit = le corps se déforme moins. */
export function bakeHero(img, legH = 0.3) {
  const src = readPixels(img);
  const fx = feetCenter(src);
  const run = [];
  const idle = [];
  for (let f = 0; f < FRAMES; f++) {
    const p = (f / FRAMES) * Math.PI * 2;
    const sin = Math.sin(p);
    const cos = Math.cos(p);
    run.push(warp(src, fx, (u, s, xn) => {
      const leg = clamp01(1 - u / legH);
      const L = leg * leg * (3 - 2 * leg);
      const side = Math.tanh(s * 7); // -1 pied arrière, +1 pied avant
      const lift = side < 0 ? Math.max(0, sin) * -side : Math.max(0, -sin) * side;
      const top = clamp01((u - 0.3) / 0.7);
      const back = clamp01((0.34 - xn) / 0.34) * clamp01((u - 0.22) / 0.15) * clamp01((0.75 - u) / 0.15);
      return [
        -side * L * 0.075 * (0.5 + 0.5 * cos * (side < 0 ? 1 : -1)) + top * top * 0.045 * Math.sin(p * 2 - 1.2),
        -lift * L * 0.15 + back * 0.05 * Math.sin(p * 2 + xn * 9),
      ];
    }));
    idle.push(warp(src, fx, (u, s, xn) => {
      const top = clamp01((u - 0.25) / 0.75);
      const back = clamp01((0.34 - xn) / 0.34) * clamp01((u - 0.22) / 0.15) * clamp01((0.75 - u) / 0.15);
      return [top * top * 0.014 * sin, -clamp01(u / 0.5) * 0.012 * (1 + cos) + back * 0.025 * Math.sin(p + xn * 7)];
    }));
  }
  return { run, idle, W: src.W / BAKE_H, H: src.H / BAKE_H, pad: PAD / BAKE_H };
}
