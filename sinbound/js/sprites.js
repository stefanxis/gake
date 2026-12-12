/* SINBOUND sprites: procedural animated pixel-art sheets (baked lazily per key into offscreen canvases).
   Public API: SB.Sprites.draw / info / keys / sheet / drawWeapon / ready.  No Math.random, no DOM tree access. */
(function () {
'use strict';
const SB = window.SB = window.SB || {};
const SP = SB.Sprites = SB.Sprites || {};
const floor = Math.floor, ceil = Math.ceil, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, atan2 = Math.atan2, pow = Math.pow;
const TAU = PI * 2;
const ORDER = ['idle', 'walk', 'attack', 'cast', 'dodge', 'hurt', 'death'];
const CNT = { idle: 4, walk: 6, attack: 5, cast: 4, dodge: 3, hurt: 2, death: 6 };
const LOOP = { idle: 1, walk: 1 };
const DUR = { attack: 0.5, cast: 0.5, dodge: 0.3, hurt: 0.26, death: 0.9 };

/* =========================== helper kit =========================== */
function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function pk(r, g, b) { return (0xff000000 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0; }
function mixc(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
const _rc = {};
/* shade ramp: [deep, shade, base, light, highlight] (packed ABGR). dk darkens the whole ramp (far limbs). */
let RMAP = null; // colour remap active while a recoloured enemy variant is baked (hardcoded rig colours follow the variant palette)
function RP(h, dk) {
  if (typeof h !== 'string') return h;
  if (RMAP) h = RMAP(h);
  const key = h + (dk || ''); if (_rc[key]) return _rc[key];
  let c = rgb(h); if (dk) c = mixc(c, [10, 6, 22], dk);
  const lum = (c[0] * .3 + c[1] * .55 + c[2] * .15) / 255, up = (v, m) => [v[0] * m, v[1] * m, v[2] * m];
  return _rc[key] = [mixc(c, [10, 5, 26], .7), mixc(c, [34, 16, 62], .4), c, mixc(up(c, 1.15), [255, 232, 190], .08 + .22 * lum), mixc(up(c, 1.35), [255, 248, 228], .12 + .5 * lum)].map(v => pk(min(255, v[0]) | 0, min(255, v[1]) | 0, min(255, v[2]) | 0));
}
function C1(h) { if (typeof h !== 'string') return h; if (RMAP) h = RMAP(h); const c = rgb(h); return pk(c[0], c[1], c[2]); }
const lit = (nx, ny, nz) => -.52 * nx - .62 * ny + .3 * nz;
const tone = l => l > .62 ? 4 : l > .22 ? 3 : l > -.18 ? 2 : l > -.55 ? 1 : 0;

function Frame(w, h, ax, ay) { this.w = w; this.h = h; this.ax = ax; this.ay = ay; this.d = new Uint32Array(w * h); this.m = new Uint8Array(w * h); }
const FP = Frame.prototype;
FP.px = function (x, y, c) { x = round(x) + this.ax; y = round(y) + this.ay; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = C1(c); };
FP.rect = function (x, y, w, h, c) { c = C1(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); };
FP.line = function (x0, y0, x1, y1, c) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const dx = abs(x1 - x0), dy = -abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (let g = 0; g < 400; g++) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
/* generic shaded fill. fn(x,y)->null|light(-1..1).  ol: true (ramp deep) | packed colour | falsy */
FP.fill = function (x0, y0, x1, y1, fn, rp, ol) {
  const pts = [], w = this.w, h = this.h, ax = this.ax, ay = this.ay, d = this.d, m = this.m; rp = RP(rp);
  x0 = floor(x0); y0 = floor(y0); x1 = ceil(x1); y1 = ceil(y1);
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const l = fn(X + .5, Y + .5); if (l !== null && l !== undefined) pts.push(X + ax, Y + ay, l); }
  if (ol) {
    const oc = ol === true ? rp[0] : C1(ol);
    for (let k = 0; k < pts.length; k += 3) if (pts[k] >= 0 && pts[k + 1] >= 0 && pts[k] < w && pts[k + 1] < h) m[pts[k + 1] * w + pts[k]] = 1;
    for (let k = 0; k < pts.length; k += 3) { const X = pts[k], Y = pts[k + 1]; for (let q = 0; q < 4; q++) { const nx = X + (q === 0 ? -1 : q === 1 ? 1 : 0), ny = Y + (q === 2 ? -1 : q === 3 ? 1 : 0); if (nx >= 0 && ny >= 0 && nx < w && ny < h && !m[ny * w + nx]) d[ny * w + nx] = oc; } }
    for (let k = 0; k < pts.length; k += 3) if (pts[k] >= 0 && pts[k + 1] >= 0 && pts[k] < w && pts[k + 1] < h) m[pts[k + 1] * w + pts[k]] = 0;
  }
  for (let k = 0; k < pts.length; k += 3) { const X = pts[k], Y = pts[k + 1]; if (X >= 0 && Y >= 0 && X < w && Y < h) d[Y * w + X] = rp[tone(pts[k + 2])]; }
};
FP.ell = function (cx, cy, rx, ry, rp, ol) { this.fill(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => { const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny; return q > 1 ? null : lit(nx, ny, sqrt(1 - q)); }, rp, ol); };
FP.box = function (x, y, w, h, rp, ol, rd) { this.fill(x, y, x + w, y + h, (px, py) => { if (px < x || py < y || px > x + w || py > y + h) return null; const nx = (px - x - w / 2) / (w / 2), ny = (py - y - h / 2) / (h / 2); if (rd) { const dx = min(px - x, x + w - px), dy = min(py - y, y + h - py); if (dx < rd && dy < rd && (rd - dx) + (rd - dy) > rd + .6) return null; } return lit(nx * .95, ny * .7, sqrt(max(.05, 1 - nx * nx * .6 - ny * ny * .2))); }, rp, ol); };
FP.bone = function (ax, ay, bx, by, r, rp, ol) { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6; this.fill(min(ax, bx) - r, min(ay, by) - r, max(ax, bx) + r, max(ay, by) + r, (x, y) => { let t = ((x - ax) * dx + (y - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = x - ax - dx * t, qy = y - ay - dy * t, q = (qx * qx + qy * qy) / (r * r); return q > 1 ? null : lit(qx / r, qy / r, sqrt(1 - q)); }, rp, ol); };
FP.poly = function (p, rp, ol) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = min(x0, p[i]); x1 = max(x1, p[i]); y0 = min(y0, p[i + 1]); y1 = max(y1, p[i + 1]); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1, n = p.length / 2;
  this.fill(x0, y0, x1, y1, (x, y) => { let ins = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins ? lit((x - cx) / hw * .8, (y - cy) / hh * .8, .7) : null; }, rp, ol);
};
/* final 1px selective outline: tinted dark version of the neighbouring colour */
FP.outline = function () {
  const w = this.w, h = this.h, d = this.d, o = new Uint32Array(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (d[i]) continue; let n = 0;
    if (x > 0 && d[i - 1]) n = d[i - 1]; else if (y > 0 && d[i - w]) n = d[i - w]; else if (x < w - 1 && d[i + 1]) n = d[i + 1]; else if (y < h - 1 && d[i + w]) n = d[i + w];
    if (n) o[i] = pk((n & 255) * .2 + 9, (n >> 8 & 255) * .2 + 5, (n >> 16 & 255) * .22 + 15);
  }
  this.d = o;
};
/* inverse-mapped nearest warp (coordinates relative to the anchor). inv(x,y) sets W.x/W.y. */
const W = { x: 0, y: 0 };
function warp(fr, inv) {
  const o = new Frame(fr.w, fr.h, fr.ax, fr.ay), w = fr.w, h = fr.h;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { inv(X - fr.ax + .5, Y - fr.ay + .5); const sx = floor(W.x) + fr.ax, sy = floor(W.y) + fr.ay; if (sx >= 0 && sy >= 0 && sx < w && sy < h) o.d[Y * w + X] = fr.d[sy * w + sx]; }
  return o;
}
function dim(fr, t, col) { const c = rgb(col || '#0a0614'); for (let i = 0; i < fr.d.length; i++) { const v = fr.d[i]; if (v) fr.d[i] = pk((v & 255) * (1 - t) + c[0] * t, (v >> 8 & 255) * (1 - t) + c[1] * t, (v >> 16 & 255) * (1 - t) + c[2] * t); } }
function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }

/* =========================== humanoid rig =========================== */
function ik(hx, hy, fx, fy, a, b, dir) {
  let dx = fx - hx, dy = fy - hy, d = sqrt(dx * dx + dy * dy); const mx = a + b - .05;
  if (d > mx) { fx = hx + dx * mx / d; fy = hy + dy * mx / d; dx = fx - hx; dy = fy - hy; d = mx; } if (d < .6) d = .6;
  const ca = max(-1, min(1, (a * a + d * d - b * b) / (2 * a * d))), an = atan2(dy, dx) - dir * Math.acos(ca);
  return [hx + cos(an) * a, hy + sin(an) * a, fx, fy];
}
/* attack tables: hand targets relative to the front shoulder (scaled by size); F = front hand, B = back hand, lean = torso lean, wa = held-item angle */
const AT = {
  slash: { F: [[-2, -6], [-4, -11], [9, 1], [8, 5], [4, 6]], B: [[-1, 1], [-2, -3], [3, 4], [2, 6], [0, 7]], lean: [-1, -2.5, 3, 2, .5], wa: [-1.7, -2.3, .5, 1, .3] },
  bow: { F: [[8, -.5], [8.5, -.5], [9, -.5], [8, 0], [6, 2]], B: [[4, 0], [0, -.5], [-2, -.5], [6, .5], [2, 3]], lean: [0, -.5, -1, 1, 0], wa: [0, 0, 0, 0, 0] },
  slam: { F: [[2, -6], [2, -13], [9, 3], [8, 6], [4, 6]], B: [[1, -4], [1, -11], [7, 4], [6, 6], [2, 6]], lean: [0, -3, 4, 3, 1], wa: [-1.3, -2.1, .9, 1, .5] },
  stab: { F: [[-1, 1], [-4, 1], [11, -1], [9, 0], [4, 3]], B: [[0, 4], [-1, 3], [3, 3], [2, 5], [0, 6]], lean: [-1, -2, 3, 1.5, 0], wa: [-.1, -.1, 0, 0, -.2] },
  cast: { F: [[4, -1], [5, -6], [8, -11], [6, -8]], B: [[0, 3], [1, -1], [4, -9], [2, -4]], lean: [0, -1, 1.5, 0], wa: [-.5, -1, -1.4, -1] },
  hurt: { F: [[3, 2], [4, 1]], B: [[-3, 2], [-4, 1]], lean: [-2, -3], wa: [-1, -1] }
};
function humPose(P, S, k) {
  const s = P.s, i = P.i, u = P.u, o = { dy: 0, lean: 0, F: [2.3 * k, 0], B: [-2 * k, 0], hF: [1.8 * k, 7.2 * k], hB: [-1 * k, 7.4 * k], wa: -1 };
  if (s === 'idle') { const br = [0, .55, 1, .55][i]; o.dy = br * .6; o.hF[1] -= br * .3; o.hB[1] -= br * .3; o.lean = br * .3; o.wa = -1.05 + br * .05; }
  else if (s === 'walk') {
    const A = 3.6 * k, ft = v => { v = (v % 1 + 1) % 1; return v < .5 ? [A - 2 * A * v / .5, 0] : [-A + 2 * A * (v - .5) / .5, -2.6 * k * sin(PI * (v - .5) / .5)]; };
    o.F = ft(u); o.B = ft(u + .5); o.dy = -abs(sin(TAU * u)) * 1.1 + .6; o.lean = 1 * k; o.hF = [1.8 * k + o.B[0] * .5, 7 * k]; o.hB = [-1 * k + o.F[0] * .5, 7 * k]; o.wa = -1 + o.B[0] * .05;
  } else if (s === 'attack' || s === 'cast' || s === 'hurt') {
    const T = AT[s === 'attack' ? (S.atk || 'slash') : s === 'cast' ? 'cast' : 'hurt'], q = T.F[min(i, T.F.length - 1)], r = T.B[min(i, T.B.length - 1)];
    o.hF = [q[0] * k, q[1] * k]; o.hB = [r[0] * k, r[1] * k]; o.lean = T.lean[min(i, T.lean.length - 1)] * k; o.wa = T.wa[min(i, T.wa.length - 1)];
    if (s === 'attack') { const st = [0, -1, 2, 1, 0][i]; o.F[0] += st * k * .8; o.dy = [0, .5, 1.2, 1, .5][i]; o.B[0] -= st * .4; }
    if (s === 'cast') { o.dy = [.3, .8, -.4, 0][i]; o.F[0] -= .5; }
  } else if (s === 'dodge') { o.dy = [3.2, 5.5, 3][i] * k; o.lean = [4, 6, 3][i] * k; o.F = [3 * k, 0]; o.B = [-1 * k, 0]; o.hF = [-1 * k, 5 * k]; o.hB = [-3 * k, 4 * k]; }
  return o;
}
/* style S: sc, legs, boots, arm, glove, torso, skin, hair, tw, th, hr, robe, atk, back(f,J), mid(f,J), head(f,J), front(f,J), nolegs */
function rig(f, P, S) {
  if (P.dir === 'd' || P.dir === 'u') return rigFB(f, P, S);
  const k = S.sc || 1, o = humPose(P, S, k); if (S.pose) S.pose(o, P, k); o.lean += (S.lean0 || 0) * k; const leg = 3.6 * k, tw = 3.1 * (S.tw || 1) * k, th = 6.3 * k * (S.th || 1), hr = 3.3 * k * (S.hr || 1);
  const hipY = -(2 * leg * .96 + 1.3 * k) + o.dy * (o.dy < 0 ? 1 : 1), hipX = S.hipx || 0;
  const shY = hipY - th, lean = o.lean, shX = lean + .7 * k, shbX = lean - 1.6 * k;
  const J = { k, P, o, hipX, hipY, shX, shY, shbX, th, tw, hr, S, w: sin(TAU * P.u), w2: sin(TAU * P.u * 2 + 1), hcx: lean + 1.1 * k + (S.hdx || 0), hcy: shY - hr * .8 + (S.hdy || 0) };
  const fy = -1.3 * k;
  J.legF = ik(hipX + 1.2 * k, hipY, hipX + 1.2 * k + o.F[0], fy + o.F[1], leg, leg, 1);
  J.legB = ik(hipX - 1.2 * k, hipY, hipX - 1.2 * k + o.B[0], fy + o.B[1], leg, leg, 1);
  const al = 4.1 * k * (S.al || 1);
  J.armF = ik(shX, shY + 1.5 * k, shX + o.hF[0], shY + 1.5 * k + o.hF[1], al, al, -1);
  J.armB = ik(shbX, shY + 1.6 * k, shbX + o.hB[0], shY + 1.6 * k + o.hB[1], al, al, -1);
  J.hf = [J.armF[2], J.armF[3]]; J.hb = [J.armB[2], J.armB[3]];
  const lr = (S.lr || 1.6) * k, ar = (S.ar || 1.35) * k;
  if (S.back) S.back(f, J);
  // far arm
  f.bone(shbX, shY + 1.6 * k, J.armB[0], J.armB[1], ar, RP(S.arm, .3), true); f.bone(J.armB[0], J.armB[1], J.armB[2], J.armB[3], ar * .9, RP(S.arm2 || S.arm, .3), true);
  if (S.handB) S.handB(f, J); else f.ell(J.armB[2], J.armB[3], 1.4 * k, 1.4 * k, RP(S.glove || S.skin, .3), true);
  // legs
  const legs = (a, hx, dk) => { f.bone(hx, hipY, a[0], a[1], lr, RP(S.legs, dk), true); f.bone(a[0], a[1], a[2], a[3], lr * .92, RP(S.legs, dk), true); f.ell(a[2] + .9 * k, a[3] + .1, 2.5 * k, 1.5 * k, RP(S.boots || '#2b2230', dk), true); };
  const hasLegs = !S.robe && !S.nolegs;
  if (hasLegs) legs(J.legB, hipX - 1.2 * k, .3);
  if (S.mid) S.mid(f, J);
  // torso
  const tp = [shX - tw * 1.05, shY + .5 * k, shX + tw * 1.05, shY + .5 * k, hipX + tw * .8, hipY + 1.2 * k, hipX - tw * .8, hipY + 1.2 * k];
  if (S.robe) { rob(f, J); }
  f.poly(tp, S.torso, true);
  if (hasLegs) legs(J.legF, hipX + 1.2 * k, 0);
  if (S.torsoDeco) S.torsoDeco(f, J);
  // head
  if (S.head) S.head(f, J); else face(f, J);
  // front arm
  f.bone(shX, shY + 1.5 * k, J.armF[0], J.armF[1], ar, RP(S.arm), true); f.bone(J.armF[0], J.armF[1], J.armF[2], J.armF[3], ar * .9, RP(S.arm2 || S.arm), true);
  if (S.handF) S.handF(f, J); else f.ell(J.armF[2], J.armF[3], 1.4 * k, 1.4 * k, RP(S.glove || S.skin), true);
  if (S.front) S.front(f, J);
  return J;
}
function rob(f, J) { // long robe skirt with swaying hem
  const S = J.S, k = J.k, sw = sin(TAU * J.P.u * (J.P.s === 'walk' ? 1 : 1)) * (J.P.s === 'walk' ? 1.6 : .6) * k, hw = (S.hem || 5) * k, hy = -1.2 * k;
  const bob = J.P.s === 'idle' ? [0, .3, .6, .3][J.P.i] : 0;
  f.poly([J.hipX - 3 * k, J.hipY, J.hipX + 3 * k, J.hipY, J.hipX + hw + sw * .6 + 1.2 * k, hy, J.hipX + hw * .3 + sw * .5, hy + .8, J.hipX - hw * .35 + sw * .4, hy, J.hipX - hw + sw * .3 + .2, hy - .2 - bob * 0], S.robe, true);
  if (J.P.s === 'walk') { const s2 = J.P.u < .5 ? 1 : -1; f.ell(J.hipX + 2 * k + s2 * 2.2 * k, hy + .3, 1.9 * k, 1.1 * k, S.boots || '#2b2230', true); }
}
function face(f, J, o) {
  o = o || {}; const S = J.S, k = J.k, hx = J.hcx, hy = J.hcy, hr = J.hr, sk = o.skin || S.skin;
  f.ell(hx, hy, hr, hr * .94, sk, true);
  const e = o.eye || '#1a0f18'; f.rect(round(hx + hr * .45), round(hy - hr * .1), max(1, round(k * .8)), max(1, round(k * 1.3)), e);
  if (S.hair) { f.fill(hx - hr, hy - hr, hx + hr, hy + hr, (x, y) => { const nx = (x - hx) / hr, ny = (y - hy) / (hr * .94), q = nx * nx + ny * ny; return q > 1 || ny > -.25 - nx * .35 ? null : lit(nx, ny, sqrt(1 - q)); }, S.hair, true); }
}

/* =========================== post transforms =========================== */
/* xf: lean (top shifts right), sq (vertical squash about ground), sx, flipY, rot (lie down, head left), dx, dy */
let CURDIR = 'r';
function xf(fr, o, H) {
  const lean = CURDIR === 'r' ? (o.lean || 0) : 0, sq = o.sq || 1, sx = o.sx || 1, dx = o.dx || 0, dy = o.dy || 0;
  return warp(fr, (x, y) => {
    x -= dx; y -= dy;
    if (o.rot) { W.y = x - H * .5; W.x = (o.rotY || -8) - y; return; }
    y /= sq; x /= sx; x -= lean * (-y) / H; if (o.flip) y = -H - y;
    W.x = x; W.y = y;
  });
}
function scatter(fr, t, H, seed) { // crumble into a pile on the ground
  const o = new Frame(fr.w, fr.h, fr.ax, fr.ay), w = fr.w, h = fr.h;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const c = fr.d[Y * w + X]; if (!c) continue; const x = X - fr.ax, y = Y - fr.ay, r = hash(X, Y, seed);
    if (t > .7 && r < (t - .7) * .5) continue;
    const ny = round(y * (1 - .84 * t) - t * (r * 2 - .5) * (y < -3 ? 1.5 : 0)), nx = round(x * (1 + .55 * t) + (r - .5) * 6 * t);
    for (let q = 0; q < 2; q++) { const px = nx + q + fr.ax, py = ny + fr.ay; if (px >= 0 && py >= 0 && px < w && py < h) o.d[py * w + px] = c; }
  }
  return o;
}
function dissolve(fr, t, rise, seed) {
  const o = new Frame(fr.w, fr.h, fr.ax, fr.ay), w = fr.w, h = fr.h;
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const c = fr.d[Y * w + X]; if (!c) continue; const r = hash(X, Y, seed), y = Y - fr.ay;
    if (r < t * 1.08 - .04 + (y > -6 ? .1 * t : 0)) continue;
    const ny = Y - round(t * rise * (.5 + r)), nx = X + round((r - .5) * 3 * t); if (ny >= 0 && nx >= 0 && nx < w && ny < h) o.d[ny * w + nx] = c;
  }
  return o;
}
function post(fr, D, st, i, n) {
  const H = D.H || 22, m = D.death;
  if (st === 'hurt') return xf(fr, { lean: [-2.5, -1.4][i], sq: [.96, .98][i] }, H);
  if (st === 'dodge' && D.dodge) return [xf(fr, { lean: 3, sq: .82 }, H), xf(fr, { lean: 5, sq: .62, flip: 1 }, H), xf(fr, { lean: 2, sq: .9 }, H)][i];
  if (st !== 'death') return fr;
  if (m === 'fall') { if (i < 4) return xf(fr, [{ lean: -2.5 }, { lean: -5, sq: .96 }, { lean: -6, sq: .86, dy: 1, dx: 1 }, { lean: -8, sq: .7, dy: 2, dx: 2 }][i], H); fr = xf(fr, { rot: 1 }, H); if (i === 5) { dim(fr, .22); fr = xf(fr, { dy: 1 }, H); } return fr; }
  if (m === 'pile') { if (i < 2) return xf(fr, { lean: [-2.5, -4][i], sq: [1, .95][i] }, H); fr = scatter(fr, [0, 0, .3, .6, .85, 1][i], H, 3); if (i === 5) dim(fr, .3); return fr; }
  if (m === 'crumble') { if (i < 3) return xf(fr, [{ lean: -1.5 }, { lean: -3, sq: .93 }, { lean: -5, sq: .8 }][i], H); fr = xf(fr, { lean: -6, sq: [1, 1, 1, .72, .6, .5][i] }, H); fr = scatter(fr, [0, 0, 0, .35, .75, 1][i], H, 5); if (i === 5) dim(fr, .35); return fr; }
  if (m === 'fade') { fr = dissolve(fr, [0, .12, .3, .5, .72, .93][i], D.rise || 10, 7); return i < 2 ? xf(fr, { lean: -2 }, H) : fr; }
  if (m === 'drop') { // flyers: tumble to the ground, end squashed
    const fl = D.fly || 8; if (i < 2) return xf(fr, { lean: [-3, -7][i], sq: .95 }, H);
    fr = xf(fr, { lean: [0, 0, -9, -10, -10, -10][i], flip: i === 2 ? 1 : 0, sq: [1, 1, .8, .6, .5, .46][i] }, H); return xf(fr, { dy: [0, 0, 0, fl * .5, fl, fl][i] - (i > 2 ? 0 : 0) }, H);
  }
  return fr;
}

/* =========================== registry / bake =========================== */
const DEFS = {};
const KEYS = [];
function def(key, cell, o) { KEYS.push(key); DEFS[key] = Object.assign({ key, cell, anchor: [cell[0] >> 1, cell[1] - (cell[0] > 60 ? 6 : 3)], fps: { idle: 4, walk: 10 }, sh: [6, 2], shy: 0, death: 'fall', fly: 0, H: 22, dodge: false, alias: {} }, o); return DEFS[key]; }
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* keep the silhouette (plus its 1px outline) inside the cell: nudge horizontally, and up by at most 3px */
function fit(fr, st) {
  const w = fr.w, h = fr.h; let x0 = w, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (fr.d[y * w + x]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  if (x1 < 0) return fr; let dx = 0, dy = 0;
  if (x1 - x0 + 3 <= w) { if (x0 < 1) dx = 1 - x0; else if (x1 > w - 2) dx = w - 2 - x1; } else dx = round((w - 1 - (x0 + x1)) / 2);
  if (y1 > h - 2 && st !== 'death') dy = max(-3, h - 2 - y1);
  if (!dx && !dy) return fr;
  const o = new Frame(w, h, fr.ax, fr.ay);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fr.d[y * w + x]; if (!c) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < w && ny < h) o.d[ny * w + nx] = c; }
  return o;
}
function renderFrame(D, st, i, n, dir) {
  dir = dir || 'r'; CURDIR = dir;
  const [cw, ch] = D.cell, fr = new Frame(cw, ch, D.anchor[0], D.anchor[1]);
  const ps = st === 'death' ? 'hurt' : st, pi = st === 'death' ? (i < 3 ? 0 : 1) : i, pn = st === 'death' ? 2 : n;
  const P = { s: ps, i: pi, n: pn, u: LOOP[st] ? i / n : i / max(1, n - 1), k: D.key, st, di: i, D, dir };
  if (st === 'death' && D.deathPose) P.s = D.deathPose;
  (dir === 'd' ? D.drawD || D.draw : dir === 'u' ? D.drawU || D.draw : D.draw)(fr, P);
  const out0 = D.lift ? xf(fr, { dy: -D.lift(P) }, D.H) : fr;
  const out = fit(post(out0, D, st, i, n), st); out.outline(); CURDIR = 'r'; return out;
}
function bakeDir(D, dir) {
  D.S = D.S || {}; if (D.S[dir]) return D.S[dir];
  const [cw, ch] = D.cell, cols = 6, cv = mkCanvas(cols * cw, ORDER.length * ch), cx = cv.getContext('2d'), cw2 = mkCanvas(cols * cw, ORDER.length * ch), cx2 = cw2.getContext('2d');
  D.counts = {}; let top = 1e9, bot = -1e9, lx = 1e9, rx = -1e9;
  ORDER.forEach((st, row) => {
    const n = CNT[st], src = D.alias[st]; D.counts[st] = n;
    for (let i = 0; i < n; i++) {
      let fr;
      if (src) { const sn = CNT[src], si = src === 'idle' ? i % sn : src === 'attack' && st === 'cast' ? [0, 1, 2, 4][i] : min(sn - 1, round(i * (sn - 1) / max(1, n - 1))); fr = renderFrame(D, src, si, sn, dir); }
      else fr = renderFrame(D, st, i, n, dir);
      if (SB.Shade && SB.Shade.on) SB.Shade.frame(fr.d, cw, ch, row * 7 + i);
      cx.putImageData(new ImageData(new Uint8ClampedArray(fr.d.buffer), cw, ch), i * cw, row * ch);
      const wd = new Uint32Array(fr.d.length); for (let q = 0; q < wd.length; q++) wd[q] = fr.d[q] ? 0xffffffff : 0;
      cx2.putImageData(new ImageData(new Uint8ClampedArray(wd.buffer), cw, ch), i * cw, row * ch);
      if (dir === 'r' && st === 'idle' && i === 0) for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) if (fr.d[y * cw + x]) { top = min(top, y); bot = max(bot, y); lx = min(lx, x); rx = max(rx, x); }
    }
  });
  if (dir === 'r') { D.height = bot - top + 1; D.width = rx - lx + 1; }
  return D.S[dir] = { sheet: cv, white: cw2 };
}
function bakeKey(key) {
  const D = DEFS[key]; if (!D) return D; if (D.sheet) return D;
  const f0 = renderFrame(D, 'idle', 0, 4, 'r'); let tp = 1e9; for (let i = 0; i < f0.d.length; i++) if (f0.d[i]) tp = min(tp, floor(i / f0.w)); D.H = max(10, D.anchor[1] - tp);
  const r = bakeDir(D, 'r'); D.sheet = r.sheet; D.white = r.white; return D;
}
function mirrorSheet(D) {
  if (D.S.l) return D.S.l; const r = D.S.r, [cw, ch] = D.cell, ax = D.anchor[0], out = {};
  for (const k of ['sheet', 'white']) {
    const cv = mkCanvas(r[k].width, r[k].height), c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    for (let row = 0; row < 7; row++) for (let col = 0; col < 6; col++) { c.save(); c.beginPath(); c.rect(col * cw, row * ch, cw, ch); c.clip(); c.translate(col * cw + 2 * ax + 1, row * ch); c.scale(-1, 1); c.drawImage(r[k], col * cw, row * ch, cw, ch, 0, 0, cw, ch); c.restore(); }
    out[k] = cv;
  }
  return D.S.l = out;
}
const clampT = t => t > 0 ? t : 0;
SP.ready = true;
SP.keys = () => KEYS.slice();
SP.sheet = key => { const D = bakeKey(key); return D ? D.sheet : null; };
/* 4 direction blocks (r,l,d,u), 6 columns each = 24 columns, 7 state rows */
SP.sheet4 = key => {
  const D = bakeKey(key); if (!D) return null; if (D.sheet4) return D.sheet4;
  const [cw, ch] = D.cell, cv = mkCanvas(24 * cw, 7 * ch), c = cv.getContext('2d');
  [D.S.r.sheet, mirrorSheet(D).sheet, bakeDir(D, 'd').sheet, bakeDir(D, 'u').sheet].forEach((sh, i) => c.drawImage(sh, i * 6 * cw, 0));
  return D.sheet4 = cv;
};
SP.info = key => {
  const D = bakeKey(key); if (!D) return null;
  return { cell: D.cell.slice(), anchor: D.anchor.slice(), height: D.height, width: D.width, dirs: ['r', 'l', 'd', 'u'], states: Object.assign({}, D.counts), fps: { idle: D.fps.idle, walk: D.fps.walk }, dur: Object.assign({}, DUR), alias: Object.assign({}, D.alias), fly: D.fly, hand: D.hand || null, shadow: D.sh.slice() };
};
function shadow(ctx, x, y, rx, ry, a) {
  ctx.fillStyle = '#05030a';
  for (let pass = 0; pass < 2; pass++) {
    const R = pass ? rx * .62 : rx, Y = pass ? ry * .6 : ry; ctx.globalAlpha = a * (pass ? .55 : .5);
    for (let dy = -ceil(Y); dy <= ceil(Y); dy++) { const q = 1 - (dy * dy) / (Y * Y + .5); if (q <= 0) continue; const hw = round(R * sqrt(q)); if (hw > 0) ctx.fillRect(x - hw, y + dy, hw * 2, 1); }
  }
}
SP.draw = function (ctx, key, state, t, x, y, flip, flash, opts) {
  const D = bakeKey(key); if (!D) return; opts = opts || {};
  let dir = opts.dir || 'r'; if (dir === 'l') { dir = 'r'; flip = true; } if (dir !== 'd' && dir !== 'u') dir = 'r';
  let st = D.counts[state] ? state : 'idle'; const n = CNT[st]; let fi;
  if (LOOP[st]) { const fps = D.fps[st] || 6; fi = floor(((t || 0) + (opts.phase || 0)) * fps); fi = ((fi % n) + n) % n; }
  else { const dur = opts.dur || DUR[st] || .5; fi = min(n - 1, max(0, floor(clampT(t) / dur * n))); }
  x = round(x); y = round(y);
  const a0 = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false;
  if (opts.alpha != null) ctx.globalAlpha = a0 * opts.alpha;
  if (!opts.noShadow) { const ga = ctx.globalAlpha; shadow(ctx, x, y + D.shy, D.sh[0], D.sh[1], .5 * ga); ctx.globalAlpha = ga; }
  const row = ORDER.indexOf(st), [cw, ch] = D.cell, ax = D.anchor[0], ay = D.anchor[1], bd = dir === 'r' ? D.S.r : bakeDir(D, dir), src = flash ? bd.white : bd.sheet;
  ctx.save();
  if (flip) { ctx.translate(x + 1, y); ctx.scale(-1, 1); } else ctx.translate(x, y);
  ctx.drawImage(src, fi * cw, row * ch, cw, ch, -ax, -ay, cw, ch);
  ctx.restore(); ctx.globalAlpha = a0; ctx.imageSmoothingEnabled = sm;
};

