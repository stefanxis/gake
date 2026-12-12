/* SINBOUND audio: fully procedural WebAudio (no files). Engine, SFX, generative music, settings UI, game hooks.
   Owned by the AUDIO agent. Public API: SB.Audio.play(name,opts) music(track) setVolume(which,v) mute(which,b) names() debug() ... */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA || {};
const A = SB.Audio = { version: 1, errs: 0, hooks: [], hookMiss: [] };
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const AC = window.AudioContext || window.webkitAudioContext;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
// own PRNG (never touch SB.rng: it is saved with the character and drives loot/shops)
function rng32(seed) { let s = (seed >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const safe = (fn) => function () { try { return fn.apply(this, arguments); } catch (e) { A.errs++; A.lastErr = e; } };

/* ====================================================================== settings */
const CFG_DEF = { aMaster: 0.8, aSfx: 0.9, aMusic: 0.55, aMuteM: false, aMuteS: false, aMuteMu: false };
const S0 = SB.settings = SB.settings || {};
function loadCfg() {
  for (const k in CFG_DEF) {
    let v = S0[k];
    if (typeof CFG_DEF[k] === 'number') { v = Number(v); S0[k] = isFinite(v) && S0[k] != null && S0[k] !== '' ? clamp(v, 0, 1) : CFG_DEF[k]; }
    else S0[k] = (v === undefined || v === null) ? CFG_DEF[k] : !!v;
  }
}
loadCfg();
const save = () => { try { SB.saveSettings && SB.saveSettings(); } catch (e) { } };
Object.assign(SB.STR = SB.STR || {}, {
  snd_title: ['Audio', 'เสียง'], snd_master: ['Master volume', 'เสียงรวม'], snd_sfx: ['Sound effects', 'เสียงเอฟเฟกต์'], snd_music: ['Music', 'เสียงดนตรี'],
  snd_mute: ['Mute', 'ปิดเสียง'], snd_test: ['Test sound', 'ทดสอบเสียง'], snd_off: ['Audio muted', 'ปิดเสียงอยู่']
});

/* ====================================================================== per-context resources */
const RES = new WeakMap();
const SEAM = 0.05;
const res = c => { let r = RES.get(c); if (!r) { r = {}; RES.set(c, r); } return r; };
function noiseBuf(c, kind) {
  const r = res(c); if (r[kind]) return r[kind];
  const sr = c.sampleRate, n = Math.floor(sr * 3), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), rnd = rng32(kind === 'white' ? 101 : kind === 'pink' ? 202 : 303);
  if (kind === 'white') for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
  else if (kind === 'pink') { let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; } }
  else { let l = 0; for (let i = 0; i < n; i++) { const w = rnd() * 2 - 1; l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } }
  let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); const k = 0.9 / (pk || 1); for (let i = 0; i < n; i++) d[i] *= k;
  const F = Math.floor(sr * SEAM); for (let i = 0; i < F; i++) { const t = i / F; d[i] = d[i] * t + d[n - F + i] * (1 - t); } // loop seam: loopEnd = n-F
  r[kind] = b; return b;
}
function impulse(c) {
  const r = res(c); if (r.ir) return r.ir;
  const sr = c.sampleRate, len = Math.floor(sr * 1.7), b = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch), rnd = rng32(ch ? 77 : 33); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp += (rnd() * 2 - 1 - lp) * (0.75 - 0.6 * t); d[i] = lp * Math.pow(1 - t, 2.2) * (i < sr * 0.012 ? i / (sr * 0.012) : 1); } }
  r.ir = b; return b;
}
const SAT = (() => { const n = 2048, a = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1, ax = Math.abs(x), y = ax < 0.7 ? ax : 0.7 + 0.28 * Math.tanh((ax - 0.7) / 0.28); a[i] = x < 0 ? -y : y; } return a; })();

/* master chain: buses -> highpass(DC) -> compressor -> soft saturator (hard ceiling < 0.95) -> master -> destination */
function makeChain(c, dest) {
  const C = {}, g = () => c.createGain();
  C.master = g(); C.sfx = g(); C.musicDuck = g(); C.music = g(); C.amb = g();
  C.hp = c.createBiquadFilter(); C.hp.type = 'highpass'; C.hp.frequency.value = 22; C.hp.Q.value = 0.5;
  C.comp = c.createDynamicsCompressor(); C.comp.threshold.value = -12; C.comp.knee.value = 8; C.comp.ratio.value = 12; C.comp.attack.value = 0.003; C.comp.release.value = 0.14;
  C.sat = c.createWaveShaper(); C.sat.curve = SAT; try { C.sat.oversample = '2x'; } catch (e) { }
  C.sfx.connect(C.hp); C.music.connect(C.hp); C.amb.connect(C.hp); C.musicDuck.connect(C.music);
  C.hp.connect(C.comp); C.comp.connect(C.sat); C.sat.connect(C.master); C.master.connect(dest);
  C.sfxVerb = g(); C.musVerb = g(); const ir = impulse(c);
  for (const [inp, out, lvl] of [[C.sfxVerb, C.sfx, 0.55], [C.musVerb, C.musicDuck, 0.8]]) { const cv = c.createConvolver(); cv.buffer = ir; const o = g(); o.gain.value = lvl; inp.connect(cv); cv.connect(o); o.connect(out); }
  return C;
}

/* ====================================================================== synth primitives */
const reg = (E, n) => { if (E.nodes) E.nodes.push(n); return n; };
function env(g, t, a, v, d, hold) {
  const p = g.gain; v = Math.max(0.0002, v);
  p.setValueAtTime(0.0001, t); p.linearRampToValueAtTime(v, t + Math.max(0.0005, a));
  if (hold) { p.setValueAtTime(v, t + a + hold); }
  p.exponentialRampToValueAtTime(0.0001, t + a + (hold || 0) + Math.max(0.01, d));
}
function mkFilter(E, type, f0, f1, t, dur, q) {
  const c = E.c, lim = c.sampleRate * 0.45, f = c.createBiquadFilter(); f.type = type; f.Q.value = q || 0.7;
  f.frequency.setValueAtTime(clamp(f0, 20, lim), t); if (f1) f.frequency.exponentialRampToValueAtTime(clamp(f1, 20, lim), t + dur);
  return f;
}
function sendTo(E, n, lvl) { if (lvl && E.rv) { const s = E.c.createGain(); s.gain.value = lvl; n.connect(s); s.connect(E.rv); } }
function tone(E, o) {
  const c = E.c, p = o.np ? 1 : (E.p || 1), t = E.t + (o.t || 0), a = o.a == null ? 0.004 : o.a, d = o.d == null ? 0.15 : o.d, hold = o.hold || 0, end = t + a + hold + d;
  if (o.f * p > c.sampleRate * 0.45) return null;
  const os = reg(E, c.createOscillator()); os.type = o.type || 'sine';
  os.frequency.setValueAtTime(o.f * p, t); if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2 * p), t + (o.fd || (a + hold + d)));
  if (o.det) os.detune.value = o.det;
  if (o.vib) { const l = reg(E, c.createOscillator()), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(os.detune); l.start(t); l.stop(end + 0.05); }
  let n = os;
  if (o.lp) { const f = mkFilter(E, 'lowpass', o.lp * p, o.lp2 && o.lp2 * p, t, o.lpd || (a + hold + d), o.q); n.connect(f); n = f; }
  if (o.hp) { const f = mkFilter(E, 'highpass', o.hp * p, o.hp2 && o.hp2 * p, t, a + d, o.q); n.connect(f); n = f; }
  const g = c.createGain(); env(g, t, a, o.v == null ? 0.3 : o.v, d, hold); n.connect(g); n = g;
  if (o.am) { const ag = c.createGain(), l = reg(E, c.createOscillator()), lg = c.createGain(); ag.gain.value = 1 - o.am[1] / 2; l.type = 'square'; l.frequency.value = o.am[0]; lg.gain.value = o.am[1] / 2; l.connect(lg); lg.connect(ag.gain); l.start(t); l.stop(end + 0.05); n.connect(ag); n = ag; }
  n.connect(o.dest || E.out); sendTo(E, n, o.rv);
  os.start(t); os.stop(end + 0.05);
  return n;
}
function noiz(E, o) {
  const c = E.c, p = E.p || 1, t = E.t + (o.t || 0), a = o.a == null ? 0.003 : o.a, d = o.d == null ? 0.1 : o.d, hold = o.hold || 0, end = t + a + hold + d;
  const s = reg(E, c.createBufferSource()); const buf = noiseBuf(c, o.col || 'white'); s.buffer = buf; s.loop = true; s.loopStart = 0; s.loopEnd = (buf.length - Math.floor(c.sampleRate * SEAM)) / c.sampleRate;
  let n = s;
  if (o.ft) { const f = mkFilter(E, o.ft, (o.f || 1000) * p, o.f2 && o.f2 * p, t, o.fd || (a + hold + d), o.q); n.connect(f); n = f; }
  if (o.ft2) { const f = mkFilter(E, o.ft2, (o.g || 1000) * p, o.g2 && o.g2 * p, t, a + hold + d, o.q2); n.connect(f); n = f; }
  const g = c.createGain(); env(g, t, a, o.v == null ? 0.3 : o.v, d, hold); n.connect(g); n = g;
  if (o.am) { const ag = c.createGain(), l = reg(E, c.createOscillator()), lg = c.createGain(); ag.gain.value = 1 - o.am[1] / 2; l.type = 'square'; l.frequency.value = o.am[0]; lg.gain.value = o.am[1] / 2; l.connect(lg); lg.connect(ag.gain); l.start(t); l.stop(end + 0.05); n.connect(ag); n = ag; }
  n.connect(o.dest || E.out); sendTo(E, n, o.rv);
  s.start(t, E.rn() * 1.4); s.stop(end + 0.05);
}
const BELL_A = [1, 0.55, 0.28, 0.12], BELL_D = [1, 0.65, 0.45, 0.3];
function bell(E, o) {
  const r = o.r || [1, 2.76, 5.4, 8.93]; const p = E.p || 1;
  r.forEach((x, i) => { const f = o.f * x; if (f * p < 9000) tone(E, { f, t: o.t, a: 0.002, d: o.d * BELL_D[i % 4], v: (o.v || 0.2) * BELL_A[i % 4], rv: o.rv, dest: o.dest }); });
}
const T = tone, N = noiz, B = bell;

function accent(E, ele, t, v) {
  v = v || 1;
  switch (ele) {
    case 'fire': for (let i = 0; i < 3; i++) N(E, { t: t + i * 0.03, ft: 'highpass', f: 3500, d: 0.02, v: 0.22 * v }); T(E, { t, f: 90, f2: 50, d: 0.25, v: 0.35 * v }); break;
    case 'ice': B(E, { f: 2200, t, d: 0.3, v: 0.14 * v }); N(E, { t, ft: 'highpass', f: 6000, d: 0.07, v: 0.2 * v }); break;
    case 'lightning': T(E, { t, type: 'sawtooth', f: 2800, f2: 200, d: 0.1, v: 0.16 * v }); N(E, { t, ft: 'highpass', f: 3500, d: 0.08, v: 0.25 * v }); break;
    case 'dark': T(E, { t, type: 'sawtooth', f: 130, f2: 55, d: 0.35, v: 0.2 * v, lp: 500 }); break;
    case 'light': B(E, { f: 1568, t, d: 0.5, v: 0.16 * v, rv: 0.3 }); break;
    case 'poison': T(E, { t, f: 420, f2: 150, d: 0.14, v: 0.2 * v, vib: [30, 200] }); T(E, { t: t + 0.05, f: 800, f2: 380, d: 0.06, v: 0.1 * v }); break;
    default: N(E, { t, ft: 'lowpass', f: 3000, f2: 800, d: 0.06, v: 0.2 * v });
  }
}
const PAL = {
  phys: { f: 300, ty: 'triangle', nf: 1800, col: 'white' }, fire: { f: 180, ty: 'sawtooth', nf: 1000, col: 'pink' }, ice: { f: 900, ty: 'sine', nf: 5000, col: 'white' },
  lightning: { f: 500, ty: 'square', nf: 4000, col: 'white' }, dark: { f: 110, ty: 'sawtooth', nf: 500, col: 'brown' }, light: { f: 700, ty: 'sine', nf: 3500, col: 'pink' }, poison: { f: 240, ty: 'triangle', nf: 700, col: 'brown' }
};
const pal = o => PAL[o && o.ele] || PAL.phys;

/* ====================================================================== SFX definitions */
const SND = {};
// S(name, maxDuration(s), {pri,cd,max,v,sp}, fn(E,o))   pri: 0 ambient .. 3 critical; cd = min seconds between starts; max = concurrent; sp = pitch random spread
function S(name, d, opt, fn) { SND[name] = Object.assign({ d, pri: 1, cd: 0.04, max: 4, v: 1, sp: 0.05, f: fn, name }, opt); }

/* --- weapon swings --- */
S('swing_sword', 0.32, { cd: 0.05, v: 0.8 }, (E, o) => { const h = o.heavy ? 1.4 : 1; N(E, { ft: 'bandpass', f: 700 / h, f2: 2800 / h, q: 1.1, a: 0.04, d: 0.2 * h, v: 0.5 }); T(E, { f: 1900 / h, f2: 900 / h, d: 0.12, v: 0.05, type: 'triangle' }); if (o.heavy) T(E, { f: 130, f2: 60, d: 0.15, v: 0.3 }); });
S('swing_axe', 0.45, { cd: 0.07, v: 0.85 }, (E, o) => { N(E, { ft: 'lowpass', f: 350, f2: 1800, q: 0.9, a: 0.07, d: 0.3, v: 0.6, col: 'pink' }); T(E, { f: 110, f2: 55, a: 0.06, d: 0.25, v: 0.35 }); if (o.heavy) N(E, { t: 0.2, ft: 'lowpass', f: 600, d: 0.12, v: 0.3 }); });
S('swing_spear', 0.25, { cd: 0.05, v: 0.8 }, (E, o) => { N(E, { ft: 'bandpass', f: 2200, f2: 5200, q: 1.4, a: 0.02, d: 0.13, v: 0.45 }); T(E, { f: 600, f2: 1500, a: 0.01, d: 0.12, v: 0.07, type: 'triangle' }); if (o.heavy) T(E, { t: 0.1, f: 200, f2: 90, d: 0.1, v: 0.3 }); });
S('swing_dagger', 0.16, { cd: 0.04, v: 0.7 }, (E, o) => { N(E, { ft: 'bandpass', f: 3200, f2: 7000, q: 1.5, a: 0.01, d: 0.07, v: 0.4 }); T(E, { f: 3800, f2: 2400, d: 0.04, v: 0.06 }); });
S('swing_bow', 0.28, { cd: 0.05, v: 0.8 }, (E, o) => { T(E, { type: 'triangle', f: 520, f2: 170, d: 0.14, v: 0.3, lp: 1400 }); N(E, { ft: 'highpass', f: 2500, d: 0.03, v: 0.3 }); N(E, { t: 0.03, ft: 'bandpass', f: 2800, f2: 1000, q: 1.2, a: 0.01, d: 0.12, v: 0.22 }); });
S('swing_staff', 0.9, { cd: 0.06, v: 0.8 }, (E, o) => { T(E, { f: 520, f2: 1040, a: 0.02, d: 0.2, v: 0.2, rv: 0.2 }); T(E, { t: 0.04, f: 1560, f2: 2100, d: 0.18, v: 0.07, am: [30, 0.6] }); N(E, { ft: 'highpass', f: 5000, a: 0.03, d: 0.18, v: 0.1 }); });
S('shoot_enemy', 0.22, { cd: 0.07, max: 3, v: 0.55, pri: 0 }, (E, o) => { if (o.arrow) { T(E, { type: 'triangle', f: 400, f2: 160, d: 0.1, v: 0.25, lp: 1200 }); N(E, { ft: 'bandpass', f: 2200, f2: 900, d: 0.1, v: 0.18 }); } else { T(E, { f: 300, f2: 700, a: 0.02, d: 0.16, v: 0.18, type: 'triangle' }); N(E, { ft: 'bandpass', f: 1500, f2: 800, d: 0.15, v: 0.12 }); } });

