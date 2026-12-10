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

/* =========================== OBJECTS =========================== */
const OB = {}, OBK = [];
/* def: w,h frame size; anchor defaults bottom-centre with 3px under baseline for shadow; fn(P,f,n) paints in anchor-relative coords */
function def(key, w, h, n, fps, fn, o) { o = o || {}; OBK.push(key); OB[key] = { key, w, h, n, fps, fn, ax: o.ax !== undefined ? o.ax : w >> 1, ay: o.ay !== undefined ? o.ay : h - 3, nol: !!o.nol, cv: null }; }
function gs(P, rx, ry, a) { P.shadow(0, 1, rx, ry, a || .4); }
function lump(P, cx, cy, rx, ry, rp, s, dt, nz) { nz = nz === undefined ? .3 : nz; P.fill(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => { const nx = (x - cx) / rx, ny = (y - cy) / ry, q = nx * nx + ny * ny + (H(floor(x), floor(y), s) - .5) * nz; return q > 1 ? null : lit(nx, ny, sqrt(max(0, 1 - q))); }, rp, dt); }
/* flat-bottomed rock */
function rock(P, cx, by, rx, ry, rp, s, mossc) {
  rp = RP(rp);
  P.fill(cx - rx - 1, by - ry - 1, cx + rx + 1, by + 1, (x, y) => { const nx = (x - cx) / rx, ny = (y - (by - ry * .55)) / (ry * .62), q = nx * nx + ny * ny + (H(floor(x), floor(y), s) - .5) * .22 + (abs(nx) > .6 ? .12 : 0); if (q > 1 || y > by) return null; let l = lit(nx, ny, sqrt(max(0, 1 - q))); if (y > by - 1.5) l -= .45; return l; }, rp, .25);
  for (let i = 0; i < 3; i++) { const x = round(cx - rx * .5 + H(i, 1, s) * rx), y = round(by - ry * .7 + H(i, 2, s) * ry * .5); if (P.has(x, y)) { P.px(x, y, rp[1]); if (i === 0 && P.has(x + 1, y + 1)) P.px(x + 1, y + 1, rp[1]); } }
  if (mossc) for (let x = -rx; x <= rx; x++) { const X = cx + x, Y = round(by - ry * 1.15 + abs(x) * .5); for (let j = 0; j < 2; j++) if (P.has(X, Y + j) && H(X, j, s + 4) < .75 - j * .3) P.px(X, Y + j, mossc[(X + j) & 1]); }
}
function pois(P, x, y, c) { P.px(x, y, c); }

