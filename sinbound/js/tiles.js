/* SINBOUND tiles: procedural pixel-art tileset + world objects + town buildings (baked lazily, cached).
   Public API: SB.Tiles.floor / floorShade / wall / hazard / door / obj / drawObj / objKeys / building / sheet.
   Deterministic (no Math.random), no DOM except offscreen canvases created on first use. */
(function () {
'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt;
const TAU = PI * 2;

/* ---------- colour kit ---------- */
function rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function pk(r, g, b, a) { return ((a === undefined ? 255 : a) << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0; }
const _cc = {};
function C(h) { if (typeof h !== 'string') return h; return _cc[h] || (_cc[h] = (c => pk(c[0], c[1], c[2]))(rgb(h))); }
function mix(a, b, t) { a = C(a); b = C(b); const u = 1 - t; return pk((a & 255) * u + (b & 255) * t, (a >> 8 & 255) * u + (b >> 8 & 255) * t, (a >> 16 & 255) * u + (b >> 16 & 255) * t); }
function lite(a, t) { return mix(a, '#fff4dc', t); }
function dark(a, t) { return mix(a, '#08040e', t); }
const _rp = {};
/* ramp [deep, shade, base, light, hi] */
function RP(h) {
  if (typeof h !== 'string') return h;
  if (_rp[h]) return _rp[h];
  const c = rgb(h), lum = (c[0] * .3 + c[1] * .55 + c[2] * .15) / 255, up = (v, m) => [v[0] * m, v[1] * m, v[2] * m];
  const mx = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  return _rp[h] = [mx(c, [10, 5, 26], .68), mx(c, [30, 14, 54], .36), c, mx(up(c, 1.14), [255, 232, 190], .07 + .2 * lum), mx(up(c, 1.34), [255, 248, 228], .12 + .45 * lum)].map(v => pk(min(255, v[0]) | 0, min(255, v[1]) | 0, min(255, v[2]) | 0));
}
function H(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s | 0) * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function sd(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 33) + s.charCodeAt(i)) | 0; return h & 0xffffff; }
const md = (v, n) => ((v | 0) % n + n) % n;
/* tileable (period 16) value noise, cell size c in {2,4,8,16} */
function wn(x, y, s, c) {
  const N = 16 / c, gx = floor(x / c), gy = floor(y / c), fx = x / c - gx, fy = y / c - gy, g = (i, j) => H(md(i, N), md(j, N), s);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = g(gx, gy), b = g(gx + 1, gy), c2 = g(gx, gy + 1), d = g(gx + 1, gy + 1);
  return a + (b - a) * u + (c2 - a) * v + (a - b - c2 + d) * u * v;
}
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)] / 16;
const lit = (nx, ny, nz) => -.52 * nx - .62 * ny + .3 * nz;
const tone = l => l > .62 ? 4 : l > .22 ? 3 : l > -.18 ? 2 : l > -.55 ? 1 : 0;