/* =========================== weapons =========================== */
const wCache = {}; let wCount = 0;
function weaponBase(type, col, pull) {
  const f = new Frame(44, 40, 8, 20), c = RP(col || '#cfd8dc'), wd = RP('#7a5230'), au = RP('#d9a93a'), R = (x, y, w, h, cc) => f.rect(x, y, w, h, cc);
  if (type === 'sword') { // proportioned for a ~27px tall hero: ~20px overall
    R(-3, -1, 4, 2, wd[2]); R(-3, -1, 4, 1, wd[3]); R(-4, 0, 1, 1, au[2]); R(1, -3, 2, 6, au[2]); R(1, -3, 1, 5, au[4]); R(2, -3, 1, 6, au[1]);
    R(3, -1, 12, 1, c[4]); R(3, 0, 12, 1, c[2]); R(3, 1, 12, 1, c[1]); R(5, 0, 8, 1, c[3]); R(15, -1, 2, 3, c[2]); R(15, -1, 1, 1, c[4]); R(17, 0, 1, 1, c[3]);
  } else if (type === 'dagger') {
    R(-2, -1, 3, 2, wd[2]); R(-2, -1, 3, 1, wd[3]); R(1, -2, 1, 4, au[2]); R(1, -2, 1, 1, au[4]); R(2, 0, 6, 1, c[2]); R(2, -1, 6, 1, c[4]); R(2, 1, 6, 1, c[1]); R(8, 0, 2, 1, c[4]); R(2, 0, 4, 1, c[3]);
  } else if (type === 'axe') {
    R(-4, -1, 16, 2, wd[2]); R(-4, -1, 16, 1, wd[3]); R(-4, 1, 16, 1, wd[1]);
    for (let q = 0; q < 3; q++) R(-2 + q * 2, -1, 1, 2, wd[0]);
    f.poly([8, -1, 10, -5, 14, -6, 15, -3, 14, -1, 14, 2, 15, 5, 14, 7, 10, 5, 8, 2], c, true);
    f.line(14, -5, 14, 6, c[4]); f.line(9, 0, 11, 0, c[1]);
  } else if (type === 'spear') {
    R(-5, -1, 24, 2, wd[2]); R(-5, -1, 24, 1, wd[3]); R(-5, 1, 24, 1, wd[1]); R(15, -1, 2, 2, au[2]);
    f.poly([19, -2, 23, -1, 27, 0, 23, 1, 19, 2], c, true); f.line(20, 0, 25, 0, c[4]); R(16, 1, 1, 3, '#b02a2a'); R(15, 1, 1, 2, '#d9534f');
  } else if (type === 'bow') {
    const H = 9; for (let y = -H; y <= H; y++) { const x = round(5 * (1 - (y / (H + .5)) * (y / (H + .5))) - 1 + (abs(y) > H - 2 ? -1 : 0)); R(x - 1, y, 2, 1, abs(y) > H - 3 ? wd[1] : y < 0 ? wd[3] : wd[2]); }
    R(2, -H, 1, 1, au[3]); R(2, H, 1, 1, au[3]);
    const px = -round(pull * 5); f.line(0, -H, px, 0, '#e8e2d0'); f.line(px, 0, 0, H, '#e8e2d0'); R(-1, -1, 3, 2, au[2]);
    if (pull > .05) { f.line(px, 0, 15, 0, wd[3]); R(13, -1, 2, 2, c[3]); R(px - 2, -1, 2, 1, '#b02a2a'); R(px - 2, 1, 2, 1, '#b02a2a'); }
  } else if (type === 'mace') { // flanged holy mace: shaft, gold collar, ringed head, tiny cross
    R(-6, -1, 16, 2, wd[2]); R(-6, -1, 16, 1, wd[3]); R(-6, 0, 16, 1, wd[1]); R(-3, -1, 1, 2, au[3]); R(3, -1, 1, 2, au[3]); R(9, -2, 2, 4, au[2]); R(9, -2, 1, 4, au[4]);
    f.ell(14, 0, 3.6, 3.6, c, true); R(11, -4, 1, 1, c[3]); R(11, 3, 1, 1, c[1]); R(17, -1, 2, 2, c[3]); R(13, -1, 3, 1, au[4]); R(14, -3, 1, 6, au[4]); R(13, 0, 3, 1, au[4]);
  } else if (type === 'katar') { // punch dagger: H-grip with a wide triangular blade
    R(-3, -3, 1, 7, wd[2]); R(-3, -3, 1, 1, wd[3]); R(-3, 0, 5, 1, wd[2]); R(-3, 1, 5, 1, wd[1]); R(2, -2, 1, 5, au[2]); R(2, -2, 1, 1, au[4]);
    f.poly([3, -2, 14, 0, 3, 3], c, true); f.line(4, 0, 12, 0, c[4]); R(5, 1, 6, 1, c[1]);
  } else if (type === 'fist') { // wrapped knuckle gauntlet: spiked iron plate over the fist
    R(-3, -3, 5, 6, wd[2]); R(-3, -3, 5, 2, wd[3]); R(-3, 2, 5, 1, wd[1]); R(-3, -1, 5, 1, '#d8cdb0');
    f.rect(2, -3, 4, 6, c[2], true); R(2, -3, 4, 1, c[4]); R(2, 2, 4, 1, c[1]); R(3, -1, 2, 1, c[3]);
    for (let q = 0; q < 3; q++) { R(6, -3 + q * 2, 2, 1, c[4]); R(8, -3 + q * 2, 1, 1, c[3]); }
  } else { // staff: slim shaft, small crystal orb (~22px overall)
    R(-6, -1, 20, 2, wd[2]); R(-6, -1, 20, 1, wd[3]); R(-6, 0, 20, 1, wd[1]); R(1, -1, 1, 2, au[3]); R(5, -1, 1, 2, au[3]);
    f.poly([13, -2, 14, -4, 15, -2], au, true); f.poly([13, 2, 14, 4, 15, 2], au, true);
    f.ell(17, 0, 2.5, 2.5, c, true); f.px(16, -1, c[4]); f.px(18, 1, c[0]);
  }
  return f;
}
function weaponCanvas(type, col, ang, swing, flash, dirn) {
  const pull = type === 'bow' ? round(swing * 3) / 3 : 0, a = round((ang % TAU + TAU) % TAU / TAU * 64) % 64, key = [type, col, a, pull, flash ? 1 : 0].join('|');
  if (wCache[key]) return wCache[key];
  if (wCount++ > 900) { for (const k in wCache) delete wCache[k]; wCount = 0; }
  const base = weaponBase(type, col, pull), th = a / 64 * TAU, cs = cos(th), sn = sin(th), flipY = cos(th) < -.05, S = 44, cv = mkCanvas(S * 2, S * 2), cx = cv.getContext('2d'), id = cx.createImageData(S * 2, S * 2), d32 = new Uint32Array(id.data.buffer);
  base.outline();
  for (let Y = 0; Y < S * 2; Y++) for (let X = 0; X < S * 2; X++) {
    const dx = X - S + .5, dy = Y - S + .5; let lx = dx * cs + dy * sn, ly = -dx * sn + dy * cs; if (flipY) ly = -ly;
    const sx = floor(lx + base.ax), sy = floor(ly + base.ay); if (sx < 0 || sy < 0 || sx >= base.w || sy >= base.h) continue;
    const c = base.d[sy * base.w + sx]; if (c) d32[Y * S * 2 + X] = flash ? 0xffffffff : c;
  }
  cx.putImageData(id, 0, 0); return wCache[key] = cv;
}
/* wtype: sword|axe|dagger|spear|bow|staff, color: blade/head/orb colour, ang radians (0 = pointing right), (x,y) hand position,
   swing 0..1 attack progress (adds a motion smear while 0<swing<1; for a bow it is the string draw), flash = white silhouette, dirn = +1/-1 sweep direction (optional, default +1) */
SP.drawWeapon = function (ctx, wtype, color, ang, x, y, swing, flash, dirn) {
  x = round(x); y = round(y); swing = swing || 0; const sm = ctx.imageSmoothingEnabled, a0 = ctx.globalAlpha; ctx.imageSmoothingEnabled = false;
  if (swing > 0 && swing < 1 && wtype !== 'bow' && wtype !== 'staff') {
    const dr = dirn === -1 ? -1 : 1, k = sin(swing * PI);
    for (let q = 3; q >= 1; q--) { ctx.globalAlpha = a0 * .2 * k * (4 - q) / 3; ctx.drawImage(weaponCanvas(wtype, flash ? '#fff' : (color || '#cfd8dc'), ang - dr * q * .3 * (wtype === 'spear' ? .2 : 1), 0, true, dr), x - 44, y - 44); }
    ctx.globalAlpha = a0;
  }
  ctx.drawImage(weaponCanvas(wtype, color, ang, swing, flash), x - 44, y - 44);
  ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = a0;
};


/* =========================== front / back humanoid views =========================== */
function wingPair(f, x, y, w, L, mem, bn, dk) { batWing(f, -x, y, w, L, mem, bn, dk, 1); batWing(f, x, y, w, L, mem, bn, dk, -1); }
function headFB(f, J, back) {
  const { k, hr, S, v, hy } = J, hd = v.hd, hc = v.hc || '#777', sk = S.skin, ey = v.eye, e1 = max(1, round(k * .9)), ex = round(hr * .4);
  const eyes = (col, sz) => { f.rect(-ex - 1, round(hy - .1 * k), sz || e1, sz || e1, col); f.rect(ex, round(hy - .1 * k), sz || e1, sz || e1, col); };
  if (v.horn) for (const sg of [-1, 1]) { f.bone(sg * hr * .6, hy - hr * .6, sg * hr * 1.5, hy - hr * 1.0, k * .9 + .3, v.horn, true); f.bone(sg * hr * 1.5, hy - hr * 1.0, sg * hr * 1.7, hy - hr * 1.9, k * .6 + .2, v.horn, true); }
  if (v.plume && !back) f.poly([-1.4 * k, hy - hr * .9, 1.4 * k, hy - hr * .9, 2.4 * k + J.sw * .3, hy - hr - 4 * k, -1.2 * k + J.sw * .3, hy - hr - 3 * k], v.plume, true);
  if (hd === 'hood') {
    f.ell(0, hy - .3 * k, hr + 1.1 * k, hr + .8 * k, hc, true);
    if (back) { f.line(0, hy - hr, 0, hy + hr * .8, RP(hc)[0]); f.poly([-2 * k, hy + hr * .6, 2 * k, hy + hr * .6, 0, hy + hr * 1.5], hc, true); }
    else { f.ell(0, hy + .6 * k, hr * .7, hr * .8, v.face || sk, true); eyes(ey || '#1a0f18'); if (v.hc2) f.rect(round(-hr * .9), round(hy - hr * .8), round(hr * 1.8), 1, v.hc2); }
  } else if (hd === 'helm' || hd === 'greathelm' || hd === 'crest') {
    if (hd === 'helm' && !back) { f.ell(0, hy, hr, hr * .95, sk, true); eyes('#1a0f18'); if (v.beard) f.poly([-hr * .7, hy + 1.2 * k, hr * .7, hy + 1.2 * k, 0, hy + hr + 2 * k], v.beard, true); }
    const cap = hd === 'helm' && !back;
    if (cap) f.fill(-hr - 1, hy - hr - 1, hr + 1, hy - .9 * k, (x, y) => { const nx = x / (hr + .6), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return q <= 1 ? lit(nx, ny, sqrt(1 - q)) : null; }, hc, true);
    else f.ell(0, hy, hr + .7, hr + .4, hc, true);
    if (!cap && !back) { f.rect(round(-hr * .8), round(hy - .6 * k), round(hr * 1.6), max(1, round(k * 1.2)), '#0a0610'); f.rect(-1, round(hy), max(1, round(k * .7)), round(hr * .9), '#0a0610'); if (ey) eyes(ey, e1); }
    if (back) { f.line(0, hy - hr, 0, hy + hr * .7, RP(hc)[0]); f.px(-hr * .5, hy, RP(hc)[4]); f.px(hr * .5, hy, RP(hc)[4]); if (v.plume) f.poly([-1.3 * k, hy - hr, 1.3 * k, hy - hr, 2 * k, hy + hr * 1.3 + J.sw * .4, -2 * k, hy + hr * 1.3 - J.sw * .4], v.plume, true); }
    if (hd === 'crest') f.poly([-3 * k, hy - hr, 3 * k, hy - hr, 2 * k, hy - hr - 5 * k, -2 * k, hy - hr - 5.5 * k], v.plume, true);
  } else if (hd === 'hat') {
    if (back) f.ell(0, hy, hr, hr * .95, v.hair || sk, true); else { f.ell(0, hy, hr, hr * .95, sk, true); eyes('#1a0f18'); if (v.beard) f.poly([-hr * .8, hy + 1 * k, hr * .8, hy + 1 * k, 0, hy + hr + 3 * k], v.beard, true); }
    const sw = J.sw * .8; f.poly([-hr + .4, hy - hr * .5, hr - .4, hy - hr * .5, .6 * k - sw * .4, hy - hr - 4.8 * k, -.8 * k - sw, hy - hr - 6.2 * k, -2.2 * k - sw, hy - hr - 4], v.hc, true);
    f.ell(0, hy - hr * .5, hr + 2.2 * k, 1.4 * k, v.hc, true); if (v.hc2) f.rect(round(-hr), round(hy - hr * .6), round(hr * 2), 1, v.hc2);
  } else if (hd === 'bandana') {
    f.ell(0, hy, hr, hr * .95, back ? v.hair || sk : sk, true);
    if (!back) { eyes('#1a0f18'); f.poly([-hr, hy - hr * .6, hr, hy - hr * .6, hr * .8, hy - hr * .1, -hr * .8, hy - hr * .1], hc, true); }
    else { f.fill(-hr, hy - hr, hr, hy + hr, (x, y) => (x * x / (hr * hr) + (y - hy) * (y - hy) / (hr * hr) <= 1 && y < hy - hr * .1) ? .1 : null, hc, true); f.line(0, hy - hr * .2, -2 * k - J.sw, hy + 2.5 * k, hc); f.line(.5, hy - hr * .2, 2.4 * k + J.sw, hy + 2.5 * k, hc); }
  } else if (hd === 'skull') {
    f.ell(0, hy - .3 * k, hr, hr * .95, hc, true);
    if (!back) { for (const sg of [-1, 1]) { f.ell(sg * hr * .42, hy - .2 * k, 1.2 * k, 1.3 * k, '#14101a', false); f.px(sg * hr * .42, hy - .2 * k, ey || '#d33'); } f.px(0, hy + 1 * k, '#14101a'); f.box(-hr * .6, hy + 1.6 * k, hr * 1.2, 1.6 * k, RP(hc, .1), true); f.rect(-1, round(hy + 2 * k), 1, 1, '#14101a'); f.rect(1, round(hy + 2 * k), 1, 1, '#14101a'); }
    else { f.line(-1, hy - hr, 1, hy - hr * .3, RP(hc)[0]); f.line(1, hy - hr * .3, -1, hy + 1, RP(hc)[0]); f.box(-hr * .5, hy + 1.8 * k, hr, 1.4 * k, RP(hc, .1), true); }
  } else if (hd === 'imp' || hd === 'horned') {
    f.ell(0, hy, hr, hr * .92, hc, true);
    if (hd === 'imp') for (const sg of [-1, 1]) f.poly([sg * hr * .9, hy - .3 * k, sg * (hr + 2.4 * k), hy - 1.6 * k, sg * hr * .95, hy + .8 * k], hc, true);
    if (!back) { eyes(ey || '#ffd040', max(1, round(k * 1.5))); f.rect(round(-hr * .5), round(hy - hr * .5), round(hr), 1, '#2a0a0a'); f.px(-ex, hy + 1.6 * k, '#f4ecd8'); f.px(ex, hy + 1.6 * k, '#f4ecd8'); f.rect(-1, round(hy + 1.3 * k), 2, 1, '#3a0a0a'); }
  } else {
    f.ell(0, hy, hr, hr * .95, back ? v.hair || sk : sk, true);
    if (!back) { eyes(ey || '#1a0f18'); f.px(0, hy + .9 * k, RP(sk)[1]); f.rect(-1, round(hy + 1.8 * k), 2, 1, RP(sk)[0]); if (v.hair) f.fill(-hr - 1, hy - hr - 1, hr + 1, hy + hr, (x, y) => { const nx = x / (hr + .5), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return q <= 1 && (y < hy - hr * .35 || abs(x) > hr * .8) ? lit(nx, ny, sqrt(1 - q)) : null; }, v.hair, true); if (v.beard) f.poly([-hr * .8, hy + 1 * k, hr * .8, hy + 1 * k, 0, hy + hr + 2.4 * k], v.beard, true); }
    else if (v.hair) f.line(-hr * .5, hy - hr * .5, hr * .3, hy - hr * .7, RP(v.hair)[4]);
  }
  if (v.crown) for (let i = 0; i < 3; i++) f.px(-2 + i * 2, hy - hr - (i % 2 ? 1.6 : .6) * k, v.crown);
  if (v.halo) for (let a = 0; a < 24; a++) { const an = a / 24 * TAU; f.px(cos(an) * hr * 1.5, hy - hr - 4 * k + sin(an) * 1.6, sin(an) > 0 ? '#fff6b0' : '#e8c060'); }
}
function rigFB(f, P, S) {
  const back = P.dir === 'u', k = S.sc || 1, v = S.v || {}, s = P.s, i = P.i, ph = P.u * TAU;
  const leg = 3.6 * k, tw = 3.1 * (S.tw || 1) * k, th = 6.3 * k * (S.th || 1), hr = 3.3 * k * (S.hr || 1);
  let dy = 0, lf = [0, 0], hR = [1.4, 7], hL = [-1.4, 7], sx = 0;
  if (s === 'idle') { const br = [0, .55, 1, .55][i]; dy = br * .6; hR[1] -= br * .3; hL[1] -= br * .3; }
  else if (s === 'walk') { lf = [max(0, sin(ph)) * 2.6 * k, max(0, -sin(ph)) * 2.6 * k]; dy = -abs(sin(ph)) * 1.1 + .6; hR[1] += sin(ph) * 1.6; hL[1] -= sin(ph) * 1.6; sx = sin(ph) * .5; }
  else if (s === 'attack') { const T = { r: [[1, -5], [1.5, -11], [-1.5, 6], [-1, 7], [1, 7]], l: [[-1, 4], [-1, 2], [1.5, 6], [1, 7], [-1, 7]] }; hR = T.r[i]; hL = T.l[i]; dy = [0, .5, 1.6, 1.2, .5][i]; if (S.atk === 'bow') { hR = [[0, -1], [0, -1], [0, -1], [0, -1], [1, 5]][i]; hL = [[0, -1], [-2, -1], [-4, -1], [-2, 1], [-1, 5]][i]; } }
  else if (s === 'cast') { const y = [-1, -6, -11, -8][i]; hR = [[1, 2, 2, 2][i], y]; hL = [-[1, 2, 2, 2][i], y]; dy = [.3, .8, -.4, 0][i]; }
  else if (s === 'hurt') { hR = [3.5, 2]; hL = [-3.5, 2]; dy = .8; }
  else if (s === 'dodge') { dy = [3.2, 5.5, 3][i] * k; hR = [2, 4]; hL = [-2, 4]; }
  if (S.pose2) S.pose2({ hR, hL }, P, k);
  const hipY = -(2 * leg * .96 + 1.3 * k) + dy, shY = hipY - th, sw = tw * 1.05 + .3 * k, hy = shY - hr * .8 + (S.hdy || 0) * .6 + (s === 'attack' && i > 1 ? 1 : 0);
  const J = { k, hr, S, v, hy, sw: sin(ph) * (s === 'walk' ? 1.5 : .7), hipY, shY, tw, P, back, sh: sw };
  const lr = (S.lr || 1.6) * k, ar = (S.ar || 1.35) * k, hand = (x, y, rp) => f.ell(x, y, 1.45 * k, 1.45 * k, rp, true);
  const hxR = sw + hR[0] * k, hyR = shY + 1.5 * k + hR[1] * k, hxL = -sw + hL[0] * k, hyL = shY + 1.5 * k + hL[1] * k; J.hR = [hxR, hyR]; J.hL = [hxL, hyL];
  if (S.pre) S.pre(f, J, back);
  if (v.wings) wingPair(f, 2 * k, shY + 3 * k, .55 + sin(ph) * .5, v.wings[2] || 12 * k, v.wings[0], v.wings[1], back ? 0 : .25);
  if (v.pack === 'banner') { f.line(-4 * k, shY + 8 * k, -4 * k, shY - 10 * k, '#a06a3a'); f.poly([-4 * k, shY - 10 * k, 3 * k + J.sw, shY - 9 * k, 3 * k + J.sw, shY - 5 * k, -4 * k, shY - 4 * k], v.pc, true); }
  if (v.tail) { f.bone(0, hipY + 2 * k, -4 * k + J.sw, hipY + 7 * k, .8 * k, v.tail, true); f.bone(-4 * k + J.sw, hipY + 7 * k, -2 * k, -2 * k, .8 * k, v.tail, true); f.poly([-3.5 * k, -3 * k, -.5 * k, -3 * k, -2 * k, 0], v.tail2 || '#f5b041', true); }
  const hasLegs = !S.robe && !S.nolegs;
  const foot = (sg, l) => { const fx = sg * 2.4 * k, fy = -1.3 * k - l, hx = sg * 1.5 * k; f.bone(hx, hipY, fx, fy, lr, RP(S.legs, sg > 0 ? 0 : .12), true); f.ell(fx + sg * .3, fy + .1, 2.2 * k, 1.5 * k, RP(S.boots || '#2b2230', sg > 0 ? 0 : .12), true); };
  if (hasLegs) { foot(-1, lf[0]); foot(1, lf[1]); }
  if (S.robe) { const hem = (S.hem || 5) * k, sg = J.sw * .8; f.poly([-3 * k, hipY, 3 * k, hipY, hem + sg * .5, -1.2 * k, hem * .4, -.4 * k, -hem * .3, -1.2 * k, -hem + sg * .3, -1.4 * k], S.robe, true); f.ell(-1.6 * k, -.8 * k - lf[0] * .3, 1.5 * k, 1 * k, S.boots || '#2b2230', true); f.ell(1.6 * k, -.8 * k - lf[1] * .3, 1.5 * k, 1 * k, S.boots || '#2b2230', true); if (!back) f.line(0, hipY + 2 * k, 0, -2 * k, RP(S.robe)[0]); }
  f.poly([-tw * 1.05, shY + .5 * k, tw * 1.05, shY + .5 * k, tw * .8, hipY + 1.2 * k, -tw * .8, hipY + 1.2 * k], S.torso, true);
  if (!back) {
    if (v.chest) f.poly([-1.3 * k, shY + 1 * k, 1.3 * k, shY + 1 * k, 1.5 * k, hipY + 3.4 * k, -1.5 * k, hipY + 3.4 * k], v.chest, true);
    if (v.chest2) { f.rect(round(-tw * .8), round(shY + 2.6 * k), round(tw * 1.6), 1, v.chest2); f.rect(round(-tw * .8), round(shY + 4.4 * k), round(tw * 1.6), 1, RP(S.torso)[1]); }
    if (v.belly) f.ell(0, hipY - 2 * k, tw * .75, tw * .7, v.belly, false);
  } else {
    if (v.cape) { const cw = v.capeW || 1, sg = J.sw; f.poly([-tw * 1.1 * cw, shY, tw * 1.1 * cw, shY, tw * 1.5 * cw + sg, hipY + 6 * k, tw * .4 + sg * .5, hipY + 7 * k, -tw * .4 + sg * .3, hipY + 6.4 * k, -tw * 1.5 * cw + sg * .6, hipY + 7 * k], v.cape, true); f.line(0, shY + 1, 0, hipY + 4 * k, RP(v.cape)[0]); }
    else f.line(0, shY + 1, 0, hipY, RP(S.torso)[0]);
    if (v.pack === 'quiver') { f.line(-tw * .9, shY + .5 * k, tw * .8, hipY + 1, '#2f2218'); f.bone(tw * .5, shY + 1, -.5 * k, hipY + 1.5 * k, 1.7 * k, v.pc, true); for (let a = 0; a < 3; a++) { f.line(-.8 * k + a * 1.2, shY + .5, -.8 * k + a * 1.2, shY - 2 * k, '#c9b080'); f.px(-.8 * k + a * 1.2, shY - 2.4 * k, v.fl || '#5cb85c'); } }
    if (v.pack === 'pack') { f.box(-3.6 * k, shY + .6 * k, 7.2 * k, 7.6 * k, v.pc, true, 1.2); f.ell(0, shY + .2 * k, 4 * k, 1.6 * k, '#a06a3a', true); f.rect(round(-3.6 * k), round(shY + 3.4 * k), round(7.2 * k), 1, '#3a2a1c'); }
    if (v.pack === 'sword') { f.line(-tw, hipY + 2 * k, tw * .6, shY - 2 * k, '#aab2c0'); f.rect(round(tw * .6 - 1), round(shY - 3 * k), 3, 1, '#c9a227'); }
  }
  if (v.belt) f.rect(round(-tw * .85), round(hipY - .4 * k), round(tw * 1.7), max(1, round(k * .9)), v.belt); if (v.buckle && !back) f.px(0, hipY - .2 * k, v.buckle);
  if (S.deco) S.deco(f, J, back);
  const arm = (sg, hx, hyy, rp, rp2) => { const sx0 = sg * sw, sy0 = shY + 1.5 * k, mx = (sx0 + hx) / 2 + sg * 1.1 * k, my = (sy0 + hyy) / 2; f.bone(sx0, sy0, mx, my, ar, rp, true); f.bone(mx, my, hx, hyy, ar * .9, rp2, true); hand(hx, hyy, RP(S.glove || S.skin)); };
  arm(-1, hxL, hyL, RP(S.arm, .12), RP(S.arm2 || S.arm, .12)); arm(1, hxR, hyR, RP(S.arm), RP(S.arm2 || S.arm));
  if (v.paul) for (const sg of [-1, 1]) f.ell(sg * sw, shY + 1.2 * k, 3 * k, 2.4 * k, v.paul, true);
  headFB(f, J, back);
  if (S.post) S.post(f, J, back);
}