/* --- hits --- */
function hitCore(E, ele, crit, heavy) {
  const k = heavy ? 1.6 : 1;
  switch (ele) {
    case 'fire': N(E, { col: 'pink', ft: 'bandpass', f: 500, f2: 1600, q: 0.8, d: 0.18 * k, v: 0.5 }); T(E, { f: 110, f2: 45, d: 0.2 * k, v: 0.5 }); for (let i = 0; i < 3; i++) N(E, { t: 0.02 + i * 0.035, ft: 'highpass', f: 3000, d: 0.02, v: 0.25 }); break;
    case 'ice': B(E, { f: 2300, d: 0.28, v: 0.16 }); B(E, { f: 3100, t: 0.015, d: 0.2, v: 0.1 }); N(E, { ft: 'highpass', f: 5000, d: 0.09, v: 0.3 }); T(E, { f: 200, f2: 90, d: 0.1 * k, v: 0.35 }); break;
    case 'lightning': T(E, { type: 'sawtooth', f: 3200, f2: 180, d: 0.12, v: 0.22 }); N(E, { ft: 'highpass', f: 2500, d: 0.14, v: 0.3, am: [70, 0.8] }); T(E, { type: 'square', f: 90, d: 0.14, v: 0.16, am: [60, 1], lp: 400 }); break;
    case 'poison': T(E, { f: 320, f2: 110, d: 0.16, v: 0.4, vib: [28, 300] }); N(E, { col: 'brown', ft: 'lowpass', f: 700, f2: 300, d: 0.2, v: 0.5 }); T(E, { t: 0.05, f: 700, f2: 350, d: 0.07, v: 0.15 }); break;
    case 'dark': T(E, { type: 'sawtooth', f: 140, f2: 60, d: 0.3 * k, v: 0.26, lp: 600 }); T(E, { type: 'sawtooth', f: 147, f2: 63, d: 0.3 * k, v: 0.2, lp: 500 }); N(E, { col: 'brown', ft: 'lowpass', f: 500, d: 0.22, v: 0.5 }); break;
    case 'light': B(E, { f: 1319, d: 0.4, v: 0.2, rv: 0.2 }); B(E, { f: 1976, t: 0.03, d: 0.3, v: 0.12 }); N(E, { ft: 'highpass', f: 6000, d: 0.06, v: 0.15 }); T(E, { f: 180, f2: 80, d: 0.08, v: 0.25 }); break;
    default: T(E, { f: 170, f2: 55, d: 0.12 * k, v: 0.6 }); N(E, { ft: 'lowpass', f: 3500, f2: 900, d: 0.07, v: 0.45 }); T(E, { type: 'triangle', f: 900, f2: 400, d: 0.04, v: 0.2 });
  }
  if (crit) { B(E, { f: 1800, d: 0.35, v: 0.2, rv: 0.15 }); T(E, { type: 'sawtooth', f: 600, f2: 1600, d: 0.08, v: 0.1, lp: 3000 }); N(E, { ft: 'highpass', f: 6500, d: 0.05, v: 0.2 }); }
  if (heavy) { T(E, { f: 75, f2: 30, d: 0.45, v: 0.7 }); N(E, { ft: 'lowpass', f: 1500, f2: 150, d: 0.35, v: 0.5, rv: 0.2 }); }
}
for (const ele of ['phys', 'fire', 'ice', 'lightning', 'poison', 'dark', 'light']) S('hit_' + ele, 1.05, { cd: 0.035, max: 5, v: 0.85, sp: 0.07 }, (E, o) => hitCore(E, ele, o.crit, o.heavy));
S('hit_heavy', 1.1, { pri: 2, cd: 0.08, max: 2, v: 0.9 }, (E, o) => hitCore(E, o.ele || 'phys', true, true));
S('hurt', 0.4, { pri: 2, cd: 0.08, max: 2, v: 1, sp: 0.04 }, (E, o) => { T(E, { f: 120, f2: 55, d: 0.18, v: 0.6 }); N(E, { ft: 'lowpass', f: 1800, f2: 400, d: 0.14, v: 0.45 }); T(E, { type: 'sawtooth', f: 260, f2: 120, d: 0.2, v: 0.2, lp: 700 }); if (o.heavy) T(E, { f: 70, f2: 30, d: 0.35, v: 0.6 }); });
S('block', 0.5, { cd: 0.08, max: 2, v: 0.8 }, (E, o) => { B(E, { f: 1300, r: [1, 1.5, 2.17, 3.5], d: 0.35, v: 0.28 }); N(E, { ft: 'highpass', f: 4000, d: 0.04, v: 0.3 }); T(E, { f: 160, f2: 90, d: 0.08, v: 0.35 }); });
S('dodge', 0.35, { cd: 0.12, v: 0.7 }, (E, o) => { N(E, { col: 'pink', ft: 'lowpass', f: 300, f2: 1400, q: 0.8, a: 0.07, d: 0.2, v: 0.5 }); N(E, { t: 0.02, ft: 'highpass', f: 3000, a: 0.05, d: 0.12, v: 0.07 }); });
S('perfect_dodge', 1.4, { pri: 2, cd: 0.25, max: 1, v: 0.9 }, (E, o) => { [1318, 1760, 2637].forEach((f, i) => B(E, { f, t: i * 0.07, d: 0.7, v: 0.2, rv: 0.4 })); N(E, { ft: 'highpass', f: 7000, a: 0.1, d: 0.5, v: 0.07, rv: 0.2 }); T(E, { f: 220, f2: 440, d: 0.3, v: 0.12 }); });
S('miss', 0.2, { cd: 0.2, max: 1, v: 0.35, pri: 0 }, (E, o) => { N(E, { ft: 'bandpass', f: 1200, f2: 2400, q: 1, a: 0.03, d: 0.1, v: 0.3 }); });
S('break', 1.2, { pri: 2, cd: 0.3, max: 1, v: 0.9 }, (E, o) => { N(E, { ft: 'highpass', f: 2000, d: 0.1, v: 0.5 }); T(E, { f: 300, f2: 60, d: 0.35, v: 0.6 }); B(E, { f: 620, r: [1, 1.6, 2.3, 3.7], d: 0.5, v: 0.22, rv: 0.2 }); });
S('react', 0.7, { cd: 0.12, max: 2, v: 0.55 }, (E, o) => { T(E, { f: 500, f2: 1900, a: 0.01, d: 0.18, v: 0.16, type: 'triangle' }); B(E, { f: 1760, t: 0.06, d: 0.3, v: 0.12, rv: 0.2 }); N(E, { ft: 'highpass', f: 4000, a: 0.01, d: 0.12, v: 0.15 }); });

/* --- death --- */
S('die_small', 0.5, { cd: 0.05, max: 4, v: 0.8 }, (E, o) => { T(E, { f: 420, f2: 90, d: 0.2, v: 0.35 }); N(E, { ft: 'lowpass', f: 2200, f2: 400, d: 0.14, v: 0.4 }); N(E, { t: 0.05, ft: 'highpass', f: 5000, d: 0.04, v: 0.1 }); });
S('die_medium', 0.8, { cd: 0.06, max: 3, v: 0.85 }, (E, o) => { T(E, { f: 300, f2: 55, d: 0.35, v: 0.5 }); N(E, { ft: 'lowpass', f: 1400, f2: 200, d: 0.4, v: 0.5 }); T(E, { type: 'sawtooth', f: 180, f2: 70, d: 0.3, v: 0.12, lp: 500 }); });
S('die_large', 1.3, { pri: 2, cd: 0.1, max: 2, v: 0.95 }, (E, o) => { T(E, { f: 150, f2: 32, d: 0.65, v: 0.75 }); N(E, { ft: 'lowpass', f: 900, f2: 100, d: 0.8, v: 0.6, rv: 0.25 }); T(E, { type: 'sawtooth', f: 160, f2: 45, d: 0.55, v: 0.15, lp: 400 }); N(E, { t: 0.2, col: 'brown', ft: 'lowpass', f: 300, d: 0.5, v: 0.5 }); });
S('die_boss', 3.4, { pri: 3, cd: 1, max: 1, v: 1 }, (E, o) => {
  T(E, { f: 90, f2: 22, d: 2.2, v: 0.95 }); N(E, { ft: 'lowpass', f: 3000, f2: 80, d: 2.4, v: 0.8, rv: 0.6 });
  T(E, { type: 'sawtooth', f: 520, f2: 40, d: 2.0, v: 0.25, lp: 1500, lp2: 150, rv: 0.4 }); T(E, { type: 'sawtooth', f: 524, f2: 41, d: 2.0, v: 0.2, lp: 1200, lp2: 120 });
  for (let i = 0; i < 4; i++) N(E, { t: 0.25 + i * 0.28, col: 'brown', ft: 'lowpass', f: 400, d: 0.3, v: 0.5 });
  B(E, { f: 110, t: 1.1, d: 2.0, v: 0.3, rv: 0.6 }); B(E, { f: 880, t: 1.5, d: 1.5, v: 0.1, rv: 0.6 });
});
S('merc_down', 0.6, { cd: 0.4, max: 1, v: 0.6 }, (E, o) => { T(E, { f: 330, f2: 110, d: 0.4, v: 0.3, type: 'triangle' }); N(E, { ft: 'lowpass', f: 900, d: 0.3, v: 0.3 }); });

