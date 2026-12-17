// Simulation d'équilibrage : un bot joue N parties sans rendu et affiche des statistiques.
// Usage : node scripts/sim.mjs --runs 40 --stage meadow --hero mochi --meta 0 --seed 1 [--verbose]
import { Game } from '../src/game/game.js';
import { bonusFromLevels } from '../src/meta/bonuses.js';
import { META_ORDER } from '../src/data/metaUpgrades.js';
import { WEAPON_ORDER } from '../src/data/weapons.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => {
  if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));
const RUNS = +(args.runs || 30);
const STAGE = args.stage || 'meadow';
const HERO = args.hero || 'mochi';
const METALV = +(args.meta || 0);
const SEED = +(args.seed || 1);
const DT = +(args.dt || 1 / 30);
const SKILL = +(args.skill ?? 1);
const MAXT = 460;

export function botInput(g, skill = 1) {
  const p = g.p;
  let fx = 0;
  let fy = 0;
  const ranged = p.weapons.some((w) => ['wand', 'leaf', 'bomb', 'zap'].includes(w.id));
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
  g.setInput(mx, my);
}

export function botChoose(g) {
  const sc = g.choices.map((c) => {
    if (c.kind === 'weapon') return c.level === 1 ? 5 : 4 + c.level * 0.1;
    if (c.kind === 'passive') {
      const pr = { power: 3.4, quick: 3.2, heart: 3, sneaker: 2.4, regen: 2, magnet: 2, bubble: 2.6, wisdom: 2.2, clover: 2.2 };
      return pr[c.id] || 2;
    }
    return 0.5;
  });
  let bi = 0;
  sc.forEach((v, i) => { if (v > sc[bi]) bi = i; });
  g.choose(bi);
}

export function runOne(seed, opts = {}) {
  const levels = {};
  for (const id of META_ORDER) levels[id] = opts.meta ?? METALV;
  const g = new Game({
    heroId: opts.hero || HERO, stageId: opts.stage || STAGE, seed,
    bonus: bonusFromLevels(levels), weapons: WEAPON_ORDER, fx: false,
  });
  const skill = opts.skill ?? SKILL;
  const dt = opts.dt || DT;
  let steps = 0;
  while (g.t < MAXT) {
    if (g.state === 'levelup') botChoose(g);
    else if (g.state === 'dead') break;
    else if (g.state === 'won') break;
    else {
      botInput(g, skill);
      g.update(dt);
    }
    if (++steps > 400000) break;
  }
  const s = g.summary();
  s.hpAtEnd = g.p.hp;
  s.milestones = {};
  return s;
}

function pct(a, f) { return (100 * a.filter(f).length / a.length).toFixed(0) + '%'; }
function avg(a, f) { return (a.reduce((x, y) => x + f(y), 0) / a.length); }
function fmtT(t) { return `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`; }

if (process.argv[1] && process.argv[1].endsWith('sim.mjs')) {
  const t0 = Date.now();
  const res = [];
  for (let i = 0; i < RUNS; i++) res.push(runOne(SEED + i * 7919));
  const times = res.map((r) => r.time).sort((a, b) => a - b);
  const wins = res.filter((r) => r.won);
  console.log(`# stage=${STAGE} hero=${HERO} metaLv=${METALV} runs=${RUNS} skill=${SKILL} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  console.log(`victoires ${pct(res, (r) => r.won)} | durée moy ${fmtT(avg(res, (r) => r.time))} | médiane ${fmtT(times[times.length >> 1])} | victoire moy ${wins.length ? fmtT(avg(wins, (r) => r.time)) : '-'}`);
  console.log(`niveau moy ${avg(res, (r) => r.level).toFixed(1)} | kills moy ${avg(res, (r) => r.kills).toFixed(0)} | pièces ramassées ${avg(res, (r) => r.coinsPicked).toFixed(0)} | boss moy ${avg(res, (r) => r.bosses).toFixed(1)}`);
  const buckets = [0, 60, 120, 180, 240, 300, 360, 999].map((b, i, arr) => [b, arr[i + 1]]).slice(0, -1);
  console.log('morts par tranche : ' + buckets.map(([a, b]) => `${fmtT(a)}-${b === 999 ? '+' : fmtT(b)}:${res.filter((r) => !r.won && r.time >= a && r.time < b).length}`).join('  '));
  if (args.verbose) res.forEach((r) => console.log(fmtT(r.time), r.won ? 'WIN' : 'dead', 'lv', r.level, 'kills', r.kills, 'boss', r.bosses, r.weapons.join(',')));
}
