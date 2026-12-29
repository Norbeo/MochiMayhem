// Test de bout en bout (Playwright, Chromium headless, viewport mobile) : parcours complet du jeu.
// Usage : node tests/smoke.mjs   (serveur Vite requis : npm run dev, ou URL=<url> pour un build servi)
import { chromium } from 'playwright';

const URL = process.env.URL || 'http://127.0.0.1:5173/?test=1';
let failed = 0;
const ok = (c, msg) => {
  console.log(`${c ? '  ✓' : '  ✗ FAIL'} ${msg}`);
  if (!c) failed++;
};

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errors = [];
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
p.on('pageerror', (e) => errors.push(e.message));
p.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

const ev = (fn, arg) => p.evaluate(fn, arg);
const click = (sel) => p.click(sel, { force: true });
const wait = (ms) => p.waitForTimeout(ms);

console.log('# Démarrage et menus');
await p.goto(URL);
await p.waitForSelector('#loading', { state: 'detached', timeout: 30000 });
await wait(400);
ok(await p.isVisible('#menu'), 'menu visible au démarrage');
ok((await p.textContent('#s-home .logo')).includes('Mochi'), 'logo affiché');
for (const tab of ['heroes', 'upgrades', 'shop', 'quests', 'home']) {
  await click(`#nav button[data-arg="${tab}"]`);
  await wait(120);
  ok(await p.isVisible(`#s-${tab}`), `onglet ${tab}`);
}

console.log('# Accueil : JOUER visible et non recouvert sur toutes les tailles');
await wait(400);
for (const [w, h] of [[390, 844], [390, 660], [375, 667], [360, 640], [412, 560], [320, 480], [430, 932], [820, 1180], [1280, 640]]) {
  await p.setViewportSize({ width: w, height: h });
  await wait(150);
  const r = await ev(() => {
    const s = document.querySelector('#s-home');
    const hit = (sel) => {
      const b = document.querySelector(sel).getBoundingClientRect();
      const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return !!e && !!e.closest(sel);
    };
    const hero = document.querySelector('.hero-big').getBoundingClientRect();
    const play = document.querySelector('.btn.play').getBoundingClientRect();
    return hit('.btn.play') && hit('.stage-pick .nm') && hero.bottom <= play.top && s.scrollHeight <= s.clientHeight + 1;
  });
  ok(r, `${w}x${h}`);
  await p.screenshot({ path: `test-output/home-${w}x${h}.png` });
}
await p.setViewportSize({ width: 390, height: 844 });

console.log('# Langue');
await click('[data-act="settings"]');
ok(await p.isVisible('#modal .panel'), 'réglages ouverts');
await p.selectOption('[data-lang]', 'fr');
await wait(150);
ok((await p.textContent('#modal h1')).includes('Réglages'), 'passage en français');
await p.selectOption('[data-lang]', 'en');
await click('[data-do="close"]');
ok(!(await p.isVisible('#modal')), 'réglages fermés');

console.log('# Quêtes : connexion quotidienne');
await click('#nav button[data-arg="quests"]');
await click('[data-act="login-claim"]');
ok((await ev(() => window.__mm.app.save.coins)) === 50, 'récompense de connexion jour 1 = 50 pièces');
await click('#nav button[data-arg="home"]');

