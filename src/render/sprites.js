// Sprites chibi dessinés en code (Canvas 2D) : style cohérent, contours violets épais, joues roses.
// Les illustrations Canva optionnelles (public/art/*.png) sont gérées par art.js ; ici tout est procédural.
const SC = 3; // résolution interne des sprites (3x l'unité logique)
export const OL = '#4a2c5a';
const EYE = '#3b2348';

function mk(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * SC);
  c.height = Math.ceil(h * SC);
  const x = c.getContext('2d');
  x.scale(SC, SC);
  x.lineJoin = 'round';
  x.lineCap = 'round';
  fn(x, w, h);
  return { c, w, h, white: null };
}

function shape(x, path, fill, lw = 2) {
  x.beginPath();
  path(x);
  if (fill) {
    x.fillStyle = fill;
    x.fill();
  }
  if (lw) {
    x.lineWidth = lw;
    x.strokeStyle = OL;
    x.stroke();
  }
}
const ell = (cx, cy, rx, ry, rot = 0) => (x) => x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
const circ = (cx, cy, r) => (x) => x.arc(cx, cy, r, 0, Math.PI * 2);

function shine(x, cx, cy, rx, ry, a = 0.55) {
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, -0.5, 0, Math.PI * 2);
  x.fillStyle = `rgba(255,255,255,${a})`;
  x.fill();
}

function blush(x, cx, cy, rx = 3.2, ry = 2) {
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  x.fillStyle = 'rgba(255,120,150,.6)';
  x.fill();
}

function eye(x, cx, cy, rx = 2.5, ry = 3.3) {
  x.beginPath();
  x.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  x.fillStyle = EYE;
  x.fill();
  x.beginPath();
  x.arc(cx + rx * 0.3, cy - ry * 0.35, rx * 0.42, 0, Math.PI * 2);
  x.fillStyle = '#fff';
  x.fill();
  x.beginPath();
  x.arc(cx - rx * 0.35, cy + ry * 0.4, rx * 0.2, 0, Math.PI * 2);
  x.fill();
}

function angryEyes(x, cx, cy, gap, s = 1) {
  for (const sd of [-1, 1]) {
    const ex = cx + sd * gap;
    x.beginPath();
    x.ellipse(ex, cy, 2.3 * s, 2.9 * s, 0, 0, Math.PI * 2);
    x.fillStyle = '#fff';
    x.fill();
    x.lineWidth = 1.2;
    x.strokeStyle = OL;
    x.stroke();
    x.beginPath();
    x.arc(ex - sd * 0.4 * s, cy + 0.6 * s, 1.4 * s, 0, Math.PI * 2);
    x.fillStyle = EYE;
    x.fill();
    // sourcil furieux
    x.beginPath();
    x.moveTo(ex - sd * 3.4 * s, cy - 4.8 * s);
    x.lineTo(ex + sd * 2.6 * s, cy - 2.6 * s);
    x.lineWidth = 2 * s;
    x.strokeStyle = OL;
    x.stroke();
  }
}

function smile(x, cx, cy, w = 2.6) {
  x.beginPath();
  x.moveTo(cx - w, cy);
  x.quadraticCurveTo(cx, cy + 2.8, cx + w, cy);
  x.lineWidth = 1.5;
  x.strokeStyle = OL;
  x.stroke();
}

function frown(x, cx, cy, w = 3) {
  x.beginPath();
  x.moveTo(cx - w, cy + 1.5);
  x.quadraticCurveTo(cx, cy - 1.8, cx + w, cy + 1.5);
  x.lineWidth = 1.6;
  x.strokeStyle = OL;
  x.stroke();
}

function feet(x, cx, y, gap = 6, col = '#fff') {
  shape(x, ell(cx - gap, y, 4.2, 2.8), col, 1.8);
  shape(x, ell(cx + gap, y, 4.2, 2.8), col, 1.8);
}

// ------------------------------------------------------------------ héros (44x54)
const HERO_W = 46;
const HERO_H = 56;
const HERO_TOP = 12; // marge en haut pour oreilles, casque et accessoires
const HEAD = { x: 23, y: 24, r: 16 };

