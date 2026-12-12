/* SINBOUND skill VFX, part 2: every skill added by data_skills.js (3 classes x 22) plus persistent effects of the combat.js executors (G.sk).
   Everything here is visual only. Proportions: player ~27px tall, tile 16px; effects that are attached to a body scale to it,
   ground effects use the skill's true radius, projectiles are 12-16px. Hooks: FX.cast / FX.skillHit / FX.explode / FX.drawProjSk /
   FX.drawSkill / FX.aura / FX.drawMin / FX.reset / FX.V (events fired from combat.js through V(name, ...)). */
(function () {
'use strict';
const SB = window.SB, FX = SB.FX, G = SB.G, D = SB.DATA, C = SB.Combat, K = FX && FX._sk;
if (!FX || !K) return;
const { SK, DRAW, add, later, ring, decal, sc, dot, spike, ec } = K;
const TAU = Math.PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot, R = Math.round, rnd = Math.random;
const q0 = () => FX.q && FX.q();
const SK2 = {}, V = {}, PA = {}, HIT = {};
let TT = 0; // own clock (advances with FX.update, so it follows the game clock / virtual clock)
const hsh = (i, j) => { const s = Math.sin(i * 12.9898 + (j || 0) * 78.233) * 43758.5453; return s - Math.floor(s); };
const S = (n, x, y, o) => FX.sheet('s_' + n, x, y, o);          // new baked sheets (assets/fx/s_*.png)
const foot = a => a.y + 6;                                        // feet of a 27px player/merc sprite
const CLS = { swordsman: '#ffd9a0', archer: '#b5e88a', mage: '#9fc2ff', priest: '#fff0b0', assassin: '#c9a0ff', monk: '#ffc880' };
const clsCol = a => CLS[a && a.cls] || '#ffe9a0';
const imgOf = n => FX.imgs && FX.imgs[n] && FX.imgs[n].complete && FX.imgs[n].naturalWidth ? FX.imgs[n] : null;
// draw one frame of a sheet directly (for persistent, per-frame effects); t in seconds, o: {scale, rot, alpha, add, loopFrom, loopTo, sy}
function dsheet(ctx, name, x, y, t, o) {
  o = o || {}; const m = SB.FXMAN && SB.FXMAN[name], im = imgOf(name); if (!m || !im) return false;
  let fr = Math.floor(t * m.fps); if (o.loopTo) { const a = o.loopFrom || 0, b = o.loopTo; fr = fr < b ? fr : a + (fr - a) % (b - a); } else if (m.loop) fr %= m.n; fr = Math.min(m.n - 1, Math.max(0, fr));
  const sx = (fr % m.cols) * m.w, sy = Math.floor(fr / m.cols) * m.h, s = o.scale || 1;
  ctx.save(); if (o.add !== false) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = o.alpha == null ? 1 : o.alpha; ctx.translate(R(x), R(y)); if (o.rot) ctx.rotate(o.rot); if (o.sqy) ctx.scale(1, o.sqy);
  ctx.drawImage(im, sx, sy, m.w, m.h, -m.px * s, -m.py * s, m.w * s, m.h * s); ctx.restore(); return true;
}
const dashRing = (c, x, y, r, col, al, sq, dash) => { c.save(); c.globalAlpha = al; c.strokeStyle = col; c.lineWidth = 1; c.setLineDash(dash || [3, 3]); c.beginPath(); c.ellipse(R(x), R(y), r, r * (sq || 0.85), 0, 0, TAU); c.stroke(); c.restore(); };
const fillEll = (c, x, y, r, col, al, sq) => { c.save(); c.globalAlpha = al; c.fillStyle = col; c.beginPath(); c.ellipse(R(x), R(y), r, r * (sq || 0.85), 0, 0, TAU); c.fill(); c.restore(); };
const sprites = (c, f) => { c.save(); f(); c.restore(); };
const foes = (a, x, y, r) => G.ents.filter(e => !e.dead && e.team !== a.team && !e.nohit && hyp(e.x - x, e.y - y) <= r + e.r);

/* ================= new procedural kinds (managed by skillfx.js's list L) ================= */
// crescent slash that sweeps across an arc around its owner: x,y,ang,r,arc(deg),col,col2,w
DRAW.arc = (c, e, u) => {
  const half = e.arc * Math.PI / 360, head = -half + (half * 2) * Math.min(1, Math.pow(Math.min(1, u / 0.5), 0.6)), fade = u < 0.5 ? 1 : Math.max(0, 1 - (u - 0.5) / 0.5), w = e.w || 3;
  const N = Math.max(10, R(e.r * e.arc / 40));
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i <= N; i++) {
    const th = -half + (i / N) * half * 2; if (th > head) break; const tail = (head - th) / (half * 2 + 0.01), a = e.ang + th * (e.flip ? -1 : 1) + (e.tilt || 0);
    const k = Math.max(0, 1 - tail * 1.6) * fade; if (k <= 0.02) continue; const rr = e.r * (0.82 + 0.18 * (1 - tail)) - pass * 2, ww = Math.max(1, R(w * k * (pass ? 0.5 : 1)));
    c.globalAlpha = k * (pass ? 1 : 0.85); c.fillStyle = pass ? '#fff' : e.col; dot(c, e.x + cos(a) * rr, e.y + sin(a) * rr, ww);
  }
};
DRAW.line = (c, e, u) => {
  const dx = e.x2 - e.x1, dy = e.y2 - e.y1, L = hyp(dx, dy) || 1, n = Math.ceil(L / 2), fade = Math.max(0, 1 - u), pw = (e.w || 3) * (e.grow ? (1 - u * 0.5) : fade) + 0.5;
  for (let i = 0; i <= n; i++) { const t = i / n, x = e.x1 + dx * t, y = e.y1 + dy * t; c.globalAlpha = fade * (e.flick ? 0.75 + 0.25 * sin(TT * 60 + i) : 1); c.fillStyle = e.col; dot(c, x, y, R(pw)); if (pw > 1.6) { c.fillStyle = e.col2 || '#fff'; dot(c, x, y, Math.max(1, R(pw * 0.4))); } }
};
// rotating rune circle at the caster's feet while casting: r 14-20px
DRAW.castc = (c, e, u) => {
  const a = e.follow; if (!a || a.dead) { e.t = e.dur + 1; return; }
  const fx = a.x, fy = foot(a) - 1, r = e.r * (0.55 + 0.45 * Math.min(1, u * 3)), al = Math.min(1, u * 4) * Math.min(1, (1 - u) * 5);
  c.globalAlpha = al * 0.9; c.fillStyle = e.col; const N = 22;
  for (let i = 0; i < N; i++) { if (i % 3 === 2) continue; const th = i / N * TAU + e.t * 2.4; dot(c, fx + cos(th) * r, fy + sin(th) * r * 0.45, 1); }
  c.fillStyle = e.col2 || '#fff'; for (let i = 0; i < 4; i++) { const th = i / 4 * TAU - e.t * 3.2; dot(c, fx + cos(th) * r * 0.62, fy + sin(th) * r * 0.62 * 0.45, 1); }
  c.globalAlpha = al * 0.18; c.fillStyle = e.col; c.beginPath(); c.ellipse(fx, fy, r, r * 0.45, 0, 0, TAU); c.fill();
};
// ice spike rising out of the ground
DRAW.icesp = (c, e, u) => {
  const g = Math.min(1, u / 0.25), fade = u > 0.7 ? 1 - (u - 0.7) / 0.3 : 1, h = e.h * (1 - Math.pow(1 - g, 3));
  const sp = [[0, 1, 0.45], [-4, 0.62, 0.3], [4, 0.7, 0.3], [-7, 0.35, 0.22], [7, 0.4, 0.22]];
  for (const [ox, hs, ws] of sp) {
    const hh = h * hs, bw = Math.max(2, e.h * ws * 0.45);
    for (let y = 0; y < hh; y += 1) { const w = Math.max(1, R(bw * (1 - y / hh))); c.globalAlpha = fade; c.fillStyle = y > hh * 0.7 ? '#fff' : (y > hh * 0.35 ? '#bfefff' : '#6fc4ee'); c.fillRect(R(e.x + ox - w / 2), R(e.y - y), w, 1); }
    c.globalAlpha = fade; c.fillStyle = '#2d78b0'; c.fillRect(R(e.x + ox - bw / 2), R(e.y), R(bw), 1);
  }
};
DRAW.shock = (c, e, u) => { // flat expanding ellipse ring on the floor with dust ticks (ground pulses, stomp...)
  const r = e.r * (1 - Math.pow(1 - u, 2.2)), al = Math.max(0, 1 - u) * (e.al || 1), N = Math.max(24, R(r * 1.4));
  c.globalAlpha = al; c.fillStyle = e.col; for (let i = 0; i < N; i++) { const th = i / N * TAU; dot(c, e.x + cos(th) * r, e.y + sin(th) * r * 0.82, e.w || 2); }
  c.fillStyle = e.col2 || '#fff'; c.globalAlpha = al * 0.8; for (let i = 0; i < N; i += 3) { const th = i / N * TAU; dot(c, e.x + cos(th) * (r - 2), e.y + sin(th) * (r - 2) * 0.82, 1); }
};
DRAW.flare = (c, e, u) => { // starburst flash at a point
  const r = e.r * (u < 0.2 ? u / 0.2 : 1 - (u - 0.2) / 0.8), al = Math.max(0, 1 - u); c.globalAlpha = al; c.fillStyle = e.col;
  for (let i = 0; i < (e.n || 8); i++) { const th = i / (e.n || 8) * TAU + (e.rot || 0); spike(c, e.x, e.y, th, r * (i % 2 ? 0.55 : 1), 3); }
  c.fillStyle = '#fff'; dot(c, e.x, e.y, Math.max(2, R(r * 0.35)));
};
DRAW.ghostwolf = (c, e, u) => { drawWolf(c, e.x + e.dx * u, e.y + e.dy * u, e.ang, TT * 14 + e.ph, 0.5 * (1 - u), e.col); };

/* ================= minions (G.sk.mins) ================= */
function drawWolf(c, x, y, ang, ph, al, col) { // spirit wolf: ~18px long, 12px tall (0.45 player height), faces `ang`
  const fl = cos(ang) < 0 ? -1 : 1, leg = Math.sin(ph) * 2.2, body = col || '#9fd8ff', dark = '#3a6a9a';
  c.save(); c.translate(R(x), R(y)); c.scale(fl, 1); c.globalAlpha = al;
  c.fillStyle = 'rgba(0,0,0,.28)'; c.fillRect(-7, 3, 15, 2);
  c.fillStyle = dark; c.fillRect(-6, -2 + R(leg * 0.3), 3, 5); c.fillRect(2, -2 - R(leg * 0.3), 3, 5); c.fillRect(-3 + R(leg), 1, 2, 4); c.fillRect(5 - R(leg), 1, 2, 4);
  c.fillStyle = body; c.fillRect(-7, -5, 13, 6); c.fillRect(5, -8, 5, 5); c.fillRect(9, -6, 3, 2); // body, head, snout
  c.fillRect(-9, -6, 3, 2); c.fillRect(-10, -7, 2, 2); // tail
  c.fillStyle = '#e8f6ff'; c.fillRect(6, -9, 1, 2); c.fillRect(8, -9, 1, 2); c.fillRect(-5, -5, 8, 1);
  c.fillStyle = '#ffeb7a'; c.fillRect(8, -7, 1, 1);
  c.restore();
}
FX.drawMin = function (ctx, m, T) {
  if (!m || m.dead) return; const x = R(m.x), y = R(m.y), ph = T * 14, fadeIn = Math.min(1, m.t / 0.25), fadeOut = Math.min(1, (m.dur - m.t) / 0.4);
  ctx.save(); ctx.globalAlpha = Math.max(0, fadeIn * fadeOut);
  if (m.type === 'wolf') {
    ctx.globalAlpha *= 0.95; drawWolf(ctx, x, y + 5, m.face || 0, m.moving > 0 ? ph : 0, ctx.globalAlpha);
    if (m.bite > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff'; const fx = cos(m.face || 0) * 12; dot(ctx, x + fx, y - 1, 3); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.3; ctx.fillStyle = '#9fd8ff'; ctx.beginPath(); ctx.ellipse(x, y + 1, 9, 6, 0, 0, TAU); ctx.fill();
  } else if (m.type === 'turret') { // wooden crossbow post, 17px tall
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 6, y + 4, 12, 3);
    ctx.fillStyle = '#4a3216'; ctx.fillRect(x - 5, y + 1, 10, 4); ctx.fillStyle = '#6a4a22'; ctx.fillRect(x - 2, y - 8, 4, 10); ctx.fillStyle = '#8a6a38'; ctx.fillRect(x - 3, y - 11, 6, 4);
    const a = m.face || 0, fire = m.fire > 0; ctx.translate(x, y - 8); ctx.rotate(a); ctx.fillStyle = '#c9b070'; ctx.fillRect(-1, -4, 2, 8); ctx.fillStyle = '#2a1c0c'; ctx.fillRect(-2, -3, 1, 6); ctx.fillStyle = '#d8d0b8'; ctx.fillRect(0, 0, fire ? 9 : 7, 1);
    if (fire) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffe9a0'; ctx.fillRect(8, -1, 3, 3); }
  } else if (m.type === 'decoy') { // straw training dummy with painted target, 22px tall
    const hit = Math.max(0, 1 - (m.t % 0.5) / 0.1) * 0.0;
    ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 6, y + 4, 12, 3); ctx.fillStyle = '#5a3c1a'; ctx.fillRect(x - 1, y - 6, 2, 12); ctx.fillRect(x - 8, y - 9, 16, 2);
    ctx.fillStyle = '#c9a85a'; ctx.fillRect(x - 5, y - 8, 10, 13); ctx.fillStyle = '#e0c47a'; ctx.fillRect(x - 5, y - 8, 10, 2); ctx.fillStyle = '#c9a85a'; ctx.fillRect(x - 4, y - 16, 8, 8); ctx.fillStyle = '#a8442a'; ctx.fillRect(x - 3, y - 6, 6, 6); ctx.fillStyle = '#f0e0b0'; ctx.fillRect(x - 2, y - 5, 4, 4); ctx.fillStyle = '#a8442a'; ctx.fillRect(x - 1, y - 4, 2, 2);
    if (m.t > m.dur - 0.9 && Math.floor(T * 14) % 2) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ff6a3a'; ctx.fillRect(x - 5, y - 16, 10, 21); }
  } else if (m.type === 'clone') { // translucent copy of the caster
    const a = m.a, SP = SB.Sprites, key = 'player_' + (a.cls || 'mage'); ctx.globalAlpha *= 0.62;
    if (SP && SP.info && SP.info(key)) { const fire = m.fire > 0; SP.draw(ctx, key, fire ? 'cast' : 'idle', fire ? 0.1 : T + (m.t || 0), m.x, y + 5, cos(m.face || 0) < 0, null, undefined); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.55; ctx.fillStyle = '#b79cff'; ctx.fillRect(x - 6, y - 20, 12, 25);
  }
  ctx.restore();
};

/* ================= status markers & actor flags, drawn by game.js through FX.aura (after the sprite) ================= */
const _aura = FX.aura;
FX.aura = function (ctx, e, T) {
  _aura.call(FX, ctx, e, T); if (!q0() || e.dead) return;
  const f = e.sk, st = e.status, isP = e.kind === 'player' || e.kind === 'merc' || e.kind === 'bot', h = isP ? 27 : Math.max(16, e.r * 2.3), cx = e.x, cy = e.y - (isP ? 7 : 0);
  if (f) {
    if (f.guard) { // steel tower shield held in front of the body
      const a = e.face || 0, rr = 11; ctx.save(); ctx.translate(R(cx + cos(a) * rr), R(cy + sin(a) * rr)); ctx.rotate(a); const al = Math.min(1, f.guard.t * 3);
      ctx.globalAlpha = al; ctx.fillStyle = '#8a98a8'; ctx.fillRect(-2, -8, 4, 16); ctx.fillStyle = '#c8d4e0'; ctx.fillRect(-1, -7, 2, 14); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-2, -8, 4, 1); ctx.fillRect(-2, 7, 4, 1); ctx.fillRect(0, -2, 1, 4);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * (0.18 + 0.1 * sin(T * 8)); ctx.fillStyle = '#cfe8ff'; ctx.fillRect(-4, -9, 8, 18); ctx.restore();
    }
    if (f.thorns) { ctx.save(); ctx.globalAlpha = Math.min(1, f.thorns.t * 2); for (let i = 0; i < 9; i++) { const th = i / 9 * TAU + T * 0.4, x = cx + cos(th) * 10, y = cy + 3 + sin(th) * 6; ctx.fillStyle = i % 2 ? '#5a8a2a' : '#3a5a18'; spike(ctx, x, y, th, 4 + (i % 3), 2); ctx.fillStyle = '#c8f08a'; dot(ctx, x + cos(th) * 4, y + sin(th) * 4, 1); } ctx.restore(); }
    if (f.counter) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const k = 0.5 + 0.5 * sin(T * 12); ctx.globalAlpha = 0.5 + 0.3 * k; ctx.fillStyle = '#ffe9a8'; const a = e.face || 0, x = cx + cos(a) * 10, y = cy + sin(a) * 10 - 1; ctx.fillRect(R(x) - 1, R(y) - 5, 2, 10); ctx.fillRect(R(x) - 4, R(y) - 1, 8, 2); ctx.globalAlpha = 0.25; dashRing(ctx, cx, cy + 4, 14, '#ffe9a8', 0.5, 0.8); ctx.restore(); }
    if (f.stealth) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + 0.15 * sin(T * 5); ctx.fillStyle = '#6a5acd'; for (let i = 0; i < 6; i++) dot(ctx, cx + (hsh(i, 1) - 0.5) * 12 + sin(T * 3 + i) * 2, cy - 12 + ((T * 12 + i * 5) % 22), 2); ctx.restore(); }
    if (f.avatar) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const k = 0.5 + 0.5 * sin(T * 7); ctx.globalAlpha = 0.5 + 0.25 * k; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(R(cx), R(cy + 11), 15 + k * 2, 6, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.ellipse(R(cx), R(cy) - 2, 11, 16, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    if (f.bar && e.barrier > 0) { const fr = Math.min(1, e.barrier / Math.max(1, f.bar.max)); dsheet(ctx, 's_shield', cx, cy + 14, T, { scale: 1.0, alpha: 0.45 + 0.5 * fr, loopTo: 36 }); }
  }
  if (st) {
    if (st.mark) { ctx.save(); const x = R(e.x), y = R(e.y - h - 3), k = 0.5 + 0.5 * sin(T * 8); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ff4d4d'; ctx.fillRect(x - 8, y, 4, 1); ctx.fillRect(x + 4, y, 4, 1); ctx.fillRect(x, y - 8, 1, 4); ctx.fillRect(x, y + 4, 1, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 1, 1); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 * k; ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); ctx.restore(); }
    if (st.bleed) { ctx.save(); ctx.fillStyle = '#c0191a'; for (let i = 0; i < 3; i++) { const ph = (T * 1.8 + i / 3) % 1; ctx.globalAlpha = 1 - ph; dot(ctx, e.x - 3 + i * 3, e.y - h * 0.4 + ph * h * 0.7, 2); } ctx.restore(); }
    if (st.root) { ctx.save(); ctx.fillStyle = '#4a7a2a'; ctx.globalAlpha = 0.95; for (let i = 0; i < 6; i++) { const th = i / 6 * TAU + 0.5, x = e.x + cos(th) * (e.r + 1), y = e.y + e.r * 0.8 + sin(th) * 3; ctx.fillRect(R(x), R(y) - 5, 1, 6); ctx.fillStyle = '#7acc4a'; ctx.fillRect(R(x), R(y) - 6, 1, 2); ctx.fillStyle = '#4a7a2a'; } ctx.restore(); }
  }
  if (e.taunted && e.kind !== 'boss') { ctx.save(); const x = R(e.x), y = R(e.y - h - 2 + sin(T * 10)); ctx.fillStyle = '#ff3a2a'; ctx.fillRect(x - 1, y - 7, 3, 5); ctx.fillRect(x - 1, y - 1, 3, 2); ctx.fillStyle = '#fff'; ctx.fillRect(x, y - 6, 1, 3); ctx.restore(); }
};

/* ================= persistent effects of G.sk (zones, channels, orbs, waves ...) ================= */
const PZ = {}, PCH = {};
const rim = (c, z, col, al) => { const k = Math.min(1, z.t * 3) * Math.min(1, (z.dur - z.t) * 2.5); dashRing(c, z.x, z.y, z.r, col, al * k, 0.85); };
PZ.banner = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 4) * Math.min(1, (z.dur - z.t) * 2); if (layer === 'floor') { fillEll(c, z.x, z.y, z.r, '#ffd23f', 0.07 * k, 0.85); rim(c, z, '#ffd23f', 0.5); return; }
  const x = R(z.x), y = R(z.y + 3); c.save(); c.globalAlpha = k; c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 3, y, 7, 2); c.fillStyle = '#5a3c1a'; c.fillRect(x, y - 24, 2, 25); c.fillStyle = '#ffd23f'; c.fillRect(x - 1, y - 25, 4, 2);
  for (let i = 0; i < 12; i++) { const wv = R(sin(T * 5 + i * 0.5) * (1 + i * 0.12)); c.fillStyle = i % 4 < 2 ? '#c82a2a' : '#e8483a'; c.fillRect(x + 2 + i, y - 22 + wv, 1, 9 - (i > 8 ? i - 8 : 0)); } c.fillStyle = '#ffd23f'; c.fillRect(x + 4, y - 19, 3, 3); c.restore();
};
PZ.cloud = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 3) * Math.min(1, (z.dur - z.t) * 1.6); if (layer === 'floor') { fillEll(c, z.x, z.y, z.r, '#7bd64a', 0.12 * k, 0.8); dsheet(c, 's_poison_cloud', z.x, z.y + 8, T, { scale: z.r * 2 / 104, alpha: 0.75 * k, add: true }); rim(c, z, '#a8ee6a', 0.4); return; }
  c.save(); c.fillStyle = '#b6f080'; for (let i = 0; i < 7; i++) { const ph = (T * 0.6 + hsh(i, 3)) % 1, th = hsh(i, 5) * TAU, d = hsh(i, 7) * z.r * 0.8; c.globalAlpha = k * (1 - ph) * 0.8; dot(c, z.x + cos(th) * d, z.y + sin(th) * d * 0.8 - ph * 12, 2 + (i % 2)); } c.restore();
};
PZ.firepool = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 4) * Math.min(1, (z.dur - z.t) * 1.5); if (layer === 'floor') { fillEll(c, z.x, z.y, z.r, '#ff5a1a', 0.2 * k, 0.8); fillEll(c, z.x, z.y, z.r * 0.6, '#ffb347', 0.12 * k, 0.8); rim(c, z, '#ff8a3d', 0.55); return; }
  c.save(); c.globalCompositeOperation = 'lighter'; const N = Math.round(z.r * 0.7); for (let i = 0; i < N; i++) { const th = hsh(i, 1) * TAU, d = Math.sqrt(hsh(i, 2)) * z.r * 0.92, x = z.x + cos(th) * d, y = z.y + sin(th) * d * 0.8, hh = (3 + hsh(i, 3) * 6) * (0.6 + 0.4 * sin(T * 12 + i * 2)) * k; c.globalAlpha = 0.85 * k; c.fillStyle = '#d8300a'; c.fillRect(R(x) - 1, R(y - hh), 3, R(hh)); c.fillStyle = '#ffa030'; c.fillRect(R(x), R(y - hh * 0.8), 1, R(hh * 0.8)); } c.restore();
};
PZ.smoke = (c, z, layer, T) => {
  if (layer !== 'top') return; const k = Math.min(1, z.t * 5) * Math.min(1, (z.dur - z.t) * 1.2); c.save();
  for (let i = 0; i < 16; i++) { const th = hsh(i, 1) * TAU + T * 0.3, d = Math.sqrt(hsh(i, 2)) * z.r * 0.85, x = z.x + cos(th) * d, y = z.y + sin(th) * d * 0.7 - 4 - (T * 6 + i) % 6, rr = 4 + hsh(i, 4) * 4; c.globalAlpha = 0.5 * k; c.fillStyle = i % 3 ? '#4a4660' : '#7a7690'; c.beginPath(); c.ellipse(R(x), R(y), rr, rr * 0.8, 0, 0, TAU); c.fill(); }
  c.restore(); rim(c, z, '#8a86a8', 0.4);
};
PZ.frostpatch = (c, z, layer) => { if (layer !== 'floor') return; const u = Math.min(1, z.t / z.dur); DRAW.decal(c, { kind: 'frost', x: z.x, y: z.y, r: z.r, t: z.t }, u * 0.8); };
PZ.wall = (c, z, layer, T) => {
  if (layer !== 'top') return; const k = Math.min(1, z.t * 5) * Math.min(1, (z.dur - z.t) * 2), n = Math.ceil(hyp(z.x2 - z.x1, z.y2 - z.y1) / 4);
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i <= n; i++) { const t = i / n, x = z.x1 + (z.x2 - z.x1) * t, y = z.y1 + (z.y2 - z.y1) * t, hh = (12 + hsh(i, 1) * 8) * (0.65 + 0.35 * sin(T * 13 + i * 1.7)) * k, w = 5 - (i % 2);
    c.globalAlpha = 0.9; c.fillStyle = '#c0300a'; c.fillRect(R(x - w / 2), R(y - hh), w, R(hh)); c.fillStyle = '#ff8a1a'; c.fillRect(R(x - w / 2) + 1, R(y - hh * 0.8), w - 2, R(hh * 0.8)); c.fillStyle = '#ffe070'; c.fillRect(R(x), R(y - hh * 0.5), 1, R(hh * 0.5)); }
  c.globalAlpha = 0.12 * k; c.strokeStyle = '#ff8a3d'; c.lineWidth = z.hw * 2; c.beginPath(); c.moveTo(z.x1, z.y1); c.lineTo(z.x2, z.y2); c.stroke(); c.restore();
};
PZ.storm = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 3) * Math.min(1, (z.dur - z.t) * 2); if (layer === 'floor') { rim(c, z, '#9fc2ff', 0.55); fillEll(c, z.x, z.y, z.r, '#3a4a8a', 0.12 * k, 0.85); return; }
  c.save(); const cy = z.y - 40; for (let i = 0; i < 12; i++) { const th = i / 12 * TAU + T * 0.4, x = z.x + cos(th) * z.r * 0.62, y = cy + sin(th) * 6 + (i % 3) * 2, rr = 8 + hsh(i, 1) * 5; c.globalAlpha = 0.85 * k; c.fillStyle = i % 2 ? '#2a2f48' : '#3c4468'; c.beginPath(); c.ellipse(R(x), R(y), rr, rr * 0.7, 0, 0, TAU); c.fill(); }
  c.globalCompositeOperation = 'lighter'; if (Math.floor(T * 9) % 3 === 0) { c.globalAlpha = 0.5 * k; c.fillStyle = '#dfe8ff'; for (let i = 0; i < 4; i++) dot(c, z.x + (hsh(i, 9) - 0.5) * z.r, cy + 2, 4); } c.restore();
};
PZ.grav = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 3) * Math.min(1, (z.dur - z.t) * 3); if (layer === 'floor') { rim(c, z, '#b06cff', 0.55); fillEll(c, z.x, z.y, z.r * 0.8, '#2a0a4a', 0.28 * k, 0.8); return; }
  dsheet(c, 's_blackhole', z.x, z.y + 6, T, { scale: Math.max(0.3, z.r * 2 / 92 * 0.95), alpha: k, add: false });
  c.save(); c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 26; i++) { const ph = (T * 0.9 + hsh(i, 1)) % 1, d = z.r * (1 - ph), th = hsh(i, 2) * TAU + ph * 3.2; c.globalAlpha = k * ph; c.fillStyle = i % 3 ? '#c89cff' : '#fff'; dot(c, z.x + cos(th) * d, z.y + sin(th) * d * 0.8, 1 + (ph > 0.6 ? 1 : 0)); } c.restore();
};
PZ.chrono = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 3) * Math.min(1, (z.dur - z.t) * 3); if (layer === 'floor') { fillEll(c, z.x, z.y, z.r, '#6a4ac8', 0.1 * k, 0.8); dsheet(c, 's_timestop', z.x, z.y + 2, T, { scale: z.r * 2 / 98, alpha: 0.65 * k, loopFrom: 14, loopTo: 40, sqy: 0.8, add: true }); rim(c, z, '#c0a8ff', 0.6); return; }
  c.save(); c.globalAlpha = k * 0.8; c.fillStyle = '#e8dcff'; for (let i = 0; i < 8; i++) { const ph = (T * 0.25 + i / 8) % 1, th = i / 8 * TAU; dot(c, z.x + cos(th) * z.r * 0.9, z.y + sin(th) * z.r * 0.72 - ph * 4, 1); } c.restore();
};
PZ.aura = (c, z, layer, T) => {
  const k = Math.min(1, z.t * 3) * Math.min(1, (z.dur - z.t) * 3), a = z.a, x = a.x, y = a.y + 3; if (layer === 'floor') { fillEll(c, x, y, z.r, '#9fe0ff', 0.1 * k, 0.85); rim(c, z, '#bff0ff', 0.6); return; }
  c.save(); c.globalAlpha = 0.9 * k; for (let i = 0; i < 6; i++) { const th = i / 6 * TAU + T * 0.9, px = x + cos(th) * z.r * 0.92, py = y + sin(th) * z.r * 0.78; c.fillStyle = '#bff0ff'; c.fillRect(R(px) - 1, R(py) - 3, 3, 7); c.fillStyle = '#fff'; c.fillRect(R(px), R(py) - 2, 1, 5); c.fillStyle = '#5ab4e8'; c.fillRect(R(px) - 2, R(py), 5, 1); }
  c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 12; i++) { const ph = (T * 0.5 + hsh(i, 1)) % 1, th = hsh(i, 2) * TAU, d = hsh(i, 3) * z.r; c.globalAlpha = k * (1 - ph) * 0.8; c.fillStyle = '#fff'; dot(c, x + cos(th) * d, y + sin(th) * d * 0.8 - 8 + ph * 10, 1); } c.restore();
};
PCH.spin = (c, ch, T) => { const a = ch.a, k = Math.min(1, ch.t * 8) * Math.min(1, (ch.dur - ch.t) * 6); c.save(); c.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 2; b++) { const base = ch.t * 15 + b * Math.PI; for (let i = 0; i < 22; i++) { const th = base - i * 0.07, rr = ch.r * 0.92; c.globalAlpha = k * (1 - i / 22) * 0.9; c.fillStyle = i < 4 ? '#fff' : '#9fd8ff'; dot(c, a.x + cos(th) * rr, a.y + 1 + sin(th) * rr * 0.8, i < 8 ? 3 : 2); } } c.restore(); };
PCH.hot = (c, ch, T) => { const a = ch.a, k = Math.min(1, ch.t * 5) * Math.min(1, (ch.dur - ch.t) * 3); c.save(); c.fillStyle = '#7bff9a'; for (let i = 0; i < 5; i++) { const ph = (T * 0.8 + i / 5) % 1, x = a.x + (hsh(i, 1) - 0.5) * 18, y = a.y + 6 - ph * 28; c.globalAlpha = k * (1 - ph); c.fillRect(R(x) - 1, R(y), 3, 1); c.fillRect(R(x), R(y) - 1, 1, 3); } c.restore(); };
PCH.cone = (c, ch, T) => {
  const a = ch.a, an = ch.curAng != null ? ch.curAng : ch.ang, k = Math.min(1, ch.t * 6) * Math.min(1, (ch.dur - ch.t) * 5), half = ch.arc * Math.PI / 360, ox = a.x + cos(an) * 6, oy = a.y - 2 + sin(an) * 6; c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) { const ph = (T * 2.4 + hsh(i, 1)) % 1, th = an + (hsh(i, 2) - 0.5) * 2 * half * (0.25 + 0.75 * ph), d = 6 + ph * (ch.r - 6), x = ox + cos(th) * d, y = oy + sin(th) * d, s = 2 + ph * 3; c.globalAlpha = k * (1 - ph * ph) * 0.9; c.fillStyle = ph < 0.25 ? '#fff6c0' : ph < 0.55 ? '#ffb030' : ph < 0.8 ? '#e0501a' : '#7a2a10'; dot(c, x, y, R(s)); }
  c.globalAlpha = 0.07 * k; c.fillStyle = '#ff7a2a'; c.beginPath(); c.moveTo(ox, oy); c.arc(ox, oy, ch.r, an - half, an + half); c.closePath(); c.fill(); c.restore(); };
