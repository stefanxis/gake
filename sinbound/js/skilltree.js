/* SINBOUND skill trees: icons (16x16, registered as skill:<id> and sk_<id>), skill-point economy + save migration,
   and the two-tree skill panel (replaces UI.panels.skills). Part 1: icons. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, I = SB.Icons, X = I && I._x;
if (!SB.UI || !X) return;
const { def, Buf, plate, mix, ramp, eleCol } = X;
const CLSC = { swordsman: '#d9534f', archer: '#5cb85c', mage: '#5b8def', priest: '#f2dc8a', assassin: '#a974e8', monk: '#f0a43c' };
const colOf = id => { const S = D.SKILLS[id] || {}; if (S.ele) return eleCol(S.ele); const cc = (D.CLASSES[S.cls] || {}).color || CLSC[S.cls] || '#d9534f'; return mix(eleCol('phys'), cc, 0.5); };
const reg = (id, col, fn) => {
  const f = b => { const c = col(id); plate(b, c); const g = new Buf();
    fn(g, { c, r: ramp(mix(c, '#ffffff', 0.12)), a: ramp(mix(c, '#ffffff', 0.45)), s: ramp('#cfd6e2'), y: ramp('#ffd23f'), o: ramp('#ff7a3d'), w: '#fff8e8', k: ramp('#7a5230'), g: ramp('#6fcf5a'), b: ramp('#5aa0ff'), p: ramp('#a56cff'), d: ramp('#e04040'), i: ramp('#bfefff') });
    g.outline(mix(c, '#000000', 0.8)); for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); } };
  def('skill:' + id, f); def('sk_' + id, f);
};
const SKI = (id, fn) => reg(id, colOf, fn);
const ring = (g, cx, cy, r0, r1, c, skip) => g.each((x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < r0 || d > r1) return null; if (skip && skip(Math.atan2(y + 0.5 - cy, x + 0.5 - cx))) return null; return typeof c === 'function' ? c(x, y, d) : c; });
const flame = (g, x, y, h, T) => { for (let k = 0; k < h; k++) { const w = Math.max(0, Math.round((h - k) / h * 2.2)); g.rect(x - w, y - k, w * 2 + 1, 1, k < h * 0.3 ? T.o[0] : k < h * 0.7 ? T.o[1] : T.y[2]); } g.set(x, y - h, T.y[2]); };
const bolt = (g, pts, c) => { for (let i = 0; i < pts.length - 1; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c); };
const star = (g, cx, cy, n, c, c2) => { for (let k = 1; k <= n; k++) { g.set(cx - k, cy, c); g.set(cx + k, cy, c); g.set(cx, cy - k, c); g.set(cx, cy + k, c); } g.set(cx, cy, c2 || '#fff8e8'); };
const flake = (g, cx, cy, n, c, w) => { for (let k = 1; k <= n; k++) { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) g.set(cx + dx * k, cy + dy * k, k > n - 2 ? w : c); } g.set(cx, cy, w); };
const arrowH = (g, x0, y0, x1, y1, T, fl) => { g.line(x0, y0, x1, y1, T.k[1]); const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0); g.set(x1, y1, T.w); g.set(x1 - dx, y1 - dy, T.s[2]); g.set(x1 - dx * 2, y1 - dy * 2, T.s[1]); g.set(x1 - dx + dy, y1 - dy - dx, T.s[2]); g.set(x1 - dx - dy, y1 - dy + dx, T.s[2]); g.set(x0, y0, fl || T.g[2]); g.set(x0 + dx, y0 + dy, fl || T.g[1]); };
const wolf = (g, cx, cy, T, c) => { const W = c || T.s; g.rect(cx - 3, cy - 1, 7, 5, W[1]); g.rect(cx - 2, cy - 4, 5, 3, W[1]); g.set(cx - 2, cy - 5, W[2]); g.set(cx + 2, cy - 5, W[2]); g.rect(cx - 1, cy + 3, 3, 2, W[2]); g.set(cx - 1, cy + 4, T.k[0]); g.set(cx, cy + 4, T.k[0]); g.set(cx - 2, cy - 3, T.y[2]); g.set(cx + 2, cy - 3, T.y[2]); g.set(cx - 3, cy + 1, W[0]); g.set(cx + 3, cy + 1, W[0]); g.set(cx, cy - 1, W[2]); };

/* ---------------- swordsman ---------------- */
SKI('lunge', (g, T) => { g.line(4, 8, 12, 8, T.s[1]); g.line(5, 7, 11, 7, T.s[2]); g.set(13, 8, T.w); g.set(12, 7, T.w); g.rect(3, 6, 1, 5, T.y[1]); g.rect(2, 8, 1, 1, T.k[1]); g.line(5, 5, 8, 5, T.a[1]); g.line(4, 11, 8, 11, T.a[1]); g.set(10, 5, T.a[2]); });
SKI('whirlwind', (g, T) => { ring(g, 8, 8, 3.4, 5.4, (x, y, d) => d > 4.6 ? T.a[2] : T.s[1], an => an > -0.2 && an < 0.5); g.set(11, 9, T.w); g.set(12, 10, T.w); g.set(10, 10, T.w); g.set(5, 7, T.w); g.rect(7, 7, 2, 2, T.y[2]); g.line(6, 6, 9, 4, T.s[2]); });
SKI('rend', (g, T) => { g.line(3, 3, 12, 12, T.d[2]); g.line(4, 3, 12, 11, T.s[2]); g.line(12, 3, 3, 12, T.d[2]); g.line(11, 3, 3, 11, T.s[2]); g.set(8, 8, T.w); g.set(6, 11, T.d[1]); g.set(6, 12, T.d[0]); g.set(11, 6, T.d[1]); g.set(11, 7, T.d[0]); });
SKI('leap', (g, T) => { bolt(g, [[3, 10], [5, 6], [8, 4], [11, 6]], T.a[2]); g.rect(10, 7, 3, 1, T.s[1]); g.rect(10, 8, 1, 4, T.s[2]); g.rect(12, 8, 1, 3, T.s[1]); g.set(11, 12, T.y[1]); g.set(13, 12, T.y[1]); g.line(3, 13, 12, 13, T.k[1]); g.set(4, 12, T.k[2]); g.set(9, 12, T.k[2]); });
SKI('boomerang', (g, T) => { g.line(4, 4, 9, 9, T.s[2]); g.line(5, 4, 10, 9, T.s[1]); g.line(9, 9, 4, 12, T.s[2]); g.line(10, 9, 5, 12, T.s[1]); g.set(4, 4, T.w); g.set(4, 12, T.w); g.rect(7, 8, 2, 2, T.k[1]); g.set(12, 6, T.a[2]); g.set(13, 8, T.a[1]); g.set(12, 11, T.a[2]); });
SKI('riposte', (g, T) => { g.line(3, 12, 12, 3, T.s[2]); g.line(4, 12, 12, 4, T.s[1]); g.line(3, 3, 12, 12, T.s[2]); g.line(3, 4, 11, 12, T.s[1]); g.rect(3, 11, 2, 2, T.y[1]); g.rect(11, 11, 2, 2, T.y[1]); star(g, 8, 8, 3, T.y[2], T.w); });
SKI('flurry', (g, T) => { for (let k = 0; k < 3; k++) { g.line(3 + k * 3, 12, 8 + k * 3 - 2, 3, k === 1 ? T.w : T.s[2]); g.set(8 + k * 3 - 2, 3, T.w); } g.set(12, 12, T.y[2]); g.set(2, 4, T.y[2]); g.set(13, 7, T.a[2]); });
SKI('frenzy', (g, T) => { for (let k = 0; k < 3; k++) { const y = 10 - k * 3; g.line(4, y, 8, y - 3, k === 2 ? T.y[2] : T.d[1]); g.line(8, y - 3, 12, y, k === 2 ? T.y[2] : T.d[1]); g.line(4, y + 1, 8, y - 2, T.d[0]); g.line(8, y - 2, 12, y + 1, T.d[0]); } g.set(8, 3, T.w); g.set(3, 4, T.o[2]); g.set(13, 5, T.o[2]); });
SKI('ten_thousand_cuts', (g, T) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.line(8 + Math.round(Math.cos(a) * 2), 8 + Math.round(Math.sin(a) * 2), 8 + Math.round(Math.cos(a) * 6), 8 + Math.round(Math.sin(a) * 6), k % 2 ? T.a[2] : T.s[2]); } g.disc(8, 8, 1.8, T.w); g.set(2, 2, T.y[2]); g.set(13, 13, T.y[2]); g.set(13, 2, T.y[2]); g.set(2, 13, T.y[2]); });
SKI('shield_bash', (g, T) => { g.rect(3, 4, 6, 6, T.s[1]); g.rect(4, 10, 4, 2, T.s[1]); g.rect(5, 12, 2, 1, T.s[0]); g.rect(3, 4, 6, 1, T.s[2]); g.rect(3, 4, 1, 6, T.s[2]); g.rect(5, 6, 2, 2, T.y[1]); star(g, 11, 7, 2, T.y[2], T.w); g.set(13, 4, T.a[2]); g.set(13, 10, T.a[2]); });
SKI('iron_guard', (g, T) => { g.rect(3, 3, 10, 6, T.s[1]); g.rect(4, 9, 8, 2, T.s[1]); g.rect(5, 11, 6, 1, T.s[1]); g.rect(7, 12, 2, 1, T.s[0]); g.rect(3, 3, 10, 1, T.y[2]); g.rect(3, 3, 1, 6, T.y[1]); g.rect(12, 3, 1, 6, T.y[0]); g.rect(7, 4, 2, 7, T.d[1]); g.rect(5, 6, 6, 2, T.d[1]); g.set(8, 6, T.w); });
SKI('provoke', (g, T) => { g.rect(7, 3, 2, 6, T.d[2]); g.rect(7, 11, 2, 2, T.d[2]); g.rect(7, 3, 1, 6, T.w); g.line(3, 4, 5, 5, T.o[2]); g.line(3, 8, 5, 8, T.o[2]); g.line(13, 4, 11, 5, T.o[2]); g.line(13, 8, 11, 8, T.o[2]); g.set(3, 12, T.o[1]); g.set(12, 12, T.o[1]); });
SKI('second_wind', (g, T) => { g.rect(7, 4, 2, 8, T.g[2]); g.rect(4, 7, 8, 2, T.g[2]); g.rect(7, 5, 1, 6, T.w); g.rect(5, 7, 6, 1, T.w); g.line(3, 3, 5, 3, T.a[2]); g.line(11, 13, 13, 13, T.a[2]); g.set(13, 3, T.g[1]); g.set(3, 13, T.g[1]); g.set(12, 4, T.g[2]); });
SKI('shockwave', (g, T) => { g.rect(3, 6, 2, 4, T.s[1]); g.set(4, 7, T.w); for (let k = 0; k < 3; k++) ring(g, 3, 8, 3 + k * 2.6, 4.1 + k * 2.6, k === 0 ? T.w : k === 1 ? T.y[2] : T.y[1], an => Math.abs(an) > 0.95); });
SKI('thorns', (g, T) => { g.disc(8, 8, 3, T.k[1]); g.disc(8, 8, 1.6, T.k[2]); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.line(8 + Math.round(Math.cos(a) * 3), 8 + Math.round(Math.sin(a) * 3), 8 + Math.round(Math.cos(a) * 6), 8 + Math.round(Math.sin(a) * 6), k % 2 ? T.g[2] : T.g[1]); } });
SKI('war_banner', (g, T) => { g.rect(4, 2, 1, 11, T.k[2]); g.rect(3, 12, 3, 1, T.k[0]); g.rect(5, 3, 8, 6, T.d[1]); g.rect(5, 3, 8, 1, T.d[2]); g.rect(5, 8, 8, 1, T.d[0]); g.rect(8, 5, 2, 2, T.y[2]); g.set(13, 4, T.d[1]); g.set(13, 7, T.d[1]); g.set(4, 2, T.y[2]); });
SKI('stomp', (g, T) => { ring(g, 8, 10, 2.5, 3.6, T.y[2], an => an < 0.1 && an > -3); ring(g, 8, 10, 5, 6, T.y[1], an => an < 0.1 && an > -3); g.rect(6, 3, 4, 4, T.s[1]); g.rect(5, 6, 6, 2, T.s[2]); g.rect(6, 8, 4, 1, T.s[0]); bolt(g, [[3, 12], [5, 10], [4, 8]], T.k[2]); bolt(g, [[13, 12], [11, 10], [12, 8]], T.k[2]); });
SKI('avatar_of_war', (g, T) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.line(8 + Math.round(Math.cos(a) * 5), 8 + Math.round(Math.sin(a) * 5), 8 + Math.round(Math.cos(a) * 7), 8 + Math.round(Math.sin(a) * 7), T.y[1]); } g.rect(6, 4, 4, 3, T.y[2]); g.set(5, 3, T.w); g.set(10, 3, T.w); g.rect(5, 7, 6, 4, T.y[1]); g.rect(4, 7, 1, 3, T.y[2]); g.rect(11, 7, 1, 3, T.y[2]); g.rect(6, 11, 2, 2, T.k[1]); g.rect(8, 11, 2, 2, T.k[1]); g.set(7, 5, T.d[2]); g.set(8, 5, T.d[2]); });