/* ---------- pixel painter (coords relative to anchor ox,oy) ---------- */
function Pn(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox || 0; this.oy = oy || 0; this.d = new Uint32Array(w * h); this.done = false; }
const PP = Pn.prototype;
PP.px = function (x, y, c) { x = round(x) + this.ox; y = round(y) + this.oy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = C(c); };
PP.get = function (x, y) { x = round(x) + this.ox; y = round(y) + this.oy; return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; };
PP.has = function (x, y) { return (this.get(x, y) >>> 24) === 255; };
/* blend colour c over pixel with alpha a */
PP.bl = function (x, y, c, a) {
  x = round(x) + this.ox; y = round(y) + this.oy; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
  c = C(c); const i = y * this.w + x, o = this.d[i], da = (o >>> 24) / 255, ra = a + da * (1 - a);
  if (ra <= 0) return;
  const f = (k) => (((c >> k & 255) * a + (o >> k & 255) * da * (1 - a)) / ra) | 0;
  this.d[i] = pk(f(0), f(8), f(16), round(ra * 255));
};
PP.rect = function (x, y, w, h, c) { c = C(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); };
PP.hl = function (x, y, l, c) { this.rect(x, y, l, 1, c); };
PP.vl = function (x, y, l, c) { this.rect(x, y, 1, l, c); };
PP.line = function (x0, y0, x1, y1, c) { x0 = round(x0); y0 = round(y0); x1 = round(x1); y1 = round(y1); const dx = abs(x1 - x0), dy = -abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy; for (let g = 0; g < 300; g++) { this.px(x0, y0, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } } };
/* shaded fill: fn(x,y)->null|light; rp ramp; dt = dither amount */
PP.fill = function (x0, y0, x1, y1, fn, rp, dt) {
  rp = RP(rp); x0 = floor(x0); y0 = floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
  for (let Y = y0; Y <= y1; Y++) for (let X = x0; X <= x1; X++) { const l = fn(X + .5, Y + .5); if (l !== null && l !== undefined) this.px(X, Y, rp[tone(l + (dt ? (bay(X, Y) - .5) * dt : 0))]); }
};
PP.ell = function (cx, cy, rx, ry, rp, dt) { this.fill(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => { const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny; return q > 1 ? null : lit(nx, ny, sqrt(1 - q)); }, rp, dt); };
PP.box = function (x, y, w, h, rp, rd, dt) { this.fill(x, y, x + w, y + h, (px, py) => { if (px < x || py < y || px > x + w || py > y + h) return null; const nx = (px - x - w / 2) / (w / 2), ny = (py - y - h / 2) / (h / 2); if (rd) { const dx = min(px - x, x + w - px), dy = min(py - y, y + h - py); if (dx < rd && dy < rd && (rd - dx) + (rd - dy) > rd + .6) return null; } return lit(nx * .95, ny * .7, sqrt(max(.05, 1 - nx * nx * .6 - ny * ny * .2))); }, rp, dt); };
PP.cap = function (ax, ay, bx, by, r, rp, dt) { const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-6; this.fill(min(ax, bx) - r, min(ay, by) - r, max(ax, bx) + r, max(ay, by) + r, (x, y) => { let t = ((x - ax) * dx + (y - ay) * dy) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = x - ax - dx * t, qy = y - ay - dy * t, q = (qx * qx + qy * qy) / (r * r); return q > 1 ? null : lit(qx / r, qy / r, sqrt(1 - q)); }, rp, dt); };
PP.poly = function (p, rp, dt) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = min(x0, p[i]); x1 = max(x1, p[i]); y0 = min(y0, p[i + 1]); y1 = max(y1, p[i + 1]); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1, n = p.length / 2;
  this.fill(x0, y0, x1, y1, (x, y) => { let ins = false; for (let i = 0, j = n - 1; i < n; j = i++) { const xi = p[i * 2], yi = p[i * 2 + 1], xj = p[j * 2], yj = p[j * 2 + 1]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; } return ins ? lit((x - cx) / hw * .8, (y - cy) / hh * .8, .7) : null; }, rp, dt);
};
/* bevelled slab: flat face, light top/left edge, dark bottom/right edge */
PP.bev = function (x, y, w, h, rp, hi) {
  rp = RP(rp); this.rect(x, y, w, h, rp[2]); this.hl(x, y, w, rp[hi || 3]); this.vl(x, y, h, rp[hi || 3]); this.hl(x, y + h - 1, w, rp[1]); this.vl(x + w - 1, y, h, rp[1]); this.px(x + w - 1, y + h - 1, rp[0]);
};
/* vertical cylinder shading (trunks, pillars, barrels) */
PP.cyl = function (x, y, w, h, rp, curve) {
  rp = RP(rp);
  for (let i = 0; i < w; i++) {
    const u = (i + .5) / w; let t = u < .16 ? 3 : u < .3 ? 4 : u < .5 ? 3 : u < .68 ? 2 : u < .86 ? 1 : 0; if (w < 5) t = i === 0 ? 3 : i === w - 1 ? 1 : 2;
    let y0 = y, y1 = y + h; if (curve) { const e = curve * (1 - sqrt(max(0, 1 - ((u - .5) * 2) ** 2))); y1 -= round(e); y0 += round(e * .5); }
    for (let j = y0; j < y1; j++) this.px(x + i, j, rp[t]);
  }
};
/* soft contact shadow (partial alpha) */
PP.shadow = function (cx, cy, rx, ry, a) {
  a = a || .36;
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const q = (x * x) / (rx * rx) + (y * y) / (ry * ry); if (q <= 1) this.bl(cx + x, cy + y, '#05020c', q < .45 ? a : a * .6); }
};
/* radial glow with 3 quantised bands */
PP.glow = function (cx, cy, r, col, a) {
  a = a === undefined ? .5 : a;
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = sqrt(x * x + y * y) / r; if (q >= 1) continue; const k = 1 - q; this.bl(cx + x, cy + y, col, a * (k > .66 ? 1 : k > .33 ? .55 : .25) * .6); }
};
/* final selective 1px outline around solid (alpha 255) pixels */
PP.outline = function () {
  this.done = true; const w = this.w, h = this.h, d = this.d, o = new Uint32Array(d), S = i => (d[i] >>> 24) === 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; if (S(i)) continue; let n = 0;
    if (x > 0 && S(i - 1)) n = d[i - 1]; else if (y > 0 && S(i - w)) n = d[i - w]; else if (x < w - 1 && S(i + 1)) n = d[i + 1]; else if (y < h - 1 && S(i + w)) n = d[i + w];
    if (n) o[i] = pk((n & 255) * .22 + 8, (n >> 8 & 255) * .22 + 4, (n >> 16 & 255) * .24 + 14);
  }
  this.d = o;
};
PP.silhouette = function (col) { const c = C(col || '#fff'); for (let i = 0; i < this.d.length; i++) if (this.d[i] >>> 24) this.d[i] = (c & 0xffffff) | (this.d[i] >>> 24 << 24) >>> 0; };
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function blit(c, P, x, y) { const g = c.getContext('2d'), im = g.createImageData(P.w, P.h); new Uint32Array(im.data.buffer).set(P.d); g.putImageData(im, x || 0, y || 0); }
function pcv(P) { const c = cv(P.w, P.h); blit(c, P, 0, 0); return c; }
/* build strip canvas of n frames; fn(P,f,n) draws */
function strip(w, h, n, fn, ox, oy) { const c = cv(w * n, h); for (let f = 0; f < n; f++) { const P = new Pn(w, h, ox, oy); fn(P, f, n); if (!P.done) P.outline(); blit(c, P, f * w, 0); } return c; }
const _memo = {};
function memo(k, f) { return _memo[k] || (_memo[k] = f()); }

