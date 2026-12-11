/* SINBOUND skill VFX: every player skill gets its own effect that mirrors what the skill really does
   (real radius / arc / delay / ticks / pierce / chain jumps). Visual only: no gameplay state is touched.
   Entry points (called from combat.js / fx.js): FX.cast, FX.explode, FX.skillHit, FX.drawSkill, FX.drawProjSk. */
(function () {
'use strict';
const SB = window.SB, FX = SB.FX, G = SB.G, D = SB.DATA;
const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, rnd = Math.random;
const R = Math.round;
const L = []; // timed procedural effects
const ec = ele => (D.ELE_COLOR && D.ELE_COLOR[ele]) || '#fff';
const add = o => { if (L.length < 120) { o.t = o.t || 0; L.push(o); } return o; };
const later = (d, fn) => add({ k: 'cb', t: -d, dur: 0.01, fn });
const q0 = () => FX.q && FX.q();
// tuning of pixelfx sheets so they match real skill radii (sheet pixel size -> world pixels)
const SCALE = { slam: 0.34, boom_fire: 0.5, spike: 0.34, clap: 0.42, sigil: 0.36, burst_ice: 0.5, burst_holy: 0.5, burst_fire: 0.5, shatter: 0.5 };

/* ---------- drawing primitives ---------- */
const dot = (c, x, y, w) => c.fillRect(R(x - w / 2), R(y - w / 2), w, w);
function spike(c, bx, by, ang, len, w0) { // tapered pixel spike
  const dx = cos(ang), dy = sin(ang);
  for (let s = 0; s < len; s += 1.5) { const w = Math.max(1, Math.round(w0 * (1 - s / len))); dot(c, bx + dx * s, by + dy * s, w); }
}
const DRAW = {};
DRAW.ring = (c, e, u) => {
  const r = e.r * (1 - Math.pow(1 - u, 3)), a = Math.min(1, (1 - u) * 1.6) * (e.al || 1);
  c.globalAlpha = a; c.fillStyle = e.col; const N = Math.max(28, R(r * 1.6)), w = e.w || 2;
  for (let i = 0; i < N; i++) dot(c, e.x + cos(i / N * TAU) * r, e.y + sin(i / N * TAU) * r, w);
  c.fillStyle = '#fff'; c.globalAlpha = a * 0.9; for (let i = 0; i < N; i += 2) dot(c, e.x + cos(i / N * TAU) * (r - 2), e.y + sin(i / N * TAU) * (r - 2), 1);
  if (e.spk) { const L2 = e.spkL * Math.min(1, u * 4) * (1 - u * 0.45); c.fillStyle = e.col2 || e.col; c.globalAlpha = a; for (let i = 0; i < e.spk; i++) spike(c, e.x + cos(i / e.spk * TAU + (e.rot || 0)) * r, e.y + sin(i / e.spk * TAU + (e.rot || 0)) * r, i / e.spk * TAU + (e.rot || 0), L2 * (0.7 + 0.3 * ((i * 7) % 3) / 2), 4); }
  if (e.rays) { c.fillStyle = e.col2 || '#fff'; c.globalAlpha = a * 0.8; for (let i = 0; i < e.rays; i++) { const an = i / e.rays * TAU + (e.rot || 0) + u * 0.4; for (let s = r * 0.25; s < r; s += 3) dot(c, e.x + cos(an) * s, e.y + sin(an) * s, 1 + (s > r * 0.8 ? 1 : 0)); } }
};
DRAW.decal = (c, e, u) => {
  const a = Math.min(1, (1 - u) * 2.5), r = e.r;
  if (e.kind === 'scorch') { c.globalAlpha = a * 0.55; c.fillStyle = '#120806'; for (let i = 0; i < 46; i++) { const an = (i * 2.399) % TAU, d = Math.sqrt((i % 23) / 23 + 0.05) * r; dot(c, e.x + cos(an) * d, e.y + sin(an) * d * 0.9, 3 + (i % 3)); } c.globalCompositeOperation = 'lighter'; c.globalAlpha = a * (0.45 + 0.15 * sin(e.t * 12)) * (1 - u); c.fillStyle = '#ff6a1a'; for (let i = 0; i < 12; i++) { const an = i * 0.52 + 0.3, d = (0.25 + (i % 4) * 0.2) * r; dot(c, e.x + cos(an) * d, e.y + sin(an) * d * 0.9, 2); } c.globalCompositeOperation = 'source-over'; }
  else if (e.kind === 'frost') { c.globalAlpha = a * 0.5; c.fillStyle = '#cdeeff'; for (let i = 0; i < 40; i++) { const an = (i * 2.399) % TAU, d = Math.sqrt((i % 20) / 20 + 0.04) * r; const x = e.x + cos(an) * d, y = e.y + sin(an) * d * 0.9; dot(c, x, y, 2); if (i % 5 === 0) { c.fillRect(R(x) - 2, R(y), 5, 1); c.fillRect(R(x), R(y) - 2, 1, 5); } } }
  else if (e.kind === 'crack') { c.globalAlpha = a * 0.9; for (let k = 0; k < 8; k++) { let an = k / 8 * TAU + 0.3, x = e.x, y = e.y; for (let s = 0; s < r; s += 3) { an += (((s * 7 + k * 13) % 5) - 2) * 0.09; x += cos(an) * 3; y += sin(an) * 3 * 0.9; c.fillStyle = '#0d0a08'; dot(c, x, y, 2); c.fillStyle = s < r * 0.5 ? '#6a4a2a' : '#3a2a1a'; c.fillRect(R(x) - 1, R(y) + 1, 1, 1); } } }
  else if (e.kind === 'shadow') { c.globalAlpha = (1 - u) * 0.45 * Math.min(1, e.t * 5 + 0.2); c.fillStyle = '#000'; const rr = r * (0.3 + 0.7 * Math.min(1, u * 1.6)); c.beginPath(); c.ellipse(e.x, e.y, rr, rr * 0.8, 0, 0, TAU); c.fill(); }
  else if (e.kind === 'pad') { // spiked trap lying on the ground; blinks faster as it arms
    const arm = u, bl = Math.floor(e.t * (3 + arm * 14)) % 2;
    c.globalAlpha = 1; c.fillStyle = '#1b1710'; c.beginPath(); c.ellipse(e.x, e.y + 1, 8, 5, 0, 0, TAU); c.fill(); c.fillStyle = '#6a625a'; c.beginPath(); c.ellipse(e.x, e.y, 7, 4, 0, 0, TAU); c.fill();
    c.fillStyle = '#c8c4b8'; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; dot(c, e.x + cos(an) * 6, e.y + sin(an) * 3.4, 2); spike(c, e.x + cos(an) * 5, e.y + sin(an) * 3 - 1, -1.57, 3 + (i % 2), 2); }
    c.fillStyle = bl ? '#9f6' : '#3a5a20'; dot(c, e.x, e.y, 3); c.fillStyle = '#fff'; if (bl) dot(c, e.x, e.y, 1);
  }
  c.globalAlpha = 1;
};
DRAW.fall = (c, e, u) => { // meteor / arrow dropping onto a point
  const v = e.ease ? u * u : u, x = e.x0 + (e.x1 - e.x0) * v, y = e.y0 + (e.y1 - e.y0) * v, an = Math.atan2(e.y1 - e.y0, e.x1 - e.x0);
  if (e.kind === 'meteor') {
    for (let i = 10; i >= 1; i--) { const tt = Math.max(0, v - i * 0.03); const tx = e.x0 + (e.x1 - e.x0) * (e.ease ? tt * tt : tt), ty = e.y0 + (e.y1 - e.y0) * (e.ease ? tt * tt : tt); c.globalAlpha = (1 - i / 11) * 0.8; c.fillStyle = i < 4 ? '#ffd24a' : i < 7 ? '#ff7a1a' : '#a8280a'; dot(c, tx + (i % 2) * 2 - 1, ty, 8 - i * 0.6); }
    c.globalAlpha = 1; c.fillStyle = '#ffb347'; dot(c, x, y, 11); c.fillStyle = '#c0390f'; dot(c, x, y, 8); c.fillStyle = '#ffe9a0'; dot(c, x - 1, y - 1, 4); c.fillStyle = '#2a0e06'; dot(c, x + 2, y + 2, 2);
  } else { // arrow
    c.globalAlpha = 0.5; c.fillStyle = e.col || '#ffe9a0'; for (let i = 1; i < 9; i++) dot(c, x - cos(an) * i * 2, y - sin(an) * i * 2, 1);
    c.globalAlpha = 1; c.fillStyle = '#d8d0b8'; for (let i = 0; i < 5; i++) dot(c, x - cos(an) * i * 1.4, y - sin(an) * i * 1.4, 1); c.fillStyle = '#fff'; dot(c, x + cos(an) * 2, y + sin(an) * 2, 2);
  }
};
DRAW.trail = (c, e) => { // streak behind a dash
  const P = e.pts; if (P.length < 2) return;
  for (let i = 1; i < P.length; i++) { const age = e.t - P[i].t, a = Math.max(0, 1 - age / e.life); if (a <= 0) continue; c.globalAlpha = a * 0.8; const dx = P[i].x - P[i - 1].x, dy = P[i].y - P[i - 1].y, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 2)); for (let s = 0; s < n; s++) { const x = P[i - 1].x + dx * s / n, y = P[i - 1].y + dy * s / n; c.fillStyle = e.col; dot(c, x, y, 5 * a + 1); c.fillStyle = '#fff'; dot(c, x, y, 1 + (a > 0.6 ? 1 : 0)); } }
};
DRAW.sector = (c, e, u) => { // envy gaze: a translucent cone with an opening eye
  const half = e.arc * Math.PI / 360, a = Math.sin(Math.min(1, u * 1.2) * Math.PI) * 0.55;
  c.globalAlpha = a * 0.35; c.fillStyle = e.col; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, e.r, e.ang - half, e.ang + half); c.closePath(); c.fill();
  c.globalAlpha = a; c.strokeStyle = e.col2; c.lineWidth = 1; c.setLineDash([3, 2]); c.beginPath(); c.arc(e.x, e.y, e.r * Math.min(1, u * 2.4), e.ang - half, e.ang + half); c.stroke(); c.setLineDash([]);
  const ex = e.x + cos(e.ang) * e.r * 0.55, ey = e.y + sin(e.ang) * e.r * 0.55, open = Math.sin(Math.min(1, u * 1.6) * Math.PI);
  c.globalAlpha = Math.min(1, a * 2.4); c.fillStyle = e.col2; const h = R(1 + open * 3); c.fillRect(R(ex) - 6, R(ey) - h, 12, h * 2); c.fillStyle = '#12061a'; c.fillRect(R(ex) - 5, R(ey) - h + 1, 10, Math.max(0, h * 2 - 2)); c.fillStyle = e.col; dot(c, ex + cos(e.ang) * 1, ey + sin(e.ang) * 1, h > 1 ? 4 : 2); c.fillStyle = '#fff'; dot(c, ex, ey, 1);
};
DRAW.fangs = (c, e, u) => { // gluttony: two rows of teeth snap shut over the arc
  const half = e.arc * Math.PI / 360, close = Math.min(1, u / 0.3), a = Math.min(1, (1 - u) * 2.2), N = 7;
  c.globalAlpha = a * 0.3; c.fillStyle = e.col; c.beginPath(); c.moveTo(e.x, e.y); c.arc(e.x, e.y, e.r, e.ang - half, e.ang + half); c.closePath(); c.fill();
  c.globalAlpha = a;
  for (let row = 0; row < 2; row++) {
    const rr = row ? e.r * (0.4 + 0.22 * close) : e.r * (1.02 - 0.2 * close), dir = row ? 1 : -1;
    for (let i = 0; i < N; i++) { const an = e.ang - half * 0.9 + (i / (N - 1)) * half * 1.8, bx = e.x + cos(an) * rr, by = e.y + sin(an) * rr; c.fillStyle = i % 2 ? '#fff' : '#e8e0c0'; spike(c, bx, by, an + (dir > 0 ? 0 : Math.PI) + (dir > 0 ? 0 : 0), 5 + (i % 2), 3); }
  }
  c.fillStyle = e.col2; c.globalAlpha = a * 0.8; for (let i = 0; i < 4; i++) dot(c, e.x + cos(e.ang + (i - 1.5) * 0.25) * e.r * 0.7, e.y + sin(e.ang + (i - 1.5) * 0.25) * e.r * 0.7 + u * 10 * (1 + i % 2), 2);
};
DRAW.chev = (c, e, u) => { // buff aura: rising chevrons around the caster
  const a = e.follow; if (!a || a.dead) { e.t = e.dur + 1; return; } const fade = Math.min(1, (e.dur - e.t) / 0.6, e.t / 0.2 + 0.1);
  for (let i = 0; i < 6; i++) { const ph = (e.t * 0.9 + i / 6) % 1, an = i / 6 * TAU + e.t * 1.2, x = a.x + cos(an) * 11, y = a.y - 2 - ph * 24 + sin(an) * 4; c.globalAlpha = fade * (1 - ph) * 0.9; c.fillStyle = i % 2 ? e.col : e.col2; c.fillRect(R(x), R(y), 1, 3); c.fillRect(R(x) - 2, R(y) + 2, 2, 1); c.fillRect(R(x) + 1, R(y) + 2, 2, 1); c.fillRect(R(x) - 1, R(y) + 1, 1, 1); c.fillRect(R(x) + 1, R(y) + 1, 1, 1); }
  c.globalAlpha = fade * 0.25; c.fillStyle = e.col; c.beginPath(); c.ellipse(a.x, a.y + 5, 12 + sin(e.t * 6) * 1.5, 5, 0, 0, TAU); c.fill();
};
DRAW.orbs = (c, e, u) => { // life-steal: orbs flow from the victim to the caster
  for (let i = 0; i < e.n; i++) { const v = Math.min(1, Math.max(0, u * 1.3 - i * 0.1)); if (v <= 0 || v >= 1) continue; const x = e.x0 + (e.a.x - e.x0) * v + sin(v * 3.1 + i * 2) * 8 * (1 - v), y = e.y0 + (e.a.y - e.y0) * v - sin(v * Math.PI) * 14 + cos(i * 2) * 3; c.globalAlpha = 0.9; c.fillStyle = e.col; dot(c, x, y, 4); c.fillStyle = '#fff'; dot(c, x, y, 1); c.globalAlpha = 0.35; c.fillStyle = e.col; dot(c, x - 2 * (e.a.x - e.x0) / 90, y + 3, 3); }
};
DRAW.pillar = (c, e, u) => { // flame / light pillars standing on a radius
  const a = Math.min(1, (1 - u) * 2); for (let i = 0; i < e.n; i++) { const an = i / e.n * TAU + (e.rot || 0), x = e.x + cos(an) * e.r, y = e.y + sin(an) * e.r, h = e.h * Math.min(1, u * 5) * (0.7 + 0.3 * sin(e.t * 20 + i)); c.globalAlpha = a * 0.8; c.fillStyle = e.col; c.fillRect(R(x) - 2, R(y - h), 4, R(h)); c.fillStyle = e.col2; c.fillRect(R(x) - 1, R(y - h * 0.7), 2, R(h * 0.7)); c.fillStyle = '#fff'; c.fillRect(R(x), R(y - h * 0.4), 1, R(h * 0.4)); }
};
DRAW.cb = () => {};