/* ---------------- archer ---------------- */
SKI('seeker', (g, T) => { bolt(g, [[3, 11], [5, 6], [9, 4]], T.a[1]); arrowH(g, 9, 4, 12, 3, T, T.b[2]); g.set(4, 9, T.a[2]); g.set(7, 5, T.a[2]); g.disc(11, 9, 2.2, T.d[1]); g.set(11, 9, T.w); g.set(11, 6, T.d[2]); g.set(11, 12, T.d[2]); });
SKI('ricochet', (g, T) => { bolt(g, [[3, 4], [8, 12], [13, 5]], T.y[1]); g.set(3, 4, T.w); g.set(13, 5, T.w); g.set(12, 6, T.y[2]); g.set(13, 4, T.y[2]); star(g, 8, 12, 1, T.w, T.w); g.line(2, 13, 14, 13, T.k[1]); });
SKI('volley', (g, T) => { for (const [x, y] of [[3, 12], [6, 13], [9, 14]]) arrowH(g, x, y, x + 4, y - 9, T, T.g[2]); arrowH(g, 6, 12, 10, 3, T, T.g[2]); arrowH(g, 9, 13, 13, 4, T, T.g[2]); });
SKI('hunters_mark', (g, T) => { ring(g, 8, 8, 4, 5.4, T.d[2]); g.rect(7, 2, 2, 3, T.d[2]); g.rect(7, 11, 2, 3, T.d[2]); g.rect(2, 7, 3, 2, T.d[2]); g.rect(11, 7, 3, 2, T.d[2]); g.rect(7, 7, 2, 2, T.w); });
SKI('bomb_arrow', (g, T) => { arrowH(g, 2, 13, 11, 4, T, T.d[2]); g.disc(10, 9, 3, T.k[0]); g.disc(10, 9, 2, '#34302c'); g.set(9, 8, T.s[1]); g.line(11, 6, 12, 4, T.y[1]); g.set(12, 3, T.o[2]); g.set(13, 4, T.y[2]); g.set(11, 3, T.w); });
SKI('snipe', (g, T) => { g.line(2, 8, 14, 8, T.y[1]); g.line(2, 7, 14, 7, T.w); ring(g, 8, 8, 4, 5, T.s[2]); g.rect(7, 3, 2, 2, T.s[2]); g.rect(7, 11, 2, 2, T.s[2]); g.rect(7, 7, 2, 2, T.d[2]); });
SKI('steady_aim', (g, T) => { g.each((x, y) => { const dx = (x + 0.5 - 8) / 5.6, dy = (y + 0.5 - 8) / 3.1, d = dx * dx + dy * dy; if (d > 1) return null; return d > 0.7 ? T.y[2] : T.s[2]; }); g.disc(8, 8, 2.2, T.b[1]); g.disc(8, 8, 1.1, T.k[0]); g.set(7, 7, T.w); g.set(8, 3, T.y[1]); g.set(8, 13, T.y[1]); });
SKI('sunpiercer', (g, T) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.4; g.line(8 + Math.round(Math.cos(a) * 3), 6 + Math.round(Math.sin(a) * 3), 8 + Math.round(Math.cos(a) * 5), 6 + Math.round(Math.sin(a) * 5), T.y[1]); } g.disc(8, 6, 2.5, T.y[2]); g.disc(8, 6, 1.3, T.w); g.rect(7, 8, 2, 6, T.o[2]); g.rect(7, 8, 1, 6, T.w); g.set(7, 13, T.y[2]); g.set(8, 13, T.y[2]); });
SKI('poison_arrow', (g, T) => { arrowH(g, 2, 13, 10, 5, T, T.g[2]); g.set(5, 4, T.g[2]); g.set(5, 5, T.g[1]); g.set(4, 5, T.g[1]); g.set(5, 6, T.g[0]); g.rect(11, 8, 2, 3, T.g[2]); g.set(12, 11, T.g[1]); g.set(11, 8, T.w); g.rect(12, 12, 1, 1, T.g[1]); });
SKI('net_shot', (g, T) => { ring(g, 8, 8, 4.4, 5.6, T.k[2]); for (let k = 3; k <= 12; k += 3) { g.line(k, 3, k, 12, T.k[2]); g.line(3, k, 12, k, T.k[2]); } g.line(4, 4, 12, 12, T.k[1]); g.line(12, 4, 4, 12, T.k[1]); g.set(8, 8, T.y[2]); });
SKI('vanish', (g, T) => { g.disc(6, 9, 3.2, T.p[1]); g.disc(10, 9, 3, T.p[1]); g.disc(8, 6.5, 3.2, T.p[2]); g.rect(4, 10, 9, 2, T.p[0]); g.set(5, 8, T.a[2]); g.set(9, 5, T.a[2]); star(g, 12, 3, 1, T.w, T.w); star(g, 3, 4, 1, T.w, T.w); });
SKI('bear_trap', (g, T) => { for (let k = 0; k < 5; k++) { g.set(3 + k * 2, 5, T.s[2]); g.set(3 + k * 2, 6, T.s[1]); g.set(4 + k * 2, 11, T.s[2]); g.set(4 + k * 2, 10, T.s[1]); } g.rect(2, 7, 12, 1, T.s[0]); g.rect(2, 8, 12, 1, T.s[0]); g.rect(2, 7, 12, 1, T.s[1]); g.rect(7, 8, 2, 2, T.d[1]); g.set(2, 9, T.k[1]); g.set(13, 9, T.k[1]); g.set(3, 12, T.k[0]); g.set(12, 12, T.k[0]); });
SKI('call_wolf', (g, T) => { wolf(g, 8, 8, T); g.set(3, 4, T.b[2]); g.set(12, 4, T.b[2]); g.set(4, 12, T.b[2]); });
SKI('fire_trap', (g, T) => { g.each((x, y) => { const dx = (x + 0.5 - 8) / 6, dy = (y + 0.5 - 11) / 2.4; return dx * dx + dy * dy <= 1 ? T.k[1] : null; }); flame(g, 8, 10, 7, T); flame(g, 5, 10, 4, T); flame(g, 11, 10, 4, T); });
SKI('decoy', (g, T) => { g.rect(7, 4, 2, 9, T.k[1]); g.rect(3, 6, 10, 2, T.k[1]); g.rect(5, 6, 6, 5, T.y[1]); g.disc(8, 3.5, 2.3, T.y[2]); g.set(8, 3, T.d[1]); g.set(7, 3, T.k[0]); g.set(9, 3, T.k[0]); g.set(4, 9, T.y[1]); g.set(12, 9, T.y[1]); g.set(3, 13, T.k[0]); g.set(12, 13, T.k[0]); });
SKI('turret', (g, T) => { g.rect(5, 8, 6, 5, T.k[1]); g.rect(5, 8, 6, 1, T.k[2]); g.rect(4, 12, 8, 2, T.k[0]); g.rect(7, 6, 2, 2, T.k[2]); g.line(3, 4, 7, 4, T.s[1]); g.line(3, 4, 3, 7, T.s[1]); g.line(11, 4, 7, 4, T.s[1]); g.line(11, 4, 11, 7, T.s[1]); arrowH(g, 7, 7, 8, 1, T, T.y[2]); g.set(7, 10, T.s[0]); });
SKI('freeze_trap', (g, T) => { g.each((x, y) => { const dx = (x + 0.5 - 8) / 6.2, dy = (y + 0.5 - 8) / 5.2; const d = dx * dx + dy * dy; return d <= 1 ? (d > 0.75 ? T.i[1] : T.k[0]) : null; }); flake(g, 8, 8, 3, T.i[2], T.w); });
SKI('spirit_stampede', (g, T) => { wolf(g, 9, 7, T, T.i); wolf(g, 5, 11, T, T.b); g.set(2, 12, T.i[2]); g.set(3, 13, T.i[1]); g.set(13, 3, T.w); g.set(3, 5, T.i[2]); g.line(2, 8, 4, 8, T.i[1]); });

