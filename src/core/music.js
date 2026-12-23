// Musiques : une par monde, une pour le menu, une pour les boss. Tout est joué par des instruments synthétisés, sans fichier audio.
// Notation : 8 mesures, 8 croches chacune. Un nombre = degré de la gamme (0 = tonique, 7 = octave), un point = silence.
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const PHRYGIAN = [0, 1, 3, 5, 7, 8, 10];

const parse = (s) => s.split('|').flatMap((bar) => bar.trim().split(/\s+/).map((x) => (x === '.' ? null : +x)));

export const TRACKS = {
  menu: {
    bpm: 98, root: 65, scale: MAJOR, chords: [0, 5, 3, 4, 0, 5, 1, 4], lead: 'bell', bass: 'R . . 5 . . 5 .', drums: ['k.......k.......', '....s.......s...', '..h...h...h...h.'],
    tune: '4 . 2 . 0 1 2 . | 5 . 4 . 2 . . . | 3 . 5 . 7 . 5 . | 4 . . . 1 2 1 . | 4 . 2 . 0 1 2 4 | 5 . 7 . 5 . 4 . | 3 4 3 1 . 1 2 . | 1 . . . . . . .',
  },
  meadow: {
    bpm: 134, root: 60, scale: MAJOR, chords: [0, 3, 4, 0, 5, 3, 4, 4], lead: 'pluck', bass: 'R . O . R . O .', drums: ['k...k...k...k...', '....s.......s...', '..h...h...h...h.'],
    tune: '0 2 4 . 4 5 4 2 | 3 . 5 . 7 5 3 . | 4 . 6 . 8 6 4 . | 4 2 0 . 2 . . . | 5 . 4 5 7 . 5 . | 3 3 5 . 7 . 8 . | 9 8 7 6 4 . 6 . | 7 . . 4 7 . . .',
  },
  cave: {
    bpm: 118, root: 57, scale: MINOR, chords: [0, 0, 3, 4, 0, 5, 3, 4], lead: 'soft', bass: 'R . . R . 5 . .', drums: ['k.....k...k.....', '....s.......s..s', 'h..h..h.h..h..h.'],
    tune: '0 . 2 0 . 4 . 3 | 2 . 0 . -1 . 0 . | 3 . 5 3 . 7 . 5 | 4 . 3 . 2 . 1 . | 0 . 2 4 . 7 . 6 | 5 . 4 . 2 . . . | 3 2 3 5 4 . 2 . | 1 . -1 . 0 . . .',
  },
  frosty: {
    bpm: 126, root: 62, scale: MAJOR, chords: [0, 4, 5, 3, 0, 4, 3, 4], lead: 'bell', bass: 'R . 5 . O . 5 .', drums: ['k.......k.k.....', '....s.......s...', 'h.h.h.h.h.h.h.hh'],
    tune: '7 4 2 4 7 . 9 . | 8 . 6 . 4 . . . | 5 7 9 7 5 . 4 . | 3 . 5 . 7 . . . | 7 4 2 4 7 . 11 . | 9 . 8 . 6 . 4 . | 5 . 3 . 5 7 8 . | 8 . . . 6 . . .',
  },
  volcano: {
    bpm: 144, root: 52, scale: PHRYGIAN, chords: [0, 0, 5, 6, 0, 0, 1, 0], lead: 'brass', bass: 'R R O R R R O R', drums: ['k..k..k.k..k..k.', '....s.......s...', 'h.h.h.h.h.h.h.h.'], up: 12,
    tune: '0 0 . 0 2 . 1 0 | . 0 2 . 4 . 2 . | 5 . 4 . 2 . 4 . | 6 . 4 . 2 . 1 . | 0 0 . 0 4 . 3 2 | . 4 7 . 6 . 4 . | 5 4 3 1 3 . 1 . | 0 . . 0 0 . . .',
  },
  boss: {
    bpm: 158, root: 48, scale: HARMONIC, chords: [0, 0, 5, 4, 0, 3, 5, 4], lead: 'brass', bass: 'R R R R R R O 5', drums: ['k...k...k...k.k.', '....s.......s.s.', 'hhh.hhh.hhh.hhh.'], up: 12,
    tune: '0 2 4 2 7 4 2 4 | 0 2 4 2 6 4 2 1 | 5 7 9 7 5 . 4 . | 4 6 8 6 4 . . . | 7 . 7 6 7 . 9 . | 10 . 9 . 7 . 5 . | 5 4 5 7 9 . 7 . | 6 . 4 . 6 . 8 .',
  },
};
for (const t of Object.values(TRACKS)) {
  t.tune = parse(t.tune);
  t.bass = t.bass.split(' ');
}