/* ---- nature ---- */
def('tree_dead', 26, 34, 1, 0, (P) => {
  gs(P, 8, 3); const rp = '#4d4036', rd = RP('#3c3129');
  P.cyl(-2, -16, 4, 17, rp); P.cyl(-3, -3, 6, 4, rp); P.cap(-3, -1, -5, 1, 1, rp); P.cap(3, -1, 5, 1, 1, rp);
  P.cap(0, -14, -8, -25, 1, rd); P.cap(-5, -20, -11, -22, .8, rd); P.cap(-7, -23, -6, -29, .8, rd);
  P.cap(0, -16, 6, -27, 1, rd); P.cap(4, -22, 10, -23, .8, rd); P.cap(5, -25, 4, -30, .8, rd); P.cap(0, -18, 0, -30, 1, rd);
  P.px(-1, -9, '#2a211b'); P.px(-1, -8, '#2a211b'); P.px(1, -12, '#2a211b');
});
def('tree_ash', 26, 34, 2, 3, (P, f) => {
  gs(P, 8, 3); const rp = '#2c2624', rd = RP('#221d1c');
  P.cyl(-2, -15, 4, 16, rp); P.cyl(-3, -3, 6, 4, rp);
  P.cap(0, -13, -8, -22, 1, rd); P.cap(-5, -17, -11, -19, .8, rd); P.cap(0, -15, 7, -24, 1, rd); P.cap(4, -20, 10, -20, .8, rd); P.cap(-6, -20, -5, -27, .8, rd); P.cap(0, -16, 1, -29, 1, rd); P.cap(5, -23, 6, -29, .8, rd);
  P.outline();
  const em = [[-1, -9], [1, -12], [-7, -21], [6, -24], [0, -24], [-1, -5], [8, -21], [-5, -25]];
  em.forEach(([x, y], i) => { const q = (f + i) % 2; P.px(x, y, q ? '#ff8a2a' : '#c0481a'); if (q && i % 3 === 0) P.px(x, y - 1, '#ffd060'); });
});
def('tree_pine', 24, 36, 1, 0, (P) => {
  gs(P, 7, 3); P.cyl(-1, -6, 3, 7, '#4a3524');
  const tiers = [[-5, 11, 10], [-12, 9, 9], [-19, 7, 8], [-25, 5, 7], [-30, 3, 6]];
  tiers.forEach(([b, hw, h], i) => { P.fill(-hw - 1, b - h, hw + 1, b + 1, (x, y) => { const t = (y - (b - h)) / h; if (t < 0 || t > 1) return null; const wd = (hw + .6) * t + (H(floor(y), i, 7) < .5 ? .6 : -.2); if (abs(x) > wd) return null; let l = lit(x / hw * .9, (t - .5) * .5, .55); if (t > .86) l -= .5; else if (((floor(y) + i) & 1) && t > .4) l -= .12; return l; }, '#2a4a38', .2); });
});
def('tree_gnarled', 34, 44, 1, 0, (P) => {
  gs(P, 11, 3.5); const rp = '#4a3a2c', rd = RP('#3a2e24');
  P.cap(0, -1, -1, -8, 3, rp); P.cap(-1, -8, 2, -17, 2.4, rp); P.cap(2, -17, 0, -24, 2, rp); P.cyl(-5, -3, 10, 4, rp, 2);
  P.cap(-2, -12, -10, -21, 1.4, rd); P.cap(2, -18, 10, -26, 1.4, rd); P.cap(0, -22, -4, -30, 1.2, rd);
  const lp = '#44552e', lp2 = '#586a38', lp3 = '#33411f';
  lump(P, -11, -26, 7, 5, lp3, 3, .3); lump(P, 11, -29, 7, 5, lp3, 4, .3); lump(P, 0, -32, 9, 6, lp, 5, .35); lump(P, -9, -33, 7, 5, lp, 6, .35); lump(P, 8, -35, 7, 5, lp2, 7, .35); lump(P, -2, -38, 7, 4, lp2, 8, .35); lump(P, 14, -24, 3, 2, lp3, 9, .2);
  P.px(-1, -9, '#241c16'); P.px(0, -10, '#241c16'); P.px(1, -4, '#241c16');
});
def('bush_dry', 18, 14, 1, 0, (P) => {
  gs(P, 7, 2); lump(P, -3, -5, 5, 4, '#6a5a3a', 1, .4); lump(P, 3, -5, 5, 4, '#6a5a3a', 2, .4); lump(P, 0, -7, 5, 4, '#8a7848', 3, .4);
  P.px(-4, -9, '#3a2e1c'); P.px(2, -4, '#3a2e1c'); P.px(5, -9, '#a8985c'); P.px(-1, -11, '#a8985c'); P.px(-6, -5, '#3a2e1c'); P.line(-2, -3, -3, -1, '#3a2e1c');
});
def('bush_thorn', 20, 15, 1, 0, (P) => {
  gs(P, 8, 2); lump(P, -3, -5, 5, 4, '#2c3a2a', 11, .4); lump(P, 4, -5, 5, 4, '#2c3a2a', 12, .4); lump(P, 0, -7, 6, 4, '#3c4a34', 13, .4);
  for (const [x, y] of [[-7, -7], [-5, -11], [0, -12], [5, -11], [8, -7], [-2, -2], [3, -2], [7, -4]]) { P.px(x, y, '#d8d0c0'); }
  for (const [x, y] of [[-2, -9], [4, -8]]) P.px(x, y, '#9a3a5a');
});
function blades(P, x0, n, hmax, cols, s, spread) {
  for (let i = 0; i < n; i++) { const dx = round((i - (n - 1) / 2) * spread), hh = hmax - floor(H(i, s, 5) * 3), lean = (i - (n - 1) / 2) / n * 1.6; for (let j = 0; j < hh; j++) P.px(x0 + dx + round(lean * j * .5), -j, cols[j > hh * .6 ? 2 : j > 1 ? 1 : 0]); }
}
def('grass_tuft_a', 12, 9, 1, 0, (P) => { P.done = true; blades(P, 0, 5, 6, ['#2c4224', '#486a34', '#6e9448'], 1, 1.4); P.shadow(0, 0, 3, 1, .3); }, { nol: 1 });
def('grass_tuft_b', 12, 9, 1, 0, (P) => { P.done = true; blades(P, 0, 4, 5, ['#4a4a24', '#7a7a38', '#a8a458'], 2, 1.6); P.px(-3, 0, '#4a4a24'); P.px(3, 0, '#4a4a24'); }, { nol: 1 });
def('grass_ash', 12, 9, 1, 0, (P) => { P.done = true; blades(P, 0, 5, 6, ['#3a3432', '#625a56', '#8a827a'], 3, 1.3); P.px(2, -1, '#a8461a'); }, { nol: 1 });
def('flowers_pale', 12, 10, 1, 0, (P) => {
  P.done = true; blades(P, 0, 4, 4, ['#2c4224', '#486a34', '#6e9448'], 4, 1.8);
  for (const [x, y, c] of [[-3, -6, '#dcd8ec'], [0, -8, '#e8e4f4'], [3, -5, '#dcd8ec'], [-1, -5, '#c8c0e0']]) { P.px(x, y, c); P.px(x + 1, y, c); P.px(x, y - 1, c); P.px(x, y + 1, '#8a82a8'); }
  P.px(0, -7, '#e8c860');
}, { nol: 1 });
def('mushrooms', 18, 14, 2, 3, (P, f) => {
  const g = f ? .5 : .38; P.glow(0, -5, 8, '#30e0c0', g); P.glow(4, -5, 5, '#a060ff', g * .8); gs(P, 7, 2, .35);
  const m = (x, h, w, rp, st) => { P.cyl(x, -h, 2, h, '#c8c8b8'); P.fill(x - w + 1, -h - 3, x + w + 1, -h + 1, (X, Y) => { const nx = (X - x - 1) / w, ny = (Y + h + .5) / 2.2, q = nx * nx + ny * ny; return q > 1 ? null : lit(nx, ny, sqrt(1 - q)); }, rp); P.px(x - 1, -h - 1, '#e8fff8'); if (st) P.px(x + 1, -h - 2, '#e8fff8'); };
  m(-4, 4, 4, '#26b098', 1); m(2, 6, 3, '#8a50d0', 0); m(5, 3, 2, '#26b098', 0); m(-6, 2, 2, '#8a50d0', 0);
});
def('rock_a', 14, 10, 1, 0, (P) => { gs(P, 6, 2); rock(P, 0, 0, 5, 7, '#5e5c64', 1); });
def('rock_b', 16, 12, 1, 0, (P) => { gs(P, 7, 2); rock(P, -1, 0, 6, 9, '#6a6258', 2, ['#3f6b3a', '#56874a']); rock(P, 4, 0, 3, 4, '#5a5a62', 3); });
def('rock_c', 12, 9, 1, 0, (P) => { gs(P, 5, 2); rock(P, 0, 0, 4, 5, '#4e4a56', 4); P.px(-3, -1, '#2a2630'); });
def('boulder', 26, 22, 1, 0, (P) => { gs(P, 11, 3); rock(P, 0, 0, 10, 16, '#64626a', 5, ['#3f6b3a', '#56874a']); P.line(-4, -10, -2, -6, '#2c2a32'); P.line(-2, -6, -3, -3, '#2c2a32'); P.line(4, -12, 6, -9, '#2c2a32'); });
def('rubble', 20, 10, 1, 0, (P) => {
  gs(P, 8, 2); rock(P, -5, 0, 3, 4, '#5e5c64', 6); rock(P, 3, 0, 4, 5, '#6a6258', 7); rock(P, -1, 0, 3, 3, '#4e4a56', 8); rock(P, 7, 0, 2, 2, '#5e5c64', 9); P.px(-8, 0, '#8a867e'); P.px(9, 0, '#8a867e'); P.px(-2, 1, '#3a3640');
});
function crystal(P, f, base, hi, glow) {
  P.glow(0, -7, 10, glow, .3 + (f === 1 ? .08 : 0)); gs(P, 7, 2, .35);
  const sh = (cx, h, w, lean) => { const rp = RP(base); P.fill(cx - w - 1, -h - 1, cx + w + 1, 1, (x, y) => { const t = (-y) / h; if (t < 0 || t > 1.02) return null; const wd = w * (t < .7 ? 1 : (1 - t) / .3) + .3; const xl = x - cx - lean * t * h * .25; if (abs(xl) > wd) return null; return xl < -wd * .2 ? .7 : xl < wd * .3 ? .2 : -.35; }, rp); };
  sh(-4, 10, 2.6, -1); sh(3, 15, 3, 1); sh(7, 8, 2.2, 1); sh(-1, 7, 2, 0);
}
def('crystal_blue', 20, 24, 3, 4, (P, f) => { crystal(P, f, '#3a78d0', '#cfe8ff', '#5aa8ff'); P.outline(); const sp = [[2, -12], [3, -6], [-5, -8]][f]; P.px(sp[0], sp[1], '#fff'); P.px(sp[0], sp[1] - 1, '#bfe0ff'); P.px(4, -13 + f, '#9fd0ff'); });
def('crystal_red', 20, 24, 3, 4, (P, f) => { crystal(P, f, '#c0303c', '#ffd0d0', '#ff5060'); P.outline(); const sp = [[2, -12], [3, -6], [-5, -8]][(f + 1) % 3]; P.px(sp[0], sp[1], '#fff'); P.px(sp[0], sp[1] - 1, '#ffc0c8'); P.px(4, -13 + f, '#ff9aa4'); });
def('stalagmite', 14, 22, 1, 0, (P) => {
  gs(P, 5, 2); P.fill(-7, -20, 7, 1, (x, y) => { const t = -y / 18; if (t < 0 || t > 1.02) return null; const w = 5.2 * (1 - t) + .4; if (abs(x) > w) return null; let l = lit(x / 5, 0, .6); if ((floor(-y) % 5) === 0) l -= .35; return l; }, '#5a5660', .2);
});
def('log_fallen', 32, 14, 1, 0, (P) => {
  gs(P, 13, 3); const rp = RP('#5a4230');
  P.fill(-14, -9, 12, 0, (x, y) => { const ny = (y + 4.5) / 4.5; if (abs(ny) > 1) return null; return lit(0, ny * 1.1, .6); }, rp, .1);
  for (let i = 0; i < 6; i++) { const x = -12 + floor(H(i, 1, 4) * 22), y = -7 + floor(H(i, 2, 4) * 6); P.hl(x, y, 2, rp[1]); }
  P.ell(13, -4, 3, 4.5, '#8a6a46'); P.ell(13, -4, 1.5, 2.5, '#6e5236'); P.px(13, -4, '#4a3624');
  P.cap(-4, -8, -6, -12, 1, '#4a3626'); P.px(-8, -3, '#3f6b3a'); P.px(-9, -3, '#56874a'); P.px(-7, -3, '#3f6b3a');
});
def('stump', 16, 14, 1, 0, (P) => {
  gs(P, 6, 2); const rp = RP('#5a4230'); P.fill(-5, -9, 5, 1, (x, y) => { if (y > 0 || abs(x) > 5 - (y < -6 ? 0 : 0)) return null; if (y < -8) return null; return lit(x / 5, .3, .5); }, rp, .1);
  P.cap(-5, 0, -7, 1, 1, rp); P.cap(5, 0, 7, 1, 1, rp); P.ell(0, -8, 5.5, 2.6, '#8a6a46'); P.ell(0, -8, 3.4, 1.5, '#6e5236'); P.px(0, -8, '#4a3624'); P.hl(-2, -9, 2, '#b08a5c');
});
def('puddle', 20, 10, 1, 0, (P) => {
  P.done = true; for (let y = -3; y <= 3; y++) for (let x = -8; x <= 8; x++) { const q = (x * x) / 64 + (y * y) / 10 + (H(x, y, 3) - .5) * .25; if (q < 1) P.bl(x, y, q < .6 ? '#1c2c3c' : '#26384a', q < .6 ? .8 : .55); }
  P.px(-3, -1, '#8ab0c8'); P.px(-2, -1, '#6a90a8'); P.px(3, 1, '#6a90a8');
}, { ay: 5, nol: 1 });
function bone(P, ax, ay, bx, by, r) { P.cap(ax, ay, bx, by, r || 1, '#cfc7ae'); P.px(ax, ay - 1, '#e8e2cc'); }
function skull(P, cx, cy, r) { P.ell(cx, cy, r, r * .9, '#d6ceb4'); P.rect(cx - 1 - (r > 3 ? 1 : 0), cy, 2, 2, '#1c1612'); P.rect(cx + 1 + (r > 3 ? 0 : 0), cy, 2, 2, '#1c1612'); P.px(cx, cy + 2 + (r > 3 ? 1 : 0), '#2a2420'); P.hl(cx - 1, cy + 3, 3, '#b8b098'); }
def('bones_pile', 20, 12, 1, 0, (P) => { gs(P, 8, 2); bone(P, -7, -2, 6, -3, 1.2); bone(P, -5, -5, 5, -1, 1); bone(P, -2, -7, 3, 0, 1); skull(P, -1, -4, 3); bone(P, 5, -5, 8, -1, .8); P.px(7, -6, '#e8e2cc'); P.px(-8, -1, '#e8e2cc'); });
def('skull_pile', 20, 14, 1, 0, (P) => { gs(P, 8, 2); skull(P, -5, -3, 3); skull(P, 2, -3, 3); skull(P, 7, -2, 2); skull(P, -2, -8, 3); skull(P, 4, -8, 2); bone(P, -8, -1, 8, -1, .8); });
def('ribcage', 24, 18, 1, 0, (P) => {
  gs(P, 9, 2); P.cap(-9, -3, 9, -3, 1, '#cfc7ae');
  for (let i = 0; i < 5; i++) { const x = -7 + i * 3.5; for (let j = 0; j < 9; j++) { const t = j / 8, yy = -3 - sin(t * PI * .9) * (7 - i * .3), xx = x + (t - .3) * 2.5 * (i % 2 ? 1 : 1); P.px(xx, yy, j < 3 ? '#e8e2cc' : '#cfc7ae'); } }
  P.cap(-10, -4, -12, 0, 1, '#cfc7ae'); skull(P, -12, -3, 2);
});
def('rune_circle', 34, 24, 4, 5, (P, f) => {
  P.done = true; const cs = ['#3a2a78', '#6a50d0', '#9a80ff', '#6a50d0'], c = cs[f], c2 = cs[(f + 2) % 4];
  for (let a = 0; a < 120; a++) { const t = a / 120 * TAU; P.px(cos(t) * 14, sin(t) * 7, c); if (a % 2) P.px(cos(t) * 11.5, sin(t) * 5.6, c2); }
  for (let i = 0; i < 8; i++) { const t = i / 8 * TAU + PI / 8; const x = cos(t) * 12.5, y = sin(t) * 6.3; P.px(x, y - 1, c2); P.px(x, y, '#d8c8ff'); P.px(x, y + 1, c2); }
  P.line(-4, -2, 4, 2, c2); P.line(4, -2, -4, 2, c2); P.px(0, 0, f % 2 ? '#fff' : '#c8b8ff');
  for (let y = -6; y <= 6; y++) for (let x = -13; x <= 13; x++) { if (x * x / 169 + y * y / 42 < 1 && (x + y) % 2 === 0 && (x * 3 + y) % 5 === f) P.bl(x, y, '#8a6aff', .12); }
}, { ay: 12, nol: 1 });
def('cracks_decal', 18, 18, 1, 0, (P) => { P.done = true; const c = '#120c0e', h = '#4a4046'; for (const [x, y, dx, n] of [[-7, -2, 1, 11], [0, -1, 1, 7], [-3, 3, 1, 8]]) { let X = x, Y = y; for (let i = 0; i < n; i++) { P.px(X, Y, c); P.px(X, Y + 1, h); X += dx; const q = H(i, x, 9); Y += q < .35 ? 1 : q > .75 ? -1 : 0; if (i === 4 && x === -7) P.line(X, Y, X + 2, Y - 3, c); } } }, { ay: 9, nol: 1 });
function bloodSplat(P, s, pts) { P.done = true; for (const [cx, cy, r] of pts) for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) { const d = sqrt(x * x + y * y) + (H(x + cx, y + cy, s) - .5) * 2.4; if (d < r) P.bl(cx + x, cy + y, d < r * .5 ? '#5a0a0c' : '#7a1214', d < r * .5 ? .85 : .65); } }
def('blood_decal_a', 18, 14, 1, 0, (P) => { bloodSplat(P, 1, [[-1, 0, 4], [-6, 1, 2], [5, -1, 2.6], [2, 3, 1.6]]); P.px(-2, -1, '#b01c1c'); P.px(4, -2, '#b01c1c'); P.px(8, 2, '#7a1214'); }, { ay: 7, nol: 1 });
def('blood_decal_b', 18, 14, 1, 0, (P) => { bloodSplat(P, 2, [[0, 0, 3], [-4, -2, 1.6], [-7, 2, 1.5], [4, 2, 2], [7, -2, 1.3], [1, -4, 1.2]]); P.px(0, -1, '#b01c1c'); P.px(5, 1, '#b01c1c'); }, { ay: 7, nol: 1 });
def('scorch_decal', 20, 16, 1, 0, (P) => { P.done = true; for (let y = -6; y <= 6; y++) for (let x = -9; x <= 9; x++) { const q = x * x / 81 + y * y / 36 + (H(x, y, 5) - .5) * .4; if (q < 1) P.bl(x, y, q < .5 ? '#0c0808' : '#1c1412', q < .5 ? .8 : .5 - (bay(x, y) < .5 ? .15 : 0)); } for (const [x, y] of [[-2, 0], [3, 1], [-5, -2]]) P.px(x, y, '#a8461a'); }, { ay: 8, nol: 1 });
def('ash_pile', 18, 10, 1, 0, (P) => { gs(P, 7, 2, .3); lump(P, -2, -2, 6, 3.5, '#6a6460', 1, .5); lump(P, 4, -2, 4, 2.5, '#5a5450', 2, .5); P.px(-3, -4, '#9a948c'); P.px(1, -3, '#9a948c'); P.px(5, -1, '#a8461a'); P.px(-5, -1, '#3a3430'); });