/* =========================== characters =========================== */
const DATA = () => (SB.DATA || {});
const clsCol = (c, fb) => { const d = DATA().CLASSES; return d && d[c] && d[c].color || fb; };
const sway = (J, a) => sin(TAU * J.P.u + (a || 0)) * (J.P.s === 'walk' ? 1.7 : J.P.s === 'idle' ? .7 : 1.2);
function glowDot(f, x, y, col, u) { const c = RP(col); f.px(x, y, c[4]); if (u > .4) { f.px(x - 1, y, c[3]); f.px(x + 1, y, c[3]); f.px(x, y - 1, c[3]); f.px(x, y + 1, c[3]); } }
function shoulder(f, x, y, rp, k, rx, ry) { f.ell(x, y, (rx || 3) * k, (ry || 2.3) * k, rp, true); }
function hood(f, J, rp, o) { // generic hood: bigger ellipse behind, skin face opening, optional point
  o = o || {}; const k = J.k, hx = J.hcx, hy = J.hcy, hr = J.hr;
  f.poly([hx - hr * .6, hy - hr * .8, hx - hr * 1.7 - (o.tip || 1) * k, hy + hr * .5 + J.w2 * .3, hx - hr * .6, hy + hr * 1.1], rp, true);
  f.ell(hx - .5 * k, hy - .3 * k, hr + 1.1 * k, hr + .7 * k, rp, true);
  f.ell(hx + hr * .5, hy + .55 * k, hr * .66, hr * .72, o.skin || J.S.skin, true);
  f.rect(round(hx + hr * .62), round(hy), max(1, round(k * .8)), max(1, round(k * 1.2)), o.eye || '#1a0f18');
}
function belt(f, J, col, buckle) { const k = J.k, y = round(J.hipY - .6 * k); for (let x = -3; x <= 3; x++) f.px(J.hipX + x * k * .85, y, x === 0 && buckle ? buckle : col); }

function styleSword() {
  const c = clsCol('swordsman', '#d9534f'), steel = '#8a95a8', k = 1;
  return {
    v: { hd: 'helm', hc: steel, plume: c, eye: null, chest: c, belt: '#3a2a1e', buckle: '#e0b64a', paul: steel, cape: c, capeW: .45 }, sc: k, skin: '#e3b896', legs: '#474c5c', boots: '#27222d', arm: '#5a4a52', arm2: '#9aa4b4', glove: '#3a2c2a', torso: '#7d889c',
    back(f, J) { const w = sway(J), w2 = sin(TAU * J.P.u + 1.7) * (J.P.s === 'walk' ? 1.6 : 1); f.bone(J.shbX + .5, J.shY - .5, J.shbX - 3.2 - w * .4, J.shY + 1.4 + w2 * .5, 1.5, c, true); f.bone(J.shbX - 3.2 - w * .4, J.shY + 1.4 + w2 * .5, J.shbX - 7.2 - w * 1.2, J.shY + 3 + w2, 1.2, RP(c), true); f.px(J.shbX - 8.8 - w * 1.4, J.shY + 3.8 + w2, RP(c)[1]); },
    mid(f, J) { shoulder(f, J.shbX, J.shY + 1.2, RP(steel, .35), 1); },
    torsoDeco(f, J) {
      const x = J.shX - .2, y = J.shY + 1; f.poly([x - 1.2, y, x + 1.6, y, x + 1.8, J.hipY + 3.6, x - 1.4, J.hipY + 3.4], c, true); f.rect(round(x - 3), round(J.shY + 3), 6, 1, RP(steel)[4]);
      belt(f, J, '#3a2a1e', '#e0b64a'); f.px(J.shX + 2.4, J.shY + 3.5, RP(steel)[1]);
    },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr, st = RP(steel), w = sway(J, 2.2);
      f.poly([hx - 1, hy - hr - .3, hx + 1, hy - hr - .4, hx - 4 - w, hy - hr - 2.5, hx - 8.5 - w * 1.6, hy - hr + 1.5 + w * .3, hx - 5.5 - w, hy - hr + 3.3], c, true);
      face(f, J);
      f.fill(hx - hr - 1, hy - hr - 1, hx + hr + 1, hy + hr, (x, y) => { const nx = (x - hx) / (hr + .6), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; if (q > 1) return null; if (y < hy - 1.1 || x < hx - 1.8 || (abs(x - (hx + 2.1)) < 1 && y < hy + 1.2 && ny < 0.3)) return lit(nx, ny, sqrt(1 - q)); return null; }, steel, true);
      f.rect(round(hx - 1), round(hy - 2), 4, 1, st[0]); f.px(hx + 2.5, hy - .5, '#1a0f18');
    },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP(steel), 1, 3.2, 2.5); f.px(J.shX - 1, J.shY - .4, RP(steel)[4]); }
  };
}
function styleArcher() {
  const g = '#3e6b3a', br = '#7a5230', c = clsCol('archer', '#5cb85c');
  return {
    v: { hd: 'hood', hc: g, pack: 'quiver', pc: '#6b4a2c', fl: c, belt: '#2f2218', buckle: '#c9a227', cape: g, capeW: .95, chest2: 1 }, sc: 1, skin: '#dcae88', legs: '#5a4630', boots: '#3a2a1c', arm: '#5b7a3c', arm2: '#7a5a38', glove: '#4a3424', torso: '#7a5a38', ar: 1.25,
    back(f, J) {
      const q = RP('#6b4a2c'), x0 = J.shbX - 1.3, y0 = J.shY - 1, x1 = J.hipX - 4.6, y1 = J.hipY + 1.5; f.bone(x0, y0 + 1, x1, y1, 1.9, q, true);
      for (let a = 0; a < 3; a++) { const bx = x0 - .5 + a * 1.4, by = y0 - 1.5 - (a === 1 ? 1.2 : 0); f.line(bx, by + 1, bx, by - 2, '#c9b080'); f.px(bx, by - 2, c); f.px(bx + (a === 0 ? -1 : 1), by - 3, RP(c)[3]); f.px(bx, by - 3, RP(c)[2]); }
      f.rect(round(x1 - 1), round(y1 - 1), 3, 1, RP('#3a2a1c')[2]);
    },
    torsoDeco(f, J) {
      const sp = J.P.s === 'walk' ? 1 : 0; f.line(J.shX - 3, J.shY + .5, J.hipX + 2.5, J.hipY + 1, '#2f2218'); belt(f, J, '#2f2218', '#c9a227'); f.rect(round(J.hipX + 2), round(J.hipY - .5), 2, 3, '#4a3424');
      f.poly([J.shX - 4.8, J.shY + .2, J.shX + 4.4, J.shY, J.shX + 5, J.shY + 3.4, J.shX + 1.5 + sp * .5, J.shY + 4.8, J.shX - 1.2, J.shY + 3.6, J.shX - 4.5, J.shY + 4.6], g, true);
    },
    head(f, J) { hood(f, J, g, { tip: 2.2 }); },
    front(f, J) { f.rect(round(J.armF[2] - 2), round(J.armF[3] - 3), 3, 1, '#4a3424'); }
  };
}
function styleMage() {
  const c = clsCol('mage', '#5b8def'), rb = '#3c4590', w = '#d8d8e8';
  return {
    v: { hd: 'hat', hc: rb, hc2: c, hair: w, beard: w, chest: c, belt: '#d9b94a' }, sc: 1, skin: '#e3bfa0', robe: rb, hem: 5.4, torso: rb, boots: '#2a2236', arm: '#3c4590', arm2: '#6a78d8', glove: '#e3bfa0', ar: 1.45, skinHand: 1,
    torsoDeco(f, J) {
      f.line(J.shX - 3, J.shY + 1, J.hipX + 1, J.hipY + 1, RP(c)[3]); belt(f, J, '#d9b94a'); f.rect(round(J.shX + .5), round(J.shY + 2), 1, 2, RP(c)[4]);
      f.poly([J.hipX - 1.5, J.hipY + .5, J.hipX + 1.5, J.hipY + .5, J.hipX + 1.7, -2, J.hipX - 1.4, -2], RP(rb)[3], false);
    },
    handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#e3bfa0', true); glowDot(f, J.armF[2] + 1, J.armF[3] - 2, c, (J.P.u * 2) % 1); },
    handB(f, J) { f.ell(J.armB[2], J.armB[3], 1.4, 1.4, RP('#e3bfa0', .3), true); },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr, tw = sway(J, 1) * .8;
      f.poly([hx - hr, hy + hr * .5, hx - hr - 2.5, hy + hr * 1.6 + J.w2 * .3, hx, hy + hr * 1.2], w, true);
      face(f, J); f.poly([hx + 1, hy + 1.6, hx + hr * .9, hy + 1.4, hx + 1.2, hy + hr * 1.9 + 1], w, true);
      f.poly([hx - hr - 1.6, hy - hr * .55, hx - hr * .3, hy - hr - 1.4, hx + hr * .95, hy - hr * .6, hx + 3.4, hy - hr * .3, hx - 3, hy - hr * .1], c, true);
      f.poly([hx - hr + .2, hy - hr * .8, hx + hr - 1, hy - hr * .8, hx + 1 - tw * .5, hy - hr - 4.2, hx - 3 - tw, hy - hr - 6.6 + (tw > 0 ? 1 : 0), hx - 3.5 - tw * 1.6, hy - hr - 5], RP(rb), true);
      f.rect(round(hx - hr), round(hy - hr * .8 - 0), 8, 1, RP(c)[3]); f.px(hx + 1.5, hy - hr - 1.6, RP(c)[4]);
      f.px(hx + hr * .6 + .5, hy - .3, c);
    }
  };
}
function styleMerc(t) {
  const col = (DATA().MERCS && DATA().MERCS[t] && DATA().MERCS[t].color) || { tank: '#7f8fa6', damage: '#e17055', healer: '#fdcb6e' }[t];
  if (t === 'tank') return {
    v: { hd: 'greathelm', hc: '#7e8da6', plume: '#a03030', eye: '#ff7a50', paul: '#8191a8', chest: col, belt: '#2a2530', buckle: '#c9a227', cape: '#59667c', capeW: .8 }, post(f, J, back) { const x = J.hL[0] - 1.5, y = J.hL[1] - 2; f.ell(x, y, 4.6, 6, '#57647c', true); f.ell(x, y, 3.3, 4.7, back ? RP('#59667c') : RP(col, .1), false); if (!back) f.ell(x, y, 1.1, 1.1, '#d9b94a', true); }, sc: 1, tw: 1.18, skin: '#d8ae8c', legs: '#40485a', boots: '#22202a', arm: '#6b7a92', arm2: '#8fa0b8', glove: '#3a3440', torso: '#6d7b92', lr: 1.8, ar: 1.5,
    mid(f, J) { shoulder(f, J.shbX, J.shY + 1.2, RP('#59667c'), 1.05); },
    torsoDeco(f, J) { belt(f, J, '#2a2530', '#c9a227'); f.rect(round(J.shX - 1), round(J.shY + 2), 3, 3, RP(col)[3]); f.px(J.shX, J.shY + 3, RP(col)[4]); },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr; f.ell(hx, hy, hr + .9, hr + .6, '#7e8da6', true); f.rect(round(hx - 1), round(hy - 1.5), 5, 1, '#10101a'); f.rect(round(hx + 1), round(hy - 1), 1, 4, '#10101a'); f.rect(round(hx - 1), round(hy + .5), 4, 1, '#10101a');
      f.ell(hx - .6, hy - hr - .3, 1.3, 1.1, RP(col), true); f.rect(round(hx - 1), round(hy - hr - 3), 1, 3, '#a03030');
    },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#8191a8'), 1.05, 3.2, 2.6); const x = J.armF[2] + 3.4, y = J.armF[3] - 1.4; f.ell(x, y, 3.8, 5, '#57647c', true); f.ell(x, y, 2.6, 3.8, RP(col, .1), false); f.ell(x + .3, y, 1, 1, '#d9b94a', true); },
  };
  if (t === 'damage') return {
    v: { hd: 'bandana', hc: col, hair: '#4a3a2a', chest: '#6a4a38', chest2: 1, belt: '#241a16', buckle: col }, sc: 1, skin: '#d9a888', legs: '#4a3a34', boots: '#2e2220', arm: '#d9a888', arm2: '#c79878', glove: '#3a2a22', torso: '#6a4a38', ar: 1.35,
    torsoDeco(f, J) { f.line(J.shX - 3, J.shY + .6, J.hipX + 2.8, J.hipY + 1, '#2e2220'); belt(f, J, '#241a16', RP(col)[3]); f.poly([J.shX - 4.4, J.shY + .5, J.shX - 1, J.shY + .5, J.shX - 1.6, J.shY + 3.4], RP(col), true); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2); f.rect(round(hx - hr), round(hy - 2), 7, 1, col); f.ell(hx - .5, hy - 2.4, hr, 1.6, col, true); f.line(hx - hr + .5, hy - 1.5, hx - hr - 3 - w, hy - .2 + w * .5, RP(col)[1]); f.px(hx + 2, hy + 1, RP('#d9a888', .4)[1]); },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#3e2e28'), 1, 2.6, 2); f.rect(round(J.armF[0] - 1), round(J.armF[1] + 1), 3, 2, '#3a2a22'); }
  };
  const r = '#e8e0cc';
  return {
    v: { hd: 'hood', hc: r, hc2: '#d9b94a', chest: '#d9b94a', belt: '#a07a2a' }, sc: 1, skin: '#e3bfa0', robe: r, hem: 5.2, torso: r, boots: '#4a3a2c', arm: '#e8e0cc', arm2: '#d9b94a', glove: '#e3bfa0',
    torsoDeco(f, J) { f.rect(round(J.shX - .5), round(J.shY + 1), 1, 5, RP('#d9b94a')[3]); f.rect(round(J.shX - 2), round(J.shY + 2.4), 4, 1, RP('#d9b94a')[3]); belt(f, J, '#a07a2a'); f.rect(round(J.hipX - 1), round(J.hipY + 1), 2, 6, RP(r, .1)[1]); },
    handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#e3bfa0', true); glowDot(f, J.armF[2] + 1, J.armF[3] - 2, '#ffe89a', (J.P.u * 2) % 1); },
    head(f, J) { hood(f, J, r, { tip: 1.2 }); const hx = J.hcx, hy = J.hcy; f.rect(round(hx - 1), round(J.hcy - J.hr - .5), 4, 1, RP('#d9b94a')[3]); }
  };
}
function styleNun() {
  const c = clsCol('priest', '#f2dc8a'), bl = '#3a3a5c', wh = '#f6f2e6', gd = '#e0bd4a';
  return {
    v: { hd: 'hood', hc: bl, hc2: wh, chest: wh, belt: gd }, sc: 1, skin: '#eac8a8', robe: bl, hem: 5.6, torso: bl, boots: '#201c28', arm: bl, arm2: '#3a3a52', glove: '#eac8a8', ar: 1.45, skinHand: 1,
    torsoDeco(f, J) {
      f.poly([J.shX - 2.6, J.shY + .8, J.shX + 2.8, J.shY + .8, J.shX + 2.2, J.shY + 3.2, J.shX - 2.2, J.shY + 3.2], wh, true);
      f.poly([J.shX - 1.5, J.shY + 3, J.shX + 1.9, J.shY + 3, J.shX + 2.4, J.hipY + 4.5, J.shX - 1.8, J.hipY + 4.5], RP(wh, .08), true);
      f.rect(round(J.shX - .5), round(J.shY + 3.4), 1, 5, RP(gd)[3]); f.rect(round(J.shX - 2), round(J.shY + 4.6), 4, 1, RP(gd)[3]); belt(f, J, gd);
      f.poly([J.hipX - 1.5, J.hipY + .5, J.hipX + 1.5, J.hipY + .5, J.hipX + 1.7, -2, J.hipX - 1.4, -2], RP(bl)[3], false);
    },
    handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#eac8a8', true); glowDot(f, J.armF[2] + 1, J.armF[3] - 2, '#ffe89a', (J.P.u * 2) % 1); },
    head(f, J) { // veil + white wimple with a golden cross, face in the opening
      const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 1.4) * .6;
      f.poly([hx - hr * .6, hy - hr * .8, hx - hr * 1.6 - 1.4 - w, hy + hr * 1.7, hx - hr * .6, hy + hr * 1.3], bl, true);
      f.ell(hx - .4, hy - .3, hr + 1.1, hr + .8, bl, true);
      f.ell(hx + hr * .45, hy + .55, hr * .68, hr * .74, J.S.skin, true);
      f.rect(round(hx + hr * .6), round(hy), 1, 1, '#1a0f18');
      f.rect(round(hx - hr * .4), round(hy - hr * .95), round(hr * 1.6), 1, wh); f.rect(round(hx - hr * .2), round(hy - hr * .75), round(hr * 1.4), 1, RP(wh)[2]); f.px(hx + hr * .5, hy - hr - .4, gd);
      f.poly([hx + hr * .1, hy + hr * 1.2, hx + hr * 1.1, hy + hr * 1.1, hx + hr * .7, hy + hr * 1.9], wh, true);
    }
  };
}
function styleAssassin() {
  const c = clsCol('assassin', '#a974e8'), dk = '#262233', dk2 = '#3a3350', sc = '#6a3a8a';
  return {
    v: { hd: 'hood', hc: dk, hc2: c, chest: dk2, chest2: sc, belt: '#15121c', buckle: c, cape: dk, capeW: .8, pack: 'sword' }, sc: 1, skin: '#d9ad8c', legs: '#2c2840', boots: '#17131f', arm: dk, arm2: '#4a4268', glove: '#1b1726', torso: dk2, ar: 1.35,
    back(f, J) { const w = sway(J), w2 = sin(TAU * J.P.u + 1.7) * (J.P.s === 'walk' ? 1.6 : 1); f.bone(J.shbX + .5, J.shY - .5, J.shbX - 3.4 - w * .4, J.shY + 1.6 + w2 * .5, 1.5, sc, true); f.bone(J.shbX - 3.4 - w * .4, J.shY + 1.6 + w2 * .5, J.shbX - 8 - w, J.shY + 3.6 + w2, 1.2, RP(sc, .2), true); },
    torsoDeco(f, J) { f.line(J.shX - 3.2, J.shY + .5, J.hipX + 2.6, J.hipY + 1, '#15121c'); belt(f, J, '#15121c', c); f.rect(round(J.hipX + 2), round(J.hipY - .5), 2, 3, '#2a2236'); f.px(J.shX + 1.8, J.shY + 2.4, RP(c)[4]); },
    head(f, J) { // dark hood with a cloth mask: only the eyes show
      const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2);
      f.poly([hx - hr * .6, hy - hr * .8, hx - hr * 1.7 - 2.4 - w, hy + hr * .6, hx - hr * .6, hy + hr * 1.1], dk, true);
      f.ell(hx - .5, hy - .3, hr + 1.1, hr + .7, dk, true);
      f.ell(hx + hr * .5, hy + .55, hr * .66, hr * .72, dk2, true);
      f.rect(round(hx + hr * .15), round(hy - .4), round(hr * .9), 1, J.S.skin); f.rect(round(hx + hr * .75), round(hy - .4), 1, 1, '#ff5a7a');
      f.line(hx - hr * .6, hy - hr * .6, hx - hr * 1.6 - w, hy - hr * .3 + w * .4, RP(c)[2]);
    },
    front(f, J) { f.rect(round(J.armF[2] - 2), round(J.armF[3] - 2), 3, 1, '#1b1726'); }
  };
}
function styleMonk() {
  const c = clsCol('monk', '#f0a43c'), cl = '#d8782a', sk = '#e0b088', wr = '#e9dcc0';
  return {
    v: { hd: 'bandana', hc: cl, hair: '#2a1a12', chest: cl, chest2: sk, belt: '#8a4a1a', buckle: c }, sc: 1, skin: sk, legs: '#c06a22', boots: '#3a2a1e', arm: sk, arm2: '#c79872', glove: wr, torso: sk, ar: 1.55, tw: 1.1,
    torsoDeco(f, J) { // open vest, wide sash, prayer beads
      f.poly([J.shX - 3.4, J.shY + .6, J.shX - 1.2, J.shY + .6, J.shX - 1.2, J.hipY + 2.2, J.shX - 3, J.hipY + 2.2], cl, true);
      f.poly([J.shX + 1.2, J.shY + .6, J.shX + 3.4, J.shY + .6, J.shX + 3.1, J.hipY + 2.2, J.shX + 1.2, J.hipY + 2.2], RP(cl, .15), true);
      f.rect(round(J.hipX - 4), round(J.hipY - 1.4), 8, 2, '#8a4a1a'); f.rect(round(J.hipX - 4), round(J.hipY - 1.4), 8, 1, RP('#8a4a1a')[3]); f.px(J.hipX + 1, J.hipY - .8, c);
      for (let q = 0; q < 5; q++) f.px(J.shX - 2 + q * .9, J.shY + 1.6 + sin(q * .8 + 1) * .8, '#6a3a1a');
    },
    handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.7, 1.7, wr, true); f.rect(round(J.armF[2] - 1), round(J.armF[3] - 1), 3, 1, RP(wr)[1]); },
    handB(f, J) { f.ell(J.armB[2], J.armB[3], 1.7, 1.7, RP(wr, .3), true); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2);
      f.ell(hx - .3, hy - hr * .55, hr * .98, hr * .5, '#2a1a12', true); f.rect(round(hx - hr), round(hy - 1.7), round(hr * 2), 1, cl); f.rect(round(hx - hr), round(hy - 2.5), round(hr * 2), 1, RP(cl)[3]);
      f.line(hx - hr + .5, hy - 1.4, hx - hr - 3.2 - w, hy + .4 + w * .5, RP(cl)[1]); f.line(hx - hr + .5, hy - 1.9, hx - hr - 2.4 - w, hy - 1 + w * .5, cl);
    },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP(sk), 1, 2.4, 1.9); }
  };
}
const ROW = (k, o) => def(k, [32, 32], Object.assign({ sh: [7, 2.4], dodge: true, hand: [8, -9] }, o));
ROW('player_swordsman', { draw: (f, P) => rig(f, P, styleSword()) });
ROW('player_archer', { draw: (f, P) => rig(f, P, Object.assign(styleArcher(), { atk: 'bow' })) });
ROW('player_mage', { draw: (f, P) => rig(f, P, styleMage()) });
ROW('player_priest', { draw: (f, P) => rig(f, P, styleNun()) });
ROW('player_assassin', { draw: (f, P) => rig(f, P, styleAssassin()) });
ROW('player_monk', { draw: (f, P) => rig(f, P, styleMonk()) });
ROW('merc_tank', { draw: (f, P) => rig(f, P, styleMerc('tank')) });
ROW('merc_damage', { draw: (f, P) => rig(f, P, styleMerc('damage')) });
ROW('merc_healer', { draw: (f, P) => rig(f, P, styleMerc('healer')) });

