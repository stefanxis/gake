/* SINBOUND icons_classes2: pixel icons for the Cloistered Nun, Assassin and Fist Monk — class emblems, class weapons
   (mace / katar / fist, tier families tinted like every other weapon) and one hand-composed 16x16 glyph for each of their 66 active skills.
   Passive icons come from the shared stat-glyph table in skilltree.js. Loaded after skilltree.js. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, I = SB.Icons, X = I && I._x;
if (!X) return;
const { def, Buf, plate, mix, ramp, eleCol, defs } = X;
const N = 16;

/* ---------------- class emblems ---------------- */
const clsCol = id => ((D.CLASSES || {})[id] || {}).color || '#d9534f';
const clsI = (id, fn) => def('class:' + id, b => {
  const c = clsCol(id);
  b.disc(8, 8, 7.5, mix(c, '#0a0605', 0.7)); b.each((x, y) => { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); return d > 6 && d <= 7.5 ? ((x + y) < 15 ? mix(c, '#ffffff', 0.3) : c) : null; });
  const g = new Buf(); fn(g, { r: ramp(c), s: ramp('#cfd6e2'), y: ramp('#ffd23f'), w: '#fff8e8', k: ramp('#7a5230') }); g.outline(mix(c, '#000', 0.8));
  for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); }
  b.outline();
});
clsI('priest', (g, T) => { // winged halo over a gold cross
  g.rect(7, 4, 2, 9, T.y[2]); g.rect(4, 7, 8, 2, T.y[2]); g.rect(7, 4, 1, 9, T.w); g.rect(5, 7, 6, 1, T.w);
  for (let k = 0; k < 6; k++) { g.set(7 - k * 0.6 | 0, 2 + (k >> 1), T.r[0]); }
  g.each((x, y) => { const d = Math.hypot(x + .5 - 8, (y + .5 - 3) * 1.8); return d > 3.1 && d < 4.4 ? T.y[2] : null; });
});
clsI('assassin', (g, T) => { // crossed daggers, a violet eye slit above
  g.diag(3, 12, 4, 13, [T.s[2], T.s[1]]); g.adiag(3, 12, 4, 13, [T.s[2], T.s[1]]); g.rect(7, 7, 2, 2, T.r[2]); g.set(3, 3, T.w); g.set(12, 3, T.w);
  g.rect(4, 12, 2, 2, T.k[1]); g.rect(10, 12, 2, 2, T.k[1]); g.rect(6, 2, 4, 1, T.r[2]); g.set(8, 2, '#ff5a7a');
});
clsI('monk', (g, T) => { // raised fist with motion lines
  g.rect(5, 5, 7, 6, T.r[2]); g.rect(5, 5, 7, 1, T.w); for (let k = 0; k < 4; k++) { g.rect(5 + k * 2, 4, 1, 1, T.r[1]); g.rect(5 + k * 2, 5, 2, 1, T.r[2]); g.set(5 + k * 2 + 1, 6, T.r[0]); }
  g.rect(4, 10, 8, 3, T.k[1]); g.rect(4, 10, 8, 1, T.s[2]); g.rect(11, 6, 2, 3, T.r[1]); g.set(2, 6, T.w); g.set(2, 8, T.r[2]); g.set(1, 7, T.r[2]);
});