PCH.beam = (c, ch, T) => {
  const a = ch.a, an = ch.curAng != null ? ch.curAng : ch.ang, k = Math.min(1, ch.t * 8) * Math.min(1, (ch.dur - ch.t) * 6), ox = a.x + cos(an) * 8, oy = a.y - 3 + sin(an) * 8, ex = ch.ex, ey = ch.ey, n = Math.ceil(hyp(ex - ox, ey - oy) / 2); c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i <= n; i++) { const t = i / n, x = ox + (ex - ox) * t, y = oy + (ey - oy) * t + sin(T * 40 + i * 0.7) * 0.7; c.globalAlpha = k * 0.55; c.fillStyle = '#ff5a1a'; dot(c, x, y, 5); c.globalAlpha = k; c.fillStyle = '#ffd24a'; dot(c, x, y, 3); c.fillStyle = '#fff'; dot(c, x, y, 1); }
  c.globalAlpha = k * 0.8; c.fillStyle = '#ffd24a'; dot(c, ox, oy, 6 + R(sin(T * 30))); c.fillStyle = '#fff'; dot(c, ox, oy, 3);
  const fl = 6 + sin(T * 35) * 1.5; c.globalAlpha = k * 0.9; c.fillStyle = '#ff7a1a'; dot(c, ex, ey, R(fl + 2)); c.fillStyle = '#fff6c0'; dot(c, ex, ey, R(fl * 0.55));
  for (let i = 0; i < 4; i++) { const th = T * 9 + i * 1.57; c.fillStyle = '#ffb030'; dot(c, ex + cos(th) * 7, ey + sin(th) * 5, 2); } c.restore(); };