/* ---------------- mage ---------------- */
SKI('flame_wall', (g, T) => { for (const [x, h] of [[3, 6], [6, 9], [9, 8], [12, 6]]) flame(g, x, 13, h, T); g.line(2, 13, 13, 13, T.k[1]); });
SKI('fire_orbs', (g, T) => { ring(g, 8, 8, 4.4, 5.2, T.o[0]); for (const [x, y] of [[8, 3], [3, 10], [12, 10]]) { g.ball(x + 0.5, y + 0.5, 2.2, ramp('#ff9a3d'), false); g.set(x, y, T.y[2]); } });
SKI('flame_breath', (g, T) => { g.rect(2, 7, 3, 3, T.s[1]); for (let k = 0; k < 9; k++) { const x = 5 + k, hh = Math.round(0.5 + k * 0.45); for (let y = 8 - hh; y <= 8 + hh; y++) g.set(x, y, k < 3 ? T.y[2] : k < 6 ? T.o[2] : T.o[1]); } g.set(13, 3, T.o[1]); g.set(13, 13, T.o[1]); g.set(14, 8, T.o[0]); });
SKI('ball_lightning', (g, T) => { for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.line(8 + Math.round(Math.cos(a) * 3), 8 + Math.round(Math.sin(a) * 3), 8 + Math.round(Math.cos(a) * 6 + (k % 2 ? 1 : -1)), 8 + Math.round(Math.sin(a) * 6), k % 2 ? T.y[2] : T.w); } g.disc(8, 8, 2.8, T.y[2]); g.disc(8, 8, 1.6, T.w); });
SKI('searing_ray', (g, T) => { g.rect(2, 7, 10, 3, T.d[1]); g.rect(2, 8, 10, 1, T.y[2]); g.rect(2, 8, 10, 1, T.w); star(g, 12, 8, 2, T.y[2], T.w); g.set(5, 5, T.o[2]); g.set(8, 11, T.o[2]); g.set(13, 5, T.o[1]); g.set(13, 11, T.o[1]); });
SKI('thunderstorm', (g, T) => { g.disc(5, 5, 2.8, T.s[0]); g.disc(8.5, 4.5, 3.2, T.s[1]); g.disc(11.5, 5.5, 2.6, T.s[0]); g.rect(3, 6, 11, 2, T.s[1]); bolt(g, [[9, 8], [7, 10], [9, 11], [6, 14]], T.y[2]); g.set(5, 11, T.b[2]); g.set(12, 11, T.b[2]); g.set(12, 13, T.b[1]); });
SKI('detonate', (g, T) => { for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, r = k % 2 ? 4 : 6.4; g.line(8, 8, 8 + Math.round(Math.cos(a) * r), 8 + Math.round(Math.sin(a) * r), k % 2 ? T.o[1] : T.y[2]); } g.disc(8, 8, 2.6, T.w); g.disc(8, 8, 1.5, T.d[2]); });
SKI('meteor_swarm', (g, T) => { for (const [x, y, s] of [[10, 4, 2], [5, 8, 1.7], [11, 11, 1.5]]) { g.line(x, y, x - 5, y - 3, T.o[1]); g.line(x, y + 1, x - 4, y - 2, T.y[1]); g.ball(x + 0.5, y + 0.5, s + 0.8, ramp('#b0452a'), false); g.set(x, y, T.y[2]); } });
SKI('ice_spikes', (g, T) => { for (const [x, h] of [[3, 5], [6, 8], [9, 10], [12, 6]]) for (let k = 0; k < h; k++) { const w = k < h * 0.5 ? 1 : 0; g.rect(x - w, 13 - k, w * 2 + 1, 1, k > h * 0.75 ? T.w : k > h * 0.35 ? T.i[2] : T.i[1]); } g.line(2, 13, 13, 13, T.b[0]); });
SKI('blink', (g, T) => { g.rect(10, 4, 3, 3, T.p[2]); g.rect(9, 7, 5, 5, T.p[1]); g.rect(10, 12, 1, 1, T.p[0]); g.rect(12, 12, 1, 1, T.p[0]); for (let k = 0; k < 4; k++) g.line(2, 5 + k * 2, 7 - k, 5 + k * 2, k % 2 ? T.p[0] : T.a[1]); g.set(11, 5, T.w); g.set(3, 4, T.w); g.set(2, 12, T.a[2]); });
SKI('arcane_barrier', (g, T) => { ring(g, 8, 8, 5.2, 6.4, T.b[2]); ring(g, 8, 8, 0, 5.2, (x, y, d) => d > 4 ? T.b[1] : T.b[0]); for (const [x0, y0, x1, y1] of [[8, 3, 8, 13], [4, 5, 12, 11], [4, 11, 12, 5]]) g.line(x0, y0, x1, y1, T.a[1]); g.rect(7, 7, 2, 2, T.w); });
SKI('gravity_well', (g, T) => { for (let t = 0; t < 36; t++) { const a = t * 0.5, r = 1 + t * 0.15; g.set(8 + Math.round(Math.cos(a) * r), 8 + Math.round(Math.sin(a) * r * 0.9), t < 14 ? T.w : t < 26 ? T.p[2] : T.p[1]); } g.disc(8, 8, 1.4, '#120a1c'); });
SKI('mana_siphon', (g, T) => { g.ball(4.5, 11.5, 2.6, ramp('#5aa0ff'), false); g.set(3, 10, T.w); bolt(g, [[12, 3], [10, 5], [11, 7], [8, 9], [6, 10]], T.p[2]); g.set(13, 3, T.p[1]); g.set(12, 6, T.b[2]); g.set(9, 7, T.b[2]); g.disc(12.5, 3.5, 1.5, T.p[2]); });
SKI('ice_prison', (g, T) => { g.rect(3, 3, 10, 10, T.i[1]); g.rect(3, 3, 10, 1, T.w); g.rect(3, 3, 1, 10, T.i[2]); g.rect(12, 3, 1, 10, T.i[0]); g.rect(3, 12, 10, 1, T.i[0]); g.rect(7, 5, 2, 2, T.s[1]); g.rect(6, 7, 4, 4, T.s[0]); g.set(5, 5, T.w); g.set(10, 4, T.w); });
SKI('mirror_image', (g, T) => { g.rect(3, 4, 4, 3, T.p[2]); g.rect(2, 7, 6, 5, T.p[1]); g.rect(9, 4, 4, 3, T.a[1]); g.rect(8, 7, 6, 5, T.a[0]); g.line(8, 3, 8, 13, T.w); g.set(5, 5, T.w); g.set(11, 5, T.w); });
SKI('chrono_field', (g, T) => { ring(g, 8, 8, 5, 6.2, T.p[2]); g.line(8, 8, 8, 4, T.w); g.line(8, 8, 11, 9, T.a[2]); for (const [x, y] of [[8, 3], [13, 8], [8, 13], [3, 8]]) g.set(x, y, T.y[2]); g.set(8, 8, T.y[2]); g.set(11, 4, T.a[1]); g.set(4, 11, T.a[1]); });
SKI('glacial_aura', (g, T) => { ring(g, 8, 8, 5.2, 6.2, T.i[1]); flake(g, 8, 8, 3, T.i[2], T.w); for (const [x, y] of [[8, 2], [8, 13], [2, 8], [13, 8]]) g.set(x, y, T.w); });
SKI('absolute_zero', (g, T) => { for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const ex = Math.round(Math.cos(a) * 6), ey = Math.round(Math.sin(a) * 6); g.line(8, 8, 8 + ex, 8 + ey, T.i[2]); g.line(8 + Math.round(ex * 0.6) - 1, 8 + Math.round(ey * 0.6), 8 + Math.round(ex * 0.6) + 1, 8 + Math.round(ey * 0.6), T.w); } g.disc(8, 8, 1.8, T.w); g.set(3, 3, T.w); g.set(13, 13, T.w); g.set(13, 3, T.i[2]); g.set(3, 13, T.i[2]); });