/* held items (for NPCs / enemies): kind at hand (x,y), angle in radians */
function held(f, x, y, ang, kind, k, col) {
  if (RMAP) { const pr = RMAP; RMAP = null; try { return held(f, x, y, ang, kind, k, col); } finally { RMAP = pr; } }
  const c = cos(ang), s = sin(ang), at = (d, o) => [x + c * d * k - s * (o || 0) * k, y + s * d * k + c * (o || 0) * k], B = (a, b, r, rp, ol) => f.bone(a[0], a[1], b[0], b[1], r * k, rp, ol === undefined ? true : ol);
  const wd = '#7a5230', st = col || '#b4bccb';
  if (kind === 'hammer') { B(at(-2), at(11), .85, wd); B(at(9, -3.4), at(9, 3.4), 2.1, '#6e7686'); f.px(at(10, -1)[0], at(10, -1)[1], RP('#6e7686')[4]); }
  else if (kind === 'club') { B(at(-2), at(9), 1, wd); B(at(8), at(14), 2.4, wd); for (const o of [-2, 2]) f.px(at(12, o * 1.2)[0], at(12, o * 1.2)[1], '#d0c8b0'); }
  else if (kind === 'sword') { B(at(-2), at(1), .9, wd); B(at(1, -2.2), at(1, 2.2), .7, '#c9a227'); B(at(2), at(17), 1.05, st); f.line(...at(4), ...at(16), RP(st)[4]); }
  else if (kind === 'staff') { B(at(-5), at(14), .85, wd); B(at(14, 0), at(17, 0), 1.2, '#c9a227'); f.ell(...at(18.5), 2.4 * k, 2.4 * k, col || '#c8a0ff', true); }
  else if (kind === 'spear') { B(at(-6), at(16), .8, wd); B(at(16), at(22), 1.4, st); f.px(...at(23), RP(st)[4]); }
  else if (kind === 'axe') { B(at(-2), at(12), .9, wd); f.poly([...at(9, -1), ...at(10, -5.5), ...at(14, -6), ...at(15, 4.5), ...at(10, 5), ...at(9, 1)], st, true); }
  else if (kind === 'bow') { B(at(0, -8), at(2, 0), .8, wd); B(at(2, 0), at(0, 8), .8, wd); f.line(...at(0, -8), ...at(0, 8), '#d8d0c0'); }
  else if (kind === 'scroll') { B(at(0, -2), at(0, 2), 1.4, '#e8dcc0'); f.px(...at(0, -2.4), '#b02a2a'); }
}
function crown(f, J, col, n) { const hx = J.hcx, hy = J.hcy - J.hr - .2; for (let i = 0; i < n; i++) f.px(hx - 2 + i * (4 / max(1, n - 1)), hy - (i % 2 ? 1.5 : .5), col); }

