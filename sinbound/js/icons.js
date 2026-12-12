/* SINBOUND icons: procedural 16x16 pixel-art icon set, baked lazily into small canvases.
   Public API (window.SB.Icons): get(key) url(key) img(key,px) keys() sheet(cols,scale)
   Art is authored as character grids (see Buf.grid) plus a few geometric helpers; an automatic selective
   outline pass is applied.  No randomness, no external assets.  Only SB.DATA colours are read lazily. */
(function () {
'use strict';
const SB = window.SB = window.SB || {};
const N = 16;
const OL = '#0d0a09';   // outline base (selective: mixed toward the neighbouring colour)

/* ---------------------------------------------------------------- colour helpers */
const rgbC = {};
function rgb(c) {
  let r = rgbC[c]; if (r) return r;
  let s = c.charAt(0) === '#' ? c.slice(1) : c;
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  return (rgbC[c] = [parseInt(s.substr(0, 2), 16), parseInt(s.substr(2, 2), 16), parseInt(s.substr(4, 2), 16)]);
}
const h2 = n => (n < 16 ? '0' : '') + n.toString(16);
const hex = (r, g, b) => '#' + h2(r) + h2(g) + h2(b);
function mix(a, b, t) {
  const x = rgb(a), y = rgb(b);
  return hex(Math.round(x[0] + (y[0] - x[0]) * t), Math.round(x[1] + (y[1] - x[1]) * t), Math.round(x[2] + (y[2] - x[2]) * t));
}
const lum = c => { const x = rgb(c); return x[0] * 0.3 + x[1] * 0.59 + x[2] * 0.11; };
const rampC = {};
/* 3-tone ramp: cool shadow, base, warm light */
function ramp(c) { return rampC[c] || (rampC[c] = [mix(c, '#120a28', 0.46), c, mix(c, '#fff0c8', 0.42)]); }
const MAT = {
  steel: '#9aa6b8', iron: '#737c8a', dsteel: '#4f5766', gold: '#e6b73a', brass: '#b48a34', copper: '#b9683a', silver: '#cdd5df',
  wood: '#8c5b2d', dwood: '#5d3a1c', leather: '#94603a', dleather: '#5e3c24', cloth: '#56699f', linen: '#d0c4a4', bone: '#ddd4ba',
  red: '#cc3b30', blood: '#8e1b22', blue: '#3f82dd', green: '#4aa457', purple: '#8d52d6', obs: '#3d3556', white: '#f1ede4',
  black: '#2a2630', pink: '#e84393', teal: '#16a085', orange: '#d9772a', gray: '#7f8c8d', flesh: '#e8a98a', ice: '#7fd8ff',
  fire: '#ff7a3d', spark: '#ffe94d', venom: '#7bd64a', dark: '#b06cff', light: '#fff4b0', rust: '#a8552a', ruby: '#d62f4a',
  sapph: '#3b6cf0', emer: '#2fbf6a', amber: '#ffb020', stone: '#6e6a66', moss: '#5a7a3a'
};
const col = m => MAT[m] || m;
const SL = ['abc', 'def', 'ghi', 'jkl', 'mno'];
function mkpal(mats, extra) {
  const p = { w: '#fff8e8', x: OL };
  (mats || []).forEach((m, i) => {
    if (!m) return;
    const r = Array.isArray(m) ? m : ramp(col(m)), s = SL[i];
    p[s[0]] = r[0]; p[s[1]] = r[1]; p[s[2]] = r[2];
  });
  if (extra) for (const k in extra) p[k] = col(extra[k]);
  return p;
}

/* ---------------------------------------------------------------- pixel buffer */
const DEM = { c: 'b', f: 'e', i: 'h', l: 'k', o: 'n' };   // right-half highlight demotion for mirrored art
let curKey = '';
const warns = [];
const warn = m => { warns.push(curKey + ': ' + m); };
function Buf() { this.p = new Array(N * N).fill(null); }
Buf.prototype = {
  set(x, y, c) { if (c && x >= 0 && y >= 0 && x < N && y < N) this.p[y * N + x] = c; return this; },
  get(x, y) { return (x < 0 || y < 0 || x >= N || y >= N) ? null : this.p[y * N + x]; },
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; },
  line(x0, y0, x1, y1, c) {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
    return this;
  },
  /* disc with centre in pixel-edge coordinates (8,8 = canvas centre) */
  disc(cx, cy, r, c) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x + 0.5 - cx, dy = y + 0.5 - cy; if (dx * dx + dy * dy <= r * r) this.set(x, y, c); }
    return this;
  },
  /* 3-tone lit sphere (light from top-left) + highlight pixel; m = [dark,mid,light] or colour */
  ball(cx, cy, r, m, hi) {
    const t = Array.isArray(m) ? m : ramp(col(m));
    const lx = cx - r * 0.38, ly = cy - r * 0.38;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const d = Math.hypot(x + 0.5 - lx, y + 0.5 - ly) / r;
      this.set(x, y, d < 0.5 ? t[2] : d < 1.08 ? t[1] : t[0]);
    }
    if (hi !== false) this.set(Math.round(cx - r * 0.42 - 0.5), Math.round(cy - r * 0.42 - 0.5), hi || '#fff8e8');
    return this;
  },
  /* pixels with x+y in [a0,a1], y in [y0,y1]; tones indexed by (a-a0) (diagonal bands running up-right) */
  diag(a0, a1, y0, y1, tones) {
    for (let y = y0; y <= y1; y++) for (let a = a0; a <= a1; a++) this.set(a - y, y, tones[Math.min(a - a0, tones.length - 1)]);
    return this;
  },
  /* pixels with x-y in [c0,c1] (bands running down-right), x in [x0,x1] */
  adiag(c0, c1, x0, x1, tones) {
    for (let x = x0; x <= x1; x++) for (let c = c0; c <= c1; c++) this.set(x, x - c, tones[Math.min(c - c0, tones.length - 1)]);
    return this;
  },
  /* character grid; mats = material list (slot a-c, d-f, g-i, j-l, m-o), o = {mir, ox, oy, x:{extra chars}} */
  grid(rows, mats, o) {
    o = o || {};
    const pal = mkpal(mats, o.x);
    let w = 0; for (const r of rows) w = Math.max(w, r.length);
    const W = o.mir ? w * 2 : w;
    const ox = o.ox != null ? o.ox : (N - W) >> 1, oy = o.oy != null ? o.oy : (N - rows.length) >> 1;
    rows.forEach((r, j) => {
      if (r.length !== w) warn('row ' + j + ' len ' + r.length + ' != ' + w);
      for (let i = 0; i < r.length; i++) {
        const ch = r.charAt(i);
        if (ch === '.' || ch === ' ') continue;
        const c = pal[ch];
        if (!c) { warn('unknown char ' + ch); this.set(ox + i, oy + j, '#ff00ff'); if (o.mir) this.set(ox + W - 1 - i, oy + j, '#ff00ff'); continue; }
        this.set(ox + i, oy + j, c);
        if (o.mir) this.set(ox + W - 1 - i, oy + j, o.lit === false ? c : (pal[DEM[ch]] || c));
      }
    });
    return this;
  },
  blit(o, dx, dy) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = o.get(x, y); if (c) this.set(x + (dx || 0), y + (dy || 0), c); } return this; },
  /* selective outline: each empty pixel touching a filled one takes a darkened version of that neighbour */
  outline(mode) {
    const q = this.p.slice(), L = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (q[y * N + x]) continue;
      let best = null;
      for (const d of L) { const nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; const c = q[ny * N + nx]; if (c && (!best || lum(c) < lum(best))) best = c; }
      if (best) this.p[y * N + x] = mode ? mode : mix(best, OL, 0.8);
    }
    return this;
  },
  /* per-pixel callback fn(x,y,a=x+y,b=x-y) -> colour|falsy */
  each(fn) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const c = fn(x, y, x + y, x - y); if (c) this.set(x, y, c); } return this; },
  /* quadratic bezier as a polyline of integer points */
  bez(p0, p1, p2, fn) {
    let lx = -9, ly = -9;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, u = 1 - t, x = Math.round(u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0]), y = Math.round(u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]);
      if (x !== lx || y !== ly) { fn(x, y, t); lx = x; ly = y; }
    }
    return this;
  },
  spark(x, y, c, c2) { this.set(x, y, c || '#fff8e8'); const k = c2 || c || '#fff8e8'; this.set(x - 1, y, k); this.set(x + 1, y, k); this.set(x, y - 1, k); this.set(x, y + 1, k); return this; },
  canvas() {
    const cv = document.createElement('canvas'); cv.width = cv.height = N;
    const g = cv.getContext('2d'), id = g.createImageData(N, N);
    for (let i = 0; i < N * N; i++) { const c = this.p[i]; if (!c) continue; const r = rgb(c); id.data[i * 4] = r[0]; id.data[i * 4 + 1] = r[1]; id.data[i * 4 + 2] = r[2]; id.data[i * 4 + 3] = 255; }
    g.putImageData(id, 0, 0);
    return cv;
  }
};

/* ---------------------------------------------------------------- registry */
const defs = Object.create(null), order = [];
function def(key, fn) { if (!defs[key]) order.push(key); defs[key] = fn; }
/* shorthand: character grid + outline.  o.glow = rim colour (outline becomes coloured), o.sp = [[x,y,col],..] sparkles */
function G(key, mats, rows, o) {
  def(key, b => {
    o = o || {};
    b.grid(rows, mats, o);
    if (o.fn) o.fn(b);
    b.outline(o.glow ? mix(o.glow, OL, 0.45) : null);
    if (o.sp) for (const s of o.sp) b.spark(s[0], s[1], s[2], s[3]);
  });
}
/* lazy data lookups with fallbacks */
const D = () => (SB.DATA = SB.DATA || {});
const FALL_ELE = { phys: '#dddddd', fire: '#ff7a3d', ice: '#7fd8ff', lightning: '#ffe94d', dark: '#b06cff', light: '#fff4b0', poison: '#7bd64a' };
const FALL_SIN = { pride: '#f1c40f', greed: '#27ae60', lust: '#e84393', envy: '#16a085', gluttony: '#d35400', wrath: '#c0392b', sloth: '#7f8c8d' };
const FALL_RAR = [null, '#c4c4c4', '#5ec26a', '#4aa3ff', '#b05cff', '#ff9d2e', '#ff4d6d', '#ffe066'];
const eleCol = e => (D().ELE_COLOR && D().ELE_COLOR[e]) || FALL_ELE[e] || '#dddddd';
const sinCol = s => (D().SINS && D().SINS[s] && D().SINS[s].color) || FALL_SIN[s] || '#aaaaaa';
const rarCol = i => (D().RARITY && D().RARITY[i] && D().RARITY[i].color) || FALL_RAR[i] || '#888888';

/* ---------------------------------------------------------------- skill plate */
function plate(b, c) {
  const rim = mix(c, '#ffffff', 0.18), shade = mix(c, '#0a0605', 0.55), edge = mix(c, OL, 0.86);
  const top = mix(c, '#0a0605', 0.7), bot = mix(c, '#0a0605', 0.8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if ((x === 0 || x === 15) && (y === 0 || y === 15)) continue;
    let v;
    if (x === 0 || y === 0 || x === 15 || y === 15) v = edge;
    else if (x === 1 || y === 1) v = rim;
    else if (x === 14 || y === 14) v = shade;
    else v = (y < 8) ? top : bot;
    b.set(x, y, v);
  }
  b.set(1, 1, mix(rim, '#ffffff', 0.4));
}
/* glyph (12x12 art, outlined in plate-dark) composited inside the plate */
function SK(key, getCol, mats, rows, o) {
  def(key, b => {
    const c = getCol();
    plate(b, c);
    const g = new Buf();
    g.grid(rows, mats(c), { ox: 2, oy: 2, x: o && o.x, mir: o && o.mir });
    if (o && o.fn) o.fn(g, c);
    g.outline(mix(c, '#000000', 0.82));
    for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); }
  });
}
const SKE = ele => () => eleCol(ele), SKS = sin => () => sinCol(sin);


/* ---------------------------------------------------------------- diagonal weapon builder (blade runs bottom-left to top-right) */
/* o: w blade width (2-3), ty tip row, gy guard row, G guard half length, k guard thickness, gl grip length,
   bl/gd/hd/pm ramps [dark,mid,light] for blade/guard/grip/pommel */
function dweapon(b, o) {
  const w = o.w || 2, ty = o.ty, gy = o.gy, G = o.G == null ? 2 : o.G, gl = o.gl == null ? 2 : o.gl, k = o.k || 2;
  const B = o.bl, Gd = o.gd, H = o.hd, P = o.pm || o.gd, xg = 15 - gy;
  const tones = w === 3 ? [B[2], B[1], B[0]] : [B[2], B[1]];
  for (let y = ty + 1; y < gy; y++) for (let i = 0; i < w; i++) b.set(15 + i - y, y, tones[i]);
  b.set(14 + w - ty, ty, B[1]);
  for (let u = -G; u <= G; u++) for (let i = 0; i < k; i++) b.set(xg + u + i, gy + u, u < 0 ? Gd[2] : u < G ? Gd[1] : Gd[0]);
  for (let y = gy + 1; y <= gy + gl; y++) { b.set(15 - y, y, y % 2 ? H[2] : H[1]); b.set(16 - y, y, H[0]); }
  const py = gy + gl + 1;
  b.set(15 - py, py, P[2]); b.set(16 - py, py, P[1]); b.set(15 - py, py + 1, P[1]); b.set(16 - py, py + 1, P[0]);
}
const R = (m) => Array.isArray(m) ? m : ramp(col(m));
def('item:sword_1', b => {
  dweapon(b, { w: 2, ty: 5, gy: 10, G: 2, gl: 2, bl: R('#8d94a0'), gd: R('#5f6572'), hd: R('dleather'), pm: R('#5f6572') });
  const rs = ramp(MAT.rust);
  b.set(10, 6, rs[1]); b.set(8, 8, rs[1]); b.set(9, 8, rs[0]); b.set(6, 9, rs[1]); b.set(11, 5, rs[2]);
  b.outline();
});
def('item:sword_10', b => {
  const st = R('#a9b4c6');
  dweapon(b, { w: 3, ty: 3, gy: 11, G: 3, gl: 2, bl: st, gd: R('gold'), hd: R('leather'), pm: R('gold') });
  for (let y = 5; y < 11; y += 2) b.set(15 - y + 1, y, '#fff8e8');
  b.outline();
});
def('item:sword_20', b => {
  const ib = R('#7fd0e6');
  dweapon(b, { w: 3, ty: 3, gy: 11, G: 3, k: 3, gl: 2, bl: ib, gd: R('#d9a23a'), hd: R('dleather'), pm: R('#d9a23a') });
  for (let y = 4; y < 11; y += 2) b.set(17 - y, y, null);
  for (let y = 5; y < 11; y += 2) b.set(15 - y + 1, y, '#f4ffff');
  b.set(4, 11, '#ff3b5c'); b.set(4, 12, '#a00f2a');
  b.outline(mix('#6fe3ff', OL, 0.5));
  b.spark(13, 2, '#ffffff', '#8fe6ff');
});