/* =========================== TILES =========================== */
const THEMES = ['town', 'ash', 'ruin', 'keep', 'lair', 'arena'];
const TD = {
  town:  { st: 'cob',  f: '#4c4439', w: '#6b5f50', wt: '#3d352d', mo: '#241f1a', tf: ['#3c4a2a', '#56693a', '#74874a'], sp: '#6a6254', stc: '#1c1814' },
  ash:   { st: 'dirt', f: '#3e322c', w: '#4e3c35', wt: '#261d1a', mo: '#150f0d', tf: ['#4a3d28', '#6e5d3a', '#8a7850'], sp: '#78706a', stc: '#120d0b' },
  ruin:  { st: 'flag', f: '#303847', w: '#48536d', wt: '#242b3a', mo: '#141922', tf: ['#2a4a30', '#3f6b3a', '#5a8a4a'], sp: '#59647a', stc: '#10202a' },
  keep:  { st: 'brk',  f: '#40252a', w: '#6d3132', wt: '#2d1517', mo: '#170a0c', tf: ['#4a2a20', '#6a3a28', '#8a5a40'], sp: '#7a4a4a', stc: '#120608' },
  lair:  { st: 'mar',  f: '#574b30', w: '#8c784a', wt: '#4b4027', mo: '#2a2212', tf: ['#6a5a28', '#9a8438', '#c8a840'], sp: '#c8a840', stc: '#2a1c0a' },
  arena: { st: 'sand', f: '#4f4334', w: '#6b5642', wt: '#34281f', mo: '#1f1710', tf: ['#4a4024', '#6a5c34', '#8a7a48'], sp: '#7a6a52', stc: '#5a1212' }
};
const tnm = t => TD[t] ? t : 'ash';
const KINDS = ['p', 'p', 'crk', 'peb', 'p', 'tuf', 'p', 'stn', 'p', 'crk', 'spk', 'alt'];