/* ---------------- class weapons ---------------- */
const R = c => ramp(c);
const gold = R('#e6b73a');
const maceI = (id, o) => def('item:' + id, b => {
  const W = R(o.w), M = R(o.m);
  b.line(3, 13, 9, 7, W[1]); b.line(4, 13, 10, 7, W[2]); b.line(3, 12, 9, 6, W[0]);
  b.set(6, 10, gold[2]); b.set(5, 11, gold[1]);
  b.ball(11, 5, o.r || 3, M, o.hi || '#ffffff');
  for (let k = 0; k < (o.f || 4); k++) { const a = k / (o.f || 4) * Math.PI * 2 + 0.3, rr = (o.r || 3) + 0.9; b.set(Math.round(11 + Math.cos(a) * rr), Math.round(5 + Math.sin(a) * rr), M[2]); }
  if (o.cross) { b.set(11, 4, gold[2]); b.set(11, 5, gold[2]); b.set(11, 6, gold[2]); b.set(10, 5, gold[2]); b.set(12, 5, gold[2]); }
  b.set(9, 7, gold[2]); b.set(8, 8, gold[1]); b.outline();
});
maceI('mace_1', { w: '#8c5b2d', m: '#8e949f', r: 2.4, f: 4 });
maceI('mace_10', { w: '#7a4a26', m: '#c9ced6', r: 2.8, f: 6, cross: true });
maceI('mace_20', { w: '#f2e8c0', m: '#f6d96a', r: 3.2, f: 8, cross: true, hi: '#fffbe0' });
const katarI = (id, o) => def('item:' + id, b => {
  const B = R(o.bl), H = R(o.h);
  for (let k = 0; k < 10; k++) { const x = 5 + k, y = 11 - k, w = Math.round(2.3 * (1 - k / 10) + 0.3); for (let d = -w; d <= w; d++) b.set(x + d, y + d, d < 0 ? B[2] : d === 0 ? B[1] : B[0]); }
  b.line(6, 10, 13, 3, '#ffffff');
  b.line(2, 10, 6, 14, H[2]); b.line(3, 10, 7, 14, H[1]); b.rect(2, 12, 3, 3, H[1]); b.rect(2, 12, 3, 1, H[2]);
  b.line(3, 8, 8, 13, gold[2]); b.set(4, 8, gold[1]); b.set(8, 12, gold[1]);
  if (o.e) { b.set(9, 6, o.e); b.set(11, 4, o.e); } b.outline();
});
katarI('katar_1', { bl: '#8a8f98', h: '#6b4426' });
katarI('katar_10', { bl: '#8a7fb8', h: '#2f2640', e: '#ff4d8a' });
katarI('katar_20', { bl: '#58c068', h: '#1e2a22', e: '#d9ffb0' });
const fistI = (id, o) => def('item:' + id, b => {
  const C = R(o.c), M = R(o.m);
  b.rect(4, 10, 8, 4, M[1]); b.rect(4, 10, 8, 1, M[2]); b.rect(4, 13, 8, 1, M[0]); b.rect(4, 11, 8, 1, '#e8dcc0'); b.rect(4, 12, 8, 1, '#c8b890');
  b.rect(3, 5, 10, 5, C[1]); b.rect(3, 5, 10, 1, C[2]); b.rect(3, 9, 10, 1, C[0]);
  for (let k = 0; k < 4; k++) { b.rect(3 + k * 3 - (k === 3 ? 0 : 0), 4, 2, 2, C[2]); b.set(3 + k * 3 + 1, 3, o.sp || C[2]); b.set(3 + k * 3 + 1, 2, '#ffffff'); b.set(3 + k * 3, 6, C[0]); }
  b.rect(12, 6, 2, 3, C[0]); b.rect(1, 6, 2, 3, C[1]); if (o.g) { b.set(7, 7, o.g); b.set(8, 11, o.g); } b.outline();
});
fistI('fist_1', { c: '#8a8f98', m: '#c8b890' });
fistI('fist_10', { c: '#a8b0c0', m: '#8a6a4a', sp: '#e0e8f0' });
fistI('fist_20', { c: '#e8e0c8', m: '#7a2a2a', sp: '#fff0c0', g: '#ffd23f' });
/* tiers 30+ reuse the Lv20 art of the family, tinted toward the tier colour (same rule icons.js applies to the other weapons) */
try { for (const it of (D.baseItems || [])) if (it.tier && /^(mace|katar|fist)_/.test(it.id) && it.fam) { const src = defs['item:' + it.fam]; if (src) def('item:' + it.id, b => { src(b); const t = it.tint; for (let i = 0; i < b.p.length; i++) { const c = b.p[i]; if (c) b.p[i] = mix(c, t, 0.4); } }); } } catch (e) { }

/* ---------------- skill glyph helpers ---------------- */
const CL = { priest: '#f2dc8a', assassin: '#a974e8', monk: '#f0a43c' };
const colOf = id => { const S = D.SKILLS[id] || {}; if (S.ele) return eleCol(S.ele); return mix(eleCol('phys'), CL[S.cls] || '#d9534f', 0.5); };
const reg = (id, fn) => {
  const f = b => { const c = colOf(id); plate(b, c); const g = new Buf();
    fn(g, { c, r: ramp(mix(c, '#ffffff', 0.12)), a: ramp(mix(c, '#ffffff', 0.45)), s: ramp('#cfd6e2'), y: ramp('#ffd23f'), o: ramp('#ff7a3d'), w: '#fff8e8', k: ramp('#7a5230'), g: ramp('#6fcf5a'), b: ramp('#5aa0ff'), p: ramp('#a56cff'), d: ramp('#e04040'), i: ramp('#bfefff') });
    g.outline(mix(c, '#000000', 0.8)); for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); } };
  def('skill:' + id, f); def('sk_' + id, f);
};
const ring = (g, cx, cy, r0, r1, c, skip) => g.each((x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < r0 || d > r1) return null; if (skip && skip(Math.atan2(y + 0.5 - cy, x + 0.5 - cx))) return null; return typeof c === 'function' ? c(x, y, d) : c; });
const bolt = (g, pts, c) => { for (let i = 0; i < pts.length - 1; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c); };
const star = (g, cx, cy, n, c, c2) => { for (let k = 1; k <= n; k++) { g.set(cx - k, cy, c); g.set(cx + k, cy, c); g.set(cx, cy - k, c); g.set(cx, cy + k, c); } g.set(cx, cy, c2 || '#fff8e8'); };
const rays = (g, cx, cy, r0, r1, n, c, ph) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + (ph || 0); g.line(cx + Math.round(Math.cos(a) * r0), cy + Math.round(Math.sin(a) * r0), cx + Math.round(Math.cos(a) * r1), cy + Math.round(Math.sin(a) * r1), c); } };
const cross = (g, x, y, s, c, c2) => { g.rect(x, y - s, 1, s * 2 + 1, c); g.rect(x - s, y, s * 2 + 1, 1, c); if (c2) g.set(x, y, c2); };
const blade = (g, x0, y0, x1, y1, T) => { g.line(x0, y0, x1, y1, T.s[1]); g.line(x0 + 1, y0, x1 + 1, y1, T.s[2]); g.set(x1, y1, T.w); };
const drop = (g, x, y, c, c2) => { g.rect(x, y, 1, 1, c2); g.rect(x - 1, y + 1, 3, 2, c); g.rect(x, y + 3, 1, 1, c); };
const fist = (g, x, y, T, c) => { const F = c || T.r; g.rect(x, y, 7, 5, F[2]); g.rect(x, y, 7, 1, T.w); for (let k = 0; k < 4; k++) g.set(x + 1 + k * 2, y + 1, F[0]); g.rect(x + 1, y + 5, 5, 2, F[1]); g.rect(x + 6, y + 1, 1, 3, F[1]); };
const flameG = (g, x, y, h, T) => { for (let k = 0; k < h; k++) { const w = Math.max(0, Math.round((h - k) / h * 2.2)); g.rect(x - w, y - k, w * 2 + 1, 1, k < h * 0.3 ? T.o[0] : k < h * 0.7 ? T.o[1] : T.y[2]); } };
const SK = reg;