console.log('# Partie 1 : autoplay jusqu\'au bout (niveau 1)');
await click('[data-act="play"]');
await wait(400);
ok(await p.isVisible('#hud'), 'HUD visible en partie');
ok(await ev(() => window.__mm.app.game.state === 'run'), 'partie en cours');
// Niveau supérieur manuel : forcer de l'XP
await ev(() => { const g = window.__mm.app.game; g.addXp(g.p.xpNeed + 1); });
await wait(600);
ok(await p.isVisible('#overlay .choice'), 'écran de choix d\'amélioration affiché');
const nChoices = await p.locator('#overlay .choice').count();
ok(nChoices === 3, `3 choix proposés (${nChoices})`);
await click('#overlay .choice:nth-child(1)');
await wait(150);
ok(!(await p.isVisible('#overlay')), 'choix validé, jeu repris');
// Relance via pub (auto-récompense en mode test)
await ev(() => { const g = window.__mm.app.game; g.addXp(g.p.xpNeed + 1); });
await wait(600);
const before = await ev(() => window.__mm.app.game.choices.map((c) => c.id + c.level).join());
await click('#overlay [data-act="reroll"]');
await wait(600);
ok(await ev(() => window.__mm.app.game.rerollsUsed) === 1, 'relance consommée via pub récompensée');
await click('#overlay .choice:nth-child(1)');
await wait(100);
// Pause
await click('#btnPause');
ok(await p.isVisible('#overlay [data-act="resume"]'), 'pause affichée');
await click('#overlay [data-act="resume"]');
// Autoplay accéléré
await ev(() => { const a = window.__mm.app; a.autoplay = true; a.timeScale = 12; });
let state = 'run';
for (let i = 0; i < 90 && state === 'run'; i++) {
  await wait(1000);
  state = await ev(() => window.__mm.app.game.state);
}
await ev(() => { const a = window.__mm.app; a.timeScale = 1; a.autoplay = false; });
console.log(`   état final: ${state}, durée ${await ev(() => window.__mm.app.game.t.toFixed(0))}s, niveau ${await ev(() => window.__mm.app.game.p.level)}`);
ok(['dead', 'won'].includes(state), 'la partie se termine (victoire ou défaite)');
await wait(1800);
if (state === 'dead') {
  ok(await p.isVisible('#overlay [data-act="revive"]'), 'proposition de résurrection');
  await click('#overlay [data-act="revive"]');
  await wait(300);
  ok(await ev(() => window.__mm.app.game.state === 'run'), 'résurrection via pub : retour en jeu');
  await ev(() => { window.__mm.app.game.state = 'dead'; window.__mm.app.game.p.hp = 0; });
  await wait(300);
  ok(!(await p.isVisible('#overlay [data-act="revive"]')), 'une seule résurrection par partie');
} else await wait(400);
ok(await p.isVisible('#overlay [data-act="home"]'), 'écran de résultat affiché');
const coinsBefore = await ev(() => window.__mm.app.save.coins);
ok(await p.isVisible('#btnDouble'), 'bouton « doubler » proposé');
await wait(900);
const gain = await ev(() => +document.querySelector('#resCoins').textContent.replace(/\D/g, ''));
await ev(() => { const a = window.__mm.app.actions; a.doubleCoins(); a.doubleCoins(); }); // double appui
await wait(300);
const coinsAfter = await ev(() => window.__mm.app.save.coins);
ok(coinsAfter === coinsBefore + gain, `pièces doublées une seule fois malgré un double appui (${coinsBefore} → ${coinsAfter}, gain ${gain})`);
ok(await ev(() => window.__mm.app.save.stats.runs) === 1, 'statistiques mises à jour (1 partie)');
await click('#overlay [data-act="home"]');
await wait(500);
ok(await p.isVisible('#menu') && !(await p.isVisible('#hud')), 'retour au menu');

console.log('# Méta-progression');
const coins = await ev(() => window.__mm.app.save.coins);
console.log(`   pièces: ${coins}`);
await ev(() => { window.__mm.app.save.coins = 5000; window.__mm.app.refresh.menu(); });
await click('#nav button[data-arg="upgrades"]');
await click('[data-act="meta-buy"][data-arg="vitality"]');
ok(await ev(() => window.__mm.app.save.metaLv.vitality) === 1, 'amélioration permanente achetée');
await click('#nav button[data-arg="heroes"]');
await click('[data-act="hero-buy"][data-arg="boba"]');
ok(await ev(() => window.__mm.app.save.heroes.includes('boba')), 'héros Boba débloqué');
ok(await ev(() => window.__mm.app.save.selHero) === 'boba', 'Boba sélectionné');
await click('[data-act="seg"][data-arg="weapons"]');
await wait(150);
ok(await p.locator('.w-row:not(.locked)').count() === 2 && await p.locator('.w-row.locked').count() === 6, 'armurerie : seules les armes des 2 héros possédés sont débloquées');
ok(!(await p.locator('[data-act="weapon-buy"]').count()), 'aucune arme ne s\'achète à part');
ok(await ev(async () => { const { HEROES } = await import('/src/data/heroes.js'); const { WEAPON_ORDER } = await import('/src/data/weapons.js'); const s = Object.values(HEROES).map((h) => h.start); return new Set(s).size === s.length && s.length === WEAPON_ORDER.length; }), 'chaque héros a son arme exclusive');

