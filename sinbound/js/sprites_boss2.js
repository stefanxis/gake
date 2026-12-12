/* SINBOUND sprites_boss2: the ten round-5 bosses, each composed in code from shaded ellipses, bones and polygons
   (same primitives and animation clock as the first seven bosses: idle 4 / walk 6 / attack 5 / cast 4 / hurt 2 frames).
   World bosses: warden, leviathan, roc, ignarok, colossus.  Trial bosses: overseer, pharaoh, forge, brood, matriarch. */
(function () {
'use strict';
const SB = window.SB, SP = SB.Sprites, X = SP && SP._x, D = SB.DATA;
if (!X || !D || !D.BOSSES || !D.BOSSES.wb_warden) return;
const { def, RP, hash, flame, BR, AC, TAU, PI, spike } = X;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, round = Math.round, max = Math.max, min = Math.min, pow = Math.pow;
const PAL = id => D.BOSSES[id].pal, lerp = (a, b, t) => a + (b - a) * t;
const chain = (f, pts, r0, r1, rp, ol) => { for (let i = 0; i < pts.length - 1; i++) { const t = i / (pts.length - 1); f.bone(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], lerp(r0, r1, t), rp, ol !== false); } };
const eyeG = (f, x, y, c, w, h) => { f.ell(x, y, w || 2, h || 1.4, RP(c), true); f.px(x, y, '#ffffff'); };
const glow = (f, x, y, r, c, a) => { for (let i = 0; i < 14; i++) { const t = i / 14 * TAU + (a || 0); f.px(x + cos(t) * r, y + sin(t) * r * .8, i % 2 ? c : '#ffffff'); } };
const att = P => AC(P);   /* -1 windup .. 1 strike */

/* ================================================================== WORLD-TREE WARDEN */
function drawWarden(f, P) {
  const [A, B, C] = PAL('wb_warden'), s = P.s, u = P.u * TAU, at = att(P), br = s === 'idle' ? sin(u) : 0, wk = s === 'walk', cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0;
  const bark = '#6a4a2a', barkD = '#3e2a16', leaf = '#4f8a36', sway = s === 'idle' ? sin(u) * .8 : 0, lean = at > 0 ? at * 3 : at * 1.5;
  [[-24, -26, -9], [-11, -22, -4], [10, -22, 5], [25, -26, 11]].forEach(([x1, y0, x0], i) => { const sw = wk ? sin(u + i * 1.7) * 3 : 0; f.bone(x0, y0, x1 + sw * .5, -2 - abs(sw) * .7, 6 - (i % 2), RP(i % 2 ? barkD : bark), true); f.ell(x1 + sw * .5, -1, 5, 2.2, RP(barkD), true); });
  const tx = sway + lean, tp = br * -1;
  f.poly([-17 + tx * .3, -18, -22 + tx * .5, -44, -15 + tx, -64 + tp, 15 + tx, -64 + tp, 23 + tx * .5, -44, 17 + tx * .3, -18], RP(bark), true);
  for (let i = 0; i < 7; i++) { const x = -13 + i * 4.4 + tx * .6, a = -22 - hash(i, 1, 3) * 5, b = -56 - hash(i, 2, 3) * 4; f.line(x, a, x + (hash(i, 3, 3) - .5) * 3, b, RP(barkD)[1]); if (i % 2) f.line(x + 1, a - 6, x + 1, b + 10, RP(bark)[3]); }
  f.ell(-9 + tx * .6, -34, 6, 4, RP(leaf), false); f.ell(12 + tx * .6, -50, 4.5, 3, RP(leaf), false); f.ell(5 + tx * .4, -24, 5, 2.6, RP(leaf), false);
  const fx = tx + 1, fy = -46; f.ell(fx, fy, 12, 11, RP(barkD), false); f.ell(fx, fy + 6, 6.5 + cast * 1.5, 3.4 + (at > 0 ? at * 2.4 : cast * 2), '#0e0804', false);
  for (const sg of [-1, 1]) { eyeG(f, fx + sg * 5, fy - 3, C, 3, 2); f.line(fx + sg * 8, fy - 7, fx + sg * 2, fy - 5, RP(bark)[4]); }
  for (let i = 0; i < 4; i++) f.px(fx - 4 + i * 2.6, fy + 4, '#d8c8a0');
  const arm = (sg, back) => {
    const sx = sg * 19 + tx * .6, sy = -54; let hx, hy;
    if (s === 'attack' && sg > 0) { hx = 30 + (at < 0 ? at * -6 : at * 8); hy = at < 0 ? -26 + at * 46 : -26 + at * 20; }
    else if (s === 'cast') { hx = sg * 28; hy = -58 - cast * 16; } else if (s === 'hurt') { hx = sg * 26; hy = -40; }
    else { hx = sg * 31 + (wk ? sin(u + (sg > 0 ? PI : 0)) * 3 : 0); hy = -26 + (s === 'idle' ? br * 1.2 : 0); }
    const ex = sg * 32 + tx * .4, ey = (sy + hy) / 2 - 8;
    f.bone(sx, sy, ex, ey, 5, RP(back ? barkD : bark), true); f.bone(ex, ey, hx, hy, 4, RP(back ? barkD : bark), true);
    for (let i = -1; i <= 1; i++) f.bone(hx, hy, hx + sg * 4 + i * 1.4, hy + 6 + (i === 0 ? 2 : 0), 1.4, RP(bark, .1), true);
    if (!back) f.ell((sx + ex) / 2, (sy + ey) / 2, 3.6, 2.6, RP(leaf), false);
  };
  arm(-1, true);
  const cx = tx; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = 15 + hash(i, 4, 5) * 7, x = cx + cos(a) * rr * 1.25, y = -68 + sin(a) * rr * .55 - (i % 3) * 2; f.ell(x, y, 6 + (i % 3), 4.4, RP(i % 3 ? leaf : '#69a844', i % 4 ? 0 : .12), true); }
  for (let i = 0; i < 7; i++) f.ell(cx - 14 + i * 4.6, -76 - hash(i, 5, 5) * 4, 4.6, 3.6, RP(i % 2 ? '#7cc454' : leaf), true);
  for (let i = 0; i < 5; i++) { const x = cx - 20 + i * 10, y0 = -62, L = 12 + hash(i, 6, 5) * 12; f.line(x, y0, x + sin(u + i) * 1.6, y0 + L, RP('#3a6a26')[2]); f.px(x + sin(u + i) * 1.6, y0 + L, C); }
  for (let i = 0; i < 3; i++) { const a = u * .5 + i * 2.1; f.ell(cx + cos(a) * 17, -70 + sin(a) * 4, 2.2, 2.2, RP(C), true); f.px(cx + cos(a) * 17 - 1, -71 + sin(a) * 4, '#ffffff'); }
  arm(1, false);
  if (at > .5 || cast > .6) for (let i = 0; i < 10; i++) f.px(34 + hash(i, P.i, 4) * 14, -10 - hash(i, P.i, 5) * 14, i % 2 ? C : '#cfe8a0');
}
/* ================================================================== ABYSSAL LEVIATHAN */
function drawLeviathan(f, P) {
  const [A, B, C] = PAL('wb_leviathan'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, rise = at > 0 ? at * 14 : cast * 10, lunge = at > 0 ? at * 8 : at * 3;
  f.ell(0, -1, 44, 5, RP('#2a7a9a', .2), false); for (let i = 0; i < 6; i++) f.ell(-36 + i * 14 + sin(u + i) * 2, 1 + (i % 2), 6, 1.6, RP('#9af0ff'), false);
  const N = 14, pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N, x = -42 + 62 * t + (t > .8 ? lunge * (t - .8) / .2 : 0), arch = pow(sin(PI * min(1, t * 1.08)), 1.2), y = -4 - 26 * arch - (t > .75 ? rise * (t - .75) / .25 : 0) + (s === 'walk' ? sin(u + t * 7) * 2 : s === 'idle' ? sin(u + t * 5) * 1.2 : 0), r = 3.2 + 8.4 * pow(sin(PI * min(1, t * .9 + .08)), .8); pts.push([x, y, r]); }
  for (let i = 0; i < N; i++) { const a = pts[i], b = pts[i + 1]; if (i % 2 === 0) spike(f, a[0], a[1] - a[2] + 1, -3, -9 - (i % 3) * 3, 3, RP(C, .35)); f.bone(a[0], a[1], b[0], b[1], (a[2] + b[2]) / 2, i % 2 ? A : RP(A, .1), true); }
  for (let i = 1; i < N; i++) { const a = pts[i]; f.ell(a[0] + 1, a[1] + a[2] * .5, a[2] * .62, a[2] * .36, RP('#9ad0dc'), false); if (i % 3 === 0) f.line(a[0] - 2, a[1] - a[2] * .3, a[0] + 2, a[1] + a[2] * .3, RP(B)[1]); }
  const fin = pts[6]; f.poly([fin[0] - 3, fin[1] + 3, fin[0] - 14, fin[1] + 15 + sin(u) * 2, fin[0] + 4, fin[1] + 8], RP(C, .3), true);
  const h = pts[N], hx = h[0] + 3, hy = h[1] - 1, open = at > 0 ? at : cast;
  f.ell(hx, hy, 11, 9, A, true); f.poly([hx + 2, hy - 6, hx + 20, hy - 1, hx + 21, hy + 3, hx + 3, hy + 2], RP(A, .05), true);
  f.poly([hx + 3, hy + 3 + open * 6, hx + 20, hy + 3 + open * 9, hx + 18, hy + 7 + open * 9, hx + 2, hy + 8 + open * 4], RP(B, .1), true); f.rect(round(hx + 4), round(hy + 3), 16, round(1 + open * 6), '#1a0610');
  for (let i = 0; i < 6; i++) { f.line(hx + 5 + i * 2.4, hy + 2.6, hx + 5.6 + i * 2.4, hy + 5 + open * 2, '#f4faff'); f.line(hx + 5 + i * 2.4, hy + 3 + open * 6, hx + 5.4 + i * 2.4, hy + 1 + open * 4, '#dce8f0'); }
  eyeG(f, hx + 2, hy - 3, '#ffd24a', 2.6, 2); spike(f, hx - 6, hy - 6, -7, -9, 3, RP(C, .2));
  const lx = hx + 22, ly = hy - 16 + sin(u) * 1.5; f.bone(hx + 3, hy - 8, hx + 10, hy - 17, 1, RP('#2a5a70'), true); f.bone(hx + 10, hy - 17, lx, ly + 3, .9, RP('#2a5a70'), true);
  f.ell(lx, ly + 4, 3.2 + cast, 3.2 + cast, RP(C), true); f.px(lx - 1, ly + 3, '#ffffff'); glow(f, lx, ly + 4, 6 + cast * 3, C, u);
  for (let i = 0; i < 6; i++) f.px(hx + 22 + i * 2, hy + 8 + hash(i, P.i, 7) * 6, i % 2 ? '#bfeaff' : C);
}
/* ================================================================== THUNDER ROC */
function drawRoc(f, P) {
  const [A, B, C] = PAL('wb_roc'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0;
  const fl = s === 'idle' ? sin(u) : s === 'walk' ? sin(u * 2) : s === 'attack' ? [-.9, -1, .9, .5, 0][P.i] : s === 'cast' ? -.7 : .2, by = -22 + (s === 'walk' ? -abs(sin(u * 2)) * 2 : 0) + (at > 0 ? at * 2 : 0);
  const wing = (back) => {
    const sx = -3 + (back ? -3 : 1), sy = by - 5 + (back ? 1 : 0), ph = back ? .35 : 0, flp = s === 'idle' || s === 'walk' ? sin(u * (s === 'walk' ? 2 : 1) - ph * 2) : fl, th = PI + .95 * -flp + (back ? .1 : 0), col = back ? B : A;
    const fe = [0, 1, 2, 3, 4, 5, 6].map(k => { const a = th + (k - 3) * .17 * (flp > 0 ? 1 : -1) - (k - 3) * .02, L = 24 + (6 - abs(k - 2.4) * 2.2) * 3.4; return [sx + cos(a) * L, sy + sin(a) * L, a]; });
    f.poly([sx + 6, sy - 2, ...fe.flatMap(q => [q[0] * .62 + sx * .38, q[1] * .62 + sy * .38]), sx - 6, sy + 8], RP(col, back ? .15 : 0), true);
    fe.forEach((q, k) => { const x0 = lerp(sx, q[0], .35), y0 = lerp(sy, q[1], .35); f.bone(x0, y0, q[0], q[1], 2.5 - k * .12, RP(k % 2 ? C : col, back ? .2 : 0), true); f.line(x0, y0, q[0], q[1], RP(k % 2 ? '#d8f4ff' : A)[4]); });
    f.ell(sx + 2, sy, 6, 4.4, RP(col), true);
  };
  wing(true);
  for (let i = 0; i < 5; i++) spike(f, -13, by + 3, -20 - (i % 2) * 5, 4 + i * 5.5 - 8 + sin(u + i) * 1.4, 5, RP(i % 2 ? C : B, i % 2 ? 0 : .1));
  f.ell(0, by, 17, 11, A, true); f.ell(3, by + 4, 11, 6, RP('#fff2a8'), false); for (let i = 0; i < 4; i++) f.line(-6 + i * 4, by + 3, -4 + i * 4, by + 8, RP(A)[1]);
  const nk = by - 8, hx = 15 + at * 4, hy = nk - 6 + (at > 0 ? at * 2 : 0); f.bone(8, by - 4, hx - 2, hy + 3, 5, RP(A), true); f.ell(hx, hy, 6.4, 5.6, RP(A, .04), true);
  for (let i = 0; i < 4; i++) spike(f, hx - 3 + i * 2, hy - 5, -3 - i, -8 - i * 1.4, 2.4, i % 2 ? C : RP(C, .3));
  const op = at > 0 ? at * 3 : cast * 2; f.poly([hx + 4, hy - 3, hx + 15, hy, hx + 5, hy + 1], RP('#d9a522'), true); f.poly([hx + 4, hy + 1, hx + 13, hy + 2 + op, hx + 4, hy + 3 + op], RP('#b07c10'), true);
  eyeG(f, hx + 2, hy - 2, '#ff5030', 1.8, 1.5); f.line(hx - 1, hy - 4, hx + 5, hy - 3, '#201008');
  for (const sg of [0, 1]) { const lx = -2 + sg * 7, ly = by + 9; f.bone(lx, ly - 2, lx + 2, ly + 7 + (s === 'walk' ? sin(u + sg * 2) * 2 : 0), 2, RP('#d9a522'), true); for (let i = 0; i < 3; i++) f.line(lx + 2, ly + 7, lx + 5 - i * 2, ly + 11 + (i === 1 ? 1 : 0), '#f4ecd0'); }
  wing(false);
  if (cast > 0 || at > 0) for (let i = 0; i < 5; i++) { let x = -28 + hash(i, P.i, 3) * 40, y = by - 30 + hash(i, P.i, 4) * 8; for (let k = 0; k < 4; k++) { const nx = x + (hash(i, k, 8) - .5) * 8, ny = y + 6 + hash(i, k, 9) * 3; f.line(x, y, nx, ny, k % 2 ? '#ffffff' : C); x = nx; y = ny; } }
  if (s !== 'death') for (let i = 0; i < 3; i++) f.px(-34 + hash(i, P.i, 1) * 10, by - 30 - fl * 16 + hash(i, P.i, 2) * 6, '#bfeaff');
}
/* ================================================================== IGNAROK, CINDER DRAKE */
function drawIgnarok(f, P) {
  const [A, B, C] = PAL('wb_ignarok'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, wk = s === 'walk', br = s === 'idle' ? sin(u) : 0, flap = s === 'idle' ? sin(u * .9) : s === 'walk' ? sin(u) * .6 : at > 0 ? -at : .3;
  const by = -27 + (wk ? -abs(sin(u)) * 1.4 : 0) + br * .6 - (at < 0 ? -at * 2 : 0);
  const leg = (x, ph, dk) => { const sw = wk ? sin(u + ph) * 5 : 0, lf = wk ? max(0, sin(u + ph + PI / 2)) * 4 : 0; f.bone(x, by + 3, x + 3 + sw * .4, -9 - lf, 5, RP(A, dk), true); f.bone(x + 3 + sw * .4, -9 - lf, x + 2 + sw, -2 - lf, 3.6, RP(A, dk), true); f.ell(x + 4 + sw, -1.2 - lf, 4.6, 2.1, RP(B, dk), true); for (let i = 0; i < 3; i++) f.px(x + 7 + sw + i, -.5 - lf, '#f4ecd0'); };
  leg(-17, PI, .25); leg(10, 0, .25);
  const tl = []; for (let i = 0; i <= 8; i++) { const t = i / 8; tl.push([-20 - 28 * t, by + 4 + 4 * sin(t * 3 + u * .8) - t * t * 10 + (t > .6 ? -6 * (t - .6) : 0)]); }
  chain(f, tl, 6.5, 1.2, RP(A), true); for (let i = 1; i < 8; i += 2) spike(f, tl[i][0], tl[i][1] - 4, -1, -5, 2, RP(B)); flame(f, round(tl[8][0]), round(tl[8][1]) - 1, 8, P.u, [RP(C)[2], RP(C)[3], RP('#ffffff')[4]], 3);
  const wb = [-4, by - 8], tip = [-34, by - 26 - flap * 20], w2 = [-14, by - 30 - flap * 22], w3 = [-28, by - 4 - flap * 8];
  f.poly([wb[0], wb[1], w2[0], w2[1], tip[0], tip[1], w3[0] + 2, w3[1] - 4, w3[0], w3[1] + 4, wb[0] - 12, wb[1] + 8], RP(B, .1), true); for (const q of [w2, tip, w3]) f.bone(wb[0], wb[1], q[0], q[1], 1.4, RP(A), true);
  f.ell(-2, by, 24, 11.5, A, true); f.ell(1, by + 5, 17, 5.4, RP('#e8b070'), false); for (let i = 0; i < 6; i++) f.line(-14 + i * 5, by + 1, -13 + i * 5, by + 9, RP('#a8703a')[1]);
  for (let i = 0; i < 7; i++) spike(f, -16 + i * 5, by - 10 + abs(i - 3) * .8, 0, -5 - (i % 2) * 2, 2.6, RP(B, .05)); for (let i = 0; i < 5; i++) { const x = -14 + i * 7, y = by - 3 + hash(i, 1, 2) * 4; f.line(x, y, x + 3, y + 3, C); f.px(x + 1, y + 1, '#ffffff'); }
  leg(-6, 0, 0); leg(19, PI, 0);
  const nk = [[14, by - 4], [20 + at * 3, by - 14], [24 + at * 5, by - 26 + (at < 0 ? -at * 4 : 0)]], hx = nk[2][0] + 6, hy = nk[2][1] - 2; chain(f, nk, 7, 5.4, RP(A), true); for (let i = 0; i < 3; i++) f.line(nk[i][0] + 3, nk[i][1] + 1, nk[i][0] + 5, nk[i][1] + 4, RP('#e8b070')[3]);
  const op = at > 0 ? at * 5 : cast * 6; f.poly([hx - 6, hy - 5, hx + 4, hy - 8, hx + 18, hy - 1, hx + 16, hy + 2, hx - 4, hy + 4], RP(A, .02), true); f.poly([hx - 3, hy + 3, hx + 15, hy + 3 + op, hx + 12, hy + 7 + op, hx - 4, hy + 6], RP(B, .05), true); f.rect(round(hx + 2), round(hy + 3), 13, round(1 + op), '#2a0604');
  for (let i = 0; i < 5; i++) { f.line(hx + 3 + i * 2.6, hy + 2.6, hx + 3.6 + i * 2.6, hy + 5 + op * .4, '#f4ecd0'); }
  for (const sg of [0, 1]) spike(f, hx - 5 - sg * 4, hy - 6, -7, -9 + sg * 2, 3, RP('#e8d8b0', sg * .15)); eyeG(f, hx + 2, hy - 3, C, 2.2, 1.7); f.line(hx - 1, hy - 5.4, hx + 6, hy - 4, '#1a0806');
  if (cast > 0 || at > .3) { const k = max(cast, at); for (let i = 0; i < 12; i++) { const x = hx + 17 + i * 3, r = hash(i, P.i, 3); flame(f, round(x), round(hy + 2 + (r - .5) * i * 1.4), 5 + (i % 3), P.u + i * .1, [RP(C)[2], RP(C)[3], RP('#ffffff')[4]], i); if (i > 7 * k + 4) break; } }
  for (let i = 0; i < 8; i++) { const ph = (P.u + i * .125) % 1; f.px(-30 + hash(i, 5, 5) * 58, by - 4 - ph * 40, ph < .5 ? '#ffd060' : '#ff7a30'); }
}
/* ================================================================== VOIDFORGED COLOSSUS */
function drawColossus(f, P) {
  const [A, B, C] = PAL('wb_colossus'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, br = s === 'idle' ? sin(u) : 0, wk = s === 'walk', sh = s === 'hurt' ? 2 : 0;
  const rock = '#4a3a6e', rockD = '#241a3c', by = -4 + (wk ? -abs(sin(u)) * 2 : br * .8);
  for (const sg of [-1, 1]) { const sw = wk ? sin(u + (sg > 0 ? 0 : PI)) * 3 : 0; f.box(sg * 11 - 7 + sw * .3, by - 20, 14, 18, RP(rockD), true); f.box(sg * 11 - 8 + sw, by - 4, 16, 6, RP(rock), true); f.line(sg * 11 - 4 + sw * .3, by - 18, sg * 11 - 2 + sw * .3, by - 8, C); }
  f.box(-9, by - 28, 18, 10, RP(rockD, .1), true);
  const ty = by - 44 + br * -1, tx = at > 0 ? at * 2 : at;
  f.poly([-22 + tx, ty + 2, -15 + tx, ty - 8, 15 + tx, ty - 8, 22 + tx, ty + 2, 14, by - 26, -14, by - 26], RP(rock), true); f.poly([-12 + tx, ty + 2, 12 + tx, ty + 2, 8, by - 28, -8, by - 28], RP(rock, .12), false);
  for (let i = 0; i < 4; i++) f.line(-16 + i * 10 + tx, ty - 4, -14 + i * 10 + tx * .5, by - 30, RP(rockD)[1]); f.line(-13 + tx, ty - 1, -4 + tx, ty + 8, C); f.line(7 + tx, ty + 12, 15 + tx, ty + 2, C); f.line(-8, by - 31, 0, ty + 10, C);
  const pc = .5 + .5 * sin(u * 2 + cast * 3); f.ell(tx, ty + 7, 6.5, 6.5, RP(rockD), false); f.ell(tx, ty + 7, 4 + pc * 1.4, 4 + pc * 1.4, RP(C), true); f.px(tx - 1, ty + 6, '#ffffff'); glow(f, tx, ty + 7, 8 + pc * 2 + cast * 4, C, u);
  for (let i = 0; i < 5; i++) spike(f, -16 + i * 8 + tx * .5, ty - 8, -2 + i, -12 - (i % 2) * 6, 3.4, RP(C, .1 + (i % 2) * .15));
  for (const sg of [-1, 1]) f.ell(sg * 21 + tx * .6, ty - 4, 9, 7, RP(rock, sg > 0 ? 0 : .1), true);
  const hy = ty - 17; f.poly([-9 + tx, hy + 8, -11 + tx, hy - 2, -6 + tx, hy - 9, 6 + tx, hy - 9, 11 + tx, hy - 2, 9 + tx, hy + 8, 4 + tx, hy + 11, -4 + tx, hy + 11], RP(rock, -.02), true);
  f.rect(round(-8 + tx), round(hy + 1), 16, 3, '#0a0618'); for (const sg of [-1, 1]) eyeG(f, sg * 4.4 + tx, hy + 2.5, C, 2.8, 1.6); f.line(-5 + tx, hy + 7, 5 + tx, hy + 7, RP(rockD)[0]);
  for (let i = 0; i < 3; i++) spike(f, -7 + i * 7 + tx, hy - 8, i - 1, -8, 2.6, RP(C, .2));
  const fist = (sg, back) => {
    let hx, hy2; if (s === 'attack' && sg > 0) { hx = 32 + at * 4; hy2 = at < 0 ? ty - 20 + at * 12 : ty + at * 34; } else if (s === 'cast') { hx = sg * 30; hy2 = ty - 14 - cast * 14; } else { hx = sg * 33 + (wk ? sin(u + (sg > 0 ? PI : 0)) * 2 : 0); hy2 = ty + 16 + sin(u + sg) * 2 + sh; }
    const ex = sg * 28, ey = ty + 8; f.bone(sg * 20 + tx * .6, ty - 2, ex, (ey + hy2) / 2 - 2, 3.4, RP(rockD), true); f.bone(ex, (ey + hy2) / 2 - 2, hx, hy2 - 6, 3, RP(rockD), true);
    f.ell(hx, hy2, 9.5, 8.4, RP(back ? rockD : rock, back ? 0 : .02), true); for (let i = 0; i < 3; i++) f.line(hx - 4 + i * 4, hy2 + 1, hx - 3 + i * 4, hy2 + 6, RP(rockD)[0]); f.line(hx - 5, hy2 - 3, hx + 4, hy2 - 4, C);
  };
  fist(-1, true); fist(1, false);
  for (let i = 0; i < 6; i++) { const a = u + i * TAU / 6, x = cos(a) * 34, y = ty + 2 + sin(a) * 10; f.ell(x, y, 2.2, 2.2, RP(C), true); f.px(x, y, '#ffffff'); }
  f.ell(0, 0, 26, 3.4, '#10081e', false);
}
/* ================================================================== BRASS OVERSEER */
function drawOverseer(f, P) {
  const [A, B, C] = PAL('tr_overseer'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, br = s === 'idle' ? sin(u) : 0, wk = s === 'walk';
  const brass = '#b88a3a', iron = '#4a4a56', by = -3 + (wk ? -abs(sin(u)) * 1.6 : 0);
  for (const sg of [-1, 1]) { const sw = wk ? sin(u + (sg > 0 ? 0 : PI)) * 4 : 0, lf = wk ? max(0, sin(u + (sg > 0 ? 0 : PI) + PI / 2)) * 3 : 0; f.bone(sg * 9, by - 26, sg * 10 + sw * .6, by - 10 - lf, 4.6, RP(iron), true); f.ell(sg * 10 + sw * .6, by - 18 - lf, 4.2, 3, RP(brass), true); f.box(sg * 10 - 8 + sw, by - 7 - lf, 16, 7, RP(iron, .05), true); f.box(sg * 10 - 9 + sw, by - 1 - lf, 18, 3, RP(brass, .1), true); }
  f.ell(0, by - 28, 15, 7, RP(iron), true);
  const ty = by - 54 + br * -1, tx = at > 0 ? at * 2 : at * 1;
  f.poly([-23 + tx, ty + 4, -17 + tx, ty - 8, 17 + tx, ty - 8, 23 + tx, ty + 4, 16, by - 28, -16, by - 28], RP(brass), true); f.poly([-14 + tx, ty + 4, 14 + tx, ty + 4, 10, by - 30, -10, by - 30], RP(brass, .15), false);
  for (let i = 0; i < 6; i++) { f.px(-18 + i * 7 + tx * .6, ty - 5, RP(brass)[4]); f.px(-15 + i * 6 + tx * .3, by - 31, RP(brass)[4]); }
  const gx = tx, gy = ty + 11, a0 = u * (s === 'walk' ? 1.4 : .6) + at; f.ell(gx, gy, 9, 9, RP(iron, .1), true); for (let k = 0; k < 10; k++) { const a = a0 + k * TAU / 10; f.rect(round(gx + cos(a) * 9.4) - 1, round(gy + sin(a) * 9.4) - 1, 2, 2, RP(brass)[3]); } f.ell(gx, gy, 5, 5, RP(brass), true); f.ell(gx, gy, 2, 2, RP(C), true); glow(f, gx, gy, 6 + cast * 3, C, u);
  for (const sg of [-1, 1]) { f.bone(sg * 19 + tx, ty - 5, sg * 21 + tx, ty - 28 - (sg > 0 ? 0 : 6), 2.8, RP(iron), true); f.ell(sg * 21 + tx, ty - 29 - (sg > 0 ? 0 : 6), 3.2, 2, RP(iron, .1), true); for (let i = 0; i < 3; i++) { const ph = (P.u * 1.2 + i * .3 + (sg > 0 ? .1 : 0)) % 1; f.ell(sg * 21 + tx + sin(ph * 6 + i) * 3, ty - 32 - (sg > 0 ? 0 : 6) - ph * 13, 2 + ph * 3.4, 1.6 + ph * 2.4, RP('#d8dce4', .2 + ph * .1), false); } }
  const hy = ty - 14; f.ell(tx, hy, 11.5, 10, RP(brass, .02), true); f.rect(round(tx - 9), round(hy - 1), 18, 8, '#14141c'); f.ell(tx, hy + 2, 5.4 + cast * .8, 4.6 + cast * .8, RP(C), true); f.px(tx - 1, hy + 1, '#ffffff'); glow(f, tx, hy + 2, 7 + cast * 2, C, -u); f.line(tx - 11, hy - 1, tx + 11, hy - 1, RP(brass)[1]);
  const ar = (sg, big) => {
    let hx, hy2; if (s === 'attack' && ((sg > 0) === big)) { hx = sg * 24 + at * sg * 8; hy2 = at < 0 ? ty - 30 + at * 10 : ty + 12 + at * 30; } else if (s === 'cast') { hx = sg * 26; hy2 = ty - 8 - cast * 12; } else { hx = sg * 29 + (wk ? sin(u + (sg > 0 ? PI : 0)) * 2 : 0); hy2 = ty + 26 + sin(u + sg) * 1.2; }
    const ex = sg * 28 + tx * .5, ey = ty + 8; f.bone(sg * 21 + tx * .6, ty, ex, ey, 4, RP(iron), true); f.bone(ex, ey, hx, hy2 - 6, 3.6, RP(brass, .05), true);
    if (big) { f.bone(hx, hy2 - 6, hx, hy2 - 16 - (at < 0 ? 0 : 2), 1.8, RP('#6a4a2a'), true); f.box(hx - 8, hy2 - 24, 16, 9, RP(iron, .05), true); f.box(hx - 8, hy2 - 21, 16, 2, RP(brass), false); } else { f.poly([hx - 4, hy2 - 6, hx, hy2 + 5, hx + 4, hy2 - 6, hx + 2, hy2 - 2, hx - 2, hy2 - 2], RP(iron, .05), true); }
    f.ell(hx, hy2 - 6, 4.4, 4.4, RP(brass), true);
  };
  ar(-1, false); ar(1, true);
}
/* ================================================================== SANDBOUND PHARAOH */
function drawPharaoh(f, P) {
  const [A, B, C] = PAL('tr_pharaoh'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, br = s === 'idle' ? sin(u) : 0, hv = 5 + br * 1.4 + (s === 'walk' ? sin(u * 2) * 1.2 : 0);
  const wrap = '#d8cba0', wrapD = '#a89868', gold = '#e0b83a';
  for (let i = 0; i < 4; i++) { const w = 7 + i * 3; f.ell(0, -hv + 8 + i * 2, w * 1.6, 2.4, RP('#d8c080', .25 + i * .1), false); }
  for (let i = 0; i < 16; i++) { const a = u * 1.5 + i * .55, r = 8 + i % 4 * 5; f.px(cos(a) * r, -2 - hv * .4 + sin(a) * 2.6 - (i % 5), i % 2 ? '#e8d08a' : '#b8964a'); }
  f.poly([-13, -hv - 4, -18, -hv - 30, -10, -hv - 50, 10, -hv - 50, 18, -hv - 30, 13, -hv - 4, 6, -hv + 6, 0, -hv + 10, -6, -hv + 6], RP(wrap), true);
  for (let i = 0; i < 9; i++) { const y = -hv - 8 - i * 4.4, w = 12 + (i < 6 ? i : 12 - i) * 1.2; f.line(-w, y + (i % 2), w, y - 2 + (i % 2), RP(wrapD)[1]); }
  const ty = -hv - 44, tx = at > 0 ? at * 2 : at; f.poly([-20 + tx, ty + 4, -14 + tx, ty - 6, 14 + tx, ty - 6, 20 + tx, ty + 4, 14, ty + 18, -14, ty + 18], RP(wrap, .02), true);
  f.poly([-16 + tx, ty - 2, 0 + tx, ty + 14, 16 + tx, ty - 2, 13 + tx, ty - 5, -13 + tx, ty - 5], RP(gold), true); for (let i = 0; i < 6; i++) f.ell(-12 + i * 4.8 + tx, ty + 2 + (i === 0 || i === 5 ? 0 : i === 1 || i === 4 ? 3 : 5), 1.8, 1.8, RP(i % 2 ? C : '#3050a0'), true);
  const hy = ty - 16; f.poly([-12 + tx, hy - 8, -8 + tx, hy - 15, 8 + tx, hy - 15, 12 + tx, hy - 8, 17 + tx, hy + 10, 12 + tx, hy + 16, 9 + tx, hy + 8, -9 + tx, hy + 8, -12 + tx, hy + 16, -17 + tx, hy + 10], RP(gold, -.05), true);
  for (let i = 0; i < 7; i++) { const yy = hy - 12 + i * 3.4; f.line(-12 + tx - i * .7, yy, -8 + tx, yy + 1, RP(i % 2 ? C : '#2a3a8a')[3]); f.line(12 + tx + i * .7, yy, 8 + tx, yy + 1, RP(i % 2 ? C : '#2a3a8a')[3]); } for (let i = 0; i < 4; i++) f.line(-8 + tx + i * 5, hy - 14, -8 + tx + i * 5, hy - 8, RP(i % 2 ? C : '#2a3a8a')[3]);
  f.ell(tx, hy + 1, 7.6, 9, RP('#f0d060', .02), true); for (const sg of [-1, 1]) { f.line(tx + sg * 7, hy - 2, tx + sg * 2, hy - 1, '#10202a'); eyeG(f, tx + sg * 3.6, hy - .4, C, 1.9, 1.2); } f.line(tx, hy + 2, tx, hy + 5, RP(gold)[1]); f.rect(round(tx - 2), round(hy + 7), 4, 8, RP(C, .2)[2]); f.line(tx - 3, hy + 7, tx + 3, hy + 7, RP(gold)[3]);
  f.poly([tx - 2, hy - 16, tx, hy - 25, tx + 2, hy - 16], RP('#40a060'), true); f.px(tx, hy - 22, '#ff4030'); f.ell(tx, hy - 15, 3, 2, RP(gold), true);
  const crook = (hx, hy2, ang) => { const dx = cos(ang), dy = sin(ang); f.bone(hx - dx * 6, hy2 - dy * 6, hx + dx * 18, hy2 + dy * 18, 1.1, RP(gold), true); f.ell(hx + dx * 20, hy2 + dy * 20, 3, 3, RP(gold), true); f.ell(hx + dx * 20, hy2 + dy * 20, 1.4, 1.4, RP('#14080a'), false); };
  let h1x, h1y, h2x, h2y; if (s === 'attack') { h1x = 17 + at * 8; h1y = at < 0 ? ty - 22 + at * 6 : ty + 6 + at * 26; h2x = -14; h2y = ty + 14; } else if (s === 'cast') { h1x = 20; h1y = ty - 12 - cast * 14; h2x = -20; h2y = ty - 12 - cast * 14; } else { h1x = 15; h1y = ty + 14 + br; h2x = -15; h2y = ty + 14 + br; }
  f.bone(18 + tx, ty + 1, h1x, h1y, 3, RP(wrap), true); f.bone(-18 + tx, ty + 1, h2x, h2y, 3, RP(wrap), true); f.ell(h1x, h1y, 3, 3, RP(gold), true); f.ell(h2x, h2y, 3, 3, RP(gold), true);
  crook(h1x, h1y, s === 'attack' ? (at < 0 ? -1.7 : .9) : 1.3); f.bone(h2x, h2y, h2x - 3, h2y + 12, .8, RP(gold), true); for (let i = 0; i < 3; i++) f.ell(h2x - 3 - i * .8, h2y + 14 + i * 2.6, 1.6, 1.6, RP('#c8c8d0'), true);
  if (cast > 0) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + u; f.px(tx + cos(a) * (14 + cast * 6), hy + sin(a) * 6, i % 2 ? C : '#ffffff'); }
}
/* ================================================================== FORGE TYRANT */
function drawForge(f, P) {
  const [A, B, C] = PAL('tr_forge'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, br = s === 'idle' ? sin(u) : 0, wk = s === 'walk', iron = '#3a3036', ironL = '#5a4e54';
  const by = -2 + (wk ? -abs(sin(u)) * 1.4 : 0);
  for (const sg of [-1, 1]) { const sw = wk ? sin(u + (sg > 0 ? 0 : PI)) * 4 : 0; f.bone(sg * 9, by - 22, sg * 10 + sw * .5, by - 6, 6, RP(iron), true); f.box(sg * 10 - 8 + sw, by - 6, 16, 6, RP(ironL, -.1), true); f.line(sg * 10 + sw, by - 18, sg * 10 + sw, by - 9, C); }
  const ty = by - 50 + br * -1, tx = at > 0 ? at * 2.5 : at * 1.4;
  f.poly([-24 + tx, ty + 2, -19 + tx, ty - 8, 19 + tx, ty - 8, 24 + tx, ty + 2, 16, by - 22, -16, by - 22], RP(iron), true); f.ell(tx, ty + 12, 12, 12, RP('#1a0a08'), true);
  for (let i = 0; i < 7; i++) flame(f, round(-9 + i * 3 + tx), round(ty + 20), 11 - abs(i - 3) * 1.4, P.u + i * .13, [RP(C)[2], RP(C)[3], RP('#ffffff')[4]], i);
  for (let i = 0; i < 4; i++) f.line(tx - 10, ty + 5 + i * 5, tx + 10, ty + 5 + i * 5, RP(ironL)[2]); f.line(tx - 11, ty, tx - 11, ty + 24, RP(ironL)[3]); f.line(tx + 11, ty, tx + 11, ty + 24, RP(ironL)[3]);
  for (let i = 0; i < 4; i++) f.line(-16 + i * 11 + tx, ty - 4, -14 + i * 11 + tx, ty + 10, RP(A)[3]);
  for (const sg of [-1, 1]) { f.ell(sg * 23 + tx * .7, ty - 3, 10, 8, RP(ironL), true); for (let i = 0; i < 3; i++) spike(f, sg * (19 + i * 4) + tx * .7, ty - 8 + i, sg * 3, -9 - i * 1.6, 2.6, RP(B, .1)); }
  const hy = ty - 15; f.ell(tx, hy, 11, 10, RP(iron, -.05), true); f.poly([-11 + tx, hy - 2, -8 + tx, hy + 8, 8 + tx, hy + 8, 11 + tx, hy - 2], RP(ironL), true); f.rect(round(tx - 8), round(hy - 1), 16, 3, '#140808'); for (const sg of [-1, 1]) eyeG(f, tx + sg * 4, hy + .5, C, 2.6, 1.4);
  for (const sg of [-1, 1]) { f.bone(tx + sg * 8, hy - 6, tx + sg * 18, hy - 12, 2.4, RP('#d8c8a0'), true); f.bone(tx + sg * 18, hy - 12, tx + sg * 20, hy - 24, 1.6, RP('#e8dcb8'), true); }
  for (let i = 0; i < 4; i++) f.line(tx - 6 + i * 4, hy + 6, tx - 6 + i * 4, hy + 8 + (P.i + i) % 3, i % 2 ? C : '#ffe0a0');
  const arm = (sg, big) => {
    let hx, hy2; if (s === 'attack' && big) { hx = 26 + at * 6; hy2 = at < 0 ? ty - 28 + at * 16 : ty + at * 36; } else if (s === 'cast') { hx = sg * 26; hy2 = ty - 6 - cast * 12; } else { hx = sg * 30 + (wk ? sin(u + (sg > 0 ? PI : 0)) * 2 : 0); hy2 = ty + 24 + sin(u + sg) * 1.2; }
    const ex = sg * 31 + tx * .5, ey = ty + 8; f.bone(sg * 24 + tx * .7, ty, ex, ey, 5, RP(iron), true); f.bone(ex, ey, hx, hy2 - 5, 4.4, RP(ironL), true); f.ell(hx, hy2 - 5, 5.6, 5, RP(iron, .05), true); for (let i = 0; i < 3; i++) f.px(hx - 2 + i * 2, hy2 - 8, C);
    if (big) { const ang = s === 'attack' ? (at < 0 ? -2 : .3 + (1 - at) * .6) : -.9; const dx = cos(ang), dy = sin(ang); f.bone(hx, hy2 - 5, hx + dx * 26, hy2 - 5 + dy * 26, 1.6, RP('#6a4a2a'), true); const mx = hx + dx * 26, my = hy2 - 5 + dy * 26; f.box(round(mx - 9), round(my - 7), 18, 12, RP(ironL, -.1), true); f.box(round(mx - 9), round(my - 7), 18, 3, RP(C, .35), false); }
  };
  arm(-1, false); arm(1, true);
  for (let i = 0; i < 6; i++) { const ph = (P.u + i * .17) % 1; f.px(-22 + hash(i, 3, 3) * 44, by - 12 - ph * 46, ph < .5 ? '#ffe090' : '#ff7a30'); }
  if (at > .4) for (let i = 0; i < 12; i++) f.px(30 + hash(i, P.i, 6) * 18, -6 - hash(i, P.i, 7) * 10, i % 2 ? '#ffe090' : C);
}
/* ================================================================== BROOD QUEEN */
function drawBrood(f, P) {
  const [A, B, C] = PAL('tr_brood'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, br = s === 'idle' ? sin(u) : 0, wk = s === 'walk', by = -17 + (wk ? -abs(sin(u * 2)) * 1.2 : br * .6) + (at < 0 ? -at * 2 : 0);
  const leg = (k, back) => { const ph = k * 1.5 + (back ? PI : 0), sw = wk ? sin(u + ph) * 5 : 0, lf = wk ? max(0, sin(u + ph + PI / 2)) * 6 : 0, rx = -9 + k * 4.5 - (back ? 1 : 0), fx = -26 + k * 21 + (back ? 8 : 0) + sw, kx = rx + (fx - rx) * .38 + (k < 2 ? -5 : 3), ky = by - 30 - (k % 2) * 3 - (back ? 3 : 0) - lf * .5;
    const col = back ? RP(B, .12) : RP(A, .04), r = back ? 1.5 : 2; f.bone(rx, by - 3, kx, ky, r, col, true); f.bone(kx, ky, fx, -1 - lf, r * .75, col, true); f.ell(kx, ky, r * .9, r * .9, RP(C, .35), true); f.px(fx, -1 - lf, '#e8e0d0'); };
  for (let k = 0; k < 4; k++) leg(k, true);
  const ax = -22, ay = by - 3 + br * .5; f.ell(ax, ay, 19, 14, RP(A, .06), true); f.ell(ax - 2, ay + 4, 14, 8, RP(B, -.1), false); for (let i = 0; i < 5; i++) f.line(ax - 12 + i * 6, ay - 12 + abs(i - 2), ax - 10 + i * 6, ay + 10, RP(B)[1]);
  for (let i = 0; i < 6; i++) { const ex = ax - 12 + (i % 3) * 8, ey = ay - 4 + (i >> 1) * 6 - 1, pu = .5 + .5 * sin(u * 2 + i); f.ell(ex, ey, 3, 3, RP(C, .15 + (1 - pu) * .2), true); f.px(ex - 1, ey - 1, '#ffffff'); }
  for (let i = 0; i < 7; i++) f.line(ax - 14 + i * 5, ay - 14, ax - 14 + i * 5 + (i - 3) * .6, ay - 21 - (i % 2) * 3, RP(B)[2]);
  f.ell(-3, by - 1, 10, 8, RP(A, .02), true);
  for (let k = 0; k < 4; k++) leg(k, false);
  const hx = 14 + (at > 0 ? at * 6 : at * 2), hy = by - 2 + (at > 0 ? at * 2 : 0); f.ell(hx - 6, hy - 1, 11, 9, RP(A, .02), true); f.ell(hx + 2, hy + 1, 8.6, 7.4, RP(A, .05), true);
  const op = at > 0 ? at : cast * .8; for (let i = 0; i < 6; i++) { const ex = hx - 1 + (i % 3) * 4.2, ey = hy - 4 + (i >> 1) * 2.6 - (i === 1 ? 1 : 0); f.ell(ex, ey, i === 1 ? 2 : 1.4, i === 1 ? 2 : 1.4, RP(C), true); f.px(ex, ey, '#ffffff'); }
  for (const sg of [-1, 1]) { f.bone(hx + 6, hy + 4, hx + 9 + sg * 2 + op * 2, hy + 12 + op * 2, 2, RP('#e8dcc0'), true); }
  f.poly([hx + 1, hy + 5, hx + 9, hy + 5, hx + 6, hy + 9 + op * 3, hx + 3, hy + 9 + op * 3], '#1a0820', false); for (let i = 0; i < 3; i++) f.px(hx + 7, hy + 12 + op * 2 + i * 2 + (P.i % 3), C);
  for (let i = 0; i < 5; i++) spike(f, hx - 7 + i * 3.2, hy - 8, -1 + i * .5, -7 - (i % 2) * 3, 2.2, RP(C, .3 + (i % 2) * .1));
  f.line(ax - 4, ay + 14, ax - 4 + sin(u) * 2, ay + 26, RP('#d8d8e8')[3]); f.ell(ax - 4 + sin(u) * 2, ay + 28, 2.4, 2, RP(B, .2), true); f.px(ax - 5 + sin(u) * 2, ay + 27, C);
  if (cast > 0 || at > .4) for (let i = 0; i < 12; i++) f.px(hx + 12 + i * 2.2, hy + 5 + (hash(i, P.i, 2) - .5) * i * 1.4, i % 2 ? C : '#ffffff');
}
/* ================================================================== RIME MATRIARCH */
function drawMatriarch(f, P) {
  const [A, B, C] = PAL('tr_matriarch'), s = P.s, u = P.u * TAU, at = att(P), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, br = s === 'idle' ? sin(u) : 0, hv = br * 1.6 + (s === 'walk' ? sin(u * 2) * 1.2 : 0);
  f.ell(0, -1, 22, 3, '#bfe4ff', false); for (let i = 0; i < 8; i++) f.px(-20 + i * 5.6 + sin(u + i) * 2, -3 - (i % 3), '#ffffff');
  const base = -8 - hv, N = 9, hem = [];
  for (let i = 0; i <= N; i++) { const t = i / N, x = -24 + 48 * t, y = base + (i % 2 ? 2 : -3) + sin(u + i * 1.3) * 1.4; hem.push([x, y, i % 2 ? 10 + (i % 3) * 4 : 3]); }
  f.poly([-24, base, -12, base - 28, -9, base - 40, 9, base - 40, 12, base - 28, 24, base], RP('#9ad0f0'), true);
  for (let i = 0; i < N; i++) { const h = hem[i]; if (i % 2) f.poly([h[0] - 3, h[1] - 3, h[0], h[1] + h[2], h[0] + 3, h[1] - 3], RP(i % 3 ? '#dff4ff' : A), true); }
  for (let i = 0; i < 6; i++) f.line(-18 + i * 7, base - 4, -8 + i * 3, base - 34, RP('#6aaad8')[2]);
  for (let i = 0; i < 6; i++) { const x = -16 + i * 6.4, y = base - 12 - (i % 3) * 8; f.px(x, y, '#ffffff'); f.px(x - 1, y, '#bfe4ff'); f.px(x + 1, y, '#bfe4ff'); f.px(x, y - 1, '#bfe4ff'); }
  const ty = base - 40, tx = at > 0 ? at * 1.6 : at; f.poly([-9 + tx, ty + 6, -7 + tx, ty - 8, 7 + tx, ty - 8, 9 + tx, ty + 6, 6, base - 32, -6, base - 32], RP('#7ab4e0'), true); f.line(-8 + tx, ty + 2, 8 + tx, ty + 2, '#ffffff');
  for (const sg of [-1, 1]) f.ell(sg * 10 + tx, ty - 6, 6, 4.4, RP('#e8f8ff'), true);
  const hy = ty - 15; for (let i = 0; i < 8; i++) { const wv = sin(u + i * .8) * 2; f.bone(tx + (i - 3.5) * 2.4, hy - 6, tx + (i - 3.5) * 4 + wv, hy + 14 + i % 2 * 5, 2.4, RP('#f4fcff', i % 3 ? 0 : .1), true); }
  f.ell(tx, hy, 7, 8.4, RP('#cfe8f8', -.03), true); f.rect(round(tx - 5), round(hy - 3), 3, 2, '#102040'); f.rect(round(tx + 2), round(hy - 3), 3, 2, '#102040'); eyeG(f, tx - 3.4, hy - 2.4, C, 1.6, 1.2); eyeG(f, tx + 3.4, hy - 2.4, C, 1.6, 1.2); f.line(tx - 2, hy + 4, tx + 2, hy + 4, '#6a8aba');
  for (let i = 0; i < 7; i++) { const x = tx - 9 + i * 3, hh = i === 3 ? 18 : i % 2 ? 9 : 12; f.poly([x - 2, hy - 6, x, hy - 6 - hh, x + 2, hy - 6], RP(i % 2 ? '#bfe4ff' : '#ffffff'), true); }
  const hand = (sg) => { let hx, hy2; if (s === 'attack' && sg > 0) { hx = 20 + at * 10; hy2 = ty - 2 + (at < 0 ? at * 20 : at * 6); } else if (s === 'cast') { hx = sg * 22; hy2 = ty - 14 - cast * 16; } else { hx = sg * 24; hy2 = ty + 10 + br + sin(u + sg) * 1.6; } f.bone(sg * 10 + tx, ty - 5, sg * 20, (ty + hy2) / 2, 2.6, RP('#cfe8f8'), true); f.bone(sg * 20, (ty + hy2) / 2, hx, hy2, 2.2, RP('#cfe8f8'), true); f.ell(hx, hy2, 2.6, 2.6, RP('#e8f8ff'), true); for (let i = 0; i < 3; i++) spike(f, hx, hy2, sg * (4 + i), -4 + i * 3, 1.4, RP('#ffffff')); if (s === 'cast' || s === 'attack') glow(f, hx, hy2, 6 + cast * 3, C, u); };
  hand(-1); hand(1);
  for (let i = 0; i < 5; i++) { const a = -u * .5 + i * TAU / 5, x = cos(a) * 26, y = ty + 6 + sin(a) * 6; f.poly([x, y - 4, x + 2, y, x, y + 4, x - 2, y], RP(i % 2 ? '#bfe4ff' : '#ffffff'), true); }
  if (cast > 0 || at > .3) for (let i = 0; i < 14; i++) f.px(24 + i * 2.2, ty + (hash(i, P.i, 3) - .5) * i * 2.2, i % 2 ? '#ffffff' : '#bfe4ff');
}

const BOSS = {
  wb_warden:    { fn: drawWarden,    H: 80, death: 'crumble', sh: [30, 6] },
  wb_leviathan: { fn: drawLeviathan, H: 70, death: 'crumble', sh: [38, 5] },
  wb_roc:       { fn: drawRoc,       H: 84, death: 'drop', sh: [24, 5], fly: 12 },
  wb_ignarok:   { fn: drawIgnarok,   H: 76, death: 'crumble', sh: [32, 6] },
  wb_colossus:  { fn: drawColossus,  H: 88, death: 'crumble', sh: [28, 6] },
  tr_overseer:  { fn: drawOverseer,  H: 80, death: 'crumble', sh: [28, 6] },
  tr_pharaoh:   { fn: drawPharaoh,   H: 80, death: 'fade', sh: [20, 4], shy: 2, fly: 5, rise: 20 },
  tr_forge:     { fn: drawForge,     H: 78, death: 'crumble', sh: [28, 6] },
  tr_brood:     { fn: drawBrood,     H: 62, death: 'crumble', sh: [34, 6] },
  tr_matriarch: { fn: drawMatriarch, H: 82, death: 'fade', sh: [20, 4], shy: 2, fly: 6, rise: 22 }
};
for (const id in BOSS) { const o = BOSS[id]; def(id, [128, 128], { H: o.H, death: o.death, sh: o.sh, shy: o.shy, fly: o.fly, rise: o.rise, fps: { idle: 3, walk: 6 }, alias: { dodge: 'idle' }, draw: o.fn }); }
})();