function heroFace(x, ox = 0) {
  eye(x, HEAD.x - 6 + ox, HEAD.y + 2);
  eye(x, HEAD.x + 6 + ox, HEAD.y + 2);
  blush(x, HEAD.x - 10.5 + ox, HEAD.y + 7.5);
  blush(x, HEAD.x + 10.5 + ox, HEAD.y + 7.5);
  smile(x, HEAD.x + ox, HEAD.y + 7);
}

const HEROES = {
  mochi(x) {
    // oreilles de lapin
    for (const sd of [-1, 1]) {
      x.save();
      x.translate(HEAD.x + sd * 8, HEAD.y - 11);
      x.rotate(sd * 0.22);
      shape(x, ell(0, -9, 4.6, 11), '#fffaf5');
      shape(x, ell(0, -8, 2.2, 7.5), '#ffb3cc', 0);
      x.restore();
    }
    feet(x, 23, 51, 6, '#fffaf5');
    shape(x, ell(23, 43, 10, 8.5), '#fffaf5');
    shape(x, (c) => c.roundRect(14, 38.5, 18, 5.5, 3), '#ff8fb8', 1.6); // écharpe
    shape(x, circ(HEAD.x, HEAD.y, HEAD.r), '#fffaf5');
    shine(x, HEAD.x - 7, HEAD.y - 8, 5, 3);
    heroFace(x);
  },
  boba(x) {
    // paille
    shape(x, (c) => c.roundRect(27, 2, 3.6, 13, 1.5), '#ff8fb8', 1.6);
    // oreilles de chat
    for (const sd of [-1, 1]) {
      shape(x, (c) => {
        c.moveTo(HEAD.x + sd * 15, HEAD.y - 4);
        c.lineTo(HEAD.x + sd * 12, HEAD.y - 19);
        c.lineTo(HEAD.x + sd * 3, HEAD.y - 13);
        c.closePath();
      }, '#ffe6bf');
      shape(x, (c) => {
        c.moveTo(HEAD.x + sd * 12.5, HEAD.y - 8);
        c.lineTo(HEAD.x + sd * 11, HEAD.y - 15);
        c.lineTo(HEAD.x + sd * 6, HEAD.y - 11.5);
        c.closePath();
      }, '#ffb3cc', 0);
    }
    feet(x, 23, 51, 6, '#ffe6bf');
    // corps = gobelet de thé au lait
    shape(x, (c) => {
      c.moveTo(14, 36);
      c.lineTo(32, 36);
      c.lineTo(30, 48);
      c.quadraticCurveTo(23, 51, 16, 48);
      c.closePath();
    }, '#e3b184');
    for (const [px, py] of [[19, 44], [24, 46], [28, 43]]) shape(x, circ(px, py, 1.9), '#5b3a2b', 0);
    shape(x, circ(HEAD.x, HEAD.y, HEAD.r), '#ffe6bf');
    shine(x, HEAD.x - 7, HEAD.y - 8, 5, 3);
    heroFace(x);
    // moustaches
    x.strokeStyle = OL;
    x.lineWidth = 1;
    for (const sd of [-1, 1]) {
      for (const dy of [0, 2.2]) {
        x.beginPath();
        x.moveTo(HEAD.x + sd * 13, HEAD.y + 6 + dy);
        x.lineTo(HEAD.x + sd * 18, HEAD.y + 5 + dy * 1.4);
        x.stroke();
      }
    }
  },
  pudding(x) {
    // oreilles tombantes
    for (const sd of [-1, 1]) {
      x.save();
      x.translate(HEAD.x + sd * 15, HEAD.y - 3);
      x.rotate(sd * 0.35);
      shape(x, ell(0, 6, 5, 9), '#c98f4e');
      x.restore();
    }
    feet(x, 23, 51, 6, '#ffd98a');
    shape(x, ell(23, 43, 10, 8.5), '#9fb4e8'); // armure
    shape(x, (c) => c.roundRect(19, 38, 8, 10, 2), '#c9d6ff', 1.4);
    shape(x, circ(HEAD.x, HEAD.y, HEAD.r), '#ffd98a');
    shine(x, HEAD.x - 7, HEAD.y - 7, 5, 3);
    // museau
    shape(x, ell(HEAD.x, HEAD.y + 7, 6, 4.4), '#fff1cf', 1.2);
    shape(x, ell(HEAD.x, HEAD.y + 5.4, 2.2, 1.6), EYE, 0);
    eye(x, HEAD.x - 6.5, HEAD.y);
    eye(x, HEAD.x + 6.5, HEAD.y);
    blush(x, HEAD.x - 11, HEAD.y + 6);
    blush(x, HEAD.x + 11, HEAD.y + 6);
    // casque flan caramel
    shape(x, (c) => {
      c.moveTo(HEAD.x - 15, HEAD.y - 7);
      c.quadraticCurveTo(HEAD.x, HEAD.y - 30, HEAD.x + 15, HEAD.y - 7);
      c.quadraticCurveTo(HEAD.x, HEAD.y - 11, HEAD.x - 15, HEAD.y - 7);
    }, '#ffe08a');
    shape(x, (c) => {
      c.moveTo(HEAD.x - 11, HEAD.y - 17);
      c.quadraticCurveTo(HEAD.x, HEAD.y - 26, HEAD.x + 11, HEAD.y - 17);
      c.quadraticCurveTo(HEAD.x + 8, HEAD.y - 13, HEAD.x + 5, HEAD.y - 16);
      c.quadraticCurveTo(HEAD.x + 1, HEAD.y - 12, HEAD.x - 3, HEAD.y - 16);
      c.quadraticCurveTo(HEAD.x - 8, HEAD.y - 12, HEAD.x - 11, HEAD.y - 17);
    }, '#b4601f', 1.4);
    shape(x, circ(HEAD.x, HEAD.y - 26, 3), '#ff5f8f', 1.4);
  },
  matcha(x) {
    feet(x, 23, 51, 6, '#bde8a0');
    shape(x, ell(23, 43, 10, 8.5), '#a8e08a');
    shape(x, ell(23, 44, 6.2, 5.6), '#e6f7c9', 0);
    // yeux de grenouille sur la tête
    for (const sd of [-1, 1]) shape(x, circ(HEAD.x + sd * 9.5, HEAD.y - 12, 6.4), '#a8e08a');
    shape(x, circ(HEAD.x, HEAD.y, HEAD.r), '#a8e08a');
    shine(x, HEAD.x - 7, HEAD.y - 6, 5, 3);
    for (const sd of [-1, 1]) {
      shape(x, circ(HEAD.x + sd * 9.5, HEAD.y - 12, 4.8), '#fff', 1.2);
      shape(x, circ(HEAD.x + sd * 9.5, HEAD.y - 11.5, 2.6), EYE, 0);
      shape(x, circ(HEAD.x + sd * 9.5 + 0.9, HEAD.y - 12.7, 1), '#fff', 0);
    }
    blush(x, HEAD.x - 10.5, HEAD.y + 5.5);
    blush(x, HEAD.x + 10.5, HEAD.y + 5.5);
    x.beginPath();
    x.moveTo(HEAD.x - 6, HEAD.y + 4);
    x.quadraticCurveTo(HEAD.x, HEAD.y + 9, HEAD.x + 6, HEAD.y + 4);
    x.lineWidth = 1.6;
    x.strokeStyle = OL;
    x.stroke();
    // capuche feuille
    shape(x, (c) => {
      c.moveTo(HEAD.x - 4, HEAD.y - 14);
      c.quadraticCurveTo(HEAD.x, HEAD.y - 30, HEAD.x + 12, HEAD.y - 27);
      c.quadraticCurveTo(HEAD.x + 9, HEAD.y - 18, HEAD.x + 4, HEAD.y - 14);
      c.closePath();
    }, '#4fae6a', 1.6);
  },
  cocoa(x) {
    for (const sd of [-1, 1]) {
      shape(x, circ(HEAD.x + sd * 12.5, HEAD.y - 12, 6), '#b9825a');
      shape(x, circ(HEAD.x + sd * 12.5, HEAD.y - 12, 3), '#f0b894', 0);
    }
    feet(x, 23, 51, 6, '#b9825a');
    shape(x, ell(23, 43, 10.5, 8.5), '#b9825a');
    shape(x, circ(HEAD.x, HEAD.y, HEAD.r), '#c99068');
    shine(x, HEAD.x - 7, HEAD.y - 8, 5, 3, 0.4);
    shape(x, ell(HEAD.x, HEAD.y + 7, 7, 5.2), '#f6d5b8', 1.2);
    shape(x, ell(HEAD.x, HEAD.y + 4.6, 2.6, 1.9), '#4a2c2a', 0);
    eye(x, HEAD.x - 7, HEAD.y);
    eye(x, HEAD.x + 7, HEAD.y);
    blush(x, HEAD.x - 12, HEAD.y + 5);
    blush(x, HEAD.x + 12, HEAD.y + 5);
    // pépites de chocolat
    for (const [px, py] of [[-9, -8], [10, -6], [-3, -12]]) shape(x, ell(HEAD.x + px, HEAD.y + py, 1.8, 1.3), '#5b3a2b', 0);
    // nœud papillon
    shape(x, (c) => {
      c.moveTo(23, 37.5);
      c.lineTo(15, 33);
      c.lineTo(15, 42);
      c.closePath();
      c.moveTo(23, 37.5);
      c.lineTo(31, 33);
      c.lineTo(31, 42);
      c.closePath();
    }, '#ff8fb8', 1.4);
  },
};