/* ---------- update / draw entry ---------- */
const upd = dt => {
  for (let i = L.length - 1; i >= 0; i--) {
    const e = L[i]; e.t += dt;
    if (e.k === 'cb') { if (e.t >= 0) { try { e.fn(); } catch (er) { /* visual only */ } L.splice(i, 1); } continue; }
    if (e.follow && !e.follow.dead && e.k !== 'chev') { e.x = e.follow.x; e.y = e.follow.y; }
    if (e.k === 'fall' && !e.landed && e.t >= e.dur) { e.landed = true; if (e.land) e.land(); }
    if (e.t > e.dur) L.splice(i, 1);
  }
};
const _upd = FX.update; FX.update = function (dt) { _upd(dt); upd(dt); };
FX.drawSkill = function (ctx, layer) {
  if (!q0()) return;
  for (const e of L) {
    if (e.k === 'cb' || e.t < 0 || (e.layer || 'top') !== layer) continue;
    const u = Math.min(1, e.t / e.dur), f = DRAW[e.k]; if (!f) continue;
    ctx.save(); if (e.add !== false && e.k !== 'decal') ctx.globalCompositeOperation = 'lighter'; f(ctx, e, u); ctx.restore();
  }
};
const _reset = FX.reset; FX.reset = function () { _reset(); L.length = 0; };