/* --- skills --- */
S('cast_arc', 0.5, { cd: 0.06, v: 0.9 }, (E, o) => { const P = pal(o), big = o.big ? 1.3 : 1; N(E, { col: P.col, ft: 'bandpass', f: P.nf * 0.5, f2: P.nf * 1.8, q: 1, a: 0.04, d: 0.24 * big, v: 0.55 }); T(E, { type: P.ty, f: P.f * 1.2, f2: P.f * 3, d: 0.2, v: 0.1, lp: 3000 }); T(E, { f: 120, f2: 55, d: 0.14, v: 0.3 }); accent(E, o.ele, 0.05, 0.8); });
S('cast_nova', 1.2, { cd: 0.08, v: 0.95, pri: 2 }, (E, o) => { const P = pal(o); T(E, { type: P.ty, f: P.f, f2: P.f * 3, a: 0.1, d: 0.35, v: 0.16, lp: 3500, rv: 0.2 }); N(E, { col: P.col, ft: 'bandpass', f: 300, f2: P.nf * 1.5, q: 0.9, a: 0.14, d: 0.4, v: 0.5, rv: 0.2 }); T(E, { t: 0.2, f: 190, f2: 45, d: 0.4, v: 0.6 }); N(E, { t: 0.2, ft: 'lowpass', f: 2200, f2: 300, d: 0.35, v: 0.4 }); accent(E, o.ele, 0.2, 1); });
S('cast_proj', 0.5, { cd: 0.05, max: 4, v: 0.85 }, (E, o) => {
  const P = pal(o); const n = Math.min(o.n || 1, 5);
  for (let i = 0; i < n; i++) { const t = i * 0.025;
    if (o.arrow) { T(E, { t, type: 'triangle', f: 560, f2: 190, d: 0.12, v: 0.28 / Math.sqrt(n), lp: 1500 }); N(E, { t, ft: 'highpass', f: 2500, d: 0.03, v: 0.25 / Math.sqrt(n) }); N(E, { t: t + 0.03, ft: 'bandpass', f: 3000, f2: 1100, q: 1.2, d: 0.1, v: 0.2 / Math.sqrt(n) }); }
    else { N(E, { t, col: P.col, ft: 'bandpass', f: P.nf, f2: P.nf * 2, q: 1, a: 0.01, d: 0.14, v: 0.4 / Math.sqrt(n) }); T(E, { t, type: P.ty, f: P.f * 2, f2: P.f * 1.1, d: 0.16, v: 0.2 / Math.sqrt(n), lp: 3000 }); }
  }
  if (!o.arrow) accent(E, o.ele, 0.02, 0.5);
});
S('cast_dash', 0.4, { cd: 0.08, v: 0.85 }, (E, o) => { N(E, { ft: 'bandpass', f: 400, f2: 4500, q: 0.9, a: 0.03, d: 0.2, v: 0.6 }); T(E, { f: 140, f2: 70, d: 0.1, v: 0.35 }); T(E, { f: 300, f2: 1200, a: 0.02, d: 0.18, v: 0.1 }); accent(E, o.ele, 0.05, 0.4); });
S('cast_ground', 4.2, { cd: 0.08, v: 0.95, pri: 2 }, (E, o) => {
  const P = pal(o), dl = clamp(o.delay == null ? 0.5 : o.delay, 0, 1.5), ticks = clamp(o.ticks || 1, 1, 8), gap = clamp(o.gap || 0.3, 0.1, 0.5);
  T(E, { type: P.ty, f: P.f, f2: P.f * 2, a: Math.max(0.05, dl * 0.8), d: 0.12, v: 0.12, lp: 1800, rv: 0.15 });
  for (let i = 0; i < ticks; i++) { const t = dl + i * gap, s = i === 0 ? 1 : 0.6;
    T(E, { t, f: 105, f2: 36, d: 0.5, v: 0.8 * s }); N(E, { t, ft: 'lowpass', f: 1700, f2: 150, d: 0.45, v: 0.6 * s, rv: 0.2 });
    if (!o.ele || o.ele === 'phys') for (let j = 0; j < 4; j++) N(E, { t: t + 0.04 + j * 0.05, ft: 'bandpass', f: 1800 + j * 400, d: 0.03, v: 0.15 * s });
    accent(E, o.ele, t, s);
  }
});
S('cast_chain', 0.9, { cd: 0.1, v: 0.9, pri: 2 }, (E, o) => { const n = clamp(o.n || 4, 2, 6); for (let i = 0; i < n; i++) { const t = i * 0.075, k = Math.pow(0.93, i); T(E, { t, type: 'sawtooth', f: 2800 * k, f2: 260 * k, d: 0.09, v: 0.22 }); N(E, { t, ft: 'highpass', f: 3000, d: 0.07, v: 0.32, am: [80, 0.7] }); } T(E, { type: 'square', f: 55, d: 0.4, v: 0.2, am: [50, 1], lp: 300 }); N(E, { t: n * 0.07, col: 'brown', ft: 'lowpass', f: 400, d: 0.4, v: 0.3 }); });
S('cast_buff', 1.4, { cd: 0.15, v: 0.9, pri: 2 }, (E, o) => { [392, 523, 659].forEach((f, i) => T(E, { t: i * 0.07, f, d: 0.35, v: 0.2, type: 'triangle', rv: 0.3 })); N(E, { ft: 'highpass', f: 6000, a: 0.2, d: 0.35, v: 0.08 }); T(E, { f: 196, d: 0.55, a: 0.1, v: 0.14, rv: 0.2 }); B(E, { f: 1047, t: 0.21, d: 0.5, v: 0.1, rv: 0.3 }); });
S('cast_heal', 1.6, { cd: 0.15, v: 0.9, pri: 2 }, (E, o) => { [523, 659, 784, 1047].forEach((f, i) => B(E, { f, t: i * 0.09, d: 0.7, v: 0.16, rv: 0.35 })); T(E, { f: 262, a: 0.15, d: 0.7, v: 0.13, type: 'triangle', rv: 0.3 }); N(E, { ft: 'highpass', f: 7000, a: 0.2, d: 0.4, v: 0.05 }); });
S('cast_summon', 1.8, { cd: 0.2, v: 0.9, pri: 2 }, (E, o) => { T(E, { type: 'sawtooth', f: 70, f2: 150, a: 0.3, d: 0.5, v: 0.28, lp: 400, lp2: 1000, vib: [6, 40], rv: 0.3 }); N(E, { ft: 'bandpass', f: 900, f2: 300, q: 2, a: 0.25, d: 0.5, v: 0.3, rv: 0.3 }); B(E, { f: 233, t: 0.5, d: 0.7, v: 0.16, rv: 0.4 }); T(E, { t: 0.6, f: 90, f2: 38, d: 0.35, v: 0.6 }); });
S('cast_teleport', 0.8, { cd: 0.15, v: 0.85 }, (E, o) => { T(E, { f: 200, f2: 2800, d: 0.12, v: 0.22 }); N(E, { t: 0.1, ft: 'bandpass', f: 5000, f2: 800, q: 1.5, d: 0.22, v: 0.35 }); T(E, { t: 0.12, f: 2800, f2: 300, d: 0.2, v: 0.18 }); B(E, { f: 1568, t: 0.18, d: 0.3, v: 0.08, rv: 0.2 }); });
S('cast_ult', 2.8, { pri: 3, cd: 0.4, max: 1, v: 1 }, (E, o) => {
  const P = pal(o);
  T(E, { f: 95, f2: 22, d: 1.5, v: 0.95 }); N(E, { ft: 'lowpass', f: 3000, f2: 100, d: 1.4, v: 0.8, rv: 0.5 }); T(E, { type: 'sawtooth', f: 240, f2: 52, d: 1.1, v: 0.3, lp: 900, rv: 0.3 });
  [523, 784, 1047, 1568].forEach((f, i) => B(E, { f, t: 0.04 + i * 0.05, d: 1.5, v: 0.12, rv: 0.5 })); accent(E, o.ele, 0.02, 1.4);
  N(E, { t: 0.05, col: P.col, ft: 'bandpass', f: 600, f2: P.nf, q: 0.8, d: 0.9, v: 0.35, rv: 0.4 });
});
S('ult_riser', 1.7, { pri: 3, cd: 0.4, max: 1, v: 0.9 }, (E, o) => { const L = clamp(o.dur || 0.6, 0.25, 1.2); T(E, { type: 'sawtooth', f: 60, f2: 900, fd: L, a: L, d: 0.08, v: 0.22, lp: 250, lp2: 6000, lpd: L, rv: 0.2 }); N(E, { ft: 'bandpass', f: 200, f2: 7000, fd: L, q: 0.9, a: L, d: 0.08, v: 0.5 }); T(E, { f: 400, f2: 1800, fd: L, a: L, d: 0.08, v: 0.1, am: [14, 0.7] }); });
S('sk_meteor', 3.0, { pri: 3, cd: 0.4, max: 1, v: 1 }, (E, o) => {
  const dl = clamp(o.delay == null ? 0.9 : o.delay, 0.4, 1.4);
  T(E, { type: 'sawtooth', f: 80, f2: 200, a: dl * 0.4, d: 0.3, v: 0.15, lp: 500, rv: 0.2 });
  T(E, { t: dl - 0.7, f: 3200, f2: 240, d: 0.7, a: 0.05, v: 0.14 }); N(E, { t: dl - 0.7, ft: 'bandpass', f: 4000, f2: 400, q: 1, a: 0.1, d: 0.65, v: 0.35 });
  T(E, { t: dl, f: 100, f2: 24, d: 1.4, v: 1 }); N(E, { t: dl, ft: 'lowpass', f: 2800, f2: 90, d: 1.3, v: 0.8, rv: 0.5 }); accent(E, 'fire', dl, 1.5);
  for (let i = 0; i < 6; i++) N(E, { t: dl + 0.1 + i * 0.08, ft: 'bandpass', f: 1500 + i * 300, d: 0.04, v: 0.2 });
  N(E, { t: dl + 0.2, col: 'brown', ft: 'lowpass', f: 250, d: 1.0, v: 0.6 });
});
S('sk_frost_nova', 1.6, { pri: 2, cd: 0.2, max: 1, v: 0.95 }, (E, o) => {
  T(E, { f: 400, f2: 3000, a: 0.05, d: 0.3, v: 0.16, rv: 0.2 }); N(E, { ft: 'highpass', f: 3000, f2: 7000, a: 0.1, d: 0.5, v: 0.25, rv: 0.2 }); T(E, { t: 0.1, f: 90, f2: 40, d: 0.5, v: 0.55 });
  [1568, 2093, 2637, 3136].forEach((f, i) => B(E, { f, t: 0.1 + i * 0.05, d: 0.9, v: 0.12, rv: 0.5 })); const r = rng32(5);
  for (let i = 0; i < 7; i++) N(E, { t: 0.2 + r() * 0.4, ft: 'highpass', f: 5000 + r() * 2000, d: 0.025, v: 0.2 });
});
S('sk_chain_lightning', 1.6, { pri: 2, cd: 0.2, max: 1, v: 0.95 }, (E, o) => { const n = clamp(o.n || 4, 3, 7); for (let i = 0; i < n; i++) { const t = i * 0.085, k = Math.pow(0.92, i); T(E, { t, type: 'sawtooth', f: 3200 * k, f2: 220 * k, d: 0.1, v: 0.25 }); N(E, { t, ft: 'highpass', f: 2500, d: 0.09, v: 0.4, am: [90, 0.8] }); T(E, { t, type: 'square', f: 70 + i * 9, d: 0.1, v: 0.12, lp: 400 }); } N(E, { t: n * 0.085, col: 'brown', ft: 'lowpass', f: 500, f2: 120, d: 0.7, v: 0.5, rv: 0.4 }); });
S('sk_arrow_rain', 2.8, { pri: 2, cd: 0.2, max: 1, v: 0.9 }, (E, o) => {
  N(E, { ft: 'bandpass', f: 600, f2: 3000, q: 0.8, a: 0.15, d: 0.2, v: 0.35 }); const r = rng32(11), n = 16, span = clamp((o.ticks || 6) * (o.gap || 0.35), 0.8, 2.2), dl = clamp(o.delay == null ? 0.3 : o.delay, 0.1, 0.6);
  for (let i = 0; i < n; i++) { const t = dl + 0.1 + r() * span; T(E, { t, type: 'triangle', f: 1800 + r() * 900, f2: 700, d: 0.04, v: 0.14 }); N(E, { t, ft: 'bandpass', f: 2500 + r() * 2000, d: 0.035, v: 0.2 }); if (i % 3 === 0) T(E, { t: t + 0.01, f: 140, f2: 80, d: 0.08, v: 0.2 }); }
});
S('sk_warcry', 1.4, { pri: 3, cd: 0.4, max: 1, v: 1 }, (E, o) => {
  T(E, { type: 'sawtooth', f: 125, f2: 88, a: 0.05, d: 0.7, v: 0.32, lp: 1100, lp2: 500, vib: [5, 35], rv: 0.2 }); T(E, { type: 'sawtooth', f: 188, f2: 132, a: 0.06, d: 0.6, v: 0.14, lp: 1500, lp2: 700 });
  N(E, { ft: 'bandpass', f: 700, f2: 500, q: 3, a: 0.05, d: 0.55, v: 0.35 }); N(E, { ft: 'bandpass', f: 1300, f2: 1000, q: 3, a: 0.05, d: 0.45, v: 0.2 });
  T(E, { f: 75, f2: 38, d: 0.45, v: 0.55 }); B(E, { f: 880, t: 0.05, d: 0.9, v: 0.08, rv: 0.5 }); N(E, { t: 0.04, ft: 'lowpass', f: 2500, f2: 300, d: 0.25, v: 0.3 });
});
S('explode', 1.2, { pri: 2, cd: 0.06, max: 3, v: 0.9 }, (E, o) => { const P = pal(o); T(E, { f: 120, f2: 34, d: 0.6, v: 0.8 }); N(E, { ft: 'lowpass', f: 2500, f2: 120, d: 0.55, v: 0.65, rv: 0.25 }); accent(E, o.ele, 0, 1.1); N(E, { col: P.col, t: 0.05, ft: 'bandpass', f: P.nf, f2: P.nf * 0.4, d: 0.4, v: 0.2 }); });
S('trap_set', 0.3, { cd: 0.1, v: 0.7 }, (E, o) => { N(E, { ft: 'highpass', f: 3000, d: 0.03, v: 0.4 }); T(E, { type: 'square', f: 800, f2: 400, d: 0.05, v: 0.12, lp: 2500 }); N(E, { t: 0.08, ft: 'bandpass', f: 2000, d: 0.04, v: 0.3 }); });
S('trap_trigger', 0.7, { pri: 2, cd: 0.1, max: 2, v: 0.9 }, (E, o) => { N(E, { ft: 'highpass', f: 2500, d: 0.06, v: 0.55 }); T(E, { f: 300, f2: 1800, a: 0.005, d: 0.1, v: 0.18, type: 'triangle' }); B(E, { f: 780, r: [1, 1.5, 2.4, 3.2], t: 0.04, d: 0.4, v: 0.2 }); T(E, { f: 110, f2: 45, d: 0.2, v: 0.5 }); });

/* --- boss / telegraph --- */
S('tele_warn', 0.3, { pri: 1, cd: 0.1, max: 2, v: 0.5, sp: 0.02 }, (E, o) => { T(E, { type: 'square', f: 1760, d: 0.045, v: 0.18, lp: 3500 }); T(E, { t: 0.09, type: 'square', f: 1760 * (o.low ? 0.75 : 1), d: 0.045, v: 0.15, lp: 3500 }); if (o.big) T(E, { f: 220, f2: 160, d: 0.2, v: 0.18, type: 'triangle' }); });
S('tele_slam', 0.95, { pri: 1, cd: 0.14, max: 2, v: 0.8 }, (E, o) => { T(E, { f: 85, f2: 30, d: 0.5, v: 0.75 }); N(E, { ft: 'lowpass', f: 1600, f2: 120, d: 0.4, v: 0.5, rv: 0.2 }); });
S('boss_roar', 2.8, { pri: 3, cd: 0.8, max: 1, v: 1 }, (E, o) => {
  T(E, { type: 'sawtooth', f: 92, f2: 58, a: 0.12, d: 1.8, v: 0.4, lp: 1800, lp2: 260, vib: [7, 50], rv: 0.35 }); T(E, { type: 'sawtooth', f: 97, f2: 60, a: 0.12, d: 1.8, v: 0.3, lp: 1500, lp2: 240 });
  N(E, { ft: 'bandpass', f: 700, f2: 280, q: 2.5, a: 0.15, d: 1.6, v: 0.45, rv: 0.4 }); N(E, { ft: 'bandpass', f: 1300, f2: 500, q: 3, a: 0.15, d: 1.2, v: 0.2 });
  T(E, { t: 0.05, f: 48, f2: 28, d: 1.4, v: 0.9 }); N(E, { t: 0.05, col: 'brown', ft: 'lowpass', f: 300, d: 1.2, v: 0.7, rv: 0.4 }); B(E, { f: 110, t: 0.1, d: 2.2, v: 0.14, rv: 0.6 });
});
S('boss_intro', 3.7, { pri: 3, cd: 2, max: 1, v: 1 }, (E, o) => { T(E, { type: 'sawtooth', f: 45, f2: 90, a: 1.2, d: 0.5, v: 0.3, lp: 200, lp2: 500, rv: 0.5 }); N(E, { col: 'brown', ft: 'lowpass', f: 150, f2: 500, a: 1.2, d: 0.5, v: 0.6 }); B(E, { f: 82, t: 1.2, d: 2.0, v: 0.3, rv: 0.7 }); B(E, { f: 82, t: 2.1, d: 1.3, v: 0.22, rv: 0.7 }); T(E, { type: 'sawtooth', f: 90, f2: 55, t: 1.4, a: 0.1, d: 1.4, v: 0.3, lp: 1200, lp2: 250, vib: [6, 45], rv: 0.4 }); });
S('gong', 2.4, { pri: 2, cd: 0.5, max: 1, v: 0.8 }, (E, o) => { B(E, { f: 98, r: [1, 1.52, 2.09, 2.68, 3.4], d: 2.2, v: 0.3, rv: 0.5 }); N(E, { ft: 'lowpass', f: 1500, d: 0.08, v: 0.3 }); });