// ------------------------------------------------------------------ ennemis
const ENEMY_PAINT = {
  gumdrop(x, w, h) {
    shape(x, (c) => {
      c.moveTo(3, h - 3);
      c.bezierCurveTo(3, 3, w - 3, 3, w - 3, h - 3);
      c.closePath();
    }, '#ff7aa8');
    shine(x, w * 0.33, h * 0.3, w * 0.12, h * 0.08, 0.6);
    for (const [px, py] of [[0.3, 0.7], [0.55, 0.45], [0.72, 0.72], [0.5, 0.82]]) {
      shape(x, circ(w * px, h * py, 0.8), '#fff', 0);
    }
    angryEyes(x, w / 2, h * 0.52, w * 0.2, w / 26);
    frown(x, w / 2, h * 0.76, 2.4);
  },
  lemonlet(x, w, h) {
    shape(x, (c) => {
      c.moveTo(1.5, h / 2);
      c.quadraticCurveTo(w * 0.12, h * 0.08, w / 2, h * 0.1);
      c.quadraticCurveTo(w * 0.88, h * 0.08, w - 1.5, h / 2);
      c.quadraticCurveTo(w * 0.88, h * 0.92, w / 2, h * 0.9);
      c.quadraticCurveTo(w * 0.12, h * 0.92, 1.5, h / 2);
    }, '#ffe14d');
    shine(x, w * 0.33, h * 0.28, w * 0.13, h * 0.07, 0.6);
    shape(x, (c) => {
      c.moveTo(w * 0.55, h * 0.1);
      c.quadraticCurveTo(w * 0.7, 0, w * 0.88, h * 0.1);
      c.quadraticCurveTo(w * 0.7, h * 0.2, w * 0.55, h * 0.1);
    }, '#7ed87e', 1.4);
    angryEyes(x, w / 2, h * 0.5, w * 0.2, w / 24);
    frown(x, w / 2, h * 0.74, 2.2);
  },
  pickleton(x, w, h) {
    shape(x, (c) => c.roundRect(w * 0.12, 2, w * 0.76, h - 4, w * 0.36), '#9ad65a');
    shine(x, w * 0.32, h * 0.24, w * 0.08, h * 0.12, 0.5);
    for (const [px, py] of [[0.3, 0.7], [0.68, 0.64], [0.4, 0.88], [0.7, 0.85]]) shape(x, ell(w * px, h * py, 1, 0.8), '#6fae3a', 0);
    angryEyes(x, w / 2, h * 0.4, w * 0.2, w / 26);
    frown(x, w / 2, h * 0.62, 2.6);
  },
  brocco(x, w, h) {
    shape(x, (c) => c.roundRect(w * 0.32, h * 0.5, w * 0.36, h * 0.46, 4), '#c8ea8b');
    for (const [px, py, r] of [[0.3, 0.38, 0.22], [0.7, 0.38, 0.22], [0.5, 0.26, 0.26], [0.2, 0.55, 0.16], [0.8, 0.55, 0.16]]) {
      shape(x, circ(w * px, h * py, w * r), '#55b850');
    }
    shape(x, circ(w * 0.5, h * 0.4, w * 0.2), '#55b850', 0);
    shine(x, w * 0.4, h * 0.2, w * 0.1, h * 0.05, 0.4);
    angryEyes(x, w / 2, h * 0.58, w * 0.14, w / 26);
    frown(x, w / 2, h * 0.8, 2.4);
  },
  cupcake(x, w, h) {
    shape(x, (c) => {
      c.moveTo(w * 0.14, h * 0.5);
      c.lineTo(w * 0.86, h * 0.5);
      c.lineTo(w * 0.76, h - 2);
      c.lineTo(w * 0.24, h - 2);
      c.closePath();
    }, '#ffb3d1');
    x.strokeStyle = 'rgba(255,255,255,.65)';
    x.lineWidth = 1.2;
    for (const px of [0.36, 0.5, 0.64]) {
      x.beginPath();
      x.moveTo(w * px, h * 0.52);
      x.lineTo(w * (px + (px - 0.5) * 0.2), h - 3);
      x.stroke();
    }
    shape(x, (c) => {
      c.moveTo(w * 0.1, h * 0.52);
      c.bezierCurveTo(w * 0, h * 0.2, w * 0.3, h * 0.16, w * 0.5, h * 0.12);
      c.bezierCurveTo(w * 0.7, h * 0.16, w * 1, h * 0.2, w * 0.9, h * 0.52);
      c.closePath();
    }, '#d6b7ff');
    shape(x, circ(w * 0.5, h * 0.1, 2.4), '#ff5f8f', 1.2);
    angryEyes(x, w / 2, h * 0.38, w * 0.18, w / 28);
    for (const [px, py, col] of [[0.25, 0.28, '#fff'], [0.74, 0.3, '#ffe14d'], [0.6, 0.18, '#7ed8ff']]) shape(x, ell(w * px, h * py, 1.1, 0.5, 0.6), col, 0);
  },
  bat(x, w, h) {
    for (const sd of [-1, 1]) {
      shape(x, (c) => {
        c.moveTo(w / 2 + sd * 4, h * 0.45);
        c.quadraticCurveTo(w / 2 + sd * w * 0.4, h * 0.02, w / 2 + sd * w * 0.48, h * 0.5);
        c.quadraticCurveTo(w / 2 + sd * w * 0.3, h * 0.42, w / 2 + sd * w * 0.26, h * 0.62);
        c.quadraticCurveTo(w / 2 + sd * w * 0.16, h * 0.5, w / 2 + sd * 4, h * 0.65);
        c.closePath();
      }, '#9b6cf0', 1.8);
    }
    shape(x, circ(w / 2, h * 0.55, w * 0.22), '#b388ff');
    for (const sd of [-1, 1]) {
      shape(x, (c) => {
        c.moveTo(w / 2 + sd * 5, h * 0.4);
        c.lineTo(w / 2 + sd * 6.5, h * 0.22);
        c.lineTo(w / 2 + sd * 2, h * 0.34);
        c.closePath();
      }, '#b388ff', 1.4);
    }
    angryEyes(x, w / 2, h * 0.55, w * 0.1, w / 30);
    shape(x, (c) => {
      c.moveTo(w / 2 - 1.6, h * 0.7);
      c.lineTo(w / 2 - 0.6, h * 0.78);
      c.lineTo(w / 2 + 0.4, h * 0.7);
    }, '#fff', 0.8);
  },
  jelly(x, w, h) {
    shape(x, (c) => c.roundRect(2, h * 0.14, w - 4, h * 0.82, w * 0.3), 'rgba(110,190,255,.92)');
    shine(x, w * 0.3, h * 0.3, w * 0.12, h * 0.07, 0.65);
    x.beginPath();
    x.ellipse(w * 0.5, h * 0.88, w * 0.3, h * 0.04, 0, 0, Math.PI * 2);
    x.fillStyle = 'rgba(255,255,255,.35)';
    x.fill();
    angryEyes(x, w / 2, h * 0.5, w * 0.2, w / 26);
    frown(x, w / 2, h * 0.74, 2.4);
  },
  donut(x, w, h) {
    shape(x, circ(w / 2, h / 2, w * 0.46), '#f4b97a');
    shape(x, circ(w / 2, h / 2, w * 0.38), '#ff8fb8', 1.2);
    shape(x, circ(w / 2, h / 2, w * 0.12), '#fff3d9', 1.4);
    for (const [a, col] of [[0.3, '#fff'], [1.4, '#7ed8ff'], [2.6, '#ffe14d'], [3.8, '#fff'], [5, '#8aff9f']]) {
      const px = w / 2 + Math.cos(a) * w * 0.27;
      const py = h / 2 + Math.sin(a) * h * 0.27;
      shape(x, ell(px, py, 1.5, 0.7, a), col, 0);
    }
    angryEyes(x, w / 2, h * 0.3, w * 0.15, w / 34);
  },
};

