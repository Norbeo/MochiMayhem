// Parcours complet simulé : un robot joue, achète, monte ses héros et avance jusqu'à la dernière difficulté.
// Usage : node scripts/journey.mjs [nombre de parcours] [parties max]
import { Game } from '../src/game/game.js';
import { botInput, botChoose } from '../src/game/bot.js';
import { defaultSave } from '../src/core/storage.js';
import { META_ORDER, META_MAX, metaCost } from '../src/data/metaUpgrades.js';
import { HEROES, HERO_ORDER } from '../src/data/heroes.js';
import { STAGE_ORDER } from '../src/data/stages.js';
import { buyHero, buyMeta, currentBonus, unlockedWeapons, runReward, applyRun, metaLevel } from '../src/meta/progress.js';
import { addKills, ALBUM, claimAlbum, activePet } from '../src/meta/collection.js';
import { gainHeroXp, heroProgress } from '../src/meta/heroLevels.js';

const N = +(process.argv[2] || 2);
const MAX = +(process.argv[3] || 150);
for (let S = +(process.argv[4] || 1), end = S + N; S < end; S++) {
  const save = defaultSave();
  const log = [];
  let mins = 0;
  let n = 0;
  let lost = 0;
  let last = 'mochi';
  while (n < MAX) {
    let pick = null;
    STAGE_ORDER.forEach((id, i) => {
      if (i && !save.stages[STAGE_ORDER[i - 1]].wins) return;
      const tier = save.stages[id].tier;
      if (tier < 3 && (!pick || i * 1.3 + tier * 1.2 < pick.d)) pick = { d: i * 1.3 + tier * 1.2, id, tier: tier + 1 };
    });
    if (!pick) break;
    n++;
    // après deux échecs, il change de héros
    if (lost && lost % 2 === 0) last = save.heroes[(save.heroes.indexOf(last) + 1) % save.heroes.length];
    const g = new Game({ heroId: last, stageId: pick.id, tier: pick.tier, pet: activePet(save), seed: S * 1000 + n, bonus: currentBonus(save), weapons: unlockedWeapons(save), heroLevel: heroProgress(save, last).level });
    g.view = { w: 330, h: 714 };
    while (g.t < 460 && g.state !== 'dead' && g.state !== 'won') {
      if (g.state === 'levelup') botChoose(g);
      else {
        botInput(g, 1);
        g.update(1 / 30);
      }
    }
    const r = g.summary();
    mins += r.time / 60;
    const rw = runReward(r, save, false);
    applyRun(save, r, rw.base + rw.first);
    addKills(save, r.killsBy);
    for (const id of ALBUM) while (claimAlbum(save, id));
    gainHeroXp(save, r);
    lost = r.won ? 0 : lost + 1;
    if (r.won) log.push(`${pick.id}${pick.tier}@${n}`);
    for (;;) {
      const nh = HERO_ORDER.find((h) => !save.heroes.includes(h));
      const m = META_ORDER.filter((i) => metaLevel(save, i) < META_MAX).sort((a, b) => metaCost(a, metaLevel(save, a)) - metaCost(b, metaLevel(save, b)))[0];
      if (nh && buyHero(save, nh)) {
        log.push(`[${nh}@${n}]`);
        last = nh;
      } else if (!m || (nh && metaCost(m, metaLevel(save, m)) > HEROES[nh].cost * 0.2) || !buyMeta(save, m)) break;
    }
  }
  console.log(`#${S} ${n} parties, ${(mins / 60).toFixed(1)} h, ${save.coins} pièces | améliorations ${META_ORDER.map((i) => metaLevel(save, i)).join('/')} | héros ${save.heroes.map((h) => `${h}:${heroProgress(save, h).level}`).join(' ')}\n   ${log.join(' ')}`);
}
