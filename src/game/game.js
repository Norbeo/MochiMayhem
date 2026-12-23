// Moteur de jeu pur (aucun accès DOM) : utilisé par le rendu Canvas et par la simulation d'équilibrage.
import { mulberry32 } from './rng.js';
import { Grid } from './grid.js';
import { WEAPONS, WEAPON_ORDER, MAX_WEAPON_LEVEL, MAX_WEAPON_SLOTS, EVO_LEVEL, EVO_TIME } from '../data/weapons.js';
import { PASSIVES, PASSIVE_ORDER, MAX_PASSIVE_LEVEL, MAX_PASSIVE_SLOTS } from '../data/passives.js';
import { HEROES, HERO_BASE } from '../data/heroes.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { STAGES, TIERS } from '../data/stages.js';
import { updateWeapon, makeWeapon, refreshWeaponStats } from './arsenal.js';
import { updateEnemy, updateBoss } from './enemyAI.js';

export const XP_NEED = (level) => Math.round(4 + 2.2 * level + 0.1 * level * level + 0.006 * level ** 3);

export class Game {
  /**
   * @param {object} o
   * @param {string} o.heroId
   * @param {string} o.stageId
   * @param {number} [o.tier]  difficulté du monde, 1 à 3
   * @param {object} [o.bonus]  bonus méta {hp,dmg,speed,cd,magnet,xp,coins,crit}
   * @param {string[]} [o.weapons] armes débloquées
   * @param {number} [o.seed]
   * @param {boolean} [o.vip]
   * @param {boolean} [o.fx]   émettre des évènements visuels
   */
  constructor(o) {
    this.heroId = o.heroId || 'mochi';
    this.stageId = o.stageId || 'meadow';
    this.hero = HEROES[this.heroId];
    this.stage = STAGES[this.stageId];
    this.tier = o.tier || 1;
    this.diff = TIERS[this.tier - 1];
    this.bonus = Object.assign({ hp: 0, dmg: 0, speed: 0, cd: 0, magnet: 0, xp: 0, coins: 0, crit: 0 }, o.bonus || {});
    this.unlocked = o.weapons || WEAPON_ORDER;
    if (!this.unlocked.includes(this.hero.start)) this.unlocked = this.unlocked.concat(this.hero.start);
    this.vip = !!o.vip;
    this.fxOn = !!o.fx;
    this.rng = mulberry32(o.seed ?? 12345);
    this.view = { w: 380, h: 845 };

    this.t = 0;
    this.state = 'run'; // run | levelup | dead | won
    this.input = { x: 0, y: 0 };
    this.grid = new Grid();
    this.enemies = [];
    this.shots = [];
    this.eshots = [];
    this.gems = [];
    this.pickups = [];
    this.timers = [];
    this.events = [];
    this.uid = 1;
    this.kills = 0;
    this.coins = 0;
    this.gemsCollected = 0;
    this.bossKills = 0;
    this.rerollsUsed = 0;
    this.revivesUsed = 0;
    this.pendingLevels = 0;
    this.pendingChests = 0;
    this.choices = [];
    this.boss = null;
    this.spawnAcc = 0;
    this.bossIdx = 0;
    this.eventIdx = 0;
    this.shake = 0;
    this.stats = {};

    const heroBase = HERO_BASE;
    this.p = {
      x: 0, y: 0, vx: 0, vy: 0, r: 11, faceX: 1, faceY: 0, face: 1,
      hp: heroBase.hp, maxHp: heroBase.hp, hitCd: 0, inv: 0,
      weapons: [], passives: {}, level: 1, xp: 0, xpNeed: XP_NEED(1), moving: 0,
    };
    this.addWeapon(this.hero.start).level = this.hero.startLevel || 1;
    this.recompute(true);
    this.p.hp = this.p.maxHp;
  }

  // ---------------------------------------------------------------- utilitaires
  emit(type, data) {
    if (this.fxOn) {
      data = data || {};
      data.type = type;
      this.events.push(data);
    }
  }

  later(delay, fn) {
    this.timers.push({ t: delay, fn });
  }

  rand(a = 0, b = 1) {
    return a + (b - a) * this.rng();
  }