/* ---------- helpers for casting ---------- */
const ring = (x, y, r, col, o) => add(Object.assign({ k: 'ring', x, y, r, col, dur: 0.45 }, o || {}));
const decal = (x, y, r, kind, dur, d) => add({ k: 'decal', kind, x, y, r, dur, layer: 'floor', t: -(d || 0) });
const sheet = (n, x, y, o) => FX.sheet(n, x, y, o);
const sc = (n, r, base) => (SCALE[n] || 0.5) * (r / (base || 40));
const arrowFall = (px, py, delay, col, hit) => {
  const an = 1.15 + rnd() * 0.3;
  add({ k: 'fall', kind: 'arrow', x0: px - Math.cos(an) * 90, y0: py - Math.sin(an) * 90, x1: px, y1: py, dur: 0.17, t: -delay, col, land() { FX.spawn(px, py, '#ffe9a0', 3, 50, 0.3, 'spark'); if (hit) sheet('hit_phys', px, py + 4, { scale: 0.5, speed: 1.8 }); } });
};

/* ---------- per-skill casts ---------- */
const SK = {};
SK.cleave = (a, q, ang, i) => {
  const r = q.r, x = a.x, y = a.y;
  add({ k: 'ring', x: x + cos(ang) * r * 0.55, y: y + sin(ang) * r * 0.55, r: r * 0.5, col: '#ffe9c0', dur: 0.28, al: 0.7, w: 1 });
  for (let k = 0; k < 9; k++) { const an = ang + (k / 8 - 0.5) * q.arc * Math.PI / 180; FX.spawn(x + cos(an) * r * 0.9, y + sin(an) * r * 0.9, '#c9b896', 1, 40, 0.5, 'dust'); }
  FX.spawn(x + cos(ang) * r, y + sin(ang) * r, '#ffd9a0', 6, 90, 0.3, 'spark');
};
SK.blade_dash = (a, q, ang) => {
  const e = add({ k: 'trail', pts: [], t: 0, dur: 0.6, life: 0.4, col: '#7fd0ff', follow: null }); let last = 0;
  const key = 'player_' + a.cls, fl = cos(ang) < 0;
  const step = () => { if (!a.dash && e.t > 0.05) return; e.pts.push({ x: a.x, y: a.y + 2, t: e.t }); if (R(e.t * 40) % 2 === 0 && SB.Sprites && SB.Sprites.info(key)) FX.addGhost(key, 'dodge', 0.1, a.x, a.y + 5, fl, null); later(0.025, step); };
  e.pts.push({ x: a.x, y: a.y + 2, t: 0 }); later(0.02, step);
  later(0.2, () => { sheet('hit_phys', a.x, a.y + 4, { scale: 0.8, rot: ang, speed: 1.6 }); FX.spawn(a.x, a.y, '#bfe9ff', 8, 100, 0.3, 'spark'); });
};
SK.earthsplit = (a, q, ang, i) => {
  const gx = i.gx, gy = i.gy, r = q.r, d = q.delay;
  decal(gx, gy, r, 'shadow', d, 0);
  later(d, () => { sheet('slam', gx, gy + 8, { scale: sc('slam', r, 32), speed: 1.6 }); ring(gx, gy, r * 1.1, '#e0c9a0', { dur: 0.4, spk: 14, spkL: 9, col2: '#8a6a44', w: 3 }); decal(gx, gy, r, 'crack', 3.5, 0); FX.spawn(gx, gy, '#8a6a44', 12, 110, 0.7, 'shard'); FX.spawn(gx, gy, '#c9b896', 10, 80, 0.8, 'dust'); });
};
SK.warcry = (a, q, ang, i) => {
  for (let k = 0; k < 3; k++) later(k * 0.12, () => ring(a.x, a.y, 52 + k * 14, k % 2 ? '#ffd23f' : '#ff6a3a', { dur: 0.55, w: 2, al: 0.9 - k * 0.2 }));
  sheet('clap', a.x, a.y + 6, { scale: SCALE.clap, speed: 1.8 });
  add({ k: 'chev', follow: a, dur: q.dur || 8, col: '#ff6a3a', col2: '#ffd23f', layer: 'top' });
  FX.spawn(a.x, a.y - 8, '#ffd23f', 10, 70, 0.7, 'ember');
};
SK.power_shot = (a, q, ang) => { sheet('hit_phys', a.x + cos(ang) * 8, a.y + sin(ang) * 8, { scale: 0.5, speed: 2 }); ring(a.x + cos(ang) * 10, a.y + sin(ang) * 10, 12, '#ffe9a0', { dur: 0.2, w: 1 }); };
SK.multishot = (a, q, ang) => {
  const half = (q.spread || 40) * Math.PI / 360, N = q.n || 5, x = a.x, y = a.y;
  add({ k: 'sector', x, y, ang, arc: (q.spread || 40) * (1 + 0.2), r: 36, dur: 0.25, col: '#8fd070', col2: '#e8ffd0', follow: null });
};
SK.trap = (a, q, ang, i) => {
  const gx = i.gx, gy = i.gy, r = q.r, d = q.delay;
  decal(gx, gy, r, 'pad', d + 0.05, 0); ring(gx, gy, r * 0.5, '#9f6', { dur: d, al: 0.5, w: 1 });
  later(d, () => { sheet('spike', gx, gy + 6, { scale: sc('spike', r, 28), speed: 1.7 }); ring(gx, gy, r, '#cfe8ff', { dur: 0.5, spk: 12, spkL: 8, col2: '#9fb4c8', w: 2 }); ring(gx, gy, r * 0.7, '#7fb4ff', { dur: 0.7, al: 0.6, w: 1 }); FX.spawn(gx, gy, '#c8c4b8', 8, 90, 0.5, 'shard'); });
};
SK.arrow_rain = (a, q, ang, i) => {
  const gx = i.gx, gy = i.gy, r = q.r, d = q.delay, T = q.ticks || 6, g = q.gap || 0.35;
  decal(gx, gy, r, 'shadow', d + T * g, 0);
  add({ k: 'ring', x: gx, y: gy, r: r, col: '#d8c890', dur: d, al: 0.45, w: 1 });
  for (let t = 0; t < T; t++) {
    const when = d + t * g;
    for (let k = 0; k < 8; k++) { const an = rnd() * TAU, dd = Math.sqrt(rnd()) * r * 0.95; arrowFall(gx + cos(an) * dd, gy + sin(an) * dd * 0.9, Math.max(0, when - 0.17 + k * 0.025), '#ffe9a0', k % 3 === 0); }
    later(when, () => ring(gx, gy, r, '#e8d9a0', { dur: 0.3, al: 0.35, w: 1 }));
  }
};
SK.fireball = (a, q, ang) => { FX.spawn(a.x + cos(ang) * 8, a.y + sin(ang) * 8, '#ffb347', 8, 70, 0.35, 'ember'); sheet('burst_fire', a.x + cos(ang) * 6, a.y + sin(ang) * 6 + 18, { scale: 0.22, speed: 3 }); };
SK.frost_nova = (a, q) => {
  const r = q.r, x = a.x, y = a.y;
  ring(x, y, r, '#bfefff', { dur: 0.5, spk: 16, spkL: 12, col2: '#e6fbff', w: 3, rot: 0.2 }); ring(x, y, r * 0.7, '#6fb4ff', { dur: 0.6, al: 0.6 });
  sheet('burst_ice', x, y + 24, { scale: sc('burst_ice', r, 60), speed: 2 }); decal(x, y, r, 'frost', 1.6, 0.1);
  FX.spawn(x, y, '#bfefff', 16, 120, 0.7, 'shard');
};
SK.chain_light = (a, q, ang, i) => {
  const P = i.pts || [], col = ec('lightning'); if (P.length < 2) return;
  for (let k = 1; k < P.length; k++) { const A = P[k - 1], B = P[k]; later((k - 1) * 0.07, () => { FX.bolt(A.x, A.y, B.x, B.y, col, 0.22); sheet('zap', B.x, B.y + 6, { scale: 0.5, speed: 1.8 }); FX.spawn(B.x, B.y, '#fff7a0', 5, 90, 0.3, 'spark'); }); }
  sheet('hit_electric', a.x + cos(ang) * 6, a.y + sin(ang) * 6, { scale: 0.6, speed: 2 });
};
SK.meteor = (a, q, ang, i) => {
  const gx = i.gx, gy = i.gy, r = q.r, d = q.delay, fd = Math.max(0.3, d - 0.05);
  decal(gx, gy, r, 'shadow', d, 0);
  add({ k: 'fall', kind: 'meteor', ease: 1, x0: gx - 130, y0: gy - 210, x1: gx, y1: gy, dur: fd, t: -(d - fd), land() { /* impact is scheduled below */ } });
  later(d, () => { sheet('boom_fire', gx, gy + 18, { scale: sc('boom_fire', r, 44), speed: 1.4 }); ring(gx, gy, r, '#ff8a3d', { dur: 0.45, spk: 12, spkL: 10, col2: '#ffd24a', w: 3 }); ring(gx, gy, r * 0.6, '#fff0c0', { dur: 0.3, al: 0.8 }); decal(gx, gy, r, 'scorch', 4, 0); FX.spawn(gx, gy, '#ff8a3d', 22, 130, 0.9, 'ember'); FX.spawn(gx, gy, '#5a3a22', 10, 100, 0.8, 'shard'); });
};
SK.sin_pride = (a, q) => {
  const r = q.r, x = a.x, y = a.y;
  ring(x, y, r, '#ffe9a0', { dur: 0.5, rays: 12, col2: '#fff', w: 2 }); ring(x, y, r * 0.55, '#fff6c8', { dur: 0.35, al: 0.8 });
  sheet('burst_holy', x, y + 22, { scale: sc('burst_holy', r, 54), speed: 2 }); FX.spawn(x, y, '#ffe066', 14, 90, 0.8, 'spark');
};
SK.sin_greed = (a, q, ang) => { FX.spawn(a.x + cos(ang) * 6, a.y + sin(ang) * 6, '#ffd23f', 8, 80, 0.5, 'spark'); sheet('coin', a.x + cos(ang) * 6, a.y + sin(ang) * 6 + 6, { scale: 0.3, speed: 2 }); };
SK.sin_lust = (a, q, ang) => {
  const r = q.r, x = a.x, y = a.y;
  add({ k: 'ring', x: x + cos(ang) * r * 0.5, y: y + sin(ang) * r * 0.5, r: r * 0.55, col: '#ff4d8d', dur: 0.3, al: 0.8, w: 1 });
  for (let k = 0; k < 8; k++) { const an = ang + (k / 7 - 0.5) * q.arc * Math.PI / 180; FX.spawn(x + cos(an) * r * 0.85, y + sin(an) * r * 0.85, '#ff4d8d', 1, 50, 0.7, 'blood'); }
};
SK.sin_envy = (a, q, ang) => { add({ k: 'sector', x: a.x, y: a.y, ang, arc: q.arc, r: q.r, dur: 0.7, col: '#8e3fd0', col2: '#c6ff8a' }); };
SK.sin_gluttony = (a, q, ang) => { add({ k: 'fangs', x: a.x, y: a.y, ang, arc: q.arc, r: q.r, dur: 0.5, col: '#6a8a2a', col2: '#9ae04a' }); };
SK.sin_wrath = (a, q) => {
  const r = q.r, x = a.x, y = a.y;
  ring(x, y, r, '#ff7a1a', { dur: 0.5, spk: 14, spkL: 12, col2: '#ffd24a', w: 3 }); add({ k: 'pillar', x, y, r: r * 0.85, n: 10, h: 26, dur: 0.55, col: '#e0390f', col2: '#ffb347' });
  sheet('boom_fire', x, y + 16, { scale: sc('boom_fire', r, 48), speed: 1.7 }); decal(x, y, r, 'scorch', 3, 0.05);
  FX.spawn(x, y, '#c0191a', 8, 90, 0.6, 'blood'); FX.spawn(x, y, '#ff8a3d', 14, 120, 0.8, 'ember');
};
SK.sin_sloth = (a, q) => {
  const gx = a.x, gy = a.y, r = q.r, d = q.delay;
  decal(gx, gy, r, 'shadow', d, 0);
  later(d, () => { sheet('slam', gx, gy + 8, { scale: sc('slam', r, 46) * 1.1, speed: 1.0 }); ring(gx, gy, r * 1.1, '#9fb4c8', { dur: 0.7, spk: 12, spkL: 7, col2: '#6a7c8c', w: 3 }); ring(gx, gy, r * 0.6, '#cfe0f0', { dur: 0.9, al: 0.5 }); decal(gx, gy, r, 'crack', 3, 0); FX.spawn(gx, gy, '#9aa6b4', 14, 70, 1.0, 'dust'); });
};