const NP = {
  vendor() { const c = '#d4a017'; return { v: { hd: 'hat', hc: '#b02a2a', hc2: c, beard: '#4a3426', pack: 'pack', pc: '#6b4a2c', chest2: 1, belt: '#2a1e18', buckle: '#c9a227' }, skin: '#d9a888', legs: '#4a3a2e', boots: '#2a1e18', arm: '#8a5a2a', arm2: '#a8743a', glove: '#d9a888', torso: '#9a6a30', tw: 1.1, lean0: .6,
    back(f, J) { f.box(J.shbX - 6.5, J.shY - 1.5, 7, 10, '#6b4a2c', true, 1.2); f.ell(J.shbX - 2.8, J.shY - 2.4, 4, 1.8, '#a06a3a', true); f.rect(round(J.shbX - 5), round(J.shY + 2), 4, 1, '#3a2a1c'); f.ell(J.shbX - 7, J.shY + 6 + J.w * .5, 1.6, 1.8, '#7a8088', true); f.rect(round(J.shbX - 8), round(J.shY + 1), 1, 5, '#4a3a2c'); },
    torsoDeco(f, J) { f.rect(round(J.shX - 3.5), round(J.hipY - .2), 7, 2, RP(c)[3]); f.ell(J.hipX + 3.2, J.hipY + 2.5, 1.6, 1.8, '#c9a227', true); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.poly([hx - hr, hy - 1, hx - hr * .6, hy - hr - 1.6, hx + hr * .5, hy - hr - 1.8, hx + hr + .5, hy - 1], '#b02a2a', true); f.rect(round(hx - hr), round(hy - 1.6), 7, 1, c); f.ell(hx + .2, hy - hr - 1, 1.4, 1, c, true); f.poly([hx + 1, hy + 1.6, hx + hr, hy + 1.2, hx + 1.5, hy + hr + 1], '#4a3426', true); },
    handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#d9a888', true); const u = (J.P.u * 2) % 1; glowDot(f, J.armF[2] + 1, J.armF[3] - 2 - sin(u * PI) * 3, c, u); } }; },
  smith() { return { v: { hd: 'bald', beard: '#5a3a26', chest: '#5a3a26', belt: '#2a1a12', buckle: '#8a8f98' }, post(f, J) { held(f, J.hR[0], J.hR[1], -PI / 2 + .35, 'hammer', 1); }, skin: '#c99878', legs: '#3a3438', boots: '#221c1c', arm: '#c99878', arm2: '#b88868', glove: '#3a2a22', torso: '#8a4a3a', tw: 1.2, ar: 1.7, lr: 1.7, lean0: .5, atk: 'stab',
    torsoDeco(f, J) { f.poly([J.shX - 3, J.shY + 1.4, J.shX + 3.2, J.shY + 1.4, J.shX + 3.8, J.hipY + 6.6, J.shX - 3.6, J.hipY + 6.6], '#5a3a26', true); f.rect(round(J.shX - 2), round(J.shY + 4), 3, 2, '#3a2a1c'); belt(f, J, '#2a1a12', '#8a8f98'); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.poly([hx + hr, hy + .5, hx + 1.2, hy + hr + 2.2, hx - 1.5, hy + hr + 1.6, hx - hr, hy - .5, hx - hr * .3, hy + 1.6], '#5a3a26', true); f.rect(round(hx + hr * .5), round(hy - .2), 1, 1, '#1a0f18'); f.rect(round(hx - 1), round(hy - 2.6), 5, 1, RP('#5a3a26')[3]); },
    front(f, J) { held(f, J.hf[0], J.hf[1], J.o.wa - .2, 'hammer', 1); } }; },
  stash() { return { v: { hd: 'hood', hc: '#6a5230', belt: '#2a1e18', buckle: '#c9a227' }, post(f, J) { f.line(J.hL[0] + 1, J.hL[1] + 1, J.hL[0] + 1, J.hL[1] + 4, '#6a5a44'); f.ell(J.hL[0] + 1, J.hL[1] + 5.5, 2.1, 2.5, '#2a2a30', true); f.ell(J.hL[0] + 1, J.hL[1] + 5.5, 1.2, 1.4, '#ffd36a', false); }, skin: '#c9a888', robe: '#6a5230', hem: 4.8, torso: '#6a5230', boots: '#2a1e18', arm: '#6a5230', arm2: '#8a6e3e', glove: '#c9a888', lean0: 1.4,
    pose(o, P) { if (P.s === 'idle') { o.hF = [3.5, 5.2]; } },
    torsoDeco(f, J) { belt(f, J, '#2a1e18', '#c9a227'); const w = sway(J, 1) * .5; for (let i = 0; i < 3; i++) { f.line(J.hipX + 2 + i, J.hipY + 1, J.hipX + 2 + i + w * .5, J.hipY + 4 + i % 2, '#c9a227'); f.px(J.hipX + 2 + i + w * .5, J.hipY + 5 + i % 2, '#ffe07a'); } },
    head(f, J) { hood(f, J, '#6a5230', { tip: 1.5 }); },
    front(f, J) { const x = J.armF[2] + 1.5, y = J.armF[3] + 1; f.line(x, y - 2, x, y - 4, '#6a5a44'); f.ell(x, y + 1.2, 2.1, 2.5, '#2a2a30', true); f.ell(x, y + 1.2, 1.2, 1.4, '#ffd36a', false); f.px(x - 1, y - 1 - 0, '#ffe9a0'); } }; },
  portal() { const c = '#b36ae0'; return { v: { hd: 'hood', hc: '#4a2470', face: '#140a1c', eye: '#e6b0ff' }, post(f, J, back) { const x = (J.hR[0] + J.hL[0]) / 2, y = (J.hR[1] + J.hL[1]) / 2 - 1, u = J.P.u * TAU; f.ell(x, y, 3.2, 3.2, RP('#7a2ad0'), true); f.ell(x, y, 1.8, 1.8, '#e6b0ff', false); for (let i = 0; i < 3; i++) f.px(x + cos(u + i * 2.1) * 4.6, y + sin(u + i * 2.1) * 3.4, '#f4d8ff'); }, skin: '#1a1022', robe: '#4a2470', hem: 5.3, torso: '#4a2470', boots: '#201028', arm: '#4a2470', arm2: '#7a44b0', glove: '#2a1a36',
    pose(o, P, k) { o.hF = [5.6 * k, 3.4 * k - (P.s === 'idle' ? [0, .3, .6, .3][P.i] : 0)]; o.hB = [3.6 * k, 4.6 * k]; },
    back(f, J) { const u = J.P.u * TAU; for (let i = 0; i < 4; i++) f.px(J.shbX - 5 + sin(u + i * 1.6) * 2, J.shY - 2 + i * 3 + cos(u + i) * 1.3, c); },
    head(f, J) { hood(f, J, '#4a2470', { tip: 2, skin: '#140a1c', eye: '#e6b0ff' }); f.px(J.hcx + J.hr * .62 + 1, J.hcy, '#e6b0ff'); },
    front(f, J) { const x = (J.hf[0] + J.hb[0]) / 2 + 3, y = (J.hf[1] + J.hb[1]) / 2 - 1, u = J.P.u * TAU; f.ell(x, y, 3.2, 3.2, RP('#7a2ad0'), true); f.ell(x, y, 1.8, 1.8, '#e6b0ff', false); for (let i = 0; i < 3; i++) f.px(x + cos(u + i * 2.1) * 4.6, y + sin(u + i * 2.1) * 3.4, '#f4d8ff'); } }; },
  guild() { const c = '#16a085'; return { v: { hd: 'default', hair: '#3a2a1e', chest: c, belt: '#241a12', buckle: '#c9a227', paul: '#7d8c94', pack: 'banner', pc: c }, skin: '#deb08c', legs: '#3a4a50', boots: '#222a2e', arm: '#6a7a82', arm2: '#8a9aa2', glove: '#2a2a2e', torso: '#6a7a82', tw: 1.1,
    back(f, J) { const w = sway(J, 1); f.line(J.shbX - 3, J.shY + 9, J.shbX - 3, J.shY - 10, '#7a5230'); f.line(J.shbX - 2, J.shY + 9, J.shbX - 2, J.shY - 10, '#a06a3a'); f.poly([J.shbX - 2.5, J.shY - 10, J.shbX + 1 + w * .3, J.shY - 9.5, J.shbX + 4.5 + w, J.shY - 7, J.shbX + 1 + w * .5, J.shY - 5.5, J.shbX - 2.5, J.shY - 4.5], c, true); f.px(J.shbX + .5, J.shY - 7.3, '#f4e8c0'); f.bone(J.shbX, J.shY, J.shbX - 5 - w * .5, J.shY + 6, 1.6, '#17695a', true); },
    torsoDeco(f, J) { f.poly([J.shX - 3, J.shY + .8, J.shX + 3.2, J.shY + .8, J.shX + 2.4, J.hipY + 5, J.shX - 2.4, J.hipY + 5], c, true); f.rect(round(J.shX - 1), round(J.shY + 2.4), 2, 2, '#f4e8c0'); belt(f, J, '#241a12', '#c9a227'); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.ell(hx - 1, hy - 1.6, hr + .4, hr * .72, '#3a2a1e', true); f.rect(round(hx + 2), round(hy - 1), 1, 1, '#1a0f18'); f.px(hx + hr * .6 + .5, hy - .3, '#1a0f18'); },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#7d8c94'), 1, 3, 2.3); } }; },
  merc() { return { v: { hd: 'helm', hc: '#8a92a0', beard: '#5a4a3a', chest2: 1, belt: '#2a2028', buckle: '#c9a227', paul: '#8d96a4', cape: '#7a2a2a', capeW: .8, pack: 'sword' }, skin: '#d0a888', legs: '#4a4e5a', boots: '#22202a', arm: '#7a828e', arm2: '#9aa2ae', glove: '#3a3238', torso: '#7a828e', tw: 1.15, lr: 1.7,
    back(f, J) { const w = sway(J, 1) * .5; f.poly([J.shbX + .5, J.shY - .5, J.shbX - 2.5, J.shY - .5, J.shbX - 5.5 - w, J.hipY + 6, J.shbX - 1.5, J.hipY + 5.5], '#7a2a2a', true); f.line(J.shbX - 1, J.shY - 6, J.shbX - 2, J.shY, '#6a4a2a'); f.rect(round(J.shbX - 2.5), round(J.shY - 3), 3, 1, '#c9a227'); f.px(J.shbX - 1, J.shY - 7, '#c9a227'); },
    torsoDeco(f, J) { belt(f, J, '#2a2028', '#c9a227'); f.rect(round(J.shX - 2), round(J.shY + 2), 4, 1, RP('#9aa2ae')[4]); f.rect(round(J.shX - 2), round(J.shY + 4), 4, 1, RP('#5a626e')[1]); },
    head(f, J) { face(f, J, {}); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.fill(hx - hr - 1, hy - hr - 1, hx + hr + 1, hy + hr, (x, y) => { const nx = (x - hx) / (hr + .6), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return q <= 1 && (y < hy - 1.2 || x < hx - 1.6) ? lit(nx, ny, sqrt(1 - q)) : null; }, '#8a92a0', true); f.rect(round(hx - 1), round(hy - 2.2), 4, 1, '#3a3e48'); f.px(hx + hr * .6 + .5, hy - .3, '#1a0f18'); f.poly([hx + 1, hy + 1.4, hx + hr, hy + 1.2, hx + 1, hy + hr + 1], '#5a4a3a', true); },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#8d96a4'), 1, 3.2, 2.5); } }; },
  arena() { const c = '#e84393'; return { v: { hd: 'crest', hc: '#c0a050', plume: c, belt: '#4a2a1e', buckle: '#d9b94a', chest: c, paul: '#c0a050' }, post(f, J) { held(f, J.hR[0], J.hR[1], -PI / 2 + .1, 'spear', .7, '#c8ccd4'); }, skin: '#c99068', legs: '#6a4a3a', boots: '#3a2a22', arm: '#c99068', arm2: '#b88058', glove: '#3a2a22', torso: '#c99068', tw: 1.15, ar: 1.6, atk: 'stab',
    mid(f, J) { shoulder(f, J.shbX, J.shY + 1.2, RP('#8a6a3a', .3), 1); },
    torsoDeco(f, J) { f.line(J.shX - 3, J.shY + 1, J.hipX + 3, J.hipY, c); f.line(J.shX - 3, J.shY + 2, J.hipX + 3, J.hipY + 1, RP(c)[1]); belt(f, J, '#4a2a1e', '#d9b94a'); f.poly([J.hipX - 3, J.hipY + 1, J.hipX + 3, J.hipY + 1, J.hipX + 2.5, J.hipY + 5, J.hipX - 2.5, J.hipY + 5], RP(c), true); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 1) * .7; f.fill(hx - hr - 1, hy - hr - 1, hx + hr + 1, hy + hr, (x, y) => { const nx = (x - hx) / (hr + .6), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return q <= 1 && (y < hy - 1.3 || x < hx - 1.8) ? lit(nx, ny, sqrt(1 - q)) : null; }, '#c0a050', true); f.poly([hx - 3, hy - hr, hx + 3, hy - hr, hx + 2 + w * .3, hy - hr - 5, hx - 4 - w * .3, hy - hr - 5.5], c, true); f.px(hx + hr * .6 + .5, hy - .3, '#1a0f18'); },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#c0a050'), 1, 3, 2.4); held(f, J.hf[0], J.hf[1], J.o.wa * .3 - 1.35, 'spear', .7, '#c8ccd4'); } }; },
  quest() { return { v: { hd: 'default', hair: '#e8e4e0', beard: '#f0ece8', belt: '#6a4a1a', buckle: '#f4e8c0' }, post(f, J) { held(f, J.hL[0], J.hL[1] + 3, -PI / 2, 'staff', .75, '#ffe07a'); }, skin: '#e0b898', robe: '#c9a227', hem: 5, torso: '#c9a227', boots: '#3a2a1c', arm: '#c9a227', arm2: '#e0c04a', glove: '#e0b898', lean0: .8,
    torsoDeco(f, J) { belt(f, J, '#6a4a1a', '#f4e8c0'); f.poly([J.shX - 3.4, J.shY + .6, J.shX - 1, J.shY + .6, J.shX + 1, J.hipY + 6, J.shX - 1, J.hipY + 6], RP('#e0c04a'), false); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.ell(hx - 1.6, hy - 1.8, hr * .85, hr * .6, '#e8e4e0', true); f.poly([hx + 1, hy + 1.5, hx + hr, hy + 1.3, hx + 1.3, hy + hr + 2.8, hx - 1.5, hy + hr + 1.4, hx - hr + 1, hy + 1], '#f0ece8', true); f.px(hx + hr * .6 + .5, hy - .3, '#1a0f18'); f.rect(round(hx - 1), round(hy - hr - 1), 6, 1, '#b02a2a'); f.rect(round(hx), round(hy - hr - 2), 4, 1, '#d9534f'); },
    front(f, J) { held(f, J.armF[2] + .5, J.armF[3] + 3, -PI / 2 + .1, 'staff', .75, '#ffe07a'); held(f, J.hb[0] + 1.5, J.hb[1], 0, 'scroll', 1); } }; },
  rewards() { const c = '#fdcb6e'; return { v: { hd: 'default', hair: '#8a4a22', crown: '#fff0b0', cape: '#6a3a1a', capeW: .8, belt: '#6a3a1a', buckle: '#fff0b0', chest2: 1 }, skin: '#e8c0a0', robe: '#a8782a', hem: 5.2, torso: '#a8782a', boots: '#3a2a1c', arm: '#a8782a', arm2: c, glove: '#e8c0a0',
    back(f, J) { const w = sway(J, 1); f.poly([J.shbX + .5, J.shY - .5, J.shbX - 2, J.shY, J.shbX - 6 - w * .6, J.hipY + 5, J.shbX - 1, J.hipY + 6], '#6a3a1a', true); },
    torsoDeco(f, J) { f.rect(round(J.shX - 3), round(J.shY + 2.4), 6, 1, c); belt(f, J, '#6a3a1a', '#fff0b0'); f.poly([J.hipX - 2, J.hipY + 1, J.hipX + 2, J.hipY + 1, J.hipX + 3, J.hipY + 7, J.hipX - 3, J.hipY + 7], RP('#d9a94a'), false); },
    head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2) * .6; f.fill(hx - hr - 1, hy - hr - 1, hx + hr + 1, hy + hr + 6, (x, y) => { const nx = (x - hx + .8) / (hr + .6), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return (q <= 1 && (y < hy - 1.2 || x < hx - 1.8)) || (x < hx - hr + 1.3 + w * .2 && y > hy - 1 && y < hy + hr + 4 && x > hx - hr - 1.3) ? lit(nx, ny, .5) : null; }, '#8a4a22', true); f.px(hx + hr * .6 + .5, hy - .3, '#1a0f18'); crown(f, J, '#fff0b0', 3); f.px(hx + 1, hy - hr - 1.6, '#7de0ff'); },
    handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#e8c0a0', true); const x = J.armF[2] + 2.2, y = J.armF[3] - 1; f.ell(x, y, 2.4, 2.1, '#8a5a2a', true); f.rect(round(x - 1), round(y - 1), 3, 1, '#ffd36a'); const u = J.P.u; f.px(x + (u > .5 ? 2 : -2), y - 3 - (u * 4 % 2), '#fff6c0'); f.px(x, y - 3.5 - (u * 2 % 2), '#ffe07a'); } }; },
  awaken() { const c = '#ecf0f1'; return { v: { hd: 'bald', halo: 1, chest: '#c9a227', belt: '#c9a227' }, skin: '#e8c8a8', robe: '#e8ecef', hem: 4.8, torso: '#e8ecef', boots: '#8a8f98', arm: '#e8ecef', arm2: '#c9a227', glove: '#e8c8a8',
    pose(o, P, k) { o.hF = [4 * k, 3.4 * k]; o.hB = [3 * k, 3.8 * k]; },
    torsoDeco(f, J) { belt(f, J, '#c9a227'); f.rect(round(J.shX - 3), round(J.shY + 1), 2, 7, '#c9a227'); f.px(J.shX + .3, J.shY + 3, '#7de0ff'); },
    head(f, J) { face(f, J, { eye: '#2a2430' }); const hx = J.hcx, hy = J.hcy, hr = J.hr, u = J.P.u * TAU; f.px(hx + hr * .5, hy - 1.4, '#8a6a3a'); for (let i = 0; i < 12; i++) f.px(hx - 5 + i, hy - hr - 4 + (abs(i - 5.5) > 4.4 ? 1 : 0) + (i % 11 === 0 ? 1 : 0), (i + round(J.P.u * 4)) % 3 ? '#fff6b0' : '#ffd36a'); for (let i = 0; i < 3; i++) f.px(J.shX - 6 + cos(u + i * 2.1) * 3.4, J.hipY - 4 + sin(u * 2 + i * 2.1) * 6, '#c8f0ff'); } }; }
};
for (const id of ['vendor', 'smith', 'stash', 'portal', 'guild', 'merc', 'arena', 'quest', 'rewards', 'awaken']) ROW('npc_' + id, { dodge: false, alias: { dodge: 'idle', cast: 'idle' }, draw: (f, P) => rig(f, P, NP[id]()) });
/* hook for other files (dungeons.js): register extra town NPC looks with the same rig kit */
SP.npcKit = { NP, held, belt, shoulder, hood, face, crown, glowDot, sway, RP, PI, TAU };
SP.defNpc = function (id, mk) { NP[id] = mk; ROW('npc_' + id, { dodge: false, alias: { dodge: 'idle', cast: 'idle' }, draw: (f, P) => rig(f, P, NP[id]()) }); };
ROW('dummy', { dodge: false, alias: { attack: 'idle', cast: 'idle', dodge: 'idle', walk: 'idle' }, death: 'pile', sh: [8, 2.6], draw(f, P) {
  const hit = P.s === 'hurt' ? [1, .5][P.i] : 0, u = P.u * TAU, sw = P.s === 'idle' ? sin(u) * .4 : 0;
  const lean = -hit * 3 + sw, X = y => lean * (-y) / 18;
  f.box(-5, -2, 10, 2, '#4a3426', true, 1); f.box(-1.5 + X(-2), -17, 3, 15, '#7a5230', true);
  f.poly([-6 + X(-14), -14, 6 + X(-14), -14, 6 + X(-12) + 1, -13, -6 + X(-12) - 1, -13], '#8a6038', true);
  f.box(-6 + X(-13), -15, 12, 3, '#7a5230', true, 1);
  f.ell(X(-10), -9.5, 5, 6.5, '#b8945a', true); if (P.dir === 'u') { f.line(X(-10), -15, X(-10), -4, '#8a6a3a'); f.line(X(-10) - 3, -9, X(-10) + 3, -9, '#8a6a3a'); f.rect(round(X(-10) - 2), -12, 2, 2, '#9a7a44'); } else { f.ell(X(-10), -9.5, 3.4, 4.5, '#d9c08a', false); f.ell(X(-10), -9.5, 2, 2.8, '#b02a2a', false); f.ell(X(-10), -9.5, .9, 1.2, '#f4e8c0', false); }
  f.line(X(-13) - 2, -12, X(-13) - 5, -10, '#d4b878'); f.line(X(-13) + 2, -12, X(-13) + 5, -10, '#d4b878');
  f.ell(X(-17) + .5, -19, 3.4, 3.2, '#b8945a', true); f.rect(round(X(-17) - 1), -21, 3, 1, '#d9c08a'); if (P.dir !== 'u') { f.px(X(-17) + 1, -18, '#2a1a12'); f.px(X(-17) + 2, -17, '#2a1a12'); }
} });


/* =========================== enemies =========================== */
let PALOV = null; // palette override while a recoloured enemy variant is being drawn
const EP = (k, fb) => { if (PALOV && PALOV[0] === k) return PALOV[1]; const e = DATA().ENEMIES; return e && e[k] && e[k].pal || fb; };
const BP = (k, fb) => { const e = DATA().BOSSES; return e && e[k] && e[k].pal || fb; };
const AC = P => P.s === 'attack' ? [-.5, -1, 1, .55, .1][P.i] : P.s === 'cast' ? [-.3, .5, 1, .4][P.i] : 0;
const BR = P => P.s === 'idle' ? [0, .5, 1, .5][P.i] : 0;
function eye(f, x, y, col, k) { k = k || 1; f.rect(round(x), round(y), max(1, round(k)), max(1, round(k)), RP(col)[4]); }
function flame(f, x, y, h, u, cols, seed) { // little animated flame tuft rising from (x,y)
  for (let j = 0; j < h; j++) { const w = h - j > 2 ? 1 : 0, sw = round(sin(u * TAU + seed + j * .8) * (j > 1 ? 1 : 0)); f.px(x + sw, y - j, cols[min(cols.length - 1, floor(j / h * cols.length))]); if (w) { f.px(x + sw - 1, y - j, cols[0]); } }
}
/* scalloped bat wing: shoulder (sx,sy), flap w (radians above horizontal-back), length L; mem membrane, bn bone colour */
function batWing(f, sx, sy, w, L, mem, bn, dk, sg) {
  sg = sg || 1;
  const lens = [1, .93, .8, .6], angs = [0, -.42, -.84, -1.22], tip = [], pts = [sx, sy];
  for (let i = 0; i < 4; i++) { const a = PI + w + angs[i] * (1 - w * .12); tip[i] = [sx + sg * cos(a) * L * lens[i], sy + sin(a) * L * lens[i]]; }
  for (let i = 0; i < 4; i++) { pts.push(tip[i][0], tip[i][1]); if (i < 3) pts.push((tip[i][0] + tip[i + 1][0]) / 2 * .8 + sx * .2 - sg * .0, (tip[i][1] + tip[i + 1][1]) / 2 * .8 + sy * .2 + .8); }
  pts.push(sx - sg, sy + 4); f.poly(pts, RP(mem, dk), true);
  for (let i = 0; i < 4; i++) f.line(sx, sy, tip[i][0], tip[i][1], RP(bn, dk)[i ? 2 : 3]);
}
function styleImp() {
  const [A, B, C] = EP('ash_imp', ['#c0392b', '#7b241c', '#f5b041']);
  return {
    v: { hd: 'imp', hc: '#d4452f', horn: '#e8dcc0', eye: C, wings: ['#8a2230', '#f0d0b0', 13], tail: B, tail2: C, chest: '#f0a050' }, sc: .64, hr: 1.5, tw: .85, skin: '#d4452f', legs: A, boots: '#2a0e0a', arm: '#d4452f', arm2: A, glove: '#f0b040', torso: '#d4452f', al: 1.3, ar: 1.35, lr: 1.55, lean0: 1.5,
    back(f, J) {
      const u = J.P.u, fl = (J.P.s === 'attack' ? [.3, .9, -.3, .1, .5][J.P.i] : sin(TAU * u)) , x = J.shbX + 1, y = J.shY + 1;
      batWing(f, x - 1, y, .75 + fl * .65, 11.5, '#6a1a2a', '#e8c0a0', .25); batWing(f, x + 1, y + 1, .55 + fl * .65, 13, '#8a2230', '#f0d0b0', 0);
      const t = sin(TAU * u + 1) * 1.5, tx = J.hipX - 3; f.bone(tx, J.hipY + 1, tx - 4, J.hipY + 2 + t * .5, .8, B, true); f.bone(tx - 4, J.hipY + 2 + t * .5, tx - 7.5, J.hipY - 1 + t, .8, B, true); f.poly([tx - 8, J.hipY - 2 + t, tx - 10.5, J.hipY - 2.5 + t, tx - 8.4, J.hipY - 4.8 + t], C, true);
    },
    torsoDeco(f, J) { f.ell(J.shX + .6, J.hipY - 1.6, 1.9, 2.4, RP(C, .15), false); },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr; f.bone(hx - 1.2, hy - hr + 1, hx - 3.2, hy - hr - 2, .8, '#e8dcc0', true); f.bone(hx - 3.2, hy - hr - 2, hx - 5.6, hy - hr - 2.6, .6, '#cfc2a0', true); f.bone(hx + .8, hy - hr + 1, hx + 1.6, hy - hr - 2.2, .8, '#e8dcc0', true); f.bone(hx + 1.6, hy - hr - 2.2, hx - .4, hy - hr - 3.8, .6, '#cfc2a0', true);
      f.ell(hx, hy, hr, hr * .9, A, true); f.ell(hx + hr * .6, hy + 1.1, 1.8, 1.4, RP(A, .0), false);
      f.rect(round(hx + .6), round(hy - 1.8), 4, 1, '#2a0a0a'); eye(f, hx + 1, hy - .9, C, 1.6); eye(f, hx + 3.2, hy - .9, C, 1.6); f.px(hx - 2.8, hy - .2, '#d4452f'); f.px(hx - 3.6, hy - 1.2, '#d4452f');
      f.px(hx + 1.6, hy + 1.6, '#f4ecd8'); f.px(hx + 3.2, hy + 1.6, '#f4ecd8'); f.px(hx + 4.3, hy + .2, RP(B)[0]);
    },
    front(f, J) { if (J.P.s === 'cast') { const x = J.hf[0] + 2, y = J.hf[1] - 3, p = J.P.i; f.ell(x, y, 2 + p * .3, 2 + p * .3, RP(C), true); f.px(x, y, '#fff'); } else if (J.P.s === 'idle') { f.px(J.hf[0] + 1, J.hf[1] - 2 - J.P.i % 2, C); } }
  };
}
function styleArcher2() {
  const [A, B] = EP('bone_archer', ['#d5d0c0', '#8a8574', '#222']);
  return {
    v: { hd: 'skull', hc: A, eye: '#d33', chest2: 1, belt: '#5a3a3a', pack: 'quiver', pc: '#5a3c22', fl: '#b02a2a' }, post(f, J, back) { const x = J.hL[0], y = J.hL[1]; for (let yy = -7; yy <= 7; yy++) f.px(x - 1.8 * (1 - yy * yy / 49), y + yy, abs(yy) > 5 ? '#6a4a2a' : '#a0703a'); f.line(x, y - 7, x - 2, y, '#e0d8c0'); f.line(x - 2, y, x, y + 7, '#e0d8c0'); }, sc: .8, atk: 'bow', hr: 1.0, tw: .8, skin: A, legs: A, boots: B, arm: A, arm2: A, glove: A, torso: A, ar: 1.05, lr: 1.15, al: 1.05,
    back(f, J) { f.box(J.shbX - 4, J.shY - .5, 3, 6, '#5a3c22', true); for (let i = 0; i < 3; i++) { f.px(J.shbX - 3.5 + i, J.shY - 2, RP(A)[3]); f.px(J.shbX - 3.5 + i, J.shY - 1, '#b02a2a'); } },
    torsoDeco(f, J) { const y0 = round(J.shY + 1.4); for (let i = 0; i < 3; i++) f.rect(round(J.shX - 2.4), y0 + i * 2, 5, 1, RP(B)[0]); f.rect(round(J.shX - .5), round(J.shY + 1), 1, 7, RP(B)[1]); f.poly([J.hipX - 3, J.hipY, J.hipX + 3, J.hipY, J.hipX + 3.4, J.hipY + 4, J.hipX + .5, J.hipY + 5.4, J.hipX - 3, J.hipY + 3.5], '#5a3a3a', true); },
    head(f, J) { const hx = J.hcx, hy = J.hcy, hr = J.hr; f.ell(hx, hy - .3, hr * .98, hr * .9, A, true); f.box(hx - 1.2, hy + 1.6, 4.4, 2.2, RP(A, .1), true); f.rect(round(hx + 1), round(hy - 1.4), 2, 2, '#14101a'); f.rect(round(hx + 1.6), round(hy - .6), 1, 1, '#d33'); f.rect(round(hx - 2), round(hy - 1.4), 1, 2, '#14101a'); f.px(hx + 1, hy + 2.8, '#14101a'); f.px(hx + 2.5, hy + 2.8, '#14101a'); },
    front(f, J) {
      const s = J.P.s, i = J.P.i, bx = J.hf[0] + 1, by = J.hf[1], pull = s === 'attack' ? [.6, 1, 1, 0, 0][i] : 0, px = pull ? J.hb[0] : bx - 1;
      for (let y = -7; y <= 7; y++) f.px(bx + 1.8 * (1 - (y * y) / 49), by + y, abs(y) > 5 ? '#6a4a2a' : '#a0703a'); f.line(bx, by - 7, px, pull ? J.hb[1] : by, '#e0d8c0'); f.line(px, pull ? J.hb[1] : by, bx, by + 7, '#e0d8c0');
      if (s === 'attack' && i < 3) { f.line(px, J.hb[1], bx + 6, by, '#c9b080'); f.px(bx + 7, by, '#d0d0d8'); f.px(px, J.hb[1] - 1, '#b02a2a'); }
    }
  };
}
function drawHound(f, P) {
  const [A, B, C] = EP('cinder_hound', ['#8e5a2b', '#4a2d12', '#ff8c42']), s = P.s, u = P.u, wk = s === 'walk', at = AC(P), hurt = s === 'hurt';
  const lunge = at > 0 ? at * 4.5 : at * 2.5, dy = (s === 'idle' ? -BR(P) * .5 : 0) + (wk ? -abs(sin(TAU * u * 2)) * 1.2 : 0) + (at < 0 ? 1.5 * -at : 0) - (hurt ? -1 : 0);
  const bx = lunge - 1, by = -8.5 + dy, open = s === 'attack' ? [0, 0, 1, .7, .1][P.i] : s === 'cast' ? [0, .5, 1, .5][P.i] : 0;
  const leg = (hx, hy, ph, dk, front) => { let fx = hx + (front ? 2 : -1), fy = -1; if (wk) { const v = (u + ph) % 1; if (v < .5) fx += 3.2 - 6.4 * v / .5; else { fx += -3.2 + 6.4 * (v - .5) / .5; fy -= 3 * sin(PI * (v - .5) / .5); } } else if (at) { fx += front ? at * 2.4 : -at * 1.4; if (front && at > .5) fy -= 1.5; }
    const L = ik(hx, hy, fx, fy, 4.1, 4.3, front ? 1 : -1); f.bone(hx, hy, L[0], L[1], 1.45, RP(A, dk), true); f.bone(L[0], L[1], fx, fy, 1.05, RP(B, dk + .0), true); f.ell(fx + 1, fy + .1, 1.8, 1, RP(B, dk), true); };
  const tail = sin(TAU * u + 1) * (wk ? 1.8 : 1), tl = at < 0 ? 0 : 1;
  leg(bx + 4.5, by + 2, .5, .35, true); leg(bx - 5, by + 2, 0, .35, false);
  f.bone(bx - 7, by - 1, bx - 10.5, by - 4 + tail * .5, 1.2, A, true); f.bone(bx - 10.5, by - 4 + tail * .5, bx - 12, by - 8 + tail, .9, B, true); flame(f, bx - 12, by - 8 + tail, 4, u, [RP(C)[2], RP(C)[3], RP(C)[4]], 1);
  f.ell(bx - 4.8, by, 4.3, 4.1, A, true); f.ell(bx + 3, by - .6, 4.4, 4.4, RP(A), true); f.ell(bx - 1, by, 7.4, 3.6, A, false); f.ell(bx + 1, by + 2.1, 4.6, 1.6, RP('#b88a58'), false);
  f.poly([bx - 5, by - 3, bx + 1, by - 4.2, bx + 5, by - 3, bx + 5, by - .4, bx - 1, by + .6], RP(B), false);
  for (let i = 0; i < 6; i++) { const x = bx - 6 + i * 2.2, r = hash(i, P.i * 3 + (wk ? 7 : 0), 4); flame(f, round(x), round(by - 4.6 + (i < 1 ? 1 : 0)), 3 + (r > .5 ? 1 : 0) + (s === 'attack' && at > 0 ? 1 : 0), u + i * .17, [RP(C)[1], RP(C)[2], RP(C)[3], RP(C)[4]], i); }
  f.rect(round(bx - 2), round(by), 2, 1, C); f.rect(round(bx - 6), round(by + 1), 1, 1, C); f.rect(round(bx + 1), round(by + 1), 1, 1, C);
  leg(bx + 1.5, by + 2.4, 0, 0, true); leg(bx - 7.5, by + 2.4, .5, 0, false);
  const hx = bx + 8.8, hy = by - 2.4 + (at < 0 ? at * -.8 : 0);
  f.poly([hx - 1.5, hy - 2.5, hx - 2.6, hy - 6.4, hx + .8, hy - 3.2], RP(B), true);
  f.bone(hx - 1, hy + 2.4, hx + 3.2 + open, hy + 2.8 + open * 3, 1.2, RP(B, .1), true);
  f.ell(hx, hy, 3.7, 3.5, A, true); f.bone(hx + 1.6, hy + .9, hx + 4.8, hy + 1.3, 1.6, RP('#b88a58'), true); f.px(hx + 6.2, hy + .5, '#120a0a'); f.px(hx + 6.2, hy + 1.3, '#120a0a');
  f.poly([hx - 1.6, hy - 2.2, hx - 3.2, hy - 5.8, hx + .6, hy - 3], RP(A), true);
  if (open > .3) { f.px(hx + 5, hy + 2.4 + open * .5, '#f4ecd8'); f.px(hx + 3, hy + 2.4 + open, '#f4ecd8'); f.rect(round(hx + 2), round(hy + 2.2), 3, 1 + round(open * 2), '#4a0a0a'); f.px(hx + 4, hy + 3, C); }
  eye(f, hx + 1.8, hy - 1.3, C, 1); f.px(hx + 2.8, hy - 1.3, RP(C)[2]);
}
function styleOgre() {
  const [A, B, C] = EP('mire_ogre', ['#6b8e4e', '#3d5429', '#c9b458']);
  return {
    v: { hd: 'default', beard: '#f0ead0', hair: null, belly: RP('#8aa866'), chest2: 1, belt: '#2a1a12', buckle: C }, post(f, J) { held(f, J.hR[0], J.hR[1], -PI / 2 + .3, 'club', 1.35); }, sc: 1.3, atk: 'slam', tw: 1.4, th: 1.1, hr: .72, hdy: 2.4, hdx: 1.2, lean0: 2.2, skin: A, legs: RP(B)[2] && '#4e6a38', boots: '#2a2a1c', arm: A, arm2: '#5c7c40', glove: A, torso: A, ar: 1.75, lr: 1.9, al: 1.05,
    pose(o, P, k) { if (P.s === 'idle') { o.hF[1] += 1.5; o.hB[1] += 1.5; } },
    back(f, J) { for (let i = 0; i < 3; i++) f.px(J.shbX - 3 + i * 2, J.shY - 1 + i, C); },
    torsoDeco(f, J) {
      f.ell(J.shX + 1.2, J.hipY - 1.5, 4.2, 4.2, RP(A), false); f.ell(J.shX + 1, J.hipY - 1.5, 2.6, 2.6, RP('#8aa866'), false); f.px(J.shX, J.hipY - 1, RP(B)[0]);
      f.poly([J.hipX - 4.6, J.hipY, J.hipX + 4.8, J.hipY - .4, J.hipX + 4, J.hipY + 6, J.hipX + 1, J.hipY + 4.4, J.hipX - 1.5, J.hipY + 6.4, J.hipX - 4.6, J.hipY + 4.4], '#6a4a2c', true); belt(f, J, '#2a1a12', '#c9b458');
      for (const [x, y] of [[-3, 2], [2, 3], [4, 5], [-1, 5]]) f.px(J.shX + x, J.shY + y, RP(B)[1]); f.px(J.shX - 2.4, J.shY + 3, C);
    },
    head(f, J) { const hx = J.hcx, hy = J.hcy, hr = J.hr; f.ell(hx, hy - .3, hr * 1.1, hr * .98, A, true); f.box(hx - 1.2, hy + 1.2, 6, 2.6, RP(A, .1), true, .8); f.poly([hx + 2.2, hy + 1.4, hx + 3, hy - 1.8, hx + 4, hy + 1.2], '#f0ead0', true); f.poly([hx + 5, hy + 1.4, hx + 5.6, hy - 1.4, hx + 6.6, hy + 1.2], '#f0ead0', true); f.rect(round(hx + 1), round(hy - 2), 4, 1, RP(B)[0]); eye(f, hx + 2, hy - 1, C, 1); eye(f, hx + 4, hy - 1, C, 1); f.rect(round(hx - 2.5), round(hy - hr - 1), 1, 1, RP(B)[0]); f.px(hx - 1, hy - hr, RP(B)[1]); },
    front(f, J) { shoulder(f, J.shX + .6, J.shY + 1.4, RP(A), 1.3, 3.1, 2.6); held(f, J.hf[0] + 1, J.hf[1], J.o.wa, 'club', 1.35); }
  };
}
function drawWraith(f, P) {
  const [A, B, C] = EP('frost_wraith', ['#85c1e9', '#2e86c1', '#ffffff']), s = P.s, u = P.u * TAU, at = AC(P), hv = 7;
  const bob = s === 'idle' || s === 'walk' ? sin(u) * 1.2 : 0, ly = -hv + bob + (at < 0 ? -at * 1.2 : 0), lx = (at > 0 ? at * 3 : at * 1.2) - 1;
  const cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : at > 0 ? at * .7 : 0, rb = '#1d3a5e', rr = '#2f5f94';
  const arm = (sx, dk) => { const hx = sx + 6 + cast * 2.5, hy = ly - 2 + 3.2 - cast * 8 + sin(u + sx) * .8, ex = sx + 2.6, ey = ly + 1.5 - cast * 3; f.bone(sx, ly - 4, ex, ey, 1.1, RP(rb, dk * .5), true); f.bone(ex, ey, hx, hy, .8, RP(A, dk), true); f.px(hx + 1, hy - 1, RP(A, dk)[4]); f.px(hx + 1.6, hy, RP(A, dk)[4]); f.px(hx + 1, hy + 1, RP(A, dk)[4]); return [hx, hy]; };
  arm(lx - 1.5, .5);
  f.poly([lx - 5, ly - 6, lx + 4, ly - 6, lx + 6, ly, lx + 4.4 + sin(u + 1) * 1.2, ly + 6, lx + 2.6, ly + 4, lx + .6 + sin(u + 2) * 1.5, ly + 8.5, lx - 1.4, ly + 4.6, lx - 3.4 + sin(u) * 1.8, ly + 7.4, lx - 4.4, ly + 2.5, lx - 7 + sin(u + 3) * 1.5, ly + 5.5, lx - 6.4, ly - 2], rb, true);
  f.line(lx + 5, ly - 1, lx + 4, ly + 4, RP(rr)[3]); f.line(lx - 4, ly - 4, lx - 5, ly + 2, RP(rr)[3]);
  const h = arm(lx + 3, 0);
  const hx = lx + 1.4, hy = ly - 9.4; f.poly([hx - 3, hy - 1.5, hx - 2.2, hy - 7.6, hx - .6, hy - 3.4], RP(A), true); f.poly([hx - .8, hy - 3.4, hx + .8, hy - 9, hx + 2.4, hy - 3.2], RP(C, .1), true); f.poly([hx + 2, hy - 3, hx + 4.6, hy - 7, hx + 5, hy - 1.5], RP(A), true);
  f.ell(hx, hy, 4.8, 4.8, rr, true); f.ell(hx + 1.7, hy + .2, 3.1, 3.5, '#060c18', true);
  eye(f, hx + 1.5, hy - .8, C, 1.6); eye(f, hx + 3.6, hy - .8, C, 1.6); f.px(hx + 1.2, hy - 1.3, RP(A)[3]); f.line(hx + 1.6, hy + 1.8, hx + 4, hy + 1.8, RP(B)[2]);
  if (s === 'cast') { const r = [1.2, 2, 3, 3.2][P.i]; f.ell(h[0] + 2.4, h[1] - 3.2, r, r, RP(A), true); f.px(h[0] + 2.4, h[1] - 3.6, '#fff'); }
  for (let i = 0; i < 5; i++) f.px(lx - 8 + hash(i, P.i, 9) * 16, ly - 12 + hash(i, P.i, 2) * 20, i % 2 ? '#ffffff' : A);
}
function styleKnight() {
  const [A, B, C] = EP('bone_knight', ['#c9c4b0', '#6e6a5a', '#9a2a2a']), steel = '#5a6070';
  return {
    v: { hd: 'greathelm', hc: steel, horn: A, plume: C, eye: '#ff5040', paul: '#8a92a4', cape: C, capeW: .9, chest2: 1, belt: '#2a1a1a', buckle: '#c9a227' }, post(f, J, back) { held(f, J.hR[0], J.hR[1], -PI / 2 + .25, 'sword', 1.3, '#aab2c0'); const x = J.hL[0] - 1, y = J.hL[1] - 2; f.poly([x - 3.4, y - 5, x + 3.6, y - 5, x + 3.6, y + 1.4, x, y + 6, x - 3.4, y + 1.4], '#4a4e5c', true); if (!back) f.line(x, y - 4, x, y + 4, RP(C)[3]); }, sc: 1.25, atk: 'slam', tw: 1.1, hr: .85, skin: A, legs: '#4a4e5c', boots: '#2a2a32', arm: steel, arm2: '#767e90', glove: '#3a3a44', torso: steel, ar: 1.35, lr: 1.55, lean0: .8,
    mid(f, J) { const x = J.hb[0] - 1.5, y = J.hb[1] - 1; f.poly([x - 3.4, y - 5, x + 3.6, y - 5, x + 3.6, y + 1.4, x, y + 6, x - 3.4, y + 1.4], '#4a4e5c', true); f.line(x, y - 4, x, y + 4, RP(C)[3]); f.line(x - 2, y - 1.5, x + 2, y - 1.5, RP(C)[3]); },
    back(f, J) { const w = sway(J, 1) * .6; f.poly([J.shbX + 1, J.shY, J.shbX - 2, J.shY + .5, J.shbX - 6 - w, J.hipY + 6, J.shbX - 3, J.hipY + 7, J.shbX - 1, J.hipY + 5.5], C, true); },
    torsoDeco(f, J) { f.rect(round(J.shX - 3), round(J.shY + 2), 6, 1, RP('#8a92a4')[3]); f.rect(round(J.shX - 3), round(J.shY + 4), 6, 1, RP(steel)[1]); belt(f, J, '#2a1a1a', '#c9a227'); f.poly([J.hipX - 3, J.hipY + 1, J.hipX + 3, J.hipY + 1, J.hipX + 2.4, J.hipY + 6, J.hipX, J.hipY + 4.6, J.hipX - 2.6, J.hipY + 6.4], C, true); },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2) * .8; f.poly([hx - 1, hy - hr, hx + 1, hy - hr, hx - 3 - w, hy - hr - 3.5, hx - 7 - w * 1.5, hy - hr - 1, hx - 5, hy - hr + 2], C, true);
      f.ell(hx, hy, hr + .5, hr, steel, true); f.rect(round(hx - 1), round(hy - 1), 6, 2, '#0a0610'); eye(f, hx + 1.6, hy - .4, '#ff5040', 1); eye(f, hx + 3.4, hy - .4, '#ff5040', 1); f.rect(round(hx + 2), round(hy + 1.2), 1, 3, RP(steel)[1]);
      f.bone(hx - 2, hy - hr + 1, hx - 5, hy - hr - 1, 1.1, A, true); f.bone(hx - 5, hy - hr - 1, hx - 6.2, hy - hr - 4, .8, A, true); f.bone(hx + 3, hy - hr + 1, hx + 5.4, hy - hr - .6, 1.1, A, true); f.bone(hx + 5.4, hy - hr - .6, hx + 6, hy - hr - 3.6, .8, A, true);
    },
    front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.2, RP('#8a92a4'), 1.25, 3.4, 2.7); f.px(J.shX + 2.4, J.shY - 2.2, A); f.px(J.shX + 2.8, J.shY - 3.4, A); held(f, J.hf[0] + 1, J.hf[1], J.o.wa, 'sword', 1.3, '#aab2c0'); }
  };
}
function drawBat(f, P) {
  const [A, B, C] = EP('spark_bat', ['#f4d03f', '#7d6608', '#fff']), s = P.s, u = P.u * TAU, at = AC(P), hv = 8;
  const fl = s === 'idle' || s === 'walk' ? sin(u) : s === 'attack' ? [.5, 1, -.8, -.2, .6][P.i] : s === 'cast' ? [.2, 1, -.6, .8][P.i] : sin(u * 2) * .8, bob = s === 'idle' || s === 'walk' ? -fl * 1.5 : 0;
  const cx = at > 0 ? at * 4 : at * 1.5, cy = -hv + bob + (at > .5 ? 3 : 0), w0 = .5 + fl * .75;
  batWing(f, cx - 1, cy - 1, w0 - .2, 10, '#4a3a0c', A, .35); batWing(f, cx + 1.4, cy - 1, w0, 12.5, '#6a550a', A, 0);
  f.ell(cx, cy, 3.1, 3.6, A, true); f.ell(cx + .8, cy + 1, 1.8, 2.2, RP(A), false); f.bone(cx - .5, cy + 3, cx - 1.5, cy + 6, .6, B, true); f.bone(cx + 1.2, cy + 3, cx + 1.8, cy + 6, .6, B, true);
  const hx = cx + 2.8, hy = cy - 3.4; f.poly([hx - 2.4, hy - .5, hx - 3, hy - 5.8, hx - .6, hy - 1.6], RP(B), true); f.poly([hx + .6, hy - 1.6, hx + 1.8, hy - 6, hx + 3, hy - .8], RP(A), true);
  f.ell(hx, hy, 3.1, 2.7, A, true); f.px(hx + 3.2, hy + .6, RP(B)[0]); eye(f, hx + .8, hy - .8, '#fff', 1.4); eye(f, hx + 2.6, hy - .8, '#fff', 1.4);
  const op = s === 'attack' && at > 0 ? 2 : 0; if (op) f.rect(round(hx + .6), round(hy + 1), 3, 2, '#5a0a0a'); f.px(hx + .6, hy + 1.8 + op, '#fff'); f.px(hx + 2.8, hy + 1.8 + op, '#fff');
  const n = 7 + (s === 'attack' || s === 'cast' ? 5 : 0); for (let i = 0; i < n; i++) { const r = hash(i, P.i + (s === 'walk' ? 9 : 0), 5), r2 = hash(i, P.i, 6), x = cx + (r - .5) * 24, y = cy + (r2 - .5) * 15; f.px(x, y, i % 3 ? '#ffffff' : A); if (i % 3 === 0) { f.px(x + 1, y + 1, A); f.px(x - 1, y + 1, B); } }
}
function styleCultist() {
  const [A, B, C] = EP('dark_cultist', ['#8e44ad', '#4a235a', '#e8daef']);
  return {
    v: { hd: 'hood', hc: A, face: '#12081a', eye: C, belt: C, chest: B }, post(f, J) { held(f, J.hR[0] + .5, J.hR[1], -PI / 2 + .1, 'staff', .85, '#d8a0ff'); }, sc: .85, robe: A, hem: 5.4, torso: A, skin: '#1a0e22', boots: '#1a1020', arm: A, arm2: B, glove: '#c9b0d8', hr: 1.05, atk: 'stab', lean0: .8,
    back(f, J) { const w = sway(J, 1) * .6; f.poly([J.shbX + .5, J.shY - 1, J.shbX - 3.5, J.shY + 1, J.shbX - 5.5 - w, J.hipY + 8, J.shbX - 1, J.hipY + 8], B, true); },
    torsoDeco(f, J) { f.poly([J.shX - .6, J.shY + 1, J.shX + 1.2, J.shY + 1, J.shX + 2.4, J.hipY + 8, J.shX - 2.4, J.hipY + 8], RP(B), false); belt(f, J, C); f.px(J.shX + .3, J.shY + 3, C); f.px(J.shX + .3, J.shY + 4, C); f.px(J.shX - .7, J.shY + 3.6, C); f.px(J.shX + 1.3, J.shY + 3.6, C); },
    head(f, J) { hood(f, J, A, { tip: 2, skin: '#12081a', eye: C }); eye(f, J.hcx + J.hr * .62 + 1.8, J.hcy, C, 1); },
    front(f, J) { const c = J.P.s === 'cast' ? [.4, .8, 1, .7][J.P.i] : .5; held(f, J.hf[0] + .5, J.hf[1], J.P.s === 'idle' || J.P.s === 'walk' ? -PI / 2 + .15 : J.o.wa, 'staff', .85, '#d8a0ff'); if (J.P.s === 'cast') { const u = J.P.i; for (let i = 0; i < 4; i++) f.px(J.hf[0] + 3 + cos(i * 1.7 + u) * 5, J.hf[1] - 7 + sin(i * 1.7 + u * 1.3) * 4, C); } }
  };
}
function drawSpider(f, P) {
  const [A, B, C] = EP('venom_spider', ['#4e7d2a', '#243d10', '#c6ff6b']), s = P.s, u = P.u, wk = s === 'walk', at = AC(P), rear = s === 'attack' ? [.3, .8, 1, .7, .2][P.i] : s === 'cast' ? [.6, 1, 1, .5][P.i] : 0, LG = '#1a2a10';
  const bx = at > 0 ? at * 3 : 0, by = -5.2 + (wk ? -abs(sin(TAU * u * 2)) * .8 : 0) + (s === 'idle' ? -BR(P) * .4 : 0);
  const leg = (i, near) => {
    const x0 = bx + 2.5 - i * 2.1, spread = [8, 5.6, -5, -8.4][i] * (near ? 1 : .9), ph = (i + (near ? 0 : 1)) % 2 ? .5 : 0;
    let fx = x0 + spread, fy = near ? -.5 : -1.8, kx = x0 + spread * .5, ky = by - 6 - (near ? 0 : .8);
    if (wk) { const v = (u + ph) % 1; if (v < .5) fx += 2 - 4 * v / .5; else { fx += -2 + 4 * (v - .5) / .5; fy -= 2.6 * sin(PI * (v - .5) / .5); ky -= 1.2 * sin(PI * (v - .5) / .5); } }
    if (i === 0) { fx += rear * 3; fy -= rear * 8; ky -= rear * 3; kx += rear * 1.5; } if (i === 1) { fy -= rear * 4; ky -= rear * 1.5; }
    const dk = near ? 0 : .35; f.bone(x0, by - 1, kx, ky, .8, RP(LG, dk), true); f.bone(kx, ky, fx, fy, .7, RP(LG, dk), true); f.px(kx, ky - 1, RP(A, dk)[3]); f.px(fx, fy, RP(A, dk)[2]);
  };
  for (let i = 0; i < 4; i++) leg(i, false);
  const ax = bx - 5.8 - (rear > .5 ? 1 : 0), ay = by - 1.6 - rear * 2.4;
  f.ell(ax, ay + .4, 5.8, 5.2, RP('#3a6a22'), true); f.ell(ax - .8, ay - .4, 4.4, 4, A, false); f.ell(ax - 1.8, ay - 1.8, 2, 1.3, RP(A), false);
  f.rect(round(ax - 1), round(ay - 1), 2, 1, C); f.rect(round(ax - 2), round(ay), 4, 1, C); f.rect(round(ax - 1), round(ay + 1), 2, 1, C); f.px(ax - 1, ay + 2, RP(C)[2]); f.px(ax, ay + 2, RP(C)[2]);
  f.bone(bx - 1.2, by, ax + 2.4, ay, 1.2, RP(B), true); f.ell(bx + 2.8, by - .6 - rear * 1.4, 3.3, 3, RP('#5f9a34'), true);
  const hx = bx + 5.6, hy = by - 1.2 - rear * 1.6; f.ell(hx, hy, 2.4, 2.2, RP('#5f9a34'), true);
  for (let i = 0; i < 3; i++) eye(f, hx + .4 + i * .9, hy - 1.2 + (i === 1 ? -.6 : 0), '#ff3a3a', 1); f.px(hx + .6, hy - .2, '#ff9a8a');
  const o = s === 'attack' && at > 0 ? 1 : 0; f.bone(hx + 1.2, hy + .8, hx + 1.8 + o, hy + 3.4 + o, .6, '#f0e8d0', true); f.bone(hx + 2.8, hy + .6, hx + 2.6 + o, hy + 3.4 + o, .6, '#f0e8d0', true);
  for (let i = 0; i < 4; i++) leg(i, true);
  if (s === 'cast') { const t = P.i; f.px(hx + 4 + t * 2.5, hy + 3 - t * .6, C); f.px(hx + 5 + t * 2.5, hy + 3 - t * .6, RP(C)[2]); f.px(hx + 4 + t * 2.5, hy + 4 - t * .6, C); }
}
function styleBrute() {
  const [A, B, C] = EP('flame_brute', ['#d35400', '#6e2c00', '#f9e79f']);
  return {
    v: { hd: 'horned', hc: '#34190f', horn: '#d9cdb0', eye: C, chest2: 1, belt: A, buckle: C, paul: '#4a2616', chest: A }, post(f, J) { flame(f, round(J.hR[0]), round(J.hR[1] - 2), 4, J.P.u, [RP(A)[2], RP(C)[3], RP(C)[4]], 4); flame(f, round(J.hL[0]), round(J.hL[1] - 2), 4, J.P.u + .3, [RP(A)[2], RP(C)[3], RP(C)[4]], 2); }, sc: 1.38, atk: 'slam', tw: 1.38, th: 1.05, hr: .78, hdy: 2, hdx: .8, lean0: 1.5, skin: '#2e1810', legs: '#241410', boots: '#1a0e0a', arm: '#3a1e12', arm2: '#4a2616', glove: '#e66a1a', torso: '#34190f', ar: 1.9, lr: 2, al: 1.05,
    pose(o, P, k) { if (P.s === 'idle') { o.hF[1] += 1; o.hB[1] += 1; } },
    back(f, J) { for (let i = 0; i < 5; i++) flame(f, round(J.shbX - 3 + i * 1.5), round(J.shY - 1 - (i === 2 ? 3 : i % 2)), 4 + (i === 2 ? 2 : 0), J.P.u + i * .21, [RP(A)[1], RP(A)[2], RP(C)[3], RP(C)[4]], i); },
    torsoDeco(f, J) {
      const fl = hash(J.P.i, J.P.s.length, 3) > .5 ? C : '#ffc04a', cx = J.shX, cy = J.shY + 3.2;
      f.ell(cx + .5, cy + 1.5, 3.3, 3.4, '#3a1a0c', false); f.ell(cx + .5, cy + 1.5, 2.3, 2.4, RP(A), false); f.ell(cx + .5, cy + 1.2, 1.1, 1.2, fl, false);
      for (const [x1, y1, x2, y2] of [[-4.5, -1, -2.5, 2], [4.5, -1, 2.6, 2], [-3.4, 5.4, -2, 4], [-1, 7.4, 0, 6]]) f.line(cx + x1, cy + y1, cx + x2, cy + y2, J.P.i % 2 ? A : RP(A)[3]); belt(f, J, A, C);
      f.rect(round(J.hipX - 3), round(J.hipY + 1), 6, 5, '#3a2014'); f.rect(round(J.hipX - 1), round(J.hipY + 2), 2, 3, RP(A)[2]);
    },
    head(f, J) { const hx = J.hcx, hy = J.hcy, hr = J.hr; f.bone(hx - 2, hy - hr + 1.4, hx - 5.4, hy - hr - .4, 1.4, '#d9cdb0', true); f.bone(hx - 5.4, hy - hr - .4, hx - 6.6, hy - hr - 4.6, 1, '#e8dcc0', true); f.bone(hx + 3, hy - hr + 1.4, hx + 6.2, hy - hr - 0, 1.3, '#cfc2a0', true); f.bone(hx + 6.2, hy - hr - 0, hx + 6.8, hy - hr - 4, .9, '#e0d4b4', true); f.ell(hx, hy, hr * 1.1, hr, '#34190f', true); f.box(hx - 1, hy + 1.4, 5.5, 2.4, '#2a140c', true, .8); f.rect(round(hx + 1), round(hy + 2.4), 4, 1, A); eye(f, hx + 2, hy - 1, C, 1.4); eye(f, hx + 4, hy - 1, C, 1.4); f.rect(round(hx + 1), round(hy - 2), 4, 1, '#14090a'); },
    front(f, J) { shoulder(f, J.shX + .6, J.shY + 1.4, RP('#4a2616'), 1.3, 3.4, 2.8); f.px(J.shX - 1, J.shY - 1.4, C); f.px(J.shX + 3, J.shY - 2.2, '#d9cdb0'); f.px(J.shX + 3.4, J.shY - 3.6, '#d9cdb0'); flame(f, round(J.hf[0] + 1), round(J.hf[1] - 2), 4, J.P.u + .3, [RP(A)[2], RP(C)[3], RP(C)[4]], 4); flame(f, round(J.hb[0]), round(J.hb[1] - 2), 3, J.P.u, [RP(A)[1], RP(C)[3]], 2); }
  };
}
const EN = (k, cell, o) => def(k, cell, Object.assign({ sh: [5, 1.8] }, o));
EN('ash_imp', [28, 28], { H: 15, sh: [4, 1.5], alias: { dodge: 'idle' }, draw: (f, P) => rig(f, P, styleImp()) });
EN('bone_archer', [28, 28], { H: 18, death: 'pile', sh: [5, 1.8], alias: { dodge: 'idle', cast: 'attack' }, draw: (f, P) => rig(f, P, styleArcher2()) });
EN('cinder_hound', [28, 28], { H: 13, sh: [8, 2], alias: { dodge: 'idle', cast: 'attack' }, draw: drawHound });
EN('mire_ogre', [40, 40], { H: 29, sh: [9, 2.8], alias: { dodge: 'idle', cast: 'attack' }, draw: (f, P) => rig(f, P, styleOgre()) });
EN('frost_wraith', [28, 28], { H: 22, death: 'fade', fly: 7, sh: [4, 1.4], shy: 2, fps: { idle: 6, walk: 8 }, alias: { dodge: 'idle' }, draw: drawWraith });
EN('bone_knight', [40, 40], { H: 29, death: 'pile', sh: [8, 2.6], alias: { dodge: 'idle', cast: 'attack' }, draw: (f, P) => rig(f, P, styleKnight()) });
EN('spark_bat', [28, 28], { H: 14, death: 'drop', fly: 8, sh: [3.5, 1.3], shy: 2, fps: { idle: 9, walk: 12 }, alias: { dodge: 'idle' }, draw: drawBat });
EN('dark_cultist', [28, 28], { H: 19, sh: [5, 1.8], alias: { dodge: 'idle' }, draw: (f, P) => rig(f, P, styleCultist()) });
EN('venom_spider', [28, 28], { H: 12, sh: [8, 1.9], alias: { dodge: 'idle' }, draw: drawSpider });
EN('flame_brute', [40, 40], { H: 31, sh: [10, 3], alias: { dodge: 'idle', cast: 'attack' }, draw: (f, P) => rig(f, P, styleBrute()) });


/* =========================== bosses =========================== */
function bigFlame(f, x, y, h, w, u, seed, A, C) { // layered teardrop flame
  const sw = sin(u * TAU + seed) * w * .5;
  f.poly([x - w, y, x - w * .6, y - h * .5, x + sw, y - h, x + w * .5 + sw * .3, y - h * .55, x + w, y], RP(A), true);
  f.poly([x - w * .6, y, x - w * .3, y - h * .4, x + sw * .6, y - h * .72, x + w * .4, y - h * .35, x + w * .6, y], RP(C, .25), false);
  f.poly([x - w * .3, y, x + sw * .3, y - h * .45, x + w * .3, y], RP(C), false);
}
function spike(f, x, y, dx, dy, w, rp) { f.poly([x - dy * w / (abs(dx) + abs(dy) || 1), y + dx * w / (abs(dx) + abs(dy) || 1), x + dx, y + dy, x + dy * w / (abs(dx) + abs(dy) || 1), y - dx * w / (abs(dx) + abs(dy) || 1)], rp, true); }
function styleTitan() {
  const [A, B, C] = BP('wrath_titan', ['#8b1a1a', '#3b0a0a', '#ff9d2e']), k = 2.85, plate = '#2c2630', pulse = P => P.s === 'cast' ? [.5, .8, 1, .8][P.i] : P.s === 'attack' ? .6 : .35 + .25 * sin(P.u * TAU);
  return {
    v: { hd: 'horned', hc: '#5a1812', horn: '#d8ccb0', eye: C, belt: '#1a0a0a', buckle: C, paul: plate, chest2: 1 }, pre(f, J) { for (let i = 0; i < 5; i++) bigFlame(f, -11 + i * 5.5, J.shY - 4 - (i === 2 ? 3 : i % 2 * 2), 14 + (i === 2 ? 5 : 0), 4.5, J.P.u + i * .13, i, A, C); }, deco(f, J, back) { if (back) { for (let i = 0; i < 4; i++) spike(f, -6 + i * 4, J.shY + 3 + i % 2 * 5, 0, -4, 2, plate); return; } const cy = J.shY + 11, p = pulse(J.P); f.ell(0, cy, 7.5, 8, '#1a0a0a', true); f.ell(0, cy, 5.8 + p * 1.4, 6.4 + p * 1.4, RP(A), false); f.ell(0, cy, 3.8 + p * 1.2, 4.4 + p * 1.2, RP(C, .2), false); f.ell(0, cy - .6, 2 + p, 2.6 + p, '#fff2c0', false); for (const [x1, y1, x2, y2] of [[-10, -3, -5, 3], [10, -3, 5, 3], [-8, 12, -4, 8], [8, 11, 4, 7]]) f.line(x1, cy + y1, x2, cy + y2, J.P.i % 2 ? A : RP(C)[2]); }, sc: k, atk: 'slam', tw: 1.6, th: 1.12, hr: .85, hdy: 3, hdx: 2.5, lean0: 1.3, skin: '#5a1812', legs: '#3a1210', boots: '#1c0a0c', arm: '#5a1812', arm2: plate, glove: '#5a1812', torso: '#3e1411', ar: 1.8, lr: 1.9,
    pose(o, P, kk) { if (P.s === 'cast') { o.hF = [[3, -7, -13, -9][P.i] * kk * .7, [-3, -14, -16, -12][P.i] * kk * .7]; o.hB = [[-2, 0, -4, -3][P.i] * kk * .7, [-2, -13, -17, -11][P.i] * kk * .7]; } },
    back(f, J) { for (let i = 0; i < 5; i++) bigFlame(f, J.hcx - 12 + i * 5.5, J.shY - 4 - (i === 2 ? 3 : i % 2 * 2), 14 + (i === 2 ? 5 : 0) + hash(i, J.P.i, 1) * 4, 4.5, J.P.u + i * .13, i, A, C); },
    mid(f, J) { const x = J.shbX - 2, y = J.shY + 3; f.ell(x, y, 8, 6.5, plate, true); for (let i = 0; i < 3; i++) spike(f, x - 5 + i * 5, y - 5, -2 + i * 2, -7 - (i === 1 ? 3 : 0), 3, plate); },
    torsoDeco(f, J) {
      const cx = J.shX + 1, cy = J.shY + 11, p = pulse(J.P), kk = k;
      f.poly([J.shX - 12, J.shY + 3, J.shX + 12, J.shY + 3, J.shX + 9, J.hipY - 8, J.shX - 9, J.hipY - 8], RP('#3a1a18'), false);
      for (const [x1, y1, x2, y2] of [[-10, -3, -5, 3], [10, -3, 5, 3], [-8, 12, -4, 8], [8, 11, 4, 7], [-11, 5, -8, 8], [11, 5, 8, 8], [0, 22, 0, 15]]) f.line(cx + x1, cy + y1, cx + x2, cy + y2, J.P.i % 2 ? A : RP(C)[2]);
      f.ell(cx, cy, 7.5, 8, '#1a0a0a', true); f.ell(cx, cy, 5.8 + p * 1.4, 6.4 + p * 1.4, RP(A), false); f.ell(cx, cy, 3.8 + p * 1.2, 4.4 + p * 1.2, RP(C, .2), false); f.ell(cx - .4, cy - .6, 2 + p, 2.6 + p, '#fff2c0', false);
      f.rect(round(J.shX - 9), round(J.hipY - 9), 18, 3, '#1a0a0a'); for (let i = 0; i < 6; i++) { f.rect(round(J.shX - 8 + i * 3), round(J.hipY - 8.4), 2, 2, '#e8dcc8'); f.px(J.shX - 8 + i * 3, J.hipY - 8, '#1a0a0a'); }
      f.rect(round(J.shX - 3), round(J.hipY - 5), 8, 14, RP(plate)); for (let i = 0; i < 3; i++) f.rect(round(J.shX - 3), round(J.hipY - 5 + i * 5), 8, 1, RP(plate)[0]);
    },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr, hb = RP('#6a1a14');
      f.bone(hx - 3, hy - hr + 3, hx - 12, hy - hr - 4, 2.6, '#d8ccb0', true); f.bone(hx - 12, hy - hr - 4, hx - 10, hy - hr - 14, 1.8, '#e8dcc0', true); f.bone(hx + 4, hy - hr + 3, hx + 11, hy - hr - 3, 2.4, '#cfc2a0', true); f.bone(hx + 11, hy - hr - 3, hx + 13, hy - hr - 12, 1.6, '#e0d4b4', true);
      f.ell(hx, hy, hr * 1.1, hr, '#5a1812', true); f.box(hx - 3, hy + 3, 12, 6, '#4a120e', true, 1.5); f.rect(round(hx - 1), round(hy + 5), 10, 1, '#1a0606'); for (let i = 0; i < 5; i++) { f.rect(round(hx + i * 2 - 1), round(hy + 4), 1, 2, '#f0e6cc'); f.px(hx + i * 2 - 1, hy + 7, '#f0e6cc'); }
      f.poly([hx - 2, hy - 2, hx + 11, hy - 1, hx + 11, hy + 1, hx - 2, hy], '#1a0606', true); f.rect(round(hx + 2), round(hy - .4), 3, 2, '#fff2c0'); f.rect(round(hx + 7), round(hy - .4), 3, 2, '#fff2c0'); f.rect(round(hx + 1), round(hy), 5, 1, C); f.rect(round(hx + 6), round(hy), 5, 1, C);
    },
    handF(f, J) { const x = J.armF[2] + 1, y = J.armF[3] + 1; f.ell(x, y, 6, 5.4, '#4a1612', true); f.line(x - 3, y - 2, x, y + 1, C); f.line(x + 1, y - 3, x + 2, y + 2, A); for (let i = 0; i < 3; i++) f.rect(round(x - 3 + i * 3), round(y + 4), 2, 2, '#1a0a0a'); bigFlame(f, x + 2, y - 4, 9, 3, J.P.u, 2, A, C); },
    handB(f, J) { const x = J.armB[2], y = J.armB[3] + 1; f.ell(x, y, 5.6, 5, RP('#4a1612', .3), true); f.line(x - 2, y - 2, x + 1, y + 1, RP(A)[1]); },
    front(f, J) { const x = J.shX + 1, y = J.shY + 3; f.ell(x, y, 9.5, 7.4, plate, true); f.ell(x - 1.5, y - 1.5, 5, 3.8, RP(plate), false); for (let i = 0; i < 4; i++) spike(f, x - 7 + i * 4.6, y - 6, -1 + i * .9, -8 - (i % 2) * 3, 3, plate); f.line(x - 5, y + 2, x + 6, y + 3, RP(C)[2]); f.line(x + 4, y - 2, x + 7, y + 3, C); }
  };
}
function styleArchon() {
  const [A, B, C] = BP('pride_archon', ['#d4af37', '#7a5c00', '#ffffff']), k = 2.9, cloth = '#f0e8d4', gold = A;
  return {
    v: { hd: 'greathelm', hc: gold, eye: '#ffffff', wings: [cloth, gold, 40], belt: '#7a5c00', chest: gold, paul: gold, halo: 1 }, post(f, J) { held(f, J.hR[0] + 1, J.hR[1], -PI / 2 + .1, 'staff', 2.0, '#9ae6ff'); }, sc: k, atk: 'stab', robe: cloth, hem: 5.8, tw: 1.1, th: 1.15, hr: .72, hdy: 3, hdx: 1, skin: gold, torso: gold, boots: gold, arm: gold, arm2: '#fff6dc', glove: '#fff6dc', ar: 1.5, lr: 1.7,
    pose(o, P, kk) { if (P.s === 'cast') { o.hF = [[4, 7, 9, 7][P.i] * kk * .8, [-1, -8, -13, -9][P.i] * kk * .8]; o.hB = [[0, 2, 4, 3][P.i] * kk * .8, [2, -6, -12, -8][P.i] * kk * .8]; } },
    back(f, J) {
      const u = J.P.s === 'cast' ? .2 : sin(J.P.u * TAU) * .4, x = J.shbX - 3, y = J.shY + 2;
      for (const [dk, sx, sy, sc2] of [[.4, -3, -2, .85], [0, 0, 0, 1]]) for (let t = 0; t < 4; t++) { const L = (46 - t * 7) * sc2, an = -2.35 + t * .22 - u * .5 + (dk ? .1 : 0); const tx = x + sx + cos(an) * L * .9, ty = y + sy + sin(an) * L * (1 - t * .05); f.poly([x + sx - 2, y + sy - t * 3, tx, ty, x + sx + cos(an + .2) * L * .72 - 4, y + sy + sin(an + .45) * L * .6 + 14 - t * 3, x + sx + 2, y + sy + 7 - t * 2], RP(t % 2 ? gold : cloth, dk), true); }
    },
    torsoDeco(f, J) {
      const cx = J.shX + 1, cy = J.shY + 10; f.poly([J.shX - 10, J.shY + 2, J.shX + 10, J.shY + 2, J.shX + 8, J.hipY - 2, J.shX - 8, J.hipY - 2], gold, true); f.line(J.shX - 8, J.shY + 3, J.shX + 7, J.shY + 3, RP(gold)[4]);
      f.poly([cx, cy - 6, cx + 4, cy, cx, cy + 6, cx - 4, cy], '#7ad0ff', true); f.poly([cx, cy - 3, cx + 1.8, cy, cx, cy + 3, cx - 1.8, cy], '#ffffff', false);
      f.rect(round(J.shX - 8), round(J.hipY - 4), 16, 3, '#7a5c00'); for (let i = 0; i < 5; i++) f.rect(round(J.shX - 7 + i * 3.4), round(J.hipY - 3.4), 2, 2, RP(gold)[4]);
      f.poly([J.hipX - 5, J.hipY - 2, J.hipX + 5, J.hipY - 2, J.hipX + 7, -4, J.hipX, 0 + 1, J.hipX - 7, -4], RP('#ffffff', .1), false); f.line(J.hipX, J.hipY - 2, J.hipX, -2, gold); f.line(J.hipX - 6, -5, J.hipX + 6, -5, gold);
    },
    mid(f, J) { f.ell(J.shbX - 1, J.shY + 3, 7.5, 5.8, RP(gold, .3), true); },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr, u = J.P.u * TAU;
      for (let a = 0; a < 40; a++) { const an = a / 40 * TAU, x = hx - 3 + cos(an) * 12, y = hy - hr - 7 + sin(an) * 3.2; f.px(x, y, sin(an) > 0 ? '#fff3a0' : C); if (a % 2) f.px(x, y + 1, A); }
      for (let i = 0; i < 5; i++) spike(f, hx - 4 + i * 3.4, hy - hr + 1.5, -1 + i * .5, -5 - (i === 2 ? 4 : i % 2 ? 0 : 2), 2, gold);
      f.ell(hx, hy, hr * 1.1, hr * 1.05, gold, true); f.rect(round(hx - 1), round(hy - 2), 11, 2, '#10080a'); f.rect(round(hx + 2), round(hy - 1.6), 8, 1, '#ffffff'); f.rect(round(hx + 3), round(hy - 2), 4, 3, '#ffffff'); f.line(hx + 4, hy, hx + 4, hy + 9, RP(gold)[1]); f.line(hx - 4, hy + 1, hx - 4, hy + 8, RP(gold)[3]);
    },
    front(f, J) { shoulder(f, J.shX + 1, J.shY + 3, RP(gold), k * .95, 4.2, 3); for (let i = 0; i < 3; i++) spike(f, J.shX - 7 + i * 5, J.shY - 1, -.5 + i * .4, -7, 2.4, gold); held(f, J.hf[0] + 1, J.hf[1], J.P.s === 'cast' ? -PI / 2 : J.P.s === 'attack' ? J.o.wa * .35 - 1.2 : -PI / 2 + .12, 'staff', 2.0, '#9ae6ff'); }
  };
}
def('wrath_titan', [96, 96], { H: 76, death: 'crumble', sh: [26, 6], alias: { dodge: 'idle' }, fps: { idle: 3, walk: 6 }, draw: (f, P) => rig(f, P, styleTitan()) });
def('pride_archon', [96, 96], { H: 70, death: 'crumble', sh: [22, 5], shy: 2, fly: 5, lift: P => 5 + (P.s === 'idle' || P.s === 'walk' ? sin(P.u * TAU) * 1.8 : 0), fps: { idle: 3, walk: 6 }, alias: { dodge: 'idle' }, draw: (f, P) => rig(f, P, styleArchon()) });


