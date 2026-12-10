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
        if (o.mir) this.set(ox + W - 1 - i, oy + j, c);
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
const I = SB.Icons = SB.Icons || {};
I.get = function (key) { try { return cache[key] || (cache[key] = bake(key)); } catch (e) { return fallback(); } };
I.has = key => !!defs[key];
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
I._fallback = fallback;
})();