function grain(P, rp, s, amt) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = H(x, y, s + 77); if (h < .13) P.px(x, y, mix(P.get(x, y), rp[3], amt)); else if (h > .87) P.px(x, y, mix(P.get(x, y), rp[1], amt)); }
}
function noiseBase(P, rp, s, amp) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const n = wn(x, y, s, 8) * .55 + wn(x, y, s + 3, 4) * .45;
    P.px(x, y, mix(rp[2], n < .5 ? rp[1] : rp[3], min(1, abs(n - .5) * 2 * amp)));
  }
}
/* partitioned stone rows: every row's stones sum to 16 px so adjacent tiles never show a seam */
function cob(P, rp, s, rows, wmin, wsp, rnd, mo, spread) {
  let y0 = 0;
  for (let r = 0; r < rows.length; r++) {
    const rh = rows[r]; P.hl(0, y0, 16, mo);
    let x = 0, k = 0;
    while (x < 16) {
      let w = wmin + floor(H(r, k, s) * wsp); if (16 - x - w < wmin - 1) w = 16 - x;
      const t = H(r, k, s + 5), sp = spread || .5, b = t < .3 ? mix(rp[2], rp[1], sp) : t > .7 ? mix(rp[2], rp[3], sp) : rp[2];
      for (let yy = y0 + 1; yy < y0 + rh; yy++) {
        P.px(x, yy, mo);
        for (let xx = x + 1; xx < x + w; xx++) {
          let c = b; if (yy === y0 + 1) c = mix(c, rp[3], .38); else if (xx === x + 1) c = mix(c, rp[3], .2); if (yy === y0 + rh - 1) c = mix(c, rp[1], .5); else if (xx === x + w - 1) c = mix(c, rp[1], .4);
          if (rnd && ((xx === x + 1 || xx === x + w - 1) && (yy === y0 + 1 || yy === y0 + rh - 1))) c = mix(c, mo, .65);
          P.px(xx % 16, yy, c);
        }
      }
      x += w; k++;
    }
    y0 += rh;
  }
}
function flag(P, rp, s, v, mo) {
  noiseBase(P, rp, s, .5);
  const hi = (x, y, a) => P.px(x, y, mix(P.get(x, y), rp[3], a)), ln = (x, y, l, vert) => { for (let i = 0; i < l; i++) { const X = vert ? x : x + i, Y = vert ? y + i : y; P.px(X, Y, mo); hi(X + (vert ? 1 : 0), Y + (vert ? 0 : 1), .28); } };
  const lay = floor(H(v, 3, s) * 5);
  if (lay === 1 || lay === 3) ln(1, 8, 15, false); if (lay === 2 || lay === 4) ln(8, 1, 15, true);
  if (lay === 3) ln(9 + (v & 1) * 2, 9, 7, true); if (lay === 4) ln(9, 9 + (v & 1) * 2, 7, false);
  P.hl(0, 0, 16, mo); P.vl(0, 0, 16, mo);
  for (let i = 1; i < 16; i++) { hi(i, 1, .32); hi(1, i, .32); }
  for (let i = 0; i < 4; i++) { const x = 2 + floor(H(i, v, s + 1) * 12), y = 2 + floor(H(i, v, s + 2) * 12); if (H(i, 0, s + 4) < .5) P.px(x, y, mix(P.get(x, y), rp[1], .5)); }
}
function sandBase(P, rp, s) {
  noiseBase(P, rp, s, .9);
  for (let i = 0; i < 4; i++) { const x = 2 + floor(H(i, 1, s + 8) * 9), y = 2 + floor(H(i, 2, s + 8) * 12), l = 2 + floor(H(i, 3, s + 8) * 3); P.hl(x, y, l, mix(P.get(x, y), rp[3], .4)); P.hl(x + 1, y + 1, l, mix(P.get(x + 1, y + 1), rp[1], .35)); }
}
function crack(P, c, s, x, y, len, dx, hi) {
  for (let i = 0; i < len; i++) { if (x < 2 || x > 13 || y < 2 || y > 13) break; P.px(x, y, c); if (hi && i % 2 === 0) P.px(x + 1, y + 1, mix(P.get(x + 1, y + 1), hi, .3)); x += dx; const h = H(i, s, 3); if (h < .45) y += 1; else if (h > .8) y -= 1; }
}
function pebbles(P, rp, s, n) {
  for (let i = 0; i < n; i++) {
    const x = 2 + floor(H(i, 1, s + 21) * 10), y = 2 + floor(H(i, 2, s + 21) * 10), w = 2 + (H(i, 3, s + 21) < .5 ? 1 : 0);
    const sh = mix(rp[2], rp[0], .6), lt = mix(rp[2], rp[4], .38), md = mix(rp[2], rp[3], .3);
    for (let k = 0; k < w; k++) P.px(x + k, y, k === 0 ? lt : md); for (let k = 0; k < w; k++) P.px(x + k, y + 1, mix(rp[2], rp[1], .25)); P.px(x + w, y + 1, sh); P.px(x + 1, y + 2, sh); P.px(x, y + 2, sh);
  }
}
function tuft(P, D, s, x, y, h) { const c = D.tf; for (let i = -1; i <= 1; i++) { const l = h - (i ? 1 : 0) - floor(H(i, s, x) * 1.5); for (let j = 0; j < l; j++) P.px(x + i + (j > 1 ? i : 0), y - j, c[j === l - 1 ? 2 : j ? 1 : 0]); } }
function blob(P, cx, cy, r, s, col, a) { for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = sqrt(x * x + y * y) + (H(x + 9, y + 9, s) - .5) * 2.2; if (d < r) P.px(cx + x, cy + y, mix(P.get(cx + x, cy + y), col, d < r * .55 ? a : a * .6)); } }

function mkFloor(th, v) {
  const D = TD[th], rp = RP(D.f), s = sd(th) + v * 97, P = new Pn(16, 16), k = KINDS[v], mo = mix(rp[0], rp[1], .45);
  switch (D.st) {
    case 'cob': cob(P, rp, s, [5, 5, 6], 4, 4, true, mo); break;
    case 'dirt': noiseBase(P, rp, s, .9); break;
    case 'flag': flag(P, rp, s, v, mo); break;
    case 'brk': cob(P, rp, s, [8, 8], 6, 5, false, mo, .55); break;
    case 'mar': flag(P, rp, s, v, mo); break;
    default: sandBase(P, rp, s);
  }
  const rx = n => 3 + floor(H(n, v, s + 40) * 9), dkc = dark(rp[2], .5);
  if (k === 'crk') { const c = mix(rp[2], rp[0], .72); crack(P, c, s, rx(1), rx(2), 6 + floor(H(1, 1, s) * 4), 1, rp[3]); if (H(2, 2, s) < .6) crack(P, c, s + 1, rx(5), rx(6), 4, -1); }
  else if (k === 'peb') pebbles(P, rp, s, 3);
  else if (k === 'tuf') { tuft(P, D, s, rx(1), 9 + floor(H(1, 2, s) * 3), 4); if (H(3, 3, s) < .6) tuft(P, D, s + 1, rx(2), 6 + floor(H(2, 3, s) * 3), 3); }
  else if (k === 'stn') blob(P, rx(1), rx(2), 3, s, th === 'arena' ? '#6a1212' : D.stc, th === 'arena' ? .6 : .5);
  else if (k === 'spk') for (let i = 0; i < 8; i++) { const x = 1 + floor(H(i, 1, s + 3) * 14), y = 1 + floor(H(i, 2, s + 3) * 14); P.px(x, y, mix(P.get(x, y), i % 3 ? D.sp : rp[0], i % 3 ? .38 : .5)); }
  else if (k === 'alt') {
    if (th === 'town') { tuft(P, D, s, 5, 6, 3); tuft(P, D, s + 4, 11, 12, 3); }
    else if (th === 'ash') { crack(P, '#1a0f0c', s, 4, 5, 8, 1); const e = [[7, 6], [10, 8]]; for (const [x, y] of e) P.px(x, y + (x > 8 ? 1 : 0), '#a8461a'); }
    else if (th === 'ruin') { blob(P, 6, 7, 4, s, '#34603a', .6); blob(P, 11, 11, 2, s + 3, '#34603a', .55); }
    else if (th === 'keep') { for (let i = 0; i < 3; i++) { const x = 3 + i * 4, y = 4 + (i * 5) % 7; P.hl(x, y, 3, '#9a8a78'); P.px(x, y + 1, '#5a4a40'); P.px(x + 1, y + 1, '#7a6a5c'); P.px(x + 3, y, '#9a8a78'); } }
    else if (th === 'lair') { crack(P, '#a8862a', s, 3, 7, 9, 1, '#e8c860'); P.px(7, 6, '#f0d878'); }
    else { P.hl(4, 6, 2, dkc); P.hl(4, 7, 2, dkc); P.hl(9, 10, 2, dkc); P.hl(9, 11, 2, dkc); P.px(5, 5, mix(rp[2], rp[0], .3)); P.px(10, 9, mix(rp[2], rp[0], .3)); }
  }
  grain(P, rp, s, .09);
  return pcv(P);
}
T.themes = THEMES;
T.floor = function (theme, variant) { try { const th = tnm(theme), v = md(variant, 12); return memo('f' + th + v, () => mkFloor(th, v)); } catch (e) { return null; } };