function crown(x, cx, top, w) {
  shape(x, (c) => {
    c.moveTo(cx - w / 2, top + 9);
    c.lineTo(cx - w / 2, top + 1);
    c.lineTo(cx - w / 4, top + 6);
    c.lineTo(cx, top - 2);
    c.lineTo(cx + w / 4, top + 6);
    c.lineTo(cx + w / 2, top + 1);
    c.lineTo(cx + w / 2, top + 9);
    c.closePath();
  }, '#ffd84a', 2);
  shape(x, circ(cx, top + 5, 1.8), '#ff5f8f', 0);
}

// ------------------------------------------------------------------ objets
function makeGem(tier) {
  const cols = [['#7fe3ff', '#2fb6e6'], ['#8dff9a', '#2fc65a'], ['#ff9ee0', '#e83fb4']][tier];
  const s = [11, 14, 18][tier];
  return mk(s + 4, s + 4, (x, w, h) => {
    shape(x, (c) => {
      c.moveTo(w / 2, 2);
      c.lineTo(w - 2.5, h * 0.4);
      c.lineTo(w / 2, h - 2);
      c.lineTo(2.5, h * 0.4);
      c.closePath();
    }, cols[0], 1.6);
    x.beginPath();
    x.moveTo(w / 2, 2);
    x.lineTo(w - 2.5, h * 0.4);
    x.lineTo(w / 2, h * 0.5);
    x.closePath();
    x.fillStyle = cols[1];
    x.globalAlpha = 0.55;
    x.fill();
    x.globalAlpha = 1;
    shine(x, w * 0.36, h * 0.3, w * 0.1, h * 0.06, 0.8);
  });
}

