// Point d'entrée : initialise les modules, relie moteur, rendu, interface et services, puis lance la boucle.
import './style.css';
import { app } from './app.js';
import { CONFIG } from './config.js';
import { loadSave, persist, persistNow, todayStr } from './core/storage.js';
import { t, setLang, detectLang, tn } from './core/i18n.js';
import { unlockAudio, setAudioPrefs, startMusic, stopMusic, sfx, vibrate, suspendAudio } from './core/audio.js';
import { Input } from './core/input.js';
import { Game } from './game/game.js';
import { botInput, botChoose } from './game/bot.js';
import { buildSprites } from './render/sprites.js';
import { Renderer } from './render/renderer.js';
import { STAGES, STAGE_ORDER } from './data/stages.js';
import { HEROES } from './data/heroes.js';
import { WEAPONS } from './data/weapons.js';
import { loadArt, artURL } from './art.js';
import { $, applyI18n, toast, modal, closeModal } from './ui/dom.js';
import { initMenu, renderAll, showTab, placeMenuArt } from './ui/screens.js';
import { initRun, showHud, updateHud, banner, hurtFlash, showTutorial, showLevelUp, showChest, bossEntrance, showPause, showRevive, showResult, hideOverlay, markDoubled, rerollsLeft } from './ui/run.js';
import { installMocks } from './ui/mocks.js';
import { initIap, hasVip } from './services/iap.js';
import { initAds, showRewarded, rewardedAvailable, maybeShowInterstitial } from './services/ads.js';
import { isNative } from './services/platform.js';
import { currentBonus, unlockedWeapons, stageUnlocked, playTier, ENDLESS, runReward, applyRun, applyEntitlements } from './meta/progress.js';
import { addKills, activePet, activeTrail, heroLook } from './meta/collection.js';
import { ensureDaily, updateMissions, refreshLogin, todayChallenge } from './meta/missions.js';
import { gainHeroXp, heroProgress } from './meta/heroLevels.js';
import { bonusFromLevels } from './meta/bonuses.js';
import { META_ORDER } from './data/metaUpgrades.js';
import { DAILY_META, DAILY_TIER } from './data/daily.js';

const flow = { level: false, dead: false, finished: false, result: null };
let last = 0;

// Une seule pub récompensée à la fois : un double appui ne doit jamais donner deux récompenses.
let adBusy = false;
async function watchAd(placement) {
  if (adBusy) return false;
  adBusy = true;
  try {
    const ok = await showRewarded(placement);
    if (!ok && !rewardedAvailable()) toast(t('ad.none'));
    return ok;
  } finally {
    adBusy = false;
  }
}

// ---------------------------------------------------------------- démarrage d'une partie
/** mode : 'daily' pour le défi du jour ; sinon le monde et la difficulté choisis à l'accueil (dont le mode sans fin). */
function startRun(mode) {
  const save = app.save;
  const daily = mode === 'daily' ? todayChallenge(save) : null;
  if (!daily && !stageUnlocked(save, save.selStage)) {
    toast(t('home.locked'));
    return;
  }
  ensureDaily(save);
  unlockAudio();
  const endless = !daily && playTier(save) === ENDLESS;
  if (daily) save.challenge.tries++;
  // défi : mêmes améliorations prêtées et toutes les armes, pour que chacun parte à égalité
  const setup = daily ? {
    mode: 'daily', heroId: daily.heroId, stageId: daily.stageId, rule: daily.rule, tier: DAILY_TIER[daily.stageId],
    bonus: bonusFromLevels(Object.fromEntries(META_ORDER.map((id) => [id, DAILY_META]))),
  } : {
    mode: endless ? 'endless' : 'normal', heroId: save.selHero, stageId: save.selStage, tier: endless ? 1 : playTier(save),
    heroLevel: heroProgress(save, save.selHero).level, bonus: currentBonus(save), weapons: unlockedWeapons(save),
  };
  const g = new Game({
    ...setup,
    pet: activePet(save),
    seenBosses: save.seenBosses,
    seed: (Math.random() * 1e9) | 0,
    vip: hasVip(),
    fx: true,
  });
  g.view = app.renderer.view;
  app.game = g;
  app.mode = 'run';
  app.paused = false;
  flow.level = flow.dead = flow.finished = false;
  flow.result = null;
  app.renderer.look = daily ? daily.heroId : heroLook(save, save.selHero);
  app.renderer.trail = activeTrail(save);
  app.renderer.setStage(g.stage);
  app.renderer.reset();
  hideOverlay();
  showHud(true);
  app.input.setEnabled(true);
  startMusic(g.stageId);
  if (daily) banner(t('rule.' + daily.rule));
  else if (endless) banner(t('tier.4'));
  if (!save.tutorialDone) {
    app.tuto = { step: 'move', since: 0 };
    showTutorial('move');
    save.tutorialDone = true;
    persist();
  } else {
    app.tuto = null;
    showTutorial(false);
  }
}