/* soft shadow overlay for floor tiles next to walls. bits N=1 E=2 S=4 W=8 = neighbour is WALL */
const SHA = { 1: [.55, .36, .2, .09], 8: [.46, .28, .14, .06], 2: [.3, .16, .06], 4: [.28, .13, .05] };
T.floorShade = function (theme, mask) {
  try {
    mask &= 15; const th = tnm(theme);
    return memo('s' + th + mask, () => {
      const P = new Pn(16, 16), col = dark(RP(TD[th].f)[0], .6);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        let a = 0; const t = (bit, d) => { if (mask & bit) { const q = SHA[bit][d]; if (q) a = 1 - (1 - a) * (1 - q); } };
        t(1, y); t(2, 15 - x); t(4, 15 - y); t(8, x);
        if (a > .02) P.bl(x, y, col, a);
      }
      return pcv(P);
    });
  } catch (e) { return null; }
};

function wFace(P, D, mask, v, th) {
  const rp = RP(D.w), s = sd(th) + v * 131 + 5, mo = mix(rp[0], rp[1], .35), N = mask & 1;
  if (th === 'arena') {
    for (let x = 0; x < 16; x++) { const pl = floor((x + 1) / 4), t = H(pl, v, s); for (let y = 1; y < 16; y++) { let c = t < .33 ? mix(rp[2], rp[1], .3) : t > .66 ? mix(rp[2], rp[3], .22) : rp[2]; if ((x + 1) % 4 === 0) c = mo; else if ((x + 1) % 4 === 1) c = mix(c, rp[3], .25); if (y > 12) c = mix(c, rp[0], (y - 12) * .12); P.px(x, y, c); } }
    for (const by of [3, 11]) { P.hl(0, by, 16, '#3a3836'); P.hl(0, by + 1, 16, '#24221f'); P.hl(0, by - 1, 16, '#5c5a58'); for (let x = 2 + (v & 1) * 2; x < 16; x += 4) P.px(x, by, '#a8a49c'); }
  } else {
    P.rect(0, 0, 16, 16, rp[2]);
    [[1, 4], [6, 9], [11, 14]].forEach(([a, b], ci) => {
      const j0 = (3 + floor(H(ci, v, s) * 5) + ci * 5) % 16, j1 = (j0 + 8) % 16, J = [j0, j1].sort((p, q) => p - q);
      for (let y = a; y <= b; y++) for (let x = 0; x < 16; x++) {
        const bk = (x >= J[0] ? 1 : 0) + (x >= J[1] ? 1 : 0) + ci, t = H(bk, v, s + 7); let c = t < .3 ? mix(rp[2], rp[1], .38) : t > .7 ? mix(rp[2], rp[3], .3) : rp[2];
        if (y === b) c = mix(c, rp[1], .4); else if (y === a && ci) c = mix(c, rp[3], .35);
        if (y === 14) c = mix(c, rp[0], .3); if (x === J[0] || x === J[1]) c = mo; else if (x === (J[0] + 1) % 16 || x === (J[1] + 1) % 16) c = mix(c, rp[3], .18);
        if (H(x, y, s + 11) < .09) c = mix(c, rp[H(x, y, s + 12) < .5 ? 1 : 3], .22);
        P.px(x, y, c);
      }
    });
    P.hl(0, 5, 16, mo); P.hl(0, 10, 16, mo); P.hl(0, 15, 16, mix(rp[0], '#000', .3));
    if (th === 'ruin') { for (let x = 0; x < 16; x++) if (H(x, v, s + 20) < .4) { const l = 1 + floor(H(x, v, s + 21) * 3); for (let j = 0; j < l; j++) P.px(x, 1 + j, j === l - 1 ? '#3f6b3a' : '#56874a'); } }
    if (th === 'keep') { const x = 3 + floor(H(1, v, s) * 10); for (let j = 1; j < 4 + v; j++) P.px(x, j + 1, j > 3 ? '#8a1c1c' : '#5a1215'); }
    if (th === 'lair') { P.hl(0, 1, 16, '#caa22c'); P.hl(0, 2, 16, '#8a6a1c'); for (let i = 0; i < 4; i++) P.px(1 + floor(H(i, v, s + 30) * 14), 6 + floor(H(i, v, s + 31) * 8), '#dcb840'); }
    if (th === 'ash') { crack(P, '#140c0a', s, 2 + v * 3, 6, 8, 1); P.px(5 + v * 3, 7, '#d9531a'); P.px(9 + v, 12, '#c8431a'); P.px(9 + v, 11, '#7a2a14'); }
    if (th === 'town' && v === 1) { P.px(4, 1, '#56693a'); P.px(5, 1, '#56693a'); P.px(5, 2, '#3c4a2a'); P.px(11, 1, '#56693a'); }
  }
  if (N) { P.hl(0, 0, 16, rp[0]); P.hl(0, 1, 16, rp[4]); } else P.hl(0, 0, 16, mix(rp[3], rp[4], .6));
  if (mask & 8) { P.vl(0, 0, 16, rp[0]); P.vl(1, N ? 2 : 1, 14, rp[3]); } if (mask & 2) { P.vl(15, 0, 16, rp[0]); P.vl(14, N ? 2 : 1, 14, rp[1]); }
}
function wTop(P, D, mask, v, th) {
  const rp = RP(D.wt), fr = RP(D.w), s = sd(th) + v * 173 + 9, mo = mix(rp[2], rp[0], .45);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4) * .6 + H(x, y, s + 1) * .4; P.px(x, y, mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * .9)); }
  const sx = 3 + v * 3;
  P.hl(0, 7, 16, mo); P.vl(sx, 0, 7, mo); P.vl((sx + 8) % 16, 8, 8, mo);
  for (let i = 0; i < 3; i++) { const x = 2 + floor(H(i, v, s + 4) * 12), y = 2 + floor(H(i, v, s + 5) * 12); P.px(x, y, mix(P.get(x, y), rp[0], .5)); P.px(x + 1, y, mix(P.get(x + 1, y), rp[3], .3)); }
  if (th === 'ruin' && v === 1) { blob(P, 6, 10, 3, s, '#2c4a30', .5); }
  if (th === 'lair') { crack(P, '#8a6c22', s, 3, 4 + v, 8, 1); }
  if (th === 'ash' && v === 0) P.px(9, 12, '#a8461a');
  const lt = mix(fr[3], rp[2], .35), md = mix(fr[2], rp[2], .3);
  if (mask & 1) { P.hl(0, 0, 16, lt); P.hl(0, 1, 16, md); }
  if (mask & 8) { P.vl(0, 0, 16, lt); P.vl(1, 0, 16, mask & 1 ? md : md); if (mask & 1) P.px(0, 0, fr[4]); }
  if (mask & 2) { P.vl(15, 0, 16, rp[0]); P.vl(14, 0, 16, mix(md, rp[0], .55)); if (mask & 1) { P.px(15, 0, lt); } }
}
T.wall = function (theme, mask, variant) {
  try {
    mask &= 15; const th = tnm(theme), v = md(variant, 3), face = !!(mask & 4);
    return memo('w' + th + mask + '_' + v, () => { const P = new Pn(16, 16); (face ? wFace : wTop)(P, TD[th], mask, v, th); return pcv(P); });
  } catch (e) { return null; }
};