/* ---- structures & props ---- */
function wood(P, x, y, w, h, col, s, vert) {
  const rp = RP(col); s = s || 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = vert ? i : j, v = vert ? j : i, r = floor(u / 3), m = u % 3, t = H(r, s, 3);
    let c = t < .3 ? mix(rp[2], rp[1], .3) : t > .7 ? mix(rp[2], rp[3], .25) : rp[2];
    if (m === 2) c = rp[1]; else if (m === 0 && r) c = mix(c, rp[3], .18);
    if (H(v, r, s + 9) < .05) c = rp[1];
    if (i === 0) c = mix(c, rp[3], .35); else if (j === h - 1 && !vert) c = rp[0]; else if (i === w - 1) c = rp[1];
    if (j === 0) c = mix(rp[3], rp[4], .3);
    P.px(x + i, y + j, c);
  }
}
function metal(P, x, y, w, h, col) { const rp = RP(col || '#4e5058'); P.rect(x, y, w, h, rp[2]); P.hl(x, y, w, rp[4]); if (h > 2) P.hl(x, y + h - 1, w, rp[1]); }
function nail(P, x, y) { P.px(x, y, '#b8b4a8'); }
function flame(P, cx, by, h, f, wd) {
  wd = wd || 3; const sw = [0, 1, 0, -1][f % 4], hh = h + [0, 1, 0, -1][(f + 1) % 4];
  for (let y = 0; y < hh; y++) { const t = y / hh, w = round(wd * sin(min(1, (t * .9 + .12)) * PI * .95) * (1 - t * .3) + .4) , off = round(sw * t * 1.4); for (let x = -w; x <= w; x++) { const d = abs(x) / (w + .5); let c = d > .75 || t > .85 ? '#c8380c' : d > .4 || t > .6 ? '#ff7a1a' : t > .25 ? '#ffc040' : '#fff0a0'; P.px(cx + x + off, by - y, c); } }
}
function litglow(P, cx, cy, r, f, col) { P.glow(cx, cy, r, col || '#ff9a30', .34 + [0, .06, 0, -.04][f % 4]); }
function ember(P, f, cx, by, n, sp) { for (let i = 0; i < n; i++) { const q = (f + i * 2) % 4, x = cx + round((H(i, 1, 5) - .5) * sp), y = by - 4 - q * 3 - i; if (q < 3) P.px(x + (q & 1), y, q === 0 ? '#ffd060' : '#ff7a1a'); } }