/** Première partie : trois conseils courts, chacun affiché quand il devient utile. */
function updateTutorial(g, dt) {
  const T = app.tuto;
  T.since += dt;
  const next = (step) => {
    app.tuto = step ? { step, since: 0 } : null;
    showTutorial(step || false);
  };
  if (T.step === 'fury') {
    if (T.since > 6 || g.furyT > 0) next(null);
  } else if (g.p.level > 1) next(null);
  else if (T.step === 'move' && g.p.moving > 0.1 && T.since > 1.2) next('auto');
  else if (T.step === 'auto' && T.since > 2.6 && g.gems.length + g.gemsCollected > 0) next('gems');
  else if (T.step === 'gems' && T.since > 6) next(null);
}

function goHome() {
  hideOverlay();
  const go = async () => {
    await maybeShowInterstitial();
    app.mode = 'menu';
    app.game = null;
    app.input.setEnabled(false);
    showHud(false);
    ensureDaily(app.save);
    refreshLogin(app.save);
    persist();
    app.renderer.setStage(STAGES[app.save.selStage]);
    renderAll();
    startMusic('menu');
  };
  return go();
}

// ---------------------------------------------------------------- fin de partie
function finishRun(g) {
  if (flow.finished) return;
  flow.finished = true;
  const save = app.save;
  const vip = hasVip();
  const summary = g.summary();
  const before = STAGE_ORDER.filter((s) => stageUnlocked(save, s));
  const rw = runReward(summary, save, vip);
  const coins = rw.base + rw.vipBonus;
  applyRun(save, summary, coins + rw.first);
  save.seenBosses = g.seen;
  const pets = addKills(save, summary.killsBy);
  const hero = gainHeroXp(save, summary);
  save.stats.revives += g.revivesUsed;
  save.stats.rerolls += g.rerollsUsed;
  updateMissions(save, summary);
  const after = STAGE_ORDER.filter((s) => stageUnlocked(save, s));
  const unlocked = after.find((s) => !before.includes(s)) || null;
  persistNow();
  flow.result = { summary, base: rw.base, coins, vip, doubled: false };
  showResult({ won: summary.won, summary, coins, first: rw.first, record: rw.record, hero, pets, vip, unlockedStage: unlocked, canDouble: !vip && rewardedAvailable() });
  sfx(summary.won ? 'win' : 'lose');
  stopMusic();
  renderAll();
}

// ---------------------------------------------------------------- actions appelées par l'UI
Object.assign(app.actions, {
  startRun,
  goHome,
  pause() {
    if (app.mode !== 'run' || !app.game || app.paused || app.game.state !== 'run') return;
    app.paused = true;
    app.input.setEnabled(false);
    showPause(app.game);
  },
  resume() {
    app.paused = false;
    if (app.game) app.game.p.inv = Math.max(app.game.p.inv, 0.8); // le temps de reposer le doigt
    app.input.setEnabled(true);
    hideOverlay();
  },
  async askQuit() {
    const yes = await modal({ title: t('pause.quit'), body: `<p>${t('quit.confirm')}</p>`, buttons: [{ label: t('pause.resume'), value: false }, { label: t('quit.yes'), cls: 'white', value: true }] });
    if (yes) app.actions.quitRun();
    else app.actions.resume();
  },
  quitRun() {
    app.paused = false;
    hideOverlay();
    if (app.game) {
      app.game.state = 'dead';
      finishRun(app.game);
    }
  },
  choose(i) {
    const g = app.game;
    if (!g || g.state !== 'levelup') return;
    sfx('picked');
    g.choose(i);
    flow.level = false;
    hideOverlay();
    app.input.setEnabled(true);
  },
  async reroll() {
    const g = app.game;
    if (!g || g.state !== 'levelup' || rerollsLeft(g) <= 0) return;
    if (!hasVip()) {
      const ok = await watchAd('reroll');
      if (!ok || g !== app.game || g.state !== 'levelup') return;
    }
    g.reroll();
    showLevelUp(g);
  },
  async revive() {
    const g = app.game;
    if (!g || g.state !== 'dead') return;
    if (!hasVip()) {
      const ok = await watchAd('revive');
      if (!ok || g !== app.game || g.state !== 'dead' || flow.finished) return;
    }
    g.revive();
    flow.dead = false;
    hideOverlay();
    app.input.setEnabled(true);
    sfx('revive');
  },
  declineRevive() {
    hideOverlay();
    if (app.game) finishRun(app.game);
  },
  async doubleCoins() {
    const r = flow.result;
    if (!r || r.doubled) return;
    const ok = await watchAd('double');
    if (!ok || r.doubled) return;
    r.doubled = true;
    app.save.coins += r.coins;
    app.save.stats.coinsEarned += r.coins;
    app.save.stats.doubled++;
    persistNow();
    sfx('coin');
    markDoubled(r.coins * 2);
    renderAll();
  },
});