/* ---- axes, daggers, spears ---- */
function haft(b, y0, H, y1) { for (let y = y0; y <= (y1 || 13); y++) { b.set(15 - y, y, y % 3 === 0 ? H[2] : H[1]); b.set(16 - y, y, H[0]); } }
/* o: hy haft top row, bc head centre (x-y), R lateral reach, fl flare, dbl double bit, bl blade ramp, hd haft ramp */
function axe(b, o) {
  haft(b, o.hy, o.hd);
  const B = o.bl, R = o.R, fl = o.fl;
  b.each((x, y, a, bb) => {
    const d = a - 15.5, ad = Math.abs(d);
    if (d > 0 && !o.dbl && ad > 2.5) return null;
    const reach = d > 0 && !o.dbl ? 2.5 : R;
    if (ad > reach) return null;
    const h = 1 + fl * ad - (ad < 1.5 ? 0.6 : 0);
    if (Math.abs(bb - o.bc) > h) return null;
    if (d < 0) return ad >= reach - 1.6 ? B[2] : ad > 2.4 ? B[1] : B[0];
    return ad >= reach - 1.6 && o.dbl ? B[1] : B[0];
  });
}
def('item:axe_5', b => {
  axe(b, { hy: 5, bc: 5, R: 7, fl: 0.42, bl: R('#a4acb8'), hd: R('wood') });
  b.set(9, 6, null); b.outline();
});
def('item:axe_15', b => {
  axe(b, { hy: 8, bc: 3, R: 7.5, fl: 0.5, dbl: true, bl: R('#8f99aa'), hd: R('#6b4426') });
  b.set(8, 7, '#e6b73a'); b.set(7, 8, '#e6b73a'); b.set(9, 6, '#e6b73a'); b.set(10, 5, '#e6b73a');
  b.outline();
});
def('item:dagger_5', b => {
  dweapon(b, { w: 2, ty: 6, gy: 10, G: 1, gl: 1, bl: R('#aab2be'), gd: R('#6d7280'), hd: R('#6b4426'), pm: R('#6d7280') });
  b.outline();
});
def('item:dagger_15', b => {
  dweapon(b, { w: 2, ty: 3, gy: 10, G: 1, gl: 2, bl: R('#8a7fb8'), gd: R('#3d3556'), hd: R('#2f2640'), pm: R('#3d3556') });
  b.set(5, 10, '#ff4d8a'); b.set(6, 3, null);
  for (let y = 5; y < 10; y += 2) b.set(16 - y, y, '#d9ccff');
  b.outline(mix('#9a6cff', OL, 0.55));
});
/* spear: o.L head length, o.bt tip b-coordinate */
function spear(b, o) {
  haft(b, o.ty, o.hd);
  const B = o.bl, ac = 15.5;
  b.each((x, y, a, bb) => {
    const s = o.bt - bb, d = a - ac;
    if (s < 0 || s > o.L) return null;
    const hw = (s < o.L * 0.5 ? s * 0.85 + 0.6 : (o.L - s) * 0.55 + 0.6 + o.sw);
    if (Math.abs(d) > hw) return null;
    return Math.abs(d) < 1 ? B[1] : d < 0 ? B[2] : B[0];
  });
}
def('item:spear_5', b => {
  spear(b, { ty: 6, bt: 11, L: 8, sw: 0, bl: R('#aab2be'), hd: R('#9a7a52') });
  b.outline();
});
def('item:spear_15', b => {
  spear(b, { ty: 6, bt: 12, L: 10, sw: 0.4, bl: R('#8f99aa'), hd: R('#5a3a22') });
  b.each((x, y, a, bb) => { const s = 12 - bb; return (s >= 10 && s <= 12 && Math.abs(a - 15.5) < 1.6) ? '#e6b73a' : null; });
  b.set(5, 9, '#c0392b'); b.set(4, 10, '#c0392b'); b.set(5, 10, '#8e1b22');
  b.set(8, 5, R('#8f99aa')[2]); b.set(7, 4, R('#8f99aa')[1]);
  b.outline();
});


/* ---- bows & staves ---- */
def('item:bow_1', b => {
  const W = R('#a06c3a'), S = '#e6dcc2';
  b.line(11, 2, 11, 13, S);
  b.bez([10, 1], [-1, 7.5], [10, 14], (x, y) => { b.set(x, y, W[2]); b.set(x + 1, y, W[1]); b.set(x + 2, y, W[0]); });
  b.set(11, 1, W[1]); b.set(11, 14, W[1]);
  b.rect(4, 7, 3, 3, '#5e3c24'); b.set(4, 7, '#8f5b33'); b.set(4, 9, '#3f2616');
  b.outline();
});
def('item:bow_10', b => {
  const W = R('#b0562e'), S = '#f0e8d0', Gd = R('gold');
  b.line(12, 2, 12, 13, S);
  b.bez([11, 0], [-2, 7.5], [11, 15], (x, y) => { b.set(x, y, W[2]); b.set(x + 1, y, W[1]); b.set(x + 2, y, W[0]); });
  b.rect(11, 0, 2, 1, Gd[1]); b.rect(11, 15, 2, 1, Gd[1]); b.set(11, 0, Gd[2]); b.set(11, 15, Gd[2]);
  b.rect(4, 6, 3, 4, '#5e3c24'); b.set(4, 6, Gd[2]); b.set(4, 9, Gd[1]); b.rect(4, 7, 1, 2, '#8f5b33');
  // nocked arrow pointing left
  b.line(4, 8, 12, 8, '#d9c9a0'); b.set(1, 8, '#dfe6ee'); b.set(2, 7, '#aab2be'); b.set(2, 9, '#aab2be'); b.set(2, 8, '#aab2be'); b.set(3, 8, '#8f99aa');
  b.set(13, 7, '#c0392b'); b.set(13, 9, '#c0392b'); b.set(12, 7, '#e8e8e8'); b.set(12, 9, '#e8e8e8');
  b.outline();
});
def('item:bow_20', b => {
  const W = R('#4fd6c2'), S = '#dffff8';
  b.line(11, 3, 11, 12, S);
  b.bez([9, 1], [-1, 7.5], [9, 14], (x, y) => { b.set(x, y, W[2]); b.set(x + 1, y, W[1]); b.set(x + 2, y, W[0]); });
  b.set(10, 0, W[2]); b.set(11, 1, W[1]); b.set(11, 2, W[0]); b.set(10, 15, W[2]); b.set(11, 14, W[1]); b.set(11, 13, W[0]);
  b.set(3, 7, '#ffffff'); b.set(3, 8, '#bffff0'); b.set(4, 8, '#ffffff');
  b.set(13, 5, '#bffff0'); b.set(14, 9, '#8ff2de'); b.set(13, 11, '#bffff0');
  b.outline(mix('#3ae0c8', OL, 0.5));
  b.spark(2, 12, '#ffffff', '#8ff2de');
});
function shaft(b, y0, H, y1) { haft(b, y0, H, y1); }
def('item:staff_1', b => {
  const W = R('#8c5b2d'), Lf = R('#5fae4a');
  shaft(b, 5, W);
  b.set(11, 4, W[1]); b.set(12, 4, W[0]); b.set(10, 4, W[2]); b.set(10, 3, W[2]); b.set(13, 3, W[0]); b.set(13, 2, W[0]);
  b.ball(12, 3, 2, W, W[2]);
  b.set(9, 2, Lf[1]); b.set(8, 1, Lf[2]); b.set(9, 1, Lf[1]);  b.set(14, 5, Lf[1]); b.set(14, 4, Lf[2]);
  b.outline();
});
def('item:staff_10', b => {
  const W = R('#7a4a26'), Gd = R('gold'), Cr = R('#4a8dff');
  shaft(b, 6, W);
  for (const y of [8, 11]) { b.set(15 - y, y, Gd[2]); b.set(16 - y, y, Gd[1]); }
  b.set(8, 8, '#8ff2ff'); b.set(5, 10, '#8ff2ff'); b.set(7, 9, null); b.set(7, 9, W[2]);
  b.set(9, 5, W[1]); b.set(10, 5, W[1]); b.set(11, 5, W[0]);
  b.ball(12, 3.5, 2.5, Cr);
  b.set(10, 4, Gd[1]); b.set(10, 5, Gd[2]); b.set(11, 5, Gd[1]); b.set(14, 4, Gd[0]); b.set(14, 5, Gd[0]); b.set(13, 5, Gd[1]); b.set(12, 1, Gd[2]); b.set(11, 1, Gd[2]); b.set(13, 1, Gd[1]);
  b.outline();
});
def('item:staff_20', b => {
  const W = R('#3a3350'), Cr = R('#b05cff');
  shaft(b, 6, W);
  for (const y of [8, 11]) { b.set(15 - y, y, '#8d52d6'); }
  b.set(8, 5, W[1]); b.set(10, 5, W[1]); b.set(11, 5, W[0]); b.set(9, 5, W[1]);
  b.ball(12, 3.5, 3, Cr, '#ffffff');
  b.set(12, 3, '#f0d8ff'); b.set(13, 4, '#d9a8ff');
  b.set(8, 3, '#d9a8ff'); b.set(11, 0, '#d9a8ff'); b.set(15, 6, '#b05cff'); b.set(8, 1, '#b05cff');
  b.outline(mix('#b05cff', OL, 0.45));
  b.spark(14, 1, '#ffffff', '#c78bff');
});


/* ---- armour: heads ---- (mirrored half-grids; c = highlight, b = mid, a = shade) */
G('item:head_1', ['#9a6a3e', '#5e3c24', '#d9b84a'], [
  '....cbb', '..cbbbb', '.cbbbbb', 'cbbbbba', 'cbbbbba', 'cbbbbba',
  'fdddddh', 'cbb....', 'bbb....', '.bb....', '..b....'], { mir: true });
G('item:head_10', ['#8d97a8', '#566070', '#e6b73a'], [
  '....cbb', '..ccbbb', '.ccbbbc', 'cbbbbbc', 'cwbbbbc', 'cbbbbbc',
  'ihhhhhg', 'cbb...b', 'cbb...b', 'abb...b', '.ab...b', '..a....'], { mir: true });
G('item:head_20', ['#4a4560', '#d62f4a', '#b48a34'], [
  '......c', '...c.cb', 'c..b.bb', 'cb.bbbb', 'bbbbbbb', 'cbbfbfb',
  'bbebbee', 'hggggggg'.slice(1), 'aaaaaaa'], { mir: true, glow: '#d62f4a', sp: [[13, 2, '#ff8aa0', '#d62f4a']] });
/* ---- chests ---- */
G('item:chest_1', ['#b58f5a', '#5e3c24', '#e6c95a'], [
  '.ccbb..', 'ccbbbb.', 'cbbbbbe', '..cbbbh', '..bbabe', '..cbbbe', '..bbabh', '..cbbbe', '..bbabh', '.ccbbbe', '.fddddd', '.edddde'], { mir: true });
G('item:chest_10', ['#8d97a8', '#566070', '#e6b73a'], [
  '.ccbb..', 'ccbcbbc', 'cbcbcbc', 'cbcbcbc', 'bcbcbcb', 'bcbcbcb', 'cb.bcbc', '..cbcbc', '..deedd', '..cbcbh', '.cbcbcb', '.bcbcbc', '.aaaaaa'], { mir: true });
G('item:chest_20', ['#a9b4c6', '#6d7686', '#e6b73a', '#d62f4a'], [
  '.cccbb.', 'cffbbbc', 'cfcbbcb', 'ccbbbcb', 'cbbbbhe', 'cbbbhke', '.bbbbhe', '.abbbbh', '.ebbbbb', '.fhhhhh', '.ehbbbb', '..abbbb', '..aaaaa'.replace('a','a')], { mir: true, glow: '#ffd23f' });
/* ---- hands ---- */
G('item:hands_1', ['#cdbf9a', '#8f7a52', '#6a5a8a'], [
  '...cb.cb....', '..ccbccb.cb.', '..cbbcbbccb.', '..cbbbbbbbb.', 'cbcbbbbbbba.', 'cbbbbbbbbba.', '.cbbbbbbbba.', '..bbbbbbbaa.', '..ggggggggg.', '..hiihhhhhh.', '..ggggggggg.'], { });
G('item:hands_10', ['#9ba5b6', '#5a4630', '#6d7686'], [
  '..cb.cb.cb..', '..cbbcbbcbb.', '.ccbbbbbbbb.', '.cbcbcbcbcb.', 'ccbcbcbcbca.', 'cbbbbbbbbba.', '.bbbbbbbbba.', '..bbbbbbba..', '..dddddddd..', '..ffeefeeed.', '..dddddddd..'], { });
G('item:hands_20', ['#7b8294', '#e6b73a', '#3a3042'], [
  '.cb.cb.cb.cb', '.cbbcbbcbbcb', 'ccbbbbbbbbba', 'cbbwbbwbbwba', 'cbeeeeeeeeba', 'cbbbbbbbbbba', '.cbbbbbbbbb.', '..bbbbbbbbb.', '..dddddddd..', '..deffeeeed.', '..dddddddd..'], { glow: '#ffd23f' });
/* ---- legs ---- */
G('item:legs_1', ['#cbbd94', '#5e3c24', '#e6c95a'], [
  'fddddhh', 'cbbbbba', 'cbbbbba', 'cbbbba.', 'cbbbba.', 'cbbba..', 'cbbba..', '.cbba..', '.cbba..', '.cbba..', '.bbba..', '.dddd..'], { mir: true });