/* ---------------- passives: icon key = skill:<passive id> / sk_<id> ---------------- */
const PAS = { atk: 'sword', matk: 'orb', crit: 'cross', critDmg: 'cross', aspd: 'bolt', maxHp: 'heart', maxMp: 'drop', mdef: 'shield', def: 'shield', dodge: 'feather', xp: 'star', cdr: 'hourglass', move: 'boot', dmgFire: 'fire', dmgIce: 'ice', dmgLightning: 'zap', allDmg: 'sword', leech: 'heart', hp: 'heart' };
const PCOL = { sword: '#d9534f', orb: '#a56cff', cross: '#ffd23f', bolt: '#ffe94d', heart: '#e04050', drop: '#4a8ef0', shield: '#7a98c0', feather: '#8ad0a0', star: '#ffd23f', hourglass: '#c0a8ff', boot: '#b08a5a', fire: '#ff7a3d', ice: '#7fd8ff', zap: '#ffe94d' };
const PG = {
  sword: (g, T) => { g.line(4, 12, 11, 5, T.s[2]); g.line(5, 12, 12, 5, T.s[1]); g.set(12, 4, T.w); g.rect(3, 11, 3, 1, T.y[1]); g.rect(4, 12, 1, 2, T.k[1]); g.set(11, 9, T.d[2]); g.set(11, 10, T.d[2]); g.set(10, 11, T.d[2]); g.set(12, 10, T.d[2]); },
  orb: (g, T) => { g.ball(8, 8.5, 4.4, ramp('#a56cff'), true); g.set(6, 6, T.w); g.set(12, 3, T.y[2]); g.set(3, 12, T.y[2]); },
  cross: (g, T) => { ring(g, 8, 8, 3.6, 5, T.y[2]); g.rect(7, 2, 2, 3, T.y[2]); g.rect(7, 11, 2, 3, T.y[2]); g.rect(2, 7, 3, 2, T.y[2]); g.rect(11, 7, 3, 2, T.y[2]); g.rect(7, 7, 2, 2, T.w); },
  bolt: (g, T) => { bolt(g, [[10, 2], [5, 8], [9, 8], [6, 14]], T.y[2]); bolt(g, [[11, 2], [6, 8], [10, 8], [7, 14]], T.y[1]); },
  heart: (g, T) => { g.disc(5.5, 6, 2.6, T.d[1]); g.disc(10.5, 6, 2.6, T.d[1]); for (let k = 0; k < 6; k++) g.rect(3 + k, 7 + k, 10 - 2 * k, 1, T.d[1]); g.set(5, 4, T.w); g.set(4, 5, T.d[2]); },
  drop: (g, T) => { for (let k = 0; k < 9; k++) { const w = k < 4 ? Math.floor(k / 2) : 2 + Math.floor((k - 4) / 2); g.rect(8 - w, 3 + k, w * 2 + 1, 1, k < 4 ? T.b[2] : T.b[1]); } g.disc(8, 10, 3.2, T.b[1]); g.set(7, 9, T.w); g.set(7, 10, T.a[2]); },
  shield: (g, T) => { g.rect(3, 3, 10, 6, T.s[1]); g.rect(4, 9, 8, 2, T.s[1]); g.rect(6, 11, 4, 2, T.s[1]); g.rect(3, 3, 10, 1, T.s[2]); g.rect(7, 4, 2, 7, T.b[2]); g.rect(5, 6, 6, 2, T.b[2]); },
  feather: (g, T) => { g.line(3, 13, 12, 3, T.g[2]); g.line(4, 13, 13, 4, T.g[1]); for (let k = 0; k < 6; k++) { g.set(5 + k, 11 - k - 1, T.g[2]); g.set(7 + k, 11 - k, T.g[1]); } g.set(12, 3, T.w); },
  star: (g, T) => { g.rect(7, 2, 2, 12, T.y[2]); g.rect(2, 7, 12, 2, T.y[2]); g.line(4, 4, 12, 12, T.y[1]); g.line(12, 4, 4, 12, T.y[1]); g.disc(8, 8, 2.2, T.w); },
  hourglass: (g, T) => { g.rect(4, 3, 8, 1, T.y[2]); g.rect(4, 12, 8, 1, T.y[2]); for (let k = 0; k < 4; k++) { g.rect(5 + k, 4 + k, 6 - 2 * k, 1, T.p[2]); g.rect(5 + k, 11 - k, 6 - 2 * k, 1, k > 1 ? T.y[2] : T.p[1]); } g.set(8, 8, T.y[2]); },
  boot: (g, T) => { g.rect(5, 3, 4, 7, T.k[2]); g.rect(5, 9, 8, 3, T.k[1]); g.rect(5, 12, 8, 1, T.k[0]); g.rect(5, 3, 4, 1, T.s[2]); g.set(2, 6, T.a[2]); g.line(2, 8, 4, 8, T.a[1]); g.line(2, 10, 4, 10, T.a[1]); },
  fire: (g, T) => { flame(g, 8, 13, 10, T); flame(g, 5, 13, 5, T); flame(g, 11, 13, 6, T); },
  ice: (g, T) => { flake(g, 8, 8, 5, T.i[2], T.w); },
  zap: (g, T) => { bolt(g, [[10, 2], [5, 8], [9, 8], [6, 14]], T.y[2]); g.disc(11, 11, 1.4, T.w); g.set(3, 4, T.y[2]); }
};
const passiveKind = id => { const p = D.PASSIVES[id]; if (!p || !p.stats) return 'star'; const k = Object.keys(p.stats)[0]; return PAS[k] || 'star'; };
for (const id in D.PASSIVES) { const kind = passiveKind(id); reg(id, () => mix(PCOL[kind] || '#d9b44a', '#2a2018', 0.35), (g, T) => PG[kind](g, T)); }


