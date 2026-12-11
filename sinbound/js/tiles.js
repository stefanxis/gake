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
const EXT = T.ext = T.ext || {}; /* tiles2.js registers {floor(v),wall(mask,v),hazard(f),door(open)} -> canvases, per new theme id */
T.floor = function (theme, variant) { try { const th = tnm(theme), v = md(variant, 12), X = EXT[th]; return memo('f' + th + v, () => X && X.floor ? X.floor(v) : mkFloor(th, v)); } catch (e) { return null; } };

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
    const X = EXT[th]; return memo('w' + th + mask + '_' + v, () => { if (X && X.wall) return X.wall(mask, v); const P = new Pn(16, 16); (face ? wFace : wTop)(P, TD[th], mask, v, th); return pcv(P); });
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
      if (EXT[th] && EXT[th].hazard) return EXT[th].hazard(f);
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
      if (EXT[th] && EXT[th].door) return EXT[th].door(o);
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
function def(key, w, h, n, fps, fn, o) { o = o || {}; w += 2; h += 5; OBK.push(key); OB[key] = { key, w, h, n, fps, fn, ax: o.ax !== undefined ? o.ax + 1 : w >> 1, ay: o.ay !== undefined ? o.ay + 5 : h - 3, nol: !!o.nol, cv: null }; }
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
def('tree_dead', 26, 36, 1, 0, (P) => {
  gs(P, 8, 3); const rp = '#4d4036', rd = RP('#3c3129');
  P.cyl(-2, -16, 4, 17, rp); P.cyl(-3, -3, 6, 4, rp); P.cap(-3, -1, -5, 1, 1, rp); P.cap(3, -1, 5, 1, 1, rp);
  P.cap(0, -14, -8, -25, 1, rd); P.cap(-5, -20, -11, -22, .8, rd); P.cap(-7, -23, -6, -29, .8, rd);
  P.cap(0, -16, 6, -27, 1, rd); P.cap(4, -22, 10, -23, .8, rd); P.cap(5, -25, 4, -30, .8, rd); P.cap(0, -18, 0, -30, 1, rd);
  P.px(-1, -9, '#2a211b'); P.px(-1, -8, '#2a211b'); P.px(1, -12, '#2a211b');
});
def('tree_ash', 26, 36, 2, 3, (P, f) => {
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
def('tree_gnarled', 38, 46, 1, 0, (P) => {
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
  const mid = (n - 1) / 2;
  for (let i = 0; i < n; i++) {
    const dx = round((i - mid) * spread), hh = max(2, round(hmax - abs(i - mid) * 1.2 - H(i, s, 5) * 2)), ln = (i - mid) / max(1, mid) * 2.2;
    for (let j = 0; j < hh; j++) { const t = j / hh, X = x0 + dx + round(ln * t * t * 2); P.px(X, -j, cols[t > .66 ? 2 : t > .25 ? 1 : 0]); if (t > .5 && i < mid) P.px(X, -j, cols[2]); }
    if (hh > 4) P.px(x0 + dx + round(ln * 2), -hh, mix(cols[2], '#ffffff', .25));
  }
  P.rect(x0 - 3, 0, 7, 1, cols[0]); P.px(x0 - 4, 1, 0); P.shadow(x0, 1, 4, 1, .35);
}
def('grass_tuft_a', 14, 11, 1, 0, (P) => { P.done = true; blades(P, 0, 7, 8, ['#24401e', '#44703a', '#78a850'], 1, 1.5); }, { nol: 1, ay: 8 });
def('grass_tuft_b', 14, 11, 1, 0, (P) => { P.done = true; blades(P, 0, 6, 7, ['#4a4220', '#847a38', '#b8ac5c'], 2, 1.7); }, { nol: 1, ay: 8 });
def('grass_ash', 14, 11, 1, 0, (P) => { P.done = true; blades(P, 0, 7, 8, ['#2e2826', '#5a524e', '#8c847c'], 3, 1.5); P.px(2, -2, '#d8561a'); P.px(-3, -1, '#a8461a'); }, { nol: 1, ay: 8 });
def('flowers_pale', 14, 13, 1, 0, (P) => {
  P.done = true; blades(P, 0, 6, 5, ['#24401e', '#44703a', '#78a850'], 4, 1.8);
  for (const [x, y] of [[-4, -8], [0, -10], [4, -7], [-1, -6]]) { P.vl(x, y + 1, -y - 1, '#44703a'); P.px(x - 1, y, '#e4e0f4'); P.px(x + 1, y, '#e4e0f4'); P.px(x, y - 1, '#e4e0f4'); P.px(x, y + 1, '#c8c0e0'); P.px(x, y, '#f0c860'); }
}, { nol: 1, ay: 10 });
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
function bone(P, ax, ay, bx, by) {
  P.line(ax, ay + 1, bx, by + 1, '#8a8068'); P.line(ax, ay, bx, by, '#d6ceb4'); P.line(ax, ay - 1, bx, by - 1, '#ece6d0');
  for (const [x, y] of [[ax, ay], [bx, by]]) { P.px(x - 1, y, '#d6ceb4'); P.px(x + 1, y, '#d6ceb4'); P.px(x, y - 1, '#ece6d0'); P.px(x, y + 1, '#a89f86'); }
}
const SKL = ['.LLLLL.', 'LLLLLLs', 'LooLoos', 'LooLoos', '.LLoLs.', '..LsLs.'];
function skull(P, x, y, sc) { SKL.forEach((r, j) => { for (let i = 0; i < 7; i++) { const c = r[i]; if (c === '.') continue; P.px(x + i, y + j, c === 'L' ? (j < 2 && i < 3 ? '#ece6d0' : '#d6ceb4') : c === 's' ? '#a89f86' : '#1a1410'); } }); }
def('bones_pile', 22, 12, 1, 0, (P) => { gs(P, 9, 2); bone(P, -8, -1, 6, -3); bone(P, -6, -6, 7, 0); bone(P, -3, -2, 4, -7); skull(P, -9, -7); bone(P, 5, -5, 9, -2); P.px(8, -7, '#ece6d0'); });
def('skull_pile', 22, 14, 1, 0, (P) => { gs(P, 9, 2); bone(P, -9, -1, 9, -1); skull(P, -9, -7); skull(P, 3, -7); skull(P, -3, -12); skull(P, -4, -6); P.px(9, -4, '#ece6d0'); });
def('ribcage', 26, 18, 1, 0, (P) => {
  gs(P, 10, 2); for (let i = 0; i < 5; i++) { const x = -9 + i * 4.2, hh = 9 - abs(i - 2) * 1.2; for (let a = 0; a <= 12; a++) { const t = a / 12 * PI; const X = x + (1 - cos(t)) * 1.6 - 1, Y = -2 - sin(t) * hh; P.px(X, Y, a < 5 ? '#ece6d0' : '#d6ceb4'); P.px(X + 1, Y + 1, '#8a8068'); } }
  P.hl(-11, -2, 24, '#d6ceb4'); P.hl(-11, -1, 24, '#8a8068'); for (let i = 0; i < 6; i++) P.px(-10 + i * 4, -3, '#ece6d0'); skull(P, -14, -7);
}, { w: 30 });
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
function banner2(P, f, col, emb, trim) {
  const rp = RP(col), pole = '#4a3220';
  P.cap(-6, -22, 5, -22, 1, pole); P.px(-7, -22, '#d8b448'); P.px(6, -22, '#d8b448');
  for (let y = -21; y <= -2; y++) {
    const t = (y + 21) / 19, sw = round(sin(t * 2.2 + f * PI) * 2.6 * t);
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
def('fence_v', 12, 24, 1, 0, (P) => { gs(P, 3, 2, .3); fpost(P, 0, 18); P.rect(-2, -22, 2, 17, '#7a5a34'); P.vl(-2, -22, 17, '#a07a48'); P.vl(-1, -22, 17, '#6a4a2c'); P.vl(1, -17, 12, '#3a2616'); P.rect(1, -16, 2, 12, '#6a4a2c'); P.vl(1, -16, 12, '#8a6a44'); P.vl(2, -16, 12, '#4a3220'); fpost(P, 0, 8); P.hl(-1, -9, 3, '#9a7a4c'); }, { ay: 20 });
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
  gs(P, 13, 3); P.cap(8, -8, 17, -4, .8, '#4a3220'); P.cap(8, -5, 16, -2, .7, '#5a3e24');
  wood(P, -13, -14, 24, 9, '#7a5a34', 2, false); P.hl(-14, -15, 26, '#a07a48'); P.hl(-14, -5, 26, '#3a2616'); P.vl(-14, -15, 11, '#5a3e22'); P.vl(11, -15, 11, '#3a2616');
  sack(P, -7, -14, 4, 5, '#a08a60', 2); sack(P, 1, -14, 4, 6, '#8a7650', 3); P.rect(5, -17, 5, 3, '#6a4a2c');
  P.ell(-1, -6, 6.5, 6.5, '#4a3220'); P.ell(-1, -6, 4.8, 4.8, '#14100c'); for (let k = 0; k < 4; k++) { const a = k * PI / 4; P.line(-1 - cos(a) * 5, -6 - sin(a) * 5, -1 + cos(a) * 5, -6 + sin(a) * 5, '#7a5a34'); } P.ell(-1, -6, 1.5, 1.5, '#9a7a4c');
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
def('tombstone_b', 16, 20, 1, 0, (P) => { gs(P, 6, 2); P.rect(-7, -2, 15, 3, '#4a4a52'); P.hl(-7, -2, 15, '#7a7a84'); P.fill(-5, -15, 5, -1, (x, y) => { if (y < -14) return null; if (x > 1 && y < -10 + (x - 1) * 1.5) return null; if (abs(x) > 4.8) return null; return lit(x / 5, .1, .5); }, '#6a6a72', .2); P.line(1, -11, 0, -8, '#26262c'); P.line(0, -8, 2, -5, '#26262c'); P.hl(-3, -10, 3, '#3c3c44'); P.hl(-3, -8, 4, '#3c3c44'); P.px(-4, -3, '#3f6b3a'); P.px(3, -3, '#56874a'); });
def('tombstone_cross', 16, 24, 1, 0, (P) => { gs(P, 6, 2); P.box(-3, -5, 7, 6, '#62626a', 0); P.box(-1, -20, 3, 16, '#6a6a72', 0); P.box(-5, -16, 11, 3, '#6a6a72', 0); P.hl(-5, -16, 11, '#9a9aa4'); P.hl(-1, -21, 3, '#9a9aa4'); P.px(0, -9, '#3c3c44'); P.px(0, -8, '#3c3c44'); P.px(-2, -2, '#3f6b3a'); P.px(3, -1, '#56874a'); });
def('grave_mound', 24, 14, 1, 0, (P) => { gs(P, 10, 2); lump(P, 0, -2, 10, 5, '#4a3a2c', 5, .5); P.fill(-9, -3, 9, 1, () => null, '#000'); P.px(-5, -5, '#6a5a44'); P.px(3, -4, '#6a5a44'); P.px(6, -3, '#2a2018'); P.px(-7, -2, '#3f6b3a'); P.px(-6, -2, '#56874a'); P.box(-2, -9, 5, 7, '#6a6a72', 0); P.hl(-2, -9, 5, '#9a9aa4'); P.px(0, -6, '#3c3c44'); P.px(0, -5, '#3c3c44'); P.hl(-1, -7, 3, '#3c3c44'); });

function stoneBlk(P, x, y, w, h, col, s, rows) {
  const rp = RP(col); rows = rows || 5;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const r = floor(j / rows), off = (r & 1) * 3, bj = j % rows === rows - 1, bi = (i + off + (H(r, s, 2) * 4 | 0)) % 7 === 0, t = H(floor((i + off) / 7), r, s);
    let c = t < .3 ? mix(rp[2], rp[1], .3) : t > .7 ? mix(rp[2], rp[3], .22) : rp[2]; if (bj) c = rp[1]; else if (bi) c = mix(c, rp[1], .6);
    const u = (i + .5) / w; if (u < .22) c = mix(c, rp[4], .3); else if (u > .8) c = mix(c, rp[0], .35);
    P.px(x + i, y + j, c);
  }
}
function pillarShaft(P, x, y, w, h, col) { const rp = RP(col); for (let i = 0; i < w; i++) { const u = (i + .5) / w; const t = u < .18 ? 3 : u < .38 ? 4 : u < .6 ? 3 : u < .8 ? 2 : u < .92 ? 1 : 0; for (let j = 0; j < h; j++) { let c = rp[t]; if (j > 0 && (j % 7 === 0) && t > 0) c = rp[Math.max(0, t - 1)]; P.px(x + i, y + j, c); } } }
function capital(P, x, y, w, col) { const rp = RP(col); P.rect(x, y, w, 3, rp[2]); P.hl(x, y, w, rp[4]); P.hl(x, y + 2, w, rp[1]); P.vl(x + w - 1, y, 3, rp[1]); P.hl(x + 1, y + 3, w - 2, rp[0]); }
def('pillar', 18, 36, 1, 0, (P) => { gs(P, 8, 2.5); const c = '#6a6a76'; pillarShaft(P, -4, -29, 9, 29, c); capital(P, -6, -33, 13, c); capital(P, -6, -3, 13, c); P.px(-2, -15, '#3a3a44'); P.px(-2, -14, '#3a3a44'); P.px(2, -22, '#3a3a44'); });
def('pillar_broken', 18, 30, 1, 0, (P) => {
  gs(P, 9, 2.5); const c = '#6a6a76'; pillarShaft(P, -4, -18, 9, 18, c); capital(P, -6, -3, 13, c);
  const rp = RP(c); for (let i = -4; i <= 4; i++) { const hh = 18 + [3, 1, 4, 0, 2, 5, 1, 3, 2][i + 4]; for (let j = 18; j < hh; j++) { P.px(i, -j, rp[i < -2 ? 3 : i > 2 ? 1 : 2]); } P.px(i, -hh, rp[i < 0 ? 4 : 3]); }
  rock(P, 9, 1, 3, 3, c, 3); rock(P, -9, 1, 2, 2, c, 4); P.px(-2, -10, '#3a3a44'); P.px(-1, -9, '#3a3a44'); P.px(0, -8, '#3a3a44');
}, { w: 22 });
def('pillar_short', 18, 18, 1, 0, (P) => { gs(P, 8, 2.5); const c = '#6a6a76'; pillarShaft(P, -4, -11, 9, 11, c); capital(P, -6, -14, 13, c); capital(P, -6, -3, 13, c); P.px(2, -7, '#3a3a44'); P.px(1, -6, '#3a3a44'); });
def('statue_knight', 22, 38, 1, 0, (P) => {
  gs(P, 8, 2.5); const c = '#7a7a84'; P.box(-6, -5, 13, 6, '#5e5e68', 0); P.hl(-6, -5, 13, '#8a8a94');
  P.box(-3, -16, 3, 11, c, 0); P.box(1, -16, 3, 11, c, 0); P.hl(-3, -9, 3, '#4a4a52'); P.hl(1, -9, 3, '#4a4a52');
  P.box(-4, -26, 9, 11, c, 0); P.hl(-4, -17, 9, '#4a4a52'); P.box(-7, -26, 4, 9, c, 0); P.box(5, -26, 3, 9, '#62626c', 0);
  P.box(-3, -33, 7, 8, c, 1); P.rect(-2, -30, 5, 1, '#16161c'); P.px(0, -34, '#a8a8b4'); P.vl(0, -36, 3, '#a8a8b4');
  P.cap(8, -28, 8, -9, .7, '#aeb0ba'); P.hl(6, -23, 5, '#8a6a30'); P.px(8, -29, '#e8eaf2'); P.px(-5, -22, '#4a4a52'); P.vl(-6, -24, 7, '#4a6a8a');
  P.px(-3, -2, '#3f6b3a'); P.px(4, -1, '#56874a');
}, { w: 22 });
def('statue_angel_broken', 28, 36, 1, 0, (P) => {
  gs(P, 9, 2.5); const c = '#8a8a96'; P.box(-6, -5, 13, 6, '#5e5e68', 0); P.hl(-6, -5, 13, '#9a9aa4');
  P.box(-4, -22, 9, 17, c, 0); P.vl(0, -20, 14, '#5e5e68'); P.vl(2, -19, 13, '#6e6e7a');
  P.ell(0, -26, 3.4, 3.8, c); P.px(-1, -26, '#3a3a44'); P.px(2, -26, '#3a3a44'); P.cap(-4, -20, -6, -10, 1.2, c); P.cap(-6, -10, -3, -6, 1, '#7a7a86');
  P.poly([-4, -23, -11, -30, -13, -22, -9, -15, -5, -12], '#a0a0ac'); for (let i = 0; i < 4; i++) P.line(-6 - i, -22 + i * 2, -10 - i * .7, -19 + i * 2, '#6a6a76');
  P.poly([4, -23, 7, -29, 9, -25, 7, -22], '#9a9aa6'); P.px(8, -29, 0); rock(P, 10, 1, 3, 3, c, 5); rock(P, -11, 1, 2, 2, c, 6); P.px(-4, -4, '#3f6b3a'); P.px(3, -2, '#56874a');
}, { w: 28 });
def('altar', 26, 26, 3, 3, (P, f) => {
  P.glow(0, -10, 10, '#8a6aff', .18 + f * .05); gs(P, 10, 2.5); stoneBlk(P, -10, -9, 21, 10, '#5e5a68', 3, 5); P.hl(-11, -13, 23, '#9a96a8'); P.rect(-11, -12, 23, 3, '#7a7688'); P.hl(-11, -10, 23, '#4a4658'); P.hl(-11, -14, 23, '#b8b4c8');
  P.outline(); const cs = ['#9a7aff', '#c0a8ff', '#8a6aef'];
  [[-7, -6], [-2, -6], [3, -6], [8, -6]].forEach(([x, y], i) => { const on = (f + i) % 3; const c = cs[on]; P.px(x - 1, y, c); P.px(x + 1, y, c); P.px(x, y - 1, c); P.px(x, y + 1, c); if (on === 1) P.px(x, y, '#fff'); });
  P.rect(-1, -16, 3, 2, '#d8d0b8'); P.px(0, -18 - (f & 1), '#c0a8ff');
}, { w: 26 });
def('obelisk', 18, 44, 4, 4, (P, f) => {
  P.glow(0, -22, 10, '#4af0d0', .16 + (f & 1) * .05); gs(P, 7, 2.5); P.box(-6, -4, 13, 5, '#4a4a56', 0); P.hl(-6, -4, 13, '#6a6a76');
  P.fill(-6, -40, 6, -3, (x, y) => { const t = (y + 40) / 36; if (t < 0) return null; const w = 3 + t * 2.5; if (abs(x) > w) return null; if (y < -37 && abs(x) > w - (y + 40) * 0 - (3 + t * 2.5) * 0) { } return x < -.5 ? .55 : x < 1.5 ? .15 : -.3; }, '#4e4e5c');
  P.poly([-3, -37, 0, -43, 3, -37], '#5e5e6c'); P.outline(); const c = ['#3ad8b8', '#8affe8', '#3ad8b8', '#1a8878'];
  const gl = [[0, -33, 'v', 3], [-1, -26, 'h', 3], [1, -20, 'v', 3], [0, -14, 'h', 4], [-1, -9, 'v', 3]]; gl.forEach(([x, y, t, l], i) => { const cc = c[(f + i) % 4]; if (t === 'v') P.vl(x, y, l, cc); else P.hl(x - 1, y, l, cc); P.px(x + 1, y + 1, c[(f + i + 1) % 4]); });
}, { ay: 40 });
def('chains_hanging', 12, 28, 1, 0, (P) => { P.done = false; for (const [x, n, o] of [[-3, 14, 0], [2, 18, 1]]) { for (let i = 0; i < n; i++) { const y = -26 + i * 1.5; P.px(x + (i & 1), round(y), i % 2 ? '#6a6c76' : '#3a3c44'); P.px(x + (i & 1), round(y) + 1, '#2a2c34'); } P.hl(x - 1, -27, 4, '#4a4c56'); } P.ell(2, 0, 2, 2, '#4a4c56'); P.px(1, -1, '#8a8c96'); P.px(-3, -9, '#9a9ca6'); }, { ay: 24 });
def('cage', 24, 34, 1, 0, (P) => {
  gs(P, 9, 2.5); P.box(-9, -3, 19, 4, '#3a3c44', 0); P.hl(-9, -3, 19, '#6a6c76'); P.box(-9, -26, 19, 4, '#3a3c44', 0); P.hl(-9, -26, 19, '#6a6c76'); P.px(0, -29, '#4a4c56'); P.cap(0, -30, 0, -27, .6, '#4a4c56'); P.ell(0, -31, 1.5, 1.5, '#4a4c56');
  P.rect(-7, -22, 15, 19, '#0c0a10'); P.vl(-8, -23, 20, '#4a4c56'); P.vl(9, -23, 20, '#2a2c34');
  skull(P, 0, -13, 3); P.cap(0, -10, 0, -5, .8, '#cfc7ae'); P.hl(-4, -9, 9, '#cfc7ae'); P.hl(-3, -7, 7, '#a8a088'); P.cap(-4, -9, -5, -4, .5, '#cfc7ae'); P.cap(4, -9, 5, -4, .5, '#cfc7ae');
  for (let x = -6; x <= 8; x += 3) { P.vl(x, -23, 20, x < 0 ? '#8a8c96' : '#4a4c56'); }
});
def('spike_trap', 20, 16, 2, 2, (P, f) => {
  P.rect(-8, -3, 17, 5, '#2a2630'); P.hl(-8, -3, 17, '#4a4654'); P.hl(-8, 1, 17, '#14101a'); P.vl(-8, -3, 5, '#4a4654'); P.outline();
  if (f === 0) { for (let x = -6; x <= 6; x += 4) { P.px(x, -1, '#0c0810'); P.px(x + 1, -1, '#0c0810'); P.px(x, -2, '#8a8c96'); } }
  else for (let x = -6; x <= 6; x += 4) { for (let j = 0; j < 8; j++) { const w = j > 5 ? 0 : 1; P.px(x, -j, j === 7 ? '#fff' : '#c8cad4'); if (w && j < 5) { P.px(x - 1, -j, '#8a8c96'); P.px(x + 1, -j, '#4a4c56'); } } P.px(x, -8, '#fff'); P.px(x, 1, '#7a1214'); }
}, { ay: 10, nol: 0 });
def('pedestal', 18, 20, 1, 0, (P) => { gs(P, 7, 2.5); P.box(-6, -4, 13, 5, '#5e5e68', 0); stoneBlk(P, -4, -13, 9, 9, '#6a6a76', 2, 4); P.box(-6, -16, 13, 4, '#7a7a86', 0); P.hl(-6, -16, 13, '#a8a8b4'); P.hl(-6, -13, 13, '#3a3a44'); });
def('sarcophagus', 30, 22, 1, 0, (P) => {
  gs(P, 13, 3); P.fill(-13, -13, 13, 1, (x, y) => { if (y > 0 || y < -13) return null; const t = (y + 13) / 13; if (abs(x) > 12.5 - (1 - t) * 1.5) return null; return lit(x / 13, t * .6 - .3, .5) + (y > -2 ? -.2 : 0); }, '#7a7a86', .2);
  P.hl(-11, -11, 22, '#aeaebb'); P.rect(-10, -9, 20, 5, '#62626e'); P.hl(-10, -9, 20, '#8a8a96'); P.ell(-7, -7, 2, 1.6, '#aeaebb'); P.hl(-3, -7, 12, '#4a4a56'); P.px(2, -9, '#d8b448'); P.px(2, -5, '#d8b448'); P.hl(-1, -7, 2, '#d8b448'); P.hl(5, -7, 2, '#d8b448'); P.hl(-11, -2, 23, '#3a3a44');
});
def('throne', 26, 38, 1, 0, (P) => {
  gs(P, 10, 2.5); P.box(-9, -5, 19, 6, '#4a2a2a', 0); P.hl(-9, -5, 19, '#7a4a4a'); P.box(-7, -16, 15, 11, '#7a1a2a', 1); P.hl(-7, -16, 15, '#b04050'); P.box(-9, -17, 3, 12, '#3a3c44', 0); P.box(7, -17, 3, 12, '#3a3c44', 0);
  P.box(-6, -32, 13, 17, '#2e2430', 1); P.rect(-4, -30, 9, 13, '#6a1428'); P.hl(-4, -30, 9, '#9a2a40'); P.vl(-4, -30, 13, '#9a2a40'); P.poly([-6, -32, -5, -37, -2, -33, 0, -38, 2, -33, 5, -37, 6, -32], '#3a3040');
  P.px(0, -26, '#d8b448'); P.px(-1, -25, '#d8b448'); P.px(1, -25, '#d8b448'); P.px(0, -24, '#d8b448'); P.px(-9, -18, '#d8b448'); P.px(9, -18, '#d8b448'); P.hl(-8, -4, 17, '#d8b448');
});
def('arena_post', 14, 34, 1, 0, (P) => { gs(P, 6, 2); P.cyl(-2, -26, 5, 26, '#5a3e24'); P.box(-5, -4, 11, 5, '#4a3220', 0); P.hl(-3, -26, 7, '#8a6a44'); P.hl(-3, -13, 7, '#3a3c44'); P.hl(-3, -12, 7, '#6a6c76'); P.cap(-2, -12, -6, -6, .5, '#6a6c76'); P.cap(2, -12, 6, -8, .5, '#6a6c76'); P.px(-6, -5, '#aeb0ba'); P.px(6, -7, '#aeb0ba'); P.px(0, -22, '#7a1214'); P.px(1, -21, '#7a1214'); P.px(0, -20, '#7a1214'); P.hl(-3, -27, 7, '#3a2616'); P.px(0, -28, '#8a6a44'); });
def('arena_weapons_rack', 26, 24, 1, 0, (P) => {
  gs(P, 11, 2.5); wood(P, -11, -8, 23, 3, '#5a3e24', 3, false); P.cyl(-11, -18, 3, 19, '#4a3220'); P.cyl(9, -18, 3, 19, '#4a3220'); wood(P, -11, -19, 23, 3, '#5a3e24', 4, false);
  P.cap(-6, -19, -3, -7, .6, '#8a8c96'); P.px(-6, -20, '#e8eaf2'); P.cap(1, -23, 1, -7, .5, '#6a4a2c'); P.poly([1, -26, -1, -22, 3, -22], '#c8cad4'); P.cap(6, -18, 4, -7, .8, '#7a7c86'); P.ell(7, -18, 3, 2, '#8a8c96'); P.px(-9, -12, '#7a2a20'); P.ell(-8, -11, 2, 2, '#6a4a2c'); P.px(-8, -11, '#aeb0ba');
}, { w: 26 });
def('gold_pile', 22, 16, 3, 5, (P, f) => {
  gs(P, 9, 2); lump(P, -2, -3, 8, 4, '#c0901c', 1, .5); lump(P, 4, -3, 5, 3, '#d4a82c', 2, .5); lump(P, 0, -6, 5, 3, '#e0b83c', 3, .5);
  for (const [x, y] of [[-6, -2], [-1, -4], [3, -2], [5, -5], [-3, -7]]) { P.px(x, y, '#fff0a0'); P.px(x + 1, y, '#a87818'); }
  P.outline(); const sp = [[-4, -6], [4, -8], [0, -2]][f]; P.px(sp[0], sp[1], '#fff'); P.px(sp[0] - 1, sp[1], '#fff0a0'); P.px(sp[0] + 1, sp[1], '#fff0a0'); P.px(sp[0], sp[1] - 1, '#fff0a0'); P.px(sp[0], sp[1] + 1, '#fff0a0');
});
function chest(P, open) {
  gs(P, 9, 2.5); const gold = '#d4a82c';
  wood(P, -8, -8, 17, 9, '#7a4a24', 2, false); P.hl(-8, -8, 17, '#a8723a'); P.hl(-8, 0, 17, '#3a2210'); P.vl(-8, -8, 9, '#a8723a'); P.vl(8, -8, 9, '#4a2c14');
  for (const x of [-7, 6]) { P.vl(x, -8, 9, '#c8a030'); P.vl(x + 1, -8, 9, '#8a6a1c'); }
  if (!open) { P.fill(-8, -14, 8, -8, (x, y) => { const t = (y + 14) / 6; if (y > -8 || t < 0) return null; if (abs(x) > 8 - (1 - t) * 1.5) return null; return lit(x / 8, t - .4, .5); }, '#8a5a2c'); P.hl(-7, -13, 15, '#b8844a'); P.hl(-8, -9, 17, '#4a2c14'); for (const x of [-7, 6]) P.vl(x, -13, 5, '#c8a030'); P.rect(-2, -10, 4, 4, gold); P.px(-2, -10, '#fff0a0'); P.px(0, -8, '#2a1a08'); P.px(0, -7, '#2a1a08'); }
  else { P.rect(-7, -14, 15, 6, '#2a1a0c'); P.hl(-7, -14, 15, '#4a2c14'); P.rect(-7, -8, 15, 2, '#1c1008'); lump(P, 0, -8, 6, 2.5, '#e0b83c', 3, .5); for (const [x, y] of [[-4, -9], [0, -10], [3, -9], [-1, -8]]) P.px(x, y, '#fff0a0'); P.fill(-8, -20, 8, -13, (x, y) => { const t = (y + 20) / 6; if (t < 0 || y > -14) return null; return abs(x) > 7.5 ? null : lit(x / 8, -.5, .4) - .1; }, '#6a4220'); P.hl(-8, -14, 17, '#3a2210'); P.hl(-7, -19, 15, '#8a5a2c'); P.rect(-7, -17, 15, 3, '#1c1008'); P.vl(-7, -19, 5, '#c8a030'); P.vl(6, -19, 5, '#c8a030'); }
}
def('treasure_gold_chest_closed', 20, 22, 1, 0, (P) => chest(P, false), { ay: 17 });
def('treasure_gold_chest_open', 20, 26, 1, 0, (P) => chest(P, true), { ay: 21 });
def('portal_pad', 38, 28, 6, 8, (P, f) => {
  P.done = true; const ph = f / 6 * TAU;
  for (let y = -12; y <= 12; y++) for (let x = -17; x <= 17; x++) { const q = (x * x) / 289 + (y * y) / 100; if (q > 1) continue; const r = sqrt(q), a = Math.atan2(y / 10, x / 17); let v;
    if (r > .84) v = 0; else if (r > .66) v = 1; else { v = .5 + .5 * sin(a * 3 + r * 7 - ph); }
    if (r > .84) { P.px(x, y, '#20164a'); } else if (r > .66) P.px(x, y, ((x + y) & 1) && f % 2 ? '#8a78ff' : '#5a48c8'); else { const sw = v; P.px(x, y, sw > .85 ? '#e8e0ff' : sw > .6 ? '#a888ff' : sw > .3 ? '#6a4ad8' : '#2a1a7a'); } }
  for (let a = 0; a < 90; a++) { const t = a / 90 * TAU; const c = (a + f * 5) % 15 < 4 ? '#c8b8ff' : '#7a68e8'; P.px(cos(t) * 16.5, sin(t) * 11.4, c); }
  for (let i = 0; i < 6; i++) { const t = i / 6 * TAU + PI / 6; const x = cos(t) * 14.2, y = sin(t) * 9.2; P.px(x, y - 1, '#d8c8ff'); P.px(x, y, ((i + f) & 1) ? '#fff' : '#8a78ff'); P.px(x, y + 1, '#8a78ff'); }
  for (let i = 0; i < 4; i++) { const q = (f + i * 2) % 6, a = i * 1.7, x = cos(a) * (3 + q), y = -3 - q * 1.5 + sin(a) * 2; P.px(x, y, q < 3 ? '#fff' : '#b8a8ff'); }
  P.px(0, 0, '#fff');
}, { ay: 14, nol: 1 });
def('fountain', 56, 52, 4, 5, (P, f) => {
  gs(P, 21, 5, .38); const st = '#7a7a86', wt = ['#3f6478', '#6a98ae', '#b4d4e0', '#2a4558'];
  // basin: elliptical rim
  P.fill(-23, -12, 23, 2, (x, y) => { const nx = x / 23, ny = (y + 5) / 7; const q = nx * nx + ny * ny; return q > 1 ? null : (y < -4 ? lit(nx, -1, .3) : lit(nx, .5, .5)) - (y > 0 ? .3 : 0) + (floor(x + 40) % 6 === 0 ? -.2 : 0); }, st, .2);
  P.ell(0, -8, 22, 7, '#9a9aa6'); P.ell(0, -7, 19.5, 5.7, '#5a8aa0');
  for (let y = -12; y <= -2; y++) for (let x = -19; x <= 19; x++) { if ((x * x) / 380 + ((y + 7) ** 2) / 32 > 1) continue; const v = sin(x * .5 + f * 1.57) * .5 + sin((y + 7) * 1.3 - f * 1.57 + x * .2) * .5; P.px(x, y, v > .75 ? wt[2] : v > .1 ? wt[1] : v > -.5 ? wt[0] : wt[3]); }
  // pedestal
  P.cyl(-3, -26, 7, 20, '#8a8a96'); P.ell(0, -17, 7, 2.5, '#9a9aa6'); P.ell(0, -17, 5, 1.6, '#5a8aa0'); P.hl(-3, -22, 7, '#5a5a66'); P.ell(0, -27, 5, 2, '#9a9aa6'); P.ell(0, -27, 3.5, 1.2, '#7ab0c8'); P.cyl(-1, -34, 3, 8, '#8a8a96'); P.ell(0, -35, 3, 1.4, '#9a9aa6');
  P.outline();
  // water jet + falls
  const jh = [10, 11, 10, 9][f]; for (let j = 0; j < jh; j++) { P.px(0, -36 - j, j > 6 ? wt[2] : wt[1]); } P.px(-1, -36 - jh, wt[2]); P.px(1, -36 - jh + 1, wt[1]); P.px(0, -37 - jh, '#fff');
  for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const t = i / 8, x = s * (1 + t * 5.5), y = -36 - jh + 2 + t * t * (jh - 2 + 8); if (y < -28 - 1 || 1) P.px(x, y, (i + f) % 3 ? wt[1] : wt[2]); } }
  for (let i = 0; i < 4; i++) { const q = (f + i) % 4; for (const x of [-14, 12]) { } P.px(-16 + i * 9, -7 + (q & 1), q === 0 ? '#e8f4f8' : q === 2 ? wt[2] : wt[1]); }
  for (let i = 0; i < 3; i++) { const q = (f * 2 + i * 3) % 7; P.px(-11 + i * 11, -5 + (q & 1), wt[2]); }
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) P.px(s * 3, -26 + j + ((f + j) % 3 ? 0 : 0), (f + j) % 2 ? wt[2] : wt[1]);
}, { ay: 46 });
function stall(P, col, s) {
  const rp = RP(col); gs(P, 14, 3); P.cyl(-14, -22, 3, 23, '#5a3e24'); P.cyl(12, -22, 3, 23, '#5a3e24'); wood(P, -13, -9, 27, 9, '#6a4a2c', s, false); P.hl(-13, -9, 27, '#8a6a44');
  for (let i = 0; i < 7; i++) { const x = -15 + i * 4.3, bg = rp[i % 2 ? 2 : 4 - 1]; const c = i % 2 ? RP('#e0d8c0') : rp; P.rect(round(x), -28, 4, 7, i % 2 ? '#d8d0b8' : col); P.hl(round(x), -28, 4, i % 2 ? '#f0e8d0' : rp[4]); P.hl(round(x), -23 + (i % 2 ? 1 : 0), 4, i % 2 ? '#b0a890' : rp[1]); P.px(round(x) + 1, -21 + (i % 2), i % 2 ? '#d8d0b8' : col); }
  P.hl(-15, -29, 31, '#3a2616'); P.hl(-15, -30, 31, '#6a4a2c');
  for (let i = 0; i < 4; i++) { const c = ['#c04030', '#d8a030', '#7a9a3a', '#c04030'][(i + s) % 4]; P.ell(-9 + i * 6, -11, 2.2, 1.7, c); P.px(-10 + i * 6, -12, '#fff4dc'); }
  P.rect(-2, -6, 5, 3, '#a89870'); P.px(-1, -5, '#4a3a20');
}
def('market_stall_red', 34, 36, 1, 0, (P) => stall(P, '#b02a2a', 1), { ay: 33 });
def('market_stall_blue', 34, 36, 1, 0, (P) => stall(P, '#2a4ea8', 2), { ay: 33 });
def('market_stall_green', 34, 36, 1, 0, (P) => stall(P, '#2e7a3a', 3), { ay: 33 });
def('hay_bale', 22, 16, 1, 0, (P) => { gs(P, 9, 2); P.fill(-9, -10, 9, 1, (x, y) => { if (y > 0 || y < -10) return null; if (abs(x) > 9 - (y < -8 ? 1 : 0)) return null; return lit(x / 9, (y + 5) / 5 * .6, .5) + (floor(x + 20) % 3 === 0 ? -.15 : 0) + (H(floor(x), floor(y), 5) < .15 ? .3 : 0); }, '#b49a48', .2); P.vl(-3, -9, 9, '#7a6428'); P.vl(3, -9, 9, '#7a6428'); P.px(-6, -11, '#c8b058'); P.px(1, -11, '#c8b058'); P.px(6, -11, '#c8b058'); });
def('water_trough', 26, 14, 1, 0, (P) => { gs(P, 10, 2); wood(P, -11, -8, 23, 8, '#6a4a2c', 3, false); P.rect(-10, -9, 21, 3, '#3f6478'); P.hl(-10, -9, 21, '#6a98ae'); P.hl(-6, -8, 5, '#b4d4e0'); P.hl(-11, -10, 23, '#8a6a44'); P.cyl(-11, -5, 2, 6, '#4a3220'); P.cyl(10, -5, 2, 6, '#4a3220'); });
def('wheelbarrow', 26, 16, 1, 0, (P) => { gs(P, 10, 2); P.poly([-9, -10, 5, -10, 3, -3, -6, -3], '#6a4a2c'); P.hl(-9, -10, 14, '#8a6a44'); P.rect(-7, -9, 11, 3, '#3a2616'); lump(P, -2, -10, 5, 2, '#5a4a38', 3, .5); P.cap(4, -8, 12, -5, .7, '#5a3e24'); P.cap(-6, -4, -9, 0, .6, '#5a3e24'); P.cap(1, -4, 3, 0, .6, '#5a3e24'); P.ell(8, -3, 3.6, 3.6, '#3a2616'); P.ell(8, -3, 1.4, 1.4, '#8a6a44'); });

/* =========================== BUILDINGS =========================== */
function shingles(P, W, y0, y1, col, s, inset, x0, x1) {
  const rp = RP(col), h = y1 - y0;
  for (let y = y0; y < y1; y++) {
    const ins = round(max(0, (1 - (y - y0) / max(1, h - 1)) * inset)), r = floor((y - y0) / 4), ry = (y - y0) % 4, off = (r & 1) * 3;
    for (let x = (x0 || 0) + ins; x < (x1 === undefined ? W : x1) - ins; x++) {
      const k = floor((x + off) / 6), t = H(k, r, s), kx = (x + off) % 6;
      let c = t < .3 ? mix(rp[2], rp[1], .35) : t > .72 ? mix(rp[2], rp[3], .3) : rp[2];
      if (ry === 0) c = mix(c, rp[3], .35); else if (ry === 3) c = rp[1]; if (ry === 2 && kx > 3) c = mix(c, rp[1], .3);
      if (kx === 0 && ry < 3) c = mix(c, rp[0], .55); if (y - y0 < 1) c = mix(rp[4], c, .4);
      if (y === y1 - 1) c = rp[0];
      P.px(x, y, c);
    }
  }
}
function wallFill(P, x0, y0, x1, y1, kind, col, s) {
  const rp = RP(col);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = x - x0, j = y - y0; let c;
    if (kind === 'plank') { const pl = floor(i / 4), m = i % 4, t = H(pl, s, 4); c = t < .3 ? mix(rp[2], rp[1], .3) : t > .7 ? mix(rp[2], rp[3], .22) : rp[2]; if (m === 3) c = rp[1]; else if (m === 0) c = mix(c, rp[3], .2); if (H(pl, floor(j / 6), s + 2) < .12 && j % 6 === 2) c = rp[1]; if (H(i, j, s + 5) < .04) c = rp[0]; }
    else { const r = floor(j / 5), off = (r & 1) * 5, k = floor((i + off) / 10), kx = (i + off) % 10, t = H(k, r, s); c = t < .3 ? mix(rp[2], rp[1], .3) : t > .7 ? mix(rp[2], rp[3], .25) : rp[2]; if (j % 5 === 4) c = rp[1]; else if (kx === 9) c = mix(c, rp[1], .65); else if (j % 5 === 0) c = mix(c, rp[3], .25); else if (kx === 0) c = mix(c, rp[3], .18); }
    P.px(x, y, c);
  }
}
function timber(P, x0, y0, x1, y1, col) { const rp = RP(col || '#3a2616'); P.rect(x0, y0, x1 - x0, 2, rp[2]); P.hl(x0, y0, x1 - x0, rp[3]); P.rect(x0, y0, 3, y1 - y0, rp[2]); P.vl(x0, y0, y1 - y0, rp[3]); P.vl(x0 + 2, y0, y1 - y0, rp[1]); P.rect(x1 - 3, y0, 3, y1 - y0, rp[2]); P.vl(x1 - 3, y0, y1 - y0, rp[3]); P.vl(x1 - 1, y0, y1 - y0, rp[1]); }
function bwin(P, x, y, w, h, glow, shut) {
  const fr = RP('#2e2018'); P.rect(x - 1, y - 1, w + 2, h + 2, fr[1]); P.hl(x - 1, y - 1, w + 2, fr[3]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = j / (h - 1); let c = mix(glow || '#ffe080', '#d8782a', t * .8); if (i === 0 && j === 0) c = '#fff4c0'; P.px(x + i, y + j, c); }
  P.vl(x + floor(w / 2), y, h, fr[1]); P.hl(x, y + floor(h / 2), w, fr[1]); P.hl(x - 2, y + h + 1, w + 4, '#6a5a48'); P.hl(x - 2, y + h + 2, w + 4, '#2a2018');
  if (shut) { P.rect(x - 4, y - 1, 3, h + 2, shut); P.rect(x + w + 1, y - 1, 3, h + 2, shut); P.vl(x - 3, y, h, '#fff', 0); }
}
function bdoor(P, cx, by, w, h, wcol, round) {
  const x = cx - floor(w / 2), y = by - h, wd = RP(wcol || '#5a3a22'), st = RP('#6a6258');
  P.rect(x - 2, y - 2, w + 4, h + 2, st[2]); P.hl(x - 2, y - 2, w + 4, st[4]); P.vl(x - 2, y - 2, h + 2, st[3]); P.vl(x + w + 1, y - 2, h + 2, st[1]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (round && j < 2 && (i < 2 - j || i > w - 3 + j)) { P.px(x + i, y + j, st[1]); continue; } let c = wd[i % 3 === 0 ? 3 : i % 3 === 2 ? 1 : 2]; if (j === 0) c = wd[0]; P.px(x + i, y + j, c); }
  P.hl(x, y + 3, w, '#3e4048'); P.hl(x, y + h - 4, w, '#3e4048'); P.px(x + 1, y + 3, '#9a9ca6'); P.px(x + w - 2, y + 3, '#9a9ca6'); P.px(x + 1, y + h - 4, '#9a9ca6'); P.px(x + w - 2, y + h - 4, '#9a9ca6');
  P.px(cx + 2, y + floor(h / 2), '#d8b448'); P.px(cx + 2, y + floor(h / 2) + 1, '#8a6a1c'); P.hl(cx - 4, by - 1, 9, '#16100c');
}
function steps(P, cx, by, w) { P.hl(cx - w / 2 - 1, by, w + 2, '#7a7468'); P.hl(cx - w / 2 - 1, by + 1, w + 2, '#4a443c'); }
function coinSign(P, x, y) { P.cap(x - 7, y - 4, x, y - 4, .5, '#3a3c44'); P.vl(x - 5, y - 3, 3, '#3a3c44'); P.vl(x + 1, y - 3, 3, '#3a3c44'); P.ell(x - 2, y + 3, 5, 5, '#d4a82c'); P.ell(x - 2, y + 3, 3.4, 3.4, '#e8c448'); P.vl(x - 2, y + 1, 5, '#8a6a1c'); P.px(x - 3, y + 1, '#8a6a1c'); P.px(x - 1, y + 5, '#8a6a1c'); P.px(x - 4, y + 1, '#fff4b0'); }
function anvilGlyph(P, x, y, c) { P.hl(x - 4, y, 9, c); P.hl(x - 5, y - 1, 3, c); P.hl(x - 2, y - 1, 6, c); P.rect(x - 1, y + 1, 3, 2, c); P.hl(x - 3, y + 3, 7, c); }
function mugGlyph(P, x, y) { P.rect(x - 3, y - 4, 6, 8, '#e8d8a0'); P.rect(x - 3, y - 4, 6, 2, '#fff8e0'); P.vl(x + 3, y - 2, 4, '#a89870'); P.px(x + 4, y - 2, '#a89870'); P.px(x + 5, y - 1, '#a89870'); P.px(x + 5, y, '#a89870'); P.px(x + 4, y + 1, '#a89870'); P.hl(x - 3, y + 3, 6, '#8a7a48'); P.hl(x - 3, y - 4, 6, '#fff'); P.vl(x - 3, y - 4, 8, '#fff4d0'); }
function shield(P, x, y, w, h, col, em) { P.fill(x - w, y, x + w, y + h, (px, py) => { const t = (py - y) / h; if (t < 0) return null; const hw = w * (t < .6 ? 1 : 1 - (t - .6) / .4 * .95); return abs(px - x) > hw ? null : lit((px - x) / w, t - .5, .5); }, col); P.hl(x - w, y, w * 2, '#d8b448'); P.vl(x, y + 1, h - 3, em); P.hl(x - 2, y + 3, 5, em); }
function swordsX(P, cx, cy, l) { P.line(cx - l, cy - l, cx + l, cy + l, '#c8cad4'); P.line(cx + l, cy - l, cx - l, cy + l, '#aeb0ba'); P.line(cx - l + 1, cy - l, cx + l + 1, cy + l, '#8a8c96'); P.hl(cx - 3, cy + 1, 7, '#d8b448'); P.px(cx - l, cy + l, '#6a4a2c'); P.px(cx + l, cy + l, '#6a4a2c'); P.px(cx - l, cy - l, '#fff'); }
function bglow(P, x, y, r, col, a) { P.glow(x, y, r, col, a); }