G('item:legs_10', ['#8d97a8', '#566070', '#7a5230'], [
  'ghhhhhh', 'cccccca', 'bbbbbba', 'cccccc.', 'bbbbba.', 'cbbcbb.', 'ccccc..', 'bbbba..', 'ccccc..', 'bbbba..', 'cbcba..', 'aaaaa..'], { mir: true });
G('item:legs_20', ['#a9b4c6', '#6d7686', '#e6b73a', '#d62f4a'], [
  'ihhhhhk', 'cbbbbbk', 'cbbbbbk', 'ihhhhhj', 'cbbbba.', 'cbbbba.', 'cwbbba.', 'cbbba..', 'cbbba..', 'ihhha..', 'cbbba..', 'bbbba..'], { mir: true, glow: '#ffd23f' });
/* ---- feet (side view, facing right) ---- */
G('item:feet_1', ['#8a5a34', '#4e3320', '#c9b99a'], [
  '..gggg......', '..hhhh......', '..cbbb......', '..cbbbh.....', '..cbbbb.....', '..cbbbba....', '..cbbbbba...', '.cbbbbbbbaa.', 'cbbbbbbbbbba', 'dddddddddddd'].map(r => r.slice(0, 12)), { });
G('item:feet_10', ['#4f7a42', '#2f4a28', '#e6b73a', '#f0e6c8'], [
  'llllll......', 'kkkkkk......', '.cbbbb......', '.cbbbh......', '.cbbbb......', '.cbbbbb.....', '.ebeeba.....', '.cbbbbbba...', 'cbbbbbbbbaa.', 'cbbbbbbbbbba', 'dddddddddddd'].map(r => r.slice(0, 12)), { });
G('item:feet_20', ['#8a96ae', '#4a5870', '#6fe6ff'], [
  '..cbbb......', '..cbbb......', '..cbbbh.....', '..cbbbb.....', '..cbbbba....', '..cbbbbba...', '.cbbbbbbbaa.', 'cbbbbbbbbbbb', 'cbbbbbbbbbbc', 'dddddddddddf'].map(r => r.slice(0, 12)), { glow: '#6fe6ff' });


/* ---- rings & amulets ---- */
function ringBand(b, cy, rx, ry, th, M) {
  b.each((x, y) => {
    const dx = (x + 0.5 - 8) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy;
    if (d > 1 || d < Math.pow(1 - th / rx, 2)) return null;
    const l = dx * -0.7 + dy * -0.7;
    return l > 0.35 ? M[2] : l > -0.3 ? M[1] : M[0];
  });
}
function gem(b, cx, cy, r, M, hi) {   // faceted round gem: lit ball with a lighter table
  b.ball(cx, cy, r, M, hi);
}
def('item:ring_1', b => {
  const M = R('copper');
  ringBand(b, 9, 5.5, 5, 1.7, M);
  b.set(5, 6, '#ffd6a0'); b.set(6, 5, '#ffd6a0'); b.outline();
});
def('item:ring_10', b => {
  const M = R('silver');
  ringBand(b, 9.5, 5.5, 5, 2, M);
  b.set(8, 4, M[1]); b.set(8, 5, null);
  b.rect(7, 3, 2, 2, '#f4fbff'); b.set(7, 3, '#ffffff'); b.set(8, 4, '#9ec6e8'); b.set(6, 3, M[1]); b.set(9, 3, M[1]);
  b.set(5, 7, '#ffffff'); b.outline();
});
def('item:ring_20', b => {
  const M = R('gold');
  ringBand(b, 10, 5.5, 4.5, 2, M);
  b.ball(8, 5, 3, R('#e0243f'), '#ffd0d8'); b.set(8, 5, '#ff8095'); b.set(9, 6, '#7a0f22');
  b.set(5, 6, M[1]); b.set(11, 6, M[0]); b.set(5, 4, M[2]); b.set(11, 4, M[1]);
  b.outline(mix('#ff3b5c', OL, 0.5));
  b.spark(13, 2, '#ffffff', '#ff8095');
});
function chain(b, x0, y0, x1, y1, c1, c2) {
  let i = 0; const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy;
  for (;;) { b.set(x0, y0, (i++ % 2) ? c1 : c2); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
}
def('item:amulet_1', b => {
  const C = '#6a4a2c', C2 = '#3f2a18';
  chain(b, 2, 1, 7, 6, C, C2); chain(b, 13, 1, 8, 6, C, C2);
  b.grid(['..bbbb..', '.cbbbba.', '.cbbbba.', '..cbba..', '..cbba..', '..cbba..', '...bba..', '...ba...', '...a....'], ['#e4dcc2'], { ox: 4, oy: 6 });
  b.set(7, 6, C); b.set(8, 6, C2); b.set(6, 7, '#8a8070'); b.set(10, 9, '#a79c84'); b.outline();
});
def('item:amulet_10', b => {
  const S = R('silver');
  chain(b, 2, 0, 7, 5, S[2], S[0]); chain(b, 13, 0, 8, 5, S[2], S[0]);
  b.disc(8, 10, 5, S[1]); b.ball(8, 10, 4, S, false); b.set(8, 5, S[2]); b.set(7, 5, S[2]);
  b.ball(8, 10, 2.7, R('#2f5fe0'), '#d0e0ff'); b.set(9, 11, '#1a2fa0'); b.set(7, 10, '#6f9bff');
  b.outline();
});
def('item:amulet_20', b => {
  const M = R('#2a2438'), Gd = R('#c79a2e'), V = R('#a24dff');
  chain(b, 1, 0, 7, 4, '#7a5a1c', '#3b2a0a'); chain(b, 14, 0, 9, 4, '#7a5a1c', '#3b2a0a');
  b.disc(8, 10, 5, Gd[1]); b.ball(8, 10, 4.1, M, false);
  b.disc(8, 10, 2.4, V[0]); b.ball(8, 10, 2, V, false);
  b.set(8, 9, '#f2d8ff'); b.set(7, 10, '#d08cff'); b.set(9, 11, '#5a1fa0');
  b.set(8, 4, Gd[2]); b.set(8, 15, Gd[0]); b.set(2, 10, Gd[2]); b.set(14, 10, Gd[0]);
  b.set(4, 6, Gd[2]); b.set(12, 6, Gd[1]); b.set(4, 14, Gd[1]); b.set(12, 14, Gd[0]);
  b.outline(mix('#a24dff', OL, 0.45));
  b.spark(14, 3, '#ffffff', '#c78bff'); b.set(1, 13, '#d08cff');
});

/* ---- potions ---- */
const GL = ['#6f86a0', '#bcd0e6', '#f2f8ff'];
function potion(b, o) {
  const cx = 8, r = o.r, cy = 15 - r, top = cy - r, nh = o.nh, L = R(o.liq), lvl = top + 2;
  b.rect(cx - 2, top - nh, 4, nh + 2, GL[1]); b.rect(cx - 2, top - nh, 1, nh + 2, GL[2]); b.rect(cx + 1, top - nh, 1, nh + 2, GL[0]);
  b.rect(cx - 2, top - nh - 2, 4, 2, '#8c5b2d'); b.rect(cx - 2, top - nh - 2, 1, 2, '#c08a52'); b.rect(cx + 1, top - nh - 2, 1, 2, '#5a3a1c');
  b.ball(cx, cy, r, L, false);
  for (let y = 0; y < lvl; y++) for (let x = 0; x < N; x++) if (b.get(x, y) && y >= top) b.set(x, y, x < cx ? GL[2] : GL[1]);
  b.set(cx - r + 1, cy - 1, '#ffffff'); b.set(cx - r + 1, cy, '#ffffff'); b.set(cx - r + 2, cy - 2, '#ffe8e8');
  b.set(cx - 1, lvl, mix(L[2], '#ffffff', 0.4));
  if (o.band) { b.rect(cx - 2, top - 1, 4, 1, '#e6b73a'); b.set(cx - 2, top - 1, '#ffe27a'); b.set(cx + 1, top - 1, '#a87a1a'); }
  b.outline();
}
def('con:hp_s', b => potion(b, { r: 3, nh: 1, liq: '#d63c33' }));
def('con:hp_m', b => potion(b, { r: 4, nh: 2, liq: '#e0342f' }));
def('con:hp_l', b => { potion(b, { r: 5, nh: 2, liq: '#ee3a3a', band: true }); b.spark(13, 3, '#ffffff', '#ff9a9a'); });
def('con:hp_g', b => { potion(b, { r: 5, nh: 2, liq: '#ff5a5a', band: true }); b.spark(13, 3, '#ffffff', '#ff9a9a'); b.spark(3, 5, '#ffe0e0', '#ff9a9a'); });
def('con:hp_x', b => { potion(b, { r: 5, nh: 3, liq: '#ff8a8a', band: true }); b.spark(13, 3, '#ffffff', '#ffd27a'); b.spark(3, 5, '#fff2c0', '#ffd27a'); b.spark(12, 10, '#ffffff', '#ffd27a'); });
function flask(b, o) {   // triangular flask / kite vial
  const L = R(o.liq), top = o.top, h = o.h;
  for (let i = 0; i < h; i++) {
    const y = top + i, hw = o.kite ? Math.min(1 + Math.floor(i * 0.9), o.hw, o.hw + 1 - Math.floor(Math.max(0, i - h * 0.55) * 1.4)) : Math.min(2 + i * o.sl, o.hw);
    const w = Math.max(1, Math.round(hw));
    for (let x = -w; x < w; x++) {
      const edge = x === -w ? GL[2] : x === w - 1 ? GL[0] : null;
      const lvl = y >= top + o.lv;
      b.set(8 + x, y, edge || (lvl ? (x < -w / 3 ? L[2] : x > w / 3 ? L[0] : L[1]) : GL[1]));
    }
  }
}
def('con:mp_s', b => {
  b.rect(6, 1, 4, 2, '#8c5b2d'); b.set(6, 1, '#c08a52'); b.set(9, 2, '#5a3a1c');
  flask(b, { liq: '#3b7be0', top: 3, h: 11, hw: 4, kite: true, lv: 3 });
  b.set(6, 7, '#ffffff'); b.set(6, 8, '#d8ecff'); b.outline();
});
def('con:mp_m', b => {
  b.rect(6, 1, 4, 2, '#8c5b2d'); b.set(6, 1, '#c08a52'); b.set(9, 2, '#5a3a1c'); b.rect(6, 3, 4, 1, '#e6b73a');
  flask(b, { liq: '#4a95ff', top: 4, h: 10, hw: 6, sl: 0.9, lv: 3 });
def('con:mp_l', b => {
  b.rect(6, 1, 4, 2, '#8c5b2d'); b.set(6, 1, '#c08a52'); b.set(9, 2, '#5a3a1c'); b.rect(6, 3, 4, 1, '#e6b73a');
  flask(b, { liq: '#5aa8ff', top: 4, h: 10, hw: 6, sl: 0.9, lv: 2 });
  b.set(6, 9, '#ffffff'); b.set(5, 10, '#d8ecff'); b.set(9, 11, '#ffffff'); b.outline(); b.spark(13, 4, '#ffffff', '#8ec2ff'); b.spark(3, 6, '#ffffff', '#8ec2ff');
});
def('con:mp_g', b => {
  b.rect(6, 1, 4, 2, '#8c5b2d'); b.set(6, 1, '#c08a52'); b.set(9, 2, '#5a3a1c'); b.rect(6, 3, 4, 1, '#ffe27a');
  flask(b, { liq: '#7ac0ff', top: 4, h: 10, hw: 6, sl: 0.9, lv: 1 });
  b.set(6, 9, '#ffffff'); b.set(5, 10, '#d8ecff'); b.set(9, 11, '#ffffff'); b.outline(); b.spark(13, 4, '#ffffff', '#ffe27a'); b.spark(3, 6, '#ffffff', '#8ec2ff'); b.spark(12, 11, '#ffffff', '#8ec2ff');
});
  b.set(6, 9, '#ffffff'); b.set(5, 10, '#d8ecff'); b.set(9, 11, '#ffffff'); b.outline(); b.spark(13, 4, '#ffffff', '#8ec2ff');
});
G('con:scroll', ['#e8d9a8', '#b0894a', '#c0392b'], [
  '.hhhhhhhhhh.', 'hcbbbbbbbbbh', 'hbfbbbbbbbbh', '.hbbbbbbbbh.', '..bcbbbbbb..', '..bbibbbbb..', '..bbbbbbbb..', '..bbbbbbbb..', '.hbbbbbbbbh.', 'hcbbbbbbbbbh', '.hhhhhhhhhh.'].map(r => r), {});


/* ---- food ---- */
function bowl(b, B, Lq) {
  b.each((x, y) => {
    if (y < 8) return null;
    const dx = (x + 0.5 - 8) / 6.6, dy = (y - 8 + 0.5) / 5.6;
    if (dx * dx + dy * dy > 1) return null;
    return dx < -0.45 ? B[2] : dx < 0.35 ? B[1] : B[0];
  });
  b.each((x, y) => {
    const dx = (x + 0.5 - 8) / 6.8, dy = (y + 0.5 - 7.6) / 2.4, d = dx * dx + dy * dy;
    if (d > 1) return null;
    if (d > 0.62) return x < 8 ? B[2] : B[1];
    return x < 7 ? Lq[2] : x < 10 ? Lq[1] : Lq[0];
  });
  b.rect(5, 13, 6, 1, B[0]);
}
def('con:broth', b => {
  bowl(b, R('#a07850'), R('#efe6cc'));
  b.line(10, 7, 13, 3, '#e8e0c8'); b.line(11, 7, 14, 3, '#cfc6a8'); b.ball(13, 3, 1.5, R('#e8e0c8'), false); b.ball(15, 4, 1.5, R('#cfc6a8'), false);
  b.set(5, 7, '#b8a888'); b.set(6, 7, '#c9b99a'); b.set(7, 8, '#b8a888');
  b.set(4, 2, '#ffffff'); b.set(4, 3, '#cfd6de'); b.set(5, 4, '#ffffff'); b.set(7, 1, '#ffffff'); b.set(7, 2, '#cfd6de'); b.set(6, 3, '#ffffff');
  b.outline();
});
def('con:stew', b => {
  bowl(b, R('#6a7690'), R('#7fc4ff'));
  b.ball(7, 4, 2.5, R('#e8f6ff'), false); b.set(7, 6, '#bde6ff'); b.set(9, 6, '#9fd0f0');
  b.set(6, 3, '#26405a'); b.set(8, 3, '#26405a'); b.set(7, 5, '#26405a');
  b.set(11, 3, '#bfe6ff'); b.set(12, 2, '#ffffff'); b.set(3, 4, '#bfe6ff');
  b.outline(); 
});
def('con:tea', b => {
  const C = R('#e6dcc4'), T = R('#6fd34a');
  b.each((x, y) => {
    if (y < 6 || y > 13) return null;
    const dx = (x + 0.5 - 7.5);
    if (Math.abs(dx) > 5 - (y > 11 ? 1 : 0)) return null;
    if (y === 6) return Math.abs(dx) < 4.6 ? T[1] : C[2];
    return dx < -2.2 ? C[2] : dx < 2 ? C[1] : C[0];
  });
  b.rect(3, 6, 9, 1, C[2]); b.rect(4, 6, 7, 1, T[1]); b.set(5, 6, T[2]); b.set(6, 6, T[2]);
  b.rect(12, 8, 2, 1, C[1]); b.rect(13, 9, 1, 2, C[1]); b.rect(12, 11, 2, 1, C[0]); b.set(12, 8, C[2]);
  b.set(5, 8, '#c24a3a'); b.set(6, 9, '#c24a3a'); b.set(7, 8, '#c24a3a'); b.set(6, 10, '#a83a2c');
  b.set(5, 3, T[2]); b.set(5, 4, T[1]); b.set(6, 2, T[2]); b.set(9, 3, T[2]); b.set(9, 4, T[1]); b.set(8, 1, T[2]);
  b.rect(4, 14, 8, 1, C[0]);
  b.outline();
});
def('con:pie', b => {
  const Cr = R('#c98a46'), Em = R('#ff7a3d');
  b.each((x, y) => {   // underside
    const dx = (x + 0.5 - 8) / 7, dy = (y + 0.5 - 10.5) / 4;
    return (dx * dx + dy * dy <= 1 && y >= 10) ? (dx < -0.2 ? Cr[1] : Cr[0]) : null;
  });
  b.each((x, y) => {
    const dx = (x + 0.5 - 8) / 7, dy = (y + 0.5 - 8.5) / 4.6, d = dx * dx + dy * dy;
    if (d > 1) return null;
    if (d > 0.58) return (x + y) < 15 ? Cr[2] : Cr[1];
    if ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0) return (x + y) < 15 ? Cr[2] : Cr[1];
    return ((x * 3 + y * 5) % 7 < 3) ? Em[2] : Em[1];
  });
  b.set(4, 6, '#fff0b0'); b.set(11, 7, '#ffd23f'); b.set(8, 3, '#ffb060'); b.set(9, 2, '#ffd23f'); b.set(7, 2, '#ff9a4a'); b.set(8, 1, '#ffd23f');
  b.outline();
});
def('con:roast', b => {
  const Mt = R('#b8622c'), Bn = R('#ece4cc');
  b.diag(14, 15, 9, 12, [Bn[2], Bn[1]]);
  b.ball(3, 13, 1.8, Bn, false); b.ball(5, 14, 1.4, Bn, false);
  b.ball(10, 6, 4.9, Mt);
  for (const q of [[7, 5], [8, 6], [9, 7], [10, 3], [11, 4], [12, 5]]) b.set(q[0], q[1], Mt[0]);
  b.set(10, 8, Mt[0]); b.set(11, 9, Mt[0]); b.set(13, 7, '#ffd9a0'); b.set(8, 3, '#ffd9a0');
  b.outline();
});
def('con:steak', b => {
  const Mt = R('#b3332e');
  b.each((x, y) => {
    const dx = (x + 0.5 - 8) / 6.6, dy = (y + 0.5 - 8.6) / 5.2, th = Math.atan2(dy, dx);
    const d = Math.sqrt(dx * dx + dy * dy) / (1 + 0.09 * Math.sin(3 * th + 1));
    if (d > 1) return null;
    if (d > 0.8) return (x + y) < 16 ? '#f6dcc8' : '#d9b8a2';
    if (Math.abs(dx - 0.05) < 0.1 && dy > -0.55) return '#f2ead4';
    if (Math.abs(dy + 0.25) < 0.11 && dx > -0.55 && dx < 0.55) return '#f2ead4';
    if ((x - y + 16) % 4 === 0) return Mt[0];
    return d < 0.45 && (x + y) < 15 ? Mt[2] : d < 0.75 ? Mt[1] : Mt[0];
  });
  b.set(5, 6, '#ff9a8a'); b.set(6, 5, '#ff9a8a'); b.outline(mix('#ffd24d', OL, 0.4)); b.spark(13, 2, '#ffffff', '#ffd24d'); b.set(1, 11, '#ffd24d');
});