  hpMult() {
    // montée douce au début, raide à la fin : la pression culmine au dernier boss, pas au milieu de la partie
    const k = this.t / 285;
    const tier = 1 + (this.diff.hp - 1) * Math.min(1, 0.35 + k);
    return tier * (1 + ((this.stage.hpK * this.t) / 100) * (0.5 + 0.6 * k));
  }
  dmgScale() {
    return this.diff.dmg * (1 + (this.stage.dmgK * Math.min(this.t, 330)) / 300);
  }
  speedScale() {
    return 1 + (this.stage.speedK * Math.min(this.t, 330)) / 300;
  }
  get spawnR() {
    return Math.hypot(this.view.w, this.view.h) / 2 + 40;
  }

  setInput(x, y) {
    const m = Math.hypot(x, y);
    if (m > 1) {
      x /= m;
      y /= m;
    }
    this.input.x = x;
    this.input.y = y;
  }

  // ---------------------------------------------------------------- stats
  recompute(initial) {
    const p = this.p;
    const b = this.bonus;
    const tr = this.hero.trait;
    const pas = { hp: 0, speed: 0, magnet: 0, dmg: 0, cd: 0, area: 0, regen: 0, xp: 0, crit: 0 };
    for (const id in p.passives) {
      const d = PASSIVES[id];
      pas[d.stat] += d.per * p.passives[id];
    }
    const oldMax = p.maxHp;
    const s = this.stats;
    s.maxHp = HERO_BASE.hp * (1 + b.hp + (tr.hp || 0) + pas.hp);
    s.speed = HERO_BASE.speed * (1 + b.speed + (tr.speed || 0) + pas.speed);
    s.magnet = HERO_BASE.magnet * (1 + b.magnet + (tr.magnet || 0) + pas.magnet);
    s.dmg = 1 + b.dmg + (tr.dmg || 0) + pas.dmg;
    s.cd = Math.max(0.45, 1 - b.cd - (tr.cd || 0) - pas.cd);
    s.area = 1 + (tr.area || 0) + pas.area;
    s.regen = HERO_BASE.regen + (tr.regen || 0) + pas.regen;
    s.xp = 1 + b.xp + (tr.xp || 0) + pas.xp;
    s.crit = HERO_BASE.crit + b.crit + (tr.crit || 0) + pas.crit;
    p.maxHp = s.maxHp;
    if (!initial) p.hp += Math.max(0, p.maxHp - oldMax);
    for (const w of p.weapons) refreshWeaponStats(this, w);
  }

  addWeapon(id) {
    const w = makeWeapon(id, this.p.weapons.length);
    this.p.weapons.push(w);
    refreshWeaponStats(this, w);
    return w;
  }