PCH.siphon = (c, ch, T) => {
  const a = ch.a, t = ch.tgt; if (!t || t.dead) return; const k = Math.min(1, ch.t * 6) * Math.min(1, (ch.dur - ch.t) * 5), x1 = t.x, y1 = t.y - 4, x2 = a.x, y2 = a.y - 6, n = Math.ceil(hyp(x2 - x1, y2 - y1) / 3); c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i <= n; i++) { const u = i / n, wv = sin(u * 9 - T * 14) * 3 * Math.sin(u * Math.PI), x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u + wv; c.globalAlpha = k * 0.5; c.fillStyle = '#7a4ae8'; dot(c, x, y, 2); }
  for (let i = 0; i < 4; i++) { const u = (T * 1.6 + i / 4) % 1, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u + sin(u * 9 - T * 14) * 3 * Math.sin(u * Math.PI); c.globalAlpha = k; c.fillStyle = '#7fc4ff'; dot(c, x, y, 4); c.fillStyle = '#fff'; dot(c, x, y, 2); } c.restore(); };
PCH.prison = (c, ch, T) => { const k = Math.min(1, ch.t * 6), fade = Math.min(1, (ch.dur - ch.t) * 4); for (const e of ch.list) { if (e.dead) continue; const hw = Math.max(8, e.r + 3), hh = Math.max(18, e.r * 2.3) + 4, x = R(e.x), y = R(e.y + e.r * 0.9); c.save(); c.globalAlpha = 0.55 * Math.min(k, fade); c.fillStyle = '#9fdcff'; c.fillRect(x - hw, y - hh * k, hw * 2, R(hh * k)); c.globalAlpha = 0.9 * Math.min(k, fade); c.fillStyle = '#e8fbff'; c.fillRect(x - hw, y - R(hh * k), hw * 2, 1); c.fillRect(x - hw, y - R(hh * k), 1, R(hh * k)); c.fillStyle = '#4a9ad0'; c.fillRect(x + hw - 1, y - R(hh * k), 1, R(hh * k)); c.fillRect(x - hw, y - 1, hw * 2, 1); c.fillStyle = '#fff'; c.fillRect(x - hw + 2, y - R(hh * 0.8 * k), 1, R(hh * 0.4)); c.fillRect(x - hw + 4, y - R(hh * 0.9 * k), 1, 3); c.restore(); } };