/* ---- materials ---- */
def('mat:bone', b => {
  const Bn = R('#ece4cc');
  b.diag(15, 16, 5, 10, [Bn[2], Bn[1]]); b.diag(17, 17, 5, 9, [Bn[0]]);
  b.ball(12, 3, 1.9, Bn, false); b.ball(14, 5, 1.9, Bn, false); b.ball(3, 12, 1.9, Bn, false); b.ball(5, 14, 1.9, Bn, false);
  b.set(11, 2, '#ffffff'); b.set(2, 11, '#ffffff'); b.outline();
});
G('mat:hide', ['#a8693a', '#6a3f22', '#e9c9a0'], [
  '...cbbbb.....', '..cbbbbbbb.b.', '.cbbbbbbbbbb.', 'cbbbfbbbbbbba', 'cbbbbbbbbbbba', 'bbfbbbbbbbbba', 'bbbbbbbbbbba.', '.bbbbbbbbbba.', '.abbbbbbbaa..', '..aabbbbaa...', '....aaaa.....'].map(r => r), {});
G('mat:meat', ['#c7473f', '#7a2420', '#f6d9c4'], [
  '...ccbbbb....', '..cbbbbbbbb..', '.cbfbbbbbbbb.', '.cbbbbbbfbbba', 'cbbbbbbbbbbba', 'cbbbbfbbbbbba', '.bbbbbbbbbba.', '.abbbbbbbbaa.', '..aabbbbbaa..', '....aaaaa....'], {});
def('mat:ember', b => {
  const Rk = R('#4a3a3a'), Em = R('#ff7a3d');
  b.ball(8, 9, 5.4, Rk, false);
  for (const q of [[5, 7], [6, 8], [7, 9], [8, 10], [9, 11], [10, 9], [9, 8], [8, 7], [7, 6]]) b.set(q[0], q[1], Em[1]);
  for (const q of [[6, 8], [8, 10], [9, 8]]) b.set(q[0], q[1], '#ffd23f');
  b.set(8, 9, '#fff4b0'); b.set(7, 8, Em[2]); b.set(4, 5, Rk[2]); b.set(5, 4, Rk[2]);
  b.set(5, 2, '#ffb060'); b.set(11, 3, '#ffd23f'); b.set(9, 1, '#ff9a4a'); b.set(3, 10, '#ff7a3d');
  b.outline(mix('#ff7a3d', OL, 0.55));
});
G('mat:frost', ['#6fc9ff', '#2d78c8', '#ffffff'], [
  '.......cc.....', '......ccb.....', '..c...cbb..c..', '..cc..cbb.cc..', '..ccb.cbbbcb..', '..cbb.cbbbcb..', '..cbbbcbbbbb..', '...bbbcbbbba..', '...abbbbbbba..', '....abbbbba...', '.....abbba....', '......aba.....'].map(r => r), {});
def('mat:spark', b => {
  const Y = R('#ffd93a');
  b.ball(8, 8, 5.2, Y, false);
  b.disc(8, 8, 3.3, '#fff3a0');
  const bolt = [[9, 4], [8, 4], [7, 5], [7, 6], [8, 7], [7, 7], [6, 8], [7, 9], [8, 10], [7, 11]];
  b.set(9, 4, '#fff'); b.set(8, 5, '#fff'); b.set(7, 6, '#fff'); b.set(8, 7, '#fff'); b.set(9, 7, '#fff'); b.set(7, 8, '#fff'); b.set(8, 9, '#fff'); b.set(7, 10, '#fff');
  b.set(10, 5, Y[0]); b.set(10, 4, Y[2]); b.set(10, 10, Y[0]);
  b.outline(mix('#ffe94d', OL, 0.55)); b.spark(14, 2, '#ffffff', '#ffe94d');
});
G('mat:venom', ['#58b22e', '#245a12', '#d7ff7a'], [
  '.....bb.....', '....cbba....', '....bbbb....', '...cbbbba...', '..cbfbbbbba.', '.cbfbbbbbbba', '.cbbbbbbbbba', '.cbbbbbfbbba', '.bbbbbbbbbba', '..abbbbbbba.', '...aabbbaa..', '.....aaa....'].map(r => r), {});
def('mat:essence', b => {
  const V = R('#9a5cf0');
  b.ball(8, 9, 5, V);
  b.set(6, 8, '#e8d0ff'); b.set(7, 7, '#e8d0ff'); b.set(8, 7, '#e8d0ff'); b.set(9, 8, '#d9b8ff'); b.set(9, 9, '#d9b8ff'); b.set(8, 10, '#d9b8ff'); b.set(7, 11, '#c89cff'); b.set(6, 10, '#b080f0');
  b.set(7, 3, V[2]); b.set(7, 2, V[1]); b.set(8, 1, '#e8d0ff'); b.set(9, 2, V[2]); b.set(8, 3, V[1]);
  b.set(13, 5, '#e8d0ff'); b.set(2, 6, '#c89cff'); b.set(12, 13, '#c89cff');
  b.outline(mix('#9a5cf0', OL, 0.5));
});
def('mat:sinshard', b => {
  const C = R('#b3204f'), Dk = R('#2a1030');
  const px = [
    '......c.......', '.....cbb......', '....cbbb......', '....cfbbb.....', '...cbfbbbb....', '...cbbbbbba...', '..cbbbfbbbba..', '..cbbbbbbbba..', '..bbbbbbbbaa..', '...bbbbbbaa...', '...abbbbba....', '....abbaa.....', '.....aaa......'];
  b.grid(px, [C, '#ff5c8a'].map(R), { oy: 1 });
  b.set(7, 8, '#ffd0e0'); b.set(6, 6, '#ff9ab5');
  b.set(2, 3, '#b3204f'); b.set(12, 11, '#ff5c8a'); b.set(13, 5, '#ff9ab5'); b.set(3, 12, '#ff5c8a');
  b.outline(mix('#c2185b', OL, 0.45));
});


/* ---- uniques: titan (red/black wrath) & archon (gold/white pride) ---- */
def('unique:titan_blade', b => {
  dweapon(b, { w: 3, ty: 3, gy: 11, G: 3, k: 3, gl: 2, bl: ['#2a0e12', '#9a1e26', '#ff5a3a'], gd: R('#34303c'), hd: R('#2f2640'), pm: ['#5a0f16', '#d62f2f', '#ff7a5a'] });
  for (let y = 4; y < 11; y++) if (y % 2 === 0) { b.set(13 - y, y, '#ff9a2e'); if (y % 4 === 0) b.set(12 - y, y, '#ffd23f'); }
  b.set(6, 11, '#ffd23f'); b.set(5, 11, '#ff7a3d');
  b.set(15 - 11 + 1, 11, null); b.set(4, 11, '#ff5a3a'); b.set(5, 11, '#ffb060');
  b.outline(mix('#ff5a1f', OL, 0.4));
  b.spark(13, 2, '#fff4b0', '#ff7a3d'); b.set(2, 9, '#ff7a3d'); b.set(1, 12, '#ff9a2e');
});
def('unique:archon_staff', b => {
  const Gd = R('#e6b73a');
  haft(b, 6, Gd);
  for (const y of [8, 11]) { b.set(15 - y, y, '#fff4b0'); }
  b.set(9, 5, Gd[1]); b.set(10, 5, Gd[1]); b.set(11, 5, Gd[0]);
  const cx = 12, cy = 3.5;
  b.each((x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); return (d <= 4.6 && d >= 3.4) ? ((x + y) < 15 ? Gd[2] : Gd[1]) : null; });
  b.ball(cx, cy, 2.6, R('#fff6d8'), '#ffffff');
  b.set(12, 3, '#ffffff'); b.set(13, 4, '#ffe9a8');
  b.outline(mix('#ffe27a', OL, 0.4));
  b.spark(15, 0, '#ffffff', '#ffe27a'); b.spark(8, 1, '#ffffff', '#ffe27a');
});
G('unique:titan_helm', ['#33303c', '#a3202a', '#ff8a2a'], [
  'c......', 'cb..ccb', 'cbbccbb', '.cbbbbb', '.bbbbbb', '.bhhbbb', '.bbbbba', '.babbab', '..babab', '...aaaa'].map(r => r), { mir: true, glow: '#ff6a1f', sp: [[2, 1, '#ffe27a', '#ff7a3d']] });
G('unique:titan_plate', ['#34303c', '#a3202a', '#ff8a2a'], [
  'f......', 'ff.cbb.', 'ecbbbbb', 'cbbbbbb', 'cbbbbfe', 'cbbbfhe', 'cbbbbhi', '.bbbbfe', '.abbbbb', '.ebbbbb', '.fddddd', '.eeeeee', '..aaaaa'].map(r => r), { mir: true, glow: '#ff6a1f' });
G('unique:titan_greaves', ['#34303c', '#a3202a', '#ff8a2a'], [
  'fddddhh', 'cbbbbbe', 'cbbbbbe', 'eeeeeeh', 'cbbbba.', 'cbbbba.', 'fwbbba.', 'cbbba..', 'cbbba..', 'eeeea..', 'cbbba..', 'bbbba..'].map(r => r), { mir: true, glow: '#ff6a1f' });
G('unique:archon_crown', ['#e6b73a', '#fff4d6', '#4aa3ff'], [
  '......i', '.i..i.c', '.fi.fcb', 'ccb.bbb', 'cbbbbbb', 'cbbbbbb', 'cdbbbbb', 'ihhhhhh', 'cbbfbfb', 'ddddddd'].map(r => r).slice(0, 10), { mir: true, glow: '#ffe27a', sp: [[13, 1, '#ffffff', '#ffe27a'], [2, 1, '#ffffff', '#ffe27a']] });
G('unique:archon_robe', ['#f2ecde', '#e6b73a', '#a9c4ee'], [
  '..ffe..', '.cbbfe.', 'cbbbbfe', 'cbbbbbf', 'cbbbbef', 'cbbbeee', 'cbbbbef', 'ebbabbf', 'ebbabbf', 'fbbabbf', 'cbbbabf', 'cbbbbbf', 'eeeeeee'].map(r => r), { mir: true, glow: '#ffe27a' });
