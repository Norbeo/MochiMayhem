// Bot de test : esquive les ennemis, ramasse les gemmes, choisit les améliorations.
// Utilisé par la simulation d'équilibrage (Node) et par les tests Playwright (mode autoplay).

import { WEAPONS } from '../data/weapons.js';

export function botInput(g, skill = 1) {
  const p = g.p;
  let fx = 0;
  let fy = 0;
  const ranged = p.weapons.some((w) => ['wand', 'leaf', 'bomb', 'zap', 'bow'].includes(w.id));
  const R = ranged ? 150 : 70;
  g.grid.query(p.x, p.y, R, (e) => {
    if (e.dead) return;
    const dx = p.x - e.x;
    const dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d > R) return;
    const w = ((R - d) / R) * (e.boss ? 3 : e.elite ? 1.8 : 1) * (e.r / 12);
    fx += (dx / d) * w;
    fy += (dy / d) * w;
  });
  for (const list of [g.strikes, g.zones]) {
    for (const s of list) {
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > s.r + 26) continue;
      const w = 2.4 * (1.2 - d / (s.r + 26));
      fx += (dx / d) * w;
      fy += (dy / d) * w;
    }
  }
  for (const s of g.eshots) {
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 100) {
      // esquive latérale par rapport à la trajectoire du tir
      const sp = Math.hypot(s.vx, s.vy) || 1;
      const side = dx * (-s.vy / sp) + dy * (s.vx / sp) > 0 ? 1 : -1;
      fx += (-s.vy / sp) * side * 0.9;
      fy += (s.vx / sp) * side * 0.9;
    }
  }
  // gemmes proches
  let best = null;
  let bd = 260 * 260;
  for (const gm of g.gems) {
    const dx = gm.x - p.x;
    const dy = gm.y - p.y;
    const d = dx * dx + dy * dy;
    if (d < bd) {
      bd = d;
      best = gm;
    }
  }
  // combat de boss : rester à distance de tir (~190) au lieu de fuir indéfiniment
  const bs = g.boss;
  if (bs && !bs.dead) {
    const bx = bs.x - p.x;
    const by = bs.y - p.y;
    const bd = Math.hypot(bx, by) || 1;
    if (bd > 230) {
      fx += (bx / bd) * 1.3;
      fy += (by / bd) * 1.3;
    }
  }
  const danger = Math.hypot(fx, fy);
  let ax = 0;
  let ay = 0;
  if (best) {
    const d = Math.sqrt(bd) || 1;
    ax = (best.x - p.x) / d;
    ay = (best.y - p.y) / d;
  }
  for (const k of g.pickups) {
    if (k.kind === 'chest' || k.kind === 'heart') {
      const dx = k.x - p.x;
      const dy = k.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 320) {
        ax += (dx / d) * 1.2;
        ay += (dy / d) * 1.2;
      }
    }
  }
  if (!ranged && danger < 0.9) {
    const ne = g.grid.nearest(p.x, p.y, 220);
    if (ne) {
      const d = Math.hypot(ne.x - p.x, ne.y - p.y) || 1;
      ax += ((ne.x - p.x) / d) * 0.6;
      ay += ((ne.y - p.y) / d) * 0.6;
    }
  }
  const ga = g.t * 0.35;
  let mx = fx * 1.7 * skill + ax * (danger > 1.6 ? 0.2 : 0.8);
  let my = fy * 1.7 * skill + ay * (danger > 1.6 ? 0.2 : 0.8);
  if (Math.hypot(mx, my) < 0.05) {
    mx = Math.cos(ga) * 0.5;
    my = Math.sin(ga) * 0.5;
  }
  if (g.fury >= 1 && (g.boss || g.p.hp < g.p.maxHp * 0.5 || g.enemies.length > 45)) g.startFury();
  g.setInput(mx, my);
}

export function botChoose(g) {
  const sc = g.choices.map((c) => {
    if (c.evo) return 9;
    if (c.kind === 'weapon') return c.isNew ? 5 : 4 + c.level * 0.1;
    if (c.kind === 'passive') {
      const pr = { power: 3.4, quick: 3.2, heart: 3, sneaker: 2.4, regen: 2, magnet: 2, bubble: 2.6, wisdom: 2.2, clover: 2.2 };
      const pairs = g.p.weapons.some((w) => WEAPONS[w.id].evo.with === c.id && !g.p.passives[c.id]);
      return (pr[c.id] || 2) + (pairs ? 2 : 0);
    }
    return 0.5;
  });
  let bi = 0;
  sc.forEach((v, i) => { if (v > sc[bi]) bi = i; });
  g.choose(bi);
}
