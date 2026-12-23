// Sons synthétisés avec WebAudio (aucun fichier audio). Les morceaux sont dans music.js.
import { playStep, stepTime } from './music.js';

let ctx = null;
let master = null;
let musicGain = null;
let sfxGain = null;
const state = { sound: true, music: true, track: null, timer: null, step: 0, next: 0, bus: null };
const last = {};
const VOL = 0.75; // volume de la musique

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.8;
  master.connect(ctx.destination);
  sfxGain = ctx.createGain();
  sfxGain.gain.value = 0.5;
  sfxGain.connect(master);
  musicGain = ctx.createGain();
  musicGain.gain.value = VOL;
  musicGain.connect(master);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

export function setAudioPrefs(sound, music) {
  state.sound = sound;
  state.music = music;
  if (musicGain) musicGain.gain.value = music ? VOL : 0;
  if (!music) stopMusic();
  else if (state.track && !state.timer) startMusic(state.track);
}

function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slide = 0, dest) {
  const c = ctx;
  const t0 = c.currentTime + when;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(dest || sfxGain);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.2, hp = 800) {
  const c = ctx;
  const n = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'highpass';
  f.frequency.value = hp;
  const g = c.createGain();
  g.gain.value = vol;
  s.connect(f);
  f.connect(g);
  g.connect(sfxGain);
  s.start();
}

/** Coupe tout le son quand l'app passe en arrière-plan (ou pendant une pub), puis le rétablit. */
export function suspendAudio(off) {
  if (!ctx) return;
  if (off) ctx.suspend();
  else ctx.resume();
}

const SFX = {
  hit: () => tone(520 + Math.random() * 120, 0.06, 'square', 0.08, 0, -200),
  kill: () => {
    tone(380 + Math.random() * 80, 0.12, 'triangle', 0.14, 0, 260);
  },
  gem: () => tone(900 + Math.random() * 300, 0.07, 'sine', 0.1, 0, 300),
  coin: () => {
    tone(1200, 0.06, 'square', 0.08);
    tone(1600, 0.1, 'square', 0.08, 0.06);
  },
  hurt: () => {
    tone(180, 0.2, 'sawtooth', 0.2, 0, -100);
    noise(0.12, 0.1, 400);
  },
  levelup: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.18, i * 0.07)),
  picked: () => tone(700, 0.12, 'triangle', 0.15, 0, 400),
  boom: () => {
    noise(0.35, 0.3, 120);
    tone(90, 0.3, 'sine', 0.3, 0, -50);
  },
  slash: () => noise(0.1, 0.12, 2000),
  zap: () => {
    tone(1400, 0.12, 'sawtooth', 0.08, 0, -900);
  },
  boss: () => [196, 175, 147].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.18, i * 0.25)),
  warn: () => {
    tone(620, 0.12, 'square', 0.1);
    tone(620, 0.12, 'square', 0.1, 0.2);
  },
  heal: () => [660, 880].forEach((f, i) => tone(f, 0.12, 'sine', 0.15, i * 0.08)),
  magnet: () => tone(300, 0.3, 'sine', 0.2, 0, 600),
  creak: () => [0, 0.16, 0.32].forEach((w) => tone(240, 0.08, 'square', 0.08, w, 90)),
  jackpot: () => [523, 659, 784, 1046, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, i * 0.08)),
  land: () => {
    noise(0.3, 0.3, 90);
    tone(70, 0.4, 'sine', 0.4, 0, -30);
  },
  chest: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', 0.16, i * 0.06)),
  win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.25, 'triangle', 0.2, i * 0.11)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.16)),
  revive: () => [262, 392, 523, 784].forEach((f, i) => tone(f, 0.2, 'sine', 0.2, i * 0.08)),
  evolve: () => [523, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.08)),
  click: () => tone(660, 0.05, 'square', 0.07),
  buy: () => [880, 1100, 1320].forEach((f, i) => tone(f, 0.1, 'square', 0.1, i * 0.06)),
};
const RATE = { hit: 0.05, kill: 0.04, gem: 0.04, coin: 0.05, slash: 0.1, zap: 0.1 };

export function sfx(name) {
  if (!state.sound || !SFX[name]) return;
  if (!ensure() || ctx.state !== 'running') return;
  const now = performance.now() / 1000;
  const gap = RATE[name] || 0;
  if (gap && now - (last[name] || 0) < gap) return;
  last[name] = now;
  SFX[name]();
}

// Musique : les notes sont programmées un peu à l'avance sur l'horloge audio, donc le rythme reste stable même si le jeu rame.
const AHEAD = 0.25;

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (state.next < ctx.currentTime) state.next = ctx.currentTime + 0.05; // retour d'arrière-plan
  while (state.next < ctx.currentTime + AHEAD) {
    playStep(ctx, state.bus, state.track, state.step++, state.next);
    state.next += stepTime(state.track);
  }
}

export function startMusic(track) {
  if (state.track === track && state.timer) return;
  stopTimer();
  state.track = track;
  if (!state.music || !ensure()) return;
  state.step = 0;
  state.next = 0;
  state.bus = ctx.createGain();
  state.bus.connect(musicGain);
  state.timer = setInterval(schedule, 60);
  schedule();
}

function stopTimer() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
  if (state.bus) {
    // fondu rapide de l'ancien morceau
    const b = state.bus;
    b.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    setTimeout(() => b.disconnect(), 700);
    state.bus = null;
  }
}

export function stopMusic() {
  stopTimer();
}

export function vibrate(ms) {
  try {
    navigator.vibrate?.(ms);
  } catch (e) {
    /* ignore */
  }
}