def('unique:archon_ring', b => {
  const M = R('#f0c64a');
  ringBand(b, 10, 5.5, 4.5, 2, M);
  b.ball(8, 5, 3.2, R('#fffbe8'), '#ffffff'); b.set(8, 5, '#ffffff'); b.set(9, 6, '#e8d9a0'); b.set(7, 6, '#fff3c0');
  b.set(5, 6, M[1]); b.set(11, 6, M[0]); b.set(5, 4, M[2]); b.set(11, 4, M[1]);
  b.outline(mix('#ffe27a', OL, 0.35));
  b.spark(13, 1, '#ffffff', '#ffe27a'); b.spark(2, 2, '#ffffff', '#ffe27a'); b.set(14, 8, '#ffe27a');
});


/* ---------------------------------------------------------------- skills (glyph on tinted plate) */
const CLS_COL = { swordsman: '#d9534f', archer: '#5cb85c', mage: '#5b8def', priest: '#f2dc8a', assassin: '#a974e8', monk: '#f0a43c' };
function skillCol(id) {
  const S = (D().SKILLS || {})[id] || {};
  if (S.ele) return eleCol(S.ele);
  if (S.sin) return sinCol(S.sin);
  if (id.indexOf('sin_') === 0) return sinCol(id.slice(4));
  const cc = ((D().CLASSES || {})[S.cls] || {}).color || CLS_COL[S.cls] || '#d9534f';
  return mix(eleCol('phys'), cc, 0.5);
}
function SKF(id, fn) {
  def('skill:' + id, b => {
    const c = skillCol(id);
    plate(b, c);
    const g = new Buf();
    fn(g, { c, r: ramp(mix(c, '#ffffff', 0.12)), a: ramp(mix(c, '#ffffff', 0.45)), s: ramp('#cfd6e2'), y: ramp('#ffd23f'), o: ramp('#ff7a3d'), w: '#fff8e8', k: ramp('#7a5230') });
    g.outline(mix(c, '#000000', 0.8));
    for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); }
  });
}
SKF('cleave', (g, T) => {
  g.each((x, y) => {
    const d1 = Math.hypot(x + 0.5 - 8, y + 0.5 - 13.2), d2 = Math.hypot(x + 0.5 - 8, y + 0.5 - 15.6);
    if (d1 > 9.6 || d2 < 8.6 || y < 3) return null;
    return d1 > 8.4 ? T.s[2] : d2 < 9.4 ? T.r[0] : T.s[1];
  });
  g.set(11, 10, T.w); g.set(12, 11, T.s[1]); g.set(3, 11, T.s[1]); g.set(4, 12, T.s[0]);
});
SKF('blade_dash', (g, T) => {
  for (let x = 5; x <= 10; x++) { g.set(x, 6, T.s[2]); g.set(x, 8, T.s[0]); }
  for (let x = 4; x <= 12; x++) g.set(x, 7, T.s[1]);
  g.set(11, 7, T.s[2]); g.set(12, 7, T.s[2]); g.set(11, 6, T.s[1]);
  for (let y = 5; y <= 9; y++) g.set(3, y, y === 5 ? T.y[2] : T.y[1]); g.set(2, 7, T.k[1]); g.set(2, 8, T.k[0]); g.set(2, 6, T.k[1]);
  for (let x = 4; x <= 9; x++) g.set(x, 3, T.a[1]); for (let x = 7; x <= 12; x++) g.set(x, 11, T.a[1]); for (let x = 3; x <= 6; x++) g.set(x, 12, T.r[1]);
  g.set(10, 4, T.w); g.set(12, 6, T.w);
});
SKF('earthsplit', (g, T) => {
  for (let x = 2; x < 14; x++) { g.set(x, 10, '#9a7a52'); g.set(x, 11, '#6b4a2a'); g.set(x, 12, '#4a3220'); g.set(x, 13, '#3a2616'); }
  const cr = [[7, 3], [6, 4], [7, 5], [6, 6], [7, 7], [6, 8], [7, 9], [6, 10], [7, 11], [6, 12]];
  for (const q of cr) { g.set(q[0], q[1], T.a[2]); g.set(q[0] + 1, q[1], T.r[1]); }
  for (const q of cr.slice(5)) g.set(q[0] - 1, q[1], T.r[0]);
  g.set(7, 10, T.w); g.set(6, 11, T.w);
  g.ball(4, 8, 1.6, ramp('#8a8070'), false); g.ball(10, 6, 2, ramp('#8a8070'), false); g.ball(11, 9, 1.4, ramp('#7a7060'), false);
  g.set(3, 5, '#b8a888'); g.set(12, 3, '#b8a888'); g.set(10, 3, '#8a8070');
});
SKF('warcry', (g, T) => {
  const C = ramp('#efe6cc');
  g.bez([3, 11], [3, 2], [10, 4], (x, y, t) => { g.disc(x + 0.5, y + 0.5, 0.9 + 1.9 * t * t, t < 0.5 ? C[1] : C[2]); });
  g.ball(10.5, 4.5, 2.8, C, false); g.disc(11, 4.5, 1.6, T.k[0]); g.set(11, 4, T.k[1]);
  g.rect(3, 10, 2, 2, T.y[1]); g.set(3, 10, T.y[2]); g.set(6, 6, T.y[1]); g.set(5, 7, T.y[1]);
  g.set(13, 8, T.a[2]); g.set(13, 9, T.a[2]); g.set(12, 10, T.a[1]); g.set(12, 11, T.a[1]); g.set(11, 12, T.r[1]); g.set(10, 13, T.r[1]);
  g.set(13, 5, T.a[2]); g.set(13, 6, T.a[1]);
});
SKF('power_shot', (g, T) => {
  for (let x = 3; x <= 10; x++) g.set(x, 7, T.s[1]);
  for (let x = 4; x <= 9; x++) g.set(x, 6, T.s[2]);
  g.set(10, 5, T.w); g.set(10, 6, T.s[2]); g.set(11, 6, T.s[2]); g.set(10, 8, T.s[0]); g.set(11, 8, T.s[0]); g.set(11, 9, T.s[0]); g.set(11, 5, T.s[2]);
  for (let x = 10; x <= 13; x++) g.set(x, 7, T.w); g.set(12, 6, T.w); g.set(12, 8, T.s[1]);
  g.set(3, 5, T.r[2]); g.set(4, 5, T.r[2]); g.set(2, 4, T.r[1]); g.set(3, 4, T.r[1]); g.set(3, 9, T.r[0]); g.set(4, 9, T.r[0]); g.set(2, 10, T.r[0]); g.set(3, 10, T.r[0]);
  for (let x = 4; x <= 7; x++) g.set(x, 11, T.a[1]); for (let x = 6; x <= 11; x++) g.set(x, 3, T.a[1]);
});
SKF('multishot', (g, T) => {
  for (const deg of [-64, -32, 0, 32, 64]) {
    const a = deg * Math.PI / 180, ox = 7.5, oy = 12.5, L = 9.5;
    const ex = ox + Math.sin(a) * L, ey = oy - Math.cos(a) * L;
    g.line(Math.round(ox), Math.round(oy), Math.round(ex), Math.round(ey), T.s[1]);
    const hx = Math.round(ox + Math.sin(a) * (L + 0.6)), hy = Math.round(oy - Math.cos(a) * (L + 0.6));
    g.set(hx, hy, T.w); g.set(Math.round(ex), Math.round(ey), T.s[2]);
    g.set(Math.round(ox + Math.sin(a) * 2), Math.round(oy - Math.cos(a) * 2), T.r[2]);
  }
  g.set(7, 12, T.y[2]); g.set(8, 12, T.y[1]); g.set(7, 13, T.y[0]); g.set(8, 13, T.y[0]);
});
SKF('trap', (g, T) => {
  const cx = 7.5, cy = 7.5;
  g.each((x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d > 5.7) return null; if (d > 4.3) return (x + y) < 14 ? T.s[2] : T.s[0]; return '#1e1410'; });
  for (let i = 0; i < 6; i++) {
    const a = (-165 + i * 26) * Math.PI / 180, a2 = a + Math.PI + 0.22;
    for (let k = 0; k < 3; k++) { g.set(Math.round(cx - 0.5 + Math.cos(a) * (4.3 - k)), Math.round(cy - 0.5 + Math.sin(a) * (4.3 - k)), k ? T.s[2] : T.w); g.set(Math.round(cx - 0.5 + Math.cos(a2) * (4.3 - k)), Math.round(cy - 0.5 + Math.sin(a2) * (4.3 - k)), k ? T.s[1] : T.w); }
  }
  g.disc(cx, cy + 0.2, 1.4, T.y[1]); g.set(7, 7, T.y[2]);
  g.set(12, 11, T.s[1]); g.set(13, 12, T.s[0]); g.set(12, 13, T.s[1]);
});
SKF('arrow_rain', (g, T) => {
  const ar = (x, y0, L) => { for (let y = y0; y < y0 + L; y++) g.set(x, y, T.s[1]); g.set(x, y0 + L, T.w); g.set(x - 1, y0 + L - 1, T.s[2]); g.set(x + 1, y0 + L - 1, T.s[0]); g.set(x - 1, y0, T.r[2]); g.set(x + 1, y0, T.r[1]); g.set(x, y0 - 1, T.r[2]); };
  ar(4, 3, 4); ar(8, 2, 5); ar(12, 4, 4);
  for (let a = 0; a < 360; a += 24) { const x = Math.round(7.5 + Math.cos(a * Math.PI / 180) * 6), y = Math.round(11.5 + Math.sin(a * Math.PI / 180) * 1.7); g.set(x, y, a < 180 ? T.a[1] : T.r[0]); }
  g.set(5, 11, T.w); g.set(10, 12, T.w);
});
SKF('fireball', (g, T) => {
  const F = ramp('#ff7a3d');
  g.line(8, 8, 3, 3, F[0]); g.line(8, 9, 2, 6, F[1]); g.line(9, 8, 6, 2, F[1]); g.line(7, 7, 3, 4, F[2]); g.line(7, 7, 5, 3, F[2]); g.line(8, 9, 4, 8, F[0]); g.line(9, 8, 8, 4, F[0]);
  g.set(2, 3, '#ffd23f'); g.set(5, 2, '#ffd23f'); g.set(3, 8, F[2]);
  g.ball(9, 9, 3.9, ramp('#ff9a3d'), false); g.disc(8.7, 8.7, 2, '#ffd23f'); g.disc(8.4, 8.4, 1, '#fff6c8');
  g.set(11, 11, F[0]); g.set(12, 10, F[0]); g.set(10, 12, F[0]);
});
SKF('frost_nova', (g, T) => {
  for (let k = 0; k <= 5; k++) for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx < 0 ? 7 - k : 8 + k, y = sy < 0 ? 7 : 8; g.set(x, y, k < 4 ? T.a[2] : T.w); g.set(y, x, k < 4 ? T.a[2] : T.w); }
  for (let k = 1; k <= 4; k++) { g.set(7 - k, 7 - k, T.a[1]); g.set(8 + k, 7 - k, T.a[1]); g.set(7 - k, 8 + k, T.a[1]); g.set(8 + k, 8 + k, T.a[1]); }
  for (const [x, y] of [[4, 6], [4, 9], [11, 6], [11, 9], [6, 4], [9, 4], [6, 11], [9, 11]]) g.set(x, y, T.a[2]);
  g.rect(7, 7, 2, 2, T.w);
});
SKF('chain_light', (g, T) => {
  const Y = ramp('#ffe94d');
  const bolt = (pts, c) => { for (let i = 0; i < pts.length - 1; i++) g.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c); };
  bolt([[11, 2], [6, 6], [9, 7], [4, 12]], Y[1]); bolt([[9, 7], [13, 10]], Y[1]); bolt([[6, 6], [3, 4]], Y[1]);
  bolt([[11, 2], [7, 5]], T.w); bolt([[9, 7], [6, 10]], T.w); g.set(13, 11, Y[2]); g.set(2, 3, Y[2]); g.set(11, 3, Y[2]);
});
SKF('meteor', (g, T) => {
  for (let k = 0; k < 7; k++) { const cx = 8 + k, cy = 7 - k, w = 3.3 - k * 0.42; g.disc(cx + 0.5, cy + 0.5, Math.max(0.6, w), k < 2 ? '#ffd23f' : k < 4 ? '#ff9a2e' : '#e0431f'); }
  g.set(13, 2, '#ffd23f'); g.set(12, 7, '#ff9a2e'); g.set(9, 3, '#ff9a2e');
  g.ball(6, 9, 3.6, ramp('#8a6a5a'), false); g.set(5, 8, '#ffd23f'); g.set(7, 10, '#ff7a3d'); g.set(6, 11, '#ff7a3d'); g.set(4, 10, '#4a3228');
  g.set(3, 12, '#ff7a3d'); g.set(2, 13, '#ffd23f');
});
SKF('sin_pride', (g, T) => {
  const C = [[7, 7], [8, 7], [7, 8], [8, 8]];
  for (let k = 3; k <= 5; k++) { for (const [x, y] of [[7 - k, 7], [7 - k, 8], [8 + k, 7], [8 + k, 8], [7, 7 - k], [8, 7 - k], [7, 8 + k], [8, 8 + k]]) g.set(x, y, k < 5 ? T.y[2] : T.y[1]); }
  for (let k = 3; k <= 4; k++) { g.set(7 - k, 7 - k, T.a[2]); g.set(8 + k, 7 - k, T.a[2]); g.set(7 - k, 8 + k, T.a[1]); g.set(8 + k, 8 + k, T.a[1]); }
  g.ball(8, 8, 2.8, ramp('#fff4b0'), '#ffffff');
});
SKF('sin_greed', (g, T) => {
  g.line(2, 12, 6, 8, T.y[0]); g.line(3, 10, 5, 8, T.y[1]); g.line(4, 13, 8, 10, T.y[0]);
  g.ball(9, 7, 4.3, T.y, false); g.disc(9, 7, 3.1, T.y[0]); g.disc(9, 7, 2.6, T.y[1]);
  g.set(9, 5, T.y[0]); g.set(10, 5, T.y[0]); g.set(8, 6, T.y[0]); g.set(9, 7, T.y[0]); g.set(10, 8, T.y[0]); g.set(8, 9, T.y[0]); g.set(9, 9, T.y[0]);
  g.set(9, 4, T.y[2]); g.set(7, 5, '#fff3a0'); g.set(6, 6, '#ffffff'); g.set(5, 7, T.y[2]);
});
SKF('sin_lust', (g, T) => {
  const L = ramp('#ff5a9a');
  g.grid(['..bb....bb..', '.bbbb..bbbb.', 'cbbbbbbbbbbb', 'aaaaaaaaaaaa', 'bbbbbbbbbbbb', '.bcbbbbbbbb.', '..bbbbbbbb..', '....bbbb....'], [L], { ox: 2, oy: 4 });
  g.set(11, 6, T.w); g.set(5, 7, '#ffc0d8'); g.set(6, 8, '#ffc0d8'); g.set(12, 3, T.w); g.set(13, 2, '#ffc0d8');
  g.line(3, 12, 12, 3, null);
});
SKF('sin_envy', (g, T) => {
  const E = ramp('#3fe0c0');
  g.each((x, y) => {
    const dx = (x + 0.5 - 8) / 6.2, dy = (y + 0.5 - 8) / (3.9 * (1 - dx * dx * 0.95));
    if (Math.abs(dy) > 1) return null;
    const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
    if (d < 1.1) return '#101820'; if (d < 3) return d < 2.2 ? E[1] : E[0];
    return y < 8 ? '#f4fff8' : '#cfe8e0';
  });
  g.set(7, 6, T.w); g.set(8, 7, E[2]); g.set(7, 8, '#101820'); g.set(8, 6, '#101820'); g.set(8, 9, '#101820'); g.set(7, 7, '#101820');
  g.set(3, 8, '#8fc8b8'); g.set(12, 8, '#8fc8b8');
  g.set(4, 3, E[1]); g.set(7, 2, E[1]); g.set(10, 2, E[1]); g.set(12, 3, E[1]);
});
SKF('sin_gluttony', (g, T) => {
  const O = ramp('#ff8a3d');
  g.rect(2, 3, 12, 2, O[1]); g.rect(2, 3, 12, 1, O[2]); g.rect(2, 11, 12, 2, O[0]); g.rect(2, 12, 12, 1, ramp('#a83a10')[0]);
  g.rect(3, 5, 10, 6, '#3a0f0a'); g.rect(5, 9, 6, 2, '#c0392b'); g.rect(6, 9, 3, 1, '#e0594a');
  for (let x = 3; x <= 12; x += 3) { g.set(x, 5, '#fff8e8'); g.set(x, 6, '#fff8e8'); g.set(x + 1, 5, '#cfc8b0'); g.set(x + 1, 6, '#bfb8a0'); g.set(x, 7, '#dfd8c0'); }
  for (let x = 4; x <= 12; x += 3) { g.set(x, 10, '#fff8e8'); g.set(x, 9, '#cfc8b0'); }
  g.set(2, 5, O[1]); g.set(13, 5, O[1]); g.set(2, 10, O[0]); g.set(13, 10, O[0]);
});
SKF('sin_wrath', (g, T) => {
  const H = (cx, top, w) => { for (let y = top; y <= 12; y++) { const hw = Math.min(w, Math.round((y - top) * 0.75 + 0.5)); for (let x = cx - hw; x <= cx + hw; x++) g.set(x, y, x < cx - hw * 0.4 ? '#e0431f' : x > cx + hw * 0.5 ? '#a8260f' : '#ff7a3d'); } };
  H(4, 6, 2); H(11, 5, 2); H(7, 2, 3);
  for (let y = 7; y <= 12; y++) for (let x = 6; x <= 8; x++) g.set(x, y, y > 9 ? '#ffd23f' : '#ff9a2e');
  g.set(7, 10, '#fff4b0'); g.set(7, 11, '#fff4b0'); g.set(8, 11, '#ffe27a');
  for (let x = 2; x < 14; x++) g.set(x, 13, '#6a1a0a');
  g.set(2, 3, '#ffd23f'); g.set(13, 2, '#ff9a2e'); g.set(9, 1, '#ffd23f'); g.set(3, 9, '#ff9a2e');
});
SKF('sin_sloth', (g, T) => {
  const S = ramp('#aab4b5');
  g.rect(4, 2, 6, 6, S[1]); g.rect(4, 2, 6, 1, S[2]); g.rect(4, 2, 1, 6, S[2]); g.rect(9, 3, 1, 5, S[0]);
  g.rect(5, 8, 4, 2, S[0]);
  for (const x of [6, 8]) for (let y = 4; y <= 7; y++) g.set(x, y, S[0]); g.set(6, 4, S[1]);
  g.rect(10, 4, 2, 3, S[0]);
  for (let x = 2; x < 14; x++) { g.set(x, 11, T.r[2]); }
  for (let x = 3; x < 13; x += 2) g.set(x, 12, T.r[1]); for (let x = 2; x < 14; x += 3) g.set(x, 13, T.r[0]);
  g.set(2, 9, T.a[1]); g.set(13, 9, T.a[1]); g.set(3, 10, T.a[1]); g.set(12, 10, T.a[1]);
});