/* ============================ PRIEST : Sanctity ============================ */
SK('holy_smite', (g, T) => { g.disc(10, 6, 3, T.y[2]); g.disc(10, 6, 1.8, T.w); bolt(g, [[3, 13], [6, 10], [8, 8]], T.a[2]); bolt(g, [[2, 11], [5, 9]], T.a[1]); g.set(13, 3, T.w); g.set(5, 4, T.y[2]); });
SK('holy_nova', (g, T) => { ring(g, 8, 8, 4, 5.4, T.y[2]); rays(g, 8, 8, 2, 7, 8, T.w); g.disc(8, 8, 1.6, T.w); });
SK('divine_judgment', (g, T) => { g.rect(6, 2, 4, 8, T.y[1]); g.rect(7, 2, 2, 8, T.w); g.rect(4, 10, 8, 2, T.y[2]); ring(g, 8, 12, 4, 5.4, T.y[1], an => an < 0.2 && an > -2.9); g.set(5, 5, T.a[2]); g.set(11, 6, T.a[2]); });
SK('searing_light', (g, T) => { g.rect(2, 7, 11, 2, T.y[1]); g.rect(2, 7, 11, 1, T.w); g.rect(12, 6, 2, 4, T.y[2]); g.set(14, 7, T.w); g.set(14, 8, T.w); g.set(4, 5, T.a[2]); g.set(7, 11, T.a[2]); g.set(10, 4, T.y[2]); });
SK('chains_of_faith', (g, T) => { for (const [x, y] of [[4, 4], [11, 5], [8, 11]]) { g.disc(x, y, 1.8, T.y[2]); g.set(x, y, T.w); } bolt(g, [[4, 4], [7, 6], [11, 5], [9, 8], [8, 11]], T.a[2]); });
SK('rebuke', (g, T) => { g.line(3, 13, 9, 7, T.k[2]); g.line(4, 13, 10, 7, T.k[1]); g.ball(11, 5, 2.8, ramp('#d8d8e4'), '#ffffff'); star(g, 4, 5, 2, T.y[2], T.w); g.set(13, 10, T.y[1]); g.set(14, 9, T.y[2]); });
SK('consecrated_ground', (g, T) => { g.each((x, y) => { const dx = (x + .5 - 8) / 6, dy = (y + .5 - 10) / 3; return dx * dx + dy * dy <= 1 ? T.y[0] : null; }); ring(g, 8, 10, 3.4, 4.2, T.y[2], an => an > 0 && an < 3.14 ? false : true); cross(g, 8, 6, 3, T.y[2], T.w); g.set(4, 4, T.a[2]); g.set(12, 4, T.a[2]); });
SK('halo_spheres', (g, T) => { for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; const x = 8 + Math.cos(a) * 4.3, y = 8 + Math.sin(a) * 4.3; g.ball(x, y, 1.8, T.y, '#ffffff'); } ring(g, 8, 8, 4.1, 4.7, T.a[1]); star(g, 8, 8, 1, T.w, T.w); });
SK('pillars_of_light', (g, T) => { for (const [x, h] of [[4, 5], [8, 9], [12, 6]]) { g.rect(x - 1, 13 - h, 3, h, T.y[1]); g.rect(x, 13 - h, 1, h, T.w); g.set(x, 12 - h, T.a[2]); } g.rect(2, 13, 12, 1, T.y[0]); });
SK('zealots_vow', (g, T) => { drop(g, 8, 3, T.d[2], T.d[2]); g.rect(6, 7, 4, 1, T.y[2]); cross(g, 8, 10, 3, T.y[2], T.w); g.set(3, 5, T.a[2]); g.set(13, 5, T.a[2]); });
SK('heavens_lance', (g, T) => { g.line(2, 14, 12, 4, T.y[1]); g.line(3, 14, 13, 4, T.y[2]); g.line(2, 13, 12, 3, T.w); g.set(13, 3, T.w); g.set(14, 2, T.w); g.set(12, 2, T.y[2]); g.set(14, 4, T.y[2]); rays(g, 12, 4, 2, 3, 8, T.a[2]); g.set(3, 3, T.y[2]); g.set(4, 12, T.a[1]); });