console.log('# Boutique');
await click('#nav button[data-arg="shop"]');
await click('[data-act="shop-free"]');
await wait(200);
ok(await ev(() => window.__mm.app.save.ads.bonusCount) === 1, 'pièces gratuites via pub récompensée');
await click('[data-act="shop-buy"][data-arg="starter"]');
await wait(200);
ok(await ev(() => window.__mm.app.save.iap.starter && window.__mm.app.save.heroes.includes('pudding')), 'Starter Pack acheté : Pudding offert');
await click('[data-act="shop-buy"][data-arg="vip"]');
await wait(200);
ok(await p.isVisible('#vipBadge'), 'badge VIP visible après achat du Pass VIP');

console.log('# Évolution d\'arme, boss distancé');
await click('#nav button[data-arg="home"]');
await ev(() => { window.__mm.app.save.selHero = 'mochi'; window.__mm.startRun(); const g = window.__mm.app.game; g.t = 110; g.p.weapons[0].level = 6; g.p.passives.quick = 1; g.recompute(); g.addXp(g.p.xpNeed + 1); });
await wait(400);
ok(await p.isVisible('#overlay .choice.evo'), 'évolution proposée (arme niv. 6 + passif associé)');
await click('#overlay .choice.evo');
await wait(200);
ok(await ev(() => window.__mm.app.game.p.weapons[0].level) === 7, 'arme évoluée');
const back = await ev(async () => {
  const g = window.__mm.app.game;
  g.spawnBoss({ id: 'lemonKing', hp: 9999, t: 105 });
  const e = g.boss;
  g.intro = null; e.x = g.p.x + 5000;
  await new Promise((r) => setTimeout(r, 300));
  return Math.hypot(e.x - g.p.x, e.y - g.p.y) < g.spawnR * 1.5;
});
ok(back, 'un boss distancé revient près du joueur');
await ev(() => window.__mm.app.actions.quitRun());
await wait(200);
await click('#overlay [data-act="home"]');
await wait(300);
await ev(() => { window.__mm.app.save.selHero = 'boba'; });

console.log('# Joystick');
await ev(() => window.__mm.startRun());
await wait(200);
const drag = (dx, dy) => ev(([dx, dy]) => {
  const z = document.querySelector('#touch');
  const i = window.__mm.app.input;
  const f = (type, x, y) => z.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true }));
  z.setPointerCapture = () => {};
  f('pointerdown', 200, 780);
  f('pointermove', 200 + dx, 780 + dy);
  const v = i.vector();
  f('pointerup', 200 + dx, 780 + dy);
  return [...v, ...i.vector()];
}, [dx, dy]);
let v = await drag(0, 10);
ok(v[1] === 1, 'petit geste vers le bas : pleine vitesse, même en bas de l\'écran');
v = await drag(0, 2);
ok(v[1] === 0, 'micro-tremblement ignoré');
v = await drag(-7, -7);
ok(Math.abs(Math.hypot(v[0], v[1]) - 1) < 1e-6 && v[2] === 0, 'diagonale à pleine vitesse, arrêt au relâchement');
await click('#btnPause');
await click('#overlay [data-act="sens"][data-arg="1"]');
ok(await ev(() => window.__mm.app.save.settings.sens === 4 && window.__mm.app.input.maxR === 28), 'sensibilité réglable depuis la pause');
await wait(400);
await p.screenshot({ path: 'test-output/pause-sens.png' });
await ev(() => window.__mm.app.actions.quitRun());
await wait(200);
await click('#overlay [data-act="home"]');
await wait(300);
await click('[data-act="settings"]');
await click('#modal [data-do="sens"][data-arg="-1"]');
ok(await ev(() => window.__mm.app.save.settings.sens) === 3, 'sensibilité réglable depuis les réglages');
await wait(400);
await p.screenshot({ path: 'test-output/settings-sens.png' });
await click('[data-do="close"]');

console.log('# Partie 2 : héros Boba, VIP');
await click('#nav button[data-arg="home"]');
await click('[data-act="play"]');
await wait(500);
ok(await ev(() => window.__mm.app.game.heroId) === 'boba', 'partie avec Boba');
await ev(() => { const g = window.__mm.app.game; g.addXp(g.p.xpNeed + 1); });
await wait(300);
ok((await p.textContent('#overlay [data-act="reroll"]')).includes('Reroll'), 'VIP : relance gratuite (sans pub)');
await click('#overlay .choice:nth-child(1)');
await ev(() => window.__mm.app.actions.quitRun());
await wait(300);
ok(!(await p.isVisible('#btnDouble')), 'VIP : pas de bouton « doubler » (gains x2 déjà inclus)');
await click('#overlay [data-act="home"]');