// ---------------------------------------------------------------- évènements du moteur (sons, vibrations, bannières)
function onGameEvent(ev) {
  const g = app.game;
  switch (ev.type) {
    case 'dmg': sfx('hit'); break;
    case 'kill': sfx('kill'); break;
    case 'gem': sfx('gem'); break;
    case 'coin': sfx('coin'); break;
    case 'hurt':
      sfx('hurt');
      hurtFlash();
      if (app.save.settings.vibrate) vibrate(40);
      break;
    case 'boom': sfx('boom'); break;
    case 'slash':
    case 'thrust': sfx('slash'); break;
    case 'zap': sfx('zap'); break;
    case 'heal': sfx('heal'); break;
    case 'magnet': sfx('magnet'); break;
    case 'chest': break; // le son est joué à l'ouverture
    case 'furyReady':
      sfx('levelup');
      if (!app.save.furyTip) {
        app.save.furyTip = true;
        app.tuto = { step: 'fury', since: 0 };
        showTutorial('fury');
      }
      break;
    case 'fury':
      sfx('jackpot');
      vibrate(60);
      banner(t('fury.go'), null, false);
      break;
    case 'land': sfx('land'); break;
    case 'bossEnd':
      if (g.state !== 'won') startMusic(g.stageId);
      break;
    case 'levelup':
      if (!g.chestPick) sfx('levelup');
      break;
    case 'evolve':
      sfx('evolve');
      banner(t('evo.done', { n: tn(WEAPONS[ev.id].evo.name) }), artURL(`icon/w_${ev.id}_evo`));
      break;
    case 'boss':
      sfx('boss');
      startMusic('boss');
      bossEntrance(tn(ev.name), ev.d);
      break;
    case 'milestone':
      sfx('coin');
      banner(t('run.kills', { n: ev.n, c: ev.c }), null, true);
      break;
    case 'warn':
      sfx('warn');
      banner(t(ev.key));
      break;
    default: break;
  }
}

// ---------------------------------------------------------------- boucle principale
let beat = 1 / 60; // rythme moyen de l'écran

function frame(ts) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (ts - last) / 1000 || 0.016);
  // les petites irrégularités d'horloge sont lissées : le défilement reste régulier à 60, 90 ou 120 images/s
  beat += (Math.min(dt, 0.034) - beat) * 0.08;
  if (Math.abs(dt - beat) < 0.004) dt = beat;
  last = ts;
  const r = app.renderer;
  if (app.mode === 'run' && app.game) {
    const g = app.game;
    if (!app.paused) {
      const n = Math.max(1, app.timeScale | 0);
      g.fxOn = n === 1;
      for (let i = 0; i < n; i++) {
        if (g.state === 'levelup' && app.autoplay) {
          botChoose(g);
          flow.level = false;
          hideOverlay();
        }
        if (g.state !== 'run') break;
        if (app.autoplay) botInput(g);
        else {
          const [x, y] = app.input.vector();
          g.setInput(x, y);
        }
        // téléphone lent : plusieurs petits pas, pour que le jeu ne passe jamais au ralenti
        const sub = Math.ceil(dt / 0.034);
        for (let k = 0; k < sub; k++) g.update(dt / sub);
        if (n > 1) g.events.length = 0;
      }
    }
    if (g.state === 'levelup' && !flow.level) {
      flow.level = true;
      app.input.setEnabled(false);
      if (g.chestPick) showChest(g);
      else showLevelUp(g);
    }
    if (g.state === 'dead' && !flow.dead && !flow.finished) {
      flow.dead = true;
      app.input.setEnabled(false);
      if (g.revivesUsed < 1 && (hasVip() || rewardedAvailable())) showRevive(g);
      else finishRun(g);
    }
    if (g.state === 'won' && !flow.finished && !flow.winTimer) {
      flow.winTimer = setTimeout(() => {
        flow.winTimer = null;
        app.input.setEnabled(false);
        finishRun(g);
      }, 1300);
    }
    r.consume(g, g.events);
    r.render(g, dt);
    updateHud(g);
    if (app.tuto && !app.paused) updateTutorial(g, dt);
    if (!app.paused && g.state === 'run' && r.adapt(dt)) g.view = r.view;
  } else {
    r.renderIdle(dt);
  }
}

