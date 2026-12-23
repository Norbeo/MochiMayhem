// Logique des 8 armes : recharge, tirs, zones. Les stats utiles sont mises en cache dans w.st.
import { WEAPONS } from '../data/weapons.js';

export function makeWeapon(id, idx) {
  return { id, idx, level: 1, cd: 0.25, angle: Math.random() * 6.28, pend: 0, ang: 0, st: null, pearls: [] };
}

export function refreshWeaponStats(g, w) {
  const s = { ...WEAPONS[w.id].levels[w.level - 1] };
  s.dmg *= g.stats.dmg;
  if (s.cd !== undefined) s.cd *= g.stats.cd;
  for (const k of ['radius', 'range', 'dist']) if (s[k]) s[k] *= g.stats.area;
  w.st = s;
}

const tmpK = [];
function nearestK(g, k, maxR) {
  tmpK.length = 0;
  const p = g.p;
  const m2 = maxR * maxR;
  for (let i = 0; i < g.enemies.length; i++) {
    const e = g.enemies[i];
    if (e.dead) continue;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = dx * dx + dy * dy;
    if (d > m2) continue;
    let j = tmpK.length;
    if (j < k) tmpK.push(null);
    else if (d >= tmpK[k - 1].d) continue;
    else j = k - 1;
    while (j > 0 && tmpK[j - 1].d > d) {
      tmpK[j] = tmpK[j - 1];
      j--;
    }
    tmpK[j] = { e, d };
  }
  return tmpK;
}