/* ======================= economy, rules, migration ======================= */
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
const ST = SB.SkillTree = { sel: null, confirm: false };
const cur = () => SB.G && SB.G.c;
const nodeOf = (cls, id) => (D.NODE[cls + ':' + id] || {}).node;
const treeOf = (cls, id) => (D.NODE[cls + ':' + id] || {}).tree;
const rankOf = (c, n) => n.passive ? (c.passives[n.id] || 0) : (c.skillLv[n.id] || 0);
const costOf = n => n.passive ? 1 : D.skillCost(n.id);
const isStarter = (c, id) => { const s = D.SKILLS[id]; return !!s && s.lv <= 1 && D.CLASSES[c.cls].skills.indexOf(id) >= 0; };
const freeBase = (c, n) => (!n.passive && isStarter(c, n.id)) ? 1 : 0;
const sinSkill = c => D.SINS[c.sin].skill;
const sinMax = c => (D.SKILLS[sinSkill(c)] || {}).max || 5;
ST.treePoints = (c, tree, skipId) => { let t = 0; for (const n of tree.nodes) { if (n.id === skipId) continue; t += Math.max(0, rankOf(c, n) - freeBase(c, n)) * costOf(n); } return t; };
ST.spent = c => { let t = 0; for (const tr of D.TREES[c.cls]) t += ST.treePoints(c, tr); t += Math.max(0, (c.skillLv[sinSkill(c)] || 0) - 1); return t; };
ST.total = c => D.spTotal(c.lv);
ST.hasChild = (c, tree, n) => tree.nodes.some(m => m.req.indexOf(n.id) >= 0 && rankOf(c, m) > 0);
ST.canLearn = (c, tree, n) => { // -> {ok, why}
  const r = rankOf(c, n); if (r >= n.max) return { ok: false, why: 'max' };
  if (c.lv < n.lv) return { ok: false, why: 'lv' };
  for (const q of n.req) { const m = nodeOf(c.cls, q); if (!m || rankOf(c, m) < 1) return { ok: false, why: 'prereq', need: q }; }
  if (n.need && ST.treePoints(c, tree, n.id) < n.need) return { ok: false, why: 'need' };
  if (c.sp < costOf(n)) return { ok: false, why: 'sp' };
  return { ok: true };
};
ST.canUnlearn = (c, tree, n) => {
  const r = rankOf(c, n); if (r <= freeBase(c, n)) return { ok: false, why: r ? 'free' : 'none' };
  if (r === 1 && ST.hasChild(c, tree, n)) return { ok: false, why: 'child' };
  for (const m of tree.nodes) if (m.need && rankOf(c, m) > 0 && m.id !== n.id && ST.treePoints(c, tree, m.id) - costOf(n) < m.need) return { ok: false, why: 'ultneed' };
  return { ok: true };
};
ST.autoAssign = (c, id) => { if (c.hotbar.some(h => h && h.t === 'skill' && h.id === id)) return; for (let i = 0; i < 8; i++) if (!c.hotbar[i]) { c.hotbar[i] = { t: 'skill', id }; return i; } return -1; };
ST.assign = (c, slot, id) => { if (slot < 0 || slot > 7 || !D.SKILLS[id] || !(c.skillLv[id] > 0)) return false; for (let i = 0; i < c.hotbar.length; i++) { const h = c.hotbar[i]; if (h && h.t === 'skill' && h.id === id && i !== slot) c.hotbar[i] = c.hotbar[slot] || null; } c.hotbar[slot] = { t: 'skill', id }; return true; };
ST.learn = (c, id) => {
  if (id === sinSkill(c)) { const r = c.skillLv[id] || 1; if (r >= sinMax(c) || c.sp < 1) return false; c.sp--; c.skillLv[id] = r + 1; return true; }
  const tree = treeOf(c.cls, id), n = nodeOf(c.cls, id); if (!n || !ST.canLearn(c, tree, n).ok) return false;
  c.sp -= costOf(n); const first = rankOf(c, n) === 0;
  if (n.passive) c.passives[id] = (c.passives[id] || 0) + 1; else { c.skillLv[id] = (c.skillLv[id] || 0) + 1; if (first) ST.autoAssign(c, id); }
  if (SB.Game && SB.Game.recalc && SB.G.p) SB.Game.recalc(); return true;
};
ST.unlearn = (c, id) => {
  if (id === sinSkill(c)) { const r = c.skillLv[id] || 0; if (r <= 1) return false; c.skillLv[id] = r - 1; c.sp++; return true; }
  const tree = treeOf(c.cls, id), n = nodeOf(c.cls, id); if (!n || !ST.canUnlearn(c, tree, n).ok) return false;
  c.sp += costOf(n);
  if (n.passive) { c.passives[id]--; if (c.passives[id] <= 0) delete c.passives[id]; } else { c.skillLv[id]--; if (c.skillLv[id] <= 0) { delete c.skillLv[id]; for (let i = 0; i < c.hotbar.length; i++) { const h = c.hotbar[i]; if (h && h.t === 'skill' && h.id === id) c.hotbar[i] = null; } } }
  if (SB.Game && SB.Game.recalc && SB.G.p) SB.Game.recalc(); return true;
};
ST.resetCost = c => c.lv * 30;
ST.reset = (c) => {
  const keep = {}; for (const id of D.CLASSES[c.cls].skills) if (isStarter(c, id)) keep[id] = 1; keep[sinSkill(c)] = 1;
  c.skillLv = keep; c.passives = {}; c.sp = ST.total(c);
  for (let i = 0; i < c.hotbar.length; i++) { const h = c.hotbar[i]; if (h && h.t === 'skill' && !keep[h.id]) c.hotbar[i] = null; }
  if (SB.Game && SB.Game.recalc && SB.G.p) SB.Game.recalc();
};
// save migration: recompute points from what is learned (old saves keep every rank they had, clamped to the new maximums)
ST.upgrade = c => {
  if (!c || c.skv >= 1 || !D.CLASSES[c.cls] || !D.TREES[c.cls]) return c;
  c.skillLv = c.skillLv || {}; c.passives = c.passives || {};
  for (const id in c.skillLv) { const s = D.SKILLS[id]; if (!s) { delete c.skillLv[id]; continue; } c.skillLv[id] = Math.max(1, Math.min(s.max || 5, c.skillLv[id] | 0)); }
  for (const id in c.passives) { const p = D.PASSIVES[id]; if (!p) { delete c.passives[id]; continue; } c.passives[id] = Math.max(1, Math.min(p.max || 5, c.passives[id] | 0)); }
  for (const id of D.CLASSES[c.cls].skills) if (isStarter(c, id) && !c.skillLv[id]) c.skillLv[id] = 1;
  if (D.SINS[c.sin] && !c.skillLv[sinSkill(c)]) c.skillLv[sinSkill(c)] = 1;
  c.sp = Math.max(0, ST.total(c) - ST.spent(c)); c.skv = 1; return c;
};
const _mig = SB.migrate;
SB.migrate = function (c) { const r = _mig ? (_mig.call(this, c) || c) : c; try { ST.upgrade(r); } catch (er) { console.error('skill migrate', er); } return r; };