console.log('# Mondes, difficultés, illustrations');
const tiers = () => ev(() => [...document.querySelectorAll('.tier')].map((e) => (e.classList.contains('off') ? 0 : 1)).join(''));
await ev(() => { const s = window.__mm.app.save; for (const k in s.stages) Object.assign(s.stages[k], { wins: 0, tier: 0 }); s.selStage = 'meadow'; s.selTier = 1; window.__mm.app.refresh.menu(); });
ok(await tiers() === '1000', 'seule la difficulté Normal est ouverte au début');
await click('[data-act="stage-next"]');
ok(!(await ev(() => document.querySelector('.btn.play').matches(':not(.off)'))), 'monde 2 verrouillé');
await click('[data-act="stage-prev"]');
await click('[data-act="play"]');
await wait(300);
const c0 = await ev(() => window.__mm.app.save.coins);
await ev(() => window.__mm.app.game.win());
await wait(1700);
ok(await p.isVisible('.chip.unlock') && await p.isVisible('.unlock-stage'), 'première victoire : prime et nouveau monde annoncés');
ok(await ev(() => window.__mm.app.save.coins) >= c0 + 100, 'prime de première victoire créditée');
await click('#overlay [data-act="home"]');
await wait(300);
ok(await tiers() === '1101', 'gagner en Normal ouvre Difficile et Sans fin');
await click('.tier:nth-child(2)');
await click('[data-act="play"]');
await wait(300);
ok(await ev(() => window.__mm.app.game.tier) === 2, 'partie lancée en Difficile');
ok(await ev(() => window.__mm.app.game.unlocked.length === window.__mm.app.save.heroes.length), 'en partie, seules les armes des héros possédés peuvent apparaître');
await ev(() => window.__mm.app.actions.quitRun());
await wait(200);
await click('#overlay [data-act="home"]');
await ev(() => { const s = window.__mm.app.save; for (const k in s.stages) Object.assign(s.stages[k], { wins: 1, tier: 3 }); });
for (const [stage, hero, boss] of [['volcano', 'macaron', 'caramelGolem'], ['volcano', 'dango', 'chiliDragon'], ['frosty', 'sundae', 'broccoliTitan']]) {
  await ev(([st, h]) => { const s = window.__mm.app.save; s.heroes.push(h); s.selStage = st; s.selHero = h; s.selTier = 3; window.__mm.startRun(); }, [stage, hero]);
  await ev((boss) => { const g = window.__mm.app.game; g.t = 200; g.spawnBoss({ id: boss, hp: 300, t: 195 }); g.boss.pt.fill(0.1); g.p.inv = 99; window.__mm.app.autoplay = true; }, boss);
  await wait(2500);
  ok(await ev(() => window.__mm.app.game.state !== 'dead'), `${stage} : ${hero} contre ${boss}`);
  await ev(() => { window.__mm.app.autoplay = false; window.__mm.app.actions.quitRun(); });
  await wait(200);
  await click('#overlay [data-act="home"]');
  await wait(200);
}
let html = '';
for (const tab of ['heroes', 'upgrades', 'shop', 'quests', 'home']) {
  await click(`#nav button[data-arg="${tab}"]`);
  await wait(400);
  html += await ev(() => document.querySelector('#app').innerText);
}
ok(!/\p{Extended_Pictographic}/u.test(html), 'aucun emoji dans les menus');
ok(await ev(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0)), 'toutes les images des menus sont chargées');