const drawG = (ctx, layer) => {
  const s = G.sk; if (!s || s.map !== G.map) return; const T = TT;
  for (const z of s.zones) { const f = PZ[z.k]; if (f) { ctx.save(); try { f(ctx, z, layer, T); } catch (er) { if (SB.dbgFx) console.error('PZ.' + z.k, er); } ctx.restore(); } }
  if (layer === 'floor') {
    for (const t of s.traps) { ctx.save(); const arm = Math.min(1, t.t / t.arm), bl = t.t < t.arm ? Math.floor(t.t * 14) % 2 : Math.floor(T * 1.6) % 2, x = R(t.x), y = R(t.y); ctx.globalAlpha = 0.45 + 0.55 * arm;
      if (t.fx === 'bear') { ctx.fillStyle = '#1b1710'; ctx.beginPath(); ctx.ellipse(x, y + 1, 8, 5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#8a929c'; ctx.beginPath(); ctx.ellipse(x, y, 7, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8ccd2'; for (let i = 0; i < 7; i++) { const th = i / 7 * TAU; ctx.fillRect(R(x + cos(th) * 5), R(y + sin(th) * 2.8) - 1, 1, 2); } ctx.fillStyle = bl ? '#ff5a3a' : '#5a2a1a'; ctx.fillRect(x - 1, y - 1, 3, 2); }
      else if (t.fx === 'fire') { ctx.fillStyle = '#2a1008'; ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = bl ? '#ff9a3a' : '#a8400a'; ctx.beginPath(); ctx.ellipse(x, y, 6, 3.5, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = bl ? '#ffd24a' : '#c0500a'; ctx.fillRect(x - 1, y - 1, 3, 2); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.25; ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.ellipse(x, y, 10, 6, 0, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = '#12303f'; ctx.beginPath(); ctx.ellipse(x, y, 8, 5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = bl ? '#e8fbff' : '#4a9ad0'; ctx.beginPath(); ctx.ellipse(x, y, 6, 3.5, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = bl ? '#fff' : '#7fd0ff'; ctx.fillRect(x, y - 3, 1, 5); ctx.fillRect(x - 2, y - 1, 5, 1); }
      ctx.restore(); }
  } else {
    for (const ch of s.chans) { const f = PCH[ch.k]; if (f) { ctx.save(); try { f(ctx, ch, T); } catch (er) { if (SB.dbgFx) console.error('PCH.' + ch.k, er); } ctx.restore(); } }
    for (const b of s.orbs) { if (!b.pos) continue; const k = Math.min(1, b.t * 4) * Math.min(1, (b.dur - b.t) * 3); ctx.save(); ctx.globalCompositeOperation = 'lighter'; dashRing(ctx, b.a.x, b.a.y - 2, b.orr, '#ff8a3d', 0.1 * k, 0.85); b.pos.forEach((p, kk) => { for (let i = 1; i < 6; i++) { const th = b.ang + kk * TAU / b.n - i * 0.17; ctx.globalAlpha = k * (0.55 - i * 0.09); ctx.fillStyle = '#ff7a1a'; dot(ctx, b.a.x + cos(th) * b.orr, b.a.y + sin(th) * b.orr * 0.85 - 2, 6 - i); } ctx.globalAlpha = k; ctx.fillStyle = '#d8300a'; dot(ctx, p.x, p.y, 9); ctx.fillStyle = '#ff9a2a'; dot(ctx, p.x, p.y, 7); ctx.fillStyle = '#ffe9a0'; dot(ctx, p.x, p.y, 4); ctx.fillStyle = '#fff'; dot(ctx, p.x - 1, p.y - 1, 2); }); ctx.restore(); }
    for (const b of s.balls) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; dashRing(ctx, b.x, b.y, b.r, '#ffe94d', 0.12, 0.85); const fl = Math.floor(T * 18); for (let i = 0; i < 5; i++) { const th = hsh(fl, i) * TAU, l = 6 + hsh(fl, i + 9) * 5; ctx.globalAlpha = 0.9; ctx.fillStyle = i % 2 ? '#fff' : '#ffe94d'; for (let s2 = 3; s2 < l; s2 += 2) dot(ctx, b.x + cos(th) * s2 + (hsh(fl, s2 + i) - 0.5) * 2, b.y + sin(th) * s2 + (hsh(fl, s2 + i + 3) - 0.5) * 2, 1); } ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffe94d'; dot(ctx, b.x, b.y, 12); ctx.globalAlpha = 1; ctx.fillStyle = '#fff6a0'; dot(ctx, b.x, b.y, 8); ctx.fillStyle = '#fff'; dot(ctx, b.x, b.y, 4); ctx.restore(); }
    for (const b of s.booms) { ctx.save(); const th = T * 26; for (let i = 3; i >= 1; i--) { ctx.globalAlpha = 0.18 * (4 - i); ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(R(b.x), R(b.y), 7, th - i * 0.5, th - i * 0.5 + 1.0); ctx.stroke(); } ctx.globalAlpha = 1; ctx.translate(R(b.x), R(b.y)); ctx.rotate(th); ctx.fillStyle = '#d8dde6'; ctx.fillRect(-6, -1, 12, 2); ctx.fillRect(-1, -6, 2, 12); ctx.fillStyle = '#fff'; ctx.fillRect(-6, -1, 3, 1); ctx.fillRect(3, 0, 3, 1); ctx.fillRect(-1, -6, 1, 3); ctx.fillRect(0, 3, 1, 3); ctx.fillStyle = '#7a5a2a'; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }
    for (const w of s.waves) { ctx.save(); const px = -sin(w.ang), py = cos(w.ang), k = Math.max(0, 1 - w.d / w.len * 0.6); ctx.globalCompositeOperation = 'lighter';
      if (w.k === 'wave') { for (let s2 = -w.w; s2 <= w.w; s2 += 2) { const lag = (s2 * s2) / (w.w * 1.2); for (let r2 = 0; r2 < 3; r2++) { ctx.globalAlpha = k * (0.9 - r2 * 0.28); ctx.fillStyle = r2 === 0 ? '#fff' : r2 === 1 ? '#ffe9a0' : '#c8a060'; dot(ctx, w.x + px * s2 - cos(w.ang) * (lag + r2 * 2.5), w.y + py * s2 - sin(w.ang) * (lag + r2 * 2.5), r2 === 0 ? 2 : 3); } } }
      else { ctx.globalCompositeOperation = 'source-over'; for (let i = 5; i >= 1; i--) { drawWolf(ctx, w.x - cos(w.ang) * i * 5, w.y - sin(w.ang) * i * 5 + 5, w.ang, T * 18 + w.idx - i, 0.1 + 0.07 * (6 - i), '#a8f0ff'); } ctx.globalAlpha = 1; drawWolf(ctx, w.x, w.y + 5, w.ang, T * 18 + w.idx, 0.95, '#c8f8ff'); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.3; ctx.fillStyle = '#7fe8ff'; ctx.beginPath(); ctx.ellipse(R(w.x), R(w.y + 2), 11, 7, 0, 0, TAU); ctx.fill(); }
      ctx.restore(); }
    for (const f of s.fuses) { ctx.save(); const rate = 6 + (1 - f.t / f.dur) * 22, on = Math.floor(f.t * rate) % 2, x = R(f.x), y = R(f.y - 6); ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); ctx.fillStyle = '#555'; ctx.fillRect(x - 2, y - 2, 2, 1); ctx.fillStyle = on ? '#ff3a2a' : '#7a1a10'; ctx.fillRect(x, y - 5, 1, 2); ctx.globalCompositeOperation = 'lighter'; if (on) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(x, y - 6, 1, 1); } ctx.restore(); dashRing(ctx, f.x, f.y, f.r * Math.min(1, (1 - f.t / f.dur) * 1.2), '#ff6a3a', 0.15 + 0.4 * (1 - f.t / f.dur), 0.85); }
  }
};
const _ds = FX.drawSkill; FX.drawSkill = function (ctx, layer) { _ds.call(FX, ctx, layer); if (q0()) drawG(ctx, layer); };

/* ================= helpers for casts ================= */
const hand = (a, ang, d) => ({ x: a.x + cos(ang) * (d || 8), y: a.y - 3 + sin(ang) * (d || 8) });
const muzzle = (a, ang, col, r) => { const h = hand(a, ang, 9); add({ k: 'flare', x: h.x, y: h.y, r: r || 8, col, dur: 0.16, n: 6 }); FX.spawn(h.x, h.y, col, 4, 60, 0.25, 'spark'); };
const shock = (x, y, r, col, o) => add(Object.assign({ k: 'shock', x, y, r, col, dur: 0.5, w: 2 }, o || {}));
const puffMin = m => { for (const mm of (G.sk && G.sk.mins) || []) if (mm.t < 0.2 && !mm._fx && (!m || mm.a === m)) { mm._fx = 1; S('summon', mm.x, mm.y + 7, { scale: 0.42, speed: 1.5 }); FX.spawn(mm.x, mm.y, '#cfe8ff', 6, 60, 0.5, 'spark'); } };
const slashAt = (x, y, ang, r, arc, col, dur, flip) => add({ k: 'arc', x, y, ang, r, arc, col, dur: dur || 0.2, w: 3, flip });
const glowLine = (x1, y1, x2, y2, col, dur, w) => add({ k: 'line', x1, y1, x2, y2, col, col2: '#fff', dur: dur || 0.2, w: w || 3 });

/* ================= swordsman ================= */
SK2.lunge = (a, q, ang) => { const h = hand(a, ang, 5), len = q.len; glowLine(h.x, h.y, a.x + cos(ang) * len, a.y - 3 + sin(ang) * len, '#ffe9a0', 0.2, 3); S('thrust', h.x, h.y + 3, { scale: len / 82, rot: ang, speed: 1.6 }); FX.spawn(a.x + cos(ang) * len, a.y + sin(ang) * len, '#fff', 5, 90, 0.25, 'spark'); };
SK2.whirlwind = (a, q) => { shock(a.x, foot(a) - 1, q.r * 0.7, '#9fd8ff', { dur: 0.4, al: 0.6 }); };
SK2.rend = (a, q, ang) => { slashAt(a.x, a.y - 2, ang - 0.5, q.r, q.arc, '#ff6a5a', 0.24); later(0.12, () => slashAt(a.x, a.y - 2, ang + 0.5, q.r, q.arc, '#ff9a8a', 0.24, true)); };
SK2.leap = (a, q, ang, info) => { const fl = cos(ang) < 0, key = 'player_' + a.cls; FX.spawn(a.x, foot(a), '#c9b896', 8, 70, 0.5, 'dust'); shock(a.x, foot(a), 14, '#e0d0a8', { dur: 0.3, al: 0.7 }); for (let i = 0; i < 5; i++) later(i * 0.05, () => { if (SB.Sprites && SB.Sprites.info(key)) FX.addGhost(key, 'dodge', 0.1, a.x, a.y + 5, fl, null); }); };
SK2.boomerang = (a, q, ang) => { muzzle(a, ang, '#d8e8ff', 7); };
SK2.riposte = (a, q) => { shock(a.x, foot(a) - 1, 16, '#ffe9a8', { dur: 0.4, al: 0.8 }); add({ k: 'castc', follow: a, r: 16, col: '#ffe9a8', col2: '#fff', dur: 0.4 }); };
SK2.flurry = (a, q, ang, info) => { const t = info.tgt; add({ k: 'flare', x: a.x, y: a.y - 4, r: 12, col: '#bfefff', dur: 0.2, n: 6 }); if (t) glowLine(a.x, a.y - 4, t.x, t.y - 4, '#bfefff', 0.15, 2); };
SK2.frenzy = (a, q) => { S('rage', a.x, a.y, { follow: a, oy: 6, scale: 0.95, hold: q.dur || 6 }); add({ k: 'chev', follow: a, dur: 2.4, col: '#ff4d4d', col2: '#ffb347' }); shock(a.x, foot(a) - 1, 18, '#ff6a4a', { dur: 0.45 }); };
SK2.ten_thousand_cuts = (a, q) => { add({ k: 'castc', follow: a, r: 20, col: '#bfefff', col2: '#fff', dur: 0.4 }); dashRingLater(a.x, foot(a) - 1, q.rng, '#bfefff', 0.9); };
SK2.shield_bash = (a, q, ang) => { slashAt(a.x, a.y - 1, ang, q.r, q.arc, '#c8d4e0', 0.22); const p = hand(a, ang, q.r * 0.8); add({ k: 'flare', x: p.x, y: p.y, r: 9, col: '#ffe9a0', dur: 0.2, n: 8 }); };
SK2.iron_guard = (a, q) => { S('shield', a.x, a.y, { follow: a, oy: 5, scale: 0.85, hold: 0.9, alpha: 0.7 }); shock(a.x, foot(a) - 1, 14, '#cfe0f0', { dur: 0.35 }); };
SK2.provoke = (a, q) => { add({ k: 'ring', x: a.x, y: foot(a) - 2, r: q.r, col: '#ff4a3a', dur: 0.5, spk: 14, spkL: 8, col2: '#ffb0a0', w: 2 }); FX.spawn(a.x, a.y - 12, '#ff4a3a', 8, 70, 0.5, 'spark'); };
SK2.second_wind = (a) => { S('heal', a.x, a.y, { follow: a, oy: 14, scale: 0.7, speed: 1.4 }); shock(a.x, foot(a) - 1, 16, '#7bff9a', { dur: 0.5 }); };
SK2.shockwave = (a, q, ang) => { const h = hand(a, ang, 10); FX.spawn(h.x, h.y + 6, '#c9b896', 6, 60, 0.4, 'dust'); add({ k: 'flare', x: h.x, y: h.y, r: 8, col: '#ffe9c0', dur: 0.18, n: 6 }); };
SK2.thorns = (a, q) => { add({ k: 'ring', x: a.x, y: foot(a) - 1, r: 15, col: '#7acc4a', dur: 0.5, spk: 10, spkL: 7, col2: '#c8f08a', w: 2 }); };
SK2.war_banner = (a, q) => { shock(a.x, a.y + 6, q.r, '#ffd23f', { dur: 0.7, al: 0.8 }); FX.spawn(a.x, a.y + 4, '#ffd23f', 8, 50, 0.7, 'spark'); };
SK2.stomp = (a, q) => { FX.spawn(a.x, foot(a), '#c9b896', 6, 60, 0.5, 'dust'); };
SK2.avatar_of_war = (a, q) => { S('rage', a.x, a.y, { follow: a, oy: 6, scale: 1.5, hold: q.dur }); add({ k: 'chev', follow: a, dur: 3, col: '#ffd23f', col2: '#ff8a3d' }); add({ k: 'castc', follow: a, r: 20, col: '#ffd23f', col2: '#fff', dur: 0.4 }); shock(a.x, a.y + 6, q.nr, '#ffd23f', { dur: 0.6, w: 3 }); S('slam', a.x, a.y + 8, { scale: sc('slam', q.nr, 46) * 0.9, speed: 1.3 }); };
function dashRingLater(x, y, r, col, al) { add({ k: 'shock', x, y, r, col, dur: 0.7, w: 1, al: al || 0.6 }); }

/* ================= archer ================= */
for (const id of ['seeker', 'ricochet', 'bomb_arrow', 'poison_arrow', 'net_shot']) SK2[id] = (a, q, ang) => muzzle(a, ang, { seeker: '#9fe8ff', ricochet: '#ffd24a', bomb_arrow: '#ff8a3d', poison_arrow: '#9be07a', net_shot: '#c9a86a' }[id], 7);
SK2.volley = (a, q, ang) => { add({ k: 'castc', follow: a, r: 14, col: '#b5e88a', col2: '#fff', dur: 0.4 }); };
SK2.hunters_mark = (a, q, ang, info) => { const t = info.tgt; if (!t) return; glowLine(a.x, a.y - 4, t.x, t.y - 6, '#ff4d4d', 0.18, 1); add({ k: 'ring', x: t.x, y: t.y - 4, r: 16, col: '#ff4d4d', dur: 0.35, w: 1 }); };
SK2.snipe = (a, q, ang, info) => { const h = hand(a, ang, 9), len = info.len || q.len, ex = a.x + cos(ang) * len, ey = a.y - 3 + sin(ang) * len;
  add({ k: 'line', x1: h.x, y1: h.y, x2: ex, y2: ey, col: '#ffe9a0', col2: '#fff', dur: 0.3, w: 3 }); add({ k: 'flare', x: h.x, y: h.y, r: 11, col: '#fff', dur: 0.2, n: 8 });
  for (const t of info.hits || []) { S('hit_phys', t.x, t.y + 4, { scale: 0.7, speed: 1.8 }); add({ k: 'flare', x: t.x, y: t.y - 4, r: 14, col: '#ffd24a', dur: 0.25, n: 8 }); } };
SK2.steady_aim = (a, q) => { add({ k: 'chev', follow: a, dur: 2.4, col: '#ffd23f', col2: '#fff' }); add({ k: 'castc', follow: a, r: 16, col: '#ffd23f', col2: '#fff', dur: 0.45 }); };
SK2.sunpiercer = (a, q, ang, info) => { const h = hand(a, ang, 9), len = info.len || q.len, ex = info.ex, ey = info.ey;
  add({ k: 'line', x1: h.x, y1: h.y, x2: ex, y2: ey, col: '#ffb030', col2: '#fff6c0', dur: 0.7, w: q.w * 1.1, grow: true, flick: true });
  add({ k: 'line', x1: h.x, y1: h.y, x2: ex, y2: ey, col: '#ffe9a0', col2: '#fff', dur: 0.45, w: q.w * 0.55 });
  add({ k: 'castc', follow: a, r: 20, col: '#ffd24a', col2: '#fff', dur: 0.4 }); add({ k: 'flare', x: h.x, y: h.y, r: 18, col: '#ffe9a0', dur: 0.4, n: 12 });
  later(0.12, () => { const er = q.er; S('sunburst', ex, ey, { scale: er * 2 / 64 * 0.9, speed: 1.1, hold: 0.3 }); S('boom_fire', ex, ey + 14, { scale: sc('boom_fire', er, 48) * 0.8, speed: 1.4 }); shock(ex, ey, er, '#ffd24a', { dur: 0.6, w: 3 }); decal(ex, ey, er * 0.8, 'scorch', 3, 0); FX.spawn(ex, ey, '#fff0a0', 18, 150, 0.7, 'spark'); }); };
SK2.vanish = (a, q, ang, info) => { S('poof', info.ox, info.oy + 8, { scale: 0.9, speed: 1.4 }); glowLine(info.ox, info.oy, a.x, a.y, '#9a8ae0', 0.25, 4); FX.spawn(info.ox, info.oy, '#6a5acd', 10, 70, 0.6, 'dust'); };
const trapCast = (a, q, ang, info) => { const x = info.gx != null ? info.gx : a.x, y = info.gy != null ? info.gy : a.y; FX.spawn(x, y, '#c9b896', 6, 50, 0.4, 'dust'); shock(x, y, 10, '#e0d0a8', { dur: 0.3, al: 0.7 }); };
SK2.bear_trap = SK2.fire_trap = SK2.freeze_trap = trapCast;
SK2.call_wolf = (a, q) => { puffMin(a); shock(a.x, foot(a) - 1, 16, '#9fd8ff', { dur: 0.4 }); };
SK2.decoy = (a, q) => { puffMin(a); };
SK2.turret = (a, q) => { puffMin(a); };
SK2.mirror_image = (a, q) => { puffMin(a); S('circle', a.x, foot(a) + 4, { scale: 0.42, speed: 1.4 }); };
SK2.spirit_stampede = (a, q, ang) => { shock(a.x, foot(a) - 1, 24, '#7fe8ff', { dur: 0.6, w: 3 }); FX.spawn(a.x, a.y, '#a8f0ff', 14, 90, 0.7, 'spark'); add({ k: 'castc', follow: a, r: 20, col: '#7fe8ff', col2: '#fff', dur: 0.4 }); };

/* ================= mage ================= */
SK2.flame_wall = (a, q, ang, info) => { const nx = info.nx || 0, ny = info.ny || 1, h = q.len / 2; glowLine(info.gx - nx * h, info.gy - ny * h, info.gx + nx * h, info.gy + ny * h, '#ff8a3d', 0.35, 3); for (let i = 0; i < 8; i++) FX.spawn(info.gx + nx * (i / 3.5 - 1) * h, info.gy + ny * (i / 3.5 - 1) * h, '#ff8a3d', 2, 60, 0.5, 'ember'); };
SK2.fire_orbs = (a, q) => { add({ k: 'castc', follow: a, r: 16, col: '#ff8a3d', col2: '#ffe9a0', dur: 0.4 }); };
SK2.flame_breath = SK2.searing_ray = (a, q, ang) => { muzzle(a, ang, '#ff9a3a', 9); };
SK2.ball_lightning = (a, q, ang) => { muzzle(a, ang, '#ffe94d', 8); };
SK2.thunderstorm = (a, q, ang, info) => { shock(info.gx, info.gy, q.r, '#9fc2ff', { dur: 0.7, al: 0.7 }); FX.bolt(info.gx, info.gy - 90, info.gx, info.gy, '#dfe8ff', 0.25); };
SK2.detonate = (a, q, ang, info) => { const gx = info.gx, gy = info.gy; shock(gx, gy, q.r, '#d070ff', { dur: 0.5, w: 2 }); add({ k: 'flare', x: gx, y: gy, r: 14, col: '#ff9ad0', dur: 0.3, n: 8 });
  for (const p of (info.pts || []).slice(0, 5)) { S('boom_fire', p.x, p.y + 10, { scale: (p.c ? 0.3 + 0.08 * p.c : 0.22), speed: 2 }); FX.spawn(p.x, p.y, p.c ? '#d070ff' : '#ff8a3d', 5, 80, 0.4, 'spark'); } };
SK2.meteor_swarm = (a, q, ang, info) => { shock(info.gx, info.gy, q.area, '#ff8a3d', { dur: 1.2, al: 0.5, w: 2 }); add({ k: 'castc', follow: a, r: 20, col: '#ff8a3d', col2: '#ffe9a0', dur: 0.5 }); };
SK2.ice_spikes = (a, q, ang) => { const h = hand(a, ang, 8); FX.spawn(h.x, h.y, '#bfefff', 6, 70, 0.4, 'spark'); add({ k: 'flare', x: h.x, y: h.y, r: 8, col: '#bfefff', dur: 0.18, n: 6 }); };
SK2.blink = (a, q, ang, info) => { S('blink_out', info.ox, info.oy + 6, { scale: 1.3, speed: 1.5 }); S('blink_in', info.nx, info.ny + 6, { scale: 1.3, speed: 1.5 }); glowLine(info.ox, info.oy, info.nx, info.ny, '#b79cff', 0.25, 3); shock(info.ox, info.oy + 5, q.r, '#9fe0ff', { dur: 0.4, al: 0.8 }); };
SK2.arcane_barrier = (a, q) => { S('circle', a.x, foot(a) + 4, { scale: 0.4, speed: 1.4 }); S('shield', a.x, a.y, { follow: a, oy: 5, scale: 1.1, hold: 0.4, alpha: 0.9 }); };
SK2.gravity_well = (a, q, ang, info) => { shock(info.gx, info.gy, q.r, '#b06cff', { dur: 0.6, al: 0.8 }); add({ k: 'flare', x: info.gx, y: info.gy, r: 12, col: '#c89cff', dur: 0.3, n: 8 }); };
SK2.mana_siphon = (a, q, ang, info) => { add({ k: 'flare', x: a.x, y: a.y - 6, r: 9, col: '#7fc4ff', dur: 0.2, n: 6 }); };
SK2.ice_prison = (a, q, ang, info) => { shock(info.gx, info.gy, q.area, '#bfefff', { dur: 0.5 }); for (const e of info.list || []) { S('icecrystal', e.x, e.y + e.r, { scale: 0.7, speed: 2, hold: 0.3 }); FX.spawn(e.x, e.y, '#bfefff', 6, 60, 0.4, 'spark'); } };
SK2.chrono_field = (a, q, ang, info) => { shock(info.gx, info.gy, q.r, '#c0a8ff', { dur: 0.6, al: 0.8 }); add({ k: 'flare', x: info.gx, y: info.gy, r: 14, col: '#e8dcff', dur: 0.3, n: 12 }); };
SK2.glacial_aura = (a, q) => { shock(a.x, foot(a) - 1, q.r, '#bff0ff', { dur: 0.6, w: 3 }); S('burst_ice', a.x, a.y + 20, { scale: 0.45, speed: 1.8 }); };
SK2.absolute_zero = (a, q) => { add({ k: 'castc', follow: a, r: 20, col: '#bff0ff', col2: '#fff', dur: 0.5 }); shock(a.x, foot(a) - 1, q.r, '#bff0ff', { dur: 0.9, al: 0.5, w: 1 }); };

/* ================= events fired by the executors (combat.js V(...)) ================= */
V.start = (p, id, def, lv, act) => { if (!q0() || !p || !act || !(act.at >= 0.1)) return; const ult = def && def.ult, el = def && def.ele; add({ k: 'castc', follow: p, r: ult ? 20 : 15, col: ec(el || 'phys'), col2: '#fff', dur: Math.max(0.15, act.at) }); };
V.spinTick = (a, q, i) => { S('spin_slash', a.x, a.y + 6, { scale: q.r * 2 / 104 / 0.85, speed: 1.6 }); if (i === 0) FX.spawn(a.x, foot(a), '#c9b896', 4, 60, 0.4, 'dust'); };
V.land = (a, q) => { S('slam', a.x, a.y + 8, { scale: sc('slam', q.r, 46) * 0.85, speed: 1.6 }); shock(a.x, foot(a), q.r, '#e0d0a8', { dur: 0.4, w: 2 }); FX.spawn(a.x, foot(a), '#c9b896', 10, 90, 0.6, 'dust'); };
V.boomCatch = a => { add({ k: 'flare', x: a.x, y: a.y - 3, r: 9, col: '#bfe9ff', dur: 0.2, n: 6 }); };
V.counter = (tgt, att, q, ang) => { const x = tgt.x + cos(ang) * 11, y = tgt.y - 3 + sin(ang) * 11; S('parry', x, y + 12, { scale: 0.7, speed: 1.4 }); add({ k: 'flare', x, y, r: 14, col: '#ffe9a8', dur: 0.3, n: 8 }); FX.spawn(x, y, '#ffe9a8', 10, 130, 0.35, 'spark'); later(0.08, () => slashAt(tgt.x, tgt.y - 2, ang, q.r, q.arc, '#ffe9a8', 0.24)); };
V.flurryStep = (a, bx, by, i, ult) => { glowLine(a.x, a.y - 3, bx, by - 3, ult ? '#9fe8ff' : '#bfefff', 0.14, ult ? 2 : 3); if (!ult || i % 2 === 0) add({ k: 'flare', x: bx, y: by - 3, r: 7, col: '#fff', dur: 0.14, n: 6 }); };
V.flurryHit = (a, t, i, ult) => { const an = hsh(i, 3) * TAU; slashAt(t.x, t.y - 3, an, 12, 160, ult ? '#9fe8ff' : '#ffe9c0', 0.16); if (!ult || i % 3 === 0) FX.spawn(t.x, t.y, '#fff', 3, 110, 0.2, 'spark'); if (!ult && i % 2 === 0) S('double_slash', t.x, t.y + 6, { scale: 0.55, rot: a.face + (i % 2 ? 0.7 : -0.7), speed: 1.8 }); };
V.cutsFinale = (a, q) => { flash('#e8fbff', 0.5, 0.4); shock(a.x, foot(a), q.fr, '#bfefff', { dur: 0.6, w: 3 }); for (let i = 0; i < 4; i++) S('double_slash', a.x, a.y + 6, { scale: 1.1, rot: i * Math.PI / 2 + 0.4, speed: 1.4, delay: i * 0.04 }); add({ k: 'flare', x: a.x, y: a.y - 2, r: q.fr * 0.8, col: '#bfefff', dur: 0.45, n: 12 }); };
V.ringPulse = (a, r, i, q, ult) => {
  const k = q && q.kind;
  if (k === 'abszero') { shock(a.x, foot(a) - 1, r, i % 2 ? '#bff0ff' : '#fff', { dur: 0.5, w: 3 }); S('burst_ice', a.x, a.y + 24, { scale: sc('burst_ice', r, 60) * 0.7, speed: 2, alpha: 0.8 }); decal(a.x, foot(a), r, 'frost', 2.5, 0); }
  else if (k === 'avatar') { shock(a.x, foot(a) - 1, r, '#ffd23f', { dur: 0.45, w: 3 }); FX.spawn(a.x, foot(a), '#ffd23f', 8, 100, 0.5, 'spark'); }
  else { shock(a.x, foot(a) - 1, r, i === 2 ? '#ffe9a0' : '#e0c9a0', { dur: 0.45, w: 2 + i }); if (i === 0) S('slam', a.x, a.y + 8, { scale: sc('slam', r, 46) * 0.8, speed: 1.6 }); FX.spawn(a.x, foot(a), '#c9b896', 8, 100 + i * 20, 0.6, 'dust'); } };
V.waveEnd = w => { FX.spawn(w.x, w.y, '#c9b896', 6, 60, 0.4, 'dust'); };
V.thornHit = (tgt, att) => { glowLine(tgt.x, tgt.y - 3, att.x, att.y - 3, '#9be07a', 0.12, 2); FX.spawn(att.x, att.y, '#9be07a', 4, 80, 0.3, 'spark'); };
V.unstealth = a => { S('poof', a.x, a.y + 8, { scale: 0.6, speed: 1.8 }); };
V.shot = (a, an, id) => { const h = hand(a, an, 9); FX.spawn(h.x, h.y, '#ffe9a0', 2, 50, 0.2, 'spark'); };
V.ricochetJump = (p, nx) => { S('ricochet', p.x, p.y + 6, { scale: 0.5, rot: Math.atan2(nx.y - p.y, nx.x - p.x), speed: 1.6 }); glowLine(p.x, p.y, nx.x, nx.y, '#ffd24a', 0.1, 1); };
V.fuse = (t, d) => { FX.spawn(t.x, t.y - 4, '#ff6a3a', 3, 40, 0.3, 'spark'); };
V.bomb = f => { S('boom_fire', f.x, f.y + 14, { scale: sc('boom_fire', f.r, 48), speed: 1.5 }); shock(f.x, f.y, f.r, '#ff8a3d', { dur: 0.45, w: 3, col2: '#ffd24a' }); decal(f.x, f.y, f.r * 0.8, 'scorch', 3, 0); FX.spawn(f.x, f.y, '#ff8a3d', 14, 120, 0.7, 'ember'); };
V.cloud = (x, y, r) => { shock(x, y, r, '#9be07a', { dur: 0.45 }); FX.spawn(x, y, '#9be07a', 8, 50, 0.7, 'dust'); };
V.trapTrigger = t => { const q = t.q, r = q.r || 24;
  if (t.fx === 'bear') { S('root', t.x, t.y + 6, { scale: 0.6, speed: 1.2 }); FX.spawn(t.x, t.y, '#c8ccd2', 8, 100, 0.35, 'spark'); shock(t.x, t.y, 14, '#c8ccd2', { dur: 0.25 }); }
  else if (t.fx === 'fire') { S('boom_fire', t.x, t.y + 14, { scale: sc('boom_fire', r * 0.8, 48), speed: 1.5 }); shock(t.x, t.y, r * 0.8, '#ff8a3d', { dur: 0.4, w: 2 }); decal(t.x, t.y, r * 0.7, 'scorch', 3, 0); FX.spawn(t.x, t.y, '#ff8a3d', 12, 110, 0.7, 'ember'); }
  else { S('burst_ice', t.x, t.y + 22, { scale: sc('burst_ice', r, 60), speed: 1.8 }); shock(t.x, t.y, r, '#bff0ff', { dur: 0.45, w: 2 }); FX.spawn(t.x, t.y, '#bfefff', 10, 90, 0.5, 'shard'); } };
V.minGone = m => { FX.spawn(m.x, m.y, m.type === 'clone' ? '#b79cff' : '#cfe8ff', 6, 60, 0.5, 'spark'); if (m.type === 'clone') S('blink_out', m.x, m.y + 6, { scale: 1.0, speed: 1.8, alpha: 0.7 }); };
V.decoyBlast = m => { S('boom_fire', m.x, m.y + 14, { scale: sc('boom_fire', m.q.er, 48), speed: 1.5 }); shock(m.x, m.y, m.q.er, '#ff8a3d', { dur: 0.4, w: 3 }); decal(m.x, m.y, m.q.er * 0.7, 'scorch', 2.5, 0); FX.spawn(m.x, m.y, '#e0c47a', 12, 120, 0.7, 'ember'); };
V.bite = (m, t) => { slashAt(t.x, t.y - 2, Math.atan2(t.y - m.y, t.x - m.x), 11, 120, '#e8f6ff', 0.15); FX.spawn(t.x, t.y, '#e8f6ff', 3, 70, 0.2, 'spark'); };
V.turretShot = m => { FX.spawn(m.x + cos(m.face) * 9, m.y - 8 + sin(m.face) * 9, '#ffe9a0', 3, 50, 0.2, 'spark'); };
V.strike = (a, px, py, z) => { FX.bolt(px + (rnd() - 0.5) * 6, py - 80, px, py, '#e8f0ff', 0.22); S('zap', px, py + 8, { scale: 0.5, speed: 2 }); add({ k: 'flare', x: px, y: py, r: 14, col: '#ffe94d', dur: 0.18, n: 8 }); decal(px, py, 10, 'scorch', 1.5, 0); };
V.spike = (x, y, i, ang) => { add({ k: 'icesp', x, y: y + 5, h: 15 + Math.min(8, i * 1.4), dur: 0.65 }); FX.spawn(x, y, '#bfefff', 4, 70, 0.4, 'shard'); };
V.meteorFall = (a, px, py, r, delay) => { add({ k: 'fall', kind: 'meteor', ease: true, x0: px - 60, y0: py - 150, x1: px, y1: py, dur: Math.max(0.2, delay), t: 0, land() { S('boom_fire', px, py + 14, { scale: sc('boom_fire', r, 44), speed: 1.5 }); shock(px, py, r, '#ff8a3d', { dur: 0.45, w: 2, col2: '#ffd24a' }); decal(px, py, r * 0.8, 'scorch', 4, 0); FX.spawn(px, py, '#ff8a3d', 10, 120, 0.8, 'ember'); } }); };
V.ballEnd = b => { S('zap', b.x, b.y + 6, { scale: 0.6, speed: 1.8 }); FX.spawn(b.x, b.y, '#ffe94d', 8, 100, 0.4, 'spark'); };
V.siphonTick = (a, t) => { FX.spawn(a.x, a.y - 6, '#7fc4ff', 2, 40, 0.3, 'spark'); };
V.implode = z => { shock(z.x, z.y, z.r * 0.7, '#c89cff', { dur: 0.4, w: 3 }); S('boom_dark', z.x, z.y + 14, { scale: sc('boom_fire', z.r * 0.7, 48), speed: 1.5 }); add({ k: 'flare', x: z.x, y: z.y, r: z.r * 0.6, col: '#c89cff', dur: 0.35, n: 10 }); FX.spawn(z.x, z.y, '#b06cff', 14, 110, 0.6, 'spark'); };
V.barrierBurst = (a, b) => { shock(a.x, foot(a) - 1, b.r, '#9fc2ff', { dur: 0.5, w: 3 }); S('burst_arcane', a.x, a.y + 24, { scale: sc('burst_ice', b.r, 60) * 0.8, speed: 2 }); FX.spawn(a.x, a.y, '#cfe0ff', 10, 120, 0.5, 'shard'); };
V.prisonEnd = c => { let n = 0; for (const e of c.list) { if (e.dead) continue; if (n++ < 3) S('shatter', e.x, e.y + 14, { scale: 0.5, speed: 1.6 }); FX.spawn(e.x, e.y, '#bfefff', 8, 110, 0.6, 'shard'); } };
V.shatterAll = (a, q) => { flash('#e8fbff', 0.5, 0.5); shock(a.x, foot(a) - 1, q.r, '#fff', { dur: 0.6, w: 4 }); S('burst_ice', a.x, a.y + 26, { scale: sc('burst_ice', q.r, 60), speed: 1.4 }); let n = 0; for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || hyp(e.x - a.x, e.y - a.y) > q.r + e.r) continue; if (n++ < 5) S('shatter', e.x, e.y + 14, { scale: 0.55, speed: 1.6 }); FX.spawn(e.x, e.y, '#bfefff', 6, 120, 0.7, 'shard'); } };

/* ================= ultimates: screen flourish + banner ================= */
const ULTCOL = { ten_thousand_cuts: '#bfefff', avatar_of_war: '#ffd23f', sunpiercer: '#ffd24a', spirit_stampede: '#7fe8ff', meteor_swarm: '#ff8a3d', absolute_zero: '#bff0ff' };
let ov = null;
function overlay() {
  if (ov && ov.isConnected) return ov; if (typeof document === 'undefined') return null;
  if (!document.getElementById('ultfx-css')) { const st = document.createElement('style'); st.id = 'ultfx-css'; st.textContent =
    '#ultfx{position:fixed;left:0;top:0;right:0;bottom:0;pointer-events:none;z-index:25;overflow:hidden}#ultfx .fl{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;animation:ultfl .9s ease-out forwards}' +
    '@keyframes ultfl{0%{opacity:0}10%{opacity:1}100%{opacity:0}}#ultfx .vg{position:absolute;left:0;top:0;right:0;bottom:0;opacity:0;animation:ultvg 1.7s ease-in-out forwards}@keyframes ultvg{0%{opacity:0}15%{opacity:.8}70%{opacity:.5}100%{opacity:0}}' +
    '#ultfx .bn{position:absolute;left:0;right:0;top:20%;text-align:center;font-weight:700;font-size:2.3em;letter-spacing:.2em;text-transform:uppercase;opacity:0;animation:ultbn 2s ease-out forwards;text-shadow:0 0 .5em currentColor,0 .1em 0 #000,0 0 1em #000}' +
    '#ultfx .bn small{display:block;font-size:.34em;letter-spacing:inherit;opacity:.8;margin-top:.5em}@keyframes ultbn{0%{opacity:0;transform:scale(1.7)}10%{opacity:1;transform:scale(1)}75%{opacity:1;transform:scale(1.02)}100%{opacity:0;transform:scale(.97) translateY(-.4em)}}' +
    '#ultfx .ln{position:absolute;left:0;right:0;height:.1em;background:currentColor;opacity:0;animation:ultln 1.6s ease-out forwards}@keyframes ultln{0%{opacity:0;transform:scaleX(0)}15%{opacity:.9;transform:scaleX(1)}100%{opacity:0}}';
    document.head.appendChild(st); }
  ov = document.createElement('div'); ov.id = 'ultfx'; document.body.appendChild(ov); return ov;
}
const addEl = (cls, css, html, life) => { const o = overlay(); if (!o) return; const d = document.createElement('div'); d.className = cls; if (css) d.style.cssText = css; if (html) d.innerHTML = html; o.appendChild(d); setTimeout(() => d.remove(), life || 2200); return d; };
function flash(col, al, dur) { addEl('fl', 'background:radial-gradient(circle at 50% 55%,' + col + ' 0%,' + col + '55 45%,transparent 80%);opacity:' + (al || 0.8) + ';animation-duration:' + (dur || 0.9) + 's', '', (dur || 0.9) * 1000 + 200); }
V.ult = (a, id, q) => {
  const def = D.SKILLS[id] || {}, col = ULTCOL[id] || clsCol(a);
  C.shake(6); C.stop(0.12); flash(col, 0.5, 0.7);
  if (a.kind === 'player' || a.kind === 'bot') {
    addEl('vg', 'background:radial-gradient(ellipse at center,transparent 35%,' + col + '44 100%)', '', 1900);
    addEl('ln', 'top:17%;color:' + col, '', 1800); addEl('ln', 'top:31%;color:' + col, '', 1800);
    addEl('bn', 'color:' + col + (SB.settings.lang === 'en' ? '' : ';letter-spacing:0;text-transform:none'), '<span>' + (SB.n ? SB.n(def.name || id) : id) + '</span><small>' + (SB.t ? SB.t('st_ult') : 'ULTIMATE') + '</small>', 2100);
  }
  add({ k: 'flare', x: a.x, y: a.y - 4, r: 24, col, dur: 0.5, n: 12 }); FX.spawn(a.x, a.y, col, 18, 140, 0.8, 'spark');
};
const clearOv = () => { if (ov) while (ov.firstChild) ov.firstChild.remove(); };

/* ================= per-hit extras ================= */
const hitBlood = (a, t) => FX.spawn(t.x, t.y, '#c0191a', 4, 80, 0.4, 'blood');
HIT.lunge = HIT.rend = (a, t) => { hitBlood(a, t); FX.spawn(t.x, t.y, '#fff', 3, 100, 0.2, 'spark'); };
HIT.shield_bash = (a, t) => { for (let i = 0; i < 3; i++) FX.spawn(t.x + (i - 1) * 4, t.y - t.r - 4, '#ffe066', 1, 30, 0.5, 'spark'); S('hit_phys', t.x, t.y + 4, { scale: 0.6, speed: 2 }); };
HIT.boomerang = (a, t) => FX.spawn(t.x, t.y, '#d8e8ff', 3, 90, 0.2, 'spark');
HIT.ricochet = (a, t) => FX.spawn(t.x, t.y, '#ffd24a', 4, 110, 0.25, 'spark');
HIT.seeker = (a, t) => { FX.spawn(t.x, t.y, '#9fe8ff', 4, 100, 0.25, 'spark'); };
HIT.poison_arrow = (a, t) => FX.spawn(t.x, t.y, '#7bd64a', 5, 60, 0.5, 'blood');
HIT.net_shot = (a, t) => { S('root', t.x, t.y + t.r * 0.9, { scale: 0.55, speed: 1.2 }); };
HIT.ice_spikes = HIT.ice_prison = HIT.glacial_aura = (a, t) => FX.spawn(t.x, t.y, '#bfefff', 4, 80, 0.4, 'shard');
HIT.flame_breath = HIT.fire_orbs = HIT.flame_wall = (a, t) => FX.spawn(t.x, t.y, '#ff8a3d', 2, 60, 0.3, 'ember');
HIT.thunderstorm = HIT.ball_lightning = HIT.chain_light = (a, t) => FX.spawn(t.x, t.y, '#ffe94d', 3, 90, 0.2, 'spark');
HIT.mana_siphon = (a, t) => FX.spawn(t.x, t.y, '#b06cff', 3, 60, 0.3, 'spark');
HIT.stomp = HIT.shockwave = HIT.earthsplit = (a, t) => FX.spawn(t.x, t.y + t.r, '#c9b896', 3, 60, 0.3, 'dust');

/* ================= projectile art ================= */
const arrow = (c, x, y, an, o) => { c.save(); c.translate(x, y); c.rotate(an); const L = o.len || 11; c.fillStyle = o.shaft || '#6a4a22'; c.fillRect(-L, 0, L, 1); c.fillStyle = o.head || '#e8edf2'; c.fillRect(0, -1, 4, 3); c.fillRect(4, 0, 2, 1); c.fillStyle = o.fl || '#9be07a'; c.fillRect(-L - 1, -1, 3, 1); c.fillRect(-L - 1, 1, 3, 1); c.restore(); };
const trail = (c, x, y, an, n, col, w, step) => { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = col; for (let i = 1; i < n; i++) { c.globalAlpha = (1 - i / n) * 0.7; dot(c, x - cos(an) * i * (step || 1.5), y - sin(an) * i * (step || 1.5), Math.max(1, w - Math.floor(i / 4))); } c.restore(); };
PA.seeker = (c, x, y, an, T) => { trail(c, x, y, an, 14, '#7fd8ff', 3); arrow(c, x, y, an, { shaft: '#4a7a9a', head: '#fff', fl: '#7fd8ff' }); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 + 0.3 * sin(T * 30); c.fillStyle = '#9fe8ff'; dot(c, x + cos(an) * 5, y + sin(an) * 5, 4); c.restore(); };
PA.ricochet = (c, x, y, an, T) => { trail(c, x, y, an, 12, '#ffd24a', 3); arrow(c, x, y, an, { shaft: '#8a6a22', head: '#fff6c0', fl: '#ffd24a' }); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.fillStyle = '#fff0a0'; dot(c, x + cos(an) * 5, y + sin(an) * 5, 3); c.restore(); };
PA.bomb_arrow = (c, x, y, an, T) => { trail(c, x, y, an, 8, '#ff8a3d', 2); arrow(c, x, y, an, { shaft: '#5a3a22', head: '#d8d0b8', fl: '#c0391a', len: 12 }); c.save(); c.translate(x, y); c.rotate(an); c.fillStyle = '#222'; c.beginPath(); c.arc(-4, 0, 3, 0, TAU); c.fill(); c.fillStyle = Math.floor(T * 16) % 2 ? '#ff3a2a' : '#ffd24a'; c.fillRect(-4, -5, 1, 2); c.restore(); };
PA.poison_arrow = (c, x, y, an, T) => { trail(c, x, y, an, 12, '#7bd64a', 2); arrow(c, x, y, an, { shaft: '#3a5a22', head: '#b6f080', fl: '#7bd64a' }); c.save(); c.fillStyle = '#9be07a'; for (let i = 0; i < 3; i++) { const ph = (T * 3 + i / 3) % 1; c.globalAlpha = 1 - ph; dot(c, x - cos(an) * (3 + i * 3), y - sin(an) * (3 + i * 3) + ph * 6, 2); } c.restore(); };
PA.net_shot = (c, x, y, an, T) => { c.save(); c.translate(x, y); c.rotate(T * 14); c.fillStyle = '#c9a86a'; c.fillRect(-4, 0, 9, 1); c.fillRect(0, -4, 1, 9); c.fillRect(-3, -3, 1, 1); c.fillRect(3, -3, 1, 1); c.fillRect(-3, 3, 1, 1); c.fillRect(3, 3, 1, 1); c.fillStyle = '#6a4a22'; c.fillRect(-1, -1, 3, 3); c.fillStyle = '#e8d8a8'; c.fillRect(-4, -1, 1, 1); c.fillRect(4, 1, 1, 1); c.restore(); trail(c, x, y, an, 6, '#c9a86a', 2, 2); };
PA.volley = PA.turret = (c, x, y, an) => { trail(c, x, y, an, 8, '#ffe9a0', 1); arrow(c, x, y, an, { shaft: '#7a5a2a', head: '#e8edf2', fl: '#ffe9a0', len: 10 }); };
PA.mirror_image = (c, x, y, an, T) => { trail(c, x, y, an, 8, '#b79cff', 3, 1.4); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#b79cff'; dot(c, x, y, 7); c.fillStyle = '#e8dcff'; dot(c, x, y, 5); c.fillStyle = '#fff'; dot(c, x, y, 2); c.restore(); };
const _dpk = FX.drawProjSk; FX.drawProjSk = function (ctx, q, T) { const sk = q.o && q.o.sk, f = sk && PA[sk]; if (f && q.team === 0 && q0()) { f(ctx, R(q.x), R(q.y), q.ang, T); return true; } return _dpk.call(FX, ctx, q, T); };
const _ex = FX.explode; FX.explode = function (p) { const sk = p.o && p.o.sk; if (sk === 'net_shot') { S('root', p.x, p.y + 10, { scale: sc('slam', p.explode || 20, 46) * 1.1, speed: 1.4 }); shock(p.x, p.y, p.explode || 20, '#c9a86a', { dur: 0.4 }); return; } return _ex.call(FX, p); };

/* ================= wiring ================= */
const _cast = FX.cast; FX.cast = function (a, id, q, ang, info) {
  const f = SK2[id]; if (!f || !a) return _cast.call(FX, a, id, q, ang, info); if (!q0()) return;
  try { f(a, q, ang, info || {}); } catch (er) { if (SB.dbgFx) console.error('SK2.' + id, er); }
};
const _sh = FX.skillHit; FX.skillHit = function (att, tgt, ele, crit, sk) { _sh.call(FX, att, tgt, ele, crit, sk); if (!q0() || !att || !sk) return; const f = HIT[sk]; if (f) try { f(att, tgt); } catch (er) { /* visual */ } };
const _up = FX.update; FX.update = function (dt) { _up.call(FX, dt); TT += dt; if (!q0()) return; const s = G.sk; if (!s || s.map !== G.map) return;
  for (const w of s.waves) { if (w.k === 'wave') { if (rnd() < 0.5) FX.spawn(w.x - cos(w.ang) * 4 + (rnd() - 0.5) * w.w, w.y + (rnd() - 0.5) * w.w, '#c9b896', 1, 30, 0.4, 'dust'); } else if (rnd() < 0.5) FX.spawn(w.x, w.y, '#9fe8ff', 1, 30, 0.4, 'spark'); }
  for (const m of s.mins) if (m.type === 'wolf' && m.moving > 0 && rnd() < 0.2) FX.spawn(m.x, m.y + 4, '#cfe8ff', 1, 20, 0.3, 'spark'); };
const _rs = FX.reset; FX.reset = function () { _rs.call(FX); if (C.skReset) try { C.skReset(); } catch (er) { /* */ } clearOv(); };
FX.V = Object.assign(FX.V || {}, V); FX._sk2 = { SK2, V, PA, HIT, flash, dsheet };
})();