def('torch_wall', 20, 26, 4, 6, (P, f) => {
  litglow(P, 0, -12, 9, f); P.rect(-1, -10, 3, 9, '#5a3a22'); P.vl(-1, -10, 9, '#7a5232'); P.vl(1, -10, 9, '#3a2416'); metal(P, -2, -4, 5, 2, '#3a3c44'); metal(P, -2, -11, 5, 2, '#3a3c44'); P.px(0, -1, '#2a1a10'); P.px(0, 0, '#2a1a10');
  P.outline(); flame(P, 0, -12, 7, f, 2); P.px(0, -13, '#fff0a0');
}, { ay: 22 });
def('torch_stand', 20, 30, 4, 6, (P, f) => {
  litglow(P, 0, -22, 11, f); gs(P, 6, 2); P.cyl(-1, -18, 3, 18, '#5a3a22'); P.cap(-4, 0, 0, -3, .9, '#3a3c44'); P.cap(4, 0, 0, -3, .9, '#3a3c44');
  P.box(-4, -22, 8, 5, '#3e4048', 1); P.hl(-4, -22, 8, '#6a6c76');
  P.outline(); flame(P, 0, -23, 8, f, 3); ember(P, f, 0, -26, 2, 6);
}, { ay: 26 });
def('brazier', 22, 30, 4, 6, (P, f) => {
  litglow(P, 0, -17, 11, f); gs(P, 7, 2); P.cap(-5, 0, -2, -7, .9, '#2e3038'); P.cap(5, 0, 2, -7, .9, '#2e3038'); P.cap(0, 0, 0, -7, .9, '#2e3038');
  P.fill(-7, -14, 7, -6, (x, y) => { const nx = x / 7, ny = (y + 10) / 4; if (y < -13 && 0) return null; const q = nx * nx * .85 + (y > -10 ? ny * ny * .9 : 0); return y < -14 || q > 1 ? null : lit(nx, .3, .7); }, '#4a4c56');
  P.hl(-7, -14, 14, '#8a8c96'); P.hl(-6, -13, 12, '#16100c'); P.hl(-5, -9, 10, '#2a2c34');
  P.outline(); P.hl(-5, -14, 10, '#8a2a0c'); flame(P, 0, -15, 9, f, 4); ember(P, f, 0, -18, 3, 8);
}, { ay: 26 });
def('campfire', 24, 24, 4, 6, (P, f) => {
  litglow(P, 0, -6, 11, f); gs(P, 9, 3); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; rock(P, round(cos(t) * 8), round(sin(t) * 3.2) + 1, 2, 3, i % 2 ? '#5e5c64' : '#6a6258', i); }
  P.cap(-6, -1, 5, -4, 1.4, '#4a3524'); P.cap(5, 0, -5, -4, 1.4, '#5a4230'); P.cap(-2, -4, 2, 1, 1.2, '#3a2a1c');
  P.outline(); P.hl(-4, -3, 8, '#7a1c08'); flame(P, 0, -3, 9, f, 3); ember(P, f, 0, -6, 3, 8);
}, { ay: 20 });
def('lantern_post', 20, 36, 4, 5, (P, f) => {
  litglow(P, 0, -28, 11, f, '#ffb040'); gs(P, 5, 2); P.cyl(-1, -24, 3, 24, '#33353c'); P.box(-3, -2, 7, 3, '#44464e', 1); P.cap(0, -24, 4, -26, .8, '#33353c');
  P.box(-3, -33, 7, 9, '#2a2c34', 1); P.rect(-2, -31, 5, 6, '#ffc050'); P.hl(-3, -34, 7, '#6a6c76'); P.px(0, -35, '#6a6c76');
  P.outline(); const c = ['#fff0a0', '#ffe080', '#fff0a0', '#ffd070'][f]; P.rect(-1, -30, 3, 4, c); P.px(0, -29, '#fff');
}, { ay: 32 });
def('crate', 16, 16, 1, 0, (P) => {
  gs(P, 7, 2); wood(P, -6, -11, 13, 12, '#7a5a34', 1, false); P.rect(-6, -11, 13, 2, '#5a3e22'); P.hl(-6, -11, 13, '#a07a48');
  P.line(-5, -9, 5, 0, '#4a3220'); P.line(5, -9, -5, 0, '#4a3220'); P.vl(-6, -11, 12, '#5a3e22'); P.vl(6, -11, 12, '#4a3220'); P.hl(-6, 0, 13, '#3a2616'); nail(P, -5, -10); nail(P, 5, -10); nail(P, -5, -1); nail(P, 5, -1);
});
def('crate_stack', 24, 26, 1, 0, (P) => {
  gs(P, 11, 3); const cr = (x, y, w, h, col, s) => { wood(P, x, y, w, h, col, s, false); P.vl(x, y, h, '#a07a48'); P.hl(x, y, w, '#a07a48'); P.hl(x, y + h - 1, w, '#3a2616'); P.vl(x + w - 1, y, h, '#4a3220'); P.line(x + 1, y + 1, x + w - 2, y + h - 2, '#4a3220'); nail(P, x + 1, y + 1); nail(P, x + w - 2, y + h - 2); };
  cr(-10, -10, 11, 11, '#7a5a34', 2); cr(2, -9, 9, 10, '#6a4c2c', 3); cr(-7, -20, 10, 10, '#86643a', 4);
});
function barrel(P, x, s) {
  const rp = RP('#6a4a2c'); P.fill(x - 5, -15, x + 5, 1, (px, y) => { const t = (y + 7) / 7.4, nx = (px - x) / (5.2 - t * t * .6); if (abs(nx) > 1 || y > 0 || y < -14) return null; let l = lit(nx * .9, 0, .6); if (floor(px - x + 20) % 3 === 0) l -= .22; return l; }, rp);
  P.ell(x, -14, 4.4, 1.6, '#8a6a42'); P.ell(x, -14, 3, 1, '#5a3e24');
  for (const y of [-11, -3]) { P.hl(x - 5, y, 11, '#3a3c44'); P.hl(x - 5, y, 3, '#6a6c76'); P.hl(x - 5, y + 1, 11, '#24262c'); }
}
def('barrel', 14, 18, 1, 0, (P) => { gs(P, 6, 2); barrel(P, 0, 1); });
def('barrel_pair', 24, 20, 1, 0, (P) => { gs(P, 10, 3); barrel(P, -5, 1); barrel(P, 6, 2); });
function sack(P, x, y, w, h, col, s) { P.fill(x - w - 1, y - h - 1, x + w + 1, y + 1, (px, py) => { const t = (py - (y - h)) / h; if (t < 0 || t > 1) return null; const hw = w * (t < .25 ? .4 + t * 1.5 : 1 - (t - .25) * .15); const nx = (px - x) / hw; if (abs(nx) > 1) return null; return lit(nx, (t - .5), .5) + (H(floor(px), floor(py), s) - .5) * .15; }, col, .2); P.px(x, y - h + 1, '#3a2c1c'); P.hl(x - 1, y - h + 2, 3, '#5a4630'); }
def('sack', 14, 14, 1, 0, (P) => { gs(P, 5, 2); sack(P, 0, 0, 5, 9, '#a08a60', 1); });
def('sack_pile', 22, 16, 1, 0, (P) => { gs(P, 9, 2); sack(P, -5, 0, 5, 8, '#a08a60', 2); sack(P, 5, 0, 5, 9, '#8a7650', 3); sack(P, 0, -6, 5, 8, '#b09a6c', 4); });
function banner(P, f, col, emb) {
  const rp = RP(col); P.cap(-6, -22, 5, -22, 1, '#4a3220'); P.px(-7, -22, '#c8a840'); P.px(6, -22, '#c8a840'); P.hl(-5, -23, 10, '#7a5a34');
  for (let y = -21; y < -1; y++) { const t = (y + 21) / 20, sw = round(sin(t * 2.4 + f * PI) * 1.2 * t), hw = 4; const bot = y > -6 ? floor((y + 6)) : 0; for (let x = -hw; x <= hw; x++) { if (y > -4 && abs(x) < (y + 4) * 1.0 - (y + 4) * .0 && x * x <= 2 + (y + 4) * 2 - 6 + 4) { if (abs(x) < y + 5 && y > -3 && abs(x) < (y + 3) * 1.5) { } } let c = x < -2 ? rp[3] : x > 2 ? rp[1] : rp[2]; if (y === -21 || y === -20) c = rp[1]; if (((x + sw) & 3) === 0 && t > .1) c = mix(c, rp[1], .4); P.px(x + sw, y, c); } }
  // swallowtail cut
  for (let k = 0; k < 3; k++) { const sw = round(sin(.96 * 2.4 + f * PI) * 1.2); P.px(sw + (k ? k - 1 : 0) * 0, -2 + k, 0); }
  const sw2 = round(sin(.5 * 2.4 + f * PI) * .6), mid = -12;
  if (emb === 'cross') { P.vl(sw2, mid - 3, 7, '#e8c860'); P.hl(sw2 - 2, mid - 1, 5, '#e8c860'); }
  else if (emb === 'circle') { P.ell(sw2, mid, 2.5, 2.5, '#e8c860'); P.px(sw2, mid, rp[0]); }
  else if (emb === 'star') { P.px(sw2, mid - 2, '#f0e0a0'); P.px(sw2, mid + 2, '#f0e0a0'); P.hl(sw2 - 2, mid, 5, '#f0e0a0'); P.vl(sw2, mid - 1, 3, '#f0e0a0'); }
  else { P.line(sw2 - 2, mid - 2, sw2 + 2, mid + 2, '#e8c860'); P.line(sw2 + 2, mid - 2, sw2 - 2, mid + 2, '#e8c860'); }
}
function banner2(P, f, col, emb, trim) {
  const rp = RP(col), pole = '#4a3220';
  P.cap(-6, -22, 5, -22, 1, pole); P.px(-7, -22, '#d8b448'); P.px(6, -22, '#d8b448');
  for (let y = -21; y <= -2; y++) {
    const t = (y + 21) / 19, sw = round(sin(t * 2.2 + f * PI) * 1.3 * t);
    for (let x = -4; x <= 4; x++) {
      if (y > -6) { const k = y + 6; if (abs(x) < 1 + (k < 3 ? 0 : 0) && k > 2 - abs(x) * 0 && x === 0 && k > 2) continue; if (k > 0 && abs(x) < k * .9 - 2.2 && abs(x) < 2) continue; }
      let c = x < -2 ? rp[3] : x > 2 ? rp[1] : rp[2]; if (y <= -20) c = rp[1]; if (y === -19) c = rp[3]; if ((x + 4 + sw * 0) % 3 === 2 && y > -17) c = mix(c, rp[1], .35); if (y === -3 || (y === -2 && abs(x) > 1)) c = trim; if (abs(x) === 4) c = mix(c, trim, .3);
      P.px(x + sw, y, c);
    }
  }
  const s2 = round(sin(.45 * 2.2 + f * PI) * .6);
  if (emb === 'cross') { P.vl(s2, -16, 7, '#f0d878'); P.hl(s2 - 2, -14, 5, '#f0d878'); }
  else if (emb === 'circle') { P.ell(s2, -12, 2.4, 2.4, '#f0d878'); P.px(s2, -12, rp[0]); }
  else if (emb === 'star') { P.px(s2, -15, '#f0e0a0'); P.px(s2, -9, '#f0e0a0'); P.hl(s2 - 2, -12, 5, '#f0e0a0'); P.vl(s2, -14, 5, '#f0e0a0'); P.px(s2 - 1, -13, '#f0e0a0'); P.px(s2 + 1, -11, '#f0e0a0'); }
  else { P.line(s2 - 2, -15, s2 + 2, -10, '#e0c070'); P.line(s2 + 2, -15, s2 - 2, -10, '#e0c070'); }
}
def('banner_red', 14, 28, 2, 2, (P, f) => banner2(P, f, '#a02028', 'cross', '#d8b448'), { ay: 25 });
def('banner_blue', 14, 28, 2, 2, (P, f) => banner2(P, f, '#2a4ea0', 'circle', '#d8b448'), { ay: 25 });
def('banner_gold', 14, 28, 2, 2, (P, f) => banner2(P, f, '#b8902c', 'star', '#6a3a14'), { ay: 25 });
def('banner_purple', 14, 28, 2, 2, (P, f) => banner2(P, f, '#6a2a98', 'eye', '#d8b448'), { ay: 25 });
def('signpost', 20, 28, 1, 0, (P) => {
  gs(P, 5, 2); P.cyl(-1, -22, 3, 23, '#5a3e24'); wood(P, -8, -22, 17, 7, '#7a5a34', 3, false); P.px(8, -21, 0); P.px(8, -16, 0); P.px(9, -19, '#7a5a34'); P.px(9, -18, '#7a5a34'); P.px(8, -22, 0);
  P.hl(-6, -19, 4, '#2a1a0e'); P.hl(-1, -19, 5, '#2a1a0e'); P.px(-5, -18, '#2a1a0e'); nail(P, -7, -21); nail(P, 7, -21);
  wood(P, -5, -13, 11, 5, '#6a4a2c', 5, false); P.px(-6, -12, 0); P.px(-6, -11, 0); P.hl(-3, -11, 6, '#2a1a0e');
});
function fpost(P, x, h) { P.cyl(x - 1, -h, 3, h + 1, '#6a4a2c'); P.px(x, -h - 1, '#8a6a44'); P.hl(x - 1, -h, 3, '#9a7a4c'); }
def('fence_h', 20, 18, 1, 0, (P) => { gs(P, 9, 1.5, .3); for (const y of [-11, -5]) { wood(P, -10, y, 20, 3, '#6a4a2c', 2 + y, false); P.hl(-10, y + 2, 20, '#3a2616'); } fpost(P, -8, 13); fpost(P, 0, 13); fpost(P, 8, 13); }, { ay: 14 });
def('fence_v', 10, 24, 1, 0, (P) => { gs(P, 3, 1.5, .3); for (const y of [-20, 0]) fpost(P, 0, y === 0 ? 9 : 9 + 20 - 0 - 20); P.fill(-1, -17, 1, -3, (x, y) => 0.1, '#6a4a2c'); P.vl(-1, -19, 19, '#8a6a44'); P.vl(0, -19, 19, '#6a4a2c'); P.vl(1, -19, 19, '#3a2616'); P.vl(-1, -13, 12, '#8a6a44'); fpost(P, 0, 8); P.cap(0, -19, 0, -19, 1, '#6a4a2c'); fpost(P, 0, 28); }, { ay: 20 });
def('fence_post', 10, 18, 1, 0, (P) => { gs(P, 4, 1.5, .3); fpost(P, 0, 13); P.px(0, -9, '#3a2616'); P.px(0, -8, '#3a2616'); });
def('gate_arch', 36, 36, 1, 0, (P) => {
  gs(P, 15, 3); for (const x of [-13, 9]) { P.box(x, -30, 6, 31, '#6a6258', 0); P.hl(x - 1, -31, 8, '#8a8274'); P.hl(x - 1, -30, 8, '#4a443c'); for (let y = -26; y < 0; y += 6) P.hl(x, y, 6, '#3e382f'); }
  P.fill(-14, -34, 14, -22, (x, y) => { const nx = x / 14, ny = (y + 22) / 11; return y > -22 || nx * nx + (y > -30 ? 0 : ny * ny) > 1.0 && y < -30 ? null : (y > -28 && abs(x) < 8 ? null : lit(nx, ny * .6, .5)); }, '#6a6258');
  for (let x = -7; x <= 7; x += 3) { P.vl(x, -27 + floor(abs(x) / 4), 26 - floor(abs(x) / 4), '#3a3c44'); P.px(x, -28 + floor(abs(x) / 4), '#9a9ca6'); }
  P.hl(-8, -20, 17, '#3a3c44'); P.hl(-8, -10, 17, '#3a3c44');
}, { ay: 32 });
def('well', 24, 28, 1, 0, (P) => {
  gs(P, 10, 3); P.fill(-9, -9, 9, 1, (x, y) => { const nx = x / 9; if (abs(nx) > 1) return null; return lit(nx, (y + 4) / 5 * .4, .6) - (y > -1 ? .4 : 0) - (floor(y + 20) % 4 === 0 ? .2 : 0) + (((floor(x + 30) + (floor((y + 20) / 4) & 1) * 2) % 4) === 0 ? -.25 : 0); }, '#6a6258', .2);
  P.ell(0, -9, 9, 3.4, '#8a8274'); P.ell(0, -9, 7, 2.4, '#16120e'); P.hl(-6, -10, 6, '#2a241c');
  P.cyl(-8, -22, 2, 14, '#5a3e24'); P.cyl(7, -22, 2, 14, '#5a3e24'); P.cap(0, -21, 0, -16, .5, '#6a4a2c');
  for (let i = 0; i < 12; i++) { const x = -11 + i * 2, y = -27 + abs(i - 5.5) * .0 + floor(abs(x) * .35); P.rect(x, -23 - (6 - floor(abs(x) / 2)) + 4, 2, 4, i % 2 ? '#7a3a2a' : '#8a4a32'); }
  P.hl(-2, -15, 5, '#2a1a0e'); P.rect(-1, -14, 3, 2, '#7a5a34'); P.vl(0, -21, 6, '#a89870');
});
def('cart', 32, 24, 1, 0, (P) => {
  gs(P, 13, 3); wood(P, -12, -12, 22, 8, '#7a5a34', 2, false); P.hl(-13, -13, 24, '#5a3e22'); P.vl(-13, -13, 10, '#5a3e22'); P.vl(10, -13, 10, '#3a2616');
  P.cap(10, -8, 16, -5, .8, '#4a3220'); P.cap(10, -5, 15, -3, .6, '#4a3220');
  for (const wx of [-4, 5]) { P.ell(wx, -5, 5.5, 5.5, '#4a3220'); P.ell(wx, -5, 3.8, 3.8, '#16100c'); P.ell(wx, -5, 1.4, 1.4, '#8a6a44'); P.line(wx - 3, -5, wx + 3, -5, '#6a4a2c'); P.line(wx, -8, wx, -2, '#6a4a2c'); }
  P.rect(-10, -14, 6, 2, '#a89870'); P.rect(-3, -15, 5, 3, '#8a7a50');
});
def('tent', 32, 28, 1, 0, (P) => {
  gs(P, 13, 3); P.fill(-15, -24, 15, 1, (x, y) => { const t = (y + 24) / 24; if (t < 0 || t > 1.04) return null; const w = 14 * t + .5; if (abs(x) > w) return null; if (t > .3 && abs(x) < (t - .3) * 7 && y > -16 && abs(x) < 1 + (t - .45) * 8) return -2; let l = x < -w * .1 ? .55 : -.1; if (floor(x + 30) % 5 === 0) l -= .2; return l; }, '#8a7a58');
  P.fill(-6, -15, 6, 1, (x, y) => { const t = (y + 15) / 15; return abs(x) < t * 5.4 + .5 && y > -15 ? lit(0, -.7, 0) : null; }, '#0e0a08'); P.px(0, -25, '#8a6a44'); P.vl(0, -25, 3, '#5a3e24'); P.line(-15, 0, -12, -6, '#5a4a30');
  P.hl(-14, -2, 5, '#4a3e28'); P.hl(9, -2, 6, '#4a3e28');
});
def('anvil_prop', 18, 16, 1, 0, (P) => { gs(P, 7, 2); P.cyl(-3, -5, 7, 5, '#5a3e24'); P.hl(-3, -5, 7, '#8a6a44'); P.box(-4, -9, 9, 4, '#4a4c56', 0); P.poly([-8, -10, -4, -12, 6, -12, 5, -9, -4, -9], '#6a6c76'); P.hl(-5, -12, 10, '#aeb0ba'); P.px(-8, -10, '#8a8c96'); P.hl(-3, -10, 8, '#2a2c34'); });
def('weapon_rack', 24, 24, 1, 0, (P) => {
  gs(P, 10, 2); P.cyl(-10, -17, 3, 18, '#5a3e24'); P.cyl(8, -17, 3, 18, '#5a3e24'); wood(P, -10, -18, 21, 3, '#6a4a2c', 4, false); wood(P, -10, -7, 21, 2, '#6a4a2c', 5, false);
  P.cap(-6, -17, -6, -4, .5, '#aeb0ba'); P.px(-6, -16, '#e8eaf2'); P.cap(-6, -4, -6, -2, .8, '#4a3220'); P.hl(-8, -6, 5, '#8a6a30');
  P.cap(0, -19, 0, -3, .5, '#7a5a34'); P.poly([0, -24, -1.5, -19, 1.5, -19], '#c8cad4'); P.cap(5, -16, 5, -4, .5, '#aeb0ba'); P.cap(5, -4, 5, -2, .8, '#4a3220'); P.hl(3, -6, 5, '#8a6a30'); P.ell(-3, -9, 1.5, 1.5, '#7a2a20');
});
def('bookshelf', 22, 28, 1, 0, (P) => {
  gs(P, 9, 2); wood(P, -9, -24, 19, 25, '#5a3e24', 6, true); P.rect(-7, -22, 15, 6, '#1c140e'); P.rect(-7, -14, 15, 6, '#1c140e'); P.rect(-7, -6, 15, 5, '#1c140e');
  const cols = ['#8a2a2a', '#2a4a8a', '#3a6a3a', '#8a6a2a', '#5a2a6a', '#a8a090'];
  [[-22, 6], [-14, 6], [-6, 5]].forEach(([y, h], r) => { let x = -7; for (let i = 0; x < 7; i++) { const w = 2 + floor(H(i, r, 7) * 2), hh = h - 1 - floor(H(i, r, 8) * 2); const c = RP(cols[floor(H(i, r, 9) * 6)]); P.rect(x, y + h - hh - 0, w, hh, c[2]); P.vl(x, y + h - hh, hh, c[3]); P.px(x + w - 1, y + h - hh, c[1]); P.hl(x, y + h - hh, w, c[4]); x += w; } });
  P.hl(-9, -25, 19, '#8a6a44');
});
def('table', 22, 16, 1, 0, (P) => { gs(P, 9, 2); P.cyl(-9, -7, 2, 8, '#4a3220'); P.cyl(8, -7, 2, 8, '#4a3220'); wood(P, -10, -11, 21, 5, '#7a5a34', 7, false); P.hl(-10, -11, 21, '#a07a48'); P.hl(-10, -6, 21, '#3a2616'); P.rect(-4, -13, 3, 2, '#c8c0a0'); P.px(-3, -14, '#e8e0c0'); P.rect(3, -14, 2, 3, '#8a8a92'); P.px(3, -14, '#c8c8d0'); });
def('chair', 14, 18, 1, 0, (P) => { gs(P, 5, 2); P.cyl(-4, -6, 2, 7, '#4a3220'); P.cyl(3, -6, 2, 7, '#4a3220'); wood(P, -5, -9, 11, 4, '#6a4a2c', 8, false); P.cyl(-5, -17, 2, 9, '#5a3e24'); P.cyl(4, -17, 2, 9, '#5a3e24'); wood(P, -5, -16, 11, 4, '#6a4a2c', 9, false); });
def('bed', 24, 18, 1, 0, (P) => { gs(P, 10, 2); wood(P, -11, -9, 22, 9, '#5a3e24', 3, false); P.cyl(-11, -13, 3, 14, '#4a3220'); P.cyl(9, -11, 3, 12, '#4a3220'); P.box(-9, -12, 17, 5, '#8a2a3a', 1); P.hl(-9, -12, 17, '#c05a68'); P.box(-9, -13, 6, 4, '#d8d0bc', 1); P.hl(-3, -9, 11, '#5a1a24'); });
function tomb(P, kind) {
  gs(P, 6, 2); const rp = '#6a6a72';
  if (kind === 'a') { P.fill(-6, -16, 6, 1, (x, y) => { const nx = x / 5.5; if (abs(nx) > 1 || y > 0) return null; if (y < -11 && nx * nx + ((y + 11) / 4.5) ** 2 > 1) return null; return lit(nx, 0, .6); }, rp, .2); P.hl(-3, -9, 7, '#3c3c44'); P.hl(-2, -7, 5, '#3c3c44'); P.vl(0, -13, 4, '#3c3c44'); P.hl(-1, -12, 3, '#3c3c44'); P.px(-5, -2, '#3f6b3a'); P.px(-4, -1, '#56874a'); P.px(-5, -1, '#3f6b3a'); }
  else { P.fill(-6, -13, 6, 1, (x, y) => { if (y > 0 || y < -13) return null; const nx = (x + (y + 13) * .06) / 5.5; if (abs(nx) > 1) return null; if (y < -9 && abs(x) > 5 - (y + 13)) return null; if (y < -10 && x > 1) return null; return lit(nx, .2, .5) - (x > 2 && y < -3 ? .1 : 0); }, '#64646c', .2); P.line(1, -11, -1, -6, '#26262c'); P.line(-1, -6, 2, -3, '#26262c'); P.hl(-3, -7, 3, '#3c3c44'); P.rect(-7, -1, 14, 2, '#3a3a40'); P.hl(-7, -1, 14, '#6a6a72'); }
}
def('tombstone_a', 16, 22, 1, 0, (P) => tomb(P, 'a'));
def('tombstone_b', 16, 20, 1, 0, (P) => tomb(P, 'b'));
def('tombstone_cross', 16, 24, 1, 0, (P) => { gs(P, 6, 2); P.box(-3, -5, 7, 6, '#62626a', 0); P.box(-1, -20, 3, 16, '#6a6a72', 0); P.box(-5, -16, 11, 3, '#6a6a72', 0); P.hl(-5, -16, 11, '#9a9aa4'); P.hl(-1, -21, 3, '#9a9aa4'); P.px(0, -9, '#3c3c44'); P.px(0, -8, '#3c3c44'); P.px(-2, -2, '#3f6b3a'); P.px(3, -1, '#56874a'); });
def('grave_mound', 24, 14, 1, 0, (P) => { gs(P, 10, 2); lump(P, 0, -2, 10, 5, '#4a3a2c', 5, .5); P.fill(-9, -3, 9, 1, () => null, '#000'); P.px(-5, -5, '#6a5a44'); P.px(3, -4, '#6a5a44'); P.px(6, -3, '#2a2018'); P.px(-7, -2, '#3f6b3a'); P.px(-6, -2, '#56874a'); P.box(-2, -9, 5, 7, '#6a6a72', 0); P.hl(-2, -9, 5, '#9a9aa4'); P.px(0, -6, '#3c3c44'); P.px(0, -5, '#3c3c44'); P.hl(-1, -7, 3, '#3c3c44'); });

