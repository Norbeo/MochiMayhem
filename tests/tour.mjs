// Tour visuel : capture chaque écran et moment clé, dans test-output/tour. Usage : node tests/tour.mjs [largeur hauteur]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const W = +(process.argv[2] || 390), H = +(process.argv[3] || 844), OUT = `test-output/tour-${W}`;
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, locale: 'fr-FR' });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });
const ev = (f, a) => p.evaluate(f, a);
await p.goto((process.env.URL || 'http://127.0.0.1:5173/') + '?test=1');
await p.waitForTimeout(1500);
for (const t of ['home', 'heroes', 'upgrades', 'shop', 'quests']) {
  await p.click(`#nav button[data-arg="${t}"]`, { force: true });
  await p.waitForTimeout(250);
  await shot('menu-' + t);
}
await ev(() => { const a = window.__mm.app; a.save.tutorialDone = true; a.save.stages = a.save.stages || {}; });
// avance la partie sans rendu jusqu'à t, puis laisse tourner en temps réel
const ff = (T) => ev(async (T) => {
  const a = window.__mm.app; a.autoplay = true; a.timeScale = 10;
  const g = a.game;
  while (a.game.t < T && a.game.state !== 'won') {
    if (a.game.p.hp < a.game.p.maxHp * 0.5) a.game.p.hp = a.game.p.maxHp;
    await new Promise((r) => setTimeout(r, 30));
  }
  a.timeScale = 1;
}, T);
await ev(() => window.__mm.startRun());
await p.waitForTimeout(1500); await shot('run-start');
for (const [T, n] of [[60, 'run-060'], [106.5, 'boss1'], [197, 'boss2'], [250, 'run-250'], [287, 'boss3']]) {
  await ff(T); await p.waitForTimeout(1200); await shot(n);
}
await ev(() => { const a = window.__mm.app, g = a.game; a.autoplay = false; for (let i = 0; i < 9 && g.state === 'levelup'; i++) a.actions.choose(0); if (g.state === 'run') g.addXp(g.p.xpNeed + 1); });
await p.waitForTimeout(400); await shot('levelup');
await ev(() => { const a = window.__mm.app; while (a.game.state === 'levelup') a.actions.choose(0); });
await p.waitForTimeout(200);
await ev(() => window.__mm.app.actions.pause()); await p.waitForTimeout(200); await shot('pause');
await ev(() => window.__mm.app.actions.resume());
await ev(() => { const g = window.__mm.app.game; g.p.inv = 0; g.p.hitCd = 0; g.damagePlayer(99999); });
await p.waitForTimeout(400); await shot('revive');
await ev(() => window.__mm.app.actions.declineRevive()); await p.waitForTimeout(400); await shot('result-lose');
await ev(() => window.__mm.startRun()); await p.waitForTimeout(300);
await ev(() => { const g = window.__mm.app.game; g.p.hp = 20; g.p.weapons[0].level = 6; g.p.passives.quick = 2; g.recompute(); g.addXp(g.p.xpNeed + 1); });
await p.waitForTimeout(400); await shot('levelup-evo');
await ev(() => window.__mm.app.actions.choose(0)); await p.waitForTimeout(350); await shot('evolve');
await ev(() => window.__mm.app.game.win()); await p.waitForTimeout(1800); await shot('result-win');
await ev(() => window.__mm.goHome()); await p.waitForTimeout(500);
// les autres mondes, avec d'autres héros et toutes les armes
await ev(() => { const s = window.__mm.app.save; for (const k in s.stages) { s.stages[k].wins = 1; s.stages[k].tier = 2; } s.heroes.push('macaron', 'dango', 'sundae'); s.weapons.push('leaf', 'bomb', 'zap'); });
for (const [st, h, w] of [['cave', 'macaron', ['wand', 'leaf', 'bomb']], ['frosty', 'dango', ['slash', 'orbit']], ['volcano', 'sundae', ['zap', 'orbit', 'bomb']]]) {
  await ev(([st, h]) => { const s = window.__mm.app.save; s.selStage = st; s.selHero = h; window.__mm.app.refresh.menu(); }, [st, h]);
  await p.waitForTimeout(400); await shot(`home-${st}`);
  await ev((w) => { window.__mm.startRun(); const g = window.__mm.app.game; for (const id of w) if (!g.p.weapons.some((x) => x.id === id)) g.addWeapon(id); for (const x of g.p.weapons) x.level = st7(x); g.recompute(); function st7() { return 7; } }, w);
  for (const [T, n] of [[107, 'boss1'], [150, 'mid'], [197, 'boss2'], [287, 'boss3']]) { await ff(T); await p.waitForTimeout(1300); await shot(`${st}-${n}`); }
  await ev(() => window.__mm.app.actions.quitRun()); await p.waitForTimeout(300);
  await ev(() => window.__mm.goHome()); await p.waitForTimeout(300);
}
console.log('erreurs:', errs.length, errs.slice(0, 5));
await b.close();