function star(c, cx, cy, ro, ri, n = 5, rot = -Math.PI / 2) {
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? ri : ro;
    const a = rot + (i * Math.PI) / n;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.closePath();
}

function makePickups() {
  return {
    coin: mk(18, 18, (x, w, h) => {
      shape(x, circ(9, 9, 7.2), '#ffd84a', 2);
      shape(x, (c) => star(c, 9, 9.3, 4, 1.8), '#fff3a6', 0.8);
    }),
    heart: mk(22, 20, (x) => {
      shape(x, (c) => {
        c.moveTo(11, 18);
        c.bezierCurveTo(-2, 9, 3, -1, 11, 5);
        c.bezierCurveTo(19, -1, 24, 9, 11, 18);
      }, '#ff6f9c', 2);
      shine(x, 7, 6.5, 2.4, 1.5, 0.8);
    }),
    magnet: mk(22, 22, (x) => {
      x.lineWidth = 7;
      x.strokeStyle = OL;
      x.beginPath();
      x.arc(11, 12, 6.5, Math.PI, 0);
      x.lineTo(17.5, 18);
      x.moveTo(4.5, 12);
      x.lineTo(4.5, 18);
      x.stroke();
      x.lineWidth = 4;
      x.strokeStyle = '#ff5f5f';
      x.beginPath();
      x.arc(11, 12, 6.5, Math.PI, 0);
      x.lineTo(17.5, 17);
      x.moveTo(4.5, 12);
      x.lineTo(4.5, 17);
      x.stroke();
      x.fillStyle = '#e8eefc';
      x.fillRect(2.5, 16.5, 4, 3.5);
      x.fillRect(15.5, 16.5, 4, 3.5);
    }),
    chest: mk(34, 30, (x) => {
      shape(x, (c) => c.roundRect(3, 12, 28, 16, 3), '#ff9ec7', 2);
      shape(x, (c) => c.roundRect(2, 6, 30, 9, 3), '#ffd1e4', 2);
      shape(x, (c) => c.roundRect(14, 6, 6, 22, 1), '#ffd84a', 1.4);
      shape(x, circ(17, 4, 3), '#ff5f8f', 1.4);
    }),
  };
}

