// Succès : conditions calculées à partir des stats persistantes.
import { HERO_ORDER } from '../data/heroes.js';
import { WEAPON_ORDER } from '../data/weapons.js';
import { META_MAX } from '../data/metaUpgrades.js';
import { STAGE_ORDER, TIERS } from '../data/stages.js';
import { ownsWeapon } from './progress.js';

const maxMeta = (s) => Math.max(0, ...Object.values(s.metaLv));

const worldGems = (s) => STAGE_ORDER.reduce((n, id) => n + s.stages[id].tier, 0);

export const ACHIEVEMENTS = [
  { id: 'first_run', reward: 30, prog: (s) => [s.stats.runs, 1] },
  { id: 'runs_25', reward: 100, prog: (s) => [s.stats.runs, 25] },
  { id: 'runs_100', reward: 300, prog: (s) => [s.stats.runs, 100] },
  { id: 'kills_500', reward: 60, prog: (s) => [s.stats.kills, 500] },
  { id: 'kills_5000', reward: 200, prog: (s) => [s.stats.kills, 5000] },
  { id: 'kills_25000', reward: 600, prog: (s) => [s.stats.kills, 25000] },
  { id: 'first_win', reward: 150, prog: (s) => [s.stats.wins, 1] },
  { id: 'wins_10', reward: 400, prog: (s) => [s.stats.wins, 10] },
  { id: 'boss_1', reward: 60, prog: (s) => [s.stats.bosses, 1] },
  { id: 'boss_25', reward: 300, prog: (s) => [s.stats.bosses, 25] },
  { id: 'level_15', reward: 80, prog: (s) => [s.stats.maxLevel, 15] },
  { id: 'level_25', reward: 250, prog: (s) => [s.stats.maxLevel, 25] },
  { id: 'heroes_2', reward: 100, prog: (s) => [s.heroes.length, 2] },
  { id: 'heroes_all', reward: 800, prog: (s) => [s.heroes.length, HERO_ORDER.length] },
  { id: 'weapons_all', reward: 500, prog: (s) => [WEAPON_ORDER.filter((w) => ownsWeapon(s, w)).length, WEAPON_ORDER.length] },
  { id: 'meta_max', reward: 400, prog: (s) => [maxMeta(s), META_MAX] },
  { id: 'cave_win', reward: 250, prog: (s) => [s.stages.cave.wins, 1] },
  { id: 'frosty_win', reward: 500, prog: (s) => [s.stages.frosty.wins, 1] },
  { id: 'volcano_win', reward: 900, prog: (s) => [s.stages.volcano.wins, 1] },
  { id: 'gems_6', reward: 600, prog: (s) => [worldGems(s), 6] },
  { id: 'gems_all', reward: 2000, prog: (s) => [worldGems(s), STAGE_ORDER.length * TIERS.length] },
  { id: 'rich', reward: 200, prog: (s) => [s.stats.coinsEarned, 10000] },
  { id: 'revive_1', reward: 60, prog: (s) => [s.stats.revives, 1] },
  { id: 'streak_7', reward: 300, prog: (s) => [s.login.streak, 7] },
  { id: 'missions_10', reward: 200, prog: (s) => [s.stats.missionsDone || 0, 10] },
];

export function achievementState(save, a) {
  const [cur, target] = a.prog(save);
  return { cur: Math.min(cur, target), target, done: cur >= target, claimed: !!save.achievements[a.id] };
}

export function claimableCount(save) {
  return ACHIEVEMENTS.filter((a) => {
    const st = achievementState(save, a);
    return st.done && !st.claimed;
  }).length;
}

export function claimAchievement(save, id) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  if (!a) return 0;
  const st = achievementState(save, a);
  if (!st.done || st.claimed) return 0;
  save.achievements[id] = true;
  save.coins += a.reward;
  return a.reward;
}