/* ======================= panel ======================= */
(function css() {
  if (document.getElementById('sktree-css')) return; const s = document.createElement('style'); s.id = 'sktree-css';
  s.textContent = `#win:has(.sktree){width:min(66em,98vw)}.sktree{--g:#ffd23f;font-size:1em}.skhead{display:flex;align-items:center;gap:1em;flex-wrap:wrap;padding:.3em .2em .6em;border-bottom:1px solid #3a2e22;margin-bottom:.6em}
.skpts{font-size:1.1em;letter-spacing:.03em}.skpts b{color:var(--g);font-size:1.25em;margin-left:.2em}.skhead .grow{flex:1;min-width:8em}.skcap{font-size:.78em;color:#9a8c78}
.sktrees{display:flex;gap:.8em;justify-content:center;flex-wrap:wrap}.sktr{background:linear-gradient(#25201b,#181410);border:2px solid #0a0705;box-shadow:inset 0 0 0 1px #4a3d2e,0 0 0 1px #6a5640;padding:.5em .7em .7em;width:22.4em;position:relative}
.sktr h3{margin:0;text-align:center;color:var(--tc);font-size:1.15em;letter-spacing:.08em;text-shadow:0 1px 0 #000}.sktr .sub{text-align:center;color:#8a7e6c;font-size:.74em;margin-bottom:.15em}.sktr .skspent{text-align:center;font-size:.8em;color:#b8ab96;margin-bottom:.35em}.sktr .skspent b{color:var(--g)}
.skgrid{position:relative;width:21em;height:21em;margin:0 auto;display:grid;grid-template-columns:repeat(5,4.2em);grid-template-rows:repeat(5,4.2em);place-items:center}.skarr{position:absolute;left:0;top:0;width:21em;height:21em;pointer-events:none}
.stn{position:relative;width:3.3em;height:3.3em;background:#14100c;border:2px solid #4a443c;box-shadow:inset 0 0 0 1px #000;cursor:pointer;display:flex;align-items:center;justify-content:center;box-sizing:border-box;user-select:none}
.stn img{width:2.1em;height:2.1em;image-rendering:pixelated;pointer-events:auto}.stn.lock{filter:grayscale(1) brightness(.62)}.stn.can{border-color:#9a8a4a;animation:stpulse 1.6s ease-in-out infinite}.stn.on{border-color:var(--g);box-shadow:0 0 .5em #ffd23f99,inset 0 0 0 1px #5a4a10;background:#2a2010}
.stn.sel{outline:2px solid #fff8;outline-offset:2px}.stn.pas{border-radius:50%;width:3em;height:3em}.stn.ult{width:3.9em;height:3.9em;background:radial-gradient(#3a2a14,#120c06);border-width:3px;border-style:double}.stn.ult.on{box-shadow:0 0 .9em #ffb030cc,0 0 0 2px #7a3a10,inset 0 0 .6em #ff8a2a66}.stn.ult img{width:2.6em;height:2.6em}
.stn.ult:before,.stn.ult:after{content:"";position:absolute;width:.55em;height:.55em;background:#d9a030;transform:rotate(45deg);top:-.4em;left:calc(50% - .27em);border:1px solid #000}.stn.ult:after{top:auto;bottom:-.4em}.stn.ult.lock:before,.stn.ult.lock:after{background:#6a6a6a}
.stn .rk{position:absolute;right:-.4em;bottom:-.5em;font-size:.72em;background:#0c0906;border:1px solid #5a4e3c;color:#9a8c78;padding:0 .3em;line-height:1.35;border-radius:2px;min-width:2.2em;text-align:center;pointer-events:none}.stn.on .rk{color:var(--g);border-color:#8a7020}.stn .rk.max{background:#3a2c08;color:#ffe680}
.stn .lv{position:absolute;left:-.1em;top:-.55em;font-size:.65em;background:#0c0906;border:1px solid #4a3a3a;color:#8a7e6c;padding:0 .25em;line-height:1.3;pointer-events:none}.stn .lv.bad{color:#ff7a6a;border-color:#7a3030}
@keyframes stpulse{50%{box-shadow:0 0 .5em #ffd23f55}}.skfoot{display:flex;gap:1em;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:.8em;padding-top:.6em;border-top:1px solid #3a2e22}
.skhb{display:flex;gap:.25em;align-items:center}.sthb{position:relative;width:2.6em;height:2.6em;background:#14100c;border:1px solid #5a4e3c;display:flex;align-items:center;justify-content:center;font-size:1em}.sthb img{width:1.8em;height:1.8em;image-rendering:pixelated}.sthb i{position:absolute;left:.15em;top:0;font-size:.62em;color:#ffd23f;font-style:normal}.sthb.dragover{border-color:#fff;background:#3a3020}
.skhint{font-size:.76em;color:#8a7e6c;text-align:center;margin-top:.5em}.skbtn{background:#33261a;border:1px solid #7a6446;color:#e8dfd0;padding:.35em .9em;cursor:pointer;font:inherit}.skbtn:hover{background:#4a3624}.skbtn.warn{background:#5a1c14;border-color:#c0503a}
#sktip{position:fixed;z-index:60;display:none;max-width:22em;min-width:14em;pointer-events:none;background:linear-gradient(#241c14,#15100b);border:2px solid #0a0705;box-shadow:0 0 0 1px #8a7450,0 4px 18px #000;padding:.55em .7em;font-size:.92em;line-height:1.35;color:#e8dfd0}
#sktip h4{margin:0 0 .15em;font-size:1.05em;color:#ffd23f}#sktip .k{color:#9a8c78;font-size:.82em;text-transform:uppercase;letter-spacing:.08em}#sktip .r{display:flex;justify-content:space-between;gap:1em}#sktip .bad{color:#ff7a6a}#sktip .good{color:#8fe08a}#sktip .dim{color:#9a8c78}#sktip .u{color:#ffb030}#sktip hr{border:0;border-top:1px solid #3a2e22;margin:.35em 0}`;
  document.head.appendChild(s);
  const t = document.createElement('div'); t.id = 'sktip'; document.body.appendChild(t);
})();
const tipEl = () => document.getElementById('sktip');
const fx2 = (v, d) => (+v).toFixed(d == null ? 2 : d);
function nodeInfo(c, id) { // everything the tooltip and the node need
  if (id === sinSkill(c)) return { id, sin: true, def: D.SKILLS[id], rank: c.skillLv[id] || 1, max: sinMax(c), lv: 1, cost: 1, node: null };
  const tree = treeOf(c.cls, id), n = nodeOf(c.cls, id); if (!n) return null;
  return { id, tree, node: n, def: n.passive ? D.PASSIVES[id] : D.SKILLS[id], rank: rankOf(c, n), max: n.max, lv: n.lv, cost: costOf(n), passive: n.passive, ult: n.ult };
}
function tipHtml(id) {
  const c = cur(); if (!c) return ''; const inf = nodeInfo(c, id); if (!inf) return ''; const d = inf.def, n = inf.node, r = inf.rank, mx = inf.max;
  let h = `<h4>${inf.ult ? '★ ' : ''}${E(N(d.name))}</h4><div class="k">${inf.ult ? T('st_ult') : inf.passive ? T('st_passive') : T('st_active')}${inf.sin ? ' · Sin' : ''}${!inf.passive && d.ele ? ' · ' + d.ele : ''}</div><hr>`;
  h += `<div class="r"><span>${T('st_rank')}</span><b class="${r >= mx ? 'u' : ''}">${r} / ${mx}</b></div>`;
  if (!inf.passive) {
    const C = SB.Combat, q = C.skillParams(d, Math.max(1, r)), q2 = r >= 1 && r < mx ? C.skillParams(d, r + 1) : null; let cd = d.cd, cd2 = d.cd; try { if (SB.G.p) { cd = C.skillCd(SB.G.p, d, Math.max(1, r)); cd2 = C.skillCd(SB.G.p, d, Math.min(mx, r + 1)); } } catch (er) { /* */ }
    h += `<div class="r"><span>${T('st_mp')}</span><span>${d.mp}${d.hpCost ? ' + ' + Math.round(d.hpCost * 100) + '% HP' : ''}</span></div><div class="r"><span>${T('st_cd')}</span><span>${fx2(cd, 1)}s${q2 ? ' <span class="dim">→ ' + fx2(cd2, 1) + 's</span>' : ''}</span></div>`;
    if (q.mulL) { const hits = q.hits || q.n || q.ticks || 0; h += `<div class="r"><span>${T('st_dmg')}</span><span>×${fx2(q.mulL)}${hits > 1 && d.kind !== 'proj' ? ' (×' + hits + ')' : ''}${q2 ? ' <span class="dim">→ ×' + fx2(q2.mulL) + '</span>' : ''}</span></div>`; }
    if (q.r) h += `<div class="r"><span>${T('st_area')}</span><span>${R(q.r)}</span></div>`;
    if (q.dur) h += `<div class="r"><span>${T('st_dur')}</span><span>${fx2(q.dur, 1)}s</span></div>`;
  } else if (d.stats) { const parts = []; for (const k in d.stats) parts.push(`${k} +${fx2(d.stats[k] * Math.max(r, 1), d.stats[k] % 1 ? 1 : 0)}${r < mx && r > 0 ? ' <span class="dim">→ +' + fx2(d.stats[k] * (r + 1), d.stats[k] % 1 ? 1 : 0) + '</span>' : ''}`); h += `<div class="r"><span>${T('st_now')}</span><span>${parts.join(', ')}</span></div>`; }
  h += `<hr><div>${E(N(d.desc))}</div>`;
  const rq = [];
  if (inf.lv > 1) rq.push(`<div class="${c.lv >= inf.lv ? 'good' : 'bad'}">${T('st_lvreq')} ${inf.lv}</div>`);
  if (n) { for (const q of n.req) { const m = nodeOf(c.cls, q), ok = m && rankOf(c, m) > 0; rq.push(`<div class="${ok ? 'good' : 'bad'}">${T('st_prereq')}: ${E(N(m && (m.passive ? D.PASSIVES[q] : D.SKILLS[q]).name))}</div>`); }
    if (n.need) { const have = ST.treePoints(c, inf.tree, n.id); rq.push(`<div class="${have >= n.need ? 'good' : 'bad'}">${n.need} ${T('st_need')} (${have})</div>`); } }
  if (rq.length) h += `<hr><div class="k">${T('st_req')}</div>${rq.join('')}`;
  h += `<hr><div class="r"><span>${T('st_cost')}</span><span>${inf.cost} ${T('st_sp')}${r >= mx ? ' · <span class="u">' + T('st_maxed') + '</span>' : ''}</span></div>`;
  if (!inf.passive && r > 0) { const slot = c.hotbar.findIndex(x => x && x.t === 'skill' && x.id === id); h += `<div class="dim">${slot >= 0 && slot < 8 ? T('st_assign') + ' ' + (slot + 1) : T('st_pick')}</div>`; }
  if (r === 0 && n && n.id && isStarter(c, id)) h += `<div class="dim">${T('st_free')}</div>`;
  return h;
}
const R = Math.round;
function placeTip(x, y) { const t = tipEl(); if (!t || t.style.display !== 'block') return; t.style.left = Math.max(4, Math.min(innerWidth - t.offsetWidth - 8, x + 16)) + 'px'; t.style.top = Math.max(4, Math.min(innerHeight - t.offsetHeight - 8, y + 16)) + 'px'; }
let hov = null, mx = 0, my = 0;
const showTip = id => { const t = tipEl(); if (!t) return; hov = id; t.innerHTML = tipHtml(id); t.style.display = 'block'; placeTip(mx, my); };
const hideTip = () => { hov = null; const t = tipEl(); if (t) t.style.display = 'none'; };
document.addEventListener('mouseover', e => { if (!SB.UI || SB.UI.modal !== 'skills') { if (hov) hideTip(); return; } const el = e.target.closest && e.target.closest('.stn[data-id]'); if (el) { mx = e.clientX; my = e.clientY; if (hov !== el.dataset.id) showTip(el.dataset.id); } else if (hov) hideTip(); }, true);
document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (hov) placeTip(mx, my); });
document.addEventListener('dragstart', hideTip, true);