function makeShots() {
  return {
    bolt: mk(20, 20, (x) => {
      x.shadowColor = 'rgba(255,200,255,.9)';
      x.shadowBlur = 5;
      shape(x, (c) => star(c, 10, 10, 8, 3.6), '#fff3a6', 1.8);
      x.shadowBlur = 0;
      shape(x, circ(10, 10, 2.2), '#fff', 0);
    }),
    leaf: mk(24, 24, (x) => {
      shape(x, (c) => {
        c.moveTo(3, 21);
        c.quadraticCurveTo(2, 4, 21, 3);
        c.quadraticCurveTo(22, 20, 3, 21);
        c.closePath();
      }, '#6fd48a', 2);
      x.beginPath();
      x.moveTo(5, 19);
      x.lineTo(17, 7);
      x.lineWidth = 1.3;
      x.strokeStyle = '#2f8f55';
      x.stroke();
    }),
    bomb: mk(24, 28, (x) => {
      shape(x, circ(12, 17, 9), '#7a4a35', 2);
      shine(x, 9, 13, 3, 2, 0.5);
      shape(x, (c) => c.roundRect(10, 5, 4, 5, 1), '#cfcfe0', 1.4);
      x.beginPath();
      x.moveTo(12, 5);
      x.quadraticCurveTo(15, 1, 18, 2.5);
      x.lineWidth = 1.5;
      x.strokeStyle = OL;
      x.stroke();
      shape(x, (c) => star(c, 18.5, 2.5, 3.2, 1.3, 4), '#ffd84a', 0.8);
    }),
    spit: mk(14, 14, (x) => {
      shape(x, circ(7, 7, 5.4), '#ffffff', 1.6);
      shape(x, circ(7, 7, 3.4), '#ff4f6d', 0.01);
      shine(x, 5.5, 5.5, 1.6, 1, 0.8);
    }),
    seed: mk(14, 14, (x) => {
      shape(x, ell(7, 7, 5.2, 3.6, 0.7), '#ffe14d', 1.6);
    }),
  };
}