/* ============================ PRIEST : Grace ============================ */
SK('mending_light', (g, T) => { cross(g, 8, 8, 4, T.g[2], T.w); cross(g, 8, 8, 3, T.g[1]); g.set(8, 8, T.w); g.set(3, 3, T.w); g.set(13, 13, T.a[2]); g.set(13, 3, T.a[2]); });
SK('aegis_blessing', (g, T) => { g.rect(3, 3, 10, 6, T.s[1]); g.rect(4, 9, 8, 2, T.s[1]); g.rect(6, 11, 4, 2, T.s[1]); g.rect(3, 3, 10, 1, T.s[2]); cross(g, 8, 7, 2, T.y[2], T.w); g.set(2, 2, T.w); g.set(13, 2, T.y[2]); });
SK('sanctuary', (g, T) => { g.rect(4, 2, 1, 11, T.k[2]); g.rect(5, 3, 8, 5, T.y[1]); g.rect(5, 3, 8, 1, T.w); cross(g, 9, 5, 1, T.w); g.rect(3, 13, 3, 1, T.k[0]); g.each((x, y) => { const dx = (x + .5 - 9) / 6, dy = (y + .5 - 12.5) / 1.6; return dx * dx + dy * dy <= 1 ? T.y[0] : null; }); });
SK('aegis_prayer', (g, T) => { g.disc(8, 4.5, 2, T.s[2]); g.rect(6, 6, 4, 5, T.s[1]); g.rect(5, 11, 6, 2, T.s[0]); g.rect(4, 7, 2, 2, T.s[2]); g.rect(10, 7, 2, 2, T.s[2]); ring(g, 8, 8, 6, 6.8, T.y[2], an => an > -0.6 && an < 2.6); g.set(8, 3, T.y[2]); });
SK('purifying_ward', (g, T) => { ring(g, 8, 8, 5, 6.2, T.i[2]); ring(g, 8, 8, 3.2, 3.8, T.a[1]); g.disc(8, 8, 2, T.w); rays(g, 8, 8, 6, 7, 8, T.y[2], 0.4); });
SK('wing_step', (g, T) => { for (let k = 0; k < 4; k++) { g.line(3 + k, 10 - k, 9 + k, 4 + k * 0.5 | 0, k % 2 ? T.w : T.a[2]); } g.line(3, 11, 8, 8, T.a[1]); g.set(12, 3, T.y[2]); g.set(13, 5, T.a[2]); g.set(4, 13, T.a[1]); });
SK('rejuvenation', (g, T) => { g.line(8, 13, 8, 5, T.g[1]); g.rect(4, 6, 4, 2, T.g[2]); g.rect(8, 3, 4, 2, T.g[2]); g.rect(9, 8, 3, 2, T.g[1]); g.set(5, 5, T.w); g.set(11, 2, T.w); cross(g, 12, 11, 1, T.y[2], T.w); });
SK('hymn_of_light', (g, T) => { g.ball(5, 11, 1.8, T.y, '#ffffff'); g.line(7, 11, 7, 3, T.y[2]); g.rect(7, 3, 4, 2, T.y[2]); ring(g, 8, 8, 5.6, 6.4, T.a[1], an => an > 0.4 && an < 2.4); ring(g, 8, 8, 4.4, 5, T.w, an => an > 0.4 && an < 2.4); });
SK('binding_prayer', (g, T) => { for (let k = 0; k < 4; k++) { g.line(4 + k * 3, 3, 4 + k * 3, 13, T.y[k % 2 ? 1 : 2]); } g.rect(3, 6, 10, 1, T.a[2]); g.rect(3, 10, 10, 1, T.a[1]); g.rect(7, 7, 2, 2, T.w); });
SK('wrath_mantle', (g, T) => { g.rect(4, 3, 8, 9, T.y[1]); g.rect(5, 2, 6, 2, T.y[2]); g.rect(7, 4, 2, 7, T.w); g.rect(3, 11, 10, 2, T.y[0]); bolt(g, [[2, 6], [4, 8]], T.d[2]); bolt(g, [[13, 6], [11, 8]], T.d[2]); g.set(2, 5, T.d[1]); g.set(14, 5, T.d[1]); });
SK('seraphs_descent', (g, T) => { for (let k = 0; k < 3; k++) { g.line(7 - k, 8 + k, 2 + k * 0.3 | 0, 3 + k * 2, T.w); g.line(9 + k, 8 + k, 14 - (k * 0.3 | 0), 3 + k * 2, T.w); } g.rect(7, 4, 2, 7, T.y[2]); g.disc(8, 3, 1.6, T.y[2]); ring(g, 8, 2.4, 2.2, 2.8, T.w); g.rect(6, 11, 4, 2, T.y[1]); });

