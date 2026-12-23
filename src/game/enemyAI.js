// Comportements des ennemis et des boss.
import { CELL } from './grid.js';
import { Grid } from './grid.js';

function separate(g, e, dt) {
  const cx = Math.floor(e.x / CELL);
  const cy = Math.floor(e.y / CELL);
  let px = 0;
  let py = 0;
  let n = 0;
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      const arr = g.grid.cells.get(Grid.key(cx + ox, cy + oy));
      if (!arr) continue;
      for (let i = 0; i < arr.length && n < 14; i++) {
        const o = arr[i];
        if (o === e || o.dead || o.boss) continue;
        const dx = e.x - o.x;
        const dy = e.y - o.y;
        const rr = (e.r + o.r) * 0.9;
        const d2 = dx * dx + dy * dy;
        if (d2 < rr * rr && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const f = (rr - d) / rr;
          px += (dx / d) * f;
          py += (dy / d) * f;
          n++;
        }
      }
    }
  }
  if (n) {
    e.x += px * 70 * dt;
    e.y += py * 70 * dt;
  }
}

export function updateEnemy(g, e, dt) {
  const p = g.p;
  if (e.flash > 0) e.flash -= dt;
  for (let i = 0; i < 4; i++) if (e.wcd[i] > 0) e.wcd[i] -= dt;
  if (e.kx !== 0 || e.ky !== 0) {
    e.x += e.kx * dt;
    e.y += e.ky * dt;
    const f = Math.exp(-9 * dt);
    e.kx *= f;
    e.ky *= f;
    if (Math.abs(e.kx) < 1 && Math.abs(e.ky) < 1) e.kx = e.ky = 0;
  }
  let dx = p.x - e.x;
  let dy = p.y - e.y;
  let d = Math.hypot(dx, dy) || 1;
  if (d > g.spawnR * 2.2) {
    const pos = g.spawnPos(g.spawnR + 20);
    e.x = pos.x;
    e.y = pos.y;
    return;
  }
  const nx = dx / d;
  const ny = dy / d;
  const sp = e.speed;
  let vx = nx * sp;
  let vy = ny * sp;
  switch (e.def.beh) {
    case 'zigzag': {
      const w = Math.sin(g.t * 5 + e.ph) * sp * 0.9;
      vx += -ny * w;
      vy += nx * w;
      break;
    }
    case 'fly': {
      const w = Math.sin(g.t * 6 + e.ph) * sp * 0.8;
      vx += -ny * w;
      vy += nx * w;
      break;
    }
    case 'ranged': {
      if (d < 175) {
        const s = Math.sin(e.ph) > 0 ? 1 : -1;
        vx = -ny * s * sp * 0.6 - nx * sp * 0.15;
        vy = nx * s * sp * 0.6 - ny * sp * 0.15;
      }
      e.tm -= dt;
      if (e.tm <= 0 && d < 300) {
        e.tm = 2.4 + g.rng() * 0.8;
        g.fireEnemyShot(e.x, e.y, Math.atan2(dy, dx), 105, e.def.shot * g.dmgScale(), 5, 4);
      }
      break;
    }
    case 'charge': {
      if (e.st === 0) {
        e.tm -= dt;
        if (e.tm <= 0 && d < 280) {
          e.st = 1;
          e.tm = 0.55;
          e.dirx = nx;
          e.diry = ny;
        }
      } else if (e.st === 1) {
        vx = vy = 0;
        e.tm -= dt;
        if (e.tm <= 0) {
          e.st = 2;
          e.tm = 0.65;
        }
      } else {
        vx = e.dirx * sp * 4.6;
        vy = e.diry * sp * 4.6;
        e.tm -= dt;
        if (e.tm <= 0) {
          e.st = 0;
          e.tm = 2.5 + g.rng() * 1.5;
        }
      }
      break;
    }
    default:
      break;
  }
  e.x += vx * dt;
  e.y += vy * dt;
  e.fx = nx;
  if (e.def.beh !== 'fly') separate(g, e, dt);
  if (d < e.r + p.r * 0.8) g.damagePlayer(e.dmg);
}