const HB = c => { let h = ''; for (let i = 0; i < 8; i++) { const x = c.hotbar[i], ok = x && x.t === 'skill' && D.SKILLS[x.id]; h += `<div class="sthb" data-hbdrop="${i}" data-hbs="${i}" title="${i + 1}"><i>${i + 1}</i>${ok ? `<img class="ico" src="${SB.Icons.url('skill:' + x.id)}" alt="" draggable="false">` : (x && x.t === 'item' ? '·' : '')}</div>`; } return h; };
function nodeHtml(c, tree, n) {
  const r = rankOf(c, n), can = ST.canLearn(c, tree, n), lvBad = c.lv < n.lv, cls = ['stn', n.passive ? 'pas' : '', n.ult ? 'ult' : '', r > 0 ? 'on' : (can.ok ? 'can' : 'lock'), ST.sel === n.id ? 'sel' : ''].join(' ');
  const drag = r > 0 && !n.passive ? ` draggable="true" data-drag="skill"` : '';
  return `<div class="${cls}" data-a="stl" data-id="${n.id}" data-tree="${tree.id}"${drag} style="grid-column:${n.x + 1};grid-row:${n.y + 1}"><img class="ico" src="${SB.Icons.url('skill:' + n.id)}" alt="" draggable="false">${lvBad && r === 0 ? `<span class="lv bad">Lv${n.lv}</span>` : (n.lv > 1 && r === 0 ? `<span class="lv">Lv${n.lv}</span>` : '')}<span class="rk ${r >= n.max ? 'max' : ''}">${r}/${n.max}</span></div>`;
}
function arrows(c, tree) {
  const U = 42, H = 17; let s = `<svg class="skarr" viewBox="0 0 ${U * 5} ${U * 5}">`; const P = {}; for (const n of tree.nodes) P[n.id] = n;
  for (const n of tree.nodes) for (const q of n.req) { const a = P[q]; if (!a) continue; const x1 = (a.x + 0.5) * U, y1 = (a.y + 0.5) * U, x2 = (n.x + 0.5) * U, y2 = (n.y + 0.5) * U, dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1), ra = a.ult ? 21 : H, rb = n.ult ? 22 : H; const on = rankOf(c, a) > 0, col = on ? '#ffd23f' : '#5a5046';
    const sx = x1 + dx * (ra + 1), sy = y1 + dy * (ra + 1), ex = x2 - dx * (rb + 5), ey = y2 - dy * (rb + 5), tx = x2 - dx * (rb + 1), ty = y2 - dy * (rb + 1);
    s += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="2.5"/><polygon points="${tx},${ty} ${ex - dy * 4},${ey + dx * 4} ${ex + dy * 4},${ey - dx * 4}" fill="${col}"/>`; }
  return s + '</svg>';
}
SB.UI.panels.skills = function () {
  const c = cur(), cls = c.cls, trees = D.TREES[cls], sin = sinSkill(c), sinR = c.skillLv[sin] || 1, sd = D.SKILLS[sin];
  const secs = trees.map(tr => `<section class="sktr" style="--tc:${tr.color}"><h3>${E(N(tr.name))}</h3><div class="sub">${E(N(tr.sub))}</div><div class="skspent">${T('st_spent')} ${E(N(tr.name))}: <b>${ST.treePoints(c, tr)}</b></div><div class="skgrid">${arrows(c, tr)}${tr.nodes.map(n => nodeHtml(c, tr, n)).join('')}</div></section>`).join('');
  const sinNode = `<div class="stn ${sinR > 0 ? 'on' : 'lock'} ${ST.sel === sin ? 'sel' : ''}" data-a="stl" data-id="${sin}" data-tree="sin" draggable="true" data-drag="skill"><img class="ico" src="${SB.Icons.url('skill:' + sin)}" alt="" draggable="false"><span class="rk ${sinR >= sinMax(c) ? 'max' : ''}">${sinR}/${sinMax(c)}</span></div>`;
  const cap = D.treeCapacity(cls);
  const html = `<div class="sktree"><div class="skhead"><div class="skpts">${T('st_points')}: <b>${c.sp}</b></div><div class="grow skcap">${T('st_capacity', { n: ST.total({ lv: D.MAX_LV }), m: cap })}</div><button class="skbtn ${ST.confirm ? 'warn' : ''}" data-a="strst">${ST.confirm ? T('st_resetq') + ' (' + ST.resetCost(c) + 'g)' : T('st_reset') + ' (' + ST.resetCost(c) + 'g)'}</button></div>
    <div class="sktrees">${secs}</div><div class="skfoot"><div style="display:flex;align-items:center;gap:.6em"><span class="dim sm">${E(N(sd.name))}</span>${sinNode}</div><div class="skhb">${HB(c)}</div></div><div class="skhint">${T('st_hint')}</div></div>`;
  return { title: T('skills') + ' — ' + T('st_points') + ': ' + c.sp, html };
};
const rerender = () => { const U = SB.UI; U.dirty = true; U.render(); if (hov) showTip(hov); };
SB.UI.acts.stl = (d) => { const c = cur(); if (!c) return; const id = d.id; ST.sel = id; ST.confirm = false; const sp0 = c.sp; if (!ST.learn(c, id)) { const inf = nodeInfo(c, id); if (inf && c.sp < inf.cost && inf.rank < inf.max) SB.UI.toast(T('st_nosp'), '#f88'); } rerender(); };
SB.UI.acts.strst = () => { const c = cur(); if (!c) return; if (!ST.confirm) { ST.confirm = true; rerender(); return; } ST.confirm = false; if (ST.spent(c) === 0 && !Object.keys(c.passives).length) { rerender(); return; } const cost = ST.resetCost(c); if (c.gold < cost) { SB.UI.toast(T('no_gold'), '#f88'); rerender(); return; } c.gold -= cost; ST.reset(c); SB.UI.toast(T('st_reset'), '#7f7'); rerender(); };
document.addEventListener('contextmenu', e => {
  if (!SB.UI || SB.UI.modal !== 'skills') return; const el = e.target.closest && e.target.closest('.stn[data-id],.sthb[data-hbs]'); if (!el) return; e.preventDefault(); const c = cur(); if (!c) return;
  if (el.dataset.hbs != null) { c.hotbar[+el.dataset.hbs] = null; rerender(); return; }
  ST.sel = el.dataset.id; ST.confirm = false; const ok = ST.unlearn(c, el.dataset.id); if (!ok) { const n = nodeOf(c.cls, el.dataset.id); if (n && rankOf(c, n) > 0) { const r = ST.canUnlearn(c, treeOf(c.cls, n.id), n); if (r.why === 'child' || r.why === 'ultneed') SB.UI.toast(T('st_blocked'), '#f88'); } } rerender();
});
document.addEventListener('click', e => { if (!SB.UI || SB.UI.modal !== 'skills') return; const el = e.target.closest && e.target.closest('.sthb[data-hbs]'); if (!el || !ST.sel) return; const c = cur(); if (ST.assign(c, +el.dataset.hbs, ST.sel)) rerender(); }, true);
document.addEventListener('keydown', e => { if (!SB.UI || SB.UI.modal !== 'skills' || !ST.sel) return; if (!/^[1-8]$/.test(e.key)) return; const c = cur(); if (c && ST.assign(c, +e.key - 1, ST.sel)) { e.preventDefault(); e.stopPropagation(); rerender(); } }, true);
document.addEventListener('drop', () => { setTimeout(() => { if (SB.UI && SB.UI.modal === 'skills') rerender(); }, 0); });
})();