/* ============================ ASSASSIN : Shadowblade ============================ */
SK('shadow_slash', (g, T) => { g.each((x, y) => { const d1 = Math.hypot(x + .5 - 8, y + .5 - 13.5), d2 = Math.hypot(x + .5 - 8, y + .5 - 16); if (d1 > 10 || d2 < 9 || y < 3) return null; return d1 > 8.8 ? T.a[2] : T.p[1]; }); g.line(3, 11, 6, 8, T.p[2]); g.set(12, 9, T.w); g.set(4, 5, T.p[2]); });
SK('shadow_step', (g, T) => { g.rect(4, 4, 3, 8, T.p[0]); g.rect(5, 4, 1, 8, T.p[1]); g.rect(9, 3, 3, 9, T.s[1]); g.rect(10, 3, 1, 9, T.s[2]); g.set(10, 2, T.w); for (let k = 0; k < 3; k++) g.line(2, 6 + k * 2, 4, 6 + k * 2, T.p[2]); g.set(7, 8, T.a[2]); });
SK('gouge', (g, T) => { g.line(3, 11, 11, 5, T.s[1]); g.line(4, 11, 12, 5, T.s[2]); g.set(13, 4, T.w); g.rect(2, 11, 3, 2, T.k[1]); drop(g, 11, 8, T.d[2], T.d[1]); drop(g, 13, 10, T.d[1], T.d[2]); });
SK('knife_fan', (g, T) => { for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.32; blade(g, 8 + Math.round(Math.cos(a) * 2), 13 + Math.round(Math.sin(a) * 2), 8 + Math.round(Math.cos(a) * 9), 13 + Math.round(Math.sin(a) * 9), T); } g.rect(7, 12, 3, 2, T.k[1]); });
SK('shade_rush', (g, T) => { for (let k = 0; k < 3; k++) { g.rect(2 + k * 4, 5 + (k % 2) * 3, 2, 5, k === 2 ? T.s[2] : T.p[k]); g.set(2 + k * 4, 4 + (k % 2) * 3, k === 2 ? T.w : T.p[2]); } blade(g, 11, 4, 14, 8, T); g.line(2, 12, 12, 12, T.p[1]); });
SK('crescent_rend', (g, T) => { g.line(3, 3, 12, 12, T.s[2]); g.line(4, 3, 12, 11, T.s[1]); g.line(12, 3, 3, 12, T.s[2]); g.line(11, 3, 3, 11, T.s[1]); star(g, 8, 8, 2, T.w, T.w); drop(g, 5, 11, T.d[2], T.d[1]); drop(g, 11, 11, T.d[2], T.d[1]); });
SK('deathblow', (g, T) => { g.line(3, 13, 12, 4, T.s[1]); g.line(4, 13, 13, 4, T.s[2]); g.set(13, 3, T.w); g.set(14, 3, T.w); g.rect(2, 12, 3, 2, T.k[1]); g.each((x, y) => (x >= 8 && x <= 13 && y >= 7 && y <= 12 && (x + y) % 2 === 0 && x + y >= 17 && x + y <= 21) ? T.d[1] : null); star(g, 12, 4, 1, T.d[2], T.w); g.set(11, 11, T.d[2]); g.set(12, 12, T.d[2]); });
SK('razor_dance', (g, T) => { ring(g, 8, 8, 4, 5.4, (x, y, d) => d > 4.8 ? T.a[2] : T.s[1], an => an > 0.2 && an < 1.2); ring(g, 8, 8, 4, 5.4, T.s[2], an => an < -2.6 || an > -1.2); blade(g, 8, 8, 13, 5, T); blade(g, 8, 8, 3, 11, T); g.disc(8, 8, 1.2, T.p[2]); });
SK('death_mark', (g, T) => { g.disc(8, 7, 4, T.s[2]); g.rect(5, 10, 6, 3, T.s[1]); g.rect(6, 7, 1, 2, T.d[0]); g.rect(9, 7, 1, 2, T.d[0]); g.set(8, 10, T.d[0]); g.rect(6, 13, 1, 1, T.s[0]); g.rect(9, 13, 1, 1, T.s[0]); g.set(7, 6, T.w); g.set(8, 3, T.d[2]); g.set(11, 4, T.p[2]); });
SK('killing_spree', (g, T) => { for (let k = 0; k < 3; k++) { bolt(g, [[3 + k * 3, 12], [5 + k * 3, 6], [3 + k * 3 + 3, 3]], k === 1 ? T.d[2] : T.p[2]); g.set(5 + k * 3, 6, T.w); } drop(g, 12, 9, T.d[2], T.d[1]); });
SK('thousand_shadows', (g, T) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.line(8 + Math.round(Math.cos(a) * 2), 8 + Math.round(Math.sin(a) * 2), 8 + Math.round(Math.cos(a) * 6), 8 + Math.round(Math.sin(a) * 6), k % 2 ? T.p[2] : T.s[2]); } g.disc(8, 8, 2, T.p[0]); g.set(7, 7, T.d[2]); g.set(9, 7, T.d[2]); g.set(8, 8, T.w); });