// ------------------------------------------------------------------ décors de niveaux
function makeDeco(stageId) {
  const list = [];
  if (stageId === 'meadow') {
    list.push(mk(26, 26, (x) => {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.283;
        shape(x, circ(13 + Math.cos(a) * 5.2, 12 + Math.sin(a) * 5.2, 3.6), '#ff9ec7', 1.3);
      }
      shape(x, circ(13, 12, 3), '#ffe14d', 1.3);
      x.beginPath();
      x.moveTo(13, 15);
      x.lineTo(13, 24);
      x.lineWidth = 2;
      x.strokeStyle = '#4fae6a';
      x.stroke();
    }));
    list.push(mk(24, 34, (x) => {
      x.beginPath();
      x.moveTo(12, 14);
      x.lineTo(12, 33);
      x.lineWidth = 2.4;
      x.strokeStyle = '#e8d9c5';
      x.stroke();
      shape(x, circ(12, 10, 8.5), '#ff9ec7', 2);
      x.beginPath();
      x.arc(12, 10, 5, 0, 5);
      x.lineWidth = 2;
      x.strokeStyle = '#fff';
      x.stroke();
    }));
    list.push(mk(24, 18, (x) => {
      shape(x, (c) => {
        c.moveTo(2, 16);
        c.bezierCurveTo(0, 2, 24, 2, 22, 16);
        c.closePath();
      }, '#ff8f8f', 1.8);
      for (const [px, py] of [[8, 9], [13, 6], [17, 11]]) shape(x, circ(px, py, 1.7), '#fff', 0);
      shape(x, (c) => c.roundRect(9, 15, 6, 3, 1), '#fff3d9', 1.2);
    }));
  } else if (stageId === 'cave') {
    list.push(mk(26, 24, (x) => {
      shape(x, (c) => {
        c.moveTo(2, 22);
        c.lineTo(6, 8);
        c.lineTo(13, 3);
        c.lineTo(21, 9);
        c.lineTo(24, 22);
        c.closePath();
      }, '#a97352', 2);
      shine(x, 11, 9, 3, 1.6, 0.35);
    }));
    list.push(mk(20, 28, (x) => {
      shape(x, (c) => {
        c.moveTo(10, 1);
        c.lineTo(17, 12);
        c.lineTo(10, 27);
        c.lineTo(3, 12);
        c.closePath();
      }, '#ffd27a', 1.8);
      shine(x, 8, 9, 2, 3.5, 0.6);
    }));
    list.push(mk(24, 22, (x) => {
      shape(x, (c) => c.roundRect(2, 8, 20, 12, 5), '#e9d2b6', 1.8);
      for (const px of [7, 12, 17]) shape(x, ell(px, 12, 1.4, 1.1), '#8a5a3b', 0);
    }));
  } else {
    list.push(mk(26, 28, (x) => {
      shape(x, (c) => {
        c.moveTo(13, 2);
        c.lineTo(22, 14);
        c.lineTo(17, 14);
        c.lineTo(24, 24);
        c.lineTo(2, 24);
        c.lineTo(9, 14);
        c.lineTo(4, 14);
        c.closePath();
      }, '#9fe0c0', 1.8);
      shape(x, (c) => c.roundRect(11, 24, 4, 4, 1), '#c99068', 1.2);
    }));
    list.push(mk(22, 22, (x) => {
      shape(x, (c) => star(c, 11, 11, 9, 3.6, 6, 0), '#ffffff', 1.5);
    }));
    list.push(mk(22, 22, (x) => {
      shape(x, circ(11, 11, 8), 'rgba(200,235,255,.8)', 1.6);
      shine(x, 8, 8, 2.6, 1.8, 0.8);
    }));
  }
  return list;
}