  // ---------------------------------------------------------------- boucle
  update(dt) {
    if (this.state !== 'run') return;
    if (dt > 0.034) dt = 0.034;
    this.t += dt;
    const p = this.p;

    // timers différés
    for (let i = this.timers.length - 1; i >= 0; i--) {
      const tm = this.timers[i];
      tm.t -= dt;
      if (tm.t <= 0) {
        this.timers.splice(i, 1);
        tm.fn();
      }
    }

    // déplacement
    const mx = this.input.x;
    const my = this.input.y;
    const mm = Math.hypot(mx, my);
    p.moving = mm;
    p.x += mx * this.stats.speed * dt;
    p.y += my * this.stats.speed * dt;
    if (mm > 0.1) {
      p.faceX = mx / mm;
      p.faceY = my / mm;
      if (Math.abs(mx) > 0.15) p.face = mx > 0 ? 1 : -1;
    }
    if (p.hitCd > 0) p.hitCd -= dt;
    if (p.inv > 0) p.inv -= dt;
    p.hp = Math.min(p.maxHp, p.hp + this.stats.regen * dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 30);

    // grille
    this.grid.clear();
    for (let i = 0; i < this.enemies.length; i++) {
      if (!this.enemies[i].dead) this.grid.insert(this.enemies[i]);
    }

    this.updateSpawns(dt);
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.dead) continue;
      if (e.boss) updateBoss(this, e, dt);
      else updateEnemy(this, e, dt);
    }
    for (let i = 0; i < p.weapons.length; i++) updateWeapon(this, p.weapons[i], dt);
    this.updateShots(dt);
    this.updateEnemyShots(dt);
    this.updatePickups(dt);

    // nettoyage
    compact(this.enemies);
    compact(this.shots);
    compact(this.eshots);
    compact(this.gems);
    compact(this.pickups);

    if (this.state === 'run') this.checkLevelUp();
  }

  // ---------------------------------------------------------------- apparitions
  spawnPos(dist) {
    const a = this.rng() * Math.PI * 2;
    return { x: this.p.x + Math.cos(a) * dist, y: this.p.y + Math.sin(a) * dist };
  }

  currentPool() {
    let pool = this.stage.pools[0];
    for (const pl of this.stage.pools) if (this.t >= pl.from) pool = pl;
    return pool.w;
  }

  updateSpawns(dt) {
    const st = this.stage;
    // évènements chronométrés
    while (this.eventIdx < st.events.length && this.t >= st.events[this.eventIdx].t) {
      const ev = st.events[this.eventIdx++];
      if (ev.type === 'swarm') this.spawnSwarm(ev.enemy, ev.count);
      else if (ev.type === 'elite') {
        const pos = this.spawnPos(this.spawnR);
        this.spawnEnemy(ev.enemy, pos.x, pos.y, { elite: true });
        this.emit('warn', { key: 'warn.elite' });
      }
    }
    while (this.bossIdx < st.bosses.length && this.t >= st.bosses[this.bossIdx].t) {
      this.spawnBoss(st.bosses[this.bossIdx++]);
    }

    let target = Math.min(st.cap, st.dens0 + st.densK * this.t);
    if (this.boss) target *= 0.55;
    const alive = this.enemies.length;
    if (alive < target) {
      const rate = Math.min(16, 2.5 + (target - alive) * 0.7);
      this.spawnAcc += dt * rate;
      const pool = this.currentPool();
      let total = 0;
      for (const k in pool) total += pool[k];
      while (this.spawnAcc >= 1) {
        this.spawnAcc -= 1;
        let r = this.rng() * total;
        let pick = 'gumdrop';
        for (const k in pool) {
          r -= pool[k];
          if (r <= 0) {
            pick = k;
            break;
          }
        }
        const pos = this.spawnPos(this.spawnR + this.rng() * 30);
        this.spawnEnemy(pick, pos.x, pos.y);
      }
    } else {
      this.spawnAcc = 0;
    }
  }

  spawnSwarm(id, count) {
    this.emit('warn', { key: 'warn.swarm' });
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const d = this.spawnR + 10;
      this.spawnEnemy(id, this.p.x + Math.cos(a) * d, this.p.y + Math.sin(a) * d, { swarm: true });
    }
  }

  spawnEnemy(id, x, y, opt = {}) {
    if (this.enemies.length > this.stage.cap + 60 && !opt.force) return null;
    const def = ENEMIES[id];
    const hpM = this.hpMult();
    const k = opt.elite ? 7 : 1;
    const e = {
      uid: this.uid++, id, def, boss: false, elite: !!opt.elite,
      x, y, kx: 0, ky: 0,
      r: def.r * (opt.elite ? 1.45 : 1),
      hp: def.hp * hpM * k, maxHp: def.hp * hpM * k,
      speed: def.speed * (0.9 + this.rng() * 0.2) * this.speedScale() * (opt.elite ? 0.9 : 1),
      dmg: def.dmg * this.dmgScale() * (opt.elite ? 1.4 : 1),
      dead: false, flash: 0, ph: this.rng() * 6.28, st: 0, tm: 1 + this.rng() * 2,
      dirx: 0, diry: 0, wcd: [0, 0, 0, 0, 0, 0, 0, 0],
    };
    this.enemies.push(e);
    return e;
  }

  spawnBoss(b) {
    const def = BOSSES[b.id];
    const pos = this.spawnPos(Math.min(this.spawnR * 0.8, 330));
    // PV ajustés au niveau atteint : un bon build garde un vrai combat, un build faible reste jouable
    const expected = 5 + b.t / 16;
    const hp = b.hp * this.diff.hp * Math.min(2.2, Math.max(0.65, this.p.level / expected));
    const e = {
      uid: this.uid++, id: b.id, def, bossDef: def, boss: true, final: !!b.final,
      x: pos.x, y: pos.y, kx: 0, ky: 0, r: def.r, hp, maxHp: hp,
      speed: def.speed * this.speedScale(), dmg: def.dmg * this.dmgScale(),
      dead: false, born: this.t, flash: 0, ph: 0, st: 0, tm: 3, dirx: 0, diry: 0, wcd: [0, 0, 0, 0, 0, 0, 0, 0],
      pt: def.patterns.map((_, i) => 2 + i * 1.5), stun: 0, dashT: 0, dashSt: 0, ang: 0, spiral: 0, pose: 0,
    };
    this.enemies.push(e);
    this.boss = e;
    this.emit('boss', { id: b.id, name: def.name, final: !!b.final });
    this.shake = 6;
  }

  // ---------------------------------------------------------------- dégâts
  hitEnemy(e, base, sx, sy, kb = 80, noCrit = false) {
    if (e.dead) return;
    let dmg = base;
    let crit = false;
    if (!noCrit && this.rng() < this.stats.crit) {
      dmg *= 2;
      crit = true;
    }
    // un boss s'épuise après 40 s de combat : évite les fins de partie interminables
    if (e.boss) dmg *= 1 + Math.max(0, this.t - e.born - 40) / 20;
    e.hp -= dmg;
    e.flash = 0.1;
    if (kb && !e.boss) {
      const dx = e.x - sx;
      const dy = e.y - sy;
      const d = Math.hypot(dx, dy) || 1;
      const f = kb * (e.elite ? 0.4 : 1);
      e.kx += (dx / d) * f;
      e.ky += (dy / d) * f;
    }
    this.emit('dmg', { x: e.x, y: e.y - e.r, amount: dmg, crit });
    if (e.hp <= 0) this.killEnemy(e);
  }

  killEnemy(e) {
    if (e.dead) return;
    e.dead = true;
    this.kills++;
    this.emit('kill', { x: e.x, y: e.y, r: e.r, id: e.id, boss: e.boss, elite: e.elite, face: e.fx });
    if (this.kills === 100 || this.kills === 250 || this.kills % 500 === 0) {
      const c = this.kills < 500 ? 10 : 20;
      this.coins += c;
      this.emit('milestone', { n: this.kills, c });
    }
    if (e.boss) {
      this.bossKills++;
      if (this.boss === e) this.boss = this.enemies.find((o) => o.boss && !o.dead) || null;
      this.dropGem(e.x, e.y, 20 * this.stage.xpMult);
      this.dropPickup('chest', e.x, e.y, 1);
      this.dropPickup('heart', e.x + 24, e.y, 1);
      for (let i = 0; i < 8; i++) this.dropPickup('coin', e.x + this.rand(-40, 40), e.y + this.rand(-40, 40), 3);
      this.shake = 10;
      if (e.final) this.win();
      return;
    }
    const def = e.def;
    if (e.elite) {
      this.dropGem(e.x, e.y, def.xp * 6 * this.stage.xpMult);
      if (this.rng() < 0.5) this.dropPickup('heart', e.x, e.y, 1);
      this.dropPickup('coin', e.x + 10, e.y, 3);
      this.dropPickup('chest', e.x - 10, e.y, 1); // un combat d'élite est toujours récompensé
    } else {
      this.dropGem(e.x, e.y, def.xp * this.stage.xpMult);
      const r = this.rng();
      if (r < 0.07) this.dropPickup('coin', e.x, e.y, 1 + (this.rng() < 0.15 ? 2 : 0));
      else if (r < 0.075) this.dropPickup('heart', e.x, e.y, 1);
      else if (r < 0.0785) this.dropPickup('magnet', e.x, e.y, 1);
    }
    if (def.beh === 'split') {
      for (let i = 0; i < 2; i++) {
        const m = this.spawnEnemy('jellyMini', e.x + (i ? 10 : -10), e.y, { force: true });
        if (m) m.hp = m.maxHp = ENEMIES.jellyMini.hp * this.hpMult() * (e.elite ? 2 : 1);
      }
    }
  }

  damagePlayer(amount) {
    const p = this.p;
    if (p.hitCd > 0 || p.inv > 0 || this.state !== 'run') return;
    p.hp -= amount;
    p.hitCd = 0.5;
    this.emit('hurt', { amount });
    this.shake = Math.max(this.shake, 3);
    if (p.hp <= 0) {
      p.hp = 0;
      this.state = 'dead';
      this.emit('lose');
    }
  }

  revive() {
    if (this.state !== 'dead') return;
    const p = this.p;
    p.hp = p.maxHp * 0.6;
    p.inv = 2.5;
    this.state = 'run';
    this.revivesUsed++;
    this.eshots.length = 0;
    for (const e of this.enemies) {
      if (e.dead || e.boss) continue;
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 220) {
        e.kx += (dx / (d || 1)) * 420;
        e.ky += (dy / (d || 1)) * 420;
        e.hp -= e.maxHp * 0.35;
        if (e.hp <= 0) this.killEnemy(e);
      }
    }
    this.emit('revive', { x: p.x, y: p.y });
  }

  win() {
    this.state = 'won';
    for (const e of this.enemies) if (!e.dead) {
      e.dead = true;
      this.emit('kill', { x: e.x, y: e.y, r: e.r, id: e.id, boss: e.boss, face: e.fx });
    }
    this.emit('win');
  }

  // ---------------------------------------------------------------- drops
  dropGem(x, y, value) {
    value = Math.max(1, Math.round(value));
    if (this.gems.length > 320) {
      const g = this.gems[(this.rng() * this.gems.length) | 0];
      if (g && !g.dead) {
        g.v += value;
        return;
      }
    }
    this.gems.push({ x: x + this.rand(-4, 4), y: y + this.rand(-4, 4), v: value, att: false, dead: false, ph: this.rng() * 6 });
  }

  dropPickup(kind, x, y, v) {
    this.pickups.push({ kind, x, y, v, dead: false, att: false, ph: this.rng() * 6 });
  }

  // ---------------------------------------------------------------- projectiles
  updateShots(dt) {
    const p = this.p;
    for (let i = 0; i < this.shots.length; i++) {
      const s = this.shots[i];
      if (s.dead) continue;
      if (s.kind === 'bolt') {
        s.life -= dt;
        if (s.life <= 0) {
          s.dead = true;
          continue;
        }
        // guidage léger
        s.tt -= dt;
        if (s.tt <= 0 || !s.tgt || s.tgt.dead) {
          s.tt = 0.2;
          s.tgt = this.grid.nearest(s.x, s.y, 150, (e) => !s.hits.includes(e.uid));
        }
        if (s.tgt && !s.tgt.dead) {
          const dx = s.tgt.x - s.x;
          const dy = s.tgt.y - s.y;
          const d = Math.hypot(dx, dy) || 1;
          const sp = Math.hypot(s.vx, s.vy);
          const k = Math.min(1, 6 * dt);
          s.vx += ((dx / d) * sp - s.vx) * k;
          s.vy += ((dy / d) * sp - s.vy) * k;
          const n = Math.hypot(s.vx, s.vy) || 1;
          s.vx = (s.vx / n) * sp;
          s.vy = (s.vy / n) * sp;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        this.grid.query(s.x, s.y, s.r + 18, (e) => {
          if (s.dead || e.dead) return;
          const dx = e.x - s.x;
          const dy = e.y - s.y;
          const rr = e.r + s.r;
          if (dx * dx + dy * dy > rr * rr || s.hits.includes(e.uid)) return;
          s.hits.push(e.uid);
          this.hitEnemy(e, s.dmg, s.x - s.vx * 0.02, s.y - s.vy * 0.02, 60);
          if (s.pierce-- <= 0) s.dead = true;
        });
      } else if (s.kind === 'arrow') {
        s.life -= dt;
        if (s.life <= 0) {
          s.dead = true;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        this.grid.query(s.x, s.y, s.r + 18, (e) => {
          if (e.dead) return;
          const dx = e.x - s.x;
          const dy = e.y - s.y;
          const rr = e.r + s.r;
          if (dx * dx + dy * dy > rr * rr || s.hits.includes(e.uid)) return;
          s.hits.push(e.uid);
          this.hitEnemy(e, s.dmg, s.x - s.vx * 0.02, s.y - s.vy * 0.02, 80);
        });
      } else if (s.kind === 'leaf') {
        s.life -= dt;
        s.spin += dt * 14;
        if (s.life <= 0) {
          s.dead = true;
          continue;
        }
        if (s.out) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.trav += s.sp * dt;
          if (s.trav >= s.dist) s.out = false;
        } else {
          const dx = p.x - s.x;
          const dy = p.y - s.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 16) {
            s.dead = true;
            continue;
          }
          s.x += (dx / d) * s.sp * 1.15 * dt;
          s.y += (dy / d) * s.sp * 1.15 * dt;
        }
        const wi = s.widx;
        this.grid.query(s.x, s.y, s.r + 18, (e) => {
          if (e.dead || e.wcd[wi] > 0) return;
          const dx = e.x - s.x;
          const dy = e.y - s.y;
          const rr = e.r + s.r;
          if (dx * dx + dy * dy > rr * rr) return;
          e.wcd[wi] = 0.35;
          this.hitEnemy(e, s.dmg, s.x, s.y, 40);
        });
      } else if (s.kind === 'bomb') {
        s.t += dt;
        const k = Math.min(1, s.t / s.dur);
        s.x = s.sx + (s.tx - s.sx) * k;
        s.y = s.sy + (s.ty - s.sy) * k;
        s.h = Math.sin(k * Math.PI) * 38;
        if (k >= 1) {
          s.dead = true;
          this.explode(s.tx, s.ty, s.radius, s.dmg);
        }
      }
    }
  }

  explode(x, y, radius, dmg) {
    this.emit('boom', { x, y, r: radius });
    this.grid.query(x, y, radius + 20, (e) => {
      if (e.dead) return;
      const dx = e.x - x;
      const dy = e.y - y;
      const rr = radius + e.r;
      if (dx * dx + dy * dy <= rr * rr) this.hitEnemy(e, dmg, x, y, 170);
    });
  }

  updateEnemyShots(dt) {
    const p = this.p;
    for (let i = 0; i < this.eshots.length; i++) {
      const s = this.eshots[i];
      s.life -= dt;
      if (s.life <= 0) {
        s.dead = true;
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const dx = p.x - s.x;
      const dy = p.y - s.y;
      const rr = p.r * 0.85 + s.r;
      if (dx * dx + dy * dy < rr * rr) {
        s.dead = true;
        this.damagePlayer(s.dmg);
      }
    }
  }

  fireEnemyShot(x, y, ang, speed, dmg, r = 5, life = 4) {
    if (this.eshots.length > 160) return;
    this.eshots.push({ x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, dmg, r, life, dead: false });
  }

  // ---------------------------------------------------------------- gemmes et objets
  updatePickups(dt) {
    const p = this.p;
    const mag = this.stats.magnet;
    const mag2 = mag * mag;
    for (let i = 0; i < this.gems.length; i++) {
      const g = this.gems[i];
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const d2 = dx * dx + dy * dy;
      if (!g.att && d2 < mag2) g.att = true;
      if (g.att) {
        const d = Math.sqrt(d2) || 1;
        g.sp = Math.min(520, (g.sp || 140) + 900 * dt);
        g.x += (dx / d) * g.sp * dt;
        g.y += (dy / d) * g.sp * dt;
        if (d < 12) {
          g.dead = true;
          this.gemsCollected++;
          this.emit('gem', { x: g.x, y: g.y });
          this.addXp(g.v * this.stats.xp);
        }
      }
    }
    for (let i = 0; i < this.pickups.length; i++) {
      const k = this.pickups[i];
      const dx = p.x - k.x;
      const dy = p.y - k.y;
      const d2 = dx * dx + dy * dy;
      const pr = k.kind === 'coin' ? mag : 26;
      if (!k.att && d2 < pr * pr) k.att = true;
      if (k.att) {
        const d = Math.sqrt(d2) || 1;
        k.sp = Math.min(480, (k.sp || 120) + 800 * dt);
        k.x += (dx / d) * k.sp * dt;
        k.y += (dy / d) * k.sp * dt;
        if (d < 14) {
          k.dead = true;
          this.collectPickup(k);
        }
      }
    }
  }

  collectPickup(k) {
    const p = this.p;
    if (k.kind === 'coin') {
      this.coins += k.v;
      this.emit('coin', { x: k.x, y: k.y, v: k.v });
    } else if (k.kind === 'heart') {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25);
      this.emit('heal', { x: p.x, y: p.y });
    } else if (k.kind === 'magnet') {
      for (const g of this.gems) g.att = true;
      this.emit('magnet', { x: p.x, y: p.y });
    } else if (k.kind === 'chest') {
      this.pendingChests++;
      this.emit('chest', { x: p.x, y: p.y });
    }
  }

  // ---------------------------------------------------------------- niveaux
  addXp(v) {
    const p = this.p;
    p.xp += v;
    while (p.xp >= p.xpNeed) {
      p.xp -= p.xpNeed;
      p.level++;
      p.xpNeed = XP_NEED(p.level);
      this.pendingLevels++;
    }
  }

  checkLevelUp() {
    if (this.pendingLevels > 0 || this.pendingChests > 0) {
      if (this.pendingLevels > 0) this.pendingLevels--;
      else {
        this.pendingChests--;
        this.chestPick = true;
      }
      this.choices = this.rollChoices(3);
      if (this.choices.every((c) => c.kind === 'heal' || c.kind === 'coins')) {
        // build complet : bonus automatique, sans interrompre la partie
        const p = this.p;
        p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15);
        this.coins += 5;
        this.choices = [];
        this.chestPick = false;
        this.emit('heal', { x: p.x, y: p.y });
        return;
      }
      this.state = 'levelup';
      this.emit('levelup', { level: this.p.level });
    }
  }

  rollChoices(n) {
    const p = this.p;
    const cands = [];
    const nW = p.weapons.length;
    const nP = Object.keys(p.passives).length;
    for (const w of p.weapons) {
      if (w.level < MAX_WEAPON_LEVEL) cands.push({ kind: 'weapon', id: w.id, level: w.level + 1, w: 3 });
    }
    // une arme trouvée tard arrive déjà améliorée : varier son équipement reste toujours payant
    const fresh = 1 + (this.t > 45) + (this.t > 120);
    if (nW < MAX_WEAPON_SLOTS) {
      for (const id of this.unlocked) {
        if (!p.weapons.some((w) => w.id === id)) cands.push({ kind: 'weapon', id, level: fresh, isNew: true, w: nW < 2 ? 4 : 2 });
      }
    }
    for (const id in p.passives) {
      if (p.passives[id] < MAX_PASSIVE_LEVEL) cands.push({ kind: 'passive', id, level: p.passives[id] + 1, w: 2.4 });
    }
    if (nP < MAX_PASSIVE_SLOTS) {
      for (const id of PASSIVE_ORDER) {
        if (!p.passives[id]) cands.push({ kind: 'passive', id, level: 1, w: 2 });
      }
    }
    // une évolution disponible est toujours proposée en premier
    const evo = p.weapons.find((w) => w.level === MAX_WEAPON_LEVEL && this.t >= EVO_TIME && p.passives[WEAPONS[w.id].evo.with]);
    const out = evo ? [{ kind: 'weapon', id: evo.id, level: EVO_LEVEL, evo: true }] : [];
    while (out.length < n && cands.length) {
      let total = 0;
      for (const c of cands) total += c.w;
      let r = this.rng() * total;
      let idx = 0;
      for (let i = 0; i < cands.length; i++) {
        r -= cands[i].w;
        if (r <= 0) {
          idx = i;
          break;
        }
      }
      out.push(cands.splice(idx, 1)[0]);
    }
    const fallbacks = [{ kind: 'heal', level: 0 }, { kind: 'coins', level: 0 }];
    while (out.length < n) out.push(fallbacks[out.length % 2]);
    return out;
  }

  reroll() {
    if (this.state !== 'levelup') return;
    this.rerollsUsed++;
    this.choices = this.rollChoices(3);
  }

  choose(i) {
    if (this.state !== 'levelup') return;
    const c = this.choices[i];
    if (!c) return;
    const p = this.p;
    if (c.kind === 'weapon') {
      const w = p.weapons.find((x) => x.id === c.id);
      if (w) {
        w.level = c.level;
        refreshWeaponStats(this, w);
      } else {
        const nw = this.addWeapon(c.id);
        nw.level = c.level;
        refreshWeaponStats(this, nw);
      }
    } else if (c.kind === 'passive') {
      p.passives[c.id] = c.level;
      this.recompute();
    } else if (c.kind === 'heal') {
      p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4);
    } else if (c.kind === 'coins') {
      this.coins += 25;
    }
    if (c.evo) {
      this.shake = 8;
      this.emit('evolve', { id: c.id, x: p.x, y: p.y });
    }
    this.chestPick = false;
    this.choices = [];
    this.state = 'run';
    p.inv = Math.max(p.inv, 0.6);
    this.emit('picked', { c });
    this.checkLevelUp();
  }

  // ---------------------------------------------------------------- bilan
  summary() {
    return {
      stageId: this.stageId,
      heroId: this.heroId,
      tier: this.tier,
      time: this.t,
      kills: this.kills,
      level: this.p.level,
      coinsPicked: this.coins,
      gems: this.gemsCollected,
      bosses: this.bossKills,
      won: this.state === 'won',
      weapons: this.p.weapons.map((w) => w.id),
      revives: this.revivesUsed,
    };
  }
}

function compact(arr) {
  let j = 0;
  for (let i = 0; i < arr.length; i++) {
    const a = arr[i];
    if (!a.dead) arr[j++] = a;
  }
  arr.length = j;
}