/* ---------------------------------------------------------------- sins, classes, elements, status */
const U = (key, fn) => def(key, b => { fn(b); b.outline(); });
const sinI = (id, fn) => def('sin:' + id, b => { const c = sinCol(id); fn(b, { c, r: ramp(c), w: '#fff8e8', y: ramp('#ffd23f'), k: ramp('#4a3a3a') }); b.outline(mix(c, OL, 0.55)); });
sinI('pride', (b, T) => {
  b.grid(['c.....c.....c', 'cc...ccc...cc', 'cbc.cbbbc.cbc', 'cbbcbbbbbcbbc', 'cbbbbbbbbbbbc', 'cbbbbbbbbbbba', 'ddddddddddddd', 'dedddeeedddea', 'ddddddddddddd'], [T.r, ramp('#8a6a10')], { ox: 1, oy: 3 });
  b.set(1, 2, T.w); b.set(14, 2, T.w); b.set(8, 1, T.w); b.set(8, 2, T.r[2]); b.set(7, 8, T.w);
});
sinI('greed', (b, T) => {
  b.ball(6, 11, 3.2, ramp('#e6b73a'), false); b.ball(11, 11, 3.2, ramp('#e6b73a'), false); b.ball(8.5, 7, 4.2, ramp('#ffd23f'), false);
  b.disc(8.5, 7, 2.6, '#b8860b'); b.disc(8.5, 7, 2, '#e6b73a'); b.rect(8, 5, 1, 5, '#8a6a10'); b.set(9, 5, '#8a6a10'); b.set(7, 9, '#8a6a10'); b.set(9, 7, '#8a6a10'); b.set(7, 6, '#8a6a10');
  b.rect(4, 14, 9, 1, T.c); b.set(5, 9, '#fff3a0'); b.set(3, 10, '#fff3a0');
});
sinI('lust', (b, T) => {
  b.grid(['.bbb..', 'cwbbbb', 'cbbbbb', 'cbbbbb', '.bbbbb', '..bbbb', '...bbb', '....bb', '.....b'], [T.r], { mir: true, oy: 4 });
  for (const [x, y] of [[2, 3], [13, 3], [1, 9], [14, 9], [8, 14]]) { b.set(x, y, '#3a1a2a'); }
  b.set(1, 2, '#7a2a4a'); b.set(14, 2, '#7a2a4a'); b.set(0, 8, '#7a2a4a'); b.set(15, 8, '#7a2a4a');
  b.set(5, 6, '#ffd0e4'); b.set(4, 7, '#ffd0e4');
});
sinI('envy', (b, T) => {
  b.each((x, y) => { const dx = (x + 0.5 - 8) / 7, dy = (y + 0.5 - 8) / (4.6 * (1 - dx * dx * 0.9)); if (Math.abs(dy) > 1) return null; const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); if (d < 1.2) return '#0a1a18'; if (d < 3.4) return d < 2.6 ? T.r[1] : T.r[0]; return y < 8 ? '#f0fff8' : '#bfe0d6'; });
  b.set(7, 6, T.w); b.set(8, 7, T.r[2]); b.set(8, 5, T.r[2]); b.set(3, 4, T.r[0]); b.set(13, 4, T.r[0]); b.set(8, 12, T.r[0]);
});
sinI('gluttony', (b, T) => {
  b.rect(2, 3, 12, 2, T.r[1]); b.rect(2, 3, 12, 1, T.r[2]); b.rect(2, 12, 12, 2, T.r[0]);
  b.rect(3, 5, 10, 7, '#2a0c06'); b.rect(5, 9, 6, 3, '#c0392b'); b.rect(6, 9, 3, 1, '#e0594a');
  for (let x = 3; x <= 12; x += 3) { b.set(x, 5, '#fff8e8'); b.set(x, 6, '#fff8e8'); b.set(x, 7, '#cfc8b0'); }
  for (let x = 4; x <= 11; x += 3) { b.set(x, 11, '#fff8e8'); b.set(x, 10, '#cfc8b0'); }
  b.set(2, 1, T.r[1]); b.set(13, 1, T.r[1]); b.set(3, 2, T.r[2]);
});
sinI('wrath', (b, T) => {
  b.grid(['.....cc.....', '....cbb..c..', '...cbbbb.bc.', '..ccbbbbbbb.', '.ccbbeebbbba', '.cbbbeeebbba', '.cbbeeeeebba', '.bbbeeeeebba', '..bbbeeebbaa', '...bbbbbbaa.', '....aaaaaa..'], [ramp('#e0431f'), ramp('#ffd23f')].map((r, i) => i ? ['#ff9a2e', '#ffd23f', '#fff4b0'] : r), { oy: 2 });
  b.set(4, 3, T.c); b.set(11, 3, '#ff9a2e'); b.set(13, 6, '#ffd23f');
});
sinI('sloth', (b, T) => {
  const S = ramp('#aab4b5');
  b.ball(7, 9, 4.5, S, false); b.disc(7.4, 9.4, 3.2, S[0]); b.disc(7.4, 9.4, 2.4, S[1]); b.disc(7.4, 9.4, 1.4, S[0]);
  b.rect(9, 12, 6, 2, S[1]); b.rect(9, 12, 6, 1, S[2]); b.set(14, 10, S[1]); b.set(14, 9, S[1]); b.set(15, 9, T.w);
  b.set(12, 8, '#101820'); b.line(11, 8, 13, 8, '#101820'); b.set(14, 7, S[1]);
  b.set(10, 2, T.c); b.set(11, 2, T.c); b.set(11, 3, T.c); b.set(10, 4, T.c); b.set(11, 4, T.c); b.set(6, 1, T.c); b.set(7, 1, T.c); b.set(7, 2, T.c);
});
const clsI = (id, fn) => def('class:' + id, b => {
  const c = ((D().CLASSES || {})[id] || {}).color || CLS_COL[id];
  b.disc(8, 8, 7.5, mix(c, '#0a0605', 0.7)); b.each((x, y) => { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); return d > 6 && d <= 7.5 ? ((x + y) < 15 ? mix(c, '#ffffff', 0.3) : c) : null; });
  const g = new Buf(); fn(g, { r: ramp(c), s: ramp('#cfd6e2'), y: ramp('#ffd23f'), w: '#fff8e8', k: ramp('#7a5230') }); g.outline(mix(c, '#000', 0.8));
  for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) { const v = g.get(x, y); if (v) b.set(x, y, v); }
  b.outline();
});
clsI('swordsman', (g, T) => {
  g.diag(14, 15, 3, 11, [T.s[2], T.s[1]]); g.set(11, 2, T.w); g.adiag(-2, -1, 3, 8, [T.y[2], T.y[1]]);
  g.ball(10, 10, 3.6, ramp('#7a8aa8'), false); g.set(10, 8, T.y[2]); g.set(10, 12, T.y[1]); g.rect(9, 9, 3, 1, T.y[1]);
  g.set(4, 11, T.k[1]); g.set(3, 12, T.k[0]);
});
clsI('archer', (g, T) => {
  g.bez([5, 3], [0, 8], [5, 13], (x, y) => { g.set(x, y, T.k[2]); g.set(x + 1, y, T.k[1]); });
  g.line(5, 3, 5, 13, '#e6dcc2'); g.line(6, 8, 13, 8, T.s[1]); g.set(13, 8, T.w); g.set(12, 7, T.s[2]); g.set(12, 9, T.s[0]); g.set(7, 7, T.r[2]); g.set(7, 9, T.r[1]); g.set(6, 7, T.r[2]);
});
clsI('mage', (g, T) => {
  g.diag(14, 15, 6, 13, [T.k[2], T.k[1]]); g.ball(11, 4, 2.6, ramp('#6a8dff'), '#ffffff'); g.set(8, 6, T.y[1]); g.set(9, 5, T.y[2]); g.set(9, 6, T.y[1]);
  g.set(3, 3, T.w); g.set(13, 11, T.w); g.set(4, 4, T.r[2]); g.set(12, 12, T.r[2]);
});
const eleI = (id, fn) => def('ele:' + id, b => { const c = eleCol(id); fn(b, { c, r: ramp(c), w: '#fff8e8' }); b.outline(mix(c, OL, 0.6)); });
eleI('phys', (b, T) => { b.ball(8, 8, 5.5, ramp('#b8bec8'), false); b.line(4, 12, 12, 4, '#4a5060'); b.line(5, 12, 12, 5, '#d8dce6'); b.set(5, 5, T.w); b.set(6, 4, T.w); });
eleI('fire', (b, T) => { b.grid(['.....b......', '....bb.b....', '...bbbbb..b.', '..bbbbbbb.bb', '.bbbbbbbbbbb', '.bbbeeebbbbb', '.bbeefeebbb.', '.bbefffeebb.', '..beffffeb..', '...befeeb...', '....bbbb....'], [T.r, ['#ff9a2e', '#ffd23f', '#fff4b0']], { oy: 2 }); });
eleI('ice', (b, T) => { b.grid(['.....cc.....', '....cbbb....', '.c.cbwbbb.c.', '.cc.bwbb.cc.', '..cbbwbbbb..', 'cbbbbwbbbbbb', '..cbbbbbbb..', '.cc.bbbb.cc.', '.c.cbbbbb.c.', '....cbbb....', '.....bb.....'], [T.r], { oy: 2 }); });
eleI('lightning', (b, T) => { b.grid(['.....cccc...', '....ccbb....', '...ccbb.....', '..ccbbbbbb..', '...bbbbbbb..', '......bbb...', '.....bbb....', '....bbb.....', '...bb.......', '..b.........'], [T.r], { ox: 2, oy: 3 }); b.set(11, 3, T.w); b.set(5, 5, T.w); });
eleI('dark', (b, T) => { b.disc(8, 8, 6, T.r[1]); b.disc(10.5, 6.5, 5, null); b.each((x, y) => { const d1 = Math.hypot(x + 0.5 - 8, y + 0.5 - 8), d2 = Math.hypot(x + 0.5 - 10.8, y + 0.5 - 6.2); if (d1 > 6.2 || d2 < 5) return null; return (x + y) < 12 ? T.r[2] : (d1 > 5 ? T.r[1] : T.r[0]); }); b.set(12, 11, T.w); b.set(13, 3, T.r[2]); b.set(11, 12, T.r[2]); });
eleI('light', (b, T) => { for (let k = 4; k <= 6; k++) for (const [x, y] of [[8 - k, 8], [7 + k, 8], [8, 8 - k], [8, 7 + k]]) { b.set(x, y, T.r[1]); } for (const [x, y] of [[3, 3], [12, 3], [3, 12], [12, 12], [4, 4], [11, 4], [4, 11], [11, 11]]) b.set(x, y, T.r[1]); b.ball(8, 8, 3.8, ramp('#ffe27a'), '#ffffff'); });
eleI('poison', (b, T) => { b.grid(['.....bb.....', '....cbbb....', '....cbbb....', '...cbbbbb...', '..cbbbbbba..', '.cbwbbbbbba.', '.cbwbbbbbba.', '.cbbbbbbbba.', '..bbbbbbba..', '...aabbaa...'], [T.r], { oy: 3 }); b.set(7, 9, '#143a08'); b.set(9, 9, '#143a08'); b.set(8, 11, '#143a08'); b.set(11, 3, T.r[2]); });
const stI = (id, fn) => def('status:' + id, b => { fn(b); b.outline(); });
stI('burn', b => b.grid(['....b.....', '...bb.b...', '..bbbbb.b.', '.bbbbbbbbb', '.bbeebbbbb', 'bbbefeebbb', 'bbefffebbb', '.beffffeb.', '..befeeb..', '...bbbb...'], [['#c0331a', '#ff7a2e', '#ffb04a'], ['#ff9a2e', '#ffd23f', '#fff4b0']], { oy: 3 }));
stI('freeze', b => { const I = ramp('#7fd8ff'); for (let k = 0; k <= 5; k++) { b.set(8, 8 - k, I[2]); b.set(8, 8 + k, I[2]); b.set(8 - k, 8, I[2]); b.set(8 + k, 8, I[2]); } for (let k = 1; k <= 4; k++) { b.set(8 - k, 8 - k, I[1]); b.set(8 + k, 8 - k, I[1]); b.set(8 - k, 8 + k, I[1]); b.set(8 + k, 8 + k, I[1]); } for (const q of [[7, 3], [9, 3], [7, 13], [9, 13], [3, 7], [3, 9], [13, 7], [13, 9]]) b.set(q[0], q[1], I[2]); b.set(8, 8, '#ffffff'); });
stI('shock', b => b.grid(['.....cccc.', '....ccbb..', '...ccbb...', '..ccbbbbb.', '...bbbbb..', '.....bb...', '....bb....', '...bb.....', '..b.......'], [['#c9a010', '#ffe94d', '#fff8b0']], { ox: 3, oy: 4 }));
stI('poison', b => { b.grid(['....bb....', '...cbbb...', '..cbbbba..', '.cbwbbbba.', '.cbbbbbba.', '.cbbbbbba.', '..bbbbba..', '...aaaa...'], [ramp('#7bd64a')], { oy: 3 }); b.set(7, 9, '#143a08'); b.set(9, 9, '#143a08'); b.set(8, 10, '#143a08'); b.set(13, 4, '#7bd64a'); b.set(3, 5, '#7bd64a'); });
stI('curse', b => { b.grid(['..cbbbbb..', '.cbbbbbba.', 'cbbbbbbbba', 'cbaabbaaba', 'cbaabbaaba', 'cbbbbbbbba', '.cbbaabba.', '..bbbbbb..', '..bababa..'], [ramp('#b06cff')], { oy: 3 }); b.set(12, 3, '#e0b8ff'); b.set(3, 12, '#e0b8ff'); });
stI('slow', b => { const S = ramp('#8a9bb0'); b.ball(8, 7, 4.5, ramp('#9a7a52'), false); b.disc(8.4, 7.4, 2.8, '#6a4a2a'); b.disc(8.4, 7.4, 1.4, '#9a7a52'); b.rect(3, 11, 11, 3, S[1]); b.rect(3, 11, 11, 1, S[2]); b.rect(13, 9, 2, 3, S[1]); b.set(14, 8, S[1]); b.set(15, 6, S[1]); b.set(13, 7, '#101820'); b.set(14, 12, '#101820'); });
stI('stun', b => { const Y = ramp('#ffd23f'); const star = (cx, cy) => { b.set(cx, cy, '#fff8e8'); b.set(cx - 1, cy, Y[1]); b.set(cx + 1, cy, Y[1]); b.set(cx, cy - 1, Y[1]); b.set(cx, cy + 1, Y[1]); }; star(8, 4); star(4, 8); star(12, 8); star(8, 12); b.ball(8, 8, 2.2, ramp('#c9b99a'), false); b.set(7, 8, '#3a2a1a'); b.set(9, 8, '#3a2a1a'); });
stI('buff', b => b.grid(['....cc....', '...cbbb...', '..cbbbbb..', '.cbbbbbbb.', 'cbbbbbbbbb', '..cbbbbb..', '..cbbbbb..', '..cbbbbb..', '..cbbbbb..'], [ramp('#6fe06a')], { oy: 3 }));
stI('guard', b => b.grid(['bbbbbbbbbb', 'cbbbwbbbbb', 'cbbbwbbbba', 'cbbwwwwbba', 'cbbbwbbbba', 'cbbbwbbbba', '.cbbbbbba.', '..cbbbba..', '...abba...', '....aa....'], [ramp('#6a8dd8')], { oy: 3 }));
stI('perfect', b => { const Y = ramp('#ffd23f'); b.each((x, y) => { const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8); return d > 6.3 && d <= 7.6 ? ((x + y) % 3 ? Y[1] : Y[2]) : null; }); b.grid(['.....cc.....', '.....bb.....', '....cbbb....', 'ccbbbbbbbbaa', '.cbbbbbbba..', '..cbbbbba...', '..cbbbbba...', '.cbbb..bba..', '.cb......ba.'], [Y], { oy: 3 }); b.set(8, 5, '#fff'); b.set(7, 5, '#fff'); b.spark(13, 3, '#fff', Y[1]); });