const BCFG = {
  shop: { roof: '#9a3a2a', wall: 'plank', wc: '#7a5a38' }, smith: { roof: '#4a4c58', wall: 'stone', wc: '#6a625a' }, stash: { roof: '#5a5a66', wall: 'stone', wc: '#6a6a76' },
  guild: { roof: '#2a4a8a', wall: 'stone', wc: '#7a7468' }, portalhall: { roof: '#3a3a5a', wall: 'stone', wc: '#6a6a7e' }, merc: { roof: '#7a4a28', wall: 'plank', wc: '#8a6238' },
  arena: { roof: '#9a7a48', wall: 'stone', wc: '#a8895a' }, quest: { roof: '#5a4a30', wall: 'plank', wc: '#7a5e3c' }, rewards: { roof: '#8a6a1c', wall: 'plank', wc: '#7a5a38' },
  awaken: { roof: '#5a2a7a', wall: 'stone', wc: '#5a4a6e' }, house: { roof: '#6a4a3a', wall: 'plank', wc: '#7a6040' }
};
const BKEYS = Object.keys(BCFG);
function mkBuilding(key, wt, ht, col) {
  const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), cf = BCFG[key], s = sd('b' + key), cx = W >> 1;
  const tm = key === 'smith' || key === 'awaken' ? 6 : key === 'arena' || key === 'stash' || key === 'portalhall' ? 4 : key === 'guild' ? 3 : 1, rh = round(Hh * .42), inset = round(W * .1);
  const rc = col || cf.roof, fl = Hh - 3;
  // walls first
  const wx0 = 3, wx1 = W - 3;
  wallFill(P, wx0, rh - 2, wx1, Hh - 3, cf.wall, cf.wc, s);
  if (cf.wall === 'plank') { timber(P, wx0, rh - 2, wx1, Hh - 3, '#3a2616'); P.hl(wx0, Hh - 6, wx1 - wx0, '#3a2616'); }
  // foundation
  for (let x = wx0 - 1; x < wx1 + 1; x++) { P.px(x, Hh - 3, '#7a7468'); P.px(x, Hh - 2, H(x >> 2, 1, s) < .5 ? '#5a554c' : '#4a463e'); P.px(x, Hh - 1, '#2a2620'); if (x % 5 === 0) P.px(x, Hh - 2, '#2a2620'); }
  // special backdrop pieces before the roof
  if (key === 'arena') { for (let i = 0; i < 4; i++) { const ax = 9 + i * ((W - 18) / 3); P.fill(ax - 5, rh + 2, ax + 5, Hh - 3, (x, y) => { const dx = abs(x - ax); if (dx > 4.5) return null; if (y < rh + 7 && dx * dx + (y - rh - 7) ** 2 > 20) return null; return -.9; }, '#3a2c1c'); } }
  if (key === 'portalhall') { const ac = '#2a2e5a'; P.fill(cx - 10, rh, cx + 10, Hh - 3, (x, y) => { const dx = x - cx; if (abs(dx) > 9.5) return null; if (y < rh + 10 && dx * dx + (y - rh - 10) ** 2 > 90) return null; return null; }, '#000'); }
  // roof
  shingles(P, W, tm, rh, rc, s, inset);
  P.hl(inset, tm, W - 2 * inset, mix(RP(rc)[4], '#fff', .3));
  P.hl(1, rh, W - 2, '#0e0a10'); for (let x = 3; x < W - 3; x++) { P.px(x, rh + 1, '#241a1a'); if (x & 1) P.px(x, rh + 2, '#3a2c2a'); }
  // eaves lip over walls
  const dw = 14, dh = Math.min(24, Hh - 3 - rh - 8), dy = Hh - 3;
  // windows
  const wy = rh + 5, wn = [[12, 'l'], [W - 12 - 9, 'r']];
  const winGlow = key === 'merc' ? '#fff0a0' : '#ffe080';
  if (key === 'stash') { for (const [x] of wn) { P.rect(x + 3, wy + 1, 3, 8, '#06040a'); P.hl(x + 2, wy, 5, '#aeb0ba'); P.vl(x + 4, wy + 2, 7, '#5a5c66'); P.hl(x + 2, wy + 10, 5, '#3a3c44'); } }
  else if (key === 'arena') { }
  else if (key === 'portalhall') { }
  else if (key === 'awaken') { for (const [x] of wn) { P.fill(x, wy, x + 9, wy + 11, (px, py) => { const dx = px - x - 4.5; if (abs(dx) > 4.5) return null; if (py < wy + 5 && dx * dx + (py - wy - 5) ** 2 > 20) return null; return -.1; }, '#1a1030'); P.rect(x + 3, wy + 4, 3, 5, '#c08aff'); P.px(x + 4, wy + 3, '#e8d0ff'); P.vl(x + 4, wy + 4, 5, '#8a5ad0'); } }
  else if (key === 'quest') { bwin(P, wn[1][0], wy, 9, 9, winGlow); }
  else if (key === 'smith' || key === 'guild') { }
  else if (key === 'shop' || key === 'merc' || key === 'rewards') { bwin(P, wn[0][0], wy, 9, 9, winGlow, key === 'merc' ? '#6a2a20' : key === 'shop' ? '#2a5a4a' : null); }
  else { for (const [x] of wn) { bwin(P, x, wy, 9, 9, winGlow, key === 'house' || key === 'shop' || key === 'merc' ? (key === 'merc' ? '#6a2a20' : '#2a5a4a') : null); } }
  // door & key features
  const dbx = Hh - 3;
  if (key === 'stash') { // double vault door + lock
    P.rect(cx - 10, dbx - 20, 20, 20, '#4a4c56'); P.hl(cx - 10, dbx - 20, 20, '#9a9ca6'); P.vl(cx - 10, dbx - 20, 20, '#8a8c96'); P.vl(cx + 9, dbx - 20, 20, '#2a2c34');
    for (const [x, w] of [[cx - 8, 8], [cx + 1, 8]]) { P.rect(x, dbx - 18, w, 18, '#3e404a'); P.hl(x, dbx - 18, w, '#7a7c86'); P.vl(x, dbx - 18, 18, '#6a6c76'); P.vl(x + w - 1, dbx - 18, 18, '#26282e'); for (const y of [-14, -6]) { P.hl(x, dbx + y, w, '#2a2c34'); P.px(x + 1, dbx + y, '#aeb0ba'); P.px(x + w - 2, dbx + y, '#aeb0ba'); } }
    P.vl(cx, dbx - 18, 18, '#16181e'); P.rect(cx - 3, dbx - 12, 6, 6, '#d4a82c'); P.hl(cx - 3, dbx - 12, 6, '#fff0a0'); P.vl(cx - 3, dbx - 12, 6, '#f0d060'); P.hl(cx - 3, dbx - 7, 6, '#8a6a1c'); P.vl(cx + 2, dbx - 12, 6, '#8a6a1c'); P.px(cx - 1, dbx - 10, '#241608'); P.px(cx, dbx - 10, '#241608'); P.px(cx - 1, dbx - 9, '#241608'); P.px(cx - 3, dbx - 15, '#d4a82c'); P.rect(cx - 2, dbx - 16, 4, 4, '#0000'); P.hl(cx - 2, dbx - 15, 4, '#b89020'); P.px(cx - 2, dbx - 14, '#b89020'); P.px(cx + 1, dbx - 14, '#b89020');
    for (let x = wx0; x < wx1 - 4; x += 5) { P.px(x + 1, tm + 1, 0); }
    for (let x = 4; x < W - 6; x += 8) { P.rect(x, tm - 3 < 0 ? 0 : tm - 3, 4, 3, '#6a6a76'); P.hl(x, tm - 3 < 0 ? 0 : tm - 3, 4, '#aeb0ba'); }
  } else if (key === 'portalhall') {
    const ac = cx; P.fill(ac - 13, dbx - 28, ac + 13, dbx + 1, (x, y) => { const dx = x - ac; if (abs(dx) > 12.5) return null; if (y < dbx - 17 && dx * dx + (y - dbx + 17) ** 2 > 156) return null; return lit(dx / 12, .2, .4); }, '#4a4e6a');
    P.fill(ac - 10, dbx - 26, ac + 10, dbx, (x, y) => { const dx = x - ac; if (abs(dx) > 9.5) return null; if (y < dbx - 17 && dx * dx + (y - dbx + 17) ** 2 > 90) return null; const t = (y - dbx + 26) / 26, sw = sin(dx * .6 + y * .5); return sw > .5 ? 3 : sw > -.2 ? 2 : 1; }, '#000');
    for (let y = dbx - 27; y <= dbx; y++) for (let x = ac - 10; x <= ac + 10; x++) { const dx = x - ac; if (abs(dx) > 9 || (y < dbx - 17 && dx * dx + (y - dbx + 17) ** 2 > 90)) continue; const sw = sin(dx * .55 + (y - dbx) * .45) + sin(dx * .25 - (y - dbx) * .3 + 1); const d = sqrt(dx * dx + (y - dbx + 12) ** 2) / 14; P.px(x, y, sw > 1.2 ? '#e8f0ff' : sw > .4 ? '#7ab0ff' : sw > -.5 ? '#3a6ae0' : '#1c2a8a'); }
    for (let y = dbx - 28; y < dbx - 15; y++) for (let x = ac - 12; x <= ac + 12; x++) { const dx = x - ac, q = dx * dx + (y - dbx + 17) ** 2; if (q > 90 && q < 150 && y < dbx - 17) { const k = floor(atan2s(dx, y - dbx + 17) * 5) % 2; P.px(x, y, k ? '#7a7e9a' : '#5a5e7a'); } }
    P.px(ac, dbx - 28, '#d8b448'); P.hl(ac - 1, dbx - 28, 3, '#f0d878'); P.hl(ac - 14, dbx - 1, 29, '#8a8ea8');
    bglow(P, ac, dbx - 12, 17, '#4a8aff', .3);
  } else if (key === 'arena') {
    bdoor(P, cx, dbx, 14, 18, '#3a2616', true); P.hl(cx - 6, dbx - 17, 13, '#16100c'); for (let x = cx - 6; x < cx + 7; x += 2) P.vl(x, dbx - 16, 15, '#4a4c56');
    swordsX(P, cx, rh - 7 < tm + 4 ? tm + 8 : rh - 6, 6); for (let x = 5; x < W - 6; x += 10) { P.rect(x, 0, 5, tm, '#b89a68'); P.hl(x, 0, 5, '#e0c890'); P.cap(x + 2, 0, x + 2, -1, .3, '#8a2a2a'); }
    for (const x of [8, W - 9]) { P.rect(x - 2, rh + 4, 5, 3, '#c8a868'); }
  } else {
    bdoor(P, cx, dbx, dw, dh, key === 'awaken' ? '#3a2250' : '#5a3a22', key === 'awaken' || key === 'guild');
    steps(P, cx, dbx, dw + 4);
    if (key === 'awaken') { P.hl(cx - 4, dbx - 12, 9, '#b88aff'); }
  }
  // sign & decorations
  if (key === 'shop') { // striped awning over the left window, hanging coin sign on the right
    const ay = rh + 2; for (let i = 0; i < 19; i++) { const x = 7 + i, st = floor(i / 3) % 2; for (let j = 0; j < 4; j++) P.px(x, ay + j, st ? (j === 0 ? '#fff4dc' : '#e8e0c8') : (j === 0 ? '#d04a3a' : '#a02a2a')); P.px(x, ay + 4, st ? '#a89870' : '#701a1a'); if (i % 3 === 1) P.px(x, ay + 5, st ? '#a89870' : '#701a1a'); }
    coinSign(P, W - 12, rh + 4); }
  if (key === 'smith') { // chimney + anvil sign + red forge glow
    P.rect(W - 24, 0, 9, rh - 4, '#5a554c'); P.hl(W - 25, 0, 11, '#7a7468'); P.vl(W - 24, 1, rh - 5, '#7a7468'); P.vl(W - 16, 1, rh - 5, '#3a362e'); for (let y = 4; y < rh - 4; y += 4) P.hl(W - 24, y, 9, '#3a362e'); P.hl(W - 25, 0, 11, '#8a8478'); P.rect(W - 22, 0, 5, 1, '#16100c');
    bglow(P, 16, rh + 9, 12, '#ff5a1a', .35); P.rect(11, rh + 3, 11, 11, '#3a362e'); P.rect(12, rh + 4, 9, 9, '#1a0c08'); P.rect(13, rh + 8, 7, 5, '#c8380c'); P.rect(14, rh + 9, 5, 4, '#ff7a1a'); P.rect(15, rh + 11, 3, 2, '#ffd060'); P.hl(11, rh + 14, 11, '#8a867e');
    P.cap(W - 26, rh + 4, W - 12, rh + 4, .5, '#3a3c44'); P.rect(W - 25, rh + 5, 12, 8, '#4a3220'); P.hl(W - 25, rh + 5, 12, '#7a5a34'); anvilGlyph(P, W - 19, rh + 7, '#c8cad4'); }
  if (key === 'guild') { shield(P, cx, rh + 2, 5, 11, '#2a4ea8', '#e8d8a0'); for (const sx of [-1, 1]) { const bx = cx + sx * 24; P.hl(bx - 4, rh + 3, 9, '#4a3220'); P.rect(bx - 3, rh + 4, 7, 14, '#2a4ea8'); P.hl(bx - 3, rh + 4, 7, '#5a82d8'); P.vl(bx - 3, rh + 4, 14, '#4a72c8'); P.vl(bx + 3, rh + 4, 14, '#1c3478'); P.px(bx - 3, rh + 18, 0); P.px(bx + 3, rh + 18, 0); P.px(bx, rh + 18, 0); P.vl(bx, rh + 7, 6, '#e8c860'); P.hl(bx - 2, rh + 9, 5, '#e8c860'); } }
  if (key === 'merc') { P.cap(W - 26, rh + 4, W - 13, rh + 4, .5, '#3a3c44'); P.rect(W - 25, rh + 5, 12, 11, '#5a3e24'); P.hl(W - 25, rh + 5, 12, '#8a6a44'); mugGlyph(P, W - 19, rh + 10); bglow(P, 12, rh + 9, 12, '#ffb040', .28); }
  if (key === 'quest') { const px = [[8, 6, '#e8d8a8'], [17, 9, '#d8c898'], [10, 19, '#e8d8a8']]; P.rect(6, rh + 3, 24, 21, '#4a3220'); P.hl(6, rh + 3, 24, '#8a6a44'); for (const [x, y, c] of px) { P.rect(x, rh + y - 4, 8, 9, c); P.hl(x, rh + y - 4, 8, '#fff8e0'); P.vl(x + 7, rh + y - 4, 9, '#a89868'); for (let l = 0; l < 3; l++) P.hl(x + 1, rh + y - 2 + l * 2, 5, '#6a5a38'); P.px(x + 3, rh + y - 4, '#a02a2a'); } }
  if (key === 'rewards') { const o = W - 36; P.cap(o + 10, rh + 4, o + 24, rh + 4, .5, '#3a3c44'); P.rect(o + 11, rh + 5, 13, 15, '#5a3e24'); P.hl(o + 11, rh + 5, 13, '#8a6a44'); P.rect(o + 13, rh + 11, 9, 7, '#8a5a2c'); P.hl(o + 13, rh + 11, 9, '#b8844a'); P.rect(o + 13, rh + 8, 9, 4, '#6a4220'); P.vl(o + 17, rh + 8, 10, '#d8b448'); P.hl(o + 13, rh + 14, 9, '#d8b448'); P.px(o + 16, rh + 6, '#d8b448'); P.px(o + 18, rh + 6, '#d8b448'); P.px(o + 17, rh + 7, '#f0d878'); P.px(o + 15, rh + 5, '#d8b448'); P.px(o + 19, rh + 5, '#d8b448'); for (const [x, y] of [[cx - 12, 4], [8, 12]]) { P.ell(x, rh + y + 4, 3, 3, '#e8c448'); P.px(x - 1, rh + y + 3, '#fff4b0'); } }
  if (key === 'awaken') { // spire + eye
    P.poly([cx - 5, tm + 2, cx, 0, cx + 5, tm + 2], '#4a2268'); P.px(cx, 0, '#e8c0ff'); P.vl(cx, 1, 3, '#c08aff');
    P.ell(cx, rh + 12, 8, 5, '#0e0818'); P.ell(cx, rh + 12, 6.5, 3.8, '#f0e8ff'); P.ell(cx, rh + 12, 2.6, 2.8, '#8a40e8'); P.px(cx, rh + 12, '#0e0818'); P.px(cx - 1, rh + 11, '#fff'); bglow(P, cx, rh + 12, 14, '#a060ff', .22);
    for (const sx of [-1, 1]) { P.px(cx + sx * 12, rh + 8, '#c08aff'); P.px(cx + sx * 13, rh + 11, '#8a5ad0'); }
  }
  if (key === 'house') { P.rect(W - 18, 2, 7, rh - 5, '#6a554a'); P.hl(W - 19, 2, 9, '#8a7468'); P.vl(W - 18, 3, rh - 6, '#8a7468'); P.vl(W - 12, 3, rh - 6, '#3a2c26'); P.px(W - 16, 1, '#6a554a'); }
  if (key === 'stash') { P.hl(wx0, tm + 2, wx1 - wx0, '#7a7c86'); }
  // eave shadow over wall
  for (let x = wx0; x < wx1; x++) { P.bl(x, rh + 3, '#08040e', .35); P.bl(x, rh + 4, '#08040e', .18); }
  P.outline();
  return pcv(P);
}
function atan2s(a, b) { return (Math.atan2(b, a) + PI) / PI * 2; }
T.building = function (key, wTiles, hTiles, col) {
  try {
    const k = BCFG[key] ? key : 'house', wt = max(2, wTiles | 0 || 5), ht = max(2, hTiles | 0 || 3);
    return memo('b' + k + wt + 'x' + ht + (col || ''), () => mkBuilding(k, wt, ht, col));
  } catch (e) { (T._errs = T._errs || {})['b' + key] = String(e && e.stack || e); return null; }
};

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
T.sheet = function (kind, theme, sc) {
  try {
    const S = sc || 3;
    if (kind === 'objs') {
      const keys = Array.isArray(theme) ? theme : T.objKeys(), W = 1500, pad = 6; let x = pad, y = pad, rowH = 0; const pos = [];
      for (const k of keys) { const o = T.obj(k); if (!o) continue; const cw = max(o.w * S, k.length * 6 + 4) + pad; if (x + cw > W) { x = pad; y += rowH + pad; rowH = 0; } pos.push([k, o, x, y]); x += cw; rowH = max(rowH, o.h * S + 12); }
      const c = cv(W, y + rowH + pad), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#3a3640'; g.fillRect(0, 0, W, c.height);
      for (const [k, o, px, py] of pos) { g.fillStyle = '#4a4650'; g.fillRect(px - 2, py - 2, o.w * S + 4, o.h * S + 4); g.drawImage(o.cv, 0, 0, o.w, o.h, px, py, o.w * S, o.h * S); labelCv(c, k, px, py + o.h * S + 9); g.fillStyle = '#f0f'; g.fillRect(px + o.ax * S, py + o.ay * S, 2, 2); }
      return c;
    }
    if (kind === 'blds') {
      const BS = sc || 2, ks = ['shop', 'smith', 'stash', 'guild', 'portalhall', 'merc', 'arena', 'quest', 'rewards', 'awaken', 'house'], c = cv(3 * (80 * BS + 20) + 10, 4 * (48 * BS + 14) + 10), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#4c4439'; g.fillRect(0, 0, c.width, c.height);
      ks.forEach((k, i) => { const b = T.building(k, 5, 3), X = (i % 3) * (80 * BS + 20) + 10, Y = floor(i / 3) * (48 * BS + 14) + 4; if (b) g.drawImage(b, X, Y, 80 * BS, 48 * BS); labelCv(c, k, X, Y + 48 * BS + 10); });
      return c;
    }
    const th = theme && TD[theme] ? [theme] : THEMES, c = cv(16 * 16 * S / 2 + 20, th.length * (16 * S * 5 + 20)), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height);
    let y = 4; const s2 = S / 1.5;
    for (const t of th) { for (let v = 0; v < 12; v++) g.drawImage(T.floor(t, v), v * 16 * s2, y, 16 * s2, 16 * s2); y += 16 * s2 + 3; for (let m = 0; m < 16; m++) g.drawImage(T.wall(t, m, 0), m * 16 * s2, y, 16 * s2, 16 * s2); y += 16 * s2 + 3; for (let f = 0; f < 4; f++) g.drawImage(T.hazard(t, f), f * 16 * s2, y, 16 * s2, 16 * s2); g.drawImage(T.door(t, 0), 5 * 16 * s2, y, 16 * s2, 16 * s2); g.drawImage(T.door(t, 1), 6 * 16 * s2, y, 16 * s2, 16 * s2); y += 16 * s2 + 14; }
    return c;
  } catch (e) { return null; }
};


/* ---- extension kit for tiles2.js (painter + helpers); keep at the very end ---- */
T._kit = { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, TAU, EXT };

})();