/* --- items / loot / economy --- */
const RAR_N = [0, 1, 2, 3, 4, 5, 6, 7];
RAR_N.slice(1).forEach(r => {
  S('loot_drop_' + r, [0.25, 0.4, 1.3, 1.5, 1.7, 2.0, 2.6][r - 1], { cd: r >= 5 ? 0.3 : 0.06, max: r >= 4 ? 1 : 3, pri: r >= 4 ? 2 : 0, v: [0.5, 0.55, 0.7, 0.8, 0.9, 0.95, 1][r - 1] }, (E, o) => {
    const notes = [[700], [900, 1200], [1568, 2093], [1047, 1319, 1568], [1047, 1319, 1568, 2093], [880, 1175, 1480, 1760, 2349], [784, 988, 1175, 1568, 1976, 2637]][r - 1];
    if (r <= 2) { T(E, { f: notes[0], f2: notes[0] * 0.8, d: 0.08, v: 0.2, type: 'triangle' }); N(E, { ft: 'highpass', f: 5000, d: 0.04, v: 0.2 }); if (r === 2) B(E, { f: notes[1], t: 0.04, d: 0.3, v: 0.12 }); return; }
    notes.forEach((f, i) => B(E, { f, t: i * (r >= 5 ? 0.075 : 0.06), d: 0.4 + r * 0.12, v: 0.13 + r * 0.01, rv: 0.2 + r * 0.06 }));
    if (r >= 4) T(E, { f: notes[0] / 4, a: 0.15, d: 0.5 + r * 0.1, v: 0.1 + r * 0.02, rv: 0.3 });
    if (r >= 5) { N(E, { ft: 'highpass', f: 6500, a: 0.25, d: 0.8, v: 0.06, rv: 0.4 }); T(E, { f: 60, f2: 45, a: 0.2, d: 0.7, v: 0.3 }); }
    if (r >= 6) T(E, { f: 220, f2: 880, a: 0.8, d: 0.3, v: 0.07, rv: 0.4 });
    if (r >= 7) { [1, 1.003, 0.997].forEach(k => T(E, { f: 523 * k, a: 0.4, d: 1.5, v: 0.07, rv: 0.6, vib: [5, 10] })); [659, 784].forEach(f => T(E, { f, a: 0.5, d: 1.4, v: 0.05, rv: 0.6 })); }
  });
});
S('gold', 0.5, { cd: 0.05, max: 3, v: 0.7, sp: 0.06 }, (E, o) => { B(E, { f: 1976, r: [1, 1.34, 2.0, 2.67], d: 0.3, v: 0.22 }); T(E, { t: 0.06, f: 2637, d: 0.22, v: 0.14 }); N(E, { ft: 'highpass', f: 6500, d: 0.03, v: 0.15 }); });
S('pickup_item', 0.4, { cd: 0.05, max: 3, v: 0.7 }, (E, o) => { T(E, { f: 600, f2: 950, a: 0.005, d: 0.08, v: 0.25, type: 'triangle' }); B(E, { f: 1500, t: 0.05, d: 0.2, v: 0.12 }); });
S('equip', 0.5, { cd: 0.1, max: 2, v: 0.85 }, (E, o) => { N(E, { ft: 'highpass', f: 3500, d: 0.05, v: 0.4 }); B(E, { f: 1400, r: [1, 1.6, 2.4, 3.9], d: 0.3, v: 0.2 }); T(E, { f: 150, f2: 80, d: 0.12, v: 0.4 }); N(E, { t: 0.05, ft: 'bandpass', f: 800, d: 0.1, v: 0.2 }); });
S('equip_off', 0.3, { cd: 0.1, max: 2, v: 0.6 }, (E, o) => { N(E, { ft: 'bandpass', f: 1200, d: 0.07, v: 0.3 }); T(E, { f: 130, f2: 70, d: 0.1, v: 0.3 }); B(E, { f: 1000, r: [1, 1.7, 2.6], d: 0.15, v: 0.1 }); });
S('potion', 0.9, { cd: 0.2, max: 1, v: 0.9 }, (E, o) => {
  for (let i = 0; i < 3; i++) T(E, { t: i * 0.11, f: 220 + i * 40, f2: 120, d: 0.1, v: 0.35, vib: [14, 200] }); N(E, { t: 0.02, col: 'pink', ft: 'bandpass', f: 500, f2: 300, d: 0.35, v: 0.2 });
  if (o.mana) [880, 1175, 1568].forEach((f, i) => B(E, { f, t: 0.38 + i * 0.06, d: 0.4, v: 0.1, rv: 0.2 })); else { T(E, { t: 0.4, f: 330, f2: 400, d: 0.3, v: 0.15, type: 'triangle', rv: 0.1 }); B(E, { f: 659, t: 0.4, d: 0.4, v: 0.1 }); }
});
S('eat', 0.6, { cd: 0.2, max: 1, v: 0.8 }, (E, o) => { for (let i = 0; i < 4; i++) { N(E, { t: i * 0.09, ft: 'bandpass', f: 1500, d: 0.05, v: 0.4 }); T(E, { t: i * 0.09, f: 200, f2: 120, d: 0.04, v: 0.2 }); } });
S('recall', 1.7, { cd: 0.5, max: 1, pri: 2, v: 0.9 }, (E, o) => { T(E, { f: 300, f2: 1500, a: 0.6, d: 0.2, v: 0.15, am: [10, 0.6], rv: 0.3 }); N(E, { ft: 'bandpass', f: 400, f2: 4000, a: 0.6, d: 0.2, v: 0.2 }); B(E, { f: 880, t: 0.2, d: 0.8, v: 0.1, rv: 0.4 }); });
S('levelup', 3.0, { pri: 3, cd: 0.8, max: 1, v: 1 }, (E, o) => {
  [523, 659, 784, 1047].forEach((f, i) => { const t = i * 0.13; T(E, { t, f, d: 0.5, v: 0.22, type: 'triangle', rv: 0.4 }); B(E, { f: f * 2, t, d: 0.9, v: 0.12, rv: 0.4 }); });
  [523, 659, 784, 1047, 1319].forEach(f => T(E, { t: 0.56, f, a: 0.04, d: 1.6, v: 0.1, type: 'sine', rv: 0.5 })); T(E, { t: 0.56, f: 131, a: 0.05, d: 1.5, v: 0.2, type: 'triangle' });
  N(E, { t: 0.56, ft: 'highpass', f: 6000, a: 0.1, d: 1.2, v: 0.06, rv: 0.5 }); T(E, { f: 80, f2: 40, d: 0.4, v: 0.4 });
});
S('victory', 2.4, { pri: 3, cd: 1, max: 1, v: 0.95 }, (E, o) => { [392, 392, 392, 523, 659, 523, 784].forEach((f, i) => { const t = [0, 0.14, 0.28, 0.42, 0.62, 0.8, 0.98][i]; T(E, { t, f, d: 0.3 + (i > 4 ? 0.5 : 0), v: 0.2, type: 'triangle', rv: 0.4 }); T(E, { t, f: f / 2, d: 0.3, v: 0.1, type: 'sawtooth', lp: 700 }); }); B(E, { f: 1568, t: 0.98, d: 1.2, v: 0.14, rv: 0.5 }); });
S('defeat', 1.8, { pri: 3, cd: 1, max: 1, v: 0.9 }, (E, o) => { [392, 349, 311, 262].forEach((f, i) => T(E, { t: i * 0.22, f, d: 0.4, v: 0.18, type: 'triangle', rv: 0.4 })); T(E, { f: 65, d: 1.2, a: 0.1, v: 0.25 }); });
S('quest_new', 1.4, { cd: 0.3, max: 1, v: 0.8 }, (E, o) => { [523, 784].forEach((f, i) => { B(E, { f, t: i * 0.12, d: 0.6, v: 0.18, rv: 0.3 }); }); });
S('quest_done', 1.6, { cd: 0.3, max: 1, v: 0.9, pri: 2 }, (E, o) => { [523, 659, 784, 1047].forEach((f, i) => B(E, { f, t: i * 0.08, d: 0.7, v: 0.16, rv: 0.4 })); T(E, { t: 0.3, f: 262, d: 0.7, v: 0.12, type: 'triangle' }); });
S('skill_learn', 1.4, { pri: 2, cd: 0.2, max: 1, v: 0.9 }, (E, o) => { [659, 880, 1175, 1568].forEach((f, i) => { T(E, { t: i * 0.06, f, d: 0.25, v: 0.16, type: 'triangle' }); B(E, { f: f * 2, t: i * 0.06, d: 0.6, v: 0.08, rv: 0.4 }); }); N(E, { ft: 'highpass', f: 6500, a: 0.1, d: 0.5, v: 0.08, rv: 0.3 }); T(E, { f: 110, f2: 220, d: 0.4, v: 0.18 }); });
S('no_mp', 0.3, { cd: 0.3, max: 1, v: 0.5, pri: 0 }, (E, o) => { T(E, { f: 300, f2: 180, d: 0.15, v: 0.25, type: 'triangle' }); N(E, { ft: 'lowpass', f: 600, d: 0.1, v: 0.2 }); });

/* --- UI --- */
S('ui_click', 0.12, { cd: 0.025, max: 3, v: 0.6, pri: 0, sp: 0.03 }, (E, o) => { T(E, { type: 'square', f: 1100, f2: 650, d: 0.035, v: 0.12, lp: 3500 }); N(E, { ft: 'highpass', f: 4000, d: 0.015, v: 0.15 }); });
S('ui_hover', 0.08, { cd: 0.06, max: 2, v: 0.35, pri: 0, sp: 0.03 }, (E, o) => { T(E, { f: 1500, d: 0.025, v: 0.1 }); });
S('ui_open', 0.4, { cd: 0.08, max: 2, v: 0.7, pri: 0 }, (E, o) => { N(E, { ft: 'bandpass', f: 400, f2: 1400, a: 0.05, d: 0.12, v: 0.25 }); T(E, { f: 520, f2: 780, a: 0.01, d: 0.18, v: 0.14, type: 'triangle' }); T(E, { f: 130, f2: 90, d: 0.07, v: 0.25 }); });
S('ui_close', 0.3, { cd: 0.08, max: 2, v: 0.6, pri: 0 }, (E, o) => { N(E, { ft: 'bandpass', f: 1400, f2: 400, a: 0.02, d: 0.1, v: 0.2 }); T(E, { f: 740, f2: 480, d: 0.12, v: 0.12, type: 'triangle' }); });
S('ui_error', 0.4, { cd: 0.18, max: 1, v: 0.7, pri: 1 }, (E, o) => { T(E, { type: 'square', f: 170, d: 0.1, v: 0.13, lp: 700 }); T(E, { t: 0.11, type: 'square', f: 128, d: 0.14, v: 0.13, lp: 600 }); });
S('portal', 1.8, { pri: 2, cd: 0.5, max: 1, v: 0.9 }, (E, o) => { N(E, { ft: 'bandpass', f: 200, f2: 2800, q: 1, a: 0.35, d: 0.45, v: 0.45, rv: 0.3 }); T(E, { f: 300, f2: 1200, a: 0.4, d: 0.4, v: 0.14, vib: [8, 40], rv: 0.3 }); T(E, { f: 70, f2: 45, a: 0.3, d: 0.6, v: 0.4 }); B(E, { f: 880, t: 0.6, d: 0.7, v: 0.1, rv: 0.4 }); });
S('door_open', 1.1, { pri: 1, cd: 0.4, max: 1, v: 0.9 }, (E, o) => { N(E, { col: 'brown', ft: 'lowpass', f: 300, f2: 600, a: 0.1, d: 0.8, v: 0.7 }); T(E, { type: 'sawtooth', f: 80, f2: 130, d: 0.6, a: 0.1, v: 0.1, lp: 400, vib: [11, 60] }); T(E, { t: 0.8, f: 85, f2: 40, d: 0.25, v: 0.6 }); N(E, { t: 0.8, ft: 'lowpass', f: 900, d: 0.18, v: 0.4 }); });
S('chest_open', 1.9, { pri: 2, cd: 0.4, max: 1, v: 0.95 }, (E, o) => { T(E, { type: 'sawtooth', f: 200, f2: 330, a: 0.05, d: 0.3, v: 0.1, lp: 900, vib: [18, 90] }); N(E, { t: 0.02, ft: 'bandpass', f: 800, f2: 1600, d: 0.25, v: 0.2 }); T(E, { t: 0.3, f: 120, f2: 70, d: 0.1, v: 0.4 }); [784, 988, 1175, 1568].forEach((f, i) => B(E, { f, t: 0.35 + i * 0.07, d: 0.8, v: 0.15, rv: 0.35 })); N(E, { t: 0.35, ft: 'highpass', f: 6500, a: 0.05, d: 0.5, v: 0.08 }); });
S('heartbeat', 0.5, { pri: 1, cd: 0.3, max: 1, v: 0.9, sp: 0.02 }, (E, o) => { T(E, { f: 62, f2: 40, d: 0.14, v: 0.9 }); T(E, { t: 0.17, f: 55, f2: 38, d: 0.16, v: 0.7 }); N(E, { ft: 'lowpass', f: 200, d: 0.08, v: 0.2 }); });
S('death_sting', 3.4, { pri: 3, cd: 2, max: 1, v: 1 }, (E, o) => { [220, 261.6, 311.1].forEach((f, i) => T(E, { f: f / 2, f2: f / 2 * 0.94, a: 0.1, d: 2.6, v: 0.18, type: 'sawtooth', lp: 600, lp2: 200, rv: 0.5 })); B(E, { f: 65, d: 2.8, v: 0.5, rv: 0.6 }); B(E, { f: 65, t: 1.3, d: 1.8, v: 0.3, rv: 0.6 }); N(E, { col: 'brown', ft: 'lowpass', f: 400, f2: 80, d: 1.5, v: 0.4, rv: 0.4 }); T(E, { f: 90, f2: 30, d: 1.2, v: 0.7 }); });
S('respawn', 1.9, { pri: 2, cd: 1, max: 1, v: 0.9 }, (E, o) => { [262, 330, 392, 523].forEach((f, i) => T(E, { t: i * 0.15, f, d: 0.8, a: 0.05, v: 0.14, type: 'triangle', rv: 0.5 })); N(E, { ft: 'highpass', f: 6000, a: 0.4, d: 0.8, v: 0.06, rv: 0.4 }); B(E, { f: 1047, t: 0.6, d: 0.9, v: 0.1, rv: 0.4 }); });
S('test_chime', 1.6, { pri: 2, cd: 0.1, max: 2, v: 0.8 }, (E, o) => { [523, 659, 784, 1047].forEach((f, i) => B(E, { f, t: i * 0.1, d: 0.7, v: 0.16, rv: 0.3 })); });

/* --- footsteps (surface by theme) --- */
const STEP = {
  stone: (E) => { N(E, { ft: 'bandpass', f: 1500, q: 1.2, d: 0.04, v: 0.35 }); T(E, { f: 180, f2: 90, d: 0.05, v: 0.25 }); },
  grass: (E) => { N(E, { col: 'pink', ft: 'bandpass', f: 1100, f2: 700, q: 0.7, a: 0.01, d: 0.07, v: 0.35 }); T(E, { f: 120, f2: 70, d: 0.05, v: 0.12 }); },
  sand: (E) => { N(E, { col: 'pink', ft: 'lowpass', f: 1800, f2: 600, a: 0.02, d: 0.1, v: 0.3 }); },
  snow: (E) => { N(E, { ft: 'bandpass', f: 1800, q: 1.5, d: 0.025, v: 0.3 }); N(E, { t: 0.035, ft: 'bandpass', f: 1300, q: 1.5, d: 0.03, v: 0.25 }); T(E, { f: 90, f2: 60, d: 0.05, v: 0.1 }); },
  wood: (E) => { T(E, { f: 150, f2: 90, d: 0.06, v: 0.4 }); N(E, { ft: 'bandpass', f: 700, d: 0.05, v: 0.3 }); },
  mud: (E) => { T(E, { f: 130, f2: 70, d: 0.1, v: 0.3, vib: [20, 150] }); N(E, { col: 'brown', ft: 'lowpass', f: 500, f2: 250, d: 0.12, v: 0.4 }); },
  metal: (E) => { N(E, { ft: 'highpass', f: 3500, d: 0.02, v: 0.3 }); B(E, { f: 1900, r: [1, 2.2, 3.1], d: 0.08, v: 0.08 }); T(E, { f: 140, f2: 90, d: 0.05, v: 0.2 }); },
  ash: (E) => { N(E, { col: 'brown', ft: 'bandpass', f: 800, q: 0.7, a: 0.01, d: 0.08, v: 0.5 }); N(E, { t: 0.02, ft: 'highpass', f: 4000, d: 0.02, v: 0.1 }); },
  cloud: (E) => { T(E, { f: 880, f2: 700, d: 0.06, v: 0.16 }); N(E, { col: 'pink', ft: 'lowpass', f: 900, d: 0.07, v: 0.3 }); },
  crystal: (E) => { B(E, { f: 2600, d: 0.12, v: 0.06 }); N(E, { ft: 'bandpass', f: 2000, d: 0.025, v: 0.2 }); T(E, { f: 160, f2: 90, d: 0.04, v: 0.15 }); }
};
for (const k in STEP) S('step_' + k, 0.2, { cd: 0.07, max: 2, v: 0.4, pri: 0, sp: 0.12 }, (E, o) => STEP[k](E, o));

/* --- ambience one-shots + loops (loops are rendered by ambLoop) --- */
S('amb_bird', 0.7, { cd: 1, max: 1, v: 0.35, pri: 0, sp: 0.2 }, (E, o) => { const n = 2 + (E.rn() * 3 | 0); for (let i = 0; i < n; i++) T(E, { t: i * 0.11, f: 2600 + E.rn() * 1500, f2: 3800 + E.rn() * 1500, a: 0.01, d: 0.07, v: 0.2, vib: [30, 100] }); });
S('amb_cricket', 1.0, { cd: 1, max: 1, v: 0.25, pri: 0, sp: 0.05 }, (E, o) => { for (let i = 0; i < 6; i++) T(E, { t: i * 0.07, f: 4300, a: 0.005, d: 0.04, v: 0.12 }); });
S('amb_drip', 0.9, { cd: 1, max: 1, v: 0.4, pri: 0, sp: 0.3 }, (E, o) => { T(E, { f: 1400, f2: 700, d: 0.06, v: 0.2, rv: 0.7 }); T(E, { t: 0.02, f: 2200, f2: 1100, d: 0.05, v: 0.08, rv: 0.7 }); });
S('amb_crackle', 0.6, { cd: 1, max: 1, v: 0.3, pri: 0, sp: 0.1 }, (E, o) => { for (let i = 0; i < 5; i++) N(E, { t: E.rn() * 0.4, ft: 'highpass', f: 2500 + E.rn() * 2000, d: 0.02, v: 0.25 }); T(E, { f: 70, f2: 50, d: 0.3, v: 0.2 }); });
S('amb_clank', 0.7, { cd: 1, max: 1, v: 0.3, pri: 0, sp: 0.2 }, (E, o) => { B(E, { f: 640, r: [1, 2.3, 3.7], d: 0.3, v: 0.15, rv: 0.3 }); N(E, { ft: 'highpass', f: 3000, d: 0.03, v: 0.2 }); });
S('amb_howl', 2.2, { cd: 3, max: 1, v: 0.3, pri: 0, sp: 0.1 }, (E, o) => { T(E, { f: 300, f2: 420, a: 0.7, d: 1.2, v: 0.12, vib: [5, 25], rv: 0.5 }); N(E, { col: 'pink', ft: 'bandpass', f: 500, f2: 800, q: 2, a: 0.7, d: 1.2, v: 0.15, rv: 0.4 }); });