/* ---- sin bosses (custom 96x96 designs) ---- */
function styleSiren() {
  const [A, B, C] = BP('lust_siren', ['#c2185b', '#4a0a2a', '#ff8fb8']), k = 2.6;
  return {
    v: { hd: 'horned', hc: '#eab4bc', horn: '#2a0a14', eye: C, hair: '#6a0f3a', wings: ['#8a1250', C, 44], tail: '#7a1248', tail2: C, chest: C, belt: '#e8c060' }, sc: k, robe: '#5a0f3a', hem: 5, tw: 1.0, th: 1.1, hr: .8, hdy: 2, hdx: 1, skin: '#eab4bc', torso: '#7a1248', arm: '#eab4bc', arm2: A, glove: '#eab4bc', ar: 1.15, atk: 'slash',
    pose(o, P, kk) { if (P.s === 'cast') { o.hF = [[3, 6, 8, 6][P.i] * kk * .8, [0, -9, -12, -8][P.i] * kk * .8]; o.hB = [[-1, 2, 4, 2][P.i] * kk * .8, [0, -8, -11, -7][P.i] * kk * .8]; } },
    back(f, J) {
      const fl = J.P.s === 'attack' ? [.3, 1, -.4, .2, .6][J.P.i] : sin(J.P.u * TAU), x = J.shbX - 1, y = J.shY + 2;
      batWing(f, x, y + 2, .5 + fl * .55, 40, '#4a0a2a', C, .35); batWing(f, x + 2, y, .75 + fl * .55, 46, '#8a1250', C, 0);
      const t = sin(J.P.u * TAU + 1) * 4; f.bone(J.hipX - 4, J.hipY + 6, J.hipX - 16, J.hipY + 12 + t * .3, 1.8, B, true); f.bone(J.hipX - 16, J.hipY + 12 + t * .3, J.hipX - 26, J.hipY + 4 + t, 1.4, A, true); f.poly([J.hipX - 27, J.hipY + 3 + t, J.hipX - 32, J.hipY - 1 + t, J.hipX - 26, J.hipY - 3 + t], C, true);
    },
    torsoDeco(f, J) { const cx = J.shX + 1, y = J.shY; for (let i = 0; i < 5; i++) f.line(cx - 6 + (i % 2), y + 4 + i * 2.6, cx + 6, y + 4 + i * 2.6, i % 2 ? C : RP(A)[3]); f.poly([cx, y + 6, cx + 3, y + 10, cx, y + 14, cx - 3, y + 10], C, true); belt(f, J, '#e8c060', C); f.line(J.hipX - 3, J.hipY + 2, J.hipX - 5, -3, C); },
    head(f, J) {
      const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2) * 2;
      f.poly([hx - 4, hy - hr, hx + 2, hy - hr - 1, hx - 8 - w, hy + 8, hx - 14 - w * 2, hy + 22, hx - 6, hy + 20, hx - 2, hy + 6], '#6a0f3a', true);
      f.bone(hx - 3, hy - hr + 2, hx - 9, hy - hr - 4, 1.8, '#2a0a14', true); f.bone(hx - 9, hy - hr - 4, hx - 5, hy - hr - 10, 1.3, '#4a1a2a', true); f.bone(hx + 3, hy - hr + 2, hx + 7, hy - hr - 4, 1.7, '#2a0a14', true); f.bone(hx + 7, hy - hr - 4, hx + 4, hy - hr - 10, 1.2, '#4a1a2a', true);
      f.ell(hx, hy, hr, hr * 1.05, '#eab4bc', true);
      f.fill(hx - hr - 1, hy - hr - 1, hx + hr + 1, hy + 1, (x, y) => { const nx = (x - hx) / (hr + .5), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return q <= 1 && (y < hy - 2.2 || x < hx - 2) ? lit(nx, ny, sqrt(1 - q)) : null; }, '#7a1248', true);
      f.rect(round(hx + 2), round(hy - 1), 4, 1, '#2a0a14'); eye(f, hx + 3, hy, C, 1.6); f.rect(round(hx + 2), round(hy + 3), 3, 1, A);
      for (let i = 0; i < 3; i++) f.px(hx - 4 + i * 3, hy - hr - 5 - (i === 1 ? 2 : 0), '#e8c060');
    },
    front(f, J) { if (J.P.s === 'cast') { const x = (J.hf[0] + J.hb[0]) / 2 + 5, y = (J.hf[1] + J.hb[1]) / 2 - 8, r = [3, 5, 8, 6][J.P.i]; f.poly([x, y - r, x + r, y - r * .3, x + r * .6, y + r * .8, x, y + r * 1.3, x - r * .6, y + r * .8, x - r, y - r * .3], C, true); f.px(x - 1, y - 1, '#fff'); } }
  };
}
function drawMirage(f, P) {
  const [A, B, C] = BP('envy_mirage', ['#2e7d32', '#0b2a10', '#9cff9c']), s = P.s, u = P.u * TAU, at = AC(P), bob = s === 'idle' || s === 'walk' ? sin(u) * 2 : 0, ly = -14 + bob, lx = at > 0 ? at * 7 : at * 3, cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : at > 0 ? at : 0;
  const body = (dx, dy, dk) => {
    const x = lx + dx, y = ly + dy, tw = i => sin(u + i * 1.3) * 2.2;
    f.poly([x - 13, y - 22, x + 11, y - 22, x + 16, y - 4, x + 12 + tw(0), y + 12, x + 7, y + 8, x + 3 + tw(1), y + 22, x - 2, y + 11, x - 8 + tw(2), y + 20, x - 11, y + 8, x - 18 + tw(3), y + 14, x - 17, y - 8], RP(A, dk), true);
    f.poly([x - 6, y - 8, x + 7, y - 8, x + 9, y + 6, x + 2 + tw(1), y + 15, x - 6, y + 8], RP(B, dk), false);
    const ar = (sx, sy, d2) => { const hx = sx + 14 + cast * 6, hy = sy + 8 - cast * 22 + sin(u + sx) * 1.5; f.bone(sx, sy, (sx + hx) / 2 + 2, (sy + hy) / 2 + 3, 2.2, RP(A, d2 + dk), true); f.bone((sx + hx) / 2 + 2, (sy + hy) / 2 + 3, hx, hy, 1.6, RP(C, d2 + dk * .5), true); for (let i = -1; i <= 1; i++) f.bone(hx, hy, hx + 5, hy + i * 2.4 - cast * 2, .6, RP(C, dk), true); };
    ar(x - 4, y - 14, .4); ar(x + 7, y - 13, 0);
    f.ell(x + 1, y - 26, 10, 10.5, RP(A, dk), true); f.ell(x + 5, y - 25, 6.4, 7.4, RP(B, dk), true);
    for (const [ex, ey] of [[2, -27], [6, -28], [9, -24], [4, -22], [7, -20]]) { eye(f, x + ex, y + ey, C, 2); }
    f.poly([x - 7, y - 32, x - 4, y - 41, x - 1, y - 33], RP(C, dk + .2), true); f.poly([x + 2, y - 34, x + 6, y - 43, x + 8, y - 33], RP(C, dk + .2), true);
  };
  body(-9, 3, .5); body(0, 0, 0);
  for (let i = 0; i < 11; i++) { const r = hash(i, P.i + (s === 'walk' ? 9 : 0), 12), bl = hash(i, P.i, 13) < .25; if (!bl) eye(f, lx + (hash(i, 1, 14) - .5) * 26, ly + (r - .5) * 40 - 4, C, 1.6); }
}
function drawMaw(f, P) {
  const [A, B, C] = BP('gluttony_maw', ['#6d4c1b', '#2a1a08', '#a0d95a']), s = P.s, u = P.u * TAU, at = AC(P), br = s === 'idle' ? sin(u) : 0, ex = s === 'walk' ? sin(u) * 2 : 0;
  const m = s === 'attack' ? [.25, .15, 1, .8, .4][P.i] : s === 'cast' ? [.4, .8, 1, .7][P.i] : .22 + br * .08 + (s === 'hurt' ? .5 : 0), lx = at > 0 ? at * 5 : at * 3, by = -29 + br * 1.2 + (s === 'walk' ? -abs(sin(u * 2)) * 2 : 0);
  for (const [lx0, ph] of [[-22, 0], [20, .5]]) { const lift = s === 'walk' ? max(0, sin(u + ph * TAU)) * 4 : 0; f.ell(lx0 + lx * .5, -5 - lift, 9, 6.5, RP('#3a2610'), true); for (let i = 0; i < 3; i++) f.rect(round(lx0 + lx * .5 + 3 + i * 2), round(-3 - lift), 1, 3, '#d8cdb0'); }
  f.ell(lx - 6, by, 33, 27, A, true); f.ell(lx - 8, by + 8, 25, 15, RP('#a6803c'), false); for (const [wx, wy] of [[-24, -10], [-14, -20], [-30, 4], [-3, -19], [-20, 12]]) { f.ell(lx + wx, by + wy, 2.2, 2, RP(C, .1), true); f.px(lx + wx - 1, by + wy - 1, RP(C)[4]); }
  const my = by + 2, mh = 5 + m * 15, mx = lx + 14;
  f.ell(mx, my, 20, mh, '#1a0608', true); f.ell(mx + 3, my + mh * .35, 13, mh * .55, '#6a1a2a', false); f.ell(mx + 2, my + mh * .45, 10, mh * .32 + 1, RP('#c04060'), false);
  f.poly([mx - 16, my - mh + 1, mx + 19, my - mh + 1, mx + 21, my - mh - 8, mx - 14, my - mh - 10], A, true);
  for (let i = 0; i < 7; i++) { const tx = mx - 15 + i * 5.4; f.poly([tx, my - mh + 1, tx + 4, my - mh + 1, tx + 2, my - mh + 8 + (i % 2) * 2], '#f0e8d0', true); f.poly([tx + 1, my + mh - 1, tx + 5, my + mh - 1, tx + 3, my + mh - 8 - (i % 2) * 2], '#e0d8c0', true); }
  f.ell(mx + 1, my + mh + 2, 19, 6, RP(A, .1), true); for (let i = 0; i < 3; i++) f.line(mx + 14 + i * 2, my + mh + 6, mx + 14 + i * 2, my + mh + 11 + (i * 5 + P.i * 3) % 6, C);
  f.ell(lx - 12, by - 22, 4.5, 3.8, '#1a1208', true); f.ell(lx + 1, by - 25, 4, 3.5, '#1a1208', true); eye(f, lx - 11, by - 22, C, 2); eye(f, lx + 2, by - 25, C, 2); f.rect(round(lx - 16), round(by - 25), 9, 1, B); f.rect(round(lx - 2), round(by - 28), 8, 1, B);
}
function drawHoarder(f, P) {
  const [A, B, C] = BP('greed_hoarder', ['#c9a227', '#4a3a0a', '#fff0a0']), s = P.s, u = P.u * TAU, at = AC(P), br = s === 'idle' ? sin(u) : 0, lx = at > 0 ? at * 5 : at * 2, fire = s === 'cast' ? [.3, .7, 1, .6][P.i] : s === 'attack' && at > 0 ? at : 0;
  f.ell(0, -8, 42, 11, RP('#a8861c'), true); for (let i = 0; i < 26; i++) { const x = (hash(i, 1, 7) - .5) * 70, y = -8 + (hash(i, 2, 7) - .5) * 14, r = 2.4 + hash(i, 3, 7); f.ell(x, y, r, r * .8, i % 3 ? RP(C, .2) : RP(A), true); f.px(x - 1, y - 1, '#fffbe0'); }
  const tl = sin(u + 1) * 2; f.bone(-18, -22, -34, -16 + tl, 7, A, true); f.bone(-34, -16 + tl, -44, -26 + tl, 4.5, B, true); f.poly([-46, -26 + tl, -52, -34 + tl, -44, -31 + tl], C, true);
  f.poly([-12, -34, -30, -64 - br, -34, -50, -26, -40, -22, -22], RP('#8a6a14'), true); f.line(-14, -35, -29, -62 - br, RP(C)[2]);
  f.ell(-6 + lx * .3, -26 + br, 20, 17, A, true); f.ell(-2 + lx * .3, -22, 12, 12, RP('#e0c860'), false); for (let i = 0; i < 4; i++) f.line(lx * .3 - 12, -34 + i * 5, lx * .3 + 8, -33 + i * 5, RP(B)[1]);
  f.ell(lx * .3 + 4, -24, 3, 3.6, RP(C), true);
  f.bone(lx * .3 + 5, -42 + br, lx * .6 + 16, -56 + br, 5.5, A, true); f.bone(lx * .3 + 8, -22, lx * .6 + 18, -12, 4, A, true); for (let i = 0; i < 3; i++) f.px(lx * .6 + 21 + i, -10 + (i % 2), '#fff0b0');
  const hx = lx + 20, hy = -62 + br - (at > 0 ? at * 3 : 0), op = fire * 6;
  f.bone(hx - 4, hy - 4, hx - 14, hy - 12, 2, B, true); f.bone(hx - 8, hy - 3, hx - 16, hy - 6, 1.6, B, true);
  f.bone(hx, hy + 2 + op, hx + 13, hy + 3 + op, 2.6, RP(B, .1), true); f.ell(hx, hy, 8, 7, A, true); f.bone(hx + 3, hy - 1, hx + 15, hy, 3.6, A, true); f.px(hx + 14, hy - 2, '#1a0a00'); f.px(hx + 14, hy - 1, '#1a0a00');
  if (fire) { for (let i = 0; i < 9; i++) { const r = hash(i, P.i, 4); f.ell(hx + 16 + i * 3.2, hy + 3 + op * .4 + (r - .5) * 6, 2 + i * .4, 1.6 + i * .3, RP(i % 2 ? C : '#ff9d2e'), false); } }
  f.rect(round(hx + 1), round(hy - 3), 5, 2, '#1a0a00'); eye(f, hx + 2, hy - 3, '#ff3030', 2); for (let i = 0; i < 4; i++) f.px(hx + 7 + i * 2, hy + 2 + op, '#fff8e0');
  f.ell(lx * .6 + 18, -11, 3, 3, RP(C), true);
  for (let i = 0; i < 5; i++) { const r = hash(i, P.i, 21); if (r > .45) { const x = (hash(i, 3, 22) - .5) * 80, y = -34 - r * 20; f.px(x, y, '#fff8c0'); f.px(x + 1, y, C); f.px(x, y - 1, C); } }
}
function drawWyrm(f, P) {
  const [A, B, C] = BP('sloth_wyrm', ['#4a6a8a', '#1a2a3a', '#c0e0ff']), s = P.s, u = P.u * TAU, at = AC(P), br = s === 'idle' ? sin(u) : 0, cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, rise = at > 0 ? at * 22 : cast * 18;
  const N = 15, pts = [];
  for (let i = 0; i <= N; i++) { const t = i / N, x = -44 + 78 * t, y = -6 - 30 * pow(sin(PI * min(1, t * 1.05)), 1.1) * (1 - .1 * t) - (t > .3 && t < .9 ? 6 * sin(PI * (t - .3) / .6) * 0 : 0) + (t > .8 ? -rise * (t - .8) / .2 : 0) + (s === 'walk' ? sin(u + t * 6) * 1.5 : 0), r = 3 + 9 * pow(sin(PI * min(1, t * .95 + .05)), .6) + br * .4 * sin(PI * t); pts.push([x, y, r]); }
  for (let i = 0; i < N; i++) { const a = pts[i], b = pts[i + 1]; f.bone(a[0], a[1], b[0], b[1], (a[2] + b[2]) / 2, i % 2 ? A : RP(A, .1), true); }
  for (let i = 1; i < N; i++) { const a = pts[i]; f.ell(a[0] + 1.5, a[1] + a[2] * .55, a[2] * .62, a[2] * .4, RP('#9ab8d0'), false); }
  for (let i = 1; i < N - 1; i++) { const a = pts[i]; spike(f, a[0], a[1] - a[2] + 1, 1, -4 - (i % 3) * 2, 2, i % 2 ? C : RP(C, .25)); }
  const h = pts[N], hx = h[0] + 4, hy = h[1] - 2;
  f.bone(hx - 4, hy - 3, hx - 12, hy - 11, 2.2, '#d8e8f4', true); f.bone(hx - 12, hy - 11, hx - 20, hy - 12, 1.4, '#e8f4ff', true); f.bone(hx - 1, hy - 4, hx - 5, hy - 13, 1.8, '#d8e8f4', true);
  f.ell(hx, hy, 11, 9, A, true); f.bone(hx + 4, hy + 2, hx + 17, hy + 4, 5.4, RP(A), true); f.ell(hx + 8, hy + 6, 9, 3, RP(B, .1), true); for (let i = 0; i < 4; i++) f.px(hx + 10 + i * 2, hy + 4, '#f4faff'); f.px(hx + 19, hy + 1, '#06101a'); f.px(hx + 19, hy + 2, '#06101a');
  const lid = s === 'idle' ? (P.i === 2 ? 1 : 0) : 0; f.ell(hx + 3, hy - 2.5, 3.4, 2.6, RP(C, .15), true); f.rect(round(hx), round(hy - 5), 7, 3 + lid, A); f.line(hx, hy - 2 + lid, hx + 6, hy - 2 + lid, '#06101a'); f.px(hx + 4, hy - 1 + lid, '#fff');
  if (cast || at > 0) for (let i = 0; i < 12; i++) { const r = hash(i, P.i, 3); f.px(hx + 20 + i * 2.4, hy + 5 + (r - .5) * i * 1.8, i % 2 ? C : '#ffffff'); if (i % 3 === 0) f.rect(round(hx + 20 + i * 2.4), round(hy + 4 + (r - .5) * i * 1.8), 2, 2, RP(C)[3]); }
  for (let i = 0; i < 3; i++) f.px(hx + 6 - i * 3, hy - 14 - (P.i + i) % 4 * 3, '#c0e0ff');
}
def('lust_siren', [96, 96], { H: 70, death: 'crumble', sh: [20, 4.5], shy: 2, fly: 4, lift: P => 4 + (P.s === 'idle' || P.s === 'walk' ? sin(P.u * TAU) * 2 : 0), fps: { idle: 3, walk: 6 }, alias: { dodge: 'idle' }, draw: (f, P) => rig(f, P, styleSiren()) });
def('envy_mirage', [96, 96], { H: 70, death: 'fade', rise: 24, fly: 8, sh: [18, 4], shy: 3, fps: { idle: 4, walk: 6 }, alias: { dodge: 'idle' }, draw: drawMirage });
def('gluttony_maw', [96, 96], { H: 60, death: 'crumble', sh: [34, 6], fps: { idle: 3, walk: 6 }, alias: { dodge: 'idle' }, draw: drawMaw });
def('greed_hoarder', [96, 96], { H: 70, death: 'crumble', sh: [36, 6], fps: { idle: 3, walk: 6 }, alias: { dodge: 'idle' }, draw: drawHoarder });
def('sloth_wyrm', [96, 96], { H: 55, death: 'crumble', sh: [34, 6], fps: { idle: 2, walk: 5 }, alias: { dodge: 'idle' }, draw: drawWyrm });

