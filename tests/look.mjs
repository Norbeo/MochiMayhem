// Captures d'écran pour vérifier visuellement l'interface (mobile 390x844). Usage : node tests/look.mjs
import { chromium } from 'playwright';
const URL = process.env.URL || 'http://127.0.0.1:5173/?test=1';
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
const p = await ctx.newPage();
const errors = [];
p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) { errors.push(m.text()); console.log('[console]', m.type(), m.text()); } });
p.on('pageerror', (e) => { errors.push(e.message); console.log('[pageerror]', e.message); });
await p.goto(URL);
await p.waitForTimeout(1500);
await p.screenshot({ path: 'test-output/01-home.png' });
for (const [tab, n] of [['heroes', '02-heroes'], ['upgrades', '03-upgrades'], ['shop', '04-shop'], ['quests', '05-quests']]) {
  await p.click(`#nav button[data-arg="${tab}"]`);
  await p.waitForTimeout(250);
  await p.screenshot({ path: `test-output/${n}.png` });
}
await p.click('#nav button[data-arg="home"]');
await p.click('[data-act="play"]', { force: true });
await p.waitForTimeout(600);
await p.screenshot({ path: 'test-output/06-run-start.png' });
await p.evaluate(() => { window.__mm.app.autoplay = true; });
await p.waitForTimeout(9000);
await p.screenshot({ path: 'test-output/07-run-9s.png' });
await p.evaluate(() => { window.__mm.app.timeScale = 6; });
await p.waitForTimeout(12000);
await p.evaluate(() => { window.__mm.app.timeScale = 1; window.__mm.app.autoplay = false; });
await p.waitForTimeout(400);
await p.screenshot({ path: 'test-output/08-run-later.png' });
const info = await p.evaluate(() => { const g = window.__mm.app.game; return g ? { t: g.t.toFixed(1), state: g.state, level: g.p.level, enemies: g.enemies.length, kills: g.kills } : null; });
console.log('state', JSON.stringify(info));
await b.close();
console.log('errors:', errors.length);