console.log('# Mode sans fin');
await ev(() => { const s = window.__mm.app.save; s.selStage = 'meadow'; s.selHero = 'mochi'; window.__mm.app.refresh.menu(); });
await click('.tier:nth-child(4)');
await click('[data-act="play"]');
await wait(300);
ok(await ev(() => window.__mm.app.game.mode) === 'endless', 'partie sans fin lancée');
await ev(() => { const g = window.__mm.app.game; g.p.inv = 999; g.t = 299; g.bossIdx = 3; g.eventIdx = 99; g.spawnBoss({ t: 285, id: 'queenCupcake', hp: 10, final: true }); });
await wait(2300);
await ev(() => { const g = window.__mm.app.game; g.killEnemy(g.boss); });
await wait(200);
ok(await ev(() => window.__mm.app.game.state !== 'won'), 'battre le dernier boss ne termine pas la partie');
await ev(() => { const g = window.__mm.app.game; g.enemies.length = 0; g.gems.length = 0; g.pickups.length = 0; g.pendingLevels = 0; g.t = 500; });
await wait(600);
ok(await ev(() => window.__mm.app.game.loop > 0 && window.__mm.app.game.hpMult() > 5), 'les vagues continuent, plus fortes');
await ev(() => window.__mm.app.actions.quitRun());
await wait(300);
ok(await ev(() => window.__mm.app.save.stages.meadow.endless >= 500), 'record sans fin enregistré');
ok(await p.isVisible('#overlay .hero-xp'), 'expérience du héros affichée en fin de partie');
await click('#overlay [data-act="home"]');
await wait(300);

console.log('# Défi du jour');
await click('[data-act="daily"]');
await wait(200);
ok(await p.isVisible('#modal .rule'), 'règle du défi affichée');
await click('#modal button[data-i="0"]');
await wait(300);
ok(await ev(() => window.__mm.app.game.mode === 'daily' && !!window.__mm.app.game.ruleId), 'défi lancé avec sa règle');
const cd0 = await ev(() => { window.__mm.app.save.iap.vip = false; return window.__mm.app.save.coins; });
await ev(() => { const g = window.__mm.app.game; if (g.state === 'levelup') window.__mm.app.actions.choose(0); g.pendingLevels = 0; g.state = 'run'; g.win(); });
await wait(1800);
ok(await ev(() => window.__mm.app.save.challenge.won), 'défi marqué comme réussi');
ok(await ev(() => window.__mm.app.save.coins) >= cd0 + 500, 'récompense du défi créditée');
await click('#overlay [data-act="again"]');
await wait(300);
ok(await ev(() => window.__mm.app.game.mode) === 'daily', '« Rejouer » relance le défi');
const cd1 = await ev(() => { const g = window.__mm.app.game; g.pendingLevels = 0; g.state = 'run'; g.win(); return window.__mm.app.save.coins; });
await wait(1800);
ok(await ev(() => window.__mm.app.save.coins) < cd1 + 500, 'récompense donnée une seule fois par jour');
await click('#overlay [data-act="home"]');
await wait(300);

console.log('# Coffres');
await ev(() => { const s = window.__mm.app.save; s.selTier = 1; window.__mm.startRun(); const g = window.__mm.app.game; g.p.inv = 999; g.pendingChests = 1; g.luckyChests = 1; });
await wait(250);
ok(await p.isVisible('.chest-scene'), 'le coffre apparaît fermé');
await p.click('.chest-scene');
await wait(1500);
ok(await p.locator('.choice.got').count() === 3, 'coffre chanceux : trois améliorations');
await click('#overlay .btn[data-act="choose"]');
await wait(150);
ok(await ev(() => { const g = window.__mm.app.game; return g.state === 'run' && g.p.weapons.reduce((n, w) => n + w.level, 0) + Object.values(g.p.passives).reduce((a, b) => a + b, 0) >= 4; }), 'tout est pris d\'un coup');
await ev(() => { window.__mm.app.game.pendingChests = 1; });
await wait(2300);
ok(await p.locator('.choice').count() === 3 && !(await p.locator('.choice.got').count()), 'coffre normal : s\'ouvre tout seul, un choix parmi trois');
await click('.choice');

await ev(() => window.__mm.app.actions.pause());
await wait(150);
ok(await p.isVisible('.panel') && !/undefined|NaN/.test(await p.innerText('#overlay')), 'pause lisible');
await ev(() => window.__mm.app.actions.resume());