/* =========================== front / back views of non-humanoid creatures =========================== */
function drawHoundFB(f, P) {
  const [A, B, C] = EP('cinder_hound', ['#8e5a2b', '#4a2d12', '#ff8c42']), back = P.dir === 'u', s = P.s, u = P.u * TAU, wk = s === 'walk', at = AC(P);
  const by = -8.5 + (s === 'idle' ? -BR(P) * .5 : 0) + (wk ? -abs(sin(u * 2)) * 1.1 : 0) + (at < 0 ? -at * 1.3 : 0), fw = at > 0 ? at * 2.4 : 0, open = s === 'attack' ? [0, 0, 1, .7, .1][P.i] : s === 'cast' ? [0, .5, 1, .5][P.i] : 0;
  const lg = (x, l, dk) => { f.bone(x * .8, by + 2, x, -1.2 - l, 1.5, RP(A, dk), true); f.ell(x + (x > 0 ? .4 : -.4), -1 - l, 1.9, 1.1, RP(B, dk), true); };
  lg(-3.6, wk ? max(0, sin(u)) * 2.6 : 0, .3); lg(3.6, wk ? max(0, -sin(u)) * 2.6 : 0, 0);
  if (!back) {
    f.ell(-4.4, by + 1.4, 3, 4, RP(A, .25), true); f.ell(4.4, by + 1.4, 3, 4, RP(A, .25), true); f.ell(0, by, 5.4, 5.8, A, true); f.ell(0, by + 1.4, 3, 3.6, RP('#b88a58'), false);
    for (let i = 0; i < 5; i++) flame(f, -4 + i * 2, round(by - 5), 3 + (i === 2 ? 2 : 0), P.u + i * .2, [RP(C)[1], RP(C)[2], RP(C)[3], RP(C)[4]], i);
    const hy = by - 3.5 + fw;
    for (const sg of [-1, 1]) f.poly([sg * 1.5, hy - 2.4, sg * 4.6, hy - 6.6, sg * 4.8, hy - 1.2], RP(B), true);
    f.ell(0, hy, 4.2, 3.7, A, true); f.ell(0, hy + 1.6, 2.5, 2.1, RP('#b88a58'), true); f.rect(-1, round(hy + .8), 2, 1, '#120a0a'); eye(f, -2.8, hy - 1.4, C, 1.3); eye(f, 1.8, hy - 1.4, C, 1.3);
    if (open > .3) { f.rect(-2, round(hy + 2.4), 4, 1 + round(open * 2), '#4a0a0a'); f.px(-2, hy + 2.2, '#f4ecd8'); f.px(1, hy + 2.2, '#f4ecd8'); f.px(0, hy + 3.4, C); }
  } else {
    f.ell(0, by, 6.2, 5.6, A, true); f.ell(0, by + 1, 4, 3.4, RP(B), false); f.bone(0, by - 3, 0, by - 8 - 2, 1.3, A, true);
    for (let i = 0; i < 5; i++) flame(f, 0, round(by - 4 - i * 0), 1, 0, [C], i);
    const tl = sin(u + 1) * (wk ? 2 : 1); f.bone(0, by - 1, 1.5 + tl, by - 7, 1.1, A, true); f.bone(1.5 + tl, by - 7, 3 + tl * 1.4, by - 11, .9, B, true); flame(f, round(3 + tl * 1.4), round(by - 11), 4, P.u, [RP(C)[2], RP(C)[3], RP(C)[4]], 1);
    for (const sg of [-1, 1]) f.poly([sg * 1.5, by - 5.4, sg * 4.2, by - 9.5, sg * 4.4, by - 4.6], RP(B), true); f.ell(0, by - 6.4, 3.4, 2.3, RP(A, .1), true);
    for (let i = 0; i < 5; i++) flame(f, -3 + i * 1.5, round(by - 5.5 + abs(i - 2) * .6), 3 + (i === 2 ? 1 : 0), P.u + i * .2, [RP(C)[1], RP(C)[2], RP(C)[3]], i);
  }
}
function drawWraithFB(f, P) {
  const [A, B, C] = EP('frost_wraith', ['#85c1e9', '#2e86c1', '#ffffff']), back = P.dir === 'u', s = P.s, u = P.u * TAU, at = AC(P), hv = 7, rb = '#1d3a5e', rr = '#2f5f94';
  const ly = -hv + (s === 'idle' || s === 'walk' ? sin(u) * 1.2 : 0) + (at < 0 ? -at * 1.2 : 0), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : at > 0 ? at * .7 : 0, tw = i => sin(u + i * 1.5) * 1.6;
  const arm = sg => { const hx = sg * (back ? 6 : 6.5 - cast * 1.5), hy = ly - 1 + (back ? 4 : 3.4) - cast * 9; f.bone(sg * 3.6, ly - 4, sg * 5.4, (ly - 3 + hy) / 2 + 1, 1.2, RP(rb), true); f.bone(sg * 5.4, (ly - 3 + hy) / 2 + 1, hx, hy, .85, RP(A), true); for (let i = -1; i <= 1; i++) f.px(hx + i * 1.2, hy + 1.6, RP(A)[4]); };
  arm(-1); f.poly([-5.4, ly - 6, 5.4, ly - 6, 7, ly, 5 + tw(0), ly + 6, 2.6, ly + 4, .4 + tw(1), ly + 9, -1.4, ly + 4.6, -3.6 + tw(2), ly + 8, -5, ly + 3, -7.2 + tw(3), ly + 6, -7, ly - 2], rb, true); f.line(5, ly - 1, 4, ly + 4, RP(rr)[3]); f.line(-5, ly - 1, -4.6, ly + 4, RP(rr)[1]); arm(1);
  for (const sg of [-1, 1]) f.poly([sg * 3, ly - 6, sg * 7.4, ly - 9, sg * 5.2, ly - 4.6], RP(A), true);
  f.ell(0, ly - 9.6, 5, 5, rr, true);
  f.poly([-3.4, ly - 13, -2, ly - 18, -.6, ly - 13.4], RP(A), true); f.poly([-1, ly - 13.6, 0, ly - 17.5, 1.2, ly - 13.6], RP(C, .1), true); f.poly([.8, ly - 13.4, 2.4, ly - 18, 3.6, ly - 13], RP(A), true);
  if (!back) { f.ell(0, ly - 9, 3.4, 3.8, '#060c18', true); eye(f, -2.6, ly - 9.8, C, 1.6); eye(f, 1.2, ly - 9.8, C, 1.6); f.line(-1.5, ly - 6.8, 1.5, ly - 6.8, RP(B)[2]); }
  else { f.line(0, ly - 14, 0, ly - 5, RP(rr)[0]); f.poly([-2, ly - 5, 2, ly - 5, 0, ly - 2], RP(rr), true); }
  if (s === 'cast' && !back) { const r = [1.2, 2, 3, 3.2][P.i]; f.ell(0, ly - 18 - r, r, r, RP(A), true); f.px(0, ly - 18 - r, '#fff'); }
  for (let i = 0; i < 5; i++) f.px(-9 + hash(i, P.i, 9) * 18, ly - 12 + hash(i, P.i, 2) * 20, i % 2 ? '#ffffff' : A);
}
function drawBatFB(f, P) {
  const [A, B, C] = EP('spark_bat', ['#f4d03f', '#7d6608', '#fff']), back = P.dir === 'u', s = P.s, u = P.u * TAU, at = AC(P), hv = 8;
  const fl = s === 'idle' || s === 'walk' ? sin(u) : s === 'attack' ? [.5, 1, -.8, -.2, .6][P.i] : s === 'cast' ? [.2, 1, -.6, .8][P.i] : sin(u * 2) * .8, bob = s === 'idle' || s === 'walk' ? -fl * 1.5 : 0;
  const cy = -hv + bob + (at > .5 ? 2 : 0), w0 = .45 + fl * .75;
  wingPair(f, 2, cy - 1, w0, 12, '#6a550a', A, back ? 0 : .1);
  f.ell(0, cy + .6, 3.2, 4, A, true); if (!back) f.ell(0, cy + 1.6, 1.8, 2.4, RP(A), false); else f.line(0, cy - 2, 0, cy + 3, RP(B)[2]);
  f.bone(-1, cy + 3.6, -1, cy + 6, .6, B, true); f.bone(1, cy + 3.6, 1, cy + 6, .6, B, true);
  const hy = cy - 3.6 + (at > 0 ? at * 1.5 : 0); for (const sg of [-1, 1]) f.poly([sg * 1, hy - 1.4, sg * 2.8, hy - 6.2, sg * 3.6, hy - .6], RP(sg < 0 ? B : A), true);
  f.ell(0, hy, 3.3, 2.9, A, true);
  if (!back) { eye(f, -2.2, hy - .8, '#fff', 1.5); eye(f, .9, hy - .8, '#fff', 1.5); const op = s === 'attack' && at > 0 ? 2 : 0; if (op) f.rect(-1, round(hy + 1), 3, 2, '#5a0a0a'); f.px(-1, hy + 1.8 + op, '#fff'); f.px(1, hy + 1.8 + op, '#fff'); }
  const n = 7 + (s === 'attack' || s === 'cast' ? 5 : 0); for (let i = 0; i < n; i++) { const r = hash(i, P.i + (s === 'walk' ? 9 : 0), 5), r2 = hash(i, P.i, 6), x = (r - .5) * 25, y = cy + (r2 - .5) * 15; f.px(x, y, i % 3 ? '#ffffff' : A); if (i % 3 === 0) { f.px(x + 1, y + 1, A); f.px(x - 1, y + 1, B); } }
}
function drawSpiderFB(f, P) {
  const [A, B, C] = EP('venom_spider', ['#4e7d2a', '#243d10', '#c6ff6b']), back = P.dir === 'u', s = P.s, u = P.u, wk = s === 'walk', at = AC(P), rear = s === 'attack' ? [.3, .8, 1, .7, .2][P.i] : s === 'cast' ? [.6, 1, 1, .5][P.i] : 0, LG = '#1a2a10';
  const by = -5.2 + (wk ? -abs(sin(TAU * u * 2)) * .8 : 0) + (s === 'idle' ? -BR(P) * .4 : 0) + (at > 0 ? at * .8 : 0);
  const leg = (i, sg) => { const yb = by - 1 - i * .3, spread = [10.5, 11.5, 11, 9.5][i], ph = (i + (sg > 0 ? 0 : 1)) % 2 ? .5 : 0, kx = sg * (5 + i * .6), ky = by - 7.5 + i * .7; let fx = sg * (spread + 2), fy = -.5 - (i % 2) * .4; if (wk) { const v = (u + ph) % 1; if (v >= .5) fy -= 2.4 * sin(PI * (v - .5) / .5); } if (i === 0) { fy -= rear * 6; fx -= sg * rear * 4; }
    f.bone(sg * 2.5, yb, kx, ky, .8, RP(LG, back ? 0 : .1), true); f.bone(kx, ky, fx, fy, .7, RP(LG), true); f.px(kx, ky - 1, RP(A)[3]); f.px(fx, fy, RP(A)[2]); };
  for (let i = 0; i < 4; i++) { leg(i, -1); leg(i, 1); }
  if (back) {
    f.ell(0, by - 1.4, 5.8, 6, RP('#3a6a22'), true); f.ell(-.4, by - 2, 4.4, 4.7, A, false); f.ell(-1.6, by - 3.6, 2, 1.4, RP(A), false); f.rect(-1, round(by - 3.4), 2, 1, C); f.rect(-2, round(by - 2.4), 4, 1, C); f.rect(-1, round(by - 1.4), 2, 1, C); f.px(0, by - .4, RP(C)[2]); f.ell(0, by + 3.4, 3, 2, RP('#5f9a34'), true);
  } else {
    f.ell(0, by - 5.4 - rear * 2, 5, 4.2, RP('#3a6a22'), true); f.ell(0, by - 5.8 - rear * 2, 3.6, 3, A, false);
    f.ell(0, by - .6, 4.4, 3.8, RP('#5f9a34'), true); for (let i = 0; i < 3; i++) { eye(f, -2.6 + i * 1.6, by - 2 - (i === 1 ? .8 : 0), '#ff3a3a', 1); } eye(f, -3, by - .2, '#ff3a3a', 1); eye(f, 2, by - .2, '#ff3a3a', 1); const o = s === 'attack' && at > 0 ? 1 : 0;
    f.bone(-1.6, by + 1.6, -1.8, by + 4.4 + o, .6, '#f0e8d0', true); f.bone(1.6, by + 1.6, 1.8, by + 4.4 + o, .6, '#f0e8d0', true);
  }
}
function drawMirageFB(f, P) {
  const [A, B, C] = BP('envy_mirage', ['#2e7d32', '#0b2a10', '#9cff9c']), back = P.dir === 'u', s = P.s, u = P.u * TAU, at = AC(P), ly = -24 + (s === 'idle' || s === 'walk' ? sin(u) * 2 : 0), cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : at > 0 ? at : 0;
  const body = (dx, dy, dk) => {
    const x = dx, y = ly + dy, tw = i => sin(u + i * 1.3) * 2.2;
    f.poly([x - 14, y - 22, x + 14, y - 22, x + 18, y - 4, x + 14 + tw(0), y + 12, x + 8, y + 8, x + 3 + tw(1), y + 22, x - 2, y + 11, x - 9 + tw(2), y + 20, x - 12, y + 8, x - 19 + tw(3), y + 14, x - 18, y - 8], RP(A, dk), true); f.poly([x - 7, y - 8, x + 7, y - 8, x + 9, y + 6, x + 2 + tw(1), y + 15, x - 7, y + 8], RP(B, dk), false);
    for (const sg of [-1, 1]) { const hx = x + sg * (16 - cast * 2), hy = y + 5 - cast * 22; f.bone(x + sg * 12, y - 14, x + sg * 14, (y - 14 + hy) / 2, 2.2, RP(A, dk), true); f.bone(x + sg * 14, (y - 14 + hy) / 2, hx, hy, 1.6, RP(C, dk * .5), true); for (let i = -1; i <= 1; i++) f.bone(hx, hy, hx + i * 2, hy + 5, .6, RP(C, dk), true); }
    f.ell(x, y - 26, 11, 11, RP(A, dk), true); if (!back) f.ell(x, y - 25, 7.5, 8, RP(B, dk), true); else f.line(x, y - 37, x, y - 16, RP(B, dk)[0]);
    f.poly([x - 8, y - 32, x - 5, y - 42, x - 2, y - 33], RP(C, dk + .2), true); f.poly([x + 2, y - 34, x + 6, y - 43, x + 9, y - 33], RP(C, dk + .2), true);
  };
  body(-9, 3, .5); body(0, 0, 0);
  if (!back) for (let i = 0; i < 12; i++) { const r = hash(i, P.i + (s === 'walk' ? 9 : 0), 12); if (hash(i, P.i, 13) > .25) eye(f, (hash(i, 1, 14) - .5) * 20, ly - 36 + r * 50, C, 1.6); }
  else for (let i = 0; i < 4; i++) eye(f, (hash(i, 1, 14) - .5) * 20, ly - 12 + hash(i, P.i, 12) * 26, RP(C)[2], 1.2);
}
function drawMawFB(f, P) {
  const [A, B, C] = BP('gluttony_maw', ['#6d4c1b', '#2a1a08', '#a0d95a']), back = P.dir === 'u', s = P.s, u = P.u * TAU, at = AC(P), br = s === 'idle' ? sin(u) : 0;
  const m = s === 'attack' ? [.25, .15, 1, .8, .4][P.i] : s === 'cast' ? [.4, .8, 1, .7][P.i] : .25 + br * .08 + (s === 'hurt' ? .5 : 0), by = -29 + br * 1.2 + (s === 'walk' ? -abs(sin(u * 2)) * 2 : 0) + (at > 0 ? at * 3 : 0);
  for (const sg of [-1, 1]) { const lift = s === 'walk' ? max(0, sin(u + (sg > 0 ? PI : 0))) * 4 : 0; f.ell(sg * 22, -5 - lift, 9, 6.5, RP('#3a2610'), true); for (let i = 0; i < 3; i++) f.rect(round(sg * 22 - 3 + i * 3), round(-3 - lift), 1, 3, '#d8cdb0'); }
  f.ell(0, by, 33, 28, A, true);
  if (back) { f.ell(0, by + 6, 24, 16, RP('#a6803c'), false); for (const [wx, wy] of [[-20, -14], [-8, -22], [10, -18], [22, -8], [-24, 4], [4, -4], [16, 10], [-12, 8]]) { f.ell(wx, by + wy, 2.4, 2.2, RP(C, .1), true); f.px(wx - 1, by + wy - 1, RP(C)[4]); } f.line(0, by - 26, 0, by + 20, RP(A)[0]); f.bone(0, by + 24, 4, by + 30, 3, B, true); }
  else {
    const my = by + 4, mh = 7 + m * 13;
    f.ell(0, my, 22, mh, '#1a0608', true); f.ell(0, my + mh * .3, 16, mh * .6, '#6a1a2a', false); f.ell(0, my + mh * .4, 11, mh * .4 + 1, RP('#c04060'), false);
    for (let i = 0; i < 9; i++) { const tx = -20 + i * 4.8; f.poly([tx, my - mh * .6, tx + 4.4, my - mh * .6, tx + 2.2, my - mh * .6 + 7 + (i % 2) * 2], '#f0e8d0', true); f.poly([tx + 1, my + mh * .6, tx + 5, my + mh * .6, tx + 3, my + mh * .6 - 7 - (i % 2) * 2], '#e0d8c0', true); }
    for (let i = 0; i < 3; i++) f.line(-4 + i * 4, my + mh + 1, -4 + i * 4, my + mh + 6 + (i * 5 + P.i * 3) % 6, C);
  }
  for (const sg of [-1, 1]) { f.ell(sg * 13, by - 26, 4.5, 3.8, '#1a1208', true); if (!back) eye(f, sg * 13 - 1, by - 26, C, 2); }
}
function drawHoarderFB(f, P) {
  const [A, B, C] = BP('greed_hoarder', ['#c9a227', '#4a3a0a', '#fff0a0']), back = P.dir === 'u', s = P.s, u = P.u * TAU, at = AC(P), br = s === 'idle' ? sin(u) : 0, fire = s === 'cast' ? [.3, .7, 1, .6][P.i] : s === 'attack' && at > 0 ? at : 0;
  f.ell(0, -8, 42, 11, RP('#a8861c'), true);
  for (const sg of [-1, 1]) f.poly([sg * 12, -34, sg * (back ? 22 : 38), -66 - br - (back ? 0 : 6), sg * (back ? 30 : 44), -44, sg * 22, -30, sg * 14, -20], RP('#8a6a14'), true);
  if (back) { const tl = sin(u + 1) * 2; f.bone(0, -12, 18, -10 + tl, 6, A, true); f.bone(18, -10 + tl, 32, -18 + tl, 4, B, true); f.poly([32, -18 + tl, 40, -24 + tl, 34, -12 + tl], C, true); }
  f.ell(0, -26 + br, 19, 17, A, true); if (!back) { f.ell(0, -22, 11, 12, RP('#e0c860'), false); for (let i = 0; i < 4; i++) f.line(-9, -34 + i * 5, 9, -34 + i * 5, RP(B)[1]); f.ell(0, -26, 3, 3.6, RP(C), true); } else for (let i = 0; i < 5; i++) spike(f, 0, -42 + i * 6, 0, -5, 2.4, i % 2 ? A : B);
  for (const sg of [-1, 1]) { f.bone(sg * 15, -30, sg * 13, -14, 4.4, A, true); for (let i = 0; i < 3; i++) f.px(sg * 13 - 1 + i, -10, '#fff0b0'); }
  const hy = -60 + br - (at > 0 ? at * 3 : 0), op = fire * 5; f.bone(0, -42 + br, 0, hy + 4, 6, A, true);
  for (const sg of [-1, 1]) { f.bone(sg * 5, hy - 4, sg * 13, hy - 12, 2, B, true); f.bone(sg * 13, hy - 12, sg * 15, hy - 18, 1.4, B, true); }
  f.ell(0, hy, 9, 8, A, true);
  if (!back) { f.ell(0, hy + 4 + op * .4, 5.4, 4, RP(A, .1), true); f.rect(-1, round(hy + 3), 1, 1, '#1a0a00'); f.rect(1, round(hy + 3), 1, 1, '#1a0a00'); f.rect(-6, round(hy - 3), 4, 2, '#1a0a00'); f.rect(2, round(hy - 3), 4, 2, '#1a0a00'); eye(f, -5, hy - 3, '#ff3030', 2); eye(f, 3, hy - 3, '#ff3030', 2); for (let i = 0; i < 4; i++) f.px(-3 + i * 2, hy + 6 + op, '#fff8e0'); if (fire) f.ell(0, hy + 9 + op, 2 + fire * 3, 2 + fire * 3, RP('#ff9d2e'), false); }
  else for (let i = 0; i < 3; i++) spike(f, -3 + i * 3, hy - 6, 0, -4, 2, A);
  for (let i = 0; i < 26; i++) { const x = (hash(i, 1, 7) - .5) * 70, y = -8 + (hash(i, 2, 7) - .5) * 14, r = 2.4 + hash(i, 3, 7); f.ell(x, y, r, r * .8, i % 3 ? RP(C, .2) : RP(A), true); f.px(x - 1, y - 1, '#fffbe0'); }
}
function drawWyrmFB(f, P) {
  const [A, B, C] = BP('sloth_wyrm', ['#4a6a8a', '#1a2a3a', '#c0e0ff']), back = P.dir === 'u', s = P.s, u = P.u * TAU, at = AC(P), br = s === 'idle' ? sin(u) : 0, cast = s === 'cast' ? [.3, .7, 1, .6][P.i] : 0, rise = at > 0 ? at * 8 : cast * 7;
  f.ell(0, -8, 40, 9, A, true); f.ell(0, -5, 34, 5, RP('#9ab8d0'), false); f.ell(4, -22 + br, 30, 10, RP(A, .1), true); f.ell(4, -19 + br, 24, 5, RP('#9ab8d0'), false);
  for (let i = 0; i < 9; i++) spike(f, -32 + i * 8, -28 + abs(i - 4) * 1.2 + br, 0, -5 - (i % 3), 2, i % 2 ? C : RP(C, .25));
  const hy = -38 + br - rise; f.bone(0, -26, 0, hy + 4, 9, RP(A), true);
  for (const sg of [-1, 1]) { f.bone(sg * 7, hy - 4, sg * 14, hy - 11, 2.2, '#d8e8f4', true); f.bone(sg * 14, hy - 11, sg * 18, hy - 12, 1.4, '#e8f4ff', true); }
  f.ell(0, hy, 11, 9, A, true);
  if (!back) { f.ell(0, hy + 4, 7.5, 4.5, RP('#9ab8d0'), true); f.px(-2, hy + 3, '#06101a'); f.px(2, hy + 3, '#06101a'); for (const sg of [-1, 1]) { f.ell(sg * 5.5, hy - 2.5, 3, 2.4, RP(C, .15), true); f.rect(round(sg * 5.5 - 3), round(hy - 5), 6, 3, A); f.line(sg * 5.5 - 3, hy - 2, sg * 5.5 + 3, hy - 2, '#06101a'); } if (cast || at > 0) for (let i = 0; i < 10; i++) f.px((hash(i, P.i, 3) - .5) * 14, hy + 8 + i * 1.6, i % 2 ? C : '#fff'); }
  else for (let i = 0; i < 4; i++) spike(f, -6 + i * 4, hy - 7, 0, -5, 2, i % 2 ? C : A);
  for (let i = 0; i < 3; i++) f.px(-6 + i * 6, hy - 14 - (P.i + i) % 4 * 3, '#c0e0ff');
}
for (const [k, fn] of [['cinder_hound', drawHoundFB], ['frost_wraith', drawWraithFB], ['spark_bat', drawBatFB], ['venom_spider', drawSpiderFB], ['envy_mirage', drawMirageFB], ['gluttony_maw', drawMawFB], ['greed_hoarder', drawHoarderFB], ['sloth_wyrm', drawWyrmFB]]) DEFS[k].drawD = DEFS[k].drawU = fn;
/* enemy variants (data_enemies2: `base` + own `pal`): same animated rig, recoloured.
   mkRemap: colour transfer for the rig's hardcoded hexes: each is matched to the nearest base palette key (A/B/C) and moved the same way that key moves
   (hue/sat/lightness), so skin/robe/armour tones follow the variant. Greys (steel, bone) are tinted toward the variant body colour. */