/* ---------- hazards (4 frames, periodic in x/y/time -> seamless + loops) ---------- */
const HPAL = {
  lava: ['#150604', '#33100a', '#701a08', '#c4400c', '#ff7a1a', '#ffb838', '#fff0a0'],
  lavaR: ['#14050a', '#34080e', '#781008', '#cc2c0c', '#ff5a1a', '#ff9a30', '#ffe080'],
  swamp: ['#0c1812', '#16301f', '#244a2c', '#33703a', '#52a850', '#8ad47c', '#cff5a8'],
  gold: ['#24160a', '#523408', '#94660e', '#d09a1c', '#f2c63c', '#fff0a0', '#ffffff'],
  blood: ['#160304', '#350708', '#560b0c', '#82110f', '#b01c1c', '#dc4040'],
  water: ['#131c26', '#1c2e3c', '#2a4558', '#3f6478', '#6a98ae', '#b4d4e0']
};
function hzMolten(P, f, pal, seed, crustThr) {
  const ph = f * PI / 2, cr = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) cr[y * 16 + x] = (wn(x, y, seed, 8) * .55 + wn(x, y, seed + 1, 4) * .45) > crustThr;
  const isC = (x, y) => cr[md(y, 16) * 16 + md(x, 16)];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (isC(x, y)) {
      const edge = !isC(x + 1, y) || !isC(x, y + 1) || !isC(x - 1, y) || !isC(x, y - 1);
      let c = pal[1]; if (H(x, y, seed + 4) < .22) c = pal[0]; if (!isC(x - 1, y) || !isC(x, y - 1)) c = pal[2]; if (edge && !isC(x + 1, y) && !isC(x, y + 1)) c = pal[0];
      if (edge) { const glow = .5 + .5 * sin(ph + x * .8 + y * .6); if ((!isC(x + 1, y) || !isC(x, y + 1)) && glow > .7) c = pal[2]; }
      P.px(x, y, c);
    } else {
      const v = .5 + .22 * sin(TAU * (x + y) / 16 + ph) + .2 * sin(TAU * (2 * y - x) / 16 - ph + 1.3) + .12 * sin(TAU * (2 * x + y) / 16 + f * PI) + (bay(x, y) - .5) * .14;
      let i = v < .38 ? 2 : v < .5 ? 3 : v < .68 ? 4 : v < .84 ? 5 : 6;
      const nb = isC(x + 1, y) || isC(x - 1, y) || isC(x, y + 1) || isC(x, y - 1); if (nb && i > 3) i--; if (nb && i === 2) i = 3;
      P.px(x, y, pal[i]);
    }
  }
  for (let i = 0; i < 3; i++) { const q = (f + i) % 4, x = 1 + floor(H(i, 5, seed + 9) * 13), y = 1 + floor(H(i, 6, seed + 9) * 13); if (!isC(x, y) && q) { if (q === 1) P.px(x, y, pal[6]); else if (q === 2) { P.px(x, y, pal[5]); P.px(x + 1, y, pal[6]); P.px(x, y + 1, pal[5]); } else { P.px(x - 1, y - 1, pal[5]); P.px(x + 1, y + 1, pal[5]); P.px(x + 1, y - 1, pal[4]); } } }
}
function hzSwamp(P, f, pal, seed) {
  const ph = f * PI / 2;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = .5 + .24 * sin(TAU * (x + 2 * y) / 16 + ph) + .18 * sin(TAU * (2 * x - y) / 16 - ph * 1 + .7) + (bay(x, y) - .5) * .15, al = wn(x, y, seed, 4);
    let i = v < .42 ? 1 : v < .62 ? 2 : v < .82 ? 3 : 4; if (al > .66 && i < 4) { P.px(x, y, i === 1 ? '#3a5a1c' : i === 2 ? '#52781f' : '#7a9a2a'); continue; }
    P.px(x, y, pal[i]);
  }
  for (let i = 0; i < 3; i++) { const q = (f + i * 2) % 4, x = 2 + floor(H(i, 7, seed + 2) * 11), y = 2 + floor(H(i, 8, seed + 2) * 11); if (q === 1) P.px(x, y, pal[5]); else if (q === 2) { P.px(x, y, pal[5]); P.px(x + 1, y, pal[4]); P.px(x, y + 1, pal[4]); P.px(x + 1, y + 1, pal[3]); } else if (q === 3) { P.px(x - 1, y, pal[6]); P.px(x + 2, y, pal[6]); P.px(x, y - 1, pal[5]); P.px(x + 1, y + 2, pal[5]); } }
}
function hzBlood(P, f, pal, seed) {
  const ph = f * PI / 2;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = .5 + .26 * sin(TAU * (x + y) / 16 + ph) + .2 * sin(TAU * (2 * x - y) / 16 - ph) + (bay(x, y) - .5) * .14;
    P.px(x, y, pal[v < .4 ? 1 : v < .62 ? 2 : v < .84 ? 3 : 4]);
  }
  const st = ['#20222a', '#4c505c', '#8a909e', '#c8ccd8'];
  for (const [cx, by, k] of [[4, 6, 0], [12, 6, 1], [4, 14, 1], [12, 14, 0]]) {
    for (let j = 0; j < 5; j++) { const hw = j === 0 ? 0 : j < 3 ? 1 : 2; for (let i = -hw; i <= hw; i++) { const c = i < 0 ? st[2] : i > 0 ? st[1] : st[2]; P.px(cx + i, by - 4 + j + (hw === 2 ? 0 : 0), j === 0 ? st[3] : c); } }
    P.hl(cx - 2, by, 5, st[0]); P.px(cx - 3, by, pal[3]); P.px(cx + 3, by, pal[3]); P.px(cx, by + 1, pal[2]); P.px(cx - 1, by + 1, pal[1]); P.px(cx + 1, by + 1, pal[1]);
    if ((f + k) % 2 === 0) { P.px(cx, by - 4, '#fff'); P.px(cx - 1, by - 3, st[3]); } else P.px(cx + 1, by - 2, pal[5]);
    P.px(cx, by - 5, pal[5 - (f % 2)]);
  }
}
function hzWater(P, f, pal, seed) {
  const ph = f * PI / 2;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = .5 + .25 * sin(TAU * (x + y) / 16 + ph) + .2 * sin(TAU * (y * 2 - x) / 16 - ph) + (bay(x, y) - .5) * .14; P.px(x, y, pal[v < .45 ? 1 : v < .72 ? 2 : v < .92 ? 3 : 4]); }
  for (let i = 0; i < 2; i++) { const x = 2 + floor(H(i, 2, seed) * 11), y = 2 + floor(H(i, 3, seed) * 12); if ((f + i) % 3 === 0) { P.px(x, y, pal[5]); P.px(x + 1, y, pal[4]); } }
}
T.hazard = function (theme, frame) {
  try {
    const th = tnm(theme), f = md(frame, 4);
    return memo('h' + th + f, () => {
      const P = new Pn(16, 16), sd0 = sd('hz' + th);
      if (th === 'ash') hzMolten(P, f, HPAL.lava.map(C), sd0, .6);
      else if (th === 'keep') hzMolten(P, f, HPAL.lavaR.map(C), sd0, .58);
      else if (th === 'lair') hzMolten(P, f, HPAL.gold.map(C), sd0, .64);
      else if (th === 'ruin') hzSwamp(P, f, HPAL.swamp.map(C), sd0);
      else if (th === 'arena') hzBlood(P, f, HPAL.blood.map(C), sd0);
      else hzWater(P, f, HPAL.water.map(C), sd0);
      return pcv(P);
    });
  } catch (e) { return null; }
};