/* ---------------------------------------------------------------- rarity pips (8x8 gems inside the 16x16 canvas) */
const RAR0 = '#5a5048', RAR7 = '#ffffff';
for (let i = 0; i <= 7; i++) def('rar:' + i, b => {
  const c = i === 0 ? RAR0 : i === 7 ? '#ffe9a0' : rarCol(i), M = ramp(c);
  b.grid(['..cccc..', '.cbbbbb.', 'cbbbbbbb', 'bbbbbbba', '.bbbbba.', '..bbba..', '...ba...'].map(r => r), [i === 7 ? ['#e8b84a', '#ffe9a0', '#ffffff'] : M], { ox: 4, oy: 4 });
  b.set(5, 6, i === 0 ? '#8a8078' : '#ffffff');
  if (i === 7) { b.set(6, 7, '#ff9ad0'); b.set(9, 6, '#9ad8ff'); b.set(8, 9, '#a8ffb8'); }
  b.outline(i >= 5 ? mix(c, OL, 0.5) : null);
});

/* ---------------------------------------------------------------- UI glyphs */
const UG = (id, mats, rows, o) => G('ui:' + id, mats, rows, o);
U('ui:gold', b => { const Y = ramp('#ffd23f'); b.ball(8, 8, 6, Y, false); b.disc(8, 8, 4.2, Y[0]); b.disc(8.3, 8.3, 3.6, Y[1]); b.rect(7, 5, 2, 6, Y[0]); b.rect(6, 6, 1, 1, Y[0]); b.rect(9, 9, 1, 1, Y[0]); b.rect(7, 5, 1, 5, Y[2]); b.set(4, 4, '#fff8e8'); b.set(5, 3, '#fff8e8'); });
UG('gem', [['#2a6fb0', '#6fd8ff', '#e8fbff'], ['#2a1a50', '#7a4fd0', '#c9a8ff']], ['...cbbbb...', '..cbbbbbb..', '.cbbbbbbbb.', 'cbbbbbbbbba', '.dedeeeedd.', '..deeeedd..', '...deedd...', '....dd.....'].map(r => r.length < 11 ? r + '.'.repeat(11 - r.length) : r), { glow: '#6fd8ff', sp: [[13, 3, '#fff', '#6fd8ff']] });
UG('hp', ['#e03b4a'], ['.bbb..', 'cwbbbb', 'cbbbbb', 'cbbbbb', '.bbbbb', '..bbbb', '...bbb', '....bb', '.....b'], { mir: true });
UG('heart_full', ['#ff3b5c', '#ffd23f'], ['.bbb..', 'cwcbbb', 'cbbbbb', 'cbbbbb', '.bbbbb', '..bbbb', '...bbb', '....bb', '.....b'], { mir: true, glow: '#ffd23f', sp: [[1, 2, '#fff', '#ffd23f']] });
UG('mp', [['#1f4fb0', '#3f8cff', '#bfe0ff']], ['....bb....', '...cbbb...', '..cbbbba..', '.cbwbbbba.', '.cbwbbbba.', '.cbbbbbba.', '..bbbbba..', '...aaaa...'], { });
U('ui:xp', b => { b.grid(['.....cc.....', '.....bb.....', '....cbbb....', 'ccbbbbbbbbaa', '.cbbbbbbba..', '..cbbbbba...', '..cbbbbba...', '.cbbb..bba..', '.cb......ba.'], [['#2aa66a', '#6fe0a0', '#d8ffe8']], { oy: 3 }); });
U('ui:star', b => { b.grid(['.....cc.....', '.....bb.....', '....cbbb....', 'ccbbbbbbbbaa', '.cbbbbbbba..', '..cbbbbba...', '..cbbbbba...', '.cbbb..bba..', '.cb......ba.'], [ramp('#ffd23f')], { oy: 3 }); b.set(6, 6, '#fff'); });
UG('inv', ['#9a6a3e', '#5e3c24', '#e6b73a'], ['....dd....', '...dccd...', '..cbbbbb..', '.cbbbbbba.', 'cbbbbbbbba', 'cbbhhhhbba', 'cbbhiihbba', 'cbbbbbbbba', '.abbbbbba.'].map(r => r.slice(0, 10)), { });
UG('char', ['#8d97a8', '#c9a27e', '#566070'], ['...cbbb....', '..cbbbbb...', '.cbbbbbba..', '.ceeeeeea..', '.cefeeefa..', '.ceeeeeea..', '..eeeeea...', '..bbbbbb...', '.cbbbbbba..', 'cbbbbbbbba.'].map(r => r.slice(0, 11)), { });
UG('skills', ['#7a4fd0', '#e6dcc0', '#ffd23f'], ['.cbbbbbbbbb.', 'cbbbbhbbbbba', 'cbbbhhhbbbba', 'cbbhhhhhbbba', 'cbbbbhbbbbba', 'cbbbhbhbbbba', 'cbbbbbbbbbba', '.eeeeeeeeee.'], { });
UG('quest', ['#e8d9a8', '#b0894a', '#c0392b'], ['.hhhhhhhhhh.', 'hcbbbbbbbbbh', 'hbbbbbbibbbh', '.hbbbbbibbh.', '..bcbbbibb..', '..bbbbbbbb..', '..bbbbbibb..', '.hbbbbbbbbh.', 'hcbbbbbbbbbh', '.hhhhhhhhhh.'].map(r => r), { });
UG('codex', ['#8c3a2a', '#efe6cc', '#e6b73a'], ['.aaaaa.aaaaa.', 'aeeeeeaeeeeea', 'aefffeaefffea', 'aeeeeeaeeeeea', 'aefffeaefffea', 'aeeeeeaeeeeea', 'aefffeaefffea', 'abbbbbbbbbbba', '.aaaaaaaaaaa.'].map(r => r.slice(0, 13)), { });
U('ui:menu', b => { const S = ramp('#aab2be'); b.disc(8, 8, 6, S[1]); for (let a = 0; a < 8; a++) { const r = a * Math.PI / 4; b.rect(Math.round(8 + Math.cos(r) * 6.4 - 1), Math.round(8 + Math.sin(r) * 6.4 - 1), 2, 2, S[1]); } b.ball(8, 8, 6, S, false); b.disc(8, 8, 2.4, '#1e1814'); b.set(5, 5, '#fff'); });
U('ui:close', b => { const R2 = ramp('#e0453a'); for (let k = 3; k <= 12; k++) { b.set(k, k, R2[1]); b.set(k, k + 0, R2[1]); b.set(k + (k < 12 ? 1 : 0), k, R2[0]); b.set(15 - k, k, R2[1]); b.set(14 - k, k, R2[2]); } });
UG('lock', ['#b8c0cc', '#e6b73a'], ['...bbbb...', '..bc..ba..', '..bc..ba..', '.eeeeeeee.', '.efffffed.', '.effddffed'.slice(0, 10), '.efffdfed.'.slice(0, 10), '.efffdfed.'.slice(0, 10), '.edddddd..'.slice(0, 10)], { });
const arrow = (id, up) => U('ui:' + id, b => { const C = ramp('#ffd23f'); for (let k = 0; k < 6; k++) for (let x = 8 - k; x <= 7 + k; x++) b.set(x, up ? 2 + k : 13 - k, x < 8 ? C[2] : C[1]); b.rect(6, up ? 8 : 4, 4, 5, C[1]); b.rect(6, up ? 8 : 4, 2, 5, C[2]); b.rect(9, up ? 8 : 4, 1, 5, C[0]); });
arrow('up', true); arrow('down', false);
U('ui:plus', b => { const G2 = ramp('#6fe06a'); b.rect(6, 2, 4, 12, G2[1]); b.rect(2, 6, 12, 4, G2[1]); b.rect(6, 2, 2, 12, G2[2]); b.rect(2, 6, 12, 2, G2[2]); b.rect(8, 8, 2, 6, G2[0]); b.rect(8, 8, 6, 2, G2[0]); b.rect(6, 6, 4, 4, G2[1]); b.rect(6, 6, 2, 2, G2[2]); });
U('ui:minus', b => { const R2 = ramp('#e0453a'); b.rect(2, 6, 12, 4, R2[1]); b.rect(2, 6, 12, 2, R2[2]); b.rect(2, 9, 12, 1, R2[0]); });
U('ui:check', b => { const C = ramp('#6fe06a'); b.line(2, 8, 6, 12, C[1]); b.line(3, 8, 6, 11, C[2]); b.line(6, 12, 13, 3, C[1]); b.line(6, 11, 12, 3, C[2]); b.line(7, 12, 14, 3, C[0]); b.line(2, 9, 6, 13, C[0]); });
U('ui:sword', b => dweapon(b, { w: 3, ty: 3, gy: 11, G: 3, gl: 2, bl: R('#aab2be'), gd: R('#e6b73a'), hd: R('leather'), pm: R('#e6b73a') }));
UG('shield', ['#6d7686', '#e6b73a', '#c0392b'], ['bbbbbbbbbbbb', 'cbbbbfbbbbba', 'cbbbbfbbbbba', 'cbbfffffbbba', 'cbbbbfbbbbba', 'cbbbbfbbbbba', '.cbbbfbbbba.', '..cbbfbbba..', '...abfbba...', '....aaaa....'].map(r => r.slice(0, 12)), { });
UG('boot', ['#9a6a3e', '#5e3c24', '#fff8e8'], ['..bbbb......', '..cbbb......', '..cbbb......', '..cbbbb.....', '..cbbbba....', '.cbbbbbbaa..', 'cbbbbbbbbbba', 'dddddddddddd'], { });
U('ui:dice', b => { b.rect(2, 2, 12, 12, '#e8e0d0'); b.rect(2, 2, 12, 1, '#fff'); b.rect(2, 2, 1, 12, '#fff'); b.rect(13, 3, 1, 11, '#a8a090'); b.rect(3, 13, 11, 1, '#a8a090'); for (const [x, y] of [[4, 4], [10, 4], [7, 7], [4, 10], [10, 10]]) b.rect(x, y, 2, 2, '#c0392b'); });
UG('anvil', ['#7a8494', '#3a3f4c', '#9a6a3e'], ['.cccccccccc..', 'cbbbbbbbbbbbc', '.cbbbbbbbbba.', '...cbbbbba...', '...abbbbba...', '...abbbbba...', '..cbbbbbbba..', '.cbbbbbbbbba.', '.aaaaaaaaaaa.'].map(r => r.slice(0, 13)), { });
U('ui:hammer', b => { const H = ramp('#9a7a52'), S = ramp('#aab2be'); b.diag(14, 15, 7, 13, [H[2], H[0]]); b.rect(3, 2, 8, 5, S[1]); b.rect(3, 2, 8, 2, S[2]); b.rect(3, 6, 8, 1, S[0]); b.rect(10, 3, 1, 3, S[0]); });
UG('stash', ['#8c5b2d', '#e6b73a', '#4a3220'], ['...bbbbbbbb...', '..cbbbbbbbba..', '.cbbbbbbbbbba.', 'ceeeeeeeeeeed.', 'cbbbbefebbbba.', 'cbbbbefebbbba.', 'cbbbbbbbbbbba.', 'cbbbbbbbbbbba.', '.aaaaaaaaaaa..'].map(r => r.slice(0, 14)), { });
U('ui:portal', b => { const P = ramp('#8a5aff'); b.disc(8, 8, 7, P[0]); b.disc(8, 8, 5.6, P[1]); b.disc(8, 8, 4, P[0]); b.disc(8, 8, 2.8, P[2]); b.disc(8, 8, 1.4, '#fff'); for (let a = 0; a < 6.3; a += 0.4) { const r = 1.5 + a * 0.75; b.set(Math.round(7.5 + Math.cos(a * 1.1) * r), Math.round(7.5 + Math.sin(a * 1.1) * r), a % 0.8 < 0.4 ? '#d8c4ff' : P[2]); } });
UG('shop', ['#8c5b2d', '#e6b73a', '#ffd23f'], ['....ee.ee...', '.....eee....', '...bbbbbbb..', '..cbbbbbbba.', '.cbbbbghbbba', '.cbbbghhhbba'.slice(0, 12), '.cbbbbhhbbba', '.cbbbbbbbbba', '..abbbbbbba.', '...aaaaaa...'].map(r => r.slice(0, 12)), { });
UG('guild', ['#b02a2a', '#e6b73a', '#4a3220'], ['dddddddddddd', '.eeeeeeeeee.', '.cbbbbbbbba.', '.cbbbfbbbba.', '.cbbffffbba.'.slice(0, 12), '.cbbbfbbbba.', '.cbbbbbbbba.', '.cbbbbbbbba.', '.cbbbbbbbba.', '.cbb.bbbba..'.slice(0, 12), '.cb...bbba..'.slice(0, 12), '.c.....bba..'.slice(0, 12)].map(r => r.slice(0, 12)), { });
UG('merc', ['#8d97a8', '#c0392b', '#566070'], ['..cbb.......', '.cbbba..cbb.', 'cbbbbba.cbbb', 'cbddbba.bbdd'.slice(0, 12), 'cbbbbba.cbbb', '.bbbbaa.bbba', '..aa....aa..'.slice(0, 12)].map(r => (r + '............').slice(0, 12)), { });
U('ui:arena', b => { dweapon(b, { w: 2, ty: 2, gy: 10, G: 2, gl: 2, bl: R('#cfd6e2'), gd: R('#e6b73a'), hd: R('leather'), pm: R('#e6b73a') }); const o = new Buf(); dweapon(o, { w: 2, ty: 2, gy: 10, G: 2, gl: 2, bl: R('#aab2be'), gd: R('#e6b73a'), hd: R('leather'), pm: R('#e6b73a') }); for (let y = 0; y < N; y++) for (let x = 0; x < 8; x++) { const v = o.get(x, y); if (v) b.set(15 - x, y, v); } });
UG('rewards', ['#c0392b', '#e6b73a', '#ffd23f'], ['.....ee.ee..', '....e.ee.e..', '...e..ee..e.', '.bbbbbeebbb.', '.cbbbbffbbba'.slice(0, 12), '.bbbbbffbbb.', 'ceeeeeeeeeed'.slice(0, 12), '.cbbbbffbbba'.slice(0, 12), '.cbbbbffbbba'.slice(0, 12), '.abbbbffbbb.'].map(r => (r + '............').slice(0, 12)), { });
U('ui:awaken', b => { const Y = ramp('#ffd23f'); for (let a = 0; a < 16; a++) { const r = a * Math.PI / 8, L = a % 2 ? 6 : 7.5; for (let k = 4; k < L; k += 0.6) b.set(Math.round(7.5 + Math.cos(r) * k), Math.round(7.5 + Math.sin(r) * k), a % 2 ? Y[1] : Y[2]); } b.ball(8, 8, 3.8, ramp('#fff4b0'), '#fff'); b.disc(8, 8, 1.4, '#7a4fd0'); b.set(8, 8, '#1a0a30'); });
UG('dummy', ['#c9a27e', '#8c5b2d', '#c0392b'], ['....bbbb....', '...cbbbba...', '...cbbbba...', '....bbba....', 'eeeeeeeeeeee', 'cbbbbfbbbbba', '.bbbbbbbbba.', '....bbba....', '....bbba....', '..dddddddd..'].map(r => (r + '............').slice(0, 12)), { });
U('ui:key', b => { const Y = ramp('#ffd23f'); b.ball(5, 5, 3.6, Y, false); b.disc(5, 5, 1.4, '#1e1814'); b.diag(14, 15, 5, 12, [Y[2], Y[1]]); b.rect(10, 11, 3, 1, Y[1]); b.rect(11, 9, 2, 1, Y[1]); b.rect(9, 12, 3, 1, Y[0]); });
UG('map', ['#e0cf9a', '#a8864a', '#c0392b'], ['.cbbbfbbfbb.', 'cbbbbfbbfbba', 'cbbgbfbbfbba'.replace('g', 'b'), 'cbbbbfbbfbba', 'cbbbbfbbfbba', 'cbbbbfbbfbba', '.abbbfbbfbb.'].map(r => (r + '............').slice(0, 12)), { x: { f: '#b0894a' } });
U('ui:trophy', b => { const Y = ramp('#ffd23f'); b.grid(['ccbbbbbbbbcc', 'c.bbbbbbbb.c', 'c.cbbbbbba.c', '.ccbbbbbbaa.', '...cbbbbba..', '....bbba....', '.....bb.....', '.....bb.....', '....bbbb....', '...bbbbbb...', '...aaaaaa...'], [Y], { oy: 2 }); b.set(5, 4, '#fff'); });
U('ui:skull', b => { b.grid(['..cccccccc..', '.cbbbbbbbba.', 'cbbbbbbbbbba', 'cbaaabbaaaba', 'cbaaabbaaaba', 'cbbbbaabbbba', '.cbbbaabbba.', '..bbbbbbba..', '..bwbwbwba..', '...aaaaaa...'].map(r => r), [ramp('#e8e0cc')], { oy: 3 }); b.set(5, 7, '#1e1814'); b.set(6, 7, '#1e1814'); });
U('ui:mouse', b => { b.grid(['..bbbbbbbb..', '.cbbbbwbbbba', 'cbbbbbwbbbba', 'cbbbbbwbbbba', 'cbbbbbwbbbba', 'cwwwwwwwwwwa', 'cbbbbbbbbbba', 'cbbbbbbbbbba', 'cbbbbbbbbbba', '.bbbbbbbbba.', '..aaaaaaaa..'], [ramp('#9aa4b4')], { oy: 2 }); });
U('ui:keyboard', b => { b.grid(['cccccccccccccc', 'cbwbwbwbwbwbwa', 'cbbbbbbbbbbbba', 'cbwbwbwbwbwbwa', 'cbbbbbbbbbbbba', 'cbwwwwwwwwwbwa'.slice(0, 14), 'aaaaaaaaaaaaaa'], [ramp('#7d8798')], { oy: 5 }); });