const LOOPS = { amb_town: 1, amb_wind: 1, amb_drone: 1, amb_cave: 1, amb_void: 1 };
function ambLoop(E, kind, dur) { // continuous bed; dur = Infinity for live
  const c = E.c, t = E.t, inf = !isFinite(dur), end = t + (inf ? 1e6 : dur);
  const src = (col) => { const s = reg(E, c.createBufferSource()), b = noiseBuf(c, col); s.buffer = b; s.loop = true; s.loopStart = 0; s.loopEnd = (b.length - Math.floor(c.sampleRate * SEAM)) / c.sampleRate; s.start(t, E.rn() * 1.5); if (!inf) s.stop(end); return s; };
  const lfo = (f, depth, target, type) => { const l = reg(E, c.createOscillator()), g = c.createGain(); l.type = type || 'sine'; l.frequency.value = f; g.gain.value = depth; l.connect(g); g.connect(target); l.start(t); if (!inf) l.stop(end); };
  const out = c.createGain(); out.gain.value = 1; out.connect(E.out);
  const wind = (lv, f0, depth) => { const s = src('pink'), f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = f0; const g = c.createGain(); g.gain.value = lv; s.connect(f); f.connect(g); g.connect(out); lfo(0.11, depth, f.frequency); lfo(0.07, lv * 0.45, g.gain); };
  if (kind === 'amb_wind') wind(0.32, 520, 260);
  else if (kind === 'amb_town') {
    wind(0.2, 480, 220);
    for (const [fc, lv, ar] of [[330, 0.16, 0.37], [650, 0.1, 0.53], [1200, 0.05, 0.71]]) { const s = src('pink'), f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.value = fc; const g = c.createGain(); g.gain.value = lv; s.connect(f); f.connect(g); g.connect(out); lfo(ar, lv * 0.6, g.gain); lfo(0.19 + ar * 0.1, fc * 0.25, f.frequency); }
  } else if (kind === 'amb_drone' || kind === 'amb_cave' || kind === 'amb_void') {
    const base = kind === 'amb_void' ? 43.65 : 55, g = c.createGain(); g.gain.value = kind === 'amb_void' ? 0.16 : 0.2; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180; f.Q.value = 2; f.connect(g); g.connect(out);
    for (const det of [-7, 0, 6]) { const o = reg(E, c.createOscillator()); o.type = 'sawtooth'; o.frequency.value = base; o.detune.value = det * (kind === 'amb_void' ? 4 : 1); o.connect(f); o.start(t); if (!inf) o.stop(end); }
    if (kind === 'amb_void') { const o = reg(E, c.createOscillator()); o.type = 'sine'; o.frequency.value = base * 1.414; const og = c.createGain(); og.gain.value = 0.05; o.connect(og); og.connect(out); o.start(t); if (!inf) o.stop(end); lfo(0.13, 0.04, og.gain); }
    lfo(0.05, 90, f.frequency);
    const s = src('brown'), nf = c.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.value = 140; const ng = c.createGain(); ng.gain.value = 0.28; s.connect(nf); nf.connect(ng); ng.connect(out); lfo(0.08, 0.1, ng.gain);
    if (kind === 'amb_cave') wind(0.07, 300, 120);
  }
  return out;
}
// loops are not one-shots: register defs for names() only
for (const k in LOOPS) SND[k] = { name: k, loop: true, d: 0, pri: 0, cd: 1, max: 1, v: 1, sp: 0, f: null };

/* ====================================================================== skill -> sound mapping (data driven) */
const SPECIAL = [[/meteor|comet|starfall|asteroid/, 'sk_meteor'], [/frost.?nova|blizzard|absolute.?zero|glacial.?nova/, 'sk_frost_nova'], [/chain.?light|chain.?bolt|thunder.?chain|lightning.?chain|forked/, 'sk_chain_lightning'],
  [/arrow.?rain|rain.?of|volley|barrage|hail.?of|arrow.?storm/, 'sk_arrow_rain'], [/war.?cry|battle.?cry|roar|howl|rally|shout|rallying/, 'sk_warcry']];
const KIND_MAP = { arc: 'cast_arc', slash: 'cast_arc', spin: 'cast_arc', cleave: 'cast_arc', melee: 'cast_arc', nova: 'cast_nova', burst: 'cast_nova', ring: 'cast_nova', proj: 'cast_proj', bolt: 'cast_proj', shot: 'cast_proj', missile: 'cast_proj',
  dash: 'cast_dash', leap: 'cast_dash', charge: 'cast_dash', ground: 'cast_ground', field: 'cast_ground', wall: 'cast_ground', trap: 'cast_ground', zone: 'cast_ground', rain: 'cast_ground', chain: 'cast_chain', beam: 'cast_chain', laser: 'cast_chain',
  buff: 'cast_buff', aura: 'cast_buff', stance: 'cast_buff', guard: 'cast_buff', barrier: 'cast_buff', thorns: 'cast_buff', banner: 'cast_buff', avatar: 'cast_buff', mark: 'cast_buff', counter: 'cast_arc', xslash: 'cast_arc', flurry: 'cast_arc', bladedance: 'cast_arc', cone: 'cast_arc', thrust: 'cast_dash', lunge: 'cast_dash', wave: 'cast_nova', rings: 'cast_nova', detonate: 'cast_nova', ball: 'cast_proj', boomerang: 'cast_proj', snipe: 'cast_proj', sunpiercer: 'cast_proj', siphon: 'cast_proj', orbit: 'cast_proj', storm: 'cast_ground', swarm: 'cast_ground', spikes: 'cast_ground', gravity: 'cast_ground', prison: 'cast_ground', stampede: 'cast_ground', abszero: 'cast_nova', taunt: 'cast_nova', heal: 'cast_heal', summon: 'cast_summon', teleport: 'cast_teleport', blink: 'cast_teleport' };
function skillSound(id, def) {
  def = def || (D.SKILLS && D.SKILLS[id]) || {};
  const nm = (String(id) + ' ' + (def.name && (def.name.en || def.name) || '')).toLowerCase(), kind = String(def.kind || '').toLowerCase();
  const ele = PAL[def.ele] ? def.ele : 'phys';
  const o = { ele, kind, n: def.n, delay: def.delay, ticks: def.ticks, gap: def.gap, big: (def.mul || 0) >= 3.5, arrow: def.cls === 'archer' || /arrow|shot|bow|volley/.test(nm) };
  const ult = !!(def.ult || def.ultimate || def.tier === 'ult' || def.tier === 'ultimate' || def.type === 'ultimate' || /(^|_)(ult|ultimate)(_|$)/.test(String(id)) || (def.cd || 0) >= 45);
  let name = null;
  for (const [re, n] of SPECIAL) if (re.test(nm)) { name = n; break; }
  if (!name && kind !== 'buff' && kind !== 'heal' && !ult) { /* generic keyword routes below */ }
  if (!name) {
    if (ult) name = 'cast_ult';
    else if (/heal|mend|restor|regen|renew|bless|cure|revive|lifebloom|sanctu|recover|purif/.test(nm) && (kind === 'buff' || kind === 'heal' || kind === 'ground' || kind === 'nova' || !kind || def.heal)) name = 'cast_heal';
    else if (/summon|raise|conjure|spirit|minion|totem|clone|familiar|golem|legion|army|undead/.test(nm) || kind === 'summon') name = 'cast_summon';
    else if (/teleport|blink|warp|phase|vanish|shadow.?step|displace|shift/.test(nm) || kind === 'teleport') name = 'cast_teleport';
    else name = KIND_MAP[kind] || (def.r && def.r > 20 ? 'cast_nova' : 'cast_proj');
  }
  if (name === 'cast_proj' && def.n > 1) o.n = def.n;
  return { name, o, ult, ele };
}
A.skillSound = skillSound;

/* ====================================================================== engine (live) */
let ctx = null, chain = null, unlocked = false, lastT = {}, active = [], started = 0;
const ST = { started: 0, dropped: 0, culled: 0, throttled: 0, stolen: 0, maxActive: 0, cdBlocked: 0 };
const recent = [];
const LIM = { voices: 24, window: 0.2, perWindow: 14, range: 340 };
A.limits = LIM;
const live = { rnd: Math.random };
function applyVol(immediate) {
  if (!chain) return; const t = ctx.currentTime, k = immediate ? 0.001 : 0.04, sf = S0.aMuteS ? 0 : S0.aSfx, mu = S0.aMuteMu ? 0 : S0.aMusic, ma = S0.aMuteM ? 0 : S0.aMaster;
  chain.master.gain.setTargetAtTime(ma, t, k); chain.sfx.gain.setTargetAtTime(sf, t, k); chain.amb.gain.setTargetAtTime(sf * 0.8, t, k); chain.music.gain.setTargetAtTime(mu, t, k);
}
function ensure() {
  if (ctx) return ctx.state !== 'closed';
  if (!AC || !unlocked) return false;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return false; } }
  chain = makeChain(ctx, ctx.destination); applyVol(true);
  A.ctx = ctx; A.chain = chain; return true;
}
function unlock() {
  unlocked = true;
  if (!ctx) ensure();
  if (ctx && ctx.state === 'suspended' && !document.hidden) { try { const p = ctx.resume(); p && p.catch && p.catch(() => { }); } catch (e) { } }
  if (ctx) { musicStart(); }
}
['pointerdown', 'keydown', 'touchstart', 'mousedown'].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!ctx) return;
  try { if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume(); } catch (e) { }
});

function listener() { const G = SB.G; return G && G.p ? G.p : null; }
function spatial(o) {
  let v = 1, pan = 0;
  if (o && o.x != null && o.y != null) {
    const G = SB.G, p = listener();
    if (p) { const d = Math.hypot(o.x - p.x, o.y - p.y), rg = o.range || LIM.range; if (d > rg) return null; v = Math.pow(1 - d / rg, 1.1); if (d < 40) v = 1; }
    if (G && G.cam) pan = clamp((o.x - (G.cam.x + (G.W || 480) / 2)) / ((G.W || 480) / 2), -1, 1) * 0.8;
  }
  return { v, pan };
}
function purge(now) {
  for (let i = active.length - 1; i >= 0; i--) { const v = active[i]; if (v.end < now) { active.splice(i, 1); try { v.vg.disconnect(); v.vrv.disconnect(); } catch (e) { } } }
}
function stealVoice(v, now) { try { v.vg.gain.cancelScheduledValues(now); v.vg.gain.setTargetAtTime(0, now, 0.015); for (const n of v.nodes) { try { n.stop(now + 0.08); } catch (e) { } } } catch (e) { } }
A.play = function (name, o) {
  o = o || {}; const d = SND[name]; if (!d || !d.f) return null;
  if (!ensure() || ctx.state === 'suspended' && false) return null;
  const now = ctx.currentTime;
  if (now - (lastT[name] == null ? -9 : lastT[name]) < (o.cd != null ? o.cd : d.cd)) { ST.cdBlocked++; return null; }
  const sp = spatial(o); if (!sp) { ST.culled++; return null; }
  const vol = sp.v * (o.v == null ? 1 : o.v) * d.v; if (vol < 0.02) { ST.culled++; return null; }
  purge(now);
  while (recent.length && recent[0] < now - LIM.window) recent.shift();
  if (d.pri < 2 && recent.length >= LIM.perWindow) { ST.throttled++; return null; }
  let same = 0; for (const v of active) if (v.name === name) same++;
  if (same >= d.max) { // steal the oldest of this name if allowed, else drop
    const old = active.find(v => v.name === name && v.pri <= d.pri); if (!old) { ST.dropped++; return null; }
    stealVoice(old, now); active.splice(active.indexOf(old), 1); ST.stolen++;
  }
  if (active.length >= LIM.voices) {
    let victim = null; for (const v of active) if (v.pri <= d.pri && (!victim || v.pri < victim.pri || (v.pri === victim.pri && v.t0 < victim.t0))) victim = v;
    if (!victim) { ST.dropped++; return null; }
    stealVoice(victim, now); active.splice(active.indexOf(victim), 1); ST.stolen++;
  }
  lastT[name] = now; recent.push(now);
  const vg = ctx.createGain(); vg.gain.value = vol; let tail = vg;
  if (ctx.createStereoPanner && sp.pan) { const pn = ctx.createStereoPanner(); pn.pan.value = sp.pan; vg.connect(pn); tail = pn; }
  tail.connect(o.bus === 'amb' ? chain.amb : chain.sfx);
  const vrv = ctx.createGain(); vrv.gain.value = vol * 0.9; vrv.connect(chain.sfxVerb);
  const spread = d.sp == null ? 0.05 : d.sp, p = (o.p != null ? o.p : 1 + (live.rnd() * 2 - 1) * spread);
  const E = { c: ctx, out: vg, rv: vrv, t: now + 0.005 + (o.at || 0), p, rn: live.rnd, nodes: [] };
  try { d.f(E, o); } catch (e) { A.errs++; A.lastErr = e; }
  const v = { name, pri: d.pri, vg, vrv, nodes: E.nodes, t0: now, end: E.t + (o.delay || 0) * 0 + d.d + 0.15 };
  active.push(v); ST.started++; if (active.length > ST.maxActive) ST.maxActive = active.length;
  return v;
};
A.stats = () => Object.assign({ active: active.length, state: ctx ? ctx.state : 'none', unlocked, limit: LIM.voices }, ST);
A.resetStats = () => { for (const k in ST) ST[k] = 0; };
A.names = () => Object.keys(SND);
A.debug = () => ({ sounds: Object.keys(SND), music: Object.keys(FAMS), stats: A.stats(), hooks: A.hooks.slice(), missing: A.hookMiss.slice(), track: MUS.id, errs: A.errs });
A.def = n => SND[n];
A.setVolume = function (which, v) {
  v = clamp(Number(v), 0, 1); if (!isFinite(v)) return; const k = { master: 'aMaster', sfx: 'aSfx', music: 'aMusic' }[which]; if (!k) return;
  S0[k] = v; save(); applyVol();
};
A.getVolume = which => S0[{ master: 'aMaster', sfx: 'aSfx', music: 'aMusic' }[which]];
A.mute = function (which, b) { const k = { master: 'aMuteM', sfx: 'aMuteS', music: 'aMuteMu' }[which]; if (!k) return; S0[k] = b === undefined ? !S0[k] : !!b; save(); applyVol(); };
A.test = function () { if (!ensure()) return false; A.play('test_chime', { cd: 0 }); A.play('hit_phys', { cd: 0, at: 0.5 }); A.play('swing_sword', { cd: 0, at: 0.4 }); A.play('gold', { cd: 0, at: 0.85 }); return true; };
A.duck = function (depth, hold, rel) {
  if (!chain) return; const t = ctx.currentTime, g = chain.musicDuck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(depth == null ? 0.35 : depth, t, 0.06); g.setTargetAtTime(1, t + (hold || 1), (rel || 1.2) / 3);
};