const freq = (tr, deg) => {
  const n = tr.scale.length;
  const oct = Math.floor(deg / n);
  return 440 * Math.pow(2, (tr.root + tr.scale[((deg % n) + n) % n] + oct * 12 - 69) / 12);
};

function voice(c, dest, type, f, t, dur, vol, { attack = 0.008, cut = 0, detune = 0 } = {}) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = f;
  o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let out = o;
  if (cut) {
    const fl = c.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = cut;
    o.connect(fl);
    out = fl;
  }
  out.connect(g);
  g.connect(dest);
  o.start(t);
  o.stop(t + dur + 0.02);
}

const LEADS = {
  bell: (c, d, f, t, s) => {
    voice(c, d, 'sine', f * 2, t, s * 3, 0.2);
    voice(c, d, 'sine', f * 6, t, s * 0.8, 0.035);
  },
  pluck: (c, d, f, t, s) => {
    voice(c, d, 'triangle', f * 2, t, s * 1.4, 0.24);
    voice(c, d, 'square', f * 2, t, s * 0.5, 0.03);
  },
  soft: (c, d, f, t, s) => {
    voice(c, d, 'triangle', f * 2, t, s * 1.9, 0.24, { attack: 0.02 });
    voice(c, d, 'sine', f, t, s * 1.6, 0.1);
  },
  brass: (c, d, f, t, s) => {
    voice(c, d, 'sawtooth', f, t, s * 1.3, 0.085, { attack: 0.015, cut: 2200, detune: 6 });
    voice(c, d, 'square', f, t, s * 1.1, 0.045, { cut: 1800, detune: -6 });
  },
};

let hiss = null; // bruit blanc réutilisé pour les percussions
function drum(c, d, kind, t) {
  if (kind === 'k') {
    const o = c.createOscillator();
    const g = c.createGain();
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.11);
    g.gain.setValueAtTime(0.42, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    o.connect(g);
    g.connect(d);
    o.start(t);
    o.stop(t + 0.18);
    return;
  }
  if (!hiss || hiss.sampleRate !== c.sampleRate) {
    hiss = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate);
    const a = hiss.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  }
  const s = c.createBufferSource();
  s.buffer = hiss;
  const f = c.createBiquadFilter();
  const g = c.createGain();
  const len = kind === 's' ? 0.13 : 0.035;
  f.type = kind === 's' ? 'bandpass' : 'highpass';
  f.frequency.value = kind === 's' ? 1900 : 7500;
  g.gain.setValueAtTime(kind === 's' ? 0.2 : 0.06, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f);
  f.connect(g);
  g.connect(d);
  s.start(t);
  s.stop(t + len + 0.01);
}

/** Durée d'une double-croche, en secondes. */
export const stepTime = (name) => 15 / TRACKS[name].bpm;

/** Joue la double-croche n° `step` du morceau à l'instant t. */
export function playStep(c, dest, name, step, t) {
  const tr = TRACKS[name];
  const s = stepTime(name) * 2;
  const bar = Math.floor(step / 16) % 8;
  const six = step % 16;
  for (const line of tr.drums) if (line[six] !== '.') drum(c, dest, line[six], t);
  if (step % 2) return;
  const i = six / 2;
  const chord = tr.chords[bar];
  const oct = tr.scale.length;
  const n = tr.tune[bar * 8 + i];
  // un tour sur deux, la mélodie se tait sur deux mesures : la boucle lasse moins
  const quiet = Math.floor(step / 128) % 2 === 1 && (bar === 4 || bar === 5);
  if (n !== null && !quiet) LEADS[tr.lead](c, dest, freq(tr, n) * (tr.up ? 2 : 1), t, s);
  const b = tr.bass[i];
  if (b !== '.') voice(c, dest, 'triangle', freq(tr, chord + (b === '5' ? 4 : b === 'O' ? oct : 0)) / (tr.up ? 1 : 2), t, s * 1.1, 0.3, { cut: 900 });
  if (i === 0 || (quiet && i % 2 === 0)) {
    for (const k of [0, 2, 4]) voice(c, dest, 'triangle', freq(tr, chord + k + (quiet ? (i / 2) % 3 : 0)) * (tr.up ? 2 : 1), t, quiet ? s * 1.6 : s * 7, 0.05, { attack: 0.05 });
  }
}