/* ============================ ASSASSIN : Venomcraft ============================ */
SK('venom_dart', (g, T) => { g.line(3, 12, 11, 5, T.k[2]); g.line(11, 5, 13, 3, T.s[2]); g.set(13, 3, T.w); g.set(3, 11, T.g[2]); g.set(2, 12, T.g[1]); ring(g, 11, 11, 1.2, 2.6, T.g[1]); g.set(11, 11, T.g[2]); g.set(13, 9, T.g[2]); drop(g, 6, 7, T.g[2], T.g[1]); });
SK('caltrops', (g, T) => { for (const [x, y] of [[4, 9], [9, 10], [7, 5]]) { g.set(x, y - 2, T.s[2]); g.set(x - 1, y, T.s[1]); g.set(x + 1, y, T.s[1]); g.set(x, y + 1, T.s[0]); g.set(x, y - 1, T.s[2]); } g.rect(2, 13, 12, 1, T.k[0]); g.set(12, 6, T.a[2]); });
SK('smoke_bomb', (g, T) => { g.disc(5, 9, 3, T.p[1]); g.disc(10, 9, 3.2, T.p[1]); g.disc(8, 6, 3.4, T.p[2]); g.rect(4, 10, 9, 3, T.p[0]); g.set(6, 5, T.a[2]); g.set(9, 4, T.a[2]); g.ball(8, 13, 1.6, ramp('#333'), false); g.set(8, 12, T.y[2]); });
SK('toxic_cloud', (g, T) => { g.disc(5, 8, 3, T.g[1]); g.disc(10, 8, 3.2, T.g[1]); g.disc(8, 5.5, 3.4, T.g[2]); g.rect(4, 9, 9, 3, T.g[0]); g.set(5, 6, T.w); g.set(8, 4, T.w); g.rect(7, 8, 1, 2, T.g[0]); g.rect(10, 8, 1, 1, T.g[0]); g.set(6, 8, T.d[2]); });
SK('garrote', (g, T) => { ring(g, 8, 8, 3.2, 4.2, T.s[2]); g.line(4, 12, 2, 14, T.k[2]); g.line(12, 12, 14, 14, T.k[2]); g.rect(1, 13, 2, 2, T.k[1]); g.rect(13, 13, 2, 2, T.k[1]); g.set(8, 8, T.d[1]); g.set(8, 4, T.d[2]); g.set(5, 5, T.g[2]); });
SK('snare_trap', (g, T) => { ring(g, 8, 9, 3.4, 4.6, T.k[2]); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.set(Math.round(8 + Math.cos(a) * 4), Math.round(9 + Math.sin(a) * 3.4), T.s[2]); } g.rect(7, 8, 2, 2, T.d[1]); g.line(2, 4, 6, 7, T.k[1]); g.line(14, 4, 10, 7, T.k[1]); });
SK('blinding_dust', (g, T) => { for (const [x, y, c] of [[4, 6, 1], [7, 4, 2], [10, 7, 1], [6, 9, 2], [11, 11, 1], [4, 12, 2], [9, 12, 1]]) g.disc(x, y, 1.6, c === 2 ? T.y[2] : T.y[0]); g.set(8, 7, T.w); g.set(5, 5, T.w); g.rect(2, 8, 3, 1, T.a[1]); });
SK('shadow_doubles', (g, T) => { g.rect(3, 4, 3, 8, T.p[0]); g.disc(4.5, 3.5, 1.8, T.p[1]); g.rect(7, 3, 4, 9, T.s[1]); g.disc(9, 3, 2, T.s[2]); g.rect(12, 4, 2, 8, T.p[0]); g.set(8, 4, T.d[2]); g.set(10, 4, T.d[2]); g.set(13, 5, T.p[2]); });
SK('venom_coat', (g, T) => { blade(g, 3, 12, 12, 3, T); for (let k = 0; k < 4; k++) drop(g, 5 + k * 2, 10 - k * 2 + 1, T.g[2], T.g[1]); g.rect(2, 12, 3, 2, T.k[1]); g.set(13, 2, T.w); });
SK('pounce', (g, T) => { bolt(g, [[2, 11], [5, 5], [9, 4], [12, 8]], T.p[2]); g.rect(11, 8, 3, 2, T.s[2]); g.line(12, 10, 12, 13, T.s[1]); g.line(10, 10, 10, 13, T.s[1]); g.set(13, 13, T.d[2]); g.line(3, 14, 13, 14, T.k[1]); });
SK('rain_of_daggers', (g, T) => { for (const [x, y] of [[3, 3], [7, 2], [11, 3], [5, 7], [9, 7], [13, 7], [4, 11]]) { g.line(x, y, x, y + 3, T.s[2]); g.set(x, y + 4, T.w); g.set(x, y - 1, T.g[1]); } g.rect(2, 14, 12, 1, T.g[0]); g.set(11, 11, T.g[2]); g.set(8, 11, T.g[2]); });