export function updateBoss(g, e, dt) {
  const p = g.p;
  const def = e.bossDef;
  if (e.flash > 0) e.flash -= dt;
  for (let i = 0; i < 4; i++) if (e.wcd[i] > 0) e.wcd[i] -= dt;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  // distancé par le joueur : le boss revient au bord de l'écran au lieu de rester perdu derrière
  if (d > g.spawnR * 1.5 && e.dashSt === 0 && e.stun <= 0) {
    const pos = g.spawnPos(g.spawnR * 0.85);
    e.x = pos.x;
    e.y = pos.y;
    return;
  }
  const nx = dx / d;
  const ny = dy / d;
  e.fx = nx;
  let moveX = nx * e.speed;
  let moveY = ny * e.speed;
  if (d < e.r + 30) {
    moveX *= 0.2;
    moveY *= 0.2;
  }
  if (e.pose > 0) e.pose -= dt; // durée d'affichage de la pose d'attaque
  if (e.stun > 0) {
    e.stun -= dt;
    moveX = moveY = 0;
  }
  if (e.dashSt === 1) {
    moveX = moveY = 0;
    e.dashT -= dt;
    if (e.dashT <= 0) {
      e.dashSt = 2;
      e.dashT = 0.7;
    }
  } else if (e.dashSt === 2) {
    moveX = e.dirx * e.speed * 7;
    moveY = e.diry * e.speed * 7;
    e.dashT -= dt;
    if (e.dashT <= 0) e.dashSt = 0;
  }
  e.x += moveX * dt;
  e.y += moveY * dt;

  for (let i = 0; i < def.patterns.length; i++) {
    const name = def.patterns[i];
    if (name === 'spiral') {
      if (e.spiral > 0) {
        e.spiral -= dt;
        e.spCd = (e.spCd || 0) - dt;
        if (e.spCd <= 0) {
          e.spCd = 0.09;
          e.ang += 0.42;
          g.fireEnemyShot(e.x, e.y, e.ang, 100, e.dmg * 0.4, 5, 5);
          g.fireEnemyShot(e.x, e.y, e.ang + Math.PI, 100, e.dmg * 0.4, 5, 5);
        }
      }
    }
    e.pt[i] -= dt;
    if (e.pt[i] > 0) continue;
    e.pose = name === 'spiral' ? 3 : name === 'dash' ? 1.6 : name === 'slam' ? 1.3 : 0.7;
    switch (name) {
      case 'dash':
        if (e.dashSt === 0 && d < 520) {
          e.dashSt = 1;
          e.dashT = 0.85;
          e.dirx = nx;
          e.diry = ny;
          g.emit('tele', { kind: 'line', x: e.x, y: e.y, ang: Math.atan2(ny, nx), len: e.speed * 7 * 0.7 + 30, t: 0.85, w: e.r * 2 });
          e.pt[i] = 4.4;
        } else e.pt[i] = 0.5;
        break;
      case 'ring': {
        const n = 10 + Math.floor(g.t / 90);
        const off = g.rng() * 6.28;
        for (let k = 0; k < n; k++) g.fireEnemyShot(e.x, e.y, off + (k / n) * 6.283, 95, e.dmg * 0.5, 6, 4.5);
        e.pt[i] = 3.4 - Math.min(1, g.t / 300) * 0.8;
        break;
      }
      case 'spiral':
        e.spiral = 3;
        e.pt[i] = 6.5;
        break;
      case 'summon': {
        const ids = Object.keys(g.currentPool()).filter((k) => ['gumdrop', 'lemonlet', 'jelly', 'bat', 'ember', 'emberBat'].includes(k));
        const pickId = ids.length ? ids[(g.rng() * ids.length) | 0] : 'gumdrop';
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * 6.283;
          g.spawnEnemy(pickId, e.x + Math.cos(a) * (e.r + 20), e.y + Math.sin(a) * (e.r + 20), { force: true });
        }
        e.pt[i] = 7;
        break;
      }
      case 'slam': {
        e.stun = 0.95;
        const rad = 108;
        g.emit('tele', { kind: 'circle', x: e.x, y: e.y, r: rad, t: 0.95 });
        g.later(0.95, () => {
          if (e.dead || g.state === 'dead') return;
          g.emit('boom', { x: e.x, y: e.y, r: rad });
          g.shake = 8;
          if (Math.hypot(p.x - e.x, p.y - e.y) < rad + p.r) g.damagePlayer(e.dmg * 1.1);
          for (let k = 0; k < 8; k++) g.fireEnemyShot(e.x, e.y, (k / 8) * 6.283, 110, e.dmg * 0.4, 6, 3.5);
        });
        e.pt[i] = 5;
        break;
      }
      default:
        e.pt[i] = 5;
    }
  }
  if (d < e.r + p.r * 0.8) g.damagePlayer(e.dmg);
}