console.log('# Options, noms français, petits écrans');
ok(await ev(() => { const a = window.__mm.app; a.save.settings.numbers = false; const r = a.renderer; r.fx.length = 0; r.consume(a.game, [{ type: 'dmg', x: 0, y: 0, amount: 5 }]); const n = r.fx.length; a.save.settings.numbers = true; return n === 0; }), 'chiffres de dégâts désactivables');
ok(await ev(async () => { const { setLang, tn, getLang } = await import('/src/core/i18n.js'); const { WEAPONS } = await import('/src/data/weapons.js'); const { PASSIVES } = await import('/src/data/passives.js'); const { BOSSES } = await import('/src/data/enemies.js'); const old = getLang(); setLang('fr'); const miss = [...Object.values(WEAPONS).flatMap((w) => [w.name, w.evo.name]), ...Object.values(PASSIVES).map((x) => x.name), ...Object.values(BOSSES).map((x) => x.name)].filter((n) => tn(n) === n); setLang(old); return miss.length === 0; }), 'tous les noms sont traduits en français');
for (const [w, h] of [[844, 390], [320, 568], [360, 640]]) {
  const q = await (await b.newContext({ viewport: { width: w, height: h } })).newPage();
  await q.goto(URL);
  await q.waitForSelector('.btn.play');
  await q.waitForTimeout(300);
  ok(await q.evaluate(() => {
    const R = (s) => document.querySelector(s).getBoundingClientRect();
    const play = R('.btn.play');
    const logo = [...document.querySelectorAll('.logo span')].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }).filter((r) => r.width);
    const hit = (a, z) => a.left < z.right - 2 && z.left < a.right - 2 && a.top < z.bottom - 2 && z.top < a.bottom - 2;
    return play.bottom <= R('#nav').top + 1 && !logo.some((l) => hit(l, R('.daily-btn')) || hit(l, R('.gift-btn')));
  }), `${w}x${h} : JOUER visible, titre dégagé`);
  await q.context().close();
}

console.log('# Attaques des 8 boss');
for (const id of await ev(async () => Object.keys((await import('/src/data/enemies.js')).BOSSES))) {
  const r = await ev(async (id) => {
    const g = window.__mm.app.game;
    Object.assign(g, { state: 'run', boss: null, pendingLevels: 0, pendingChests: 0, choices: [] });
    g.enemies.length = g.gems.length = g.pickups.length = g.eshots.length = 0;
    g.p.weapons.length = 0; g.p.inv = 999; g.t = 60; g.bossIdx = 0; g.eventIdx = 99;
    g.spawnBoss({ id, hp: 1e6, t: 100 });
    const froze = !!g.intro;
    let seen = 0;
    const n0 = g.enemies.length;
    await new Promise((r) => setTimeout(r, 5200));
    seen = g.eshots.length + g.strikes.length + g.zones.length + (g.boss.combo || 0) + (g.boss.dashSt || 0) + g.enemies.length - n0;
    return { froze, seen };
  }, id);
  ok(r.froze && r.seen > 0, `${id} : entrée en scène puis attaque`);
}
await ev(() => window.__mm.app.actions.quitRun());
await wait(200);
await click('#overlay [data-act="home"]');

console.log('# Frénésie');
await ev(() => { const s = window.__mm.app.save; s.selTier = 1; s.selHero = 'mochi'; s.selStage = 'meadow'; window.__mm.startRun(); const g = window.__mm.app.game; g.p.hp = g.p.maxHp = 1e6; g.fury = 0.996; g.p.xpNeed = 1e9; g.t = 20; });
await wait(900);
ok(await ev(() => !document.querySelector('#fury').classList.contains('ready')), 'jauge à 99,6 % : bouton pas encore prêt');
await ev(() => { const g = window.__mm.app.game; g.killEnemy(g.spawnEnemy('gumdrop', g.p.x + 90, g.p.y, { force: true })); });
await wait(200);
ok(await ev(() => window.__mm.app.game.fury === 1 && document.querySelector('#fury').classList.contains('ready')), 'jauge pleine : bouton prêt');
const fy = await p.locator('#fury').boundingBox();
await p.mouse.click(fy.x + fy.width / 2, fy.y + fy.height / 2);
await wait(200);
ok(await ev(() => { const g = window.__mm.app.game; const h = g.p.hp; g.damagePlayer(50); return g.furyT > 0 && g.p.hp === h; }), 'Frénésie lancée au doigt, héros invincible');
ok(await ev(() => { const g = window.__mm.app.game; const d = g.stats.dmg; g.furyT = 0.001; g.update(0.016); return g.furyT <= 0 && g.stats.dmg < d && g.fury === 0; }), 'fin de Frénésie : forces normales, jauge vide');