// ---------------------------------------------------------------- amorçage
/** Navigateur : si une version plus récente est en ligne, recharge la page en contournant le cache (10 min chez GitHub Pages). */
async function reloadIfOutdated(params) {
  if (isNative() || import.meta.env.DEV) return false;
  try {
    const r = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(2500) });
    const { version } = await r.json();
    if (!version || version === CONFIG.version || params.get('v') === version) return false;
    params.set('v', version);
    location.replace(`${location.pathname}?${params}`);
    return true;
  } catch (e) {
    return false; // hors ligne : on joue avec la version présente
  }
}

/** Écran de chargement : barre de progression, et bouton « réessayer » si le réseau lâche. */
async function loadGame() {
  for (;;) {
    try {
      await loadArt((k) => {
        $('#loadBar').style.width = `${Math.round(k * 100)}%`;
      });
      return;
    } catch (e) {
      const msg = $('#loadMsg');
      msg.innerHTML = `${t('load.error')}<br><button class="btn sm">${t('load.retry')}</button>`;
      await new Promise((r) => { $('button', msg).onclick = r; });
      msg.textContent = '';
    }
  }
}

async function boot() {
  const params = new URLSearchParams(location.search);
  if (await reloadIfOutdated(params)) return;
  if (params.get('test')) window.__autoReward = true;
  // ?demo=1 (navigateur seulement) : bouton « Essayer » sur les héros non débloqués, dans une sauvegarde à part.
  const demo = params.get('demo') && !isNative();
  const save = loadSave(demo ? '.try' : '');
  app.demo = !!demo;
  app.save = save;
  setLang(detectLang(save.settings.lang));
  setAudioPrefs(save.settings.sound, save.settings.music);
  applyI18n();
  await loadGame();
  app.renderer = new Renderer($('#game'), null);
  app.sprites = app.renderer.S = buildSprites(app.renderer.scale);
  app.renderer.onEvent = onGameEvent;
  app.renderer.opts = save.settings;
  app.renderer.setStage(STAGES[save.selStage]);
  app.input = new Input($('#touch'), $('#joy'), $('#joyKnob'));
  app.input.setSensitivity(save.settings.sens);
  const resize = () => {
    app.renderer.resize();
    placeMenuArt();
    if (app.game) app.game.view = app.renderer.view;
  };
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  installMocks();
  ensureDaily(save);
  refreshLogin(save);
  applyEntitlements(save);
  persist();
  initMenu();
  initRun();

  // Pause automatique quand l'app passe en arrière-plan.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      app.actions.pause();
      suspendAudio(true);
      persistNow();
    } else {
      suspendAudio(false);
      ensureDaily(app.save);
      refreshLogin(app.save);
      if (app.mode === 'menu') renderAll();
    }
  });
  window.addEventListener('pagehide', persistNow);

  // Débloque l'audio au premier geste.
  const unlock = () => {
    unlockAudio();
    if (app.mode === 'menu') startMusic('menu');
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);

  // Bouton retour Android + passage en arrière-plan (natif).
  if (isNative()) {
    import('@capacitor/app').then(({ App }) => {
      App.addListener('backButton', () => {
        if (app.mode === 'run') {
          if (app.paused) app.actions.resume();
          else app.actions.pause();
        } else if (!$('#modal').classList.contains('hidden')) closeModal();
        else if (app.tab !== 'home') showTab('home');
        else App.minimizeApp();
      });
      App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          app.actions.pause();
          persistNow();
        }
        suspendAudio(!isActive);
      });
    });
    import('@capacitor/status-bar').then(({ StatusBar }) => StatusBar.hide?.()).catch(() => {});
    import('@capacitor/splash-screen').then(({ SplashScreen }) => SplashScreen.hide()).catch(() => {});
  }

  // dès l'accueil, prépare l'animation du héros choisi pendant un moment calme
  app.warmHero = () => (window.requestIdleCallback || setTimeout)(() => app.renderer.prepareHero(heroLook(app.save, app.save.selHero)));
  app.warmHero();
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && app.mode === 'run' && !app.paused) app.game.startFury();
  });

  window.__mm = { app, startRun, goHome, finishRun, STAGES, HEROES, CONFIG };
  $('#loading').remove();
  requestAnimationFrame(frame);

  // Services : achats puis pubs (le consentement UMP s'affiche avant toute pub).
  initIap().then(() => {
    applyEntitlements(app.save);
    persist();
    renderAll();
  });
  setTimeout(() => initAds().then(renderAll), 600);
}

boot();
