/* SINBOUND icons_items2: parametric pixel-art painters for the item overhaul. Every icon is drawn by code from a spec
   {k: kind, v: shape variant, m: material colour, a: accent colour, o: ornament} stored in D.ICSPEC[itemId] (see items2.js).
   Painters work on the 16x16 Buf of icons.js (exported through SB.Icons._x); weapons are drawn along the bottom-left -> top-right diagonal.
   SB.Icons2.unique() hashes every generated icon so the catalog can prove that no two items share the same pixels. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, I = SB.Icons, X = I && I._x;
if (!X) return;
const { def, Buf, mix, ramp } = X;
const sh = (c, t) => mix(c, t < 0 ? '#000000' : '#ffffff', Math.abs(t));
const R5 = c => [sh(c, -0.55), sh(c, -0.28), c, sh(c, 0.32), sh(c, 0.7)];            // dark .. highlight
const WOOD = R5('#8a5a2d'), LEATHER = R5('#7a4a2a'), CLOTH = R5('#a07840');
const clampi = (v, a, b) => Math.max(a, Math.min(b, v));
const P_ = (g, i, p, c, x0, y0) => g.set((x0 == null ? 3 : x0) + i + p, (y0 == null ? 12 : y0) - i + p, c); // axis pixel: i along the diagonal, p across it

/* ---------------- weapons ---------------- */
function hilt(g, s, M, A, i0) { // grip, guard and pommel along the axis; i0 = where the blade starts
  const G = s.guard || 'bar', w = s.gw == null ? 2 : s.gw;
  for (let i = -1; i <= 1; i++) P_(g, i, 0, i === 0 ? WOOD[3] : WOOD[2]);
  P_(g, 0, 1, WOOD[1]); P_(g, -1, 1, WOOD[0]);
  const pom = s.pom || 'ball'; if (pom === 'ball') { P_(g, -2, 0, A[3]); P_(g, -2, 1, A[1]); } else if (pom === 'ring') { P_(g, -2, 0, A[3]); P_(g, -3, 0, A[1]); P_(g, -2, -1, A[3]); } else if (pom === 'spike') { P_(g, -2, 0, M[3]); P_(g, -3, 0, M[4]); } else if (pom === 'gem') { P_(g, -2, 0, '#ff5a7a'); P_(g, -2, 1, A[1]); } else P_(g, -2, 0, A[2]);
  if (G === 'none') return;
  const gi = 2;
  if (G === 'bar' || G === 'wing' || G === 'hook') for (let p = -w; p <= w; p++) P_(g, gi, p, p < 0 ? A[4] : p === 0 ? A[3] : A[2]);
  if (G === 'wing') { P_(g, gi + 1, -w, A[3]); P_(g, gi + 1, w, A[2]); P_(g, gi + 1, -w - 1, A[4]); }
  if (G === 'hook') { P_(g, gi - 1, -w, A[3]); P_(g, gi - 1, w, A[2]); }
  if (G === 'disc') { for (let p = -1; p <= 1; p++) for (let i = gi - 1; i <= gi; i++) P_(g, i, p, p < 0 ? A[4] : A[2]); P_(g, gi, -2, A[3]); P_(g, gi, 2, A[1]); }
  if (G === 'tsuba') { for (let p = -2; p <= 2; p++) P_(g, gi, p, Math.abs(p) === 2 ? A[1] : A[3]); }
  if (G === 'cup') { for (let p = -2; p <= 2; p++) P_(g, gi, p, A[3]); P_(g, gi + 1, -2, A[4]); P_(g, gi + 1, 2, A[2]); P_(g, gi - 1, 0, A[1]); }
}
function blade(g, s, M, i0, L) { // L steps long, width s.w (0 = 1px), curve, fuller, serrated, wavy, tip
  const w = s.w == null ? 0.5 : s.w, cv = s.curve || 0, fu = s.fuller, wv = s.wave, se = s.serr;
  for (let k = 0; k < L; k++) {
    const t = k / (L - 1), taper = s.taper == null ? 0.3 : s.taper;
    let hw = w * (t > 1 - taper ? Math.max(0, (1 - t) / taper) : 1); hw = Math.round(hw * 2) / 2;
    const off = Math.round(cv * t * t * 2.2) + (wv ? Math.round(Math.sin(k * 1.3) * 0.9) : 0), i = i0 + k;
    const lo = -Math.floor(hw + 0.01), hi = Math.floor(hw + 0.51);
    for (let p = lo; p <= hi; p++) {
      let c = p < 0 ? M[4] : p === 0 ? M[3] : M[1];
      if (fu && p === 0 && k > 1 && k < L - 2) c = M[1];
      if (hw === 0) c = k % 2 ? M[4] : M[3];
      P_(g, i, p + off, c);
    }
    if (se && k > 1 && k < L - 1 && k % 2 === 0) P_(g, i, hi + 1 + off, M[2]);
    if (s.dbl && hw >= 1) P_(g, i, hi + 1 + off, M[1]);
  }
  const tip = L - 1 + i0; P_(g, tip + 1, Math.round(cv * 2.2), '#ffffff');
}
const PAINT = {};
PAINT.sword = (g, s, P) => { const L = s.L || 8; hilt(g, s, P.m, P.a, 3); blade(g, s, P.m, 3, L); if (s.gem) P_(g, 2, 0, P.g[3]); if (s.rune) { P_(g, 5, 0, P.g[3]); P_(g, 7, 0, P.g[3]); } };
PAINT.dagger = (g, s, P) => { const L = s.L || 5; hilt(Object.assign(g), Object.assign({ guard: s.guard || 'bar', gw: 1, pom: s.pom }, {}), P.m, P.a, 3); blade(g, Object.assign({ w: 0.5, taper: 0.5 }, s), P.m, 3, L); if (s.gem) P_(g, 2, 0, P.g[3]); };
PAINT.axe = (g, s, P) => {
  const H = s.H || 11; for (let i = -2; i <= H; i++) { P_(g, i, 0, i % 3 === 0 ? WOOD[4] : WOOD[3]); P_(g, i, 1, WOOD[1]); }
  P_(g, -3, 0, P.a[3]); const st = s.st || 'single', hi = H - 3, M = P.m;
  const side = (sg, n, ext) => { for (let k = 0; k < n; k++) for (let e = 1; e <= ext - (st === 'crescent' ? Math.abs(k - (n - 1) / 2) | 0 : st === 'cleaver' ? 0 : (k < 1 || k > n - 2 ? 1 : 0)); e++) P_(g, hi + k + (st === 'crescent' ? 0 : 0), sg * e, e === ext ? M[4] : sg < 0 ? M[3] : M[1]); };
  if (st === 'single' || st === 'cleaver' || st === 'spiked') side(-1, s.n || 4, s.ext || 3);
  if (st === 'double' || st === 'crescent') { side(-1, s.n || 4, s.ext || 3); side(1, s.n || 4, s.ext || 3); }
  if (st === 'spiked' || s.spike) { P_(g, H + 1, 0, M[4]); P_(g, H + 2, 0, M[3]); }
  if (s.back) { P_(g, hi + 1, 2, M[2]); P_(g, hi + 2, 2, M[1]); P_(g, hi + 1, 3, M[3]); }
  if (s.gem) P_(g, hi + 1, 0, P.g[3]);
  P_(g, hi - 1, 0, P.a[3]); P_(g, hi - 1, 1, P.a[1]);
};
PAINT.spear = (g, s, P) => {
  const H = s.H || 11; for (let i = -3; i <= H; i++) { P_(g, i, 0, i % 4 === 0 ? WOOD[4] : WOOD[3]); P_(g, i, 1, WOOD[1]); }
  const hd = s.hd || 'leaf', M = P.m, i0 = H - 1; P_(g, i0 - 1, 0, P.a[3]); P_(g, i0 - 1, 1, P.a[1]);
  if (hd === 'leaf') { const L = s.L || 4; for (let k = 0; k < L; k++) { const hw = k < 1 ? 1 : k < L - 2 ? 1 + (s.w || 0) : 0; for (let p = -hw; p <= hw; p++) P_(g, i0 + k, p, p < 0 ? M[4] : p === 0 ? M[3] : M[1]); } P_(g, i0 + L, 0, '#fff'); }
  if (hd === 'trident') { for (let p of [-2, 0, 2]) for (let k = 0; k < 3; k++) P_(g, i0 + k, p, p === -2 ? M[4] : p === 0 ? M[3] : M[2]); for (let p = -2; p <= 2; p++) P_(g, i0, p, M[2]); P_(g, i0 + 3, 0, '#fff'); P_(g, i0 + 3, -2, M[4]); P_(g, i0 + 3, 2, M[3]); }
  if (hd === 'halberd') { for (let k = 0; k < 4; k++) P_(g, i0 + k, 0, k < 3 ? M[3] : '#fff'); for (let k = 0; k < 3; k++) for (let e = 1; e <= 3 - k; e++) P_(g, i0 - 1 + k, -e, e === 3 - k ? M[4] : M[2]); P_(g, i0 + 1, 2, M[1]); P_(g, i0 + 1, 3, M[2]); }
  if (hd === 'ghost') { for (let k = 0; k < 5; k++) { const hw = k === 0 || k === 4 ? 0 : 1; for (let p = -hw; p <= hw; p++) P_(g, i0 + k, p, k % 2 ? M[3] : M[4]); } P_(g, i0 + 2, 0, P.g[3]); }
  if (hd === 'hook') { for (let k = 0; k < 4; k++) P_(g, i0 + k, 0, M[3]); P_(g, i0 + 3, -1, M[4]); P_(g, i0 + 2, -2, M[4]); P_(g, i0 + 1, -2, M[3]); P_(g, i0 + 4, 0, '#fff'); }
  if (s.flag) { for (let k = 0; k < 3; k++) for (let p = 1; p <= 2 + (k < 1 ? 1 : 0); p++) P_(g, i0 - 2 - k, p + 1, k % 2 ? P.g[2] : P.g[3]); }
};
PAINT.bow = (g, s, P) => {
  const M = P.m, cx = s.bend == null ? 14 : s.bend, top = s.top || 2, bot = s.bot || 14;
  const pts = []; for (let k = 0; k <= 16; k++) { const t = k / 16, y = top + (bot - top) * t, x = 3 + (cx - 3) * 4 * t * (1 - t) * (s.rec ? 1 : 1); pts.push([Math.round(x), Math.round(y)]); }
  for (let k = 0; k < pts.length; k++) { const [x, y] = pts[k]; g.set(x, y, k < 8 ? M[4] : M[2]); g.set(x - 1, y, k < 8 ? M[3] : M[1]); if (s.wide) g.set(x + 1, y, M[1]); }
  if (s.rec) { g.set(4, top - 1, M[4]); g.set(5, top - 1, M[3]); g.set(4, bot + 1, M[2]); g.set(5, bot + 1, M[1]); }
  const gx = Math.round(3 + (cx - 3) * 1), gy = Math.round((top + bot) / 2);
  g.rect(gx - 1, gy - 1, 2, 3, P.a[3]); g.set(gx - 1, gy, P.a[4]);
  g.line(3, top, 3, bot, '#e6dcc2');
  if (s.gem) g.set(gx, gy, P.g[3]);
  for (let k = 0; k < (s.orn || 0); k++) g.set(Math.round(3 + (cx - 3) * 0.6), top + 3 + k * 3, M[4]);
  if (s.arrow) { g.line(4, gy, 12, gy, '#d8cfb0'); g.set(13, gy, '#fff'); g.set(12, gy - 1, M[3]); g.set(12, gy + 1, M[2]); }
};
PAINT.staff = (g, s, P) => {
  const H = s.H || 10, M = P.m; for (let i = -2; i <= H; i++) { P_(g, i, 0, i % 3 === 0 ? WOOD[4] : WOOD[3]); P_(g, i, 1, WOOD[1]); }
  for (let k = 0; k < (s.rings || 0); k++) { P_(g, 2 + k * 3, 0, P.a[4]); P_(g, 2 + k * 3, 1, P.a[2]); }
  const i0 = H + 1, hd = s.hd || 'orb', cx = 3 + i0, cy = 12 - i0;
  if (hd === 'orb') { g.ball(cx + 1, cy - 1, s.r || 2.2, ramp(P.mc), '#fff'); }
  if (hd === 'crystal') { for (let k = -2; k <= 2; k++) for (let p = -(2 - Math.abs(k)); p <= 2 - Math.abs(k); p++) P_(g, i0 + 1 + k, p, p < 0 ? M[4] : p === 0 ? M[3] : M[2]); P_(g, i0 + 1, 0, '#fff'); }
  if (hd === 'crescent') { for (let a = 0.5; a < 5.8; a += 0.45) g.set(Math.round(cx + 1 + Math.cos(a) * 2.6), Math.round(cy - 1 + Math.sin(a) * 2.6), a < 3 ? M[4] : M[2]); g.set(cx + 1, cy - 1, P.g[3]); }
  if (hd === 'skull') { g.disc(cx + 1, cy - 1, 2.3, M[3]); g.set(cx, cy - 1, '#1a0f18'); g.set(cx + 2, cy - 1, '#1a0f18'); g.set(cx + 1, cy + 1, M[1]); g.set(cx + 1, cy, M[2]); }
  if (hd === 'fork') { for (let k = 0; k < 3; k++) { P_(g, i0 + k, -1, M[3]); P_(g, i0 + k, 1, M[2]); } P_(g, i0 + 3, -1, M[4]); P_(g, i0 + 3, 1, M[3]); P_(g, i0, 0, P.g[3]); P_(g, i0 + 1, 0, P.g[2]); }
  if (hd === 'flame') { g.rect(cx, cy - 1, 2, 2, P.g[2]); g.set(cx + 1, cy - 2, P.g[3]); g.set(cx + 1, cy - 3, '#ffe9a0'); g.set(cx, cy - 2, P.g[2]); g.set(cx + 2, cy, P.g[1]); }
  if (hd === 'star') { g.set(cx + 1, cy - 1, '#fff'); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.set(cx + 1 + dx, cy - 1 + dy, M[3]); g.set(cx + 1 + dx * 2, cy - 1 + dy * 2, M[2]); } }
  if (hd === 'claw') { for (const sg of [-1, 1]) { P_(g, i0, sg, M[3]); P_(g, i0 + 1, sg * 2, M[3]); P_(g, i0 + 2, sg * 2, M[4]); } P_(g, i0 + 1, 0, P.g[3]); }
  if (hd === 'eye') { g.disc(cx + 1, cy - 1, 2.4, M[3]); g.set(cx + 1, cy - 1, P.g[3]); g.set(cx, cy - 1, '#fff'); g.set(cx + 2, cy - 1, '#fff'); }
  if (hd === 'leaf') { for (let k = 0; k < 4; k++) { const hw = k === 0 || k === 3 ? 0 : 1; for (let p = -hw; p <= hw; p++) P_(g, i0 + k, p, k % 2 ? M[3] : M[4]); } P_(g, i0 + 1, 0, P.g[3]); }
  if (hd === 'cross') { P_(g, i0, 0, M[3]); P_(g, i0 + 1, 0, M[4]); P_(g, i0 + 2, 0, M[3]); P_(g, i0 + 1, -1, M[4]); P_(g, i0 + 1, 1, M[2]); P_(g, i0 + 1, -2, M[3]); P_(g, i0 + 1, 2, M[2]); }
};
PAINT.mace = (g, s, P) => {
  const H = s.H || 8, M = P.m; for (let i = -2; i <= H; i++) { P_(g, i, 0, WOOD[3]); P_(g, i, 1, WOOD[1]); } P_(g, -3, 0, P.a[3]); P_(g, 3, 0, P.a[4]); P_(g, 3, 1, P.a[2]);
  const i0 = H + 2, cx = 3 + i0 + 1, cy = 12 - i0 - 1, hd = s.hd || 'ball';
  if (hd === 'ball' || hd === 'spiked' || hd === 'star') g.ball(cx, cy, s.r || 2.4, ramp(P.mc), '#fff');
  if (hd === 'spiked' || hd === 'star') for (const [dx, dy] of [[0, -3], [0, 3], [3, 0], [-3, 0], [2, -2], [-2, 2], [2, 2], [-2, -2]].slice(0, hd === 'star' ? 8 : 4)) g.set(Math.round(cx + dx), Math.round(cy + dy), M[4]);
  if (hd === 'flanged') { for (let p = -2; p <= 2; p++) for (let k = 0; k < 3; k++) P_(g, i0 + k, p, p === 0 ? M[3] : Math.abs(p) === 2 ? M[2] : p < 0 ? M[4] : M[1]); P_(g, i0 + 3, 0, '#fff'); }
  if (hd === 'hammer') { for (let p = -2; p <= 2; p++) for (let k = 0; k < 3; k++) P_(g, i0 + k, p, p < 0 ? M[4] : p === 2 ? M[1] : M[3]); }
  if (hd === 'cross') { g.ball(cx, cy, 1.8, ramp(P.mc), '#fff'); P_(g, i0 + 2, 0, '#ffe9a0'); P_(g, i0 + 3, 0, '#ffe9a0'); P_(g, i0 + 2, -1, '#ffe9a0'); P_(g, i0 + 2, 1, '#ffe9a0'); }
  if (hd === 'flail') { g.line(cx - 2, cy + 2, cx, cy, '#9aa'); g.ball(cx + 1, cy - 1, 2, ramp(P.mc), '#fff'); g.set(cx + 3, cy - 3, M[4]); g.set(cx - 1, cy - 3, M[4]); }
  if (s.gem) g.set(cx, cy, P.g[3]);
};
PAINT.katar = (g, s, P) => {
  const M = P.m, wv = s.wave; for (let k = 0; k < (s.L || 9); k++) { const x = 5 + k, y = 11 - k, w = Math.round((s.w || 2.2) * (1 - k / (s.L || 9)) + 0.3), off = wv ? Math.round(Math.sin(k * 1.2)) : 0; for (let d = -w; d <= w; d++) g.set(x + d + off, y + d, d < 0 ? M[4] : d === 0 ? M[2] : M[1]); }
  g.line(6, 10, 5 + (s.L || 9) - 1, 12 - (s.L || 9), '#ffffff');
  g.line(2, 10, 6, 14, WOOD[3]); g.rect(2, 12, 3, 3, WOOD[2]); g.line(3, 8, 8, 13, P.a[3]); g.set(4, 8, P.a[4]); if (s.gem) { g.set(8, 12, P.g[3]); g.set(9, 6, P.g[3]); }
  if (s.twin) { g.line(7, 11, 12, 6, M[3]); }
};
PAINT.fist = (g, s, P) => {
  const M = P.m, C = P.a;
  g.rect(4, 10, 8, 4, LEATHER[2]); g.rect(4, 10, 8, 1, LEATHER[3]); g.rect(4, 13, 8, 1, LEATHER[0]); g.rect(4, 11, 8, 1, '#e8dcc0'); g.rect(4, 12, 8, 1, '#c8b890');
  g.rect(3, 5, 10, 5, M[2]); g.rect(3, 5, 10, 1, M[3]); g.rect(3, 9, 10, 1, M[0]);
  const n = s.n || 4; for (let k = 0; k < n; k++) { const x = 3 + Math.round(k * 9 / n); g.rect(x, 4, 2, 2, M[3]); if (s.spk !== 'none') { g.set(x + 1, 3, M[4]); if (s.spk === 'long') g.set(x + 1, 2, '#fff'); } g.set(x, 6, M[0]); }
  g.rect(12, 6, 2, 3, M[1]); g.rect(1, 6, 2, 3, M[2]); if (s.gem) { g.set(7, 7, P.g[3]); g.set(8, 11, P.g[3]); } if (s.band) g.rect(3, 8, 10, 1, C[3]);
};