/* ====================================================================== offline rendering (tests / GM) */
function detRng(name) { return rng32(hashStr(name) ^ 0x1234); }
A.render = function (name, o, opt) {
  opt = opt || {}; const d = SND[name]; if (!d) return Promise.reject(new Error('no sound ' + name));
  const sr = opt.sr || 22050, secs = opt.dur || (d.d + 0.5), oc = new OfflineAudioContext(2, Math.ceil(sr * secs), sr), ch = makeChain(oc, oc.destination);
  const vg = oc.createGain(); vg.gain.value = d.v; vg.connect(ch.sfx); const vrv = oc.createGain(); vrv.gain.value = d.v * 0.9; vrv.connect(ch.sfxVerb);
  const E = { c: oc, out: vg, rv: vrv, t: 0.01, p: 1, rn: detRng(name), nodes: null }; o = Object.assign({}, o || {});
  if (d.loop) { const g = ambLoop(Object.assign(E, { out: ch.amb }), name, secs - 0.02); }
  else d.f(E, o);
  return oc.startRendering();
};
A.renderMusic = function (id, secs, inten, sr) {
  sr = sr || 22050; secs = secs || 20; const oc = new OfflineAudioContext(2, Math.ceil(sr * secs), sr), ch = makeChain(oc, oc.destination);
  const T = makeTrack(id), tg = oc.createGain(); tg.connect(ch.musicDuck); const E = { c: oc, out: tg, rv: ch.musVerb, t: 0, p: 1, rn: detRng('m' + id), nodes: null };
  const bd = 240 / T.spec.bpm; let bar = 0;
  for (let t = 0.02; t < secs; t += bd, bar++) scheduleBar(E, T, bar, t, inten == null ? 0.6 : inten);
  return oc.startRendering();
};

/* ====================================================================== generative music */
const MODE = { ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], locrian: [0, 1, 3, 5, 6, 8, 10],
  phrygDom: [0, 1, 4, 5, 7, 8, 10], harmMinor: [0, 2, 3, 5, 7, 8, 11], wholeTone: [0, 2, 4, 6, 8, 10, 11], pentMaj: [0, 2, 4, 7, 9, 12, 14], pentMin: [0, 3, 5, 7, 10, 12, 15], lydianDom: [0, 2, 4, 6, 7, 9, 10], dimHW: [0, 1, 3, 4, 6, 7, 9] };
// pattern strings: 16 sixteenths, '.'=rest, digits 1-9 = velocity
const FAMS = {
  title: { bpm: 72, root: 50, mode: 'aeolian', prog: [0, 5, 2, 6, 0, 3, 4, 0], pad: { v: 0.1, wave: 'sawtooth', lp: 900 }, bass: { pat: [0, null, null, null, 0, null, 2, null], v: 0.2 }, mel: { inst: 'pluck', v: 0.2, dens: 0.55, oct: 1, thr: 0 }, arp: { inst: 'bell', v: 0.07, rate: 1, thr: 0.5 }, brass: { v: 0.07, thr: 0.5 }, perc: [['tom', '9.......5.......', 0.4], ['hat', '..2...2...2...2.', 0.5]], bellp: 0.2 },
  town: { bpm: 84, root: 57, mode: 'dorian', prog: [0, 3, 4, 0, 0, 5, 3, 4], pad: { v: 0.1, wave: 'triangle', lp: 1400 }, bass: { pat: [0, null, null, null, 2, null, null, null], v: 0.17 }, mel: { inst: 'pluck', v: 0.22, dens: 0.6, oct: 1, thr: 0 }, arp: { inst: 'pluck', v: 0.08, rate: 1, thr: 0 }, perc: [['shaker', '2.2.2.2.2.2.2.2.', 0.5]], bellp: 0.1 },
  grove: { bpm: 78, root: 52, mode: 'lydian', prog: [0, 4, 5, 3, 0, 2, 3, 4], pad: { v: 0.1, wave: 'triangle', lp: 1500 }, bass: { pat: [0, null, null, null, null, null, 2, null], v: 0.14 }, mel: { inst: 'flute', v: 0.2, dens: 0.45, oct: 1, thr: 0 }, arp: { inst: 'pluck', v: 0.08, rate: 1, thr: 0 }, perc: [['shaker', '..2...2...2...2.', 0.6]], bellp: 0.25 },
  dune: { bpm: 96, root: 50, mode: 'phrygDom', prog: [0, 0, 1, 0, 0, 3, 1, 0], pad: { v: 0.08, wave: 'sawtooth', lp: 800 }, bass: { pat: [0, null, null, 0, null, null, 0, null], v: 0.2 }, mel: { inst: 'pluck', v: 0.24, dens: 0.6, oct: 1, thr: 0 }, arp: null, perc: [['tom', '9..3..5.9..3..5.', 0], ['tek', '..5...5...5..5..', 0.3], ['shaker', '2.2.2.2.2.2.2.2.', 0.6]], bellp: 0 },
  frost: { bpm: 66, root: 59, mode: 'lydian', prog: [0, 4, 2, 5, 0, 3, 4, 1], pad: { v: 0.09, wave: 'sine', lp: 2500 }, bass: { pat: [0, null, null, null, null, null, null, null], v: 0.1 }, mel: { inst: 'bell', v: 0.17, dens: 0.3, oct: 2, thr: 0 }, arp: { inst: 'bell', v: 0.06, rate: 1, thr: 0.4 }, perc: [], bellp: 0.5 },
  gloom: { bpm: 60, root: 45, mode: 'locrian', prog: [0, 0, 1, 0, 0, 5, 1, 0], pad: { v: 0.1, wave: 'sawtooth', lp: 500 }, bass: { pat: [0, null, null, null, null, null, null, null], v: 0.2 }, mel: { inst: 'bell', v: 0.12, dens: 0.18, oct: 1, thr: 0 }, drone: true, perc: [['tom', '9...............', 0.4], ['toll', '................', 0]], bellp: 0.35 },
  ember: { bpm: 108, root: 43, mode: 'phrygian', prog: [0, 0, 1, 0, 0, 6, 5, 0], pad: { v: 0.08, wave: 'sawtooth', lp: 700 }, bass: { pat: [0, 0, null, 0, null, 0, null, 0], v: 0.22 }, mel: { inst: 'brass', v: 0.1, dens: 0.25, oct: 0, thr: 0.3 }, drone: true, perc: [['kick', '9.....5.9.5.....', 0], ['tom', '....5.......5.3.', 0], ['hat', '..3...3...3...3.', 0.5]], bellp: 0 },
  aether: { bpm: 90, root: 60, mode: 'lydian', prog: [0, 2, 4, 3, 0, 5, 4, 1], pad: { v: 0.09, wave: 'sine', lp: 3000 }, bass: { pat: [0, null, null, null, null, null, null, null], v: 0.1 }, mel: { inst: 'flute', v: 0.12, dens: 0.3, oct: 2, thr: 0.2 }, arp: { inst: 'bell', v: 0.09, rate: 2, thr: 0 }, perc: [['shaker', '..2...2...2...2.', 0.6]], bellp: 0.3 },
  forge: { bpm: 112, root: 48, mode: 'dorian', prog: [0, 0, 3, 4, 0, 0, 5, 4], pad: { v: 0.06, wave: 'square', lp: 600 }, bass: { pat: [0, null, 0, null, 0, null, 2, 0], v: 0.18 }, mel: { inst: 'tick', v: 0.1, dens: 0.4, oct: 1, thr: 0 }, arp: { inst: 'tick', v: 0.06, rate: 2, thr: 0 }, perc: [['kick', '9...5...9...5...', 0], ['tick', '5.3.5.3.5.3.5.3.', 0], ['clank', '............3...', 0.4]], bellp: 0 },
  void: { bpm: 54, root: 46, mode: 'wholeTone', prog: [0, 3, 1, 4, 2, 5, 0, 3], pad: { v: 0.09, wave: 'sawtooth', lp: 450, det: 30 }, bass: null, mel: { inst: 'bell', v: 0.1, dens: 0.2, oct: 2, thr: 0, odd: true }, drone: true, perc: [], bellp: 0.4 },
  keep: { bpm: 70, root: 41, mode: 'aeolian', prog: [0, 0, 5, 4, 0, 0, 6, 4], pad: { v: 0.1, wave: 'sawtooth', lp: 600 }, bass: { pat: [0, null, null, null, 0, null, null, null], v: 0.2 }, mel: { inst: 'brass', v: 0.1, dens: 0.18, oct: 0, thr: 0.2 }, drone: true, perc: [['tom', '9.......5.......', 0.3], ['tom2', '..........3.....', 0.3]], bellp: 0.2 },
  lair: { bpm: 76, root: 38, mode: 'harmMinor', prog: [0, 5, 3, 4, 0, 6, 5, 4], pad: { v: 0.11, wave: 'sawtooth', lp: 700 }, bass: { pat: [0, null, 0, null, null, null, 2, null], v: 0.22 }, mel: { inst: 'brass', v: 0.1, dens: 0.3, oct: 0, thr: 0 }, drone: true, perc: [['taiko', '9.......5...3...', 0], ['hat', '..2...2...2...2.', 0.5]], bellp: 0.2 },
  arena: { bpm: 118, root: 45, mode: 'phrygian', prog: [0, 0, 6, 5, 0, 0, 4, 5], pad: { v: 0.07, wave: 'sawtooth', lp: 900 }, bass: { pat: [0, 0, null, 0, 0, null, 2, null], v: 0.22 }, mel: { inst: 'brass', v: 0.11, dens: 0.35, oct: 0, thr: 0 }, perc: [['taiko', '9..3..5.9..3..5.', 0], ['kick', '9.......9.......', 0], ['snare', '........9.......', 0], ['hat', '2.2.2.2.2.2.2.2.', 0.4]], bellp: 0 },
  boss: { bpm: 142, root: 40, mode: 'harmMinor', prog: [0, 0, 5, 4, 0, 0, 6, 3], pad: { v: 0.08, wave: 'sawtooth', lp: 1000 }, bass: { pat: [0, 0, 0, 0, 0, 0, 0, 0], v: 0.2, thr: 0 }, mel: { inst: 'brass', v: 0.1, dens: 0.35, oct: 0, thr: 0.7 }, arp: { inst: 'pluck', v: 0.07, rate: 2, thr: 0.95 }, brass: { v: 0.1, thr: 0.7 }, perc: [['kick', '9...9...9...9...', 0], ['snare', '....9.......9...', 0], ['taiko', '..3...5...3...5.', 0.4], ['hat', '3.3.3.3.3.3.3.3.', 0.5], ['hat16', '2222222222222222', 0.75]], bellp: 0 },
  wild: { bpm: 80, root: 50, mode: 'mixolydian', prog: [0, 3, 4, 0, 0, 5, 3, 4], pad: { v: 0.1, wave: 'triangle', lp: 1200 }, bass: { pat: [0, null, null, null, 2, null, null, null], v: 0.14 }, mel: { inst: 'pluck', v: 0.18, dens: 0.4, oct: 1, thr: 0 }, arp: { inst: 'pluck', v: 0.07, rate: 1, thr: 0.3 }, perc: [['shaker', '..2...2...2...2.', 0.6]], bellp: 0.15 }
};
A.tracks = () => Object.keys(FAMS);
const THEME_FAM = [[/forest|meadow|jungle|autumn|mushroom|coast|grass|plain|field|farm|garden|wood|marsh_?grove|bamboo|orchard|beach|lake/, 'grove'], [/desert|canyon|sand|oasis|dune|mesa|badland|savanna/, 'dune'], [/snow|ice|frost|glacier|tundra|frozen|winter|arctic/, 'frost'],
  [/swamp|grave|mansion|bog|sunken|ruin|crypt|haunt|tomb|cursed|ghost|moor|marsh|catacomb|abyss|drown/, 'gloom'], [/volcano|ash|lava|magma|ember|fire|inferno|scorch|burn|hell/, 'ember'], [/crystal|sky|cloud|air|aether|heaven|star|celest|floating|aurora/, 'aether'],
  [/mine|clockwork|forge|factory|gear|cog|machine|foundry|steam|iron/, 'forge'], [/void|rift|chaos|nether|dimension|astral|abyss_?void/, 'void']];
