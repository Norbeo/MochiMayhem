// Rendu Canvas du jeu : caméra, décor, entités, effets. Ne modifie jamais l'état du jeu.
import { whiteOf, OL } from './sprites.js';
import { bakeHero, FRAMES } from './heroAnim.js';
import { image } from '../art.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';

const HERO_SIZE = 58; // hauteur du héros en unités de jeu
const LEG_H = { boba: 0.2, cocoa: 0.24, macaron: 0.2, dango: 0.2, sundae: 0.16 }; // hauteur des jambes, part du sprite
const GROUND = 300; // taille d'un carreau de sol, en unités de jeu
const DROP = 0.45; // durée de chute d'un boss qui entre en scène
const CELL = 120; // un décor au plus par case
const tintOf = (id) => (ENEMIES[id] || BOSSES[id]).tint;
const FONT = '"Baloo 2", system-ui, -apple-system, sans-serif';

function hash2(a, b, s) {
  let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ s) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

export class Renderer {
  constructor(canvas, sprites) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.S = sprites;
    this.fx = [];
    this.cam = { x: 0, y: 0 };
    this.scale = 1;
    this.view = { w: 380, h: 845 };
    this.pattern = null;
    this.stageId = 'meadow';
    this.time = 0;
    this.onEvent = null;
    this.quality = 1; // baisse toute seule si l'appareil ne suit pas
    this.slow = 0;
    this.opts = { shake: true, numbers: true };
    this.resize();
  }

  resize() {
    const c = this.canvas;
    const cssW = c.clientWidth || window.innerWidth;
    const cssH = c.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * this.quality;
    c.width = Math.max(1, Math.round(cssW * dpr));
    c.height = Math.max(1, Math.round(cssH * dpr));
    this.scale = Math.min(cssW / 330, cssH / 520) * dpr;
    this.view = { w: c.width / this.scale, h: c.height / this.scale };
  }

  /** Mesure la fluidité : après environ 2 s sous 40 images/s, réduit la définition d'un cran (jamais sous 60 %). */
  adapt(dt) {
    this.slow = Math.max(0, this.slow + (dt > 0.025 ? dt : -dt * 1.5));
    if (this.slow < 2 || this.quality <= 0.6) return false;
    this.slow = 0;
    this.quality = Math.max(0.6, this.quality - 0.2);
    this.resize();
    return true;
  }

  /** Flèche au bord de l'écran vers un boss ou un coffre hors champ. */
  drawPointer(x, y, cx, cy, vw, vh, col) {
    const mx = vw / 2 - 24;
    const my = vh / 2;
    const dx = x - cx;
    const dy = y - cy;
    const top = my - 96; // sous les barres du HUD
    const bot = my - 28;
    if (Math.abs(dx) < vw / 2 + 10 && dy > -top - 30 && dy < my + 10) return;
    const k = Math.min(mx / (Math.abs(dx) || 1), (dy < 0 ? top : bot) / (Math.abs(dy) || 1));
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(cx + dx * k, cy + dy * k);
    ctx.rotate(Math.atan2(dy, dx));
    const s = 1 + Math.sin(this.time * 7) * 0.12;
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-9, -12);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-9, 12);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = OL;
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.fill();
    ctx.restore();
  }

  setStage(stage) {
    this.stageId = stage.id;
    this.stage = stage;
    const img = image(`ground_${stage.id}`);
    this.pattern = this.ctx.createPattern(img, 'repeat');
    this.pattern.setTransform(new DOMMatrix().scale(GROUND / img.naturalWidth));
    this.seed = stage.id.charCodeAt(0) * 977;
  }

  reset() {
    this.fx.length = 0;
    this.cam.x = this.cam.y = 0;
  }

  // ------------------------------------------------------------------ évènements -> effets
  consume(g, events) {
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'dmg':
          if (this.opts.numbers && this.countFx('text') < 34) this.fx.push({ k: 'text', x: ev.x + (Math.random() - 0.5) * 8, y: ev.y, t: 0, d: 0.65, txt: Math.round(ev.amount), crit: ev.crit });
          break;
        case 'kill': {
          const col = tintOf(ev.id);
          const n = ev.boss ? 26 : 6;
          for (let k = 0; k < n; k++) {
            const a = Math.random() * 6.283;
            const sp = (ev.boss ? 120 : 60) * (0.4 + Math.random());
            this.fx.push({ k: 'puff', x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: 0.35 + Math.random() * 0.2, r: (ev.boss ? 7 : 3.5) * (0.6 + Math.random() * 0.7), col });
          }
          // l'ennemi s'écrase au sol avant de disparaître
          if (ev.boss || this.countFx('squash') < 40) this.fx.push({ k: 'squash', x: ev.x, y: ev.y, t: 0, d: ev.boss ? 0.6 : 0.22, r: ev.r, face: ev.face < 0 ? -1 : 1, sp: ev.boss ? this.S.boss[ev.id].atk : this.S.enemy[ev.id], s: ev.sc || 1 });
          break;
        }
        case 'boom':
          this.fx.push({ k: 'boom', x: ev.x, y: ev.y, t: 0, d: 0.34, r: ev.r, a: Math.random() * 6.283 });
          break;
        case 'slash':
          this.fx.push({ k: 'slash', x: ev.x, y: ev.y, ang: ev.ang, range: ev.range, arc: ev.arc, t: 0, d: 0.2 });
          break;
        case 'thrust':
          this.fx.push({ k: 'thrust', p: g.p, a: ev.ang, range: ev.range, evo: ev.evo, x: ev.x, y: ev.y, t: 0, d: 0.17 });
          break;
        case 'zap':
          this.fx.push({ k: 'zap', pts: ev.pts, t: 0, d: 0.22 });
          break;
        case 'tele':
          this.fx.push({ k: 'tele', ...ev, d: ev.t, t: 0 });
          break;
        case 'levelup':
          this.fx.push({ k: 'ring', x: g.p.x, y: g.p.y, t: 0, d: 0.6, r: 90, col: '#fff3a6' });
          for (let k = 0; k < 14; k++) {
            const a = (k / 14) * 6.283;
            this.fx.push({ k: 'star', x: g.p.x, y: g.p.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, t: 0, d: 0.6, r: 5 });
          }
          break;
        case 'heal':
          for (let k = 0; k < 6; k++) this.fx.push({ k: 'sprite', sp: this.S.item.heart, x: ev.x + (Math.random() - 0.5) * 30, y: ev.y - Math.random() * 20, vx: 0, vy: -60, t: 0, d: 0.7, r: 6 });
          break;
        case 'evolve':
          for (let k = 0; k < 28; k++) {
            const a = (k / 28) * 6.283;
            const sp = 110 + (k % 3) * 60;
            this.fx.push({ k: 'star', x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: 0.9, r: 7 });
          }
          this.fx.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, d: 0.8, r: 160, col: '#ffd84a' });
          break;
        case 'revive':
          this.fx.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, d: 0.7, r: 220, col: '#ffffff' });
          break;
        case 'fury':
          for (let q = 0; q < 3; q++) this.fx.push({ k: 'ring', x: ev.x, y: ev.y, t: -q * 0.09, d: 0.6, r: 190 - q * 30, col: ['#ff8fc0', '#ffe27a', '#8fe3ff'][q] });
          for (let k = 0; k < 20; k++) {
            const a = (k / 20) * 6.283;
            this.fx.push({ k: 'star', x: ev.x, y: ev.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, t: 0, d: 0.7, r: 7 });
          }
          break;
        case 'coin':
          this.fx.push({ k: 'sprite', sp: this.S.item.coin, x: ev.x, y: ev.y, vx: 0, vy: -50, t: 0, d: 0.4, r: 7 });
          break;
        default:
          break;
      }
      if (this.onEvent) this.onEvent(ev);
    }
    events.length = 0;
  }

  countFx(k) {
    let n = 0;
    for (let i = 0; i < this.fx.length; i++) if (this.fx[i].k === k) n++;
    return n;
  }

  // ------------------------------------------------------------------ rendu principal
  render(g, dt) {
    const ctx = this.ctx;
    const S = this.S;
    const p = g.p;
    this.time += dt;
    const T = this.time;
    // caméra
    const k = Math.min(1, 12 * dt);
    // entrée en scène d'un boss : la caméra va le montrer, puis revient sur le héros
    const it = g.intro;
    const look = it ? Math.sin(Math.min(1, it.t / 0.5) * Math.PI * 0.5) * (it.t > it.d * 0.75 ? 1 - (it.t - it.d * 0.75) / (it.d * 0.25) : 1) : 0;
    this.cam.x += (p.x + (it ? (it.e.x - p.x) * look : 0) - this.cam.x) * k;
    this.cam.y += (p.y + (it ? (it.e.y - p.y) * look : 0) - this.cam.y) * k;
    if (it && !it.landed && it.t > DROP) {
      it.landed = true;
      g.shake = 14;
      this.fx.push({ k: 'ring', x: it.e.x, y: it.e.y + it.e.r * 0.8, t: 0, d: 0.5, r: 130, col: it.e.def.tint });
      for (let q = 0; q < 18; q++) this.fx.push({ k: 'puff', x: it.e.x, y: it.e.y + it.e.r * 0.8, vx: Math.cos(q * 0.35) * 170, vy: Math.sin(q * 0.35) * 70, t: 0, d: 0.6, r: 8, col: '#fff4e6' });
      if (this.onEvent) this.onEvent({ type: 'land' });
    } else if (it && it.landed && g.shake > 0) g.shake = Math.max(0, g.shake - dt * 30);
    const sh = this.opts.shake ? g.shake : 0;
    const cx = this.cam.x + (sh ? (Math.random() - 0.5) * sh : 0);
    const cy = this.cam.y + (sh ? (Math.random() - 0.5) * sh : 0);
    const vw = this.view.w;
    const vh = this.view.h;
    const left = cx - vw / 2;
    const top = cy - vh / 2;
    this.left = left;
    this.top = top;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.stage.base;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, -left * this.scale, -top * this.scale);

    this.drawGround(left, top, vw, vh);

    const inView = (x, y, m) => x > left - m && x < left + vw + m && y > top - m && y < top + vh + m;

    // gemmes et objets
    for (let i = 0; i < g.gems.length; i++) {
      const gm = g.gems[i];
      if (!inView(gm.x, gm.y, 20)) continue;
      const sp = S.item[gm.v < 3 ? 'gem0' : gm.v < 10 ? 'gem1' : 'gem2'];
      ctx.drawImage(sp.c, gm.x - sp.w / 2, gm.y - sp.h / 2 + Math.sin(T * 5 + gm.ph) * 1.5, sp.w, sp.h);
    }
    for (let i = 0; i < g.pickups.length; i++) {
      const it = g.pickups[i];
      if (!inView(it.x, it.y, 30)) continue;
      const sp = S.item[it.kind];
      const z = it.kind === 'coin' ? 1 : 1 + Math.sin(T * 6 + it.ph) * 0.06; // les objets importants palpitent
      this.shadow(it.x, it.y + sp.h * 0.45, sp.w * 0.4, 0.18);
      ctx.drawImage(sp.c, it.x - (sp.w * z) / 2, it.y - (sp.h * z) / 2 + Math.sin(T * 4 + it.ph) * 2, sp.w * z, sp.h * z);
    }

    // flaques brûlantes (Caramel Golem) : elles rétrécissent avant de disparaître
    for (const z of g.zones) {
      const sp = S.deco.volcano[2];
      const w = z.r * 2.3 * Math.min(1, z.t * 2, (z.d - z.t) * 5);
      const h = (w * sp.h) / sp.w;
      ctx.drawImage(sp.c, z.x - w / 2, z.y - h / 2, w, h);
      if (Math.random() < 0.06) this.fx.push({ k: 'puff', x: z.x + (Math.random() - 0.5) * z.r, y: z.y, vx: 0, vy: -26, t: 0, d: 0.6, r: 4, col: '#ffb35a' });
    }

    // télégraphes de boss (sous les ennemis)
    for (const f of this.fx) if (f.k === 'tele') this.drawTele(f);

    // entités triées par y
    const list = this._list || (this._list = []);
    list.length = 0;
    for (let i = 0; i < g.enemies.length; i++) {
      const e = g.enemies[i];
      if (!e.dead && inView(e.x, e.y, 70)) list.push(e);
    }
    for (const d of this.tall) list.push(d);
    list.push(p);
    if (g.pet) list.push(g.pet);
    list.sort((a, b) => a.y - b.y);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e.sp) this.drawDeco(e, p);
      else if (e === p) this.drawPlayer(g, T);
      else if (e === g.pet) this.drawPet(e, T);
      else this.drawEnemy(e, T, g.intro && g.intro.e === e ? g.intro.t : -1);
    }

    // armes : perles d'orbite, projectiles (images avec traînée, orientées dans le sens du mouvement)
    for (const w of p.weapons) {
      if (w.id !== 'orbit') continue;
      const sp = w.level > 6 ? S.shot.pearl_evo : S.shot.pearl;
      for (const pr of w.pearls) this.drawShot(sp, pr.x, pr.y, Math.atan2(pr.y - p.y, pr.x - p.x) + Math.PI / 2);
    }
    for (let i = 0; i < g.shots.length; i++) {
      const s = g.shots[i];
      if (s.kind === 'bolt') this.drawShot(s.evo ? S.shot.star_evo : S.shot.star, s.x, s.y, Math.atan2(s.vy, s.vx));
      else if (s.kind === 'arrow') this.drawShot(s.evo ? S.shot.arrow_evo : S.shot.arrow, s.x, s.y, Math.atan2(s.vy, s.vx));
      else if (s.kind === 'leaf') {
        const a = s.out ? Math.atan2(s.vy, s.vx) : Math.atan2(p.y - s.y, p.x - s.x);
        this.drawShot(s.evo ? S.shot.leaf_evo : S.shot.leaf, s.x, s.y, a + Math.sin(s.spin) * 0.5);
      } else {
        this.shadow(s.x, s.y + 4, 8, 0.2);
        ctx.beginPath();
        ctx.arc(s.tx, s.ty, s.radius, 0, 7);
        ctx.strokeStyle = 'rgba(255,120,80,.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (s.evo) this.drawShot(S.shot.bomb_evo, s.x, s.y - s.h, Math.atan2(s.ty - s.sy - Math.cos((s.t / s.dur) * Math.PI) * 60, s.tx - s.sx));
        else this.drawShot(S.shot.bomb, s.x, s.y - s.h - 4, s.t * 7);
      }
    }
    for (let i = 0; i < g.eshots.length; i++) {
      const s = g.eshots[i];
      this.drawShot(S.shot.spit, s.x, s.y, Math.atan2(s.vy, s.vx), s.r / 5);
    }

    // effets
    this.drawFx(dt);
    for (const e of g.enemies) if (e.boss && !e.dead) this.drawPointer(e.x, e.y, cx, cy, vw, vh, '#ff3b6b');
    for (const k2 of g.pickups) if (k2.kind === 'chest') this.drawPointer(k2.x, k2.y, cx, cy, vw, vh, '#ffd84a');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /** Projectile orienté : l'image regarde vers la droite, son point d'ancrage est le centre du projectile. */
  drawShot(sp, x, y, a, z = 1) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    if (Math.cos(a) < 0) ctx.scale(1, -1); // garde la lumière en haut
    ctx.drawImage(sp.c, -sp.w * sp.head * z, (-sp.h / 2) * z, sp.w * z, sp.h * z);
    ctx.restore();
  }

  /** Sol et flaques ; les décors hauts sont rangés dans this.tall pour être triés avec les personnages. */
  drawGround(left, top, vw, vh) {
    const ctx = this.ctx;
    ctx.fillStyle = this.pattern;
    ctx.fillRect(left - 2, top - 2, vw + 4, vh + 4);
    const decos = this.S.deco[this.stageId];
    const tall = this.tall || (this.tall = []);
    tall.length = 0;
    const x1 = Math.floor((left + vw) / CELL) + 1;
    const y1 = Math.floor((top + vh) / CELL) + 1;
    for (let gx = Math.floor(left / CELL) - 1; gx <= x1; gx++) {
      for (let gy = Math.floor(top / CELL) - 1; gy <= y1; gy++) {
        const h = hash2(gx, gy, this.seed);
        if (h % 100 > 42) continue;
        const sp = decos[(h >>> 8) % decos.length];
        const x = gx * CELL + (h % 83) + 18;
        const y = gy * CELL + ((h >>> 5) % 79) + 20;
        if (sp.flat) ctx.drawImage(sp.c, x - sp.w / 2, y - sp.h / 2, sp.w, sp.h);
        else {
          this.shadow(x, y, sp.w * 0.42, 0.16);
          tall.push({ sp, x, y: y - 12 }); // y = ligne de tri : un personnage placé plus bas passe devant
        }
      }
    }
  }

  drawDeco(d, p) {
    const ctx = this.ctx;
    const { sp } = d;
    // transparent quand le héros passe derrière
    if (p && p.y < d.y && p.y > d.y - sp.h - 10 && Math.abs(p.x - d.x) < sp.w / 2 + 12) ctx.globalAlpha = 0.5;
    ctx.drawImage(sp.c, d.x - sp.w / 2, d.y + 15 - sp.h, sp.w, sp.h);
    ctx.globalAlpha = 1;
  }

  /** Fond animé du menu : le décor défile doucement, sans entités. */
  renderIdle(dt) {
    const ctx = this.ctx;
    this.time += dt;
    this.cam.x += dt * 18;
    this.cam.y += dt * 7;
    const vw = this.view.w;
    const vh = this.view.h;
    const left = this.cam.x - vw / 2;
    const top = this.cam.y - vh / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.stage.base;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, -left * this.scale, -top * this.scale);
    this.drawGround(left, top, vw, vh);
    for (const d of this.tall) this.drawDeco(d);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  shadow(x, y, r, a = 0.18) {
    const ctx = this.ctx;
    const old = ctx.globalAlpha;
    ctx.globalAlpha = a;
    ctx.drawImage(this.S.shadow, x - r, y - r * 0.4, r * 2, r * 0.8);
    ctx.globalAlpha = old;
  }

  /** Ennemi animé à partir d'une seule image : marche, saut de gelée, roulade ou vol, plus recul à l'impact. */
  drawEnemy(e, T, intro = -1) {
    const ctx = this.ctx;
    const attacking = e.boss && (e.pose > 0 || intro > 0.8);
    const sp = e.boss ? (attacking ? this.S.boss[e.id].atk : this.S.boss[e.id].idle) : this.S.enemy[e.id];
    const s = e.sc;
    const w = sp.w * s;
    const h = sp.h * s;
    const ph = T * (e.boss ? 5 : 8) + e.ph;
    let lift = 0;
    let rot = 0;
    let sx = 1;
    let sy = 1;
    const charging = e.def.beh === 'charge' && e.st === 2;
    switch (e.boss ? 'walk' : e.def.gait) {
      case 'hop': {
        const a = Math.abs(Math.sin(ph * 0.55));
        lift = a * e.r * 0.55;
        sy = 0.86 + a * 0.22;
        sx = 1.12 - a * 0.18;
        break;
      }
      case 'fly':
        lift = e.r * 0.9 + Math.sin(ph) * 3;
        sy = 1 + Math.sin(T * 17 + e.ph) * 0.13; // battement d'ailes
        rot = Math.sin(ph * 0.5) * 0.1;
        break;
      case 'roll':
        if (charging) rot = T * 15;
        else rot = Math.sin(ph * 0.6) * 0.22;
        break;
      default: // pas de côté : le corps se balance d'un pied sur l'autre
        rot = Math.sin(ph) * (e.boss ? 0.045 : 0.1);
        lift = Math.abs(Math.cos(ph)) * e.r * (e.boss ? 0.08 : 0.16);
        sy = 1 - Math.abs(Math.sin(ph)) * 0.04;
    }
    if (attacking) {
      const k = 1 + Math.abs(Math.sin(T * 9)) * 0.07;
      sx *= k;
      sy *= k;
    }
    if (e.dashSt === 1 || (e.st === 1 && e.def.beh === 'charge')) sx *= 1 + (Math.random() - 0.5) * 0.12; // prend son élan
    if (e.dashSt === 2 || (charging && e.def.gait !== 'roll')) rot += 0.22;
    if (e.air > 0) lift += Math.sin((e.air / e.airMax) * Math.PI) * 190; // bond du Jelly King
    if (intro >= 0) {
      if (intro < DROP) lift += (1 - (intro / DROP) ** 2) * 420; // tombe du ciel
      else {
        const q = Math.max(0, 1 - (intro - DROP) / 0.45); // s'écrase, puis se redresse et rugit
        sy *= 1 - 0.38 * q * Math.cos((intro - DROP) * 22);
        sx *= 1 + 0.3 * q;
        const roar = intro > 0.8 ? 1 + Math.sin(intro * 30) * 0.03 + 0.12 : 1;
        sx *= roar;
        sy *= roar;
      }
    }
    const foot = e.r * 0.95;
    this.shadow(e.x, e.y + foot, w * 0.36, 0.22);
    const cy = e.y + foot - h / 2 - lift;
    // recul : l'ennemi bascule en arrière quand il est touché
    if (e.kx || e.ky) rot -= Math.min(0.35, Math.hypot(e.kx, e.ky) / 420);
    // une seule matrice par ennemi (miroir, rotation autour du centre, écrasement depuis les pieds) : bien plus léger que save/translate/rotate/restore
    const f = e.fx < 0 ? -1 : 1;
    const co = Math.cos(rot);
    const si = Math.sin(rot);
    const K = this.scale;
    const ox = e.x - f * si * (h / 2);
    const oy = cy + co * (h / 2);
    ctx.setTransform(K * f * co * sx, K * si * sx, -K * f * si * sy, K * co * sy, K * (ox - this.left), K * (oy - this.top));
    // touché : la silhouette blanche remplace l'image (une seule image dessinée au lieu de deux)
    ctx.drawImage(e.flash > 0 && !e.boss ? whiteOf(sp) : sp.c, -w / 2, -h, w, h);
    if (e.flash > 0 && e.boss) {
      ctx.globalAlpha = 0.45;
      ctx.drawImage(whiteOf(sp), -w / 2, -h, w, h);
      ctx.globalAlpha = 1;
    }
    ctx.setTransform(K, 0, 0, K, -this.left * K, -this.top * K);
    if (e.elite) {
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + foot, w * 0.46 + Math.sin(T * 6), w * 0.2, 0, 0, 7);
      ctx.strokeStyle = 'rgba(255,214,74,.95)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (e.def.beh === 'charge' && e.st === 1) {
      ctx.font = `800 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = OL;
      ctx.strokeText('!', e.x, cy - h / 2 - 4);
      ctx.fillStyle = '#ff4f6d';
      ctx.fillText('!', e.x, cy - h / 2 - 4);
    }
  }

  /** Héros illustré : cycle de course ou de repos, rebond, inclinaison et élan à l'attaque. */
  drawPet(c, T) {
    const ctx = this.ctx;
    const sp = this.S.pet[c.id];
    const ph = T * (c.moving ? 13 : 3);
    const hop = c.moving ? Math.abs(Math.sin(ph)) * 6 : 0;
    const sq = c.moving ? Math.cos(ph * 2) * 0.07 : Math.sin(ph) * 0.03;
    this.shadow(c.x, c.y + 11, 10 - hop * 0.5, 0.22);
    ctx.save();
    ctx.translate(c.x, c.y + 12 - hop);
    ctx.scale(c.face * (1 + sq), 1 - sq);
    ctx.rotate(c.moving ? 0.08 : 0);
    ctx.drawImage(sp.c, -sp.w / 2, -sp.h, sp.w, sp.h);
    ctx.restore();
  }

  /** Prépare l'animation d'un héros à l'avance (appelé dans les menus) : la partie démarre sans à-coup. */
  prepareHero(look) {
    this.baked = this.baked || {};
    return this.baked[look] || (this.baked[look] = bakeHero(image(`hero/${look}`), LEG_H[look.replace('_skin', '')]));
  }

  drawPlayer(g, T) {
    const ctx = this.ctx;
    const p = g.p;
    const A = this.prepareHero(this.look || g.heroId);
    const fury = g.furyT > 0;
    this.furyK = (this.furyK || 0) + ((fury ? 1 : 0) - (this.furyK || 0)) * 0.15;
    const moving = p.moving > 0.1;
    this.runK = (this.runK || 0) + ((moving ? 1 : 0) - (this.runK || 0)) * 0.25;
    const cyc = moving ? T * 2.6 : T * 0.75; // cycles par seconde
    const step = Math.abs(Math.sin(cyc * Math.PI * 2)); // deux appuis par cycle
    const hop = moving ? step * 4.5 : 0;
    const land = moving ? (1 - step) * 0.07 : 0;
    const at = g.t - (p.atkT ?? -9);
    const atk = at >= 0 && at < 0.22 ? Math.sin((at / 0.22) * Math.PI) : 0;
    if (this.furyK > 0.02) {
      // halo arc-en-ciel de la Frénésie ; il clignote quand elle va s'arrêter
      const a = this.furyK * (g.furyT < 1.6 && Math.sin(T * 26) > 0.2 ? 0.35 : 1);
      for (let q = 0; q < 3; q++) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 34 + q * 7 + Math.sin(T * 9 + q) * 2, 0, 7);
        ctx.strokeStyle = `hsla(${(T * 420 + q * 70) % 360},95%,66%,${a * (0.85 - q * 0.22)})`;
        ctx.lineWidth = 6;
        ctx.stroke();
      }
    }
    // traînée choisie dans les menus, ou étoiles pendant la Frénésie
    const tr = fury ? 'rainbow' : this.trail;
    if (tr && moving && T - (this.trailT || 0) > (fury ? 0.05 : 0.11)) {
      this.trailT = T;
      const sp = this.S.trail[tr];
      this.fx.push({ k: 'sprite', sp, x: p.x - p.faceX * 12 + (Math.random() - 0.5) * 12, y: p.y + 12 - p.faceY * 6 + (Math.random() - 0.5) * 8, vx: 0, vy: -12, t: 0, d: 0.65, r: sp.r });
    }
    this.shadow(p.x, p.y + 15, 15 - hop * 0.7, 0.25);
    ctx.save();
    ctx.translate(p.x, p.y + 19 - hop);
    ctx.scale(p.face, 1);
    ctx.translate(atk * 4, 0);
    ctx.rotate(this.runK * 0.09 + atk * 0.1);
    ctx.scale(1 + land + atk * 0.05, 1 - land - atk * 0.04);
    const big = 1 + this.furyK * 0.32;
    ctx.scale(big, big);
    if (!fury && (p.hitCd > 0.15 || p.inv > 0)) ctx.globalAlpha = Math.sin(T * 60) > 0 ? 0.5 : 1;
    const f = Math.floor((cyc % 1) * FRAMES) % FRAMES;
    const w = A.W * HERO_SIZE;
    const h = A.H * HERO_SIZE;
    ctx.drawImage((moving ? A.run : A.idle)[f], -w / 2, -h + A.pad * HERO_SIZE, w, h);
    ctx.restore();
    this.drawPlayerHp(p, 26);
  }

  /** Barre de PV sous les pieds. */
  drawPlayerHp(p, off) {
    const ctx = this.ctx;
    const bw = 34;
    const ratio = Math.max(0, p.hp / p.maxHp);
    const bx = p.x - bw / 2;
    const by = p.y + off;
    ctx.beginPath();
    ctx.roundRect(bx - 1.5, by - 1.5, bw + 3, 8, 4);
    ctx.fillStyle = OL;
    ctx.fill();
    if (ratio > 0) {
      ctx.beginPath();
      ctx.roundRect(bx, by, Math.max(3, bw * ratio), 5, 2.5);
      ctx.fillStyle = ratio > 0.35 ? '#7fe36a' : '#ff5f7a';
      ctx.fill();
    }
  }

  drawTele(f) {
    const ctx = this.ctx;
    const k = f.t / f.d;
    const a = 0.25 + 0.35 * Math.abs(Math.sin(k * 14));
    if (f.kind === 'circle') {
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, 7);
      ctx.fillStyle = `rgba(255,80,110,${a * 0.5})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r * k, 0, 7);
      ctx.strokeStyle = `rgba(255,60,90,${a + 0.2})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (f.kind === 'line') {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.ang);
      ctx.fillStyle = `rgba(255,80,110,${a * 0.6})`;
      ctx.fillRect(0, -f.w / 2, f.len, f.w);
      ctx.restore();
    }
  }

  drawFx(dt) {
    const ctx = this.ctx;
    const fx = this.fx;
    let j = 0;
    for (let i = 0; i < fx.length; i++) {
      const f = fx[i];
      f.t += dt;
      if (f.t >= f.d) continue;
      fx[j++] = f;
      const k = f.t / f.d;
      switch (f.k) {
        case 'text': {
          ctx.globalAlpha = 1 - k * k;
          ctx.font = `800 ${f.crit ? 17 : 12}px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = OL;
          const y = f.y - k * 26;
          ctx.strokeText(f.txt, f.x, y);
          ctx.fillStyle = f.crit ? '#ffe14d' : '#fff';
          ctx.fillText(f.txt, f.x, y);
          ctx.globalAlpha = 1;
          break;
        }
        case 'puff':
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vx *= 0.93;
          f.vy *= 0.93;
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (1 - k * 0.6), 0, 7);
          ctx.fillStyle = f.col;
          ctx.fill();
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = OL;
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        case 'squash': {
          const { sp } = f;
          const w = sp.w * f.s * (1 + k * 0.5);
          const h = sp.h * f.s * (1 - k * 0.85);
          ctx.globalAlpha = 1 - k * k;
          ctx.save();
          ctx.translate(f.x, f.y + f.r * 0.95);
          ctx.scale(f.face, 1);
          ctx.drawImage(sp.c, -w / 2, -h, w, h);
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        }
        case 'boom': {
          const { c } = this.S.shot.boom;
          const z = f.r * (0.45 + 0.65 * Math.sqrt(k));
          ctx.globalAlpha = Math.min(0.85, (1 - k) * 1.3);
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.a);
          ctx.drawImage(c, -z, -z, z * 2, z * 2);
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        }
        case 'sprite':
          f.y += f.vy * dt;
          ctx.globalAlpha = 1 - k * k;
          {
            const z = (f.r * 2) / Math.max(f.sp.w, f.sp.h);
            ctx.drawImage(f.sp.c, f.x - (f.sp.w * z) / 2, f.y - (f.sp.h * z) / 2, f.sp.w * z, f.sp.h * z);
          }
          ctx.globalAlpha = 1;
          break;
        case 'ring':
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (0.3 + 0.7 * k), 0, 7);
          ctx.lineWidth = 5 * (1 - k) + 1;
          ctx.strokeStyle = f.col;
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        case 'star':
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          f.vx *= 0.94;
          f.vy *= 0.94;
          ctx.globalAlpha = 1 - k;
          this.drawShot(this.S.shot.star, f.x, f.y, Math.atan2(f.vy, f.vx), f.r / 7);
          ctx.globalAlpha = 1;
          break;
        case 'slash': {
          // croissant : son bord bombé (à gauche sur l'image) balaie l'arc touché par le coup
          const { c, w, h } = this.S.shot.slash;
          const H = f.range * 2 * Math.min(1, Math.sin(Math.min(f.arc, Math.PI) / 2));
          const W = (w / h) * H;
          ctx.globalAlpha = Math.min(0.8, (1 - k) * 1.5);
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.ang + Math.PI + (k - 0.5) * f.arc * 0.35);
          ctx.drawImage(c, -f.range * (0.92 + 0.12 * k), -H / 2, W, H);
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        }
        case 'thrust': {
          // la brochette jaillit jusqu'à sa portée puis revient
          const { c, w, h } = f.evo ? this.S.shot.skewer_evo : this.S.shot.skewer;
          const reach = f.range * (0.45 + 0.6 * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62));
          const W = f.range;
          ctx.save();
          ctx.translate(f.p.x, f.p.y);
          ctx.rotate(f.a);
          if (Math.cos(f.a) < 0) ctx.scale(1, -1);
          ctx.globalAlpha = Math.min(1, (1 - k) * 3);
          ctx.drawImage(c, reach - W + 4, (-W * h) / w / 2, W, (W * h) / w);
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        }
        case 'zap': {
          // un éclair illustré tendu entre chaque cible
          const { c } = this.S.shot.bolt;
          ctx.globalAlpha = Math.min(1, (1 - k) * 1.6);
          for (let q = 1; q < f.pts.length; q++) {
            const a = f.pts[q - 1];
            const b = f.pts[q];
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            ctx.save();
            ctx.translate(a.x, a.y);
            ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
            ctx.scale(1, q % 2 ? 1 : -1);
            const t = 9 + Math.min(7, len * 0.06);
            ctx.drawImage(c, -6, -t, len + 12, t * 2);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
          break;
        }
        default:
          break;
      }
    }
    fx.length = j;
  }
}
