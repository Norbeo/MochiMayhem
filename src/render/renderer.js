// Rendu Canvas du jeu : caméra, décor, entités, effets. Ne modifie jamais l'état du jeu.
import { whiteOf, OL } from './sprites.js';
import { bakeHero, FRAMES } from './heroAnim.js';
import { heroSprite } from '../art.js';

const HERO_SIZE = 58; // hauteur du héros en unités de jeu
const LEG_H = { boba: 0.2, cocoa: 0.24 };
import { ENEMIES } from '../data/enemies.js';

const TINT = {
  gumdrop: '#ff7aa8', lemonlet: '#ffe14d', pickleton: '#9ad65a', brocco: '#55b850', cupcake: '#d6b7ff',
  bat: '#b388ff', jelly: '#6ebeff', jellyMini: '#6ebeff', donut: '#ff8fb8',
};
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
    this.resize();
  }

  resize() {
    const c = this.canvas;
    const cssW = c.clientWidth || window.innerWidth;
    const cssH = c.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.max(1, Math.round(cssW * dpr));
    c.height = Math.max(1, Math.round(cssH * dpr));
    this.scale = Math.min(cssW / 330, cssH / 520) * dpr;
    this.view = { w: c.width / this.scale, h: c.height / this.scale };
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
    const t = document.createElement('canvas');
    t.width = t.height = 192;
    const x = t.getContext('2d');
    x.fillStyle = stage.colors.base;
    x.fillRect(0, 0, 192, 192);
    x.fillStyle = stage.colors.alt;
    for (const [px, py] of [[0, 0], [96, 96]]) {
      x.beginPath();
      x.roundRect(px + 6, py + 6, 84, 84, 22);
      x.fill();
    }
    x.fillStyle = stage.colors.edge;
    x.globalAlpha = 0.5;
    for (const [px, py] of [[30, 50], [140, 40], [60, 150], [150, 160], [100, 100]]) {
      x.beginPath();
      x.arc(px, py, 2.4, 0, 7);
      x.fill();
    }
    this.pattern = this.ctx.createPattern(t, 'repeat');
    if (this.pattern && this.pattern.setTransform) this.pattern.setTransform(new DOMMatrix().scale(0.5));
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
          if (this.countFx('text') < 34) this.fx.push({ k: 'text', x: ev.x + (Math.random() - 0.5) * 8, y: ev.y, t: 0, d: 0.65, txt: Math.round(ev.amount), crit: ev.crit });
          break;
        case 'kill': {
          const col = TINT[ev.id] || '#ffffff';
          const n = ev.boss ? 26 : 6;
          for (let k = 0; k < n; k++) {
            const a = Math.random() * 6.283;
            const sp = (ev.boss ? 120 : 60) * (0.4 + Math.random());
            this.fx.push({ k: 'puff', x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: 0.35 + Math.random() * 0.2, r: (ev.boss ? 7 : 3.5) * (0.6 + Math.random() * 0.7), col });
          }
          if (this.countFx('pop') < 24) this.fx.push({ k: 'pop', x: ev.x, y: ev.y, t: 0, d: 0.25, r: ev.r * 1.4, col });
          break;
        }
        case 'boom':
          this.fx.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, d: 0.4, r: ev.r, col: '#ffb36b' });
          this.fx.push({ k: 'pop', x: ev.x, y: ev.y, t: 0, d: 0.3, r: ev.r * 0.8, col: '#ffe08a' });
          for (let k = 0; k < 10; k++) {
            const a = Math.random() * 6.283;
            const sp = 40 + Math.random() * 120;
            this.fx.push({ k: 'puff', x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: 0.4, r: 3 + Math.random() * 3, col: '#ffb36b' });
          }
          break;
        case 'slash':
          this.fx.push({ k: 'slash', x: ev.x, y: ev.y, ang: ev.ang, range: ev.range, arc: ev.arc, t: 0, d: 0.2 });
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
            this.fx.push({ k: 'star', x: g.p.x, y: g.p.y, vx: Math.cos(a) * 110, vy: Math.sin(a) * 110, t: 0, d: 0.6, r: 5, col: '#fff3a6' });
          }
          break;
        case 'heal':
          for (let k = 0; k < 6; k++) this.fx.push({ k: 'star', x: ev.x + (Math.random() - 0.5) * 20, y: ev.y, vx: 0, vy: -50, t: 0, d: 0.6, r: 4, col: '#ff8fb8' });
          break;
        case 'evolve':
          for (let k = 0; k < 28; k++) {
            const a = (k / 28) * 6.283;
            const sp = 110 + (k % 3) * 60;
            this.fx.push({ k: 'star', x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, d: 0.9, r: 7, col: ['#ffd84a', '#ff9ec7', '#9fd4ff'][k % 3] });
          }
          this.fx.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, d: 0.8, r: 160, col: '#ffd84a' });
          break;
        case 'revive':
          this.fx.push({ k: 'ring', x: ev.x, y: ev.y, t: 0, d: 0.7, r: 220, col: '#ffffff' });
          break;
        case 'coin':
          this.fx.push({ k: 'star', x: ev.x, y: ev.y, vx: 0, vy: -40, t: 0, d: 0.4, r: 4, col: '#ffd84a' });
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
    this.cam.x += (p.x - this.cam.x) * k;
    this.cam.y += (p.y - this.cam.y) * k;
    const sh = g.shake;
    const cx = this.cam.x + (sh ? (Math.random() - 0.5) * sh : 0);
    const cy = this.cam.y + (sh ? (Math.random() - 0.5) * sh : 0);
    const vw = this.view.w;
    const vh = this.view.h;
    const left = cx - vw / 2;
    const top = cy - vh / 2;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = this.stage.colors.base;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, -left * this.scale, -top * this.scale);

    this.drawGround(left, top, vw, vh);

    const inView = (x, y, m) => x > left - m && x < left + vw + m && y > top - m && y < top + vh + m;

    // gemmes et objets
    for (let i = 0; i < g.gems.length; i++) {
      const gm = g.gems[i];
      if (!inView(gm.x, gm.y, 20)) continue;
      const sp = S.gem[gm.v < 3 ? 0 : gm.v < 10 ? 1 : 2];
      const bob = Math.sin(T * 5 + gm.ph) * 1.5;
      ctx.drawImage(sp.c, gm.x - sp.w / 2, gm.y - sp.h / 2 + bob, sp.w, sp.h);
    }
    for (let i = 0; i < g.pickups.length; i++) {
      const k2 = g.pickups[i];
      if (!inView(k2.x, k2.y, 30)) continue;
      const sp = S.pickup[k2.kind];
      const bob = Math.sin(T * 4 + k2.ph) * 2;
      const sc = k2.kind === 'chest' ? 1.1 : 0.9;
      this.shadow(k2.x, k2.y + sp.h * 0.35, sp.w * 0.4, 0.15);
      ctx.drawImage(sp.c, k2.x - (sp.w * sc) / 2, k2.y - (sp.h * sc) / 2 + bob, sp.w * sc, sp.h * sc);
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
    list.push(p);
    list.sort((a, b) => a.y - b.y);
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e === p) this.drawPlayer(g, T);
      else this.drawEnemy(e, T);
    }

    // armes : perles d'orbite, projectiles
    for (const w of p.weapons) {
      if (w.id === 'orbit') {
        for (let i = 0; i < w.pearls.length; i++) {
          const pr = w.pearls[i];
          ctx.beginPath();
          const evo = w.level > 6;
          const R = evo ? 10 : 8;
          ctx.arc(pr.x, pr.y + 1.5, R, 0, 7);
          ctx.fillStyle = 'rgba(0,0,0,.12)';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, R, 0, 7);
          ctx.fillStyle = evo ? '#9a6bff' : '#7a4a35';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = OL;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(pr.x - 2.5, pr.y - 2.8, 2.2, 0, 7);
          ctx.fillStyle = 'rgba(255,255,255,.7)';
          ctx.fill();
        }
      }
    }
    for (let i = 0; i < g.shots.length; i++) {
      const s = g.shots[i];
      if (s.kind === 'bolt') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(T * 9);
        const z = s.evo ? 15 : 10;
        ctx.drawImage(S.shot.bolt.c, -z, -z, z * 2, z * 2);
        ctx.restore();
      } else if (s.kind === 'leaf') {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.spin);
        const z = s.evo ? 17 : 12;
        ctx.drawImage(S.shot.leaf.c, -z, -z, z * 2, z * 2);
        ctx.restore();
      } else if (s.kind === 'bomb') {
        this.shadow(s.x, s.y + 4, 8, 0.2);
        ctx.beginPath();
        ctx.arc(s.tx, s.ty, s.radius, 0, 7);
        ctx.strokeStyle = 'rgba(255,120,80,.4)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.drawImage(S.shot.bomb.c, s.x - 12, s.y - s.h - 16, 24, 28);
      }
    }
    for (let i = 0; i < g.eshots.length; i++) {
      const s = g.eshots[i];
      const sp = S.shot.spit;
      ctx.drawImage(sp.c, s.x - s.r * 1.5, s.y - s.r * 1.5, s.r * 3, s.r * 3);
    }

    // effets
    this.drawFx(dt);
    for (const e of g.enemies) if (e.boss && !e.dead) this.drawPointer(e.x, e.y, cx, cy, vw, vh, '#ff3b6b');
    for (const k2 of g.pickups) if (k2.kind === 'chest') this.drawPointer(k2.x, k2.y, cx, cy, vw, vh, '#ffd84a');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  drawGround(left, top, vw, vh) {
    const ctx = this.ctx;
    const S = this.S;
    // sol
    if (this.pattern) {
      ctx.fillStyle = this.pattern;
      ctx.fillRect(left - 2, top - 2, vw + 4, vh + 4);
    }
    // décors
    const decos = S.deco[this.stageId];
    const CELL = 120;
    const x0 = Math.floor(left / CELL) - 1;
    const x1 = Math.floor((left + vw) / CELL) + 1;
    const y0 = Math.floor(top / CELL) - 1;
    const y1 = Math.floor((top + vh) / CELL) + 1;
    for (let gx = x0; gx <= x1; gx++) {
      for (let gy = y0; gy <= y1; gy++) {
        const h = hash2(gx, gy, this.seed);
        if (h % 100 > 42) continue;
        const d = decos[(h >>> 8) % decos.length];
        const dx = gx * CELL + (h % 83) + 10;
        const dy = gy * CELL + ((h >>> 5) % 79) + 10;
        ctx.drawImage(d.c, dx, dy, d.w, d.h);
      }
    }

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
    ctx.fillStyle = this.stage.colors.base;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.scale, 0, 0, this.scale, -left * this.scale, -top * this.scale);
    this.drawGround(left, top, vw, vh);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  shadow(x, y, r, a = 0.18) {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.4, 0, 0, 7);
    ctx.fillStyle = `rgba(60,30,80,${a})`;
    ctx.fill();
  }

  drawEnemy(e, T) {
    const ctx = this.ctx;
    const S = this.S;
    let sp;
    let s;
    if (e.boss) {
      sp = S.boss[e.id];
      s = e.r / (ENEMIES[e.bossDef.base].r * 3.4);
    } else {
      sp = S.enemy[e.def.sprite || e.def.id];
      s = e.r / e.def.r;
    }
    const wob = Math.sin(T * (e.boss ? 5 : 9) + e.ph);
    const w = sp.w * s;
    const h = sp.h * s;
    this.shadow(e.x, e.y + e.r * 0.8, e.r * 0.95, 0.2);
    ctx.save();
    ctx.translate(e.x, e.y + (e.boss ? e.r * 0.15 : 0));
    const flip = e.fx < 0 ? -1 : 1;
    ctx.scale(flip * (1 + wob * 0.05), 1 - wob * 0.05);
    if (e.def.beh === 'fly') ctx.rotate(Math.sin(T * 12 + e.ph) * 0.12);
    if (e.st === 1 && e.def.beh === 'charge') ctx.translate((Math.random() - 0.5) * 2, 0);
    const dy = -h * 0.5 - (e.def.beh === 'fly' ? 6 : 0);
    ctx.drawImage(sp.c, -w / 2, dy, w, h);
    if (e.flash > 0) {
      ctx.globalAlpha = 0.85;
      ctx.drawImage(whiteOf(sp), -w / 2, dy, w, h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (e.elite && !e.boss) {
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r + 4 + Math.sin(T * 6) * 1.2, 0, 7);
      ctx.strokeStyle = 'rgba(255,214,74,.85)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }
    if (e.def.beh === 'charge' && e.st === 1) {
      ctx.fillStyle = '#ff4f6d';
      ctx.font = `800 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', e.x, e.y - e.r - 8);
    }
  }

  /** Héros illustré : cycle de course ou de repos, rebond, inclinaison et élan à l'attaque. */
  drawHeroArt(g, T, img) {
    const ctx = this.ctx;
    const p = g.p;
    this.baked = this.baked || {};
    const A = this.baked[g.heroId] || (this.baked[g.heroId] = bakeHero(img, LEG_H[g.heroId]));
    const moving = p.moving > 0.1;
    this.runK = (this.runK || 0) + ((moving ? 1 : 0) - (this.runK || 0)) * 0.25;
    const cyc = moving ? T * 2.6 : T * 0.75; // cycles par seconde
    const step = Math.abs(Math.sin(cyc * Math.PI * 2)); // deux appuis par cycle
    const hop = moving ? step * 4.5 : 0;
    const land = moving ? (1 - step) * 0.07 : 0;
    const at = g.t - (p.atkT ?? -9);
    const atk = at >= 0 && at < 0.22 ? Math.sin((at / 0.22) * Math.PI) : 0;
    this.shadow(p.x, p.y + 15, 15 - hop * 0.7, 0.25);
    ctx.save();
    ctx.translate(p.x, p.y + 19 - hop);
    ctx.scale(p.face, 1);
    ctx.translate(atk * 4, 0);
    ctx.rotate(this.runK * 0.09 + atk * 0.1);
    ctx.scale(1 + land + atk * 0.05, 1 - land - atk * 0.04);
    if (p.hitCd > 0.15 || p.inv > 0) ctx.globalAlpha = Math.sin(T * 60) > 0 ? 0.5 : 1;
    const f = Math.floor((cyc % 1) * FRAMES) % FRAMES;
    const w = A.W * HERO_SIZE;
    const h = A.H * HERO_SIZE;
    ctx.drawImage((moving ? A.run : A.idle)[f], -w / 2, -h + A.pad * HERO_SIZE, w, h);
    ctx.restore();
  }

  drawPlayer(g, T) {
    const p = g.p;
    const art = heroSprite(g.heroId);
    if (art) this.drawHeroArt(g, T, art);
    else this.drawHeroCode(g, T);
    this.drawPlayerHp(p, art ? 26 : 22);
  }

  drawHeroCode(g, T) {
    const ctx = this.ctx;
    const p = g.p;
    const sp = this.S.hero[g.heroId];
    const s = 0.82;
    const w = sp.w * s;
    const h = sp.h * s;
    const moving = p.moving > 0.1;
    const bob = moving ? Math.abs(Math.sin(T * 14)) * 3 : Math.sin(T * 3) * 0.8;
    this.shadow(p.x, p.y + 14, 12, 0.25);
    ctx.save();
    ctx.translate(p.x, p.y + 17 - bob);
    if (moving) ctx.rotate(Math.sin(T * 14) * 0.07);
    if (p.hitCd > 0.15 || p.inv > 0) ctx.globalAlpha = Math.sin(T * 60) > 0 ? 0.5 : 1;
    ctx.scale(p.face, 1);
    ctx.drawImage(sp.c, -w / 2, -h, w, h);
    ctx.restore();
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
        case 'pop':
          ctx.globalAlpha = (1 - k) * 0.7;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * (0.5 + k * 0.7), 0, 7);
          ctx.fillStyle = f.col;
          ctx.fill();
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
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.t * 8);
          ctx.beginPath();
          for (let q = 0; q < 8; q++) {
            const r = q % 2 ? f.r * 0.45 : f.r;
            const a = (q * Math.PI) / 4;
            if (q) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.moveTo(r, 0);
          }
          ctx.closePath();
          ctx.fillStyle = f.col;
          ctx.fill();
          ctx.lineWidth = 1.2;
          ctx.strokeStyle = OL;
          ctx.stroke();
          ctx.restore();
          ctx.globalAlpha = 1;
          break;
        case 'slash':
          ctx.globalAlpha = (1 - k) * 0.9;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.range * (0.7 + 0.3 * k), f.ang - f.arc / 2, f.ang + f.arc / 2);
          ctx.lineWidth = 12 * (1 - k) + 2;
          ctx.strokeStyle = '#ffd1e8';
          ctx.stroke();
          ctx.lineWidth = 4 * (1 - k);
          ctx.strokeStyle = '#fff';
          ctx.stroke();
          ctx.globalAlpha = 1;
          break;
        case 'zap': {
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          for (let q = 0; q < f.pts.length; q++) {
            const pt = f.pts[q];
            if (q === 0) ctx.moveTo(pt.x, pt.y);
            else {
              const pv = f.pts[q - 1];
              const mx = (pt.x + pv.x) / 2 + (Math.random() - 0.5) * 12;
              const my = (pt.y + pv.y) / 2 + (Math.random() - 0.5) * 12;
              ctx.lineTo(mx, my);
              ctx.lineTo(pt.x, pt.y);
            }
          }
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#ffe14d';
          ctx.stroke();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#fff';
          ctx.stroke();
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