function famOfTheme(th) { th = String(th || '').toLowerCase(); for (const [re, f] of THEME_FAM) if (re.test(th)) return f; return 'wild'; }
function famOfZone(Z) {
  if (!Z) return 'wild'; const k = Z.kind;
  if (k === 'town') return 'town'; if (k === 'arena') return 'arena'; if (k === 'worldboss') return 'lair'; if (k === 'dungeon') return Z.theme && famOfTheme(Z.theme) !== 'wild' && famOfTheme(Z.theme) !== 'grove' ? (famOfTheme(Z.theme) === 'ember' ? 'keep' : famOfTheme(Z.theme)) : 'keep';
  if (Z.theme === 'town') return 'town'; if (Z.theme === 'arena') return 'arena'; if (Z.theme === 'keep') return 'keep'; if (Z.theme === 'lair') return 'lair';
  return famOfTheme(Z.theme);
}
A.famOfZone = famOfZone; A.famOfTheme = famOfTheme;
function surfOf(th) {
  th = String(th || '').toLowerCase();
  if (/forest|meadow|jungle|autumn|mushroom|grass|plain|garden|field/.test(th)) return 'grass'; if (/desert|canyon|sand|dune|beach|coast/.test(th)) return 'sand'; if (/snow|ice|frost|tundra|glacier/.test(th)) return 'snow';
  if (/swamp|bog|sunken|marsh|mud/.test(th)) return 'mud'; if (/clockwork|mine|forge|factory|iron/.test(th)) return 'metal'; if (/ash|volcano|lava|ember/.test(th)) return 'ash'; if (/sky|cloud|aether/.test(th)) return 'cloud'; if (/crystal|void/.test(th)) return 'crystal';
  if (/mansion|wood|farm|dock|port/.test(th)) return 'wood'; return 'stone';
}
A.surfOf = surfOf;
function makeTrack(id) {
  const base = FAMS[id] || FAMS.wild, T = { id, spec: Object.assign({}, base), seed: hashStr('trk' + id) };
  return T;
}
/* ---------- instruments (music) ---------- */
const I = {
  pad(E, f, t, d, v, sp) { for (const det of [-8, 8]) T_(E, { t, f, det, type: sp.wave || 'triangle', a: Math.min(1.4, d * 0.35), d: d * 0.75, hold: d * 0.1, v: v * 0.5, lp: sp.lp || 1200, rv: 0.25 }); },
  pluck(E, f, t, d, v) { T_(E, { t, f, type: 'triangle', a: 0.004, d: Math.min(0.7, d + 0.25), v, lp: 3000, lp2: 500, lpd: 0.3, rv: 0.22 }); T_(E, { t, f: f * 2, type: 'sine', a: 0.002, d: 0.12, v: v * 0.25 }); },
  bell(E, f, t, d, v) { B_(E, { f, t, d: 1.8, v: v * 0.9, rv: 0.55 }); },
  flute(E, f, t, d, v) { T_(E, { t, f, a: 0.07, d: Math.min(1.1, d + 0.2), hold: d * 0.4, v, vib: [5, 12], rv: 0.4 }); T_(E, { t, f: f * 2, a: 0.09, d: 0.5, v: v * 0.12 }); N_(E, { t, ft: 'bandpass', f: f * 2, q: 3, a: 0.06, d: 0.2, v: v * 0.25 }); },
  brass(E, f, t, d, v) { for (const det of [-6, 6]) T_(E, { t, f, det, type: 'sawtooth', a: 0.07, d: Math.min(1.2, d + 0.1), v: v * 0.5, lp: 350, lp2: 1800, lpd: 0.25, rv: 0.2 }); },
  bass(E, f, t, d, v) { T_(E, { t, f, a: 0.006, d: Math.min(0.9, d + 0.12), v }); T_(E, { t, f, type: 'sawtooth', a: 0.006, d: Math.min(0.6, d), v: v * 0.45, lp: 400, lp2: 140, lpd: 0.2 }); },
  tick(E, f, t, d, v) { T_(E, { t, f: f * 2, type: 'square', a: 0.002, d: 0.045, v: v * 0.7, lp: 3500, rv: 0.1 }); },
  drone(E, f, t, d, v) { for (const det of [-9, 0, 7]) T_(E, { t, f, det, type: 'sawtooth', a: Math.min(2, d * 0.3), d: d * 0.7, hold: d * 0.2, v: v * 0.3, lp: 220, lp2: 160 }); }
};
function T_(E, o) { o.dest = E.out; return tone(E, o); } function N_(E, o) { o.dest = E.out; return noiz(E, o); } function B_(E, o) { o.dest = E.out; return bell(E, o); }
const DR = {
  kick(E, t, v) { T_(E, { t, f: 130, f2: 42, d: 0.2, v: 0.75 * v }); N_(E, { t, ft: 'lowpass', f: 800, d: 0.02, v: 0.1 * v }); },
  snare(E, t, v) { N_(E, { t, ft: 'bandpass', f: 1900, q: 0.8, d: 0.17, v: 0.5 * v, rv: 0.1 }); T_(E, { t, f: 200, f2: 130, type: 'triangle', d: 0.1, v: 0.3 * v }); },
  hat(E, t, v) { N_(E, { t, ft: 'highpass', f: 7000, d: 0.04, v: 0.22 * v }); }, hat16(E, t, v) { N_(E, { t, ft: 'highpass', f: 8000, d: 0.025, v: 0.15 * v }); },
  tom(E, t, v) { T_(E, { t, f: 110, f2: 62, d: 0.38, v: 0.6 * v, rv: 0.2 }); N_(E, { t, ft: 'lowpass', f: 500, d: 0.04, v: 0.15 * v }); },
  tom2(E, t, v) { T_(E, { t, f: 160, f2: 90, d: 0.3, v: 0.5 * v, rv: 0.2 }); },
  taiko(E, t, v) { T_(E, { t, f: 82, f2: 40, d: 0.6, v: 0.8 * v, rv: 0.3 }); N_(E, { t, ft: 'lowpass', f: 600, f2: 150, d: 0.12, v: 0.3 * v }); },
  tek(E, t, v) { N_(E, { t, ft: 'bandpass', f: 3000, q: 2, d: 0.05, v: 0.4 * v }); T_(E, { t, f: 400, f2: 300, d: 0.04, v: 0.1 * v }); },
  shaker(E, t, v) { N_(E, { t, ft: 'bandpass', f: 6500, q: 1, a: 0.012, d: 0.07, v: 0.18 * v }); },
  tick(E, t, v) { T_(E, { t, f: 2200, type: 'square', d: 0.018, v: 0.1 * v, lp: 4000 }); N_(E, { t, ft: 'highpass', f: 6000, d: 0.012, v: 0.1 * v }); },
  clank(E, t, v) { B_(E, { f: 520, r: [1, 2.3, 3.8], t, d: 0.35, v: 0.2 * v, rv: 0.3 }); },
  toll(E, t, v) { B_(E, { f: 98, t, d: 3, v: 0.3 * v, rv: 0.7 }); }
};
function scheduleBar(E, T, bar, t0, inten) {
  const sp = T.spec, spb = 60 / sp.bpm, bd = spb * 4, e8 = spb / 2, s16 = spb / 4;
  const sc = MODE[sp.mode] || MODE.aeolian, n = sc.length, deg = sp.prog[bar % sp.prog.length];
  const noteOf = (d, oct) => sp.root + 12 * Math.floor(d / n) + sc[((d % n) + n) % n] + 12 * (oct || 0);
  const rng = rng32(T.seed ^ Math.imul(bar + 1, 0x9E3779B1)), vel = 0.65 + 0.35 * clamp(inten, 0, 1);
  const chord = [deg, deg + 2, deg + 4];
  // pad: whole-bar chord (long swell, overlapping into next bar)
  if (sp.pad) chord.forEach((cd, i) => I.pad(E, mtof(noteOf(cd, 0)), t0 + i * 0.03, bd * 1.25, sp.pad.v, sp.pad));
  if (sp.drone && bar % 2 === 0) I.drone(E, mtof(sp.root - 12), t0, bd * 2.3, 0.22);
  // bass
  if (sp.bass && inten >= (sp.bass.thr || 0)) sp.bass.pat.forEach((pc, i) => { if (pc == null) return; const idx = pc; const nn = noteOf(chord[idx] !== undefined ? chord[idx] : deg, -1); I.bass(E, mtof(nn), t0 + i * e8, e8 * 1.6, sp.bass.v * vel); });
  // arp
  if (sp.arp && inten >= (sp.arp.thr || 0)) { const rate = sp.arp.rate || 1, steps = 8 * rate, dt = bd / steps, pat = [0, 1, 2, 1, 2, 1, 0, 2]; for (let i = 0; i < steps; i++) { const k = pat[(i + (bar >> 2)) % 8]; const dg = chord[k % 3] + (k === 2 ? 0 : 0) + 7 * (1 + ((i >> 2) & 1)); if (rng() < 0.82) (I[sp.arp.inst] || I.pluck)(E, mtof(noteOf(dg, 0)), t0 + i * dt, dt * 2, sp.arp.v * vel); } }
  // melody (phrase structure: 4-bar phrases, A/B alternating; same motif each loop => recognisable)
  if (sp.mel && inten >= (sp.mel.thr || 0)) {
    const ph = bar >> 2, pr = rng32(T.seed + (ph & 1) * 7919 + (bar & 3) * 104729), dens = sp.mel.dens * (0.7 + 0.3 * clamp(inten, 0, 1));
    let cur = deg + 2 + ((pr() * 3) | 0) + (sp.mel.oct ? 0 : 0), lastStep = -1, notes = [];
    for (let i = 0; i < 8; i++) {
      const strong = i % 4 === 0, pl = strong ? Math.min(0.95, dens + 0.35) : dens * 0.8;
      if ((bar & 3) === 3 && i > 5) continue; const r = pr(); if (r > pl) { continue; }
      const mv = [-2, -1, -1, 0, 1, 1, 2, sp.mel.odd ? 5 : 3][(pr() * 8) | 0]; cur += mv; if (cur < deg - 3) cur += 4; if (cur > deg + 9) cur -= 4;
      if (strong) { let best = cur, bd2 = 99; for (const cd of [deg, deg + 2, deg + 4, deg + 7, deg + 9]) { const d2 = Math.abs(cd - cur); if (d2 < bd2) { bd2 = d2; best = cd; } } cur = best; }
      notes.push([i, cur]);
    }
    if ((bar & 3) === 3 && notes.length) notes.push([6, deg + 4]); // phrase ending on a chord tone
    notes.forEach(([i, dg], j) => { const nx = notes[j + 1] ? notes[j + 1][0] : 8; const len = Math.max(1, nx - i) * e8; (I[sp.mel.inst] || I.pluck)(E, mtof(noteOf(dg, sp.mel.oct || 0)), t0 + i * e8, len, sp.mel.v * vel); });
  }
  // brass stabs
  if (sp.brass && inten >= (sp.brass.thr || 0) && (bar & 1) === 0) { I.brass(E, mtof(noteOf(deg, 0)), t0, spb * 1.5, sp.brass.v * vel); I.brass(E, mtof(noteOf(deg + 4, 0)), t0 + spb * 2, spb * 1.5, sp.brass.v * vel * 0.8); }
  // sparse bells
  if (sp.bellp && rng() < sp.bellp * (0.6 + inten)) { const dg = chord[(rng() * 3) | 0] + 7 * (1 + ((rng() * 2) | 0)); I.bell(E, mtof(noteOf(dg, 0)), t0 + ((rng() * 8) | 0) * e8, 2, 0.1 * vel); }
  // percussion
  for (const [inst, pat, thr] of sp.perc || []) {
    if (inten < thr || !DR[inst]) continue; const stride = pat.length; for (let i = 0; i < 16; i++) { const c = pat[i % stride]; if (c === '.' || c === undefined) continue; const v = (+c) / 9 * (0.55 + 0.45 * inten); if (v > 0) DR[inst](E, t0 + i * s16, v); }
  }
  if (sp.perc && bar % 8 === 7 && inten > 0.7 && DR.tom && sp.bpm > 100) for (let i = 0; i < 4; i++) DR.tom(E, t0 + bd - (4 - i) * s16, 0.5 + i * 0.12); // fill
}
A.scheduleBar = scheduleBar;

/* ---------- live music manager (seamless crossfade, lookahead scheduler) ---------- */
const MUS = { tracks: [], id: null, force: undefined, combatT: 0, started: false, ambId: null, amb: null, lastDecide: 0 };
A.MUS = MUS;
const FADE = 2.4;
function fadeOut(tr, secs) { tr.fading = true; try { const t = ctx.currentTime; tr.gain.gain.cancelScheduledValues(t); tr.gain.gain.setValueAtTime(tr.gain.gain.value, t); tr.gain.gain.linearRampToValueAtTime(0.0001, t + secs); tr.killAt = t + secs + 1.8; } catch (e) { } }
function setTrack(id) {
  if (!ctx || !chain) { MUS.pending = id; return; }
  if (id === MUS.id) return; MUS.id = id;
  for (const tr of MUS.tracks) if (!tr.fading) fadeOut(tr, id ? FADE : 1.2);
  if (!id) return;
  const T = makeTrack(id), now = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.7, now + (MUS.tracks.length ? FADE : 1.0)); g.connect(chain.musicDuck);
  MUS.tracks.push({ id, T, gain: g, bar: 0, next: now + 0.12, fading: false, killAt: 0, E: { c: ctx, out: g, rv: chain.musVerb, t: 0, p: 1, rn: live.rnd, nodes: null } });
}
function trackInten(tr) {
  const G = SB.G;
  if (tr.id === 'boss') { const b = G && G.boss; const ph = b && b.ai ? (b.ai.phase || 0) : 0; return clamp([0.45, 0.78, 1][ph] || 1, 0, 1); }
  if (tr.id === 'arena') return 0.8;
  return MUS.combatT > 0 ? 0.75 : 0.25;
}
function musTick() {
  if (!ctx || ctx.state !== 'running' || !chain) return; const now = ctx.currentTime;
  for (let i = MUS.tracks.length - 1; i >= 0; i--) {
    const tr = MUS.tracks[i];
    if (tr.fading) { if (now > tr.killAt) { MUS.tracks.splice(i, 1); try { tr.gain.disconnect(); } catch (e) { } } continue; }
    let guard = 0; while (tr.next < now + 1.2 && guard++ < 4) { const inten = trackInten(tr); try { scheduleBar(tr.E, tr.T, tr.bar, tr.next, inten); } catch (e) { A.errs++; A.lastErr = e; } tr.next += 240 / tr.T.spec.bpm; tr.bar++; }
  }
}
function desiredTrack() {
  if (MUS.force !== undefined) return MUS.force;
  const G = SB.G; if (!G || G.state !== 'play' || !G.p || !G.c) return 'title';
  if (G.p.dead) return null; if (SB.UI && SB.UI.modal === 'death') return null;
  const b = G.boss; if (b && !b.dead && b.hp > 0) return 'boss';
  const Z = (D.ZONES && D.ZONES[G.zone]) || (G.map && { kind: G.map.kind, theme: G.map.theme }) || null; return famOfZone(Z);
}
function ambDesired() {
  const G = SB.G; if (!G || G.state !== 'play' || !G.p || !G.c) return null; if (MUS.force !== undefined && MUS.force === null) return null;
  const Z = (D.ZONES && D.ZONES[G.zone]) || {}, f = famOfZone(Z);
  if (f === 'town') return 'amb_town'; if (f === 'keep' || f === 'lair' || f === 'gloom' || f === 'forge') return 'amb_cave'; if (f === 'void') return 'amb_void'; if (f === 'arena') return null; return 'amb_wind';
}
function ambSet(name) {
  if (!ctx || !chain || name === MUS.ambId) return; MUS.ambId = name; const now = ctx.currentTime;
  if (MUS.amb) { const o = MUS.amb; try { o.g.gain.cancelScheduledValues(now); o.g.gain.setTargetAtTime(0, now, 0.8); } catch (e) { } o.killAt = now + 4; (MUS.ambOld = MUS.ambOld || []).push(o); }
  MUS.amb = null; if (!name) return;
  const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(chain.amb); g.gain.setTargetAtTime(0.7, now, 0.8);
  const E = { c: ctx, out: g, rv: null, t: now + 0.02, p: 1, rn: live.rnd, nodes: [] }; ambLoop(E, name, Infinity); MUS.amb = { g, nodes: E.nodes, name };
}
function ambClean() { const now = ctx.currentTime; if (MUS.ambOld) for (let i = MUS.ambOld.length - 1; i >= 0; i--) { const o = MUS.ambOld[i]; if (now > o.killAt) { for (const n of o.nodes) { try { n.stop(); } catch (e) { } } try { o.g.disconnect(); } catch (e) { } MUS.ambOld.splice(i, 1); } } }
let ambEvT = 0;
function ambEvents(dt) {
  const G = SB.G; if (!G || G.state !== 'play' || !G.p || !ctx) return; ambEvT -= dt; if (ambEvT > 0) return; ambEvT = 3 + Math.random() * 7;
  const f = famOfZone((D.ZONES && D.ZONES[G.zone]) || {}), pick = { grove: ['amb_bird', 'amb_cricket'], dune: ['amb_howl'], frost: ['amb_howl', 'amb_drip'], gloom: ['amb_drip', 'amb_howl'], ember: ['amb_crackle'], forge: ['amb_clank', 'amb_drip'], keep: ['amb_drip'], lair: ['amb_crackle'], aether: ['amb_bird'], wild: ['amb_bird'], town: ['amb_bird'] }[f];
  if (pick) A.play(pick[(Math.random() * pick.length) | 0], { x: G.p.x + (Math.random() - 0.5) * 220, y: G.p.y + (Math.random() - 0.5) * 140 });
}
function musicStart() { MUS.started = true; if (MUS.pending !== undefined) MUS.pending = undefined; decide(true); }
function decide(force) {
  if (!ctx || !MUS.started) return; const want = desiredTrack(); if (want !== MUS.id || force) setTrack(want); ambSet(ambDesired()); ambClean();
}
A.music = function (track) { if (track === undefined || track === 'auto') MUS.force = undefined; else MUS.force = track; decide(); return MUS.id; };
setInterval(safe(() => { if (!ctx || !unlocked) return; if (MUS.combatT > 0) MUS.combatT -= 0.1; decide(); }), 250);
setInterval(safe(() => { musTick(); }), 100);