// generic fallback by kind (monster/merc skills, anything without a bespoke entry)
FX.cast = function (a, id, q, ang, info) {
  info = info || {}; if (!q0() || !a) return;
  const f = SK[id];
  try { if (f) f(a, q, ang, info); else if (q.kind === 'ground' || q.kind === 'buff' || q.kind === 'nova') FX.skill(a, q.kind, q.ele || 'phys', info.gx != null ? info.gx : a.x, info.gy != null ? info.gy : a.y, ang, q.r || 30, id); }
  catch (er) { /* visual only */ }
};

// per-hit extras, keyed by the skill that landed the hit
FX.skillHit = function (att, tgt, ele, crit, sk) {
  if (!q0() || !att) return; const pl = att.kind === 'player' || att.kind === 'merc';
  if (sk === 'sin_lust') add({ k: 'orbs', n: 4, x0: tgt.x, y0: tgt.y - 4, a: att, dur: 0.55, col: '#ff3d6e' });
  else if (sk === 'sin_envy') { sheet('sigil', tgt.x, tgt.y + 14, { scale: SCALE.sigil, speed: 1.6 }); }
  else if (sk === 'sin_gluttony') { FX.spawn(tgt.x, tgt.y, '#9ae04a', 6, 70, 0.5, 'blood'); }
  else if (sk === 'sin_greed') { sheet('coin', tgt.x, tgt.y - 2, { scale: 0.35, speed: 2.2 }); FX.spawn(tgt.x, tgt.y, '#ffd23f', 6, 100, 0.6, 'spark'); }
  else if (sk === 'frost_nova') { FX.spawn(tgt.x, tgt.y, '#bfefff', 5, 70, 0.5, 'shard'); }
  else if (sk === 'cleave') { FX.spawn(tgt.x, tgt.y, '#fff', 3, 80, 0.2, 'spark'); }
};