function hsl(c) { const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = max(r, g, b), mn = min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d > 1e-6) { s = d / (1 - abs(2 * l - 1)); h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function unhsl(h, s, l) { h = ((h % 360) + 360) % 360; s = max(0, min(1, s)); l = max(0, min(1, l)); const c = (1 - abs(2 * l - 1)) * s, x = c * (1 - abs((h / 60) % 2 - 1)), m = l - c / 2; const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return '#' + [r + m, g + m, b + m].map(v => ('0' + round(max(0, min(1, v)) * 255).toString(16)).slice(-2)).join(''); }
const MAPD = .3;
function mkRemap(bp, np) {
  const K = bp.map(h => hsl(rgb(h))), N = np.map(h => hsl(rgb(h))), keep = new Set(np.map(h => h.toLowerCase())), memo = {}, bset = bp.map(h => h.toLowerCase());
  return h => {
    const hl = h.toLowerCase(); if (memo[hl] !== undefined) return memo[hl]; if (keep.has(hl)) return memo[hl] = h;
    const bi = bset.indexOf(hl); if (bi >= 0) return memo[hl] = np[bi];
    const c = hsl(rgb(h)); let bj = -1, bd = 1e9;
    for (let j = 0; j < 3; j++) { const k = K[j]; let dh = abs(c[0] - k[0]); dh = min(dh, 360 - dh); const w = min(c[1], k[1]); const d = dh / 180 * w * 2 + abs(c[1] - k[1]) * .8 + abs(c[2] - k[2]) * .9; if (d < bd) { bd = d; bj = j; } }
    let out = h;
    if (c[1] < .16) { if (c[2] > .06 && c[2] < .94) { const t = unhsl(N[0][0], N[0][1] * .55 + .1, c[2]); out = t; } }       // neutral greys / steel: tint to the body hue, keep lightness
    else if (bd < MAPD) { const k = K[bj], n = N[bj]; let dh = c[0] - k[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; out = unhsl(n[0] + dh * .4, c[1] * (n[1] / max(.08, k[1])) * .9 + (n[1] < .15 ? 0 : .05), c[2] * Math.pow(max(.05, n[2]) / max(.05, k[2]), .85)); }
    else if (c[2] < .5 && c[1] >= .16) { const n = N[0], k = K[0]; let dh = c[0] - k[0]; if (dh > 180) dh -= 360; if (dh < -180) dh += 360; out = unhsl(n[0] + dh * .25, c[1] * min(1.2, n[1] / max(.1, k[1])), c[2] * (.55 + .45 * n[2] / max(.1, k[2]) > 1.3 ? 1.3 : .55 + .45 * n[2] / max(.1, k[2]))); } // dark body materials (fur, leather, hide) follow the body colour
    return memo[hl] = out;
  };
}
(function () {
  const E = DATA().ENEMIES; if (!E) return;
  for (const id in E) {
    const e = E[id], B = e.base && DEFS[e.base]; if (!B || DEFS[id]) continue;
    const rm = mkRemap(DATA().ENEMIES[e.base].pal, e.pal);
    const wrap = fn => fn && ((f, P) => { const prev = PALOV, pr = RMAP; PALOV = [e.base, e.pal]; RMAP = rm; try { return fn(f, P); } finally { PALOV = prev; RMAP = pr; } });
    const o = {}; for (const k of ['cell', 'anchor', 'fps', 'sh', 'shy', 'death', 'fly', 'H', 'dodge', 'alias', 'deathPose', 'lift', 'rise']) if (B[k] !== undefined) o[k] = B[k];
    o.draw = wrap(B.draw); if (B.drawD) o.drawD = wrap(B.drawD); if (B.drawU) o.drawU = wrap(B.drawU);
    def(id, o.cell, o);
  }
})();
SP._x = { def, RP, eye, flame, hash, BR, AC, EP, DEFS, TAU, PI, batWing, spike, rig };
})();