/* ====================================================================== game hooks (wrappers, return values untouched) */
const ORIG = [];
function hook(obj, key, label, pre, post) {
  const o = obj && obj[key];
  if (typeof o !== 'function' || o.__au) { A.hookMiss.push(label); return false; }
  const w = function () {
    let st; if (pre) { try { st = pre.call(this, arguments); } catch (e) { A.errs++; A.lastErr = e; } }
    const r = o.apply(this, arguments);
    if (post && A.enabled) { try { post.call(this, r, arguments, st); } catch (e) { A.errs++; A.lastErr = e; } }
    return r;
  };
  w.__au = true; w.__orig = o; obj[key] = w; ORIG.push([obj, key, o, w]); A.hooks.push(label); return true;
}
A.enabled = true;
A.unhook = function () { for (const [obj, key, o, w] of ORIG) if (obj[key] === w) obj[key] = o; ORIG.length = 0; A.hooks.length = 0; };
const P = (name, o) => A.enabled ? A.play(name, o) : null;
const at = (e, o) => Object.assign({ x: e.x, y: e.y }, o || {});
function sizeCls(e) { const s = (e.def && e.def.size) || 5; return s >= 8 ? 'die_large' : s >= 6 ? 'die_medium' : 'die_small'; }
let goldT = 0, goldN = 0;
function installHooks() {
  const C = SB.Combat, FX = SB.FX, Game = SB.Game, UI = SB.UI, G = SB.G, t = k => (SB.t ? SB.t(k) : k);
  if (FX) {
    hook(FX, 'onHit', 'FX.onHit', null, (r, a) => {
      const [att, tgt, ele, crit, reaction, d] = a; if (!tgt) return; MUS.combatT = 5;
      if (tgt.kind === 'player') { P('hurt', at(tgt, { heavy: att && att.kind === 'boss' })); return; }
      const heavy = tgt.kind === 'boss' ? d > tgt.maxHp * 0.02 : (att && att.kind === 'boss'), pl = att && att.kind === 'player', nm = 'hit_' + (SND['hit_' + ele] ? ele : 'phys');
      P(heavy && crit ? 'hit_heavy' : nm, at(tgt, { crit, heavy: !!heavy && tgt.kind !== 'boss', ele, v: pl ? 1 : 0.55 }));
      if (reaction) P('react', at(tgt));
    });
    hook(FX, 'onKill', 'FX.onKill', null, (r, a) => { const [e, boss] = a; if (!e) return; if (boss) { P('die_boss', { v: 1 }); P('victory', { at: 1.6, v: 0.7 }); A.duck(0.3, 2.6, 1.6); } else if (e.kind !== 'dummy') P(sizeCls(e), at(e)); });
    hook(FX, 'perfectDodge', 'FX.perfectDodge', null, () => P('perfect_dodge', { v: 1 }));
    hook(FX, 'levelUp', 'FX.levelUp', null, () => { P('levelup', { v: 1 }); A.duck(0.35, 2.2, 1.4); });
    hook(FX, 'explode', 'FX.explode', null, (r, a) => { const p = a[0]; if (p) P('explode', at(p, { ele: (p.o && p.o.ele) || 'fire' })); });
  } else A.hookMiss.push('FX');
  if (C) {
    hook(C, 'text', 'C.text', null, (r, a) => {
      const txt = a[2]; if (typeof txt !== 'string' || txt.length > 12) return; const pl = SB.G && SB.G.p; const pos = { x: a[0], y: a[1] };
      if (txt === t('guard')) P('block', pos); else if (txt === t('miss')) P('miss', pos); else if (txt === t('broken')) P('break', pos); else if (txt === t('fight')) P('gong');
    });
    hook(C, 'execSkill', 'C.execSkill', null, (r, a) => {
      const [att, id, lv] = a; if (!att) return; const def = D.SKILLS && D.SKILLS[id]; if (!def) return; const m = skillSound(id, def), q = C.skillParams ? C.skillParams(def, lv || 1) : def;
      const o = Object.assign({}, m.o, { x: att.x, y: att.y, delay: q.delay, ticks: q.ticks, gap: q.gap, n: q.n });
      P(m.name, o); if (m.name === 'cast_ult' || m.name === 'sk_warcry' || m.name === 'sk_meteor') A.duck(0.4, 1.8, 1.4);
      if (def.trap || (def.kind === 'ground' && def.trap)) P('trap_set', at(att));
    });
    hook(C, 'shoot', 'C.shoot', null, (r, a) => {
      const [att, x, y, ang, o, pr] = a; if (!att) return; const pl = att.kind === 'player';
      if (pl) { if (o && o.basic) { const w = att.st && att.st.wprof; P(w === 'staff' ? 'swing_staff' : 'swing_bow', at(att)); } return; }
      P('shoot_enemy', at(att, { arrow: pr && pr.kind === 'arrow' }));
    });
    hook(C, 'tele', 'C.tele', null, (r, a) => {
      const [own, shape, x, y, rad, tm, o, extra] = a; if (!own) return;
      if (own.kind === 'boss') P('tele_warn', { x, y, big: rad > 50, low: shape === 'circle' && rad > 40 });
      else if (own.team === 1 && rad >= 30 && own.kind === 'enemy') P('tele_warn', { x, y, v: 0.5, low: true });
      if (extra && extra.trap) { const tl = SB.G.tele[SB.G.tele.length - 1]; if (tl) trapWatch.add(tl); }
      if (own.kind === 'boss' && rad >= 30) bigTele.add(SB.G.tele[SB.G.tele.length - 1]);
    });
    hook(C, 'gold', 'C.gold', null, (r, a) => { if (r > 0) { const now = performance.now(); goldN = now - goldT < 600 ? Math.min(goldN + 1, 6) : 0; goldT = now; P('gold', a[1] != null ? { x: a[1], y: a[2], p: 1 + goldN * 0.05 } : { p: 1 + goldN * 0.05 }); } });
    hook(C, 'pickup', 'C.pickup', null, (r, a) => { if (r) { const it = a[0] && a[0].it; P('pickup_item', { v: it && it.kind === 'gear' ? 1 : 0.7 }); } });
    hook(C, 'die', 'C.die', e => ({ was: e && e.dead }), (r, a, st) => { const e = a[0]; if (!e || st.was || !e.dead) return; if (e.kind === 'merc') P('merc_down', at(e)); else if (e.kind === 'player') { const run = SB.G.run; if (!(run && run.zone === 'arena')) { P('death_sting'); } } });
  } else A.hookMiss.push('Combat');
  if (Game) {
    hook(Game, 'castSkill', 'Game.castSkill', null, (r, a) => { if (!r) return; const def = D.SKILLS && D.SKILLS[a[0]]; if (!def) return; const m = skillSound(a[0], def); if (m.ult) P('ult_riser', { dur: (def.cast || 0.3) + 0.1 }); });
    hook(Game, 'useItem', 'Game.useItem', null, (r, a) => { if (!r) return; const d = D.CONS && D.CONS[a[1]]; if (!d) return; if (d.heal || d.mana) P('potion', { mana: !!d.mana && !d.heal }); else if (d.food) P('eat'); else if (d.town) { /* recall toast handles it */ } });
    hook(Game, 'enterZone', 'Game.enterZone', null, () => { P('portal'); MUS.combatT = 0; decide(); });
    hook(Game, 'respawn', 'Game.respawn', null, () => P('respawn'));
    hook(Game, 'start', 'Game.start', null, () => { decide(true); });
    hook(Game, 'quit', 'Game.quit', null, () => { decide(true); });
  } else A.hookMiss.push('Game');
  if (UI) {
    hook(UI, 'open', 'UI.open', null, (r, a) => { if (a[0] && a[0] !== 'death' && UI.modal) P('ui_open'); });
    hook(UI, 'close', 'UI.close', () => ({ was: UI.modal }), (r, a, st) => { if (st && st.was && st.was !== 'death') P('ui_close'); });
    hook(UI, 'equip', 'UI.equip', null, () => P('equip'));
    hook(UI, 'unequip', 'UI.unequip', null, () => P('equip_off'));
    hook(UI, 'toast', 'UI.toast', null, (r, a) => {
      const [msg, col] = a; if (typeof msg !== 'string') return;
      const eq = k => msg === t(k), pre = k => msg.indexOf(t(k)) === 0;
      if (eq('chest_open')) P('chest_open', listener() ? { x: listener().x, y: listener().y } : {});
      else if (eq('door_open')) P('door_open');
      else if (eq('recalling')) P('recall');
      else if (pre('boss_down')) { /* die_boss + victory already played from onKill */ }
      else if (pre('arena_win')) P('victory'); else if (pre('arena_lose')) P('defeat');
      else if (pre('quest_new')) P('quest_new'); else if (pre('quest_ready') || pre('quest_done')) P('quest_done');
      else if (eq('no_mp')) P('no_mp');
      else if (/^#(f88|ff7a7a|f55|ff6b6b|a55)$/i.test(col || '')) P('ui_error');
    });
    hook(UI, 'render', 'UI.render', null, () => injectPanel());
  } else A.hookMiss.push('UI');
  if (SB.UI && SB.UI.frame) hook(SB.UI, 'frame', 'UI.frame', null, (r, a) => frameTick(a[0] || 0.016));
}
const trapWatch = new Set(), bigTele = new Set();
let lastAct = null, lastHit = false, stepAcc = 0, lastPos = null, hbT = 0, bossSeen = new WeakMap(), bossAnnounced = new WeakSet(), lootSeen = new WeakSet(), lastDoors = null, lastMap = null;
function frameTick(dt) {
  const G = SB.G, p = G && G.p; if (!p || G.state !== 'play') return; MUS.combatT = Math.max(0, MUS.combatT - dt * 0 - 0);
  // swings & dodges (new p.act object)
  const a = p.act;
  if (a && a !== lastAct) {
    if (a.type === 'attack') { const w = (p.st && p.st.wprof) || (({ archer: 'bow', mage: 'staff', priest: 'mace', assassin: 'katar', monk: 'fist' })[p.cls] || 'sword'); if (w !== 'bow' && w !== 'staff') P('swing_' + (SND['swing_' + w] ? w : 'sword'), at(p, { heavy: a.idx === 2, at: 0.02 })); }
    else if (a.type === 'dodge') P('dodge', at(p));
  }
  lastAct = a || null;
  // footsteps
  if (lastPos && !p.dead && (!a || a.type !== 'dodge')) { const d = Math.hypot(p.x - lastPos.x, p.y - lastPos.y); if (d < 20) stepAcc += d; } lastPos = { x: p.x, y: p.y };
  if (stepAcc > 13) { stepAcc = 0; if (!(p.dash && p.dash.t > 0)) P('step_' + (STEP[surfOf(G.map && G.map.theme)] ? surfOf(G.map && G.map.theme) : 'stone'), { v: 1 }); }
  // low-HP heartbeat
  const hf = p.hp / (p.maxHp || 1); hbT -= dt; if (hf < 0.3 && !p.dead && hbT <= 0) { hbT = 0.55 + hf * 2; P('heartbeat', { v: 1.2 - hf }); }
  // bosses: intro + phase change roar
  for (const e of G.ents) {
    if (e.kind !== 'boss' || e.dead) continue; const ph = e.ai && e.ai.phase || 0;
    if (!bossAnnounced.has(e)) { bossAnnounced.add(e); bossSeen.set(e, ph); P('boss_intro'); A.duck(0.4, 2.8, 1.5); }
    else if (bossSeen.get(e) !== ph) { const prev = bossSeen.get(e); bossSeen.set(e, ph); if (ph > prev) { P('boss_roar', at(e, { range: 600 })); A.duck(0.3, 2.0, 1.4); } }
  }
  // new loot drops (highest rarity of the batch)
  let best = 0, pos = null; for (const l of G.loot) { if (lootSeen.has(l)) continue; lootSeen.add(l); const r = l.it && l.it.kind === 'gear' ? (l.it.rar || 1) : 1; if (r >= best) { best = r; pos = l; } }
  if (best) { P('loot_drop_' + clamp(best, 1, 7), { x: pos.x, y: pos.y }); if (best >= 5) A.duck(0.55, 1.2, 1); }
  // traps and big telegraph resolution
  for (const tl of trapWatch) if (G.tele.indexOf(tl) < 0) { trapWatch.delete(tl); P('trap_trigger', { x: tl.x, y: tl.y }); }
  for (const tl of bigTele) if (G.tele.indexOf(tl) < 0) { bigTele.delete(tl); if (tl.t <= 0.001 && !tl.own.dead) P('tele_slam', { x: tl.x, y: tl.y }); }
  // doors opening (fallback to the toast hook; same cooldown)
  const m = G.map; if (m && m !== lastMap) { lastMap = m; lastDoors = m.doors ? m.doors.map(d => !!d.open) : null; }
  else if (m && m.doors && lastDoors) { m.doors.forEach((d, i) => { if (d.open && !lastDoors[i]) { lastDoors[i] = true; P('door_open'); } }); }
  ambEvents(dt);
}

/* ---------- UI sounds from DOM events (hover/click/skill learn) ---------- */
let lastHover = null;
const UI_SEL = 'button,.b,.slot,.opt,.hs,.cslot,[data-a],[data-m],select,.sic,.hbs';
document.addEventListener('mouseover', safe(e => { const el = e.target.closest && e.target.closest(UI_SEL); if (el && el !== lastHover && !el.disabled) { lastHover = el; P('ui_hover'); } else if (!el) lastHover = null; }), true);
const skillScore = () => { const c = SB.G && SB.G.c; if (!c) return 0; let s = 0; for (const k in (c.skillLv || {})) s += c.skillLv[k] || 0; for (const k in (c.passives || {})) s += c.passives[k] || 0; if (c.tree) for (const k in c.tree) s += +c.tree[k] || 0; return s; };
document.addEventListener('click', safe(e => {
  const el = e.target.closest && e.target.closest(UI_SEL); if (!el || el.disabled) return; if (el.id === 'snd_test' || el.closest && el.closest('.snd-box')) return;
  P('ui_click'); const before = skillScore(); setTimeout(() => { try { if (skillScore() > before) P('skill_learn'); } catch (er) { } }, 0);
}), true);
document.addEventListener('contextmenu', safe(e => { const el = e.target.closest && e.target.closest(UI_SEL); if (!el) return; const before = skillScore(); setTimeout(() => { try { if (skillScore() > before) P('skill_learn'); } catch (er) { } }, 0); }), true);

/* ---------- settings panel injection (pause menu -> settings tab) + title mute button ---------- */
const CSS = '.snd-box{margin-top:.8em;padding:.5em .7em;border:1px solid #3a2d20;background:#0f0b08}.snd-box h4{margin:.1em 0 .4em}.snd-row{display:flex;align-items:center;gap:.6em;margin:.3em 0}.snd-row span.l{width:9em;flex:none}.snd-row input[type=range]{flex:1;min-width:6em}.snd-row .v{width:2.6em;text-align:right;color:#cdb98e}.snd-row label{white-space:nowrap}#snd_tbtn{position:fixed;right:.6em;top:.5em;z-index:60;width:2.4em;height:2.4em;padding:0;font-size:1em;display:none}';
(function () { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); })();
function injectPanel() {
  const UI = SB.UI; if (!UI || UI.modal !== 'menu' || (UI.tab && UI.tab.menu) !== 'settings') return; const body = document.querySelector('#win .body'); if (!body || body.querySelector('.snd-box')) return;
  const box = document.createElement('div'); box.className = 'snd-box'; const T_ = k => SB.t(k);
  const row = (key, lab, mk) => `<div class="snd-row"><span class="l">${T_(lab)}</span><input type="range" min="0" max="100" step="1" data-snd="${key}" value="${Math.round(S0[key] * 100)}"><span class="v">${Math.round(S0[key] * 100)}</span><label><input type="checkbox" data-sndm="${mk}" ${S0[mk] ? 'checked' : ''}> ${T_('snd_mute')}</label></div>`;
  box.innerHTML = `<h4>${T_('snd_title')}</h4>${row('aMaster', 'snd_master', 'aMuteM')}${row('aSfx', 'snd_sfx', 'aMuteS')}${row('aMusic', 'snd_music', 'aMuteMu')}<div class="snd-row"><button class="b sm" id="snd_test" type="button">${T_('snd_test')}</button></div>`;
  body.appendChild(box);
  box.querySelectorAll('input[type=range]').forEach(r => {
    r.addEventListener('input', () => { const v = clamp(+r.value / 100, 0, 1); S0[r.dataset.snd] = v; r.nextElementSibling.textContent = Math.round(v * 100); save(); applyVol(); });
    r.addEventListener('change', () => { if (r.dataset.snd === 'aSfx') { unlock(); A.play('hit_phys', { cd: 0 }); } });
  });
  box.querySelectorAll('input[type=checkbox]').forEach(c => c.addEventListener('change', () => { S0[c.dataset.sndm] = c.checked; save(); applyVol(); }));
  box.querySelector('#snd_test').addEventListener('click', () => { unlock(); A.test(); });
}
(function titleBtn() {
  const b = document.createElement('button'); b.id = 'snd_tbtn'; b.className = 'b'; b.type = 'button'; document.body.appendChild(b);
  const upd = () => { b.textContent = S0.aMuteM ? '🔇' : '🔊'; };
  b.addEventListener('click', () => { unlock(); A.mute('master'); upd(); }); upd();
  setInterval(() => { const t = document.getElementById('title'); const show = t && t.style.display !== 'none' && getComputedStyle(t).display !== 'none'; b.style.display = show ? 'block' : 'none'; upd(); }, 500);
})();

/* ---------- boot ---------- */
installHooks();
A.ready = true;
})();