/* ---------- doors ---------- */
T.door = function (theme, open) {
  try {
    const th = tnm(theme), o = open ? 1 : 0;
    return memo('d' + th + o, () => {
      const D = TD[th], P = new Pn(16, 16), st = RP(D.w), wd = RP(th === 'keep' ? '#4a2c24' : th === 'lair' ? '#6a4a26' : '#5a3a22'), fe = RP('#4e5058'), go = RP('#d4a82c');
      // stone frame
      P.rect(0, 0, 16, 16, st[2]); P.hl(0, 0, 16, st[4]); P.hl(0, 1, 16, st[3]); P.vl(0, 0, 16, st[3]); P.vl(15, 0, 16, st[1]);
      for (let y = 2; y < 16; y++) { P.px(1, y, st[1]); P.px(14, y, st[1]); }
      if (th === 'lair') P.hl(1, 1, 14, '#caa22c');
      if (!o) {
        for (let y = 2; y < 16; y++) for (let x = 2; x < 14; x++) { const pl = floor((x - 2) / 3), px = (x - 2) % 3; let c = wd[px === 0 ? 3 : px === 2 ? 1 : 2]; if (pl % 2) c = mix(c, wd[1], .3); if (px === 2 && 0) c = wd[0]; if (y === 2) c = wd[0]; else if (y === 3) c = mix(c, wd[0], .35); if (H(x, y, 5) < .08) c = mix(c, wd[0], .35); P.px(x, y, c); }
        for (let x = 2; x < 14; x++) { if ((x - 2) % 3 === 2) { for (let y = 3; y < 16; y++) P.px(x, y, wd[0]); } }
        for (const by of [4, 11]) { P.hl(2, by, 12, fe[2]); P.hl(2, by, 12, fe[3]); P.hl(2, by + 1, 12, fe[1]); P.hl(2, by + 2, 12, fe[0]); for (const rx of [3, 7, 10]) P.px(rx, by, fe[4]); }
        P.rect(6, 7, 4, 4, go[2]); P.hl(6, 7, 4, go[4]); P.vl(6, 7, 4, go[3]); P.hl(6, 10, 4, go[1]); P.vl(9, 7, 4, go[1]); P.px(7, 8, '#241608'); P.px(7, 9, '#241608'); P.px(8, 8, go[0]);
        P.hl(1, 15, 14, st[0]);
      } else {
        for (let y = 2; y < 16; y++) for (let x = 2; x < 14; x++) { const k = (y - 2) / 13; let c = mix('#07040a', '#2a1c22', k * k); if (y > 8) c = mix(c, '#e8b860', (y - 8) / 7 * .75 + (bay(x, y) - .5) * .12); P.px(x, y, c); }
        for (let y = 8; y < 15; y++) { const w = 2 + (y - 8); for (let x = 8 - w; x < 8 + w; x++) if ((x + y) % 2 === 0) P.px(x, y, mix(P.get(x, y), '#fff0b0', .3)); }
        for (let y = 2; y < 16; y++) { P.px(2, y, wd[y % 2 ? 1 : 2]); P.px(3, y, wd[0]); P.px(13, y, wd[1]); P.px(12, y, wd[0]); }
        P.hl(2, 14, 12, mix(st[3], '#fff0b0', .4)); P.hl(2, 15, 12, st[2]); P.hl(2, 2, 12, '#000');
      }
      return pcv(P);
    });
  } catch (e) { return null; }
};

})();