// ------------------------------------------------------------------ assemblage
export function buildSprites() {
  const S = { hero: {}, enemy: {}, boss: {}, gem: [0, 1, 2].map(makeGem), pickup: makePickups(), shot: makeShots(), deco: {} };
  for (const id in HEROES) {
    const fn = HEROES[id];
    S.hero[id] = mk(HERO_W, HERO_H + HERO_TOP, (x) => {
      x.translate(0, HERO_TOP);
      fn(x);
    });
  }
  const ENEMY_SIZE = { gumdrop: [26, 26], lemonlet: [26, 28], pickleton: [28, 40], brocco: [36, 38], cupcake: [30, 32], bat: [36, 30], jelly: [32, 30], donut: [32, 32] };
  for (const id in ENEMY_PAINT) {
    const [w, h] = ENEMY_SIZE[id];
    S.enemy[id] = mk(w, h, (x) => ENEMY_PAINT[id](x, w, h));
  }
  const bossBase = { lemonKing: 'lemonlet', broccoliTitan: 'brocco', queenCupcake: 'cupcake', pickleBaron: 'pickleton', jellyKing: 'jelly', gumdropGiant: 'gumdrop' };
  const bossCrown = { lemonKing: true, queenCupcake: true, jellyKing: true, pickleBaron: false, broccoliTitan: false, gumdropGiant: true };
  for (const id in bossBase) {
    const base = S.enemy[bossBase[id]];
    const k = 3.4;
    const w = base.w * k;
    const h = base.h * k + (bossCrown[id] || id === 'pickleBaron' ? 26 : 8);
    S.boss[id] = mk(w, h, (x) => {
      x.save();
      x.translate(0, h - base.h * k);
      x.scale(k, k);
      ENEMY_PAINT[bossBase[id]](x, base.w, base.h);
      x.restore();
      if (bossCrown[id]) {
        x.save();
        x.translate(w / 2, h - base.h * k + 10);
        x.scale(2.2, 2.2);
        crown(x, 0, -10, 16);
        x.restore();
      }
      if (id === 'pickleBaron') {
        // chapeau haut-de-forme
        shape(x, (c) => c.roundRect(w / 2 - 17, 3, 34, 24, 4), '#6a4580', 2.5);
        shape(x, (c) => c.roundRect(w / 2 - 17, 18, 34, 6, 1), '#ff8fb8', 0.01);
        shape(x, (c) => c.roundRect(w / 2 - 27, 24, 54, 9, 4), '#6a4580', 2.5);
      }
    });
  }
  for (const st of ['meadow', 'cave', 'frosty']) S.deco[st] = makeDeco(st);
  return S;
}

/** Version « flash blanc » d'un sprite (touché), construite à la demande. */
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

/** Portrait d'un héros en data-URL pour l'interface (utilisé si aucune illustration Canva n'est fournie). */
export function heroPortraitURL(sprites, id) {
  const sp = sprites.hero[id];
  const c = document.createElement('canvas');
  c.width = sp.c.width;
  c.height = sp.c.height;
  c.getContext('2d').drawImage(sp.c, 0, 0);
  return c.toDataURL();
}

export function spriteURL(sp) {
  return sp.c.toDataURL();
}