/* =========================== PUBLIC API: objects / sheets =========================== */
function bakeObj(d) {
  const c = cv(d.w * d.n, d.h);
  for (let f = 0; f < d.n; f++) { const P = new Pn(d.w, d.h, d.ax, d.ay); d.fn(P, f, d.n); if (!d.nol && !P.done) P.outline(); blit(c, P, f * d.w, 0); }
  return c;
}
T.obj = function (key) {
  try {
    const d = OB[key]; if (!d) return null;
    if (!d.info) { d.info = { cv: bakeObj(d), w: d.w, h: d.h, frames: d.n, fps: d.fps, ax: d.ax, ay: d.ay }; }
    return d.info;
  } catch (e) { (T._errs = T._errs || {})[key] = String(e && e.stack || e); return null; }
};
T.objKeys = function () { return OBK.slice(); };
function flashCv(d, o) {
  if (d.fl) return d.fl; const c = cv(o.cv.width, o.cv.height), g = c.getContext('2d'); g.drawImage(o.cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return d.fl = c;
}
T.drawObj = function (ctx, key, x, y, t, opts) {
  try {
    const o = T.obj(key); if (!o || !ctx) return false; const d = OB[key];
    const n = o.frames, f = n > 1 && o.fps ? ((floor((t || 0) * o.fps) % n) + n) % n : 0, op = opts || {};
    x = floor(x); y = floor(y);
    const al = op.alpha === undefined ? 1 : op.alpha, sv = ctx.globalAlpha;
    const dr = (img, a) => {
      ctx.globalAlpha = sv * a;
      if (op.flip) { ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(img, f * o.w, 0, o.w, o.h, -(o.w - o.ax), y - o.ay, o.w, o.h); ctx.restore(); }
      else ctx.drawImage(img, f * o.w, 0, o.w, o.h, x - o.ax, y - o.ay, o.w, o.h);
    };
    dr(o.cv, al); if (op.flash > 0) dr(flashCv(d, o), min(1, op.flash) * al);
    ctx.globalAlpha = sv; return true;
  } catch (e) { return false; }
};

/* debug contact sheets */
function labelCv(c, txt, x, y) { const g = c.getContext('2d'); g.font = '9px monospace'; g.fillStyle = '#cfc8e0'; g.fillText(txt, x, y); }
T.sheet = function (kind, theme) {
  try {
    const S = 3;
    if (kind === 'objs') {
      const keys = Array.isArray(theme) ? theme : T.objKeys(), W = 1500, pad = 6; let x = pad, y = pad, rowH = 0; const pos = [];
      for (const k of keys) { const o = T.obj(k); if (!o) continue; const cw = max(o.w * S, k.length * 6 + 4) + pad; if (x + cw > W) { x = pad; y += rowH + pad; rowH = 0; } pos.push([k, o, x, y]); x += cw; rowH = max(rowH, o.h * S + 12); }
      const c = cv(W, y + rowH + pad), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#3a3640'; g.fillRect(0, 0, W, c.height);
      for (const [k, o, px, py] of pos) { g.fillStyle = '#4a4650'; g.fillRect(px - 2, py - 2, o.w * S + 4, o.h * S + 4); g.drawImage(o.cv, 0, 0, o.w, o.h, px, py, o.w * S, o.h * S); labelCv(c, k, px, py + o.h * S + 9); g.fillStyle = '#f0f'; g.fillRect(px + o.ax * S, py + o.ay * S, 2, 2); }
      return c;
    }
    if (kind === 'blds') {
      const ks = ['shop', 'smith', 'stash', 'guild', 'portalhall', 'merc', 'arena', 'quest', 'rewards', 'awaken', 'house'], c = cv(3 * 80 * 2 + 40, 4 * (48 * 2 + 14) + 10), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#4c4439'; g.fillRect(0, 0, c.width, c.height);
      ks.forEach((k, i) => { const b = T.building(k, 5, 3), X = (i % 3) * 180 + 10, Y = floor(i / 3) * 110 + 4; if (b) g.drawImage(b, X, Y, 160, 96); labelCv(c, k, X, Y + 106); });
      return c;
    }
    const th = theme && TD[theme] ? [theme] : THEMES, c = cv(16 * 16 * S / 2 + 20, th.length * (16 * S * 5 + 20)), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
    let y = 4; const s2 = S / 1.5;
    for (const t of th) { for (let v = 0; v < 12; v++) g.drawImage(T.floor(t, v), v * 16 * s2, y, 16 * s2, 16 * s2); y += 16 * s2 + 3; for (let m = 0; m < 16; m++) g.drawImage(T.wall(t, m, 0), m * 16 * s2, y, 16 * s2, 16 * s2); y += 16 * s2 + 3; for (let f = 0; f < 4; f++) g.drawImage(T.hazard(t, f), f * 16 * s2, y, 16 * s2, 16 * s2); g.drawImage(T.door(t, 0), 5 * 16 * s2, y, 16 * s2, 16 * s2); g.drawImage(T.door(t, 1), 6 * 16 * s2, y, 16 * s2, 16 * s2); y += 16 * s2 + 14; }
    return c;
  } catch (e) { return null; }
};

})();