/* ============================ MONK : Iron Fist ============================ */
SK('palm_strike', (g, T) => { g.rect(4, 6, 6, 5, T.r[2]); g.rect(4, 6, 6, 1, T.w); for (let k = 0; k < 4; k++) g.rect(5 + k, 4, 1, 3, T.r[2]); g.rect(9, 8, 2, 2, T.r[1]); star(g, 13, 8, 1, T.y[2], T.w); g.set(3, 12, T.a[1]); g.line(1, 8, 3, 8, T.a[1]); });
SK('flying_kick', (g, T) => { g.line(3, 4, 7, 8, T.r[2]); g.line(7, 8, 13, 6, T.r[2]); g.rect(12, 5, 3, 3, T.r[1]); g.rect(12, 5, 3, 1, T.w); g.line(5, 8, 3, 12, T.r[1]); g.line(2, 5, 4, 7, T.a[1]); g.line(1, 8, 4, 10, T.a[1]); g.set(14, 4, T.y[2]); });
SK('chi_wave', (g, T) => { for (let k = 0; k < 3; k++) { ring(g, 4 + k * 2, 8, 3 + k * 0.4, 4 + k * 0.4, k === 2 ? T.w : T.y[k], an => Math.abs(an) > 1.1); } g.disc(3, 8, 1.6, T.w); g.set(14, 8, T.y[2]); });
SK('whirling_fists', (g, T) => { ring(g, 8, 8, 3.2, 5.2, (x, y, d) => d > 4.4 ? T.a[2] : T.r[1], an => an > -0.3 && an < 0.9); fist(g, 9, 3, T); g.set(3, 9, T.w); g.set(4, 11, T.a[2]); g.set(12, 12, T.a[1]); g.disc(7, 9, 1.5, T.r[0]); });
SK('sweeping_kick', (g, T) => { g.each((x, y) => { const d1 = Math.hypot(x + .5 - 8, y + .5 - 13), d2 = Math.hypot(x + .5 - 8, y + .5 - 15.5); return d1 <= 9.5 && d2 >= 8.4 && y > 4 ? (d1 > 8.4 ? T.a[2] : T.r[1]) : null; }); g.rect(11, 11, 3, 2, T.r[2]); g.rect(11, 11, 3, 1, T.w); g.set(3, 8, T.a[1]); g.set(4, 6, T.a[2]); });
SK('earth_slam', (g, T) => { fist(g, 5, 2, T); for (let x = 2; x < 14; x++) { g.set(x, 11, '#9a7a52'); g.set(x, 12, '#6b4a2a'); g.set(x, 13, '#4a3220'); } bolt(g, [[8, 10], [6, 12], [7, 14]], T.y[2]); bolt(g, [[8, 10], [10, 12], [9, 14]], T.y[2]); g.ball(3, 9, 1.4, ramp('#8a8070'), false); g.ball(13, 9, 1.4, ramp('#8a8070'), false); });
SK('dragon_palm', (g, T) => { g.bez([2, 12], [6, 2], [13, 6], (x, y, t) => { g.disc(x + .5, y + .5, 0.9 + 1.3 * t, t > 0.6 ? T.y[2] : T.r[1]); }); g.set(13, 5, T.w); g.set(12, 4, T.d[2]); g.set(14, 6, T.y[2]); g.set(12, 6, T.y[1]); g.set(10, 3, T.y[1]); g.set(7, 5, T.r[2]); });
SK('hundred_fists', (g, T) => { for (const [x, y, s] of [[2, 3, 3], [8, 2, 3], [5, 8, 4], [10, 8, 3]]) { g.rect(x, y, s + 1, s, T.r[2]); g.rect(x, y, s + 1, 1, T.w); g.rect(x - 1, y + 1, 1, 1, T.a[1]); } g.set(14, 5, T.y[2]); g.set(2, 11, T.y[2]); });
SK('tiger_pounce', (g, T) => { g.rect(4, 5, 8, 5, T.o[1]); g.rect(3, 4, 3, 3, T.o[2]); g.rect(10, 4, 3, 3, T.o[2]); g.rect(4, 5, 8, 1, T.y[2]); g.rect(6, 6, 1, 3, T.k[0]); g.rect(9, 6, 1, 3, T.k[0]); g.set(5, 7, T.w); g.set(10, 7, T.w); g.rect(7, 9, 2, 1, T.d[1]); for (let k = 0; k < 3; k++) { g.set(3 + k * 5, 11, T.s[2]); g.set(3 + k * 5, 12, T.s[1]); } g.set(8, 3, T.y[2]); });
SK('tiger_fury', (g, T) => { g.rect(5, 4, 6, 5, T.o[1]); g.rect(4, 3, 2, 2, T.o[2]); g.rect(10, 3, 2, 2, T.o[2]); g.rect(6, 5, 1, 2, T.k[0]); g.rect(9, 5, 1, 2, T.k[0]); g.set(6, 5, T.y[2]); g.set(9, 5, T.y[2]); g.rect(7, 8, 2, 1, T.d[1]); flameG(g, 4, 13, 5, T); flameG(g, 12, 13, 5, T); flameG(g, 8, 13, 3, T); });
SK('nine_dragon_fist', (g, T) => { fist(g, 1, 6, T); for (let k = 0; k < 3; k++) g.bez([8, 7 + k * 2], [11, 3 + k * 4], [14, 7 + k * 2], (x, y, t) => { g.set(x, y, k === 1 ? T.y[2] : T.o[1]); g.set(x, y + 1, T.o[0]); }); g.set(14, 4, T.w); g.set(14, 12, T.w); g.set(14, 8, T.d[2]); });