/* ---------------- armour (front view, drawn on the 16x16 grid) ---------------- */
function mirrorSet(g, x, y, c) { g.set(x, y, c); g.set(15 - x, y, c); }
const AR = {};
AR.head = (g, s, P) => {
  const M = P.m, v = s.st || 'cap', A = P.a;
  const dome = (r, cy) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x + 0.5 - 8) / r, (y + 0.5 - cy) / (r * 0.95)); if (d <= 1 && y <= cy + (s.low || 3)) g.set(x, y, x < 7 ? M[3] : x < 10 ? M[2] : M[1]); } };
  if (v === 'cap') { dome(5.2, 8); g.rect(3, 9, 10, 1, M[0]); g.rect(4, 10, 8, 1, M[1]); g.set(6, 5, M[4]); g.set(7, 4, M[4]); }
  if (v === 'helm') { dome(5.6, 8); g.rect(3, 10, 10, 3, M[2]); g.rect(7, 8, 2, 5, M[0]); g.rect(4, 10, 3, 1, '#1a0f18'); g.rect(9, 10, 3, 1, '#1a0f18'); g.set(6, 4, M[4]); g.set(7, 3, M[4]); }
  if (v === 'great') { dome(5.8, 8); g.rect(3, 9, 10, 5, M[2]); g.rect(4, 10, 8, 1, '#0a0610'); g.rect(7, 10, 2, 4, '#0a0610'); g.rect(3, 9, 10, 1, M[3]); g.rect(3, 13, 10, 1, M[0]); for (let k = 0; k < 3; k++) g.set(5 + k * 3, 12, M[0]); }
  if (v === 'horned') { dome(5, 9); g.rect(4, 10, 8, 2, M[1]); g.rect(7, 9, 2, 4, M[0]); for (const sg of [0, 1]) { const x = sg ? 12 : 3; g.line(x + (sg ? 1 : -1), 8, x + (sg ? 2 : -2), 4, '#e8dcc0'); g.set(x + (sg ? 2 : -2), 3, '#fff'); } }
  if (v === 'crown') { g.rect(3, 9, 10, 3, M[2]); g.rect(3, 9, 10, 1, M[4]); g.rect(3, 11, 10, 1, M[0]); for (const x of [3, 6, 9, 12]) { g.rect(x, 6, 1, 3, M[3]); g.set(x, 5, M[4]); } g.set(7, 5, M[4]); g.set(8, 5, M[4]); g.set(8, 10, P.g[3]); g.set(5, 10, P.g[2]); g.set(11, 10, P.g[2]); }
  if (v === 'hood') { g.poly ? 0 : 0; for (let y = 2; y < 14; y++) { const hw = y < 6 ? y - 1 : y < 11 ? 5 - (y - 6) * 0 : 5 + (y - 11); for (let x = 8 - hw; x < 8 + hw; x++) if (x >= 1 && x < 15) g.set(x, y, x < 7 ? M[3] : x < 10 ? M[2] : M[1]); } g.rect(5, 6, 6, 5, '#1a0f18'); g.rect(6, 7, 4, 3, '#caa07c'); g.set(6, 8, '#1a0f18'); g.set(9, 8, '#1a0f18'); }
  if (v === 'coif') { dome(5.5, 8); g.rect(2, 9, 12, 5, M[2]); g.rect(5, 8, 6, 4, '#caa07c'); g.set(6, 9, '#1a0f18'); g.set(9, 9, '#1a0f18'); for (let y = 4; y < 14; y += 2) for (let x = 3 + (y % 4); x < 13; x += 3) g.set(x, y, M[4]); }
  if (v === 'feather') { dome(4.8, 9); g.rect(4, 10, 8, 2, M[1]); for (let k = 0; k < 5; k++) { g.set(9 + k * 0, 5 - k + 1, A[3]); g.set(10 + (k > 2 ? 1 : 0), 4 - k + 3, A[4]); } g.line(10, 6, 14, 1, A[4]); g.line(11, 6, 14, 2, A[3]); }
  if (v === 'circlet') { g.rect(3, 8, 10, 2, M[3]); g.rect(3, 8, 10, 1, M[4]); g.set(8, 7, P.g[3]); g.set(8, 6, P.g[4]); g.set(7, 8, P.g[2]); g.rect(4, 10, 8, 3, '#2a1a14'); g.rect(5, 10, 6, 3, '#caa07c'); }
  if (v === 'mask') { for (let y = 3; y < 14; y++) { const hw = y < 6 ? 3 + (y - 3) : y < 10 ? 6 : 6 - (y - 9); for (let x = 8 - hw; x < 8 + hw; x++) g.set(x, y, x < 7 ? M[3] : M[2]); } g.rect(4, 7, 3, 1, '#1a0f18'); g.rect(9, 7, 3, 1, '#1a0f18'); g.rect(7, 10, 2, 3, '#1a0f18'); g.set(5, 6, A[3]); g.set(10, 6, A[3]); }
  if (s.gem && v !== 'crown' && v !== 'circlet') g.set(8, 5, P.g[3]);
  if (s.trim) g.rect(3, 12, 10, 1, A[3]);
};
AR.chest = (g, s, P) => {
  const M = P.m, v = s.st || 'tunic', A = P.a, body = (x0, x1, y0, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g.set(x, y, x < 7 ? c[3] : x < 10 ? c[2] : c[1]); };
  if (v === 'tunic') { body(3, 12, 3, 14, M); g.rect(1, 3, 2, 6, M[2]); g.rect(13, 3, 2, 6, M[1]); g.rect(6, 3, 4, 2, '#caa07c'); g.rect(3, 10, 10, 1, A[2]); g.set(8, 10, A[4]); }
  if (v === 'mail') { body(3, 12, 3, 14, M); g.rect(1, 3, 2, 7, M[2]); g.rect(13, 3, 2, 7, M[1]); for (let y = 4; y < 14; y += 2) for (let x = 3 + (y % 4 === 0 ? 0 : 1); x < 13; x += 2) g.set(x, y, M[4]); g.rect(6, 3, 4, 2, '#caa07c'); g.rect(3, 12, 10, 1, A[2]); }
  if (v === 'plate') { body(3, 12, 4, 14, M); g.rect(0, 3, 4, 4, M[3]); g.rect(12, 3, 4, 4, M[2]); g.rect(0, 3, 4, 1, M[4]); g.rect(12, 3, 4, 1, M[3]); g.rect(7, 4, 2, 9, M[4]); g.rect(4, 8, 8, 1, M[0]); g.rect(4, 12, 8, 1, M[0]); g.rect(6, 3, 4, 1, '#caa07c'); }
  if (v === 'robe') { for (let y = 3; y <= 14; y++) { const hw = 3 + (y > 8 ? (y - 8) * 0.6 : 0); for (let x = Math.round(8 - hw); x < Math.round(8 + hw); x++) g.set(x, y, x < 7 ? M[3] : x < 10 ? M[2] : M[1]); } g.rect(1, 3, 2, 8, M[2]); g.rect(13, 3, 2, 8, M[1]); g.rect(5, 9, 6, 1, A[3]); g.rect(7, 3, 2, 11, A[2]); g.set(7, 3, A[4]); g.rect(6, 3, 4, 1, '#caa07c'); }
  if (v === 'brigand') { body(3, 12, 3, 14, M); g.rect(1, 3, 2, 6, LEATHER[2]); g.rect(13, 3, 2, 6, LEATHER[1]); for (let y = 4; y < 13; y += 3) for (let x = 4; x < 12; x += 3) g.set(x, y, A[4]); g.rect(3, 12, 10, 1, LEATHER[0]); g.rect(7, 3, 2, 10, LEATHER[1]); g.rect(6, 3, 4, 1, '#caa07c'); }
  if (v === 'cuirass') { body(4, 11, 3, 13, M); g.rect(2, 4, 2, 5, M[2]); g.rect(12, 4, 2, 5, M[1]); g.rect(5, 6, 6, 1, M[4]); g.rect(5, 9, 6, 1, M[0]); g.rect(7, 3, 2, 10, A[3]); g.rect(4, 13, 8, 1, A[2]); g.rect(6, 3, 4, 1, '#caa07c'); }
  if (v === 'cloak') { for (let y = 2; y <= 14; y++) { const hw = 3 + Math.min(4, (y - 2) * 0.55); for (let x = Math.round(8 - hw); x < Math.round(8 + hw); x++) g.set(x, y, x < 7 ? M[3] : x < 10 ? M[2] : M[1]); } g.rect(5, 2, 6, 2, A[3]); g.set(8, 3, P.g[3]); g.rect(7, 4, 2, 10, M[0]); }
  if (s.gem) g.set(8, 7, P.g[3]); if (s.trim) { g.rect(3, 13, 10, 1, A[3]); }
};
AR.hands = (g, s, P) => {
  const M = P.m, v = s.st || 'glove', A = P.a;
  const hand = (ox, mir) => { const X = x => mir ? 15 - x : x; const c = (a, b) => mir ? M[a] : M[b];
    for (let y = 4; y < 12; y++) for (let x = 0; x < 6; x++) g.set(X(ox + x), y, x < 2 ? c(3, 3) : x < 4 ? M[2] : M[1]);
    for (let k = 0; k < 4; k++) { g.rect(X(ox + k * 1.4 | 0), 1 + (k === 1 || k === 2 ? 0 : 1), 1, 4, M[3]); g.set(X(ox + k * 1.4 | 0), 1 + (k === 1 || k === 2 ? 0 : 1), M[4]); }
    g.rect(X(ox + 5), 6, 1, 3, M[2]); g.rect(X(ox - 1 + (mir ? 2 : 0)), 12, 7, 2, A[2]); g.rect(X(ox), 12, 6, 1, A[3]); };
  if (v === 'glove') { hand(1, false); hand(9, true); }
  if (v === 'gauntlet') { hand(1, false); hand(9, true); g.rect(1, 3, 6, 1, M[4]); g.rect(9, 3, 6, 1, M[3]); for (const x of [2, 4, 10, 12]) g.set(x, 7, M[4]); }
  if (v === 'bracer') { for (const ox of [1, 9]) { g.rect(ox, 3, 6, 10, M[2]); g.rect(ox, 3, 2, 10, M[3]); g.rect(ox + 5, 3, 1, 10, M[1]); g.rect(ox, 3, 6, 1, A[3]); g.rect(ox, 12, 6, 1, A[3]); g.set(ox + 2, 7, P.g[3]); g.set(ox + 3, 7, P.g[2]); } }
  if (v === 'claw') { hand(1, false); hand(9, true); for (const x of [1, 3, 10, 12]) { g.set(x, 0, '#fff'); g.set(x, 1, M[4]); } }
  if (v === 'wrap') { for (const ox of [1, 9]) { g.rect(ox, 5, 6, 8, CLOTH[2]); for (let y = 5; y < 13; y += 2) g.rect(ox, y, 6, 1, CLOTH[4]); g.rect(ox, 5, 6, 1, M[3]); g.rect(ox, 12, 6, 1, M[2]); } }
  if (s.gem) { g.set(3, 8, P.g[3]); g.set(12, 8, P.g[3]); }
};
AR.legs = (g, s, P) => {
  const M = P.m, v = s.st || 'pants', A = P.a;
  const leg = (x0, x1, y0, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g.set(x, y, x === x0 ? c[3] : x === x1 ? c[1] : c[2]); };
  if (v === 'pants') { g.rect(3, 2, 10, 2, A[2]); leg(3, 7, 4, 14, M); leg(9, 12, 4, 14, M); g.rect(3, 2, 10, 1, A[3]); g.set(8, 3, A[4]); g.rect(3, 12, 5, 1, M[0]); g.rect(9, 12, 4, 1, M[0]); }
  if (v === 'greaves') { g.rect(3, 2, 10, 2, A[2]); leg(3, 7, 4, 14, M); leg(9, 12, 4, 14, M); g.rect(3, 8, 5, 2, M[4]); g.rect(9, 8, 4, 2, M[3]); g.rect(3, 13, 5, 1, M[0]); g.rect(9, 13, 4, 1, M[0]); g.rect(3, 2, 10, 1, M[4]); }
  if (v === 'tassets') { for (let k = 0; k < 4; k++) g.rect(2 + k * 3, 3, 3, 8 + (k === 1 || k === 2 ? 2 : 0), k < 2 ? M[3] : M[2]); g.rect(2, 2, 12, 2, A[3]); g.rect(2, 2, 12, 1, A[4]); for (let k = 0; k < 4; k++) g.rect(2 + k * 3, 3, 1, 8, M[4]); }
  if (v === 'skirt') { for (let y = 3; y <= 13; y++) { const hw = 3 + (y - 3) * 0.45; for (let x = Math.round(8 - hw); x < Math.round(8 + hw); x++) g.set(x, y, (x + y) % 5 === 0 ? M[4] : x < 8 ? M[3] : M[2]); } g.rect(4, 2, 8, 2, A[3]); g.set(8, 3, P.g[3]); g.rect(4, 13, 8, 1, A[2]); }
  if (v === 'kilt') { g.rect(3, 2, 10, 2, A[2]); for (let y = 4; y <= 10; y++) for (let x = 3; x < 13; x++) g.set(x, y, (x % 3 === 0) ? M[4] : x < 8 ? M[3] : M[1]); leg(4, 7, 11, 14, LEATHER); leg(9, 11, 11, 14, LEATHER); }
  if (v === 'chaps') { g.rect(3, 2, 10, 2, LEATHER[1]); leg(3, 7, 4, 14, M); leg(9, 12, 4, 14, M); g.rect(7, 4, 2, 8, '#1a0f18'); for (let y = 5; y < 13; y += 2) { g.set(7, y, A[4]); g.set(8, y, A[4]); } }
  if (s.gem) g.set(8, 5, P.g[3]); if (s.trim) g.rect(3, 14, 10, 1, A[3]);
};
AR.feet = (g, s, P) => {
  const M = P.m, v = s.st || 'boots', A = P.a;
  const boot = (ox, mir) => { const X = x => mir ? 15 - x : x; const h = v === 'high' ? 11 : v === 'sandal' ? 4 : 8;
    for (let y = 13 - h; y <= 13; y++) for (let x = 0; x < 5; x++) g.set(X(ox + x), y, x < 2 ? M[3] : x < 4 ? M[2] : M[1]);
    for (let x = 0; x < 8; x++) { g.set(X(ox + x), 12, x < 3 ? M[3] : M[2]); g.set(X(ox + x), 13, M[1]); } for (let x = 0; x < 8; x++) g.set(X(ox + x), 14, '#2a1a10');
    g.rect(X(ox), 13 - h, 5, 1, A[3]); if (v === 'plated' || v === 'sabaton') { g.rect(X(ox + 5 * (mir ? 0 : 1) - (mir ? 0 : 0)), 10, 3, 3, M[4]); g.rect(X(ox + 1), 8, 3, 1, M[4]); g.rect(X(ox + 1), 10, 3, 1, M[0]); }
    if (v === 'sandal') { for (let k = 0; k < 3; k++) g.rect(X(ox), 9 + k, 5, 1, k % 2 ? M[1] : LEATHER[3]); } if (v === 'wing') { g.set(X(ox - 1), 6, '#fff'); g.set(X(ox - 2), 5, '#fff'); g.set(X(ox - 1), 5, A[4]); g.set(X(ox), 7, A[4]); }
    if (v === 'fur') { for (let x = 0; x < 5; x++) g.set(X(ox + x), 13 - h, '#f0ead8'); }
    if (s.gem) g.set(X(ox + 2), 10, P.g[3]); };
  boot(1, false); boot(9, true);
};
AR.acc = (g, s, P) => {
  const M = P.m, v = s.st || 'ring', A = P.a, G = P.g;
  const gem = (cx, cy, sh) => { if (sh === 'round') { g.disc(cx, cy, 1.4, G[3]); g.set(cx - 1, cy - 1, '#fff'); } else if (sh === 'square') { g.rect(cx - 1, cy - 1, 3, 3, G[3]); g.set(cx - 1, cy - 1, '#fff'); g.set(cx + 1, cy + 1, G[1]); } else if (sh === 'tear') { g.set(cx, cy - 2, G[4]); g.rect(cx - 1, cy - 1, 3, 2, G[3]); g.rect(cx - 1, cy + 1, 3, 1, G[2]); g.set(cx, cy + 2, G[1]); } else if (sh === 'tri') { g.set(cx, cy - 1, G[4]); g.rect(cx - 1, cy, 3, 1, G[3]); g.rect(cx - 2, cy + 1, 5, 1, G[2]); } else if (sh === 'skull') { g.disc(cx, cy, 1.8, '#efe6d0'); g.set(cx - 1, cy, '#1a0f18'); g.set(cx + 1, cy, '#1a0f18'); g.set(cx, cy + 1, '#8a7a60'); } else if (sh === 'eye') { g.rect(cx - 2, cy, 5, 1, '#fff'); g.set(cx - 1, cy - 1, '#fff'); g.set(cx, cy - 1, '#fff'); g.set(cx + 1, cy - 1, '#fff'); g.set(cx, cy, G[3]); g.set(cx - 1, cy + 1, '#fff'); g.set(cx + 1, cy + 1, '#fff'); } else if (sh === 'cross') { g.set(cx, cy - 2, G[4]); g.rect(cx - 1, cy - 1, 3, 1, G[3]); g.rect(cx, cy, 1, 3, G[3]); } else if (sh === 'flame') { g.set(cx, cy - 2, G[4]); g.rect(cx - 1, cy - 1, 3, 2, G[3]); g.set(cx, cy + 1, G[2]); g.set(cx - 1, cy, G[4]); } else { g.set(cx, cy, G[3]); g.set(cx - 1, cy, G[2]); g.set(cx + 1, cy, G[2]); g.set(cx, cy - 1, G[4]); g.set(cx, cy + 1, G[1]); } };
  if (v === 'ring') { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot((x + 0.5 - 8) / 5.2, (y + 0.5 - 9.5) / 5.4); if (d <= 1 && d >= 0.62) g.set(x, y, (x + y) < 16 ? M[4] : x < 8 ? M[3] : M[1]); } if (s.band) g.rect(3, 9, 10, 1, A[3]); gem(8, 3, s.gs || 'round'); for (const dx of [-2, 2]) if (s.side) g.set(8 + dx, 4, M[4]); g.rect(6, 4, 4, 1, M[4]); }
  if (v === 'amulet') { for (let k = 0; k <= 8; k++) { const x = 2 + k, y = 2 + Math.round(5 * (1 - Math.abs(k - 4) / 4) * 0.0) + Math.round(Math.sin(k / 8 * Math.PI) * 4); g.set(x, y, k % 2 ? M[4] : M[2]); g.set(15 - x, y, k % 2 ? M[4] : M[2]); } g.set(8, 7, M[4]); g.rect(7, 7, 2, 1, A[3]); gem(8, 10, s.gs || 'round'); if (s.frame) { g.rect(6, 8, 5, 1, A[3]); g.rect(6, 12, 5, 1, A[2]); } }
  if (v === 'charm') { g.line(8, 1, 8, 5, A[3]); g.set(7, 2, A[4]); g.set(9, 2, A[2]); gem(8, 9, s.gs || 'round'); for (let y = 5; y < 14; y++) for (let x = 3; x < 13; x++) { const d = Math.hypot((x + 0.5 - 8) / 4.8, (y + 0.5 - 9) / 4.6); if (d <= 1 && d > 0.78) g.set(x, y, M[3]); } }
  if (v === 'brooch') { for (let y = 2; y < 15; y++) for (let x = 2; x < 14; x++) { const d = Math.hypot((x + 0.5 - 8) / 5.8, (y + 0.5 - 8.5) / 5.8); if (d <= 1) g.set(x, y, d > 0.8 ? M[4] : d > 0.55 ? M[2] : M[0]); } gem(8, 8, s.gs || 'round'); for (const [dx, dy] of [[0, -6], [0, 6], [-6, 0], [6, 0]]) g.set(8 + dx, 8 + dy, M[4]); }
  if (v === 'earring') { for (const ox of [4, 11]) { g.line(ox, 1, ox, 4, M[3]); g.set(ox - 1, 4, M[2]); g.set(ox + 1, 4, M[2]); gem(ox, 8, s.gs || 'tear'); g.rect(ox - 2, 5, 5, 1, M[4]); } }
  if (v === 'bracelet') { for (let y = 3; y < 14; y++) for (let x = 1; x < 15; x++) { const d = Math.hypot((x + 0.5 - 8) / 7, (y + 0.5 - 8.5) / 4.6); if (d <= 1 && d > 0.62) g.set(x, y, y < 8 ? M[4] : M[1]); } gem(8, 4, s.gs || 'square'); gem(4, 6, 'round'); gem(12, 6, 'round'); g.rect(3, 12, 10, 1, A[3]); }
  if (v === 'belt') { g.rect(0, 5, 16, 6, LEATHER[2]); g.rect(0, 5, 16, 1, LEATHER[3]); g.rect(0, 10, 16, 1, LEATHER[0]); for (let x = 1; x < 16; x += 3) g.set(x, 7, A[4]); g.rect(5, 4, 6, 8, M[3]); g.rect(5, 4, 6, 1, M[4]); g.rect(5, 11, 6, 1, M[1]); gem(8, 8, s.gs || 'square'); }
  if (v === 'cape') { for (let y = 1; y < 15; y++) { const hw = 3 + Math.min(4, y * 0.45); for (let x = Math.round(8 - hw); x < Math.round(8 + hw); x++) g.set(x, y, x < 7 ? M[3] : x < 10 ? M[2] : M[1]); } g.rect(5, 1, 6, 2, A[3]); gem(8, 2, 'round'); g.rect(8, 3, 1, 11, M[0]); }
};
function paint(g, spec) {
  const m = spec.m || '#9aa4b4', a = spec.a || '#d9a93a', gm = spec.g || '#ff5a7a';
  const P = { m: R5(m), a: R5(a), g: R5(gm), mc: m };
  const k = spec.k, st = spec;
  if (PAINT[k]) { PAINT[k](g, st, P); return; }
  if (AR[k]) { AR[k](g, st, P); return; }
  throw new Error('icons_items2: unknown kind ' + k);
}
/* register an item icon from a spec: plate-less, outlined like the other equipment icons */
function reg(id, spec, pfx) {
  def((pfx || 'item:') + id, b => { const g = new Buf(); paint(g, spec); g.outline(mix(spec.m || '#888', '#000000', 0.78)); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); } });
}
/* hash of the finished 16x16 canvas, to prove uniqueness */
function sig(id, pfx) { const cv = I.get((pfx || 'item:') + id), cx = cv.getContext('2d'), d = cx.getImageData(0, 0, cv.width, cv.height).data; let h = 2166136261; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; }
SB.Icons2 = { paint, reg, sig, PAINT, AR, R5, unique(ids) { const seen = {}, dup = []; for (const id of ids) { const s = sig(id); (seen[s] = seen[s] || []).push(id); } for (const s in seen) if (seen[s].length > 1) dup.push(seen[s]); return { n: ids.length, uniq: Object.keys(seen).length, dup }; } };
})();