// projectile explosion (fireball etc.); falls back to the generic nova burst
FX.explode = function (p) {
  const sk = p.o && p.o.sk, ele = (p.o && p.o.ele) || 'fire';
  if (sk === 'fireball') { const r = p.explode; sheet('boom_fire', p.x, p.y + 12, { scale: sc('boom_fire', r, 26) * 0.9, speed: 1.9 }); ring(p.x, p.y, r, '#ffb347', { dur: 0.35, spk: 8, spkL: 7, col2: '#ffd24a', w: 2 }); decal(p.x, p.y, r * 0.8, 'scorch', 2.2, 0); FX.spawn(p.x, p.y, '#ff8a3d', 12, 110, 0.7, 'ember'); }
  else FX.skill(p.own, 'nova', ele, p.x, p.y, 0, p.explode);
};

// custom projectile art for player skills (arrows, element orbs); returns true when it drew the projectile
const SHEETP = { fire: 'proj_fire', ice: 'proj_ice', lightning: 'proj_elec', dark: 'proj_arc', light: 'proj_arc', poison: 'proj_arc' };
FX.drawProjSk = function (ctx, q, T) {
  const sk = q.o && q.o.sk; if (!sk || q.team !== 0) return false;
  const x = R(q.x), y = R(q.y), an = q.ang;
  if (sk === 'power_shot' || sk === 'multishot') {
    const big = sk === 'power_shot'; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const len = big ? 26 : 16; for (let i = 1; i < len; i++) { ctx.globalAlpha = (1 - i / len) * (big ? 0.7 : 0.5); ctx.fillStyle = big ? '#ffe9a0' : '#8fd070'; dot(ctx, x - cos(an) * i * 1.3, y - sin(an) * i * 1.3, big ? 3 - Math.floor(i / 10) : 1); }
    ctx.restore(); ctx.save(); ctx.translate(x, y); ctx.rotate(an);
    ctx.fillStyle = '#6a4a22'; ctx.fillRect(-8, 0, 9, 1); ctx.fillStyle = big ? '#fff' : '#d8dde2'; ctx.fillRect(1, -1, big ? 5 : 3, 3); ctx.fillRect(big ? 6 : 4, 0, 2, 1);
    ctx.fillStyle = big ? '#ffd23f' : '#9be07a'; ctx.fillRect(-9, -1, 3, 1); ctx.fillRect(-9, 1, 3, 1); ctx.restore();
    if (big && q.o) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * sin(T * 30); ctx.fillStyle = '#ffe9a0'; dot(ctx, x + cos(an) * 5, y + sin(an) * 5, 4); ctx.restore(); }
    return true;
  }
  if (sk === 'sin_greed') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 1; i < 8; i++) { ctx.globalAlpha = 0.6 - i * 0.07; ctx.fillStyle = '#ffd23f'; dot(ctx, x - cos(an) * i * 2 + sin(T * 20 + i) * 1, y - sin(an) * i * 2, 3 - (i > 4 ? 1 : 0)); } ctx.restore(); const f = Math.floor(T * 14) % 4; ctx.fillStyle = '#7a5a08'; ctx.fillRect(x - 4, y - 5, 8, 10); const w = [8, 5, 2, 5][f]; ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - w / 2, y - 4, w, 8); ctx.fillStyle = '#fff6b0'; ctx.fillRect(x - w / 2, y - 4, Math.max(1, w / 3), 3); return true; }
  const nm = SHEETP[(q.o && q.o.ele) || ''], m = nm && SB.FXMAN && SB.FXMAN[nm], im = nm && FX.imgs && FX.imgs[nm];
  if (m && im && im.complete && im.naturalWidth) {
    const fr = Math.floor(T * m.fps) % m.n, s = nm === 'proj_elec' || nm === 'proj_arc' ? 0.38 : 0.34, sx = (fr % m.cols) * m.w, sy = Math.floor(fr / m.cols) * m.h;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); if (nm === 'proj_fire' || nm === 'proj_ice') ctx.rotate(an); ctx.drawImage(im, sx, sy, m.w, m.h, -m.px * s, -m.py * s, m.w * s, m.h * s); ctx.restore(); return true;
  }
  return false;
};
const _dp = FX.drawProj; FX.drawProj = function (ctx, q, T) { if (FX.drawProjSk(ctx, q, T)) return; _dp(ctx, q, T); };
FX._sk = { SK, DRAW, L, add, later, ring, decal, sheet, sc, dot, spike, ec, SCALE, arrowFall }; // exported for skillfx2.js
})();