/* ============================ MONK : Inner Spirit ============================ */
SK('qi_burst', (g, T) => { g.disc(8, 8, 3, T.y[2]); g.disc(8, 8, 1.8, T.w); rays(g, 8, 8, 4, 6, 8, T.o[2]); g.set(2, 2, T.a[2]); g.set(13, 13, T.a[2]); });
SK('meditation', (g, T) => { g.disc(8, 4.5, 2, T.r[2]); g.rect(6, 6, 4, 4, T.r[1]); g.rect(3, 10, 10, 2, T.r[1]); g.rect(3, 10, 10, 1, T.r[2]); g.line(5, 9, 11, 9, T.r[0]); ring(g, 8, 4.5, 3.4, 4.2, T.i[1], an => an > 0.3 && an < 2.8); g.set(3, 3, T.a[2]); g.set(13, 3, T.a[2]); });
SK('diamond_body', (g, T) => { for (let k = 0; k < 6; k++) { g.rect(8 - k - 1, 3 + k, k * 2 + 2, 1, k < 2 ? T.i[2] : T.i[1]); } for (let k = 0; k < 5; k++) g.rect(8 - 5 + k, 9 + k, (5 - k) * 2, 1, T.i[1]); g.set(6, 5, T.w); g.set(7, 4, T.w); g.line(8, 4, 8, 12, T.i[0]); });
SK('palm_counter', (g, T) => { g.rect(5, 5, 6, 6, T.r[2]); g.rect(5, 5, 6, 1, T.w); for (let k = 0; k < 4; k++) g.rect(5 + k + (k > 1 ? 1 : 0), 3, 1, 3, T.r[2]); ring(g, 8, 8, 6, 7, T.i[2], an => an > -0.7 && an < 0.7); g.set(13, 8, T.w); g.set(2, 11, T.y[2]); g.set(3, 12, T.y[1]); });
SK('spirit_aura', (g, T) => { g.disc(8, 8, 2.2, T.w); ring(g, 8, 8, 3.2, 4.4, T.i[1]); ring(g, 8, 8, 5.2, 6.4, T.i[2], an => (Math.floor((an + 3.2) * 2)) % 3 === 0); rays(g, 8, 8, 3, 4, 8, T.w, 0.4); });
SK('chi_mandala', (g, T) => { ring(g, 8, 8, 5.2, 6.3, T.y[2]); ring(g, 8, 8, 3.4, 4.2, T.y[1]); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.set(Math.round(8 + Math.cos(a) * 4.8), Math.round(8 + Math.sin(a) * 4.8), T.w); } star(g, 8, 8, 2, T.o[2], T.w); });
SK('qi_barrier', (g, T) => { ring(g, 8, 8, 5.2, 6.4, T.i[2]); g.each((x, y) => { const d = Math.hypot(x + .5 - 8, y + .5 - 8); return d < 5.2 && (x + y) % 2 === 0 ? T.i[0] : null; }); g.disc(8, 8, 1.8, T.w); g.set(5, 4, T.w); g.set(11, 12, T.y[2]); });
SK('stunning_palm', (g, T) => { g.rect(2, 7, 4, 3, T.r[1]); g.rect(5, 6, 5, 4, T.r[2]); g.rect(5, 6, 5, 1, T.w); g.rect(10, 7, 1, 2, T.r[1]); star(g, 13, 7, 2, T.y[2], T.w); g.set(13, 11, T.y[1]); g.set(4, 3, T.y[2]); g.set(8, 3, T.y[1]); g.set(11, 3, T.y[2]); });
SK('cloud_step', (g, T) => { g.disc(5, 11, 2.6, T.i[1]); g.disc(8, 10, 3, T.i[2]); g.disc(11, 11, 2.4, T.i[1]); g.rect(4, 11, 9, 2, T.i[0]); g.rect(7, 3, 2, 4, T.r[2]); g.disc(8, 3, 1.4, T.r[2]); g.set(8, 2, T.w); g.set(4, 6, T.a[2]); g.set(12, 6, T.a[1]); });
SK('reflecting_palm', (g, T) => { g.rect(3, 5, 5, 6, T.r[2]); g.rect(3, 5, 5, 1, T.w); for (let k = 0; k < 3; k++) g.rect(4 + k, 3, 1, 3, T.r[2]); ring(g, 11, 8, 2.2, 3.2, T.i[2]); g.line(9, 5, 13, 11, T.s[2]); g.line(13, 5, 9, 11, T.s[1]); g.set(12, 8, T.w); });
SK('celestial_ascension', (g, T) => { g.disc(8, 4, 1.8, T.y[2]); g.rect(6, 6, 4, 4, T.y[1]); g.rect(4, 10, 8, 2, T.y[2]); g.line(3, 8, 6, 7, T.y[1]); g.line(13, 8, 10, 7, T.y[1]); ring(g, 8, 4, 3.2, 4, T.w); rays(g, 8, 8, 6, 7, 8, T.a[2], 0.4); g.rect(7, 12, 2, 2, T.i[2]); g.set(3, 13, T.i[1]); g.set(13, 13, T.i[1]); });
})();
