/* SINBOUND sprites_mon2: parametric, fully code-drawn monster painters for the 300-monster bestiary (data_mon2.js).
   Eight animated body plans (biped, quad, crawler, blobby, floater, flyer, plant, aquatic) x ~50 presets x palettes/flags.
   Every monster gets the full state set (idle / walk / attack / cast / hurt / death) through the same bake pipeline as the older sprites. */
(function () {
'use strict';
const SB = window.SB, SP = SB.Sprites, X = SP && SP._x, D = SB.DATA;
if (!X || !D || !D.MON2) return;
const { def, RP, eye, flame, hash, BR, AC, TAU, PI } = X;
const sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, round = Math.round;
const lim = (f, x0, y0, x1, y1, r, c, dk) => f.bone(x0, y0, x1, y1, r, RP(c, dk), true);
const eyes = (f, x, y, c, n, gap, k) => { for (let i = 0; i < n; i++) eye(f, x + i * (gap || 1.6), y, c, k || 1); };

/* ---- weapons held in a hand at (x,y); ang 0 = pointing right, -PI/2 = up ---- */
function weapon(f, kind, x, y, ang, k, S) {
  const [A, B, C] = S.pal, dx = cos(ang), dy = sin(ang), L = 6 * k;
  if (!kind || kind === 'none') return;
  if (kind === 'club') { lim(f, x, y, x + dx * L, y + dy * L, .8 * k, '#6a4a2a'); f.ell(x + dx * (L + 1), y + dy * (L + 1), 1.9 * k, 1.9 * k, B, true); }
  else if (kind === 'sword') { lim(f, x, y, x + dx * 1.5, y + dy * 1.5, .6 * k, '#4a3020'); lim(f, x + dx * 1.5, y + dy * 1.5, x + dx * (L + 2), y + dy * (L + 2), .8 * k, '#c8d0dc'); f.px(x + dx * L, y + dy * L, '#ffffff'); }
  else if (kind === 'spear') { lim(f, x - dx * 3, y - dy * 3, x + dx * (L + 3), y + dy * (L + 3), .5 * k, '#7a5a3a'); f.poly([x + dx * (L + 3) - dy * 1.2, y + dy * (L + 3) + dx * 1.2, x + dx * (L + 6), y + dy * (L + 6), x + dx * (L + 3) + dy * 1.2, y + dy * (L + 3) - dx * 1.2], '#d8e0ec', true); }
  else if (kind === 'axe') { lim(f, x, y, x + dx * L, y + dy * L, .7 * k, '#6a4a2a'); f.poly([x + dx * L - dy * 2.4, y + dy * L + dx * 2.4, x + dx * (L + 2.2), y + dy * (L + 2.2), x + dx * L + dy * 2.4, y + dy * L - dx * 2.4, x + dx * (L - 1.8), y + dy * (L - 1.8)], '#aab4c4', true); }
  else if (kind === 'staff') { lim(f, x - dx * 2, y - dy * 2, x + dx * (L + 2), y + dy * (L + 2), .6 * k, '#6a4a2a'); f.ell(x + dx * (L + 3), y + dy * (L + 3), 1.5 * k, 1.5 * k, C, true); f.px(x + dx * (L + 3), y + dy * (L + 3) - 1, '#ffffff'); }
  else if (kind === 'bow') { f.bone(x + 1 * k, y - 4 * k, x + 2.4 * k, y, .5, RP('#7a5a3a'), true); f.bone(x + 2.4 * k, y, x + 1 * k, y + 4 * k, .5, RP('#7a5a3a'), true); f.line(x + 1 * k, y - 4 * k, x + 1 * k, y + 4 * k, '#e8e0d0'); }
  else if (kind === 'claws') { for (let i = -1; i <= 1; i++) f.line(x + 1, y + i * 1.4, x + 3.6 * k, y + i * 1.8 * k + dy * 2, RP('#f0e8d8')[4]); }
  else if (kind === 'torch') { lim(f, x, y, x + dx * 4 * k, y + dy * 4 * k, .7 * k, '#6a4a2a'); flame(f, round(x + dx * 4.6 * k), round(y + dy * 4.6 * k), 4, P_u, [RP(C)[2], RP(C)[3], RP(C)[4]], 3); }
}
let P_u = 0;

/* ---------------------------------------------------------------- BIPED (grunts, giants, golems, apes, gargoyles, undead) */
function biped(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, wk = s === 'walk', at = AC(P); P_u = P.u;
  const legH = 5.2 * k * (S.legs || 1), torH = 6.4 * k * (S.tall || 1), tw = 3.4 * k * (S.wide || 1), hr = 3.2 * k * (S.head || 1);
  const bob = (wk ? -abs(sin(u)) * .9 * k : 0) + (s === 'idle' ? -BR(P) * .5 * k : 0) + (s === 'hurt' ? 1 : 0);
  const lean = (at > 0 ? at * 2.4 * k : at * 1.2 * k) + (S.hunch ? 1.6 * k : 0), hipY = -legH + bob, shY = hipY - torH, hx = lean + 1.2 * k, hy = shY - hr * .7 + (S.hunch ? 1.6 * k : 0);
  const swing = wk ? sin(u) : 0;
  // back arm / back leg
  const arm = (sg, dk) => {
    const shx = lean * .6 + sg * 1.2 * k, sy = shY + 1.2 * k; let ang = PI / 2 - .2 + (wk ? -sg * swing * .8 : 0) + (s === 'idle' ? BR(P) * .08 : 0);
    if (s === 'attack') ang = sg > 0 ? [PI / 2 + .6, -PI / 2 - .9, -PI * .05, .5, PI / 2 - .2][P.i] : PI / 2 + at * .2;
    if (s === 'cast') ang = -PI / 2 + .35 * sg + (sg > 0 ? 0 : -.2) - [0, .15, .3, .1][P.i] * 0;
    const al = (S.arm || 1) * 5.2 * k, ex = shx + cos(ang) * al * .55, ey = sy + sin(ang) * al * .55, hxx = shx + cos(ang + (sg > 0 ? -.35 : .2)) * al, hyy = sy + sin(ang + (sg > 0 ? -.35 : .2)) * al;
    lim(f, shx, sy, ex, ey, 1.15 * k * (S.wide || 1), S.armc || A, dk); lim(f, ex, ey, hxx, hyy, 1 * k * (S.fist || 1), S.armc || A, dk); f.ell(hxx, hyy, 1.1 * k * (S.fist || 1), 1.1 * k * (S.fist || 1), S.hand || B, true);
    return [hxx, hyy, ang];
  };
  const leg = (sg, dk) => { const ph = sg > 0 ? 0 : PI, sw = wk ? sin(u + ph) * 3 * k : 0, lf = wk ? max(0, -sin(u + ph)) * 1.6 * k : 0; const fx = sg * .9 * k + sw + (s === 'attack' ? at * sg * 1.5 : 0), fy = -1 - lf; lim(f, sg * .7 * k, hipY, fx + sg * .3, fy - 2 * k, 1.25 * k * (S.wide || 1), S.legc || B, dk); f.ell(fx + 1 * k, fy, 1.9 * k, 1.05 * k, S.boot || B, true); };
  if (S.wings) { const fl = s === 'idle' || s === 'walk' ? sin(u * (wk ? 1 : .6)) : s === 'attack' ? 1 : .4; X.batWing(f, lean * .5 - 1, shY + 2, .6 + fl * .5, 9 * k * (S.wings), S.wingc || B, A, .3); }
  if (S.tail) { const tx = -3 * k - (S.tail > 1 ? 3 : 0); f.bone(-1.2 * k, hipY - 1, tx - 1 * k + sin(u * .8) * 1.4, hipY + 2 * k, .9 * k, RP(B), true); f.bone(tx - 1 * k + sin(u * .8) * 1.4, hipY + 2 * k, tx - 3 * k + sin(u * .8 + 1) * 2, hipY + 4 * k + (S.tail > 1 ? -2 : 0), .6 * k, RP(B), true); if (S.tail > 1) f.poly([tx - 3 * k, hipY + 4 * k - 3, tx - 6 * k, hipY + 4 * k - 2, tx - 3 * k, hipY + 4 * k], RP(C), true); }
  if (S.cape) f.poly([lean * .5 - .8, shY, lean * .5 - 1.6 * k, shY + .5, lean * .5 - 4 * k - sin(u) * (wk ? 2 : .6), hipY + 5 * k, lean * .5 - 1 * k, hipY + 4 * k], S.cape, true);
  leg(-1, .4); arm(-1, .4);
  // torso
  f.ell(lean * .5, (hipY + shY) / 2, tw * 1.05, torH * .62, S.torso || A, true);
  if (S.belly) f.ell(lean * .5 + 1.2 * k, hipY - torH * .35, 2.2 * k, 2.3 * k, RP(S.belly), false);
  if (S.armor) { f.rect(round(lean * .5 - tw), round(shY + 1), round(tw * 2), 2, RP(S.armor)[3]); f.rect(round(lean * .5 - tw + 1), round(hipY - 2), round(tw * 2 - 2), 1, RP(S.armor)[1]); }
  if (S.core) { const g = .5 + .5 * sin(u * 2); f.ell(lean * .5 + .6 * k, (hipY + shY) / 2, 1.7 * k, 1.7 * k, RP(C)[g > .5 ? 4 : 3], false); f.px(lean * .5 + .4 * k, (hipY + shY) / 2 - 1, '#ffffff'); for (const [a, b, c, d] of [[-2, -3, -1, -1], [2, 2, 1, 0], [-2, 3, -1, 2]]) f.line(lean * .5 + a * k, (hipY + shY) / 2 + b * k, lean * .5 + c * k, (hipY + shY) / 2 + d * k, RP(A)[0]); }
  if (S.ribs) for (let i = 0; i < 3; i++) f.line(lean * .5 - 2 * k, shY + 2 + i * 1.8 * k, lean * .5 + 2 * k, shY + 2 + i * 1.8 * k, RP(B)[0]);
  leg(1, 0);
  if (S.shoulder) for (const sg of [-1, 1]) f.ell(lean * .6 + sg * 2.2 * k, shY + 1, 1.9 * k, 1.5 * k, S.shoulder, true);
  // head
  const hd = S.hd || 'round';
  if (hd === 'horned' || hd === 'ram') for (const sg of [-1, 1]) { f.bone(hx + sg * 1.6 * k - .5, hy - hr * .7, hx + sg * 3.6 * k - .5, hy - hr * 1.5 - (hd === 'ram' ? 0 : 1), .7 * k, RP('#e8dcc0'), true); if (hd === 'ram') f.bone(hx + sg * 3.6 * k - .5, hy - hr * 1.5, hx + sg * 4 * k + 1, hy - hr * .2, .6 * k, RP('#e8dcc0'), true); }
  if (hd === 'ears') for (const sg of [-1, 1]) f.poly([hx + sg * 1.5 * k, hy - hr * .6, hx + sg * 3.4 * k, hy - hr * 1.7, hx + sg * 3.6 * k, hy - hr * .3], RP(A), true);
  f.ell(hx, hy, hr * (hd === 'long' ? .9 : 1.1), hr * (hd === 'long' ? 1.25 : 1), S.skin || A, true);
  if (hd === 'helm') { f.ell(hx, hy - hr * .3, hr * 1.15, hr * .8, S.helm || B, true); f.rect(round(hx - hr * .2), round(hy - 1), round(hr * 1.1), 1, '#0a0610'); if (S.plume) f.poly([hx - 1, hy - hr * 1.1, hx - 4 * k, hy - hr * 1.3 - 2, hx - 3 * k, hy - hr * .5], S.plume, true); }
  if (hd === 'hood') { f.ell(hx - .5, hy - .4, hr * 1.2, hr * 1.15, S.hood || B, true); f.ell(hx + 1.2 * k, hy + .2, hr * .7, hr * .75, '#0a0610', false); }
  if (hd === 'skull') { f.ell(hx + .6 * k, hy + hr * .75, hr * .65, hr * .45, RP('#e8e0c8'), true); f.px(hx + 1.6 * k, hy + hr * .85, '#1a0a0a'); }
  if (hd === 'beak') f.poly([hx + hr * .8, hy - .8, hx + hr * 2.1, hy + .4, hx + hr * .8, hy + 1.4], RP('#e8b840'), true);
  if (hd === 'snout') f.ell(hx + hr * .9, hy + hr * .35, hr * .7, hr * .5, RP(A, -.1), true);
  if (hd === 'crown') for (let i = -1; i <= 1; i++) f.px(hx + i * 1.5 * k, hy - hr * 1.15 - (i === 0 ? 1 : 0), RP(C)[4]);
  if (S.horn) f.poly([hx + hr * .3, hy - hr * .8, hx + hr * .6, hy - hr * 2, hx + hr * 1.2, hy - hr * .8], RP('#e8dcc0'), true);
  const op = s === 'attack' && at > 0 ? 1 : 0;
  eye(f, hx + hr * .45, hy - hr * .25, S.eye || C, 1.2 * k > 1.5 ? 2 : 1); if (hd !== 'hood') eye(f, hx + hr * .45 + (hd === 'cyclops' ? 0 : hr * .5), hy - hr * .25, S.eye || C, 1);
  if (op) f.rect(round(hx + hr * .3), round(hy + hr * .35), round(hr * .7), 2, '#4a0a0a'); else f.px(hx + hr * .5, hy + hr * .45, RP(A)[0]);
  if (S.fangs) { f.px(hx + hr * .4, hy + hr * .55 + op, '#ffffff'); f.px(hx + hr * .9, hy + hr * .55 + op, '#ffffff'); }
  // front arm + weapon
  const h2 = arm(1, 0), wa = s === 'attack' ? h2[2] - .5 : s === 'cast' ? -PI / 2 : -PI / 2 + .5 + (wk ? swing * .2 : 0);
  weapon(f, S.wpn, h2[0], h2[1], wa, k, S);
  if (s === 'cast') { const r = [1, 1.8, 2.8, 2][P.i]; f.ell(h2[0] + 1, h2[1] - 4 * k, r, r, RP(C), true); f.px(h2[0] + 1, h2[1] - 4 * k - 1, '#ffffff'); for (let i = 0; i < 3; i++) f.px(h2[0] + sin(i * 2 + P.i) * 4, h2[1] - 4 * k + cos(i * 2.2 + P.i) * 4, C); }
  if (S.fx === 'flame') flame(f, round(hx), round(hy - hr - 1), 4, P.u, [RP(C)[2], RP(C)[3], RP(C)[4]], 5);
  if (S.fx === 'frost') for (let i = 0; i < 3; i++) f.px(hx - 3 + hash(i, P.i, 4) * 8, hy - 5 + hash(i, P.i, 5) * 12, '#ffffff');
  if (S.fx === 'spark') for (let i = 0; i < 4; i++) f.px(lean * .5 - 5 + hash(i, P.i, 6) * 10, shY - 4 + hash(i, P.i, 7) * 14, i % 2 ? '#ffffff' : C);
  if (S.fx === 'drip') for (let i = 0; i < 2; i++) f.px(lean * .5 - 2 + i * 4, hipY + 1 + ((P.i + i * 2) % 4), C);
  if (S.fx === 'mist') for (let i = 0; i < 4; i++) f.px(-5 + hash(i, P.i, 8) * 10, -2 - hash(i, P.i, 9) * 4, RP(C)[3]);
}

/* ---------------------------------------------------------------- QUAD (wolves, boars, panthers, lizards, drakes, jackals) */
function quad(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, wk = s === 'walk', at = AC(P); P_u = P.u;
  const bl = 5.4 * k * (S.long || 1), legL = 3.6 * k * (S.legs || 1), bob = (wk ? -abs(sin(u * 2)) * .8 * k : 0) + (s === 'idle' ? -BR(P) * .5 : 0), by = -legL - 2.6 * k + bob, bx = at > 0 ? at * 3 * k : at * 1.5;
  const leg = (x, ph, dk) => { const sw = wk ? sin(u + ph) * 2.8 * k : 0, lf = wk ? max(0, -sin(u + ph)) * 1.6 * k : 0; lim(f, x + bx, by + 1.4 * k, x + bx + sw * .6 - .4, -legL * .5 - lf * .5, 1.35 * k, A, dk); lim(f, x + bx + sw * .6 - .4, -legL * .5 - lf * .5, x + bx + sw, -.6 - lf, 1.05 * k, S.paw ? B : A, dk); f.ell(x + bx + sw + .9, -.5 - lf, 1.6 * k, .8 * k, S.paw || B, true); };
  if (S.wings) { const fl = s === 'idle' || s === 'walk' ? sin(u * .8) : s === 'attack' ? 1 : .2; X.batWing(f, bx - 1, by - 2 * k, .55 + fl * .5, 10 * k * S.wings, S.wingc || B, A, .25); }
  const tw = sin(u * .7) * 2;
  if (S.tail !== 0) { const tl = (S.tail || 1) * 5 * k; f.bone(bx - bl, by, bx - bl - tl * .6, by + 1 - tw * .3, 1.1 * k, RP(A), true); f.bone(bx - bl - tl * .6, by + 1 - tw * .3, bx - bl - tl, by - 1.5 * k + tw, .8 * k, RP(B), true); if (S.tailflame) flame(f, round(bx - bl - tl), round(by - 1.5 * k + tw), 4, P.u, [RP(C)[2], RP(C)[3], RP(C)[4]], 2); if (S.sting) f.poly([bx - bl - tl, by - 1.5 * k + tw, bx - bl - tl - 3, by - 4 * k + tw, bx - bl - tl + 1, by - 3 * k + tw], RP(C), true); }
  leg(-bl * .72, PI, .4); leg(bl * .5, 0, .4);
  f.ell(bx, by, bl, 3.5 * k * (S.wide || 1), A, true);
  if (S.belly) f.ell(bx + .6, by + 1.4 * k, bl * .7, 1.8 * k, RP(S.belly), false);
  if (S.mane) for (let i = 0; i < 5; i++) f.poly([bx + bl * .45 + i * .4 - 2, by - 3 * k, bx + bl * .45 + i * .4 - 1 - 2, by - 5.4 * k - (i % 2) - 1, bx + bl * .45 + i * .4 + 1.4 - 2, by - 3 * k], RP(S.mane === 'f' ? C : B), true);
  if (S.spines) for (let i = 0; i < 5; i++) f.poly([bx - bl * .7 + i * bl * .35 - 1, by - 3 * k, bx - bl * .7 + i * bl * .35, by - 5.5 * k - (i % 2), bx - bl * .7 + i * bl * .35 + 1, by - 3 * k], RP(C), true);
  if (S.stripe) for (let i = 0; i < 4; i++) f.line(bx - bl * .6 + i * bl * .4, by - 3 * k + 1, bx - bl * .6 + i * bl * .4 + 1, by - 1, RP(B)[0]);
  if (S.plates) for (let i = 0; i < 4; i++) f.ell(bx - bl * .55 + i * bl * .38, by - 2.8 * k, 1.5 * k, 1 * k, RP(C, .1), true);
  leg(-bl * .72, 0, 0); leg(bl * .5, PI, 0);
  const hxx = bx + bl * .95 + (at > 0 ? at * 2 : 0), hyy = by - 1.8 * k - (S.high ? 2 * k : 0) + (at < 0 ? -at : 0);
  if (S.neck) f.bone(bx + bl * .6, by - .5, hxx - .5, hyy + .5, 1.6 * k, RP(A), true);
  if (S.ears) for (const sg of [0, 1]) f.poly([hxx - 1.4 + sg * 1.6, hyy - 2.2 * k, hxx - .6 + sg * 1.6, hyy - 4.4 * k, hxx + .8 + sg * 1.6, hyy - 2.2 * k], RP(sg ? B : A, sg ? .3 : 0), true);
  if (S.horns) for (const sg of [0, 1]) f.bone(hxx - 1 + sg * 1.6, hyy - 1.8 * k, hxx - 2 + sg * 2.4, hyy - 5 * k, .7 * k, RP('#e8dcc0'), true);
  f.ell(hxx, hyy, 2.8 * k, 2.4 * k, A, true); f.ell(hxx + 2.2 * k, hyy + .8 * k, 2.1 * k * (S.snout || 1), 1.4 * k, RP(S.belly || A, -.1), true);
  f.px(hxx + 4.2 * k * (S.snout || 1) - .5, hyy + .2, '#0a0610'); eye(f, hxx + .8 * k, hyy - .8 * k, S.eye || C, 1.4); if (S.tusk) { f.bone(hxx + 2.6 * k, hyy + 1.4 * k, hxx + 3.4 * k, hyy - .8 * k, .5 * k, RP('#f4ecd8'), true); }
  const op = s === 'attack' && at > 0 ? 1 : s === 'cast' ? .8 : 0; if (op) { f.rect(round(hxx + 1), round(hyy + 1.6 * k), 4, 2, '#4a0a0a'); f.px(hxx + 1.6, hyy + 1.4 * k, '#ffffff'); f.px(hxx + 3.8, hyy + 1.4 * k, '#ffffff'); }
  if (S.fx === 'flame') for (let i = 0; i < 3; i++) flame(f, round(bx - 2 + i * 2.6), round(by - 3.6 * k), 3 + (i === 1), P.u + i * .2, [RP(C)[2], RP(C)[3], RP(C)[4]], i);
  if (S.fx === 'frost') for (let i = 0; i < 3; i++) f.px(bx - 4 + hash(i, P.i, 4) * 10, by - 5 + hash(i, P.i, 5) * 8, '#ffffff');
  if (S.fx === 'spark') for (let i = 0; i < 4; i++) f.px(bx - 6 + hash(i, P.i, 6) * 12, by - 5 + hash(i, P.i, 7) * 9, i % 2 ? '#ffffff' : C);
  if (S.fx === 'mist') for (let i = 0; i < 4; i++) f.px(bx - 6 + hash(i, P.i, 8) * 12, by - 3 + hash(i, P.i, 9) * 6, RP(C)[3]);
  if (S.fx === 'drip') for (let i = 0; i < 2; i++) f.px(bx - 2 + i * 4, by + 3 * k + ((P.i + i * 2) % 4), C);
  if (s === 'cast') { const t = P.i; for (let i = 0; i < 3; i++) f.px(hxx + 4 + t * 2 + i, hyy - 2 + i * 1.2, C); }
}

/* ---------------------------------------------------------------- CRAWLER (snake, worm, centipede, crab, scorpion, spider, beetle) */
function crawler(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, wk = s === 'walk', at = AC(P), sub = S.sub; P_u = P.u;
  const adv = at > 0 ? at * 3 * k : 0;
  if (sub === 'snake' || sub === 'worm' || sub === 'centi') {
    const N = S.n || (sub === 'snake' ? 9 : sub === 'worm' ? 7 : 10), spd = wk ? u : u * .4, segs = [];
    for (let i = 0; i < N; i++) { const t = i / (N - 1), amp = sub === 'snake' ? 2.6 * k * (1 - t * .3) : sub === 'worm' ? 3 * k * sin(PI * t) : 1 * k; const x = adv + 5 * k - t * N * 1.9 * k * (sub === 'snake' ? 1 : .9), y = -(sub === 'worm' ? 1.6 * k + abs(sin(spd + t * 4)) * 3.2 * k * (wk ? 1 : .3) : 2.2 * k) + (sub === 'snake' ? sin(spd * 1.2 - t * 6) * amp * .5 : 0) + (at < 0 ? at * 3 * (1 - t) : 0); segs.push([x, y, (1.9 - t * .9) * k * (S.fat || 1)]); }
    if (sub === 'centi') for (let i = 1; i < N; i++) for (const sg of [-1, 1]) { const [x, y] = segs[i]; const sw = wk ? sin(u * 2 + i * .9) * 1.4 : 0; f.line(x, y + 1, x + sg * .6 + sw, 0, RP(B)[2]); }
    for (let i = N - 1; i >= 1; i--) f.ell(segs[i][0], segs[i][1], segs[i][2] * 1.15, segs[i][2], i % 2 ? A : RP(A, .12), true);
    if (S.stripe) for (let i = 1; i < N; i += 2) f.px(segs[i][0], segs[i][1] - segs[i][2] + .5, RP(C)[3]);
    if (S.rattle) { const [x, y] = segs[N - 1]; for (let i = 0; i < 3; i++) f.ell(x - 1 - i * 1.4, y + sin(u * 8 + i) * .5, .9, .9, RP(C), true); }
    const [hx, hy] = segs[0], hr = 2.5 * k * (S.head || 1);
    if (S.hood) f.ell(hx - 1, hy - hr * .6, hr * 1.3, hr * 1.5, RP(C, .1), true);
    f.ell(hx + 1, hy, hr * 1.1, hr * .9, A, true); eye(f, hx + 1, hy - hr * .5, S.eye || C, 1.2); f.px(hx + hr * 1.4, hy + .4, RP(B)[0]);
    if (S.horn) f.poly([hx, hy - hr * .8, hx + 1.4, hy - hr * 2, hx + 2, hy - hr * .6], RP('#e8dcc0'), true);
    const op = s === 'attack' && at > 0 ? 1 : 0; if (op) { f.poly([hx + hr, hy - 1, hx + hr * 2.2, hy + 1, hx + hr, hy + 2.4], '#4a0a0a', false); f.px(hx + hr * 1.5, hy + 1, '#ffffff'); } else if (sub === 'snake') f.line(hx + hr * 1.3, hy + .6, hx + hr * 1.3 + 2 + (P.i % 2), hy + .6 + (P.i % 2 ? 1 : -1), '#e0306a');
    if (S.mandible) { f.line(hx + hr, hy + 1, hx + hr * 1.7, hy + 2.4, RP('#e8dcc0')[3]); f.line(hx + hr, hy - .2, hx + hr * 1.7, hy - 1.4, RP('#e8dcc0')[3]); }
    return;
  }
  const legs = sub === 'spider' ? 4 : sub === 'crab' ? 3 : 3, by = -(sub === 'spider' ? 4.6 : sub === 'beetle' ? 3.6 : 2.8) * k + (wk ? -abs(sin(u * 2)) * .6 : 0) + (s === 'idle' ? -BR(P) * .4 : 0);
  const lg = (i, side) => { const sp = sub === 'spider' ? [7, 5, -4.5, -7.5][i] : [5, 0, -5][i], ph = (i + side) % 2 ? .5 : 0, x0 = adv + 1 - i * 1.6 * (sub === 'spider' ? 1 : 1.3), dk = side ? 0 : .35; let fx = x0 + sp * k, fy = -.5, kx = x0 + sp * k * .55, ky = by - 5 * k; if (wk) { const v = (u / TAU + ph) % 1; if (v < .5) fx += 2 - 4 * v / .5; else { fx += -2 + 4 * (v - .5) / .5; fy -= 2.4 * sin(PI * (v - .5) / .5); ky -= 1.2; } } f.bone(x0, by, kx, ky + (sub === 'crab' ? 2 : 0), .7 * k, RP(B, dk), true); f.bone(kx, ky + (sub === 'crab' ? 2 : 0), fx, fy, .6 * k, RP(B, dk), true); };
  if (sub === 'scorp') { const tl = [[-5, -4], [-7, -7.5], [-5, -10.5], [-1.4, -11], [1.2, -8.6]]; let px = adv - 3 * k, py = by - 1; for (let i = 0; i < 5; i++) { const nx = adv + tl[i][0] * k + sin(u * .8 + i) * (s === 'idle' ? .5 : 0) + (s === 'attack' ? at * (i - 1) : 0), ny = by + tl[i][1] * k * .8; f.bone(px, py, nx, ny, 1.1 * k - i * .08, RP(A, i % 2 ? .1 : 0), true); px = nx; py = ny; } f.poly([px, py, px + 3, py + 1.5, px + 1, py + 3.4], RP(C), true); }
  for (let i = 0; i < legs; i++) lg(i, 0);
  if (sub === 'spider') { const ax = adv - 5.2 * k, ay = by - 1 * k; f.ell(ax, ay, 5 * k, 4.4 * k, RP(A, .1), true); if (S.mark) { f.rect(round(ax - 1), round(ay - 1), 2, 3, C); f.px(ax, ay + 2, RP(C)[2]); } f.bone(adv - 1, by, ax + 2, ay, 1.1 * k, RP(B), true); }
  if (sub === 'beetle') { f.ell(adv - 1, by - 1.4 * k, 5.6 * k, 3.9 * k, A, true); f.line(adv - 1, by - 5 * k, adv - 1, by + 1, RP(A)[0]); const fl = s === 'attack' || s === 'cast' ? 1 : 0; if (fl) X.batWing(f, adv - 2, by - 3 * k, .9, 7 * k, RP('#cfe8ff')[3], B, .1); for (let i = 0; i < 3; i++) f.px(adv - 4 + i * 2.6, by - 3.4 * k, RP(C)[3]); }
  if (sub === 'crab' || sub === 'scorp') { f.ell(adv, by - .6, 5.2 * k, 3.1 * k, A, true); if (S.shell) { f.ell(adv - .6, by - 1.6, 4.6 * k, 2.6 * k, RP(C, .05), true); for (let i = 0; i < 4; i++) f.px(adv - 3 + i * 2, by - 3.2 * k, RP(C)[4]); } }
  const hx = adv + 5 * k, hy = by - (sub === 'spider' ? .4 : 1.6) * k;
  if (sub === 'spider') { f.ell(hx - 1, hy, 2.6 * k, 2.3 * k, RP(A), true); for (let i = 0; i < 3; i++) eye(f, hx + i * .9 - 1, hy - 1.3 + (i === 1 ? -.7 : 0), S.eye || '#ff3a3a', 1); f.bone(hx + .6, hy + 1.2, hx + 1.3 + (at > 0 ? 1 : 0), hy + 3.6, .5, RP('#f0e8d0'), true); f.bone(hx + 2, hy + 1, hx + 2.2 + (at > 0 ? 1 : 0), hy + 3.6, .5, RP('#f0e8d0'), true); }
  if (sub === 'beetle') { f.ell(hx - .5, hy + .6, 2.2 * k, 1.9 * k, RP(A, .1), true); eye(f, hx + .6, hy, S.eye || C, 1.2); if (S.horn !== 0) f.poly([hx - 1, hy - 1.4, hx + 3.2 * k, hy - 4.6 * k, hx + 1, hy - .6], RP('#3a2a1a'), true); f.line(hx + 1.6, hy + 1.6, hx + 3.2, hy + 2.8 + (s === 'attack' ? 1 : 0), RP('#e8dcc0')[3]); }
  if (sub === 'crab' || sub === 'scorp') { f.ell(hx - 1, hy - .6, 1.7 * k, 1.5 * k, RP(A, .1), true); eye(f, hx - .5, hy - 1.4, S.eye || '#111', 1); const cl = (sg) => { const op = s === 'attack' ? [0, 1, 1, .6, .2][P.i] : s === 'cast' ? .7 : (wk ? sin(u + sg) * .3 : 0); const bx = adv + 6 * k, by2 = by + 1 + sg * .8, ex = bx + 4 * k + (at > 0 ? at * 2 : 0), ey = by2 - 1.5 * k - sg * 1.2 - op * 2; f.bone(adv + 3 * k, by - .4 + sg * .6, ex - 2 * k, ey + 1.5, .9 * k, RP(A, sg ? .3 : 0), true); f.ell(ex, ey, 2.2 * k, 1.5 * k, RP(A, sg ? .3 : 0), true); f.poly([ex + 1, ey - .2, ex + 3.4 * k, ey - 1.8 * k - op * 1.5, ex + 2.4 * k, ey + .2], RP(S.claw || C), true); f.poly([ex + 1, ey + .6, ex + 3.2 * k, ey + 1.6 * k + op, ex + 2, ey + 1.6], RP(S.claw || C), true); }; cl(1); cl(0); }
  for (let i = 0; i < legs; i++) lg(i, 1);
  if (sub === 'spider' && s === 'cast') { const t = P.i; f.px(hx + 4 + t * 2.5, hy + 3 - t * .6, C); f.px(hx + 5 + t * 2.5, hy + 3 - t * .6, RP(C)[2]); }
  if (S.fx === 'spark') for (let i = 0; i < 4; i++) f.px(-5 + hash(i, P.i, 6) * 12, by - 4 + hash(i, P.i, 7) * 8, i % 2 ? '#ffffff' : C);
  if (S.fx === 'flame') flame(f, round(adv - 1), round(by - 4.4 * k), 4, P.u, [RP(C)[2], RP(C)[3], RP(C)[4]], 4);
  if (S.fx === 'frost') for (let i = 0; i < 3; i++) f.px(-4 + hash(i, P.i, 4) * 10, by - 5 + hash(i, P.i, 5) * 8, '#ffffff');
}

/* ---------------------------------------------------------------- BLOBBY (slimes, mushrooms, shells, mimics, totems) */
function blobby(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, wk = s === 'walk', at = AC(P), sub = S.sub; P_u = P.u;
  if (sub === 'slime') {
    const hop = wk ? abs(sin(u)) : 0, sq = wk ? 1 - (sin(u) > 0 ? 0 : .22) + hop * .2 : 1 + BR(P) * .06 - (s === 'attack' ? at * .2 : 0), w = 6.4 * k / sq, h = 5.4 * k * sq, y = -h - hop * 3 * k, x = at > 0 ? at * 3 : 0;
    if (S.drip) for (let i = 0; i < 3; i++) f.ell(x - 4 + i * 4, -1, 1.2, 1 + ((P.i + i) % 3) * .6, RP(A, .1), false);
    f.ell(x, y, w, h, A, true); f.ell(x - w * .3, y - h * .35, w * .45, h * .3, RP(A, -.15), false);
    if (S.core) { const g = .5 + .5 * sin(u * 2); f.ell(x + .5, y + 1, 2.2 * k, 2 * k, RP(C)[g > .5 ? 4 : 3], false); f.px(x, y, '#ffffff'); }
    if (S.bubbles) for (let i = 0; i < 3; i++) f.px(x - 3 + hash(i, 3, 1) * 6, y - 2 + hash(i, 4, 2) * 4, RP(A)[4]);
    if (S.spk) for (let i = -2; i <= 2; i++) f.poly([x + i * 2.2 - 1, y - h * .75 + abs(i) * .6, x + i * 2.4, y - h * 1.5 + abs(i) * .6, x + i * 2.2 + 1, y - h * .75 + abs(i) * .6], RP(C), true);
    if (S.crown) for (let i = -1; i <= 1; i++) f.px(x + i * 2, y - h - 1 - (i === 0 ? 1 : 0), RP('#ffd060')[3]);
    if (S.horn) f.poly([x + 1, y - h * .8, x + 2.4, y - h * 1.7, x + 3.6, y - h * .7], RP('#e8dcc0'), true);
    eyes(f, x + 1, y - 1 * k, S.eye || '#102', S.eyes || 2, 2.4, 1.4); const op = s === 'attack' && at > 0; f.rect(round(x + 1), round(y + 1.6 * k), op ? 4 : 3, op ? 2 : 1, op ? '#3a0a0a' : RP(A)[0]);
    return;
  }
  if (sub === 'mush') {
    const sw = wk ? sin(u) * 1.2 : 0, y0 = -(wk ? abs(sin(u)) : 0) * 1.2, x = at > 0 ? at * 2 : 0;
    for (const sg of [-1, 1]) f.ell(x + sg * 2 + (sg > 0 ? sw : -sw), -1 + y0, 1.8, 1.1, RP(B), true);
    f.ell(x, -4.4 * k + y0, 3 * k, 4 * k, RP('#e8dcc0'), true); eyes(f, x + .6, -5 * k + y0, '#201020', 2, 2, 1);
    const cy = -9 * k + y0 - BR(P) * .5 + (at < 0 ? at : 0);
    f.ell(x, cy, 7 * k, 4.4 * k, A, true); f.ell(x, cy + 3 * k, 6.4 * k, 1.5, RP(A, .3), true);
    for (let i = 0; i < 4; i++) f.ell(x - 4 * k + i * 2.8 * k, cy - 1 + (i % 2) * 1.6, 1.1 * k, 1 * k, RP(C), false);
    if (S.glow) for (let i = 0; i < 3; i++) f.px(x - 5 + hash(i, P.i, 3) * 10, cy - 6 - hash(i, P.i, 4) * 3, RP(C)[4]);
    if (s === 'attack' || s === 'cast') for (let i = 0; i < 7; i++) f.px(x + 3 + hash(i, P.i, 9) * 8, cy + 2 + hash(i, P.i, 8) * 7, i % 2 ? RP(C)[4] : C);
    return;
  }
  if (sub === 'shell') {
    const by = -3.2 * k + (wk ? -abs(sin(u * 2)) * .5 : 0), x = at > 0 ? at * 2.6 : 0, hd = s === 'idle' || at < 0 ? -2 : 0;
    for (const sg of [-1, 1, 2, 3]) { const ph = sg % 2 ? 0 : PI, sw = wk ? sin(u + ph) * 1.5 : 0; f.ell(x + (sg === -1 ? -4.6 : sg === 1 ? 3.6 : sg === 2 ? -1.4 : 1) * k + sw, -.8, 1.6 * k, 1 * k, RP(B, sg > 1 ? .3 : 0), true); }
    f.ell(x, by - 1.4 * k, 6.4 * k, 4.4 * k, A, true); for (let i = 0; i < 3; i++) f.ell(x - 3.6 * k + i * 3.6 * k, by - 2.8 * k, 1.6 * k, 1.2 * k, RP(C, .05), false);
    if (S.spk) for (let i = 0; i < 4; i++) f.poly([x - 4.4 * k + i * 2.8 * k, by - 4.6 * k, x - 4 * k + i * 2.8 * k, by - 7.4 * k, x - 3.2 * k + i * 2.8 * k, by - 4.6 * k], RP(C), true);
    const hx = x + 6.6 * k + (at > 0 ? at * 2 : hd), hy = by - .4 * k; f.ell(hx, hy, 2.5 * k, 2.1 * k, RP(B, -.05), true); eye(f, hx + .8, hy - .8, S.eye || '#ffd060', 1.2); if (s === 'attack' && at > 0) { f.rect(round(hx + 1), round(hy + .8), 3, 2, '#3a0a0a'); f.px(hx + 1.4, hy + .8, '#fff'); }
    return;
  }
  if (sub === 'mimic') {
    const x = at > 0 ? at * 2 : 0, hop = wk ? abs(sin(u * 1.5)) * 2.6 : 0, op = s === 'attack' ? [.3, 1, 1, .6, .2][P.i] : s === 'cast' ? .9 : s === 'idle' ? .12 : wk ? .3 : 0;
    f.ell(x, -.6 - hop, 7 * k, 1.2, '#000000', false);
    f.box(round(x - 6 * k), round(-7 * k - hop), round(12 * k), round(7 * k - 1), B, true); f.rect(round(x - 6 * k), round(-7 * k - hop + 2), round(12 * k), 1, RP(C)[3]); f.rect(round(x - 6 * k), round(-3 * k - hop), round(12 * k), 1, RP(C)[2]);
    f.rect(round(x - 1), round(-5 * k - hop), 3, 3, RP(C)[4]);
    const ly = -7 * k - hop - op * 5 * k; f.box(round(x - 6 * k), round(ly - 3 * k), round(12 * k), round(3 * k + (op * 3)), A, true); f.rect(round(x - 6 * k), round(ly - 1), round(12 * k), 1, RP(C)[3]);
    if (op > .2) { f.rect(round(x - 5 * k), round(-7 * k - hop - op * 2.4), round(10 * k), round(2 + op * 2), '#3a0a14'); for (let i = 0; i < 5; i++) { f.px(x - 4.4 * k + i * 2.2 * k, -7 * k - hop - op * 2.4 + 1, '#ffffff'); f.px(x - 3.4 * k + i * 2.2 * k, -7 * k - hop + 1, '#ffffff'); } if (op > .6) f.rect(round(x - 1), round(-6 * k - hop), 3, 1, '#d0406a'); eye(f, x - 2.4, ly - .4 * k, '#ffe060', 1.4); eye(f, x + 2.2, ly - .4 * k, '#ffe060', 1.4); }
    for (const sg of [-1, 1]) f.ell(x + sg * 5 * k, -.8, 1.6, 1, RP(B), true);
    return;
  }
  if (sub === 'totem') { // hopping carved idol / pillar
    const hop = wk ? abs(sin(u)) * 2.4 : 0, x = at > 0 ? at * 2 : 0, y = -hop - 1;
    f.box(round(x - 3.4 * k), round(y - 13 * k), round(6.8 * k), round(13 * k), A, true);
    for (let i = 0; i < 3; i++) { f.rect(round(x - 3 * k), round(y - 12 * k + i * 4 * k), round(6 * k), 1, RP(B)[0]); }
    f.rect(round(x - 2.4 * k), round(y - 10 * k), 2, 2, S.eye || C); f.rect(round(x + .6 * k), round(y - 10 * k), 2, 2, S.eye || C); f.rect(round(x - 1.6 * k), round(y - 6.4 * k), round(3.6 * k), 1, '#120808');
    const g = .5 + .5 * sin(u * 2); f.ell(x, y - 3 * k, 1.4 * k, 1.4 * k, RP(C)[g > .5 ? 4 : 3], false);
    if (s === 'attack' || s === 'cast') for (let i = 0; i < 5; i++) f.px(x + 2 + hash(i, P.i, 3) * 9, y - 10 + hash(i, P.i, 4) * 8, i % 2 ? '#ffffff' : C);
    for (const sg of [-1, 1]) f.ell(x + sg * 2.4 * k, y + .4, 1.7, 1, RP(B), true);
  }
}

/* ---------------------------------------------------------------- FLOATER (jellyfish, eyes, wisps, skulls, specters, orbs, lanterns) */
function floater(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, at = AC(P), sub = S.sub, hv = (S.hv || 8) * (k > 1.3 ? 1.1 : 1); P_u = P.u;
  const bob = sin(u * (s === 'walk' ? 1.4 : .9)) * 1.4 + (at < 0 ? at * 2 : 0), x = at > 0 ? at * 3.4 * k : 0, y = -hv * k + bob + (s === 'hurt' ? 1 : 0), cast = s === 'cast' ? [.3, .8, 1, .6][P.i] : 0;
  if (sub === 'jelly') {
    for (let i = 0; i < 5; i++) { const tx = x - 3.6 * k + i * 1.8 * k; for (let j = 0; j < 6; j++) f.px(tx + sin(u + i + j * .7) * (1 + j * .25), y + 3 * k + j * 1.5, j % 2 ? RP(A)[3] : RP(B)[2]); }
    f.ell(x, y, 5.6 * k, 4.2 * k * (1 + sin(u * 1.2) * .06), A, true); f.ell(x - 1.4, y - 1.2, 2.6 * k, 1.5 * k, RP(A)[4], false); f.ell(x, y + 1.4 * k, 3 * k, 1.8 * k, RP(C, -.1), false);
    eyes(f, x + .6, y, S.eye || '#102', 2, 2, 1);
  } else if (sub === 'eye') {
    for (let i = 0; i < (S.tent || 5); i++) { const a = -PI * .8 + i * (PI * 1.6 / ((S.tent || 5) - 1)), l = 5.6 * k; let px = x, py = y + 1; for (let j = 1; j <= 4; j++) { const nx = x + cos(a + PI) * 0 + (i - 2) * j * 1.3 * k + sin(u + i + j) * 1.1, ny = y + 3.4 * k + j * 1.6 * k; f.line(px, py, nx, ny, RP(B)[2]); px = nx; py = ny; } f.px(px, py, RP(C)[3]); }
    f.ell(x, y, 5.4 * k, 5.4 * k, '#f4ecd8', true); const ix = x + 1.8 * k + sin(u * .6) * .8, iy = y + (s === 'cast' ? -.6 : cos(u * .5) * .6); f.ell(ix, iy, 3 * k, 3 * k, S.eye || C, true); f.ell(ix + .3, iy, 1.3 * k, 1.5 * k, '#080408', false); f.px(ix - 1, iy - 1, '#ffffff');
    if (S.lid) f.rect(round(x - 4.4 * k), round(y - 5 * k), round(8.8 * k), 2, RP(A)[1]);
    for (let i = 0; i < 6; i++) f.px(x - 4 + i * 1.6, y - 3 + sin(i) * 2, RP('#c04040')[2]);
  } else if (sub === 'skull') {
    const jaw = s === 'attack' ? [0, 1, 2.6, 1.2, 0][P.i] : s === 'cast' ? 1.5 : (s === 'idle' ? sin(u) * .5 + .5 : 0);
    f.ell(x, y, 4.8 * k, 4.4 * k, RP(S.bone || '#e8e0c8'), true); f.ell(x + .6, y + 3.4 * k + jaw * .6, 3.6 * k, 1.6 * k, RP(S.bone || '#e8e0c8', .1), true);
    f.ell(x - 1.6, y - .4, 1.5 * k, 1.6 * k, '#100810', false); f.ell(x + 2.6, y - .4, 1.5 * k, 1.6 * k, '#100810', false); eye(f, x - 1.6, y - .4, S.eye || C, 1.2); eye(f, x + 2.6, y - .4, S.eye || C, 1.2);
    f.px(x + .4, y + 1.6, '#100810'); f.px(x + 1.4, y + 1.6, '#100810'); for (let i = 0; i < 4; i++) f.px(x - 1.6 + i * 1.4, y + 3.2 * k, '#ffffff');
    if (S.fx !== 'none') for (let i = 0; i < 4; i++) flame(f, round(x - 3 + i * 2.2), round(y - 4 * k), 3 + (i % 2), P.u + i * .17, [RP(C)[2], RP(C)[3], RP(C)[4]], i);
  } else if (sub === 'ghost') {
    const w = sin(u) * 1.4;
    f.poly([x - 4.4 * k, y - 1, x - 3 * k, y - 5.4 * k, x + 2 * k, y - 5.6 * k, x + 4.6 * k, y - 1, x + 5 * k + w, y + 7 * k, x + 2 * k + w, y + 5.4 * k, x - .6 + w * .5, y + 8.4 * k, x - 2.6 * k, y + 5.6 * k, x - 5.6 * k + w, y + 7.4 * k], A, true);
    f.ell(x + 1.2 * k, y - 2.2 * k, 2.4 * k, 2.6 * k, '#06040c', true); eye(f, x + .8 * k, y - 2.6 * k, S.eye || C, 1.2); eye(f, x + 2.6 * k, y - 2.6 * k, S.eye || C, 1.2);
    const arm = [(at > 0 ? 3 : 0) + (cast ? 1 : 0)]; for (const sg of [0, 1]) { const ex = x + 4 * k + (sg ? 3 : 1) * k + at * 2 * k, ey = y + 1 + sg * 2 - cast * 4; f.bone(x + 2.4 * k, y + 1 + sg, ex, ey, .9 * k, RP(A, sg ? .3 : 0), true); f.px(ex + 1, ey - 1, RP(C)[3]); f.px(ex + 1.4, ey, RP(C)[3]); f.px(ex + 1, ey + 1, RP(C)[3]); }
    if (S.cloak) f.line(x - 3 * k, y - 4 * k, x + 3 * k, y - 4.4 * k, RP(C)[3]);
  } else if (sub === 'lantern') {
    f.rect(round(x - .5), round(y - 8 * k), 1, round(5 * k), RP('#3a3a46')[2]); f.ell(x, y - 3 * k, 3 * k, 1.2, RP('#3a3a46'), true); f.box(round(x - 3 * k), round(y - 2 * k), round(6 * k), round(7 * k), '#2a2a34', true);
    const g = .5 + .5 * sin(u * 3); f.ell(x, y + 1.4 * k, 2 * k, 2.8 * k, RP(C)[g > .5 ? 4 : 3], false); f.ell(x, y + 1.4 * k, 1 * k, 1.6 * k, '#ffffff', false); eye(f, x - 1, y + 1 * k, '#201020', 1); eye(f, x + 1, y + 1 * k, '#201020', 1);
    f.ell(x, y + 6 * k, 3 * k, 1, RP('#3a3a46'), true);
  } else { // wisp / orb / elemental core
    const r = 3.6 * k, wob = sin(u * 2) * .5;
    for (let i = 0; i < 5; i++) { const tx = x - 4 * k - i * 1.6 * k, ty = y + 1 + sin(u * 1.4 - i * .9) * 1.6; f.ell(tx, ty, r * (1 - i * .16), r * (1 - i * .16), RP(i % 2 ? B : A, i * .08), i === 0); }
    f.ell(x, y, r + wob, r + wob, A, true); f.ell(x - 1, y - 1, r * .55, r * .5, RP(C)[4], false);
    if (S.sub2 === 'flame') for (let i = 0; i < 4; i++) flame(f, round(x - 2 + i * 1.6), round(y - r), 4 + (i === 1 || i === 2 ? 1 : 0), P.u + i * .2, [RP(C)[2], RP(C)[3], RP(C)[4]], i);
    if (S.sub2 === 'orbit') for (let i = 0; i < 3; i++) { const a = u + i * 2.1; f.ell(x + cos(a) * 6 * k, y + sin(a) * 2.4 * k, 1.2 * k, 1.2 * k, RP(C), true); }
    if (S.sub2 === 'bolt') for (let i = 0; i < 4; i++) f.line(x + (hash(i, P.i, 1) - .5) * 12, y + (hash(i, P.i, 2) - .5) * 10, x + (hash(i, P.i, 3) - .5) * 12, y + (hash(i, P.i, 4) - .5) * 10, i % 2 ? '#ffffff' : C);
    eye(f, x + 1, y - .4, S.eye || '#101010', 1.4); eye(f, x + 3, y - .4, S.eye || '#101010', 1.4);
  }
  if (cast) for (let i = 0; i < 4; i++) f.px(x + 5 + cos(i * 1.6 + P.i) * 4, y - 3 + sin(i * 1.6 + P.i * 1.3) * 4, i % 2 ? '#ffffff' : C);
  if (S.fx === 'frost') for (let i = 0; i < 3; i++) f.px(x - 4 + hash(i, P.i, 4) * 10, y - 5 + hash(i, P.i, 5) * 10, '#ffffff');
  if (S.fx === 'drip') for (let i = 0; i < 2; i++) f.px(x - 2 + i * 4, y + 6 * k + ((P.i + i * 2) % 4), C);
  if (S.fx === 'spark') for (let i = 0; i < 3; i++) f.px(x - 6 + hash(i, P.i, 6) * 12, y - 5 + hash(i, P.i, 7) * 10, i % 2 ? '#ffffff' : C);
}

/* ---------------------------------------------------------------- FLYER (birds, harpies, wyverns, insects) */
function flyer(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, at = AC(P), sub = S.sub, hv = (S.hv || 9) * (k > 1.3 ? 1.1 : 1); P_u = P.u;
  const fl = s === 'idle' || s === 'walk' ? sin(u * (s === 'walk' ? 1 : .7) * (sub === 'insect' ? 3 : 1)) : s === 'attack' ? [.6, 1, -.8, -.2, .5][P.i] : s === 'cast' ? [.2, 1, -.6, .8][P.i] : sin(u * 2) * .8;
  const bob = -fl * 1.5 * (sub === 'insect' ? .4 : 1), x = at > 0 ? at * 3.6 * k : at * 1.4, y = -hv * k + bob + (at > .5 ? 3 : 0);
  if (sub === 'insect') {
    for (const sg of [0, 1]) { f.ell(x - 2 + sg * 2, y - 3.4 * k - fl * (3 + sg), 1.6 * k, 4.6 * k, RP('#cfe8ff', sg ? .2 : 0), false); }
    f.ell(x - 3.6 * k, y + 1, 4.4 * k, 2.8 * k, A, true); for (let i = 0; i < 3; i++) f.line(x - 6 * k + i * 2.2 * k, y - 1.6 * k, x - 5.4 * k + i * 2.2 * k, y + 3, RP(C)[2]); f.poly([x - 8 * k, y + 1, x - 11 * k, y + 2, x - 8 * k, y + 2.4], RP(C), true);
    f.ell(x, y, 2.6 * k, 2.3 * k, RP(A, .1), true); eyes(f, x + .8, y - .8, S.eye || '#a01010', 2, 1.4, 1.3); for (let i = 0; i < 3; i++) f.line(x - 3 + i * 1.6, y + 3, x - 3.4 + i * 1.6, y + 5, RP(B)[2]);
    if (at > 0) f.line(x + 2.6, y + 1.4, x + 4.4, y + 2.4, '#e8dcc0');
    return;
  }
  const wl = (sub === 'wyvern' ? 11 : 9) * k;
  if (sub !== 'harpy') X.batWing(f, x - 1, y - 1.5 * k, .35 + fl * .8, wl, S.wingc || B, A, .3);
  else for (const sg of [0, 1]) { const a = -1 + fl * .9 + sg * .3; let px = x - 1, py = y - 1; for (let j = 0; j < 5; j++) { const nx = px - 1.4 * k + (j ? 0 : 0), ny = py - sin(a) * (2.4 - j * .2) * k; f.bone(px, py, px - 2.2 * k, py - sin(a) * 3 * k - j * .3, (1.2 - j * .15) * k, RP(S.wingc || B, sg ? .3 : 0), true); px -= 2.2 * k; py -= sin(a) * 3 * k; } }
  if (sub === 'wyvern') { f.bone(x - 2 * k, y + 1, x - 7 * k, y + 3 + sin(u) * 2, 1.1 * k, RP(A), true); f.poly([x - 7 * k, y + 3 + sin(u) * 2, x - 10 * k, y + 2 + sin(u) * 2, x - 8 * k, y + 5 + sin(u) * 2], RP(C), true); }
  f.ell(x - 1.4 * k, y + 1, 3.6 * k, 3.1 * k, A, true); f.ell(x - 1 * k, y + 2.4, 2.1 * k, 1.8, RP(S.belly || C, -.1), false);
  if (sub === 'bird' || sub === 'harpy') { f.bone(x - 2 * k, y + 3.4 * k, x - 4.6 * k, y + 6.4 * k, .7 * k, RP(B), true); for (const sg of [0, 1]) f.bone(x - 1 + sg * 1.6, y + 3.6 * k, x - 1 + sg * 2, y + 6 * k + (at > 0 ? -1 : 0), .5 * k, RP('#e8b840'), true); }
  const hx = x + 2.4 * k, hy = y - 1.8 * k;
  if (S.crest) for (let i = 0; i < 3; i++) f.poly([hx - 1 - i * .8, hy - 2 * k, hx - 1.8 - i * 1.4, hy - 4.4 * k - i, hx - .4 - i * .8, hy - 1.6 * k], RP(C, i * .1), true);
  f.ell(hx, hy, 2.5 * k, 2.3 * k, A, true);
  if (sub === 'bird' || sub === 'harpy') f.poly([hx + 2 * k, hy - .6, hx + 4.8 * k, hy + .6, hx + 2 * k, hy + 1.6], RP('#e8b840'), true);
  else { f.ell(hx + 2.2 * k, hy + .8, 2 * k, 1.2 * k, RP(A, -.1), true); if (s === 'attack' && at > 0) f.rect(round(hx + 1), round(hy + 1.4), 4, 2, '#3a0a0a'); }
  eye(f, hx + .6, hy - .8, S.eye || C, 1.3); if (S.horn) for (const sg of [0, 1]) f.poly([hx - .4 + sg * 1.4, hy - 2 * k, hx - 1 + sg * 2.4, hy - 4.6 * k, hx + .6 + sg * 1.4, hy - 1.8 * k], RP('#e8dcc0'), true);
  if (S.fx === 'flame') flame(f, round(x - 3 * k), round(y - 3.4 * k), 4, P.u, [RP(C)[2], RP(C)[3], RP(C)[4]], 2);
  if (S.fx === 'spark') for (let i = 0; i < 4; i++) f.px(x - 8 + hash(i, P.i, 6) * 16, y - 6 + hash(i, P.i, 7) * 12, i % 2 ? '#ffffff' : C);
  if (S.fx === 'frost') for (let i = 0; i < 3; i++) f.px(x - 6 + hash(i, P.i, 4) * 12, y - 6 + hash(i, P.i, 5) * 12, '#ffffff');
  if (s === 'cast') for (let i = 0; i < 3; i++) f.px(hx + 4 + P.i * 2 + i, hy + i - 1, C);
}

/* ---------------------------------------------------------------- PLANT (treants, bulbs, vine-beasts, cacti) */
function plant(f, P, S) {
  const [A, B, C] = S.pal, k = S.k || 1, s = P.s, u = P.u * TAU, wk = s === 'walk', at = AC(P), sub = S.sub; P_u = P.u;
  if (sub === 'bulb') { // carnivorous flower on roots
    const sw = sin(u * .8) * 1.4, lunge = at > 0 ? at * 4 : 0, op = s === 'attack' ? [.2, 1, 1, .5, 0][P.i] : s === 'cast' ? .8 : .15 + (s === 'idle' ? sin(u) * .1 : 0), hop = wk ? abs(sin(u)) * 1.6 : 0;
    for (let i = 0; i < 4; i++) f.bone(-3 + i * 2, -1 - hop, -4 + i * 2.6 + (wk ? sin(u + i) * 1.4 : 0), 0, .8, RP(B), true);
    const hx = 1 + sw + lunge, hy = -11 * k - hop;
    f.bone(0, -1 - hop, hx - 1, hy + 3, 1.3 * k, RP(A, -.05), true); f.bone(.4, -4 * k - hop, 4 * k, -4 * k - 2 - hop, .8, RP(A), true); f.ell(5 * k, -5 * k - hop, 2.4 * k, 1.1 * k, RP(A, .1), true);
    for (let i = 0; i < 6; i++) { const a = -PI * .9 + i * .55; f.ell(hx + cos(a) * 4 * k, hy + sin(a) * 4 * k - op, 2.2 * k, 1.5 * k, RP(S.petal || C, (i % 2) * .15), true); }
    f.ell(hx, hy, 3.6 * k, 3.6 * k * (1 + op * .3), A, true); f.rect(round(hx - 2), round(hy - 1 + op), 5, round(1 + op * 3), '#3a0a14'); for (let i = 0; i < 4; i++) { f.px(hx - 2 + i * 1.4, hy - 1 + op, '#ffffff'); f.px(hx - 1.4 + i * 1.4, hy + op * 2.4, '#ffffff'); }
    eyes(f, hx - 1.4, hy - 2.4 * k, '#201020', 2, 2.6, 1);
    if (S.spore && (s === 'attack' || s === 'cast')) for (let i = 0; i < 6; i++) f.px(hx + 3 + hash(i, P.i, 9) * 8, hy - 3 + hash(i, P.i, 8) * 8, i % 2 ? '#ffffff' : C);
    return;
  }
  if (sub === 'cactus') {
    const hop = wk ? abs(sin(u)) * 1.4 : 0, x = at > 0 ? at * 2 : 0;
    f.box(round(x - 3 * k), round(-12 * k - hop), round(6 * k), round(11 * k), A, true); for (let i = 0; i < 3; i++) f.line(x - 1 + i, -12 * k - hop + 1, x - 1 + i, -2 - hop, RP(A)[0]);
    for (const sg of [-1, 1]) { const up = s === 'cast' || (s === 'attack' && sg > 0 && at > 0) ? 4 : 0; f.bone(x + sg * 3 * k, -6 * k - hop, x + sg * 6 * k, -6.4 * k - hop, 1.1 * k, RP(A), true); f.bone(x + sg * 6 * k, -6.4 * k - hop, x + sg * 6.4 * k, -10 * k - hop - up, 1.1 * k, RP(A), true); }
    for (let i = 0; i < 7; i++) f.px(x - 4 + hash(i, 2, 1) * 9, -12 * k - hop + hash(i, 3, 2) * 10 * k, '#f4ecd8'); f.ell(x, -13 * k - hop, 1.3, 1, RP(S.petal || C), true);
    eyes(f, x - 1, -9 * k - hop, '#201020', 2, 2.4, 1); f.rect(round(x - 1), round(-7 * k - hop), 3, 1, '#201020');
    for (const sg of [-1, 1]) f.ell(x + sg * 2 * k + (sg > 0 ? 1 : -1) * (wk ? sin(u) : 0), -.8, 1.7, 1, RP(B), true);
    return;
  }
  // treant / vine walker: trunk body with branches and face
  const legL = 4 * k, bob = (wk ? -abs(sin(u)) * .8 : 0) + (s === 'idle' ? -BR(P) * .4 : 0), lean = at > 0 ? at * 2.4 : at * 1.2, top = -legL - 9 * k + bob;
  for (const sg of [-1, 1]) { const ph = sg > 0 ? 0 : PI, sw = wk ? sin(u + ph) * 2.4 : 0; lim(f, sg * 1.6 * k, -legL, sg * 2 * k + sw, -.6, 1.5 * k, B, sg < 0 ? .35 : 0); f.ell(sg * 2 * k + sw + 1, -.5, 2.2 * k, 1, B, true); }
  for (let i = 0; i < 4; i++) f.bone(-2 + i * 1.6, top + 8 * k, -3 + i * 1.4 - sin(u + i) * .6, -legL - 1, .7, RP(C, .1), true);
  f.ell(lean * .5, top + 4.8 * k, 3.8 * k, 5.6 * k, A, true); for (let i = 0; i < 4; i++) f.line(lean * .5 - 2 * k, top + 2 * k + i * 2.4, lean * .5 - 1.4 * k, top + 3.4 * k + i * 2.4, RP(A)[0]);
  const br = (sg, up) => { const sx = lean * .6 + sg * 3 * k, sy = top + 3 * k; let ex = sx + sg * 4 * k + (sg > 0 ? lean * 1.6 : 0), ey = sy - up * 4 + (s === 'cast' ? -6 : 0) + (sg > 0 && s === 'attack' ? [4, -4, 5, 4, 2][P.i] : 0); f.bone(sx, sy, ex, ey, 1.3 * k, RP(A, sg < 0 ? .3 : 0), true); for (let i = -1; i <= 1; i++) f.bone(ex, ey, ex + sg * 2 + i * .6, ey - 2.4 + abs(i), .6, RP(B), true); f.ell(ex, ey - 1, 1.5, 1.2, RP(S.leaf || C), true); };
  br(-1, 1); br(1, sin(u) * .5);
  f.ell(lean * .5, top + 2 * k, 4.4 * k, 3.4 * k, RP(S.leaf || C, .05), true); for (let i = 0; i < 6; i++) f.ell(lean * .5 - 4 * k + i * 1.6 * k, top - .6 * k + (i % 2) * 1.4, 1.6 * k, 1.2 * k, RP(S.leaf || C, (i % 3) * .1), true);
  const fx = lean * .5 + 1.2 * k, fy = top + 4.4 * k; eyes(f, fx - 1, fy - 1.4, S.eye || '#ffe060', 2, 2.6, 1.3); const op = s === 'attack' && at > 0; f.rect(round(fx - 1), round(fy + 1.6), op ? 5 : 3, op ? 3 : 1, '#120808');
  if (S.fx === 'drip') for (let i = 0; i < 2; i++) f.px(fx - 2 + i * 4, fy + 4 + ((P.i + i * 2) % 4), RP(C)[3]);
  if (S.fx === 'flame') flame(f, round(lean * .5), round(top - 3 * k), 4, P.u, [RP('#ff7a30')[2], RP('#ffd060')[3], RP('#ffffff')[4]], 3);
}

/* ---------------------------------------------------------------- registry */
const PLAN = { biped, quad, crawler, blobby, floater, flyer, plant }; SP._plan = PLAN;
const cellOf = S => { const h = (S.k || 1) * (S.plan === 'biped' ? 14 : S.plan === 'floater' || S.plan === 'flyer' ? 16 : 12); return h > 40 ? [64, 64] : h > 26 ? [48, 48] : h > 17 ? [40, 40] : [28, 28]; };
for (const id of D.MON2_LIST) {
  const e = D.ENEMIES[id], S = e.sp; if (!S || !PLAN[S.plan]) continue;
  S.pal = e.pal; const fn = PLAN[S.plan], cell = cellOf(S), big = cell[0] >= 48;
  const flying = S.plan === 'flyer' || S.plan === 'floater';
  def(id, cell, { H: round((S.k || 1) * (S.plan === 'floater' ? 14 : S.plan === 'flyer' ? 16 : 14)) + 6, sh: [round(3 + (S.k || 1) * 3.4), 1.4 + (S.k || 1) * .5], death: S.plan === 'flyer' ? 'drop' : S.plan === 'floater' ? 'fade' : (S.plan === 'biped' && (S.ribs || S.hd === 'skull')) ? 'pile' : 'fall', fly: flying ? 8 * (S.k || 1) : 0, fps: { idle: S.plan === 'floater' ? 6 : 4, walk: flying ? 12 : 10 }, alias: { dodge: 'idle' }, draw: (f, P) => fn(f, P, S) });
}
})();