export function updateWeapon(g, w, dt) {
  const s = w.st;
  const p = g.p;
  switch (w.id) {
    case 'wand': {
      w.cd -= dt;
      if (w.cd > 0) return;
      const t = nearestK(g, s.count, 340);
      if (!t.length) {
        w.cd = 0.1;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      const n = t.length;
      for (let i = 0; i < s.count; i++) {
        const e = t[i % n].e;
        let a = Math.atan2(e.y - p.y, e.x - p.x);
        if (i >= n) a += (i - n + 1) * 0.2 * (i % 2 ? 1 : -1);
        g.shots.push({
          kind: 'bolt', x: p.x, y: p.y, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, dmg: s.dmg, r: 6,
          life: 1.6, pierce: s.pierce, evo: w.level > 6, hits: [], tgt: null, tt: 0, dead: false,
        });
      }
      break;
    }
    case 'orbit': {
      w.angle += s.spin * dt;
      const n = s.count;
      w.pearls.length = n;
      for (let i = 0; i < n; i++) {
        const a = w.angle + (i * Math.PI * 2) / n;
        const px = p.x + Math.cos(a) * s.radius;
        const py = p.y + Math.sin(a) * s.radius;
        const pr = w.pearls[i] || (w.pearls[i] = { x: 0, y: 0 });
        pr.x = px;
        pr.y = py;
        g.grid.query(px, py, 24, (e) => {
          if (e.dead || e.wcd[w.idx] > 0) return;
          const dx = e.x - px;
          const dy = e.y - py;
          const rr = e.r + 9;
          if (dx * dx + dy * dy > rr * rr) return;
          e.wcd[w.idx] = 0.45;
          g.hitEnemy(e, s.dmg, px, py, 90);
        });
      }
      break;
    }
    case 'slash': {
      if (w.pend > 0) {
        w.pend -= dt;
        if (w.pend <= 0) swing(g, w, w.ang + Math.PI);
      }
      w.cd -= dt;
      if (w.cd > 0) return;
      const e = g.grid.nearest(p.x, p.y, s.range + 70);
      if (!e) {
        w.cd = 0.08;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      w.ang = Math.atan2(e.y - p.y, e.x - p.x);
      swing(g, w, w.ang);
      if (s.double) w.pend = 0.22;
      break;
    }
    case 'leaf': {
      w.cd -= dt;
      if (w.cd > 0) return;
      const t = nearestK(g, 1, 300);
      if (!t.length) {
        w.cd = 0.1;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      const base = Math.atan2(t[0].e.y - p.y, t[0].e.x - p.x);
      for (let i = 0; i < s.count; i++) {
        const a = base + (i * Math.PI * 2) / s.count;
        g.shots.push({
          kind: 'leaf', x: p.x, y: p.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, sp: 210, dmg: s.dmg, r: 10,
          dist: s.dist, trav: 0, out: true, life: 5, evo: w.level > 6, spin: 0, widx: w.idx, dead: false,
        });
      }
      break;
    }
    case 'bow': {
      // flèches rapides en ligne droite qui traversent tout
      w.cd -= dt;
      if (w.cd > 0) return;
      const t = nearestK(g, 1, 300);
      if (!t.length) {
        w.cd = 0.1;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      const base = Math.atan2(t[0].e.y - p.y, t[0].e.x - p.x);
      for (let i = 0; i < s.count; i++) {
        const a = base + (i - (s.count - 1) / 2) * 0.2;
        g.shots.push({
          kind: 'arrow', x: p.x, y: p.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, dmg: s.dmg, r: 9,
          life: s.dist / 430, evo: w.level > 6, hits: [], dead: false,
        });
      }
      break;
    }
    case 'spear': {
      // rafale d'estocs : chaque coup vise l'ennemi le plus proche du moment
      if (w.pend > 0) {
        w.ang -= dt;
        if (w.ang <= 0) thrust(g, w);
      }
      w.cd -= dt;
      if (w.cd > 0 || w.pend > 0) return;
      if (!g.grid.nearest(p.x, p.y, s.range + 30)) {
        w.cd = 0.08;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      w.pend = s.strikes;
      thrust(g, w);
      break;
    }
    case 'bomb': {
      w.cd -= dt;
      if (w.cd > 0) return;
      const t = nearestK(g, 12, 300);
      if (!t.length) {
        w.cd = 0.1;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      for (let i = 0; i < s.count; i++) {
        const e = t[Math.min(t.length - 1, Math.floor(g.rng() * t.length))].e;
        const dmg = s.dmg;
        const radius = s.radius;
        const tx = e.x;
        const ty = e.y;
        g.later(i * 0.14, () => {
          if (g.state === 'dead') return;
          g.shots.push({ kind: 'bomb', sx: p.x, sy: p.y, tx, ty, x: p.x, y: p.y, h: 0, t: 0, dur: 0.65, dmg, radius, evo: w.level > 6, dead: false });
        });
      }
      break;
    }
    case 'zap': {
      w.cd -= dt;
      if (w.cd > 0) return;
      const t = nearestK(g, 12, 300);
      if (!t.length) {
        w.cd = 0.1;
        return;
      }
      w.cd = s.cd;
      p.atkT = g.t;
      const hit = [];
      const pool = t.map((x) => x.e);
      for (let k = 0; k < s.strikes; k++) {
        let cur = pool.find((e) => !e.dead && !hit.includes(e.uid));
        if (!cur) break;
        const pts = g.fxOn ? [{ x: p.x, y: p.y - 14 }] : null;
        for (let j = 0; j <= s.chain && cur; j++) {
          hit.push(cur.uid);
          if (pts) pts.push({ x: cur.x, y: cur.y });
          g.hitEnemy(cur, s.dmg, cur.x, cur.y, 0);
          const from = cur;
          cur = g.grid.nearest(from.x, from.y, 120, (e) => !hit.includes(e.uid));
        }
        if (pts) g.emit('zap', { pts });
      }
      break;
    }
    default:
      break;
  }
}

function thrust(g, w) {
  const s = w.st;
  const p = g.p;
  w.pend--;
  w.ang = 0.09; // délai avant le coup suivant
  const e = g.grid.nearest(p.x, p.y, s.range + 60);
  if (e) w.angle = Math.atan2(e.y - p.y, e.x - p.x);
  const a = w.angle + (w.pend % 2 ? 0.16 : -0.16) * (s.strikes > 1 ? 1 : 0);
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  g.emit('thrust', { x: p.x, y: p.y, ang: a, range: s.range, evo: w.level > 6 });
  g.grid.query(p.x, p.y, s.range + 30, (o) => {
    if (o.dead) return;
    const dx = o.x - p.x;
    const dy = o.y - p.y;
    const along = dx * ux + dy * uy;
    if (along < -o.r || along > s.range + o.r || Math.abs(dy * ux - dx * uy) > 15 + o.r) return;
    g.hitEnemy(o, s.dmg, p.x, p.y, 130);
  });
}

function swing(g, w, ang) {
  const s = w.st;
  const p = g.p;
  g.emit('slash', { x: p.x, y: p.y, ang, range: s.range, arc: s.arc });
  const half = s.arc / 2;
  g.grid.query(p.x, p.y, s.range + 30, (e) => {
    if (e.dead) return;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > s.range + e.r) return;
    let da = Math.atan2(dy, dx) - ang;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > half && d > e.r + 14) return;
    g.hitEnemy(e, s.dmg, p.x, p.y, 150);
  });
}