/*@@ICONS_TEST@@*/

/*@@ICONS_END@@*/

/* ---------------------------------------------------------------- public API */
const cache = Object.create(null), urls = Object.create(null);
let fbCanvas = null;
function fallback() {
  if (fbCanvas) return fbCanvas;
  const b = new Buf();
  b.grid(['.pppppppppppp.', 'pqqqqqqqqqqqqp', 'pqqqkkkkkkqqqp', 'pqqkkqqqqkkqqp', 'pqqqqqqqqkkqqp', 'pqqqqqqkkkqqqp', 'pqqqqqkkqqqqqp', 'pqqqqqkkqqqqqp', 'pqqqqqqqqqqqqp', 'pqqqqqkkqqqqqp', 'pqqqqqkkqqqqqp', 'pqqqqqqqqqqqqp', 'pqqqqqqqqqqqqp', '.pppppppppppp.'], [], { x: { p: '#ff4dd2', q: '#2a1030', k: '#ffd0f4' } });
  return (fbCanvas = b.canvas());
}
function bake(key) {
  const fn = defs[key];
  if (!fn) return fallback();
  const b = new Buf();
  curKey = key;
  try { fn(b); } catch (e) { warns.push(key + ': EXC ' + (e && e.message)); return fallback(); }
  return b.canvas();
}
/* round 4b: base items of tier 30+ reuse the Lv20 art of their family, tinted toward the tier colour */
try { for (const it of (D().baseItems || [])) if (it.tier && !defs['item:' + it.id] && defs['item:' + it.fam]) { const src = defs['item:' + it.fam], tint = it.tint; def('item:' + it.id, b => { src(b); for (let i = 0; i < b.p.length; i++) { const c = b.p[i]; if (c) b.p[i] = mix(c, tint, 0.4); } }); } } catch (e) { warns.push('tiers: ' + e.message); }
const I = SB.Icons = SB.Icons || {};
I.get = function (key) { try { return cache[key] || (cache[key] = bake(key)); } catch (e) { return fallback(); } };
I.has = key => !!defs[key];
I.def = def; I.G = G; // used by world.js to register icons for extra materials
I.url = function (key) { return urls[key] || (urls[key] = I.get(key).toDataURL('image/png')); };
I.img = function (key, px) {
  const im = document.createElement('img');
  im.src = I.url(key); im.width = im.height = px || 32; im.alt = ''; im.draggable = false;
  im.style.imageRendering = 'pixelated'; im.style.imageRendering = 'crisp-edges'; im.style.imageRendering = 'pixelated';
  return im;
};
I.keys = function () {
  const out = order.slice(), d = D();
  const add = (pre, o) => { if (o) for (const k in o) if (!defs[pre + k] && out.indexOf(pre + k) < 0) out.push(pre + k); };
  if (d.baseItems) for (const it of d.baseItems) if (!defs['item:' + it.id]) out.push('item:' + it.id);
  add('unique:', d.UNIQUES); add('mat:', d.MATS); add('con:', d.CONS); add('skill:', d.SKILLS); add('sin:', d.SINS);
  return out;
};
I.sheet = function (cols, scale) {
  const ks = I.keys(); cols = cols || 16; scale = scale || 2;
  const pad = Math.max(2, scale), cell = N * scale + pad * 2, rows = Math.ceil(ks.length / cols);
  const cv = document.createElement('canvas'); cv.width = cols * cell + pad; cv.height = rows * cell + pad;
  const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
  g.fillStyle = '#17110d'; g.fillRect(0, 0, cv.width, cv.height);
  ks.forEach((k, i) => {
    const x = pad + (i % cols) * cell, y = pad + Math.floor(i / cols) * cell;
    g.fillStyle = '#0f0b08'; g.fillRect(x, y, cell - 1, cell - 1);
    g.drawImage(I.get(k), x + pad, y + pad, N * scale, N * scale);
  });
  return cv;
};
I._warn = warns;
I._x = { def, Buf, plate, mix, ramp, rgb, hex, eleCol, sinCol, OL, N, MAT, defs }; // exported for skill icons (skilltree.js)
I._fallback = fallback;
})();