console.log('# Compagnons, album, traînées, tenues');
await ev(() => { const a = window.__mm.app; a.save.killsBy.lemonKing = 2; a.save.selPet = null; a.save.album = {}; a.game.killsBy = { lemonKing: 1, gumdrop: 60 }; a.game.state = 'run'; a.game.win(); });
await wait(1800);
ok(await p.isVisible('.pet-new'), 'nouveau compagnon annoncé en fin de partie');
await click('#overlay [data-act="home"]');
await wait(200);
ok(await p.isVisible('.pet-home'), 'le compagnon apparaît à l\'accueil');
await click('#nav button[data-arg="heroes"]');
await click('[data-act="seg"][data-arg="pets"]');
await wait(150);
ok(await p.locator('.tile').count() === 8 && await p.locator('.tile.sel').count() === 1, '8 compagnons, un seul choisi');
await click('[data-act="seg"][data-arg="trails"]');
await ev(() => { window.__mm.app.save.stats.coinsEarned = 6000; window.__mm.app.refresh.menu(); });
await click('[data-act="trail"][data-arg="coins"]');
ok(await ev(() => window.__mm.app.save.selTrail) === 'coins', 'traînée choisie');
await click('[data-act="seg"][data-arg="heroes"]');
await ev(() => { const v = window.__mm.app.save; v.coins = 5000; v.heroXp.mochi = 0; v.skins = []; window.__mm.app.refresh.menu(); });
await click('[data-act="skin"][data-arg="mochi"]');
ok(await ev(() => !window.__mm.app.save.skins.length && window.__mm.app.save.coins === 5000), 'tenue refusée sous le niveau 3');
await ev(() => { window.__mm.app.save.heroXp.mochi = 5000; window.__mm.app.refresh.menu(); });
await click('[data-act="skin"][data-arg="mochi"]');
ok(await ev(() => window.__mm.app.save.skins.includes('mochi') && window.__mm.app.save.coins === 3500), 'tenue achetée au niveau 3');
ok(await ev(() => window.__mm.app.save.wear.mochi === true), 'tenue portée aussitôt');
await click('#nav button[data-arg="quests"]');
await click('[data-act="qseg"][data-arg="album"]');
await wait(150);
await ev(() => { window.__mm.app.save.killsBy.gumdrop = 60; });
const ca = await ev(() => window.__mm.app.save.coins);
await click('[data-act="album"][data-arg="gumdrop"]');
ok(await ev(() => window.__mm.app.save.coins) === ca + 15, 'palier d\'album récupéré');
await click('[data-act="album"][data-arg="gumdrop"]');
ok(await ev(() => window.__mm.app.save.coins) === ca + 15, 'palier payé une seule fois');
await click('[data-act="qseg"][data-arg="quests"]');
await click('#nav button[data-arg="home"]');
await ev(() => { window.__mm.startRun(); const g = window.__mm.app.game; g.enemies.length = 0; g.p.inv = 999; g.dropGem(g.p.x + 130, g.p.y + 40, 1); });
await wait(1800);
ok(await ev(() => window.__mm.app.game.pet?.id === 'lemonKing' && window.__mm.app.game.gemsCollected > 0), 'le compagnon va chercher les gemmes');
await ev(() => window.__mm.app.actions.quitRun());
await wait(300);
await click('#overlay [data-act="home"]');

console.log('# Ancienne sauvegarde');
const old = await b.newContext({ viewport: { width: 390, height: 844 } });
await old.addInitScript(() => localStorage.setItem('mochimayhem.save', JSON.stringify({ v: 1, coins: 77, heroes: ['mochi', 'boba'], weapons: ['wand', 'orbit', 'slash', 'leaf'], stages: { meadow: { wins: 2, best: 300 }, cave: { wins: 0, best: 90 }, frosty: { wins: 0, best: 0 } } })));
const p2 = await old.newPage();
p2.on('pageerror', (e) => errors.push(e.message));
await p2.goto(URL);
await p2.waitForSelector('.btn.play');
ok(await p2.evaluate(() => { const s = window.__mm.app.save; return s.coins === 77 && s.stages.meadow.tier === 1 && s.stages.volcano.wins === 0 && s.heroes.length === 2 && !s.weapons; }), 'progression conservée, nouveau monde ajouté');

console.log('# Erreurs console');
ok(errors.length === 0, `aucune erreur JS (${errors.length})`);
errors.slice(0, 5).forEach((e) => console.log('   ', e));
await b.close();
console.log(failed ? `\n${failed} échec(s)` : '\nTous les tests passent ✓');
process.exit(failed ? 1 : 0);
