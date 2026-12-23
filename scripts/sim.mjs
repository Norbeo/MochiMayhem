// Simulation d'équilibrage : un bot joue N parties sans rendu et affiche des statistiques.
// Usage : node scripts/sim.mjs --runs 40 --stage meadow --hero mochi --meta 0 --seed 1 [--owned 3 | --all-weapons] [--verbose]
// Par défaut : l'arme de départ seulement (--owned N : N premiers héros achetés) et vue d'un téléphone, comme un nouveau joueur.
import { Game } from '../src/game/game.js';
import { bonusFromLevels } from '../src/meta/bonuses.js';
import { META_ORDER } from '../src/data/metaUpgrades.js';
import { WEAPON_ORDER } from '../src/data/weapons.js';
import { HERO_ORDER, weaponOwner } from '../src/data/heroes.js';
import { botInput, botChoose } from '../src/game/bot.js';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, arr) => {
  if (x.startsWith('--')) a.push([x.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return a;
}, []));
const RUNS = +(args.runs || 30);
const STAGE = args.stage || 'meadow';
const TIER = +(args.tier || 1);
const HERO = args.hero || 'mochi';
const METALV = +(args.meta || 0);
const SEED = +(args.seed || 1);
const DT = +(args.dt || 1 / 30);
const SKILL = +(args.skill ?? 1);
const MAXT = args.mode === 'endless' ? 1800 : 460;

export function runOne(seed, opts = {}) {
  const levels = {};
  for (const id of META_ORDER) levels[id] = opts.meta ?? METALV;
  const g = new Game({
    heroId: opts.hero || HERO, stageId: opts.stage || STAGE, tier: opts.tier || TIER, seed, mode: args.mode, rule: args.rule, heroLevel: +(args.hlv || 1),
    bonus: bonusFromLevels(levels), weapons: WEAPON_ORDER.filter((w) => args['all-weapons'] || HERO_ORDER.indexOf(weaponOwner(w)) < +(args.owned || 1) || weaponOwner(w) === (opts.hero || HERO)), fx: false,
  });
  g.view = { w: 330, h: 714 };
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
  s.evos = g.p.weapons.filter((w) => w.level > 6).length;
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
  console.log(`# stage=${STAGE} tier=${TIER} hero=${HERO} metaLv=${METALV} runs=${RUNS} skill=${SKILL} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  console.log(`victoires ${pct(res, (r) => r.won)} | durée moy ${fmtT(avg(res, (r) => r.time))} | médiane ${fmtT(times[times.length >> 1])} | victoire moy ${wins.length ? fmtT(avg(wins, (r) => r.time)) : '-'}`);
  console.log(`niveau moy ${avg(res, (r) => r.level).toFixed(1)} | kills moy ${avg(res, (r) => r.kills).toFixed(0)} | pièces ramassées ${avg(res, (r) => r.coinsPicked).toFixed(0)} | boss moy ${avg(res, (r) => r.bosses).toFixed(1)} | évolutions moy ${avg(res, (r) => r.evos).toFixed(2)}`);
  const buckets = [0, 60, 120, 180, 240, 300, 360, 999].map((b, i, arr) => [b, arr[i + 1]]).slice(0, -1);
  console.log('morts par tranche : ' + buckets.map(([a, b]) => `${fmtT(a)}-${b === 999 ? '+' : fmtT(b)}:${res.filter((r) => !r.won && r.time >= a && r.time < b).length}`).join('  '));
  if (args.verbose) res.forEach((r) => console.log(fmtT(r.time), r.won ? 'WIN' : 'dead', 'lv', r.level, 'kills', r.kills, 'boss', r.bosses, r.weapons.join(',')));
}
