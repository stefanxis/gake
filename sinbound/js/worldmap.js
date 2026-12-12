/* SINBOUND worldmap: illustrated parchment world map panel (key M) + level-tinted minimap.
   Everything is generated in code. Level bands are always read from D.ZONES[id].lv (never hard-coded).
   Public: SB.WM = { lvColor(lv), levelAt(zoneId, wx, wy), route(from,to), track, setTrack(id), nextGate(), mode, setMode(on) } */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, G = SB.G, TS = SB.TS;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const WM = SB.WM = SB.WM || { mode: false, track: null, ver: 1 };
const $ = id => document.getElementById(id);
const warn = (...a) => { try { console.warn('[worldmap]', ...a); } catch (e) { } };

/* ---------------------------------------------------------------- small helpers */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hexRGB = h => { h = String(h || '#808080').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; const n = parseInt(h.padEnd(6, '0').slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgbCss = c => 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')';
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + (c || 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const smooth = t => t * t * (3 - 2 * t);
function vnoise(x, y, sc, seed) { // smooth value noise 0..1
  x /= sc; y /= sc; const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const a = hash(x0, y0, seed), b = hash(x0 + 1, y0, seed), c = hash(x0, y0 + 1, seed), d = hash(x0 + 1, y0 + 1, seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
const PARCH = hexRGB('#dccb9c'), INK = hexRGB('#35261a');

/* ---------------------------------------------------------------- level colours (one gradient shared by world map + minimap) */
const LV_STOPS = [[0, '#58b858'], [0.22, '#b8cc3c'], [0.45, '#f0a830'], [0.7, '#dc4a30'], [1, '#9a44d8']].map(s => [s[0], hexRGB(s[1])]);
let maxLvCache = 0;
function maxLv() {
  if (maxLvCache) return maxLvCache;
  let m = 30; for (const id in D.ZONES) { const z = D.ZONES[id]; if (z.lv && z.lv[1] > m) m = z.lv[1]; }
  return (maxLvCache = Math.max(m, D.MAX_LV && D.MAX_LV < 400 ? Math.min(D.MAX_LV, m) : m));
}
function lvRGB(lv) {
  const mx = maxLv(), t = clamp(Math.pow(clamp((lv - 1) / Math.max(1, mx - 1), 0, 1), 0.85), 0, 1);
  for (let i = 1; i < LV_STOPS.length; i++) if (t <= LV_STOPS[i][0]) { const a = LV_STOPS[i - 1], b = LV_STOPS[i]; return mix(a[1], b[1], (t - a[0]) / (b[0] - a[0])); }
  return LV_STOPS[LV_STOPS.length - 1][1];
}
const lvColor = lv => rgbCss(lvRGB(lv));
WM.lvColor = lvColor; WM.lvRGB = lvRGB;
const zoneLv = id => { const z = D.ZONES[id]; return z && z.lv ? z.lv : null; };
const lvMid = id => { const l = zoneLv(id); return l ? (l[0] + l[1]) / 2 : 1; };
const lvText = id => { const l = id === 'town' ? null : zoneLv(id); return l ? T('wm_levelspan', { a: l[0], b: l[1] }) : ''; };

/* ---------------------------------------------------------------- zone graph helpers */
const isMapZone = id => { const z = D.ZONES[id]; return !!(z && z.grid && (z.kind === 'field' || z.kind === 'town' || id === 'town')); };
let IDS = [];
function refreshIds() { IDS = Object.keys(D.ZONES).filter(isMapZone); }
refreshIds();
const visited = id => { const c = G.c; return !!(c && c.codex && c.codex.zone && c.codex.zone[id]) || id === G.zone || id === 'town'; };
const hereZone = () => { const z = G.zone; if (isMapZone(z)) return z; if (G.ret && isMapZone(G.ret.zone)) return G.ret.zone; return isMapZone(z) ? z : 'town'; };
WM.route = function (from, to) { // BFS over portal links, returns [from,...,to] or null
  if (!D.ZONES[from] || !D.ZONES[to]) return null; if (from === to) return [from];
  const prev = { [from]: null }, q = [from];
  for (let i = 0; i < q.length; i++) {
    const a = q[i]; if (a === to) break;
    for (const l of (D.ZONES[a].links || [])) if (D.ZONES[l.to] && !(l.to in prev)) { prev[l.to] = a; q.push(l.to); }
  }
  if (!(to in prev)) return null; const path = []; for (let c = to; c; c = prev[c]) path.push(c); return path.reverse();
};

/* ================================================================ WORLD MAP: layout + terrain bake */
const WW = 520, WH = 340, CX = 50, CY = 44, OX = 260, OY = 172;
let L = null; // static layout (positions, regions, land masks, icon placement)
function buildLayout() {
  refreshIds(); const ids = IDS.slice(); const n = ids.length;
  const pos = {}, idx = {};
  ids.forEach((id, i) => { idx[id] = i; const g = D.ZONES[id].grid, j = id === 'town' ? 0 : 1; pos[id] = [OX + g[0] * CX + (hash(sHash(id), 1) - .5) * 10 * j, OY + g[1] * CY + (hash(sHash(id), 2) - .5) * 9 * j]; });
  const px = new Float32Array(n), py = new Float32Array(n); ids.forEach((id, i) => { px[i] = pos[id][0]; py[i] = pos[id][1]; });
  // roads: curved polylines between linked zones
  const roads = [], seen = {};
  for (const id of ids) for (const l of (D.ZONES[id].links || [])) {
    if (!(l.to in idx)) continue; const k = id < l.to ? id + '|' + l.to : l.to + '|' + id; if (seen[k]) continue; seen[k] = 1;
    const a = pos[id], b = pos[l.to], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    const off = (hash(sHash(k), 3) - .5) * 14, cx = mx - dy / len * off, cy = my + dx / len * off, pts = [], steps = Math.ceil(len / 1.6);
    for (let i = 0; i <= steps; i++) { const t = i / steps, u = 1 - t; pts.push([u * u * a[0] + 2 * u * t * cx + t * t * b[0], u * u * a[1] + 2 * u * t * cy + t * t * b[1]]); }
    roads.push({ a: id, b: l.to, pts });
  }
  const reg = new Uint8Array(WW * WH), land = new Uint8Array(WW * WH), extra = new Uint8Array(WW * WH);
  for (const r of roads) for (const p of r.pts) { const x0 = Math.round(p[0]), y0 = Math.round(p[1]); for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 30) { const x = x0 + dx, y = y0 + dy; if (x >= 0 && y >= 0 && x < WW && y < WH) extra[y * WW + x] = 1; } }
  const R0 = 28.5;
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const w = (vnoise(x, y, 20, 11) - .5) * 15 + (vnoise(x, y, 8, 12) - .5) * 7 + (vnoise(x, y, 3, 13) - .5) * 2.5; let best = 1e9, bi = 0;
    for (let i = 0; i < n; i++) { const dx = x - px[i], dy = y - py[i], d = dx * dx + dy * dy; if (d < best) { best = d; bi = i; } }
    const d = Math.sqrt(best) + w, o = y * WW + x; reg[o] = bi; land[o] = (d < R0 || (extra[o] && d < R0 + 14)) ? 1 : 0;
  }
  // coast + shallow-water distance
  const edge = new Uint8Array(WW * WH), shore = new Uint8Array(WW * WH);
  for (let y = 1; y < WH - 1; y++) for (let x = 1; x < WW - 1; x++) { const o = y * WW + x; if (land[o] && (!land[o - 1] || !land[o + 1] || !land[o - WW] || !land[o + WW])) edge[o] = 1; }
  let cur = new Uint8Array(land); for (let k = 1; k <= 4; k++) { const nx = new Uint8Array(cur); for (let y = 1; y < WH - 1; y++) for (let x = 1; x < WW - 1; x++) { const o = y * WW + x; if (!cur[o] && (cur[o - 1] || cur[o + 1] || cur[o - WW] || cur[o + WW])) { nx[o] = 1; shore[o] = k; } } cur = nx; }
  // icons
  const icons = [], placed = [];
  const nearRoad = (x, y, d) => { for (const r of roads) for (let i = 0; i < r.pts.length; i += 2) { const p = r.pts[i]; if (Math.abs(p[0] - x) < d && Math.abs(p[1] - y) < d) return true; } return false; };
  ids.forEach((id, i) => {
    const want = id === 'town' ? 0 : 9; let tries = 0, got = 0;
    while (got < want && tries++ < 160) {
      const ang = hash(i, tries, 5) * 6.283, rad = 9 + hash(i, tries, 6) * 21, x = Math.round(px[i] + Math.cos(ang) * rad), y = Math.round(py[i] + Math.sin(ang) * rad * 0.9);
      if (x < 8 || y < 8 || x > WW - 8 || y > WH - 8) continue; const o = y * WW + x;
      if (!land[o] || reg[o] !== i) continue;
      let ok = true; for (let dy = -6; dy <= 6 && ok; dy += 3) for (let dx = -6; dx <= 6; dx += 3) { const q = (y + dy) * WW + x + dx; if (!land[q]) { ok = false; break; } }
      if (!ok || nearRoad(x, y, 6)) continue;
      let close = false; for (const p of placed) if (Math.abs(p[0] - x) < 9 && Math.abs(p[1] - y) < 8) { close = true; break; }
      if (close) continue; placed.push([x, y]); icons.push({ z: i, x, y, v: hash(i, tries, 7) }); got++;
    }
  });
  const n5 = new Float32Array(WW * WH), n6 = new Float32Array(WW * WH); for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) { n5[y * WW + x] = vnoise(x, y, 5, 21); n6[y * WW + x] = vnoise(x, y, 6, 31); }
  L = { ids, n, pos, idx, px, py, roads, reg, land, edge, shore, icons, n5, n6, sig: ids.join(',') + '|' + ids.length };
  return L;
}

/* ---- pixel stamps (o outline, a main, b light, c dark, t accent, w white) ---- */
const SH = {
  TREE: ['..ooo..', '.obbao.', 'obbaaco', 'oabaaco', '.oaaco.', '..ooto.', '...t...'],
  PINE: ['...o...', '..oao..', '.oabco.', '..oabo.', '.oabaco', 'oabaaco', '.ooooo.', '...t...'],
  PALM: ['.ob.bo..', 'oabobaoo', '.oaaoao.', '...to...', '...t....', '..tt....'],
  BUSH: ['.ooo.', 'obbao', 'oabco', '.ooo.'],
  PEAK: ['.....o.....', '....owo....', '...owwbo...', '..obbabco..', '.obbaabaco.', 'obbaaabaaco', 'ooooooooooo'],
  MESA: ['.oooooo..', 'obbbbaco.', 'oabaaaco.', 'oaaaaaaco', 'oaaaaaaco', 'ooooooooo'],
  DUNE: ['...ooo...', '.oobbaoo.', 'obbaaaaco', 'ooooooooo'],
  CACTUS: ['..oo...', '..oao.o', 'o.oao.o', 'oaoao.o', 'oaaao.o', '.ooao.o', '...aaoo', '...oo..'],
  REED: ['.o..o.', 'oao.oa', 'oao.oa', '.oaoa.', '..oo..'],
  WAVE: ['.o..o..', 'o.oo.oo', '.......'],
  VOLC: ['....tt....', '...otto...', '..obbbco..', '..obbaco..', '.obbaaaco.', 'obbaaaaaco', 'oooooooooo'],
  CRYS: ['..o....', '.obo.o.', '.obao.o', 'obbaoob', 'obbacoba', '.oacoaco', '..ooooo'],
  TOMB: ['.ooo.', 'obbao', 'obwao', 'obbao', 'oaaco', 'ooooo'],
  HOUSE: ['..ooo..', '.occbo.', 'occbbbo', 'ooooooo', 'oaabaao', 'oaattao', 'ooooooo'],
  GEAR: ['..o.o..', '.oaaao.', 'oabbaao', '.oabao.', 'oaaaaco', '.oo.oo.'],
  CLOUD: ['..ooo...', '.obbboo.', 'obbbbbbo', 'obbaaaao', '.oooooo.'],
  VOIDS: ['...o...', '..obo..', '.obtbo.', 'obtotbo', '.obtbo.', '..obo..', '...o...'],
  ROCK: ['.ooo.', 'obbao', 'oaaco', '.ooo.'],
  COLUMN: ['ooooo', 'obbao', '.obo.', '.oao.', '.oao.', '.oao.', 'obbao', 'ooooo']
};
const PALS = { // [a main, b light, c dark, t accent, w white]
  green: ['#4f8f3a', '#79b552', '#2f6428', '#5a3c20', '#fff'], dgreen: ['#2f6a38', '#4c9450', '#1c4426', '#4a3018', '#fff'], orange: ['#c8742a', '#e8a444', '#8a4a1c', '#5a3c20', '#fff'],
  snow: ['#8aa8b8', '#d8e8f0', '#5a7a90', '#5a3c20', '#ffffff'], rock: ['#8a7a68', '#b8a890', '#5a4e40', '#c8a050', '#ffffff'], red: ['#b8643a', '#d88a58', '#7a3a22', '#c8a050', '#e8d0b0'],
  sand: ['#d8b468', '#ecd088', '#a8803c', '#5a8a3a', '#fff'], cact: ['#5a9a48', '#82c068', '#386a30', '#5a8a3a', '#fff'], swamp: ['#6a7a38', '#98a850', '#3e4a22', '#4a3a28', '#fff'], water: ['#5a8aa8', '#98c0d0', '#3a6482', '#5a8aa8', '#fff'],
  lava: ['#a8402a', '#e87a38', '#6a2018', '#ffb030', '#e8d0b0'], ash: ['#6a5a52', '#8a7a70', '#3a3028', '#e86a28', '#bbb'], crys: ['#7a60d0', '#b8a0ff', '#4a3a90', '#e0d0ff', '#fff'], icec: ['#6a98d8', '#b0d8ff', '#3a64a0', '#e0f0ff', '#fff'],
  tomb: ['#8a8a96', '#b8b8c4', '#52525e', '#3a3a44', '#ddd'], stone: ['#a09a8a', '#cfc8b4', '#6a6456', '#8a6a48', '#fff'], house: ['#b05a40', '#d88a60', '#7a3a2c', '#f0d8a0', '#fff'], dhouse: ['#7a4a68', '#a87090', '#4a2a42', '#e0c0a0', '#fff'],
  gear: ['#9a7a48', '#d0a868', '#5a4428', '#d0a868', '#fff'], cloud: ['#f4f0ff', '#ffffff', '#c0c8e0', '#f0d8a0', '#fff'], voidc: ['#6a30a8', '#a060e0', '#3a1068', '#e0a0ff', '#fff'], mine: ['#7a7a8a', '#a8a8b8', '#4a4a58', '#d0a050', '#fff']
};
const THEME_ICONS = {
  forest: [['TREE', 'green'], ['TREE', 'dgreen'], ['BUSH', 'green']], autumn: [['TREE', 'orange'], ['TREE', 'green'], ['BUSH', 'orange']], jungle: [['PALM', 'dgreen'], ['TREE', 'dgreen'], ['BUSH', 'dgreen']],
  meadow: [['BUSH', 'green'], ['TREE', 'green'], ['HOUSE', 'house']], snow: [['PINE', 'snow'], ['PINE', 'snow'], ['PEAK', 'snow']], icecave: [['CRYS', 'icec'], ['PEAK', 'snow'], ['CRYS', 'icec']],
  swamp: [['REED', 'swamp'], ['TREE', 'swamp'], ['BUSH', 'swamp']], bog: [['REED', 'swamp'], ['REED', 'swamp'], ['ROCK', 'swamp']], coast: [['PALM', 'green'], ['WAVE', 'water'], ['ROCK', 'rock']],
  sunken: [['WAVE', 'water'], ['COLUMN', 'water'], ['ROCK', 'water']], desert: [['DUNE', 'sand'], ['CACTUS', 'cact'], ['DUNE', 'sand']], canyon: [['MESA', 'red'], ['MESA', 'red'], ['CACTUS', 'cact']],
  mine: [['PEAK', 'mine'], ['ROCK', 'mine'], ['PEAK', 'rock']], volcano: [['VOLC', 'lava'], ['ROCK', 'ash'], ['VOLC', 'lava']], ash: [['VOLC', 'ash'], ['ROCK', 'ash'], ['TREE', 'ash']],
  ruin: [['COLUMN', 'stone'], ['ROCK', 'stone'], ['COLUMN', 'stone']], graveyard: [['TOMB', 'tomb'], ['TOMB', 'tomb'], ['PINE', 'dgreen']], mansion: [['HOUSE', 'dhouse'], ['PINE', 'dgreen'], ['TOMB', 'tomb']],
  clockwork: [['GEAR', 'gear'], ['GEAR', 'gear'], ['ROCK', 'mine']], crystal: [['CRYS', 'crys'], ['CRYS', 'crys'], ['ROCK', 'crys']], void: [['VOIDS', 'voidc'], ['ROCK', 'voidc'], ['VOIDS', 'voidc']],
  sky: [['CLOUD', 'cloud'], ['CLOUD', 'cloud'], ['CLOUD', 'cloud']], keep: [['COLUMN', 'stone'], ['ROCK', 'stone']], lair: [['ROCK', 'rock'], ['PEAK', 'rock']], arena: [['COLUMN', 'stone']], town: [['HOUSE', 'house'], ['TREE', 'green']]
};
const palCache = {};
function palOf(k, fog) { const key = k + (fog ? 'f' : ''); if (palCache[key]) return palCache[key]; const p = PALS[k].map(hexRGB); const o = { o: fog ? '#6a5c44' : '#2a1d12' }; ['a', 'b', 'c', 't', 'w'].forEach((c, i) => { o[c] = fog ? rgbCss(mix(p[i], hexRGB('#9a8c70'), .7)) : rgbCss(p[i]); }); return (palCache[key] = o); }
function stamp(ctx, shape, x, y, pal) {
  const s = SH[shape]; if (!s) return; const w = s[0].length, h = s.length; x = Math.round(x - w / 2); y = Math.round(y - h + 1);
  for (let j = 0; j < h; j++) { const row = s[j]; for (let i = 0; i < w; i++) { const ch = row[i]; if (ch === '.') continue; const col = pal[ch]; if (!col) continue; ctx.fillStyle = col; ctx.fillRect(x + i, y + j, 1, 1); } }
}
function castle(ctx, x, y) { // the town: a small fortress
  const f = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  f('rgba(40,28,16,.35)', -10, 5, 22, 3); f('#2a1d12', -9, -4, 20, 11); f('#a89a82', -8, -3, 18, 9); f('#8a7c66', -8, 3, 18, 3);
  for (const tx of [-10, 7]) { f('#2a1d12', tx, -9, 6, 16); f('#b8aa90', tx + 1, -8, 4, 14); f('#8a7c66', tx + 1, -2, 4, 8); f('#2a1d12', tx - 1, -12, 8, 4); f('#b84a3a', tx, -11, 6, 3); f('#d8705a', tx + 1, -11, 2, 1); }
  f('#2a1d12', -3, -12, 8, 10); f('#c0b298', -2, -11, 6, 9); f('#2a1d12', -4, -16, 10, 5); f('#b84a3a', -3, -15, 8, 4); f('#d8705a', -2, -15, 3, 1); f('#2a1d12', 1, -20, 1, 5); f('#e8c040', 2, -20, 3, 2);
  f('#2a1d12', -2, 0, 6, 7); f('#4a3220', -1, 1, 4, 6); f('#d8b050', 0, 2, 1, 1);
  for (const wx of [-6, 8, 0]) { f('#2a1d12', wx, wx === 0 ? -8 : -5, 2, 3); }
}

/* ---- colour pass (cheap; redone when the explored set / tint option changes) ---- */
let TERR = null, terrSig = '';
const themeRGB = th => { const t = SB.Tiles && SB.Tiles.themeInfo && SB.Tiles.themeInfo[th], f = D.THEME_INFO && D.THEME_INFO[th]; return hexRGB((t && t.ground) || (f && f.f) || '#6a5a44'); };
function terrainSig() { let s = WM.lvTint ? 'T' : 'n'; for (const id of IDS) s += visited(id) ? '1' : '0'; return s + (G.c ? G.c.id || '' : ''); }
function bakeTerrain() {
  if (!L || L.sig !== IDS.join(',') + '|' + IDS.length) buildLayout();
  const sig = terrainSig(); if (TERR && sig === terrSig) return TERR; terrSig = sig;
  const cv = TERR || (TERR = document.createElement('canvas')); cv.width = WW; cv.height = WH; const ctx = cv.getContext('2d'), img = ctx.createImageData(WW, WH), d = img.data;
  const zc = [], zfog = [];
  L.ids.forEach((id, i) => { const z = D.ZONES[id]; let c = themeRGB(z.theme || 'town'); const v = visited(id); zfog[i] = !v;
    // watercolour wash: pull theme colour toward parchment so ink + icons stay readable
    c = mix(c, PARCH, id === 'town' ? .3 : .3); { const lum = c[0] * .3 + c[1] * .59 + c[2] * .11; c = [lum + (c[0] - lum) * 1.35, lum + (c[1] - lum) * 1.35, lum + (c[2] - lum) * 1.35]; if (lum < 112) c = mix(c, [150, 140, 120], (112 - lum) / 112 * .6); } if (WM.lvTint) c = mix(c, lvRGB(lvMid(id)), .55);
    if (!v) { c = mix(PARCH, themeRGB(z.theme || 'town'), .22); c = [c[0] * .9, c[1] * .88, c[2] * .82]; } zc[i] = c; });
  const { reg, land, edge, shore, n5, n6 } = L;
  for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
    const o = y * WW + x, k = o * 4; let c;
    if (land[o]) {
      const r = reg[o], b = zc[r], n = vnoise(x, y, 5, 21) - .5, n2 = hash(x, y, 4) - .5; let f = 1 + n * .22 + n2 * .06;
      if (!land[o - 1 >= 0 ? o - 1 : o] || !land[o + WW < land.length ? o + WW : o]) f *= .92;
      c = [b[0] * f, b[1] * f, b[2] * f];
      if (zfog[r] && ((x - y + 400) % 5) === 0) c = mix(c, [120, 96, 60], .38);
      if (x + 1 < WW && y + 1 < WH && (reg[o + 1] !== r && land[o + 1] || reg[o + WW] !== r && land[o + WW]) && ((x + y) & 1) === 0) c = mix(c, INK, .4);
      if (edge[o]) c = mix(c, INK, .75);
    } else {
      const s = shore[o], v = n6[o];
      if (s) { const sh = [[168, 198, 192], [182, 208, 198], [198, 214, 200], [208, 218, 200]][s - 1]; c = [sh[0], sh[1], sh[2]]; if (s === 1 && ((x * 3 + y) & 3) === 0) c = mix(c, [240, 244, 230], .55); }
      else { c = mix([214, 212, 178], PARCH, .45 + v * .25); const n2 = hash(x, y, 8); c = [c[0] * (.97 + n2 * .05), c[1] * (.97 + n2 * .05), c[2] * (.97 + n2 * .05)];
        if (((x * 5 + y * 3 + ((y >> 3) & 1) * 7) % 29 === 0 || (x + y * 4 + 3) % 37 === 0) && v > .45 && (x & 1) === 0) c = mix(c, [110, 150, 156], .5);
        const ex = Math.min(x, WW - 1 - x, (y) * 1.4, (WH - 1 - y) * 1.4); if (ex < 14) c = mix(c, [150, 120, 70], (1 - ex / 14) * .45); }
    }
    d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // roads
  for (const r of L.roads) {
    const both = visited(r.a) && visited(r.b), one = visited(r.a) || visited(r.b);
    r.pts.forEach((p, i) => {
      const x = Math.round(p[0]), y = Math.round(p[1]);
      if (both) { if (i % 9 > 6) return; ctx.fillStyle = '#4a2f18'; ctx.fillRect(x - 1, y - 1, 3, 3); ctx.fillStyle = '#c89a52'; ctx.fillRect(x, y, 1, 1); ctx.fillRect(x - (i % 2), y - 1 + (i % 2), 1, 1); }
      else if (one) { if (i % 6 > 2) return; ctx.fillStyle = '#6a5a40'; ctx.fillRect(x, y, 2, 1); }
      else { if (i % 8 > 2) return; ctx.fillStyle = '#7a6c52'; ctx.fillRect(x, y, 1, 1); }
    });
  }
  // icons
  for (const ic of L.icons) {
    const id = L.ids[ic.z], z = D.ZONES[id], th = z.theme || 'town', fog = zfog[ic.z], set = THEME_ICONS[th] || THEME_ICONS.forest;
    const pick = set[Math.floor(ic.v * set.length) % set.length]; ctx.fillStyle = 'rgba(30,20,10,.22)'; const w = SH[pick[0]][0].length; ctx.fillRect(Math.round(ic.x - w / 2), ic.y, w, 1);
    stamp(ctx, pick[0], ic.x, ic.y, palOf(pick[1], fog));
  }
  // fog puffs over unexplored regions + the castle
  L.ids.forEach((id, i) => { const [x, y] = L.pos[id]; if (zfog[i]) { const pal = palOf('cloud', false); ctx.globalAlpha = .75; stamp(ctx, 'CLOUD', x - 9, y + 1, pal); stamp(ctx, 'CLOUD', x + 8, y + 3, pal); stamp(ctx, 'CLOUD', x - 1, y - 4, pal); ctx.globalAlpha = 1; } });
  if (L.pos.town) castle(ctx, Math.round(L.pos.town[0]), Math.round(L.pos.town[1]) + 3);
  return cv;
}
WM._bake = bakeTerrain;
setTimeout(function warm() { try { if (!L) buildLayout(); else bakeTerrain(); if (!TERR) setTimeout(warm, 600); } catch (e) { warn('warm', e && e.message); } }, 2500); WM._layout = () => L || buildLayout();

/* ================================================================ WORLD MAP: tracking helpers */
Object.defineProperty(WM, 'track', { get() { return (G.c && G.c.wmTrack && D.ZONES[G.c.wmTrack]) ? G.c.wmTrack : null; }, set(v) { if (G.c) G.c.wmTrack = v || null; }, configurable: true });
WM.setTrack = function (id) { WM.track = id || null; if (SB.UI && SB.UI.dirty != null) SB.UI.dirty = true; };
WM.nextGate = function () { // {zone,target,portal,route} for the tracked destination, from the map the player stands on
  const t = WM.track; if (!t) return null; const here = hereZone(), r = WM.route(here, t); if (!r) return null;
  if (r.length < 2) return { arrived: true, target: t, route: r };
  const next = r[1]; let portal = null; const m = G.map; if (m && m.portals && G.zone === here) for (const p of m.portals) if (p.kind === 'edge' && p.to === next) { portal = p; break; }
  return { zone: next, target: t, portal, route: r };
};

/* ================================================================ WORLD MAP: panel */
const UI = SB.UI, panels = UI && UI.panels, acts = UI && UI.acts;
const oldPanel = panels && panels.worldmap;
const FONT = '"Segoe UI",Tahoma,"Noto Sans Thai","Leelawadee UI",sans-serif';
const cv = document.createElement('canvas'); cv.className = 'wmcanvas'; cv.setAttribute('data-kbskip', '1'); cv.tabIndex = -1;
const V = { s: 1, x: WW / 2, y: WH / 2, fit: true }, ST = { hover: null, drag: null, mx: 0, my: 0, route: null, routeKey: '', cw: 0, ch: 0, anim: 0 };
WM.view = V;
const maskCache = {};
function regionMask(i) {
  if (maskCache[i]) return maskCache[i]; const c = document.createElement('canvas'); c.width = WW; c.height = WH; const x = c.getContext('2d'), img = x.createImageData(WW, WH), d = img.data, { reg, land } = L;
  for (let o = 0; o < reg.length; o++) if (land[o] && reg[o] === i) { d[o * 4] = 255; d[o * 4 + 1] = 246; d[o * 4 + 2] = 190; d[o * 4 + 3] = 255; }
  x.putImageData(img, 0, 0); return (maskCache[i] = c);
}
const sel = () => { const s = WM.sel && D.ZONES[WM.sel] && isMapZone(WM.sel) ? WM.sel : null; return s || (UI.st && UI.st.wm && isMapZone(UI.st.wm) ? UI.st.wm : hereZone()); };
function fitView() { const cw = cv.width || 600, ch = cv.height || 400; V.s = Math.min(cw / WW, ch / WH); V.x = WW / 2; V.y = WH / 2; V.fit = true; }
const fitS = () => Math.min((cv.width || 600) / WW, (cv.height || 400) / WH);
function clampView() { const fs = fitS(); V.s = clamp(V.s, fs * 0.95, fs * 7); const cw = cv.width, ch = cv.height; const hw = cw / 2 / V.s, hh = ch / 2 / V.s; V.x = hw * 2 >= WW ? WW / 2 : clamp(V.x, hw - 6, WW - hw + 6); V.y = hh * 2 >= WH ? WH / 2 : clamp(V.y, hh - 6, WH - hh + 6); }
const toS = (wx, wy) => [(wx - V.x) * V.s + cv.width / 2, (wy - V.y) * V.s + cv.height / 2];
const toW = (sx, sy) => [(sx - cv.width / 2) / V.s + V.x, (sy - cv.height / 2) / V.s + V.y];
function zoomAt(f, sx, sy) { const [wx, wy] = toW(sx, sy); V.s *= f; clampView(); const [nx, ny] = toW(sx, sy); V.x += wx - nx; V.y += wy - ny; V.fit = false; clampView(); }
function pickZone(sx, sy) {
  if (!L) return null; let best = null, bd = 1e9;
  for (let i = 0; i < L.n; i++) { const [x, y] = toS(L.px[i], L.py[i]), d = Math.hypot(x - sx, y - sy); if (d < bd) { bd = d; best = i; } }
  if (best != null && bd <= Math.max(13, 7 * Math.sqrt(V.s))) return L.ids[best];
  const [wx, wy] = toW(sx, sy), ix = Math.floor(wx), iy = Math.floor(wy); if (ix < 0 || iy < 0 || ix >= WW || iy >= WH) return null; const o = iy * WW + ix; return L.land[o] ? L.ids[L.reg[o]] : null;
}
function routePts(from, to) {
  const key = from + '>' + to; if (ST.routeKey === key) return ST.route; ST.routeKey = key; const r = WM.route(from, to); if (!r || r.length < 2) return (ST.route = null);
  const out = [];
  for (let i = 0; i + 1 < r.length; i++) { const a = r[i], b = r[i + 1], rd = L.roads.find(q => (q.a === a && q.b === b) || (q.a === b && q.b === a)); if (!rd) { out.push(L.pos[a], L.pos[b]); continue; } const pts = rd.a === a ? rd.pts : rd.pts.slice().reverse(); for (const p of pts) out.push(p); }
  ST.routeNames = r; return (ST.route = out);
}
function drawText(ctx, str, x, y, size, col, align, bold) { ctx.font = (bold ? 'bold ' : '') + size + 'px ' + FONT; ctx.textAlign = align || 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(20,12,6,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(str, x, y); ctx.fillStyle = col || '#f4e8cc'; ctx.fillText(str, x, y); }
function skull(ctx, x, y, u, col) { // 5x5 pixel skull, u = pixel size
  const m = ['.###.', '#.#.#', '#####', '.###.', '.#.#.']; ctx.fillStyle = '#000'; ctx.fillRect(x - 3 * u, y - 3 * u, 6 * u, 6 * u); ctx.fillStyle = col || '#f0e8d8';
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (m[j][i] === '#') { if ((j === 1 && (i === 1 || i === 3))) { ctx.fillStyle = '#000'; ctx.fillRect(x + (i - 2.5) * u, y + (j - 2.5) * u, u, u); ctx.fillStyle = col || '#f0e8d8'; } else ctx.fillRect(x + (i - 2.5) * u, y + (j - 2.5) * u, u, u); }
}
function gateKinds(id) { const z = D.ZONES[id], o = { boss: false, dun: false, arena: false }; for (const g of (z.inst || [])) { if (g.k === 'world') o.boss = true; else if (g.k === 'arena') o.arena = true; else o.dun = true; } return o; }
function drawMarker(ctx, id, i, isSel, isHov, isCur, t) {
  const [x, y] = toS(L.px[i], L.py[i]), v = visited(id), r = Math.round(clamp(3.2 + 1.7 * Math.sqrt(V.s), 5, 11)) * (id === 'town' ? 1.35 : 1), mid = lvMid(id);
  const z = D.ZONES[id], locked = z.req && G.c && G.c.lv < z.req;
  if (isCur) { const pr = r + 4 + Math.sin(t * 4) * 2; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(x, y, pr, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
  if (isSel || isHov) { ctx.strokeStyle = isSel ? '#ffd23f' : '#fff4c0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r + 3, 0, 6.283); ctx.stroke(); }
  if (id !== 'town') {
    ctx.fillStyle = '#1c130b'; ctx.beginPath(); ctx.arc(x, y, r + 1.5, 0, 6.283); ctx.fill();
    ctx.fillStyle = v ? lvColor(mid) : '#a89878'; ctx.beginPath(); ctx.arc(x, y, r - .5, 0, 6.283); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(x - r * .25, y - r * .3, r * .45, 0, 6.283); ctx.fill();
  }
  if (id === 'town') { /* the baked castle is the marker */ }
  else if (!v) { ctx.fillStyle = '#2a1d12'; ctx.font = 'bold ' + Math.round(r * 1.5) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', x, y + 1); }
  if (locked && v) { ctx.fillStyle = '#ff5a5a'; ctx.fillRect(Math.round(x - r * .4), Math.round(y - r * .2), Math.round(r * .8), Math.round(r * .7)); ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y - r * .25, r * .28, Math.PI, 0); ctx.stroke(); }
  const gk = gateKinds(id), u = Math.max(1, Math.round(r / 5));
  if (gk.dun || gk.boss || gk.arena) { const gx = x + r + 2, gy = y - r - 1; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(gx, gy - 5); ctx.lineTo(gx + 5, gy); ctx.lineTo(gx, gy + 5); ctx.lineTo(gx - 5, gy); ctx.fill(); ctx.fillStyle = gk.boss ? '#e04040' : gk.arena ? '#c060c0' : '#ff9d2e'; ctx.beginPath(); ctx.moveTo(gx, gy - 4); ctx.lineTo(gx + 4, gy); ctx.lineTo(gx, gy + 4); ctx.lineTo(gx - 4, gy); ctx.fill(); if (gk.boss || gk.dun) skull(ctx, gx + 9 * (u > 1 ? 1.2 : 1), gy, 1.3, gk.boss ? '#ffb0a0' : '#f0e8d8'); }
  return r;
}
function draw() {
  const cw = cv.clientWidth | 0, ch = cv.clientHeight | 0; if (cw < 40 || ch < 40) return; const dpr = 1;
  if (cv.width !== cw * dpr || cv.height !== ch * dpr) { const wasFit = V.fit; cv.width = cw; cv.height = ch; if (wasFit) fitView(); }
  if (!L) buildLayout(); const terr = bakeTerrain(); if (V.fit) fitView(); clampView();
  const ctx = cv.getContext('2d'), t = performance.now() / 1000; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#2a2014'; ctx.fillRect(0, 0, cw, ch);
  const [ox, oy] = toS(0, 0); ctx.drawImage(terr, 0, 0, WW, WH, Math.round(ox), Math.round(oy), Math.round(WW * V.s), Math.round(WH * V.s));
  const cur = hereZone(), selId = sel(), hov = ST.hover, ids = L.ids;
  // region highlight
  for (const [id, a] of [[hov, .22], [selId, .2]]) { if (!id || !(id in L.idx)) continue; ctx.globalAlpha = a; ctx.drawImage(regionMask(L.idx[id]), 0, 0, WW, WH, Math.round(ox), Math.round(oy), Math.round(WW * V.s), Math.round(WH * V.s)); }
  ctx.globalAlpha = 1;
  // routes: tracked (cyan) and selected (gold)
  const strokeRoute = (pts, col, w) => { if (!pts) return; ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((p, i) => { const q = toS(p[0], p[1]); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.strokeStyle = 'rgba(20,12,6,.8)'; ctx.lineWidth = w + 2.5; ctx.setLineDash([]); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -t * 18; ctx.stroke(); ctx.restore(); };
  const trk = WM.track;
  if (trk && trk !== cur) { const rp = WM.route(cur, trk); if (rp) { const pts = []; for (let i = 0; i + 1 < rp.length; i++) { const a = rp[i], b = rp[i + 1], rd = L.roads.find(q => (q.a === a && q.b === b) || (q.a === b && q.b === a)); if (rd) { const pp = rd.a === a ? rd.pts : rd.pts.slice().reverse(); for (const p of pp) pts.push(p); } } strokeRoute(pts, '#58e0ff', 2.5); } }
  if (selId && selId !== cur) strokeRoute(routePts(cur, selId), '#ffd23f', 2.5);
  // markers, labels
  const order = ids.map((id, i) => i).sort((a, b) => L.py[a] - L.py[b]), boxes = [], labels = [];
  for (const i of order) { const id = ids[i], r = drawMarker(ctx, id, i, id === selId, id === hov, id === cur, t); labels.push([id, i, r]); }
  const prio = id => (id === selId ? 0 : id === hov ? 1 : id === cur ? 2 : id === trk ? 3 : 4 + (visited(id) ? 0 : 20) - (lvMid(id) / 1000));
  labels.sort((a, b) => prio(a[0]) - prio(b[0]));
  const fs = Math.round(clamp(9 + V.s * 1.2, 10, 15));
  for (const [id, i, r] of labels) {
    const [x, y] = toS(L.px[i], L.py[i]), v = visited(id), name = v ? N(D.ZONES[id].name) : '', lv = lvText(id), force = id === selId || id === hov || id === cur || id === trk;
    ctx.font = 'bold ' + fs + 'px ' + FONT; const w1 = name ? ctx.measureText(name).width : 0; ctx.font = (fs - 1) + 'px ' + FONT; const w2 = lv ? ctx.measureText(lv).width : 0, bw = Math.max(w1, w2) + 6, bh = (name ? fs + 2 : 0) + (lv ? fs : 0) + 2, bx = x - bw / 2, by = y + r + 4;
    if (!force) { let hit = false; for (const b of boxes) if (bx < b[0] + b[2] && bx + bw > b[0] && by < b[1] + b[3] && by + bh > b[1]) { hit = true; break; } if (hit) continue; if (V.s < fitS() * 1.15 && !v && lvMid(id) > 0 && false) continue; }
    boxes.push([bx, by, bw, bh]); let yy = by + fs;
    if (name) { drawText(ctx, name, x, yy, fs, force ? '#fff6d8' : '#f4e8cc', 'center', true); yy += fs; }
    if (lv) { const lc = lvColor(lvMid(id)); drawText(ctx, lv, x, name ? yy - 1 : yy, fs - 1, lc, 'center', false); }
  }
  // player pin on the current zone
  { const i = L.idx[cur]; if (i != null) { const [x, y0] = toS(L.px[i], L.py[i]), y = y0 - (cur === 'town' ? 14 * V.s : 0), b = Math.sin(t * 5) * 2; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(x, y - 7 + b); ctx.lineTo(x - 7, y - 19 + b); ctx.lineTo(x + 7, y - 19 + b); ctx.fill(); ctx.fillStyle = '#ffe85a'; ctx.beginPath(); ctx.moveTo(x, y - 9 + b); ctx.lineTo(x - 5, y - 18 + b); ctx.lineTo(x + 5, y - 18 + b); ctx.fill(); } }
  // title banner
  { const ttl = T('wm_title'); ctx.font = 'bold 14px ' + FONT; const w = ctx.measureText(ttl).width + 36, x = cw / 2 - w / 2; ctx.fillStyle = '#1c130b'; ctx.fillRect(x - 5, 5, w + 10, 25); ctx.fillStyle = '#6a3a22'; ctx.fillRect(x - 3, 7, w + 6, 21); ctx.fillStyle = '#c8a050'; ctx.fillRect(x, 9, w, 17); ctx.fillStyle = '#e8d098'; ctx.fillRect(x, 9, w, 2); ctx.fillStyle = '#2a1d12'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ttl, cw / 2, 18); }
  // compass rose
  { const cx = 40, cy = ch - 46, R = 26; ctx.fillStyle = 'rgba(220,200,150,.8)'; ctx.strokeStyle = '#2a1d12'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, 6.283); ctx.stroke();
    const star = (a, len, w, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len); ctx.lineTo(cx + Math.cos(a + 1.57) * w, cy + Math.sin(a + 1.57) * w); ctx.lineTo(cx + Math.cos(a + 3.14) * w * .3, cy + Math.sin(a + 3.14) * w * .3); ctx.lineTo(cx + Math.cos(a - 1.57) * w, cy + Math.sin(a - 1.57) * w); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    star(-.785, R - 6, 3, '#a8884a'); star(.785, R - 6, 3, '#a8884a'); star(2.356, R - 6, 3, '#a8884a'); star(-2.356, R - 6, 3, '#a8884a'); star(-1.571, R + 1, 4.5, '#b83a2a'); star(1.571, R - 3, 4.5, '#2a1d12'); star(0, R - 3, 4.5, '#2a1d12'); star(3.142, R - 3, 4.5, '#2a1d12');
    ctx.fillStyle = '#2a1d12'; ctx.font = 'bold 11px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(SB.settings.lang === 'en' ? 'N' : 'N', cx, cy - R - 1); }
  // level legend (bottom right)
  { const mx = maxLv(), bw = Math.min(150, cw * .3), bx = cw - bw - 12, by = ch - 22; ctx.fillStyle = 'rgba(28,19,11,.82)'; ctx.fillRect(bx - 6, by - 20, bw + 12, 40); ctx.strokeStyle = '#7a6446'; ctx.lineWidth = 1; ctx.strokeRect(bx - 5.5, by - 19.5, bw + 11, 39);
    const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); for (let k = 0; k <= 8; k++) g.addColorStop(k / 8, lvColor(1 + (mx - 1) * k / 8)); ctx.fillStyle = g; ctx.fillRect(bx, by, bw, 7);
    ctx.fillStyle = '#e8dcc0'; ctx.font = '10px ' + FONT; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(T('wm_levels'), bx, by - 6); ctx.fillText('1', bx, by + 17); ctx.textAlign = 'right'; ctx.fillText(String(mx), bx + bw, by + 17);
    const pl = G.c && G.c.lv; if (pl) { const px = bx + bw * clamp(Math.pow(clamp((pl - 1) / Math.max(1, mx - 1), 0, 1), 1), 0, 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(px, by + 8); ctx.lineTo(px - 4, by + 14); ctx.lineTo(px + 4, by + 14); ctx.fill(); ctx.textAlign = 'center'; ctx.fillText(String(pl), clamp(px, bx + 12, bx + bw - 12), by + 24); } }
  // hover card
  if (hov && ST.mx >= 0 && !ST.drag) { const z = D.ZONES[hov], v = visited(hov), l1 = v ? N(z.name) : '???', l2 = lvText(hov), l3 = !v ? T('wm_unvisited') : (hov === cur ? T('wm_here2') : ''), lines = [l1, l2, l3].filter(Boolean); ctx.font = 'bold 12px ' + FONT; let w = 0; for (const s of lines) w = Math.max(w, ctx.measureText(s).width); w += 14; const h = lines.length * 15 + 8; let x = ST.mx + 14, y = ST.my + 14; if (x + w > cw - 4) x = ST.mx - w - 10; if (y + h > ch - 4) y = ST.my - h - 10;
    ctx.fillStyle = 'rgba(22,15,9,.93)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = lvColor(lvMid(hov)); ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, w - 2, h - 2); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; lines.forEach((s, k) => { ctx.fillStyle = k === 0 ? '#fff0c8' : k === 1 ? lvColor(lvMid(hov)) : '#a8c8ff'; ctx.font = (k === 0 ? 'bold ' : '') + '12px ' + FONT; ctx.fillText(s, x + 7, y + 5 + k * 15); }); }
}
let running = false;
function frame() { if (!(UI.modal === 'worldmap' && cv.isConnected)) { running = false; return; } try { draw(); } catch (e) { warn('draw', e && e.message); running = false; return; } requestAnimationFrame(frame); }
function startLoop() { if (running) return; running = true; requestAnimationFrame(frame); }

/* canvas input (pan / zoom / hover / click) */
function rel(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (cv.width / r.width), (e.clientY - r.top) * (cv.height / r.height)]; }
cv.addEventListener('pointerdown', e => { if (e.button !== 0) return; const [x, y] = rel(e); ST.drag = { x, y, vx: V.x, vy: V.y, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
cv.addEventListener('pointermove', e => { const [x, y] = rel(e); ST.mx = x; ST.my = y; const d = ST.drag; if (d) { const dx = x - d.x, dy = y - d.y; if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true; if (d.moved) { V.x = d.vx - dx / V.s; V.y = d.vy - dy / V.s; V.fit = false; clampView(); cv.style.cursor = 'grabbing'; } } else { ST.hover = pickZone(x, y); cv.style.cursor = ST.hover ? 'pointer' : 'grab'; } });
cv.addEventListener('pointerup', e => { const d = ST.drag; ST.drag = null; cv.style.cursor = 'grab'; if (d && !d.moved) { const [x, y] = rel(e), id = pickZone(x, y); if (id) { WM.sel = id; UI.st.wm = id; UI.render(); } } });
cv.addEventListener('pointerleave', () => { if (!ST.drag) ST.hover = null; ST.mx = -1; });
cv.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = rel(e); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, x, y); }, { passive: false });
cv.addEventListener('dblclick', e => { const [x, y] = rel(e), id = pickZone(x, y); if (id && L.idx[id] != null) { V.x = L.px[L.idx[id]]; V.y = L.py[L.idx[id]]; V.s = Math.max(V.s, fitS() * 2.4); V.fit = false; clampView(); } });
cv.style.cursor = 'grab';
document.addEventListener('keydown', e => {
  if (!UI || UI.modal !== 'worldmap' || e.ctrlKey || e.altKey || e.metaKey) return; const tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName)) return;
  if (e.key === '+' || e.key === '=') { zoomAt(1.3, cv.width / 2, cv.height / 2); e.preventDefault(); } else if (e.key === '-' || e.key === '_') { zoomAt(1 / 1.3, cv.width / 2, cv.height / 2); e.preventDefault(); } else if (e.key === '0') { fitView(); e.preventDefault(); }
}, true);

const sty = document.createElement('style');
sty.textContent = '.wmwrap{display:flex;gap:.7em;align-items:stretch}.wmcv{position:relative;flex:1 1 auto;min-width:0;height:min(58vh,32em);min-height:15em;background:#2a2014;border:1px solid #0a0705;box-shadow:0 0 0 1px #7a6446}.wmcv canvas{position:absolute;inset:0;width:100%;height:100%;display:block;image-rendering:pixelated;touch-action:none}' +
  '.wmctl{position:absolute;right:.4em;top:.4em;display:flex;flex-direction:column;gap:.25em;z-index:2}.wmctl button{width:2em;height:2em;padding:0;line-height:1;font-weight:700}.wmside{flex:0 0 15.5em;max-width:36%;display:flex;flex-direction:column;gap:.45em;max-height:min(58vh,32em);overflow:auto}' +
  '.wmlv{display:inline-block;padding:0 .45em;border-radius:2px;color:#111;font-weight:700;font-size:.85em}.wmcard{background:#1b130d;border:1px solid #4a3a28;padding:.45em .55em;line-height:1.45}.wmlist{display:flex;flex-wrap:wrap;gap:.2em}.wmlist button{font-size:.78em;padding:.1em .4em}.wmlist button.act{outline:1px solid #ffd23f}' +
  '.wmroute{color:#ffd23f}.wmtrk{color:#58e0ff}@media(max-width:760px){.wmwrap{flex-direction:column}.wmside{flex:none;max-width:none;max-height:none}.wmcv{height:50vh}}';
document.head.appendChild(sty);

function infoCard(id) {
  const c = G.c, z = D.ZONES[id]; if (!z) return ''; const v = visited(id), here = hereZone(), locked = z.req && c && c.lv < z.req, lc = lvColor(lvMid(id));
  let h = `<div class="wmcard"><b>${v ? E(N(z.name)) : '???'}</b> ${lvText(id) ? `<span class="wmlv" style="background:${lc}">${E(lvText(id))}</span>` : ''}`;
  if (id === here) h += ` <span class="good">${T('wm_here')}</span>`; if (locked) h += ` <span class="bad">${T('wm_lock', { n: z.req })}</span>`;
  if (v) {
    const th = SB.Tiles && SB.Tiles.themeInfo && SB.Tiles.themeInfo[z.theme]; h += `<div class="dim sm">${T('wm_theme')}: ${E(th && th.name ? N(th.name) : String(z.theme || ''))}${z.hazard ? ' · ' + T('wm_hazard') + ': ' + E(String(z.hazard)) : ''}</div>`;
    if (z.kind === 'field') h += `<div class="dim sm">${T('wm_centre_low')}</div>`;
    if (z.mons) h += `<div class="sm">${T('wm_mons')}: ${z.mons.filter(k => D.ENEMIES[k]).map(k => E(N(D.ENEMIES[k].name))).join(', ')}</div>`;
    if (z.mons && SB.dropsHtml) h += SB.dropsHtml(z.mons.filter(k => D.ENEMIES[k]), lvMid(id));
    if (z.mini && D.ENEMIES[z.mini.mon]) h += `<div class="sm">${T('wm_elite')}: ${E(N(D.ENEMIES[z.mini.mon].name))}</div>`;
    const sd = { n: 'N', s: 'S', e: 'E', w: 'W' }; h += `<div class="sm">${T('wm_links')}: ${(z.links || []).map(l => `${sd[l.side] || ''} ${visited(l.to) ? E(N(D.ZONES[l.to].name)) : '???'}`).join(' · ')}</div>`;
    if (z.inst && z.inst.length) h += `<div class="sm" style="color:#ff9d2e">${T('wm_gates')}: ${z.inst.map(g => E(SB.n(SB.instName ? SB.instName(g) : g.k))).join(', ')}</div>`;
  } else h += `<div class="dim sm">${T('wm_unknown')}</div>`;
  if (id !== here) { const r = WM.route(here, id); h += `<div class="sm wmroute">${T('wm_route')}: ` + (r ? r.map(q => visited(q) || q === id ? E(N(D.ZONES[q].name)) : '???').join(' &rarr; ') + `<span class="dim"> (${T('wm_route_steps', { n: r.length - 1 })})</span>` : T('wm_route_none')) + '</div>'; }
  const trk = WM.track; h += `<div class="btns" style="margin-top:.3em">` + (id !== here && trk !== id ? `<button class="b sm" data-a="wmtrack" data-z="${id}">${T('wm_track')}</button>` : '') + (trk ? `<button class="b sm" data-a="wmuntrack">${T('wm_untrack')}</button>` : '') + `</div>`;
  if (trk) h += `<div class="sm wmtrk">${T('wm_tracking', { z: E(visited(trk) ? N(D.ZONES[trk].name) : '???') })}</div>`;
  return h + '</div>';
}
panels.worldmap = function () {
  try {
    if (!L) buildLayout(); const id = sel(); WM.sel = id; UI.st.wm = id; const c = G.c;
    const list = IDS.slice().sort((a, b) => lvMid(a) - lvMid(b)).map(z => `<button class="b ${z === id ? 'act' : ''}" data-a="wmsel" data-z="${z}" style="border-left:3px solid ${lvColor(lvMid(z))}">${visited(z) ? E(N(D.ZONES[z].name)) : '??? <span class="dim">' + E(lvText(z)) + '</span>'}</button>`).join('');
    const ctl = `<div class="wmctl"><button class="b" data-a="wmzoom" data-v="1" title="${E(T('wm_zoom_in'))}">+</button><button class="b" data-a="wmzoom" data-v="-1" title="${E(T('wm_zoom_out'))}">&minus;</button><button class="b" data-a="wmzoom" data-v="0" title="${E(T('wm_zoom_fit'))}">&#9633;</button><button class="b" data-a="wmfocus" title="${E(T('wm_focus'))}">&#9678;</button><button class="b ${WM.lvTint ? 'act' : ''}" data-a="wmtint" title="${E(T('wm_levels'))}">Lv</button></div>`;
    return { title: T('worldmap'), html: `<div class="wmwrap"><div class="wmcv" id="wmslot">${ctl}</div><div class="wmside">${infoCard(id)}<div class="dim sm">${T('wm_hint')}</div><div class="dim sm">${T('wm_zones')}</div><div class="wmlist">${list}</div></div></div>` };
  } catch (e) { warn('panel', e && e.message); return oldPanel ? oldPanel() : { title: T('worldmap'), html: '' }; }
};
function mount() { const w = $('win'), slot = w && w.querySelector('#wmslot'); if (!slot) return; slot.insertBefore(cv, slot.firstChild); cv.width = 0; startLoop(); }
if (UI && !UI._wmWrapped) { UI._wmWrapped = true; const r0 = UI.render; UI.render = function () { const out = r0.apply(this, arguments); try { if (UI.modal === 'worldmap') mount(); } catch (e) { warn('mount', e && e.message); } return out; }; }
acts.wmsel = d => { WM.sel = d.z; UI.st.wm = d.z; UI.render(); };
acts.wmzoom = d => { const v = +d.v; if (!v) fitView(); else zoomAt(v > 0 ? 1.35 : 1 / 1.35, cv.width / 2, cv.height / 2); };
acts.wmfocus = () => { const i = L && L.idx[hereZone()]; if (i == null) return; V.x = L.px[i]; V.y = L.py[i]; V.s = Math.max(V.s, fitS() * 2.2); V.fit = false; clampView(); };
acts.wmtint = () => { WM.lvTint = !WM.lvTint; try { SB.ls.set('sb_wm', { tint: !!WM.lvTint, mode: !!WM.mode }); } catch (e) { } UI.render(); };
acts.wmtrack = d => { WM.setTrack(d.z); UI.render(); };
acts.wmuntrack = () => { WM.setTrack(null); UI.render(); };

/* ================================================================ MINIMAP: level-tinted mode */
/* level at a world position (px) of the current map: prefers SB.Game.levelAt (LEVELS agent), else distance-from-centre estimate */
let extOK = null;
function fallbackLevelAt(zid, wx, wy, m) {
  const z = D.ZONES[zid], lv = z && z.lv; if (!lv) return 1; m = m || (G.zone === zid ? G.map : null); const w = m ? m.w : (z.w || 100), h = m ? m.h : (z.h || 76);
  const cx = w * TS / 2, cy = h * TS / 2, md = Math.hypot(cx, cy) * 0.92, t = clamp(Math.hypot(wx - cx, wy - cy) / md, 0, 1); return lv[0] + (lv[1] - lv[0]) * t;
}
function levelAt(zid, wx, wy, m) {
  if (extOK !== false && SB.Game && typeof SB.Game.levelAt === 'function') {
    try { if (extOK === null || extOK === 0) { const z = D.ZONES[zid], w = ((m && m.w) || (z && z.w) || 100) * TS, h = ((m && m.h) || (z && z.h) || 76) * TS, a = SB.Game.levelAt(zid, w / 2, h / 2), b = SB.Game.levelAt(zid, 4, 4); if (Number.isFinite(a) && Number.isFinite(b)) { extOK = Math.abs(a - b) > 0.01 || !z || !z.lv || z.lv[0] === z.lv[1] ? true : 0; if (extOK === 0) return fallbackLevelAt(zid, wx, wy, m); } else extOK = false; }
      const v = SB.Game.levelAt(zid, wx, wy); if (Number.isFinite(v)) return v; } catch (e) { extOK = false; }
  }
  return fallbackLevelAt(zid, wx, wy, m);
}
WM.levelAt = levelAt;

const MM = { W: 288, H: 192, w0: 144, h0: 96, key: '', btn: null, leg: null, last: '' };
function buildMiniLv(m) {
  const zid = G.zone, Z = D.ZONES[zid] || {}, field = Z.kind === 'field' && Z.lv, lo = field ? Z.lv[0] : 0, hi = field ? Z.lv[1] : 0;
  const o = document.createElement('canvas'); o.width = m.w; o.height = m.h; const ox = o.getContext('2d'), P = UI.miniPalette(m);
  const nb = field ? Math.max(1, Math.min(8, Math.round(hi - lo + 1))) : 0, bcol = [];
  for (let b = 0; b < nb; b++) bcol.push(ramp((b + .5) / nb));
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const i = ty * m.w + tx, v = m.t[i]; let col;
    if (v === 1) col = P.wl; else if (v === 3) col = P.dr; else if (v === 2) col = P.hz; else { const r = m.ground ? ({ 1: 1, 2: 3, 3: 3, 4: 1 }[m.ground[i]] || 0) : m.road ? m.road[i] : 0; col = r === 3 ? P.pl : r ? P.rd : P.fl; }
    ox.fillStyle = col; ox.fillRect(tx, ty, 1, 1);
    if (nb && v !== 3) { const lv = levelAt(zid, (tx + .5) * TS, (ty + .5) * TS, m), b = clamp(Math.floor((lv - lo) / (hi - lo + 1) * nb), 0, nb - 1), c = bcol[b]; ox.fillStyle = 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (v === 1 ? .3 : v === 2 ? .34 : .58) + ')'; ox.fillRect(tx, ty, 1, 1); }
  }
  if (m.blds) { ox.fillStyle = '#8a6a48'; for (const b of m.blds) ox.fillRect(b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1); }
  m.miniLv = o; m._mtl = m.t; m._mlz = zid; return o;
}
/* local low->high ramp inside one map (so even a 1-10 band reads as rings); the world map uses the global gradient */
const RAMP = ['#3cb4d8', '#58c858', '#e8e048', '#f09030', '#d83a30'].map(hexRGB);
function ramp(t) { t = clamp(t, 0, .9999) * (RAMP.length - 1); const i = Math.floor(t); return mix(RAMP[i], RAMP[i + 1], t - i); }
const clipName = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
function mmText(x, str, px, py, size, col, align) { x.font = 'bold ' + size + 'px ' + FONT; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.lineWidth = 3; x.strokeStyle = 'rgba(0,0,0,.9)'; x.lineJoin = 'round'; x.strokeText(str, px, py); x.fillStyle = col; x.fillText(str, px, py); }
function drawMiniLv() {
  const cv = $('mini'), x = cv.getContext('2d'), m = G.map, p = G.p; if (!m || !p || !SB.settings.mini) return;
  if (cv.width !== MM.W) { cv.width = MM.W; cv.height = MM.H; }
  if (!m.miniLv || m.t !== m._mtl || m._mlz !== G.zone) buildMiniLv(m);
  const vw = 72, vh = 48, k = cv.width / vw, kk = k / 2; x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
  const px = p.x / TS, py = p.y / TS, sx = clamp(px - vw / 2, 0, Math.max(0, m.w - vw)), sy = clamp(py - vh / 2, 0, Math.max(0, m.h - vh)), sw = Math.min(vw, m.w - sx), sh = Math.min(vh, m.h - sy);
  x.imageSmoothingEnabled = false; x.drawImage(m.miniLv, sx, sy, sw, sh, 0, 0, sw * k, sh * k);
  const W = cv.width, H = cv.height, tx = wx => (wx / TS - sx) * k, ty = wy => (wy / TS - sy) * k;
  const dot = (wx, wy, col, s) => { const dx = tx(wx), dy = ty(wy); if (dx < 0 || dy < 0 || dx > W || dy > H) return; s *= kk; x.fillStyle = col; x.fillRect(Math.round(dx - s / 2), Math.round(dy - s / 2), Math.round(s), Math.round(s)); };
  for (const n of m.npcs) if (!n.dummy) dot((n.x + 0.5) * TS, (n.y + 0.5) * TS, '#fd5', 3);
  const ents = G.ents; for (let i = 0; i < ents.length; i++) { const e = ents[i]; if (e.dead) continue; const kd = e.kind; if (kd === 'enemy') dot(e.x, e.y, e.elite ? '#f80' : '#f44', e.elite ? 4 : 2); else if (kd === 'boss') dot(e.x, e.y, '#f80', 6); else if (kd === 'merc') dot(e.x, e.y, '#5f5', 2); else if (kd === 'bot') { if (e.team === 1) dot(e.x, e.y, '#f44', 3); else { dot(e.x, e.y, '#000', 4); dot(e.x, e.y, '#6cf', 3); } } }
  // portals: arrows + destination labels
  const trk = WM.nextGate(), t = performance.now() / 1000;
  for (const pt of m.portals) {
    if (pt.hidden) continue; let wx = pt.x, wy = pt.y, X = tx(wx), Y = ty(wy), off = X < 6 || Y < 6 || X > W - 6 || Y > H - 6;
    const isInst = pt.kind === 'inst', isEdge = pt.kind === 'edge', col = isInst ? '#ff9d2e' : isEdge ? '#6cf' : '#a6f', isTrk = trk && trk.portal === pt;
    let dz = isEdge && pt.to && D.ZONES[pt.to] ? D.ZONES[pt.to] : null, lab = dz ? clipName(N(dz.name), 11) : (pt.name ? clipName(N(pt.name), 11) : ''), lvl = dz && dz.lv ? T('mm_lv', { a: dz.lv[0], b: dz.lv[1] }) : '';
    const dc = dz && dz.lv ? lvColor((dz.lv[0] + dz.lv[1]) / 2) : col;
    let ax = X, ay = Y, ang = 0;
    if (off) { ax = clamp(X, 9, W - 9); ay = clamp(Y, 9, H - 9); ang = Math.atan2(Y - H / 2, X - W / 2); ax = clamp(ax, 14, W - 14); ay = clamp(ay, 14, H - 14); }
    if (isTrk) { x.strokeStyle = '#58e0ff'; x.lineWidth = 2; x.beginPath(); x.arc(ax, ay, 9 + Math.sin(t * 6) * 2, 0, 6.283); x.stroke(); }
    x.fillStyle = '#000'; if (off) { x.save(); x.translate(ax, ay); x.rotate(ang); x.beginPath(); x.moveTo(8, 0); x.lineTo(-5, -6); x.lineTo(-2, 0); x.lineTo(-5, 6); x.closePath(); x.fill(); x.fillStyle = dc; x.beginPath(); x.moveTo(6, 0); x.lineTo(-3, -4); x.lineTo(-1, 0); x.lineTo(-3, 4); x.closePath(); x.fill(); x.restore(); }
    else { x.beginPath(); x.moveTo(ax, ay - 7); x.lineTo(ax + 7, ay); x.lineTo(ax, ay + 7); x.lineTo(ax - 7, ay); x.fill(); x.fillStyle = isInst ? col : dc; x.beginPath(); x.moveTo(ax, ay - 5.5); x.lineTo(ax + 5.5, ay); x.lineTo(ax, ay + 5.5); x.lineTo(ax - 5.5, ay); x.fill(); }
    if (lab) { let ly = off ? (ay < H / 2 ? ay + 13 : ay - 13) : (ay < 30 ? ay + 14 : ay - 12); const lx = clamp(ax, 28, W - 28); if (!off && lvl) ly = ay < 34 ? ay + 13 : ay - 17; mmText(x, lab, lx, ly, 10, '#fff', 'center'); if (lvl) mmText(x, lvl, lx, ly + (ay < 34 && !off || (off && ay < H / 2) ? 11 : 11), 9, lvColor(dz && dz.lv ? (dz.lv[0] + dz.lv[1]) / 2 : 1), 'center'); }
  }
  dot(p.x, p.y, '#000', 5); dot(p.x, p.y, '#fff', 3);
}
function updateLegend() {
  const leg = MM.leg; if (!leg) return; const Z = D.ZONES[G.zone] || {}, tr = WM.track, key = [WM.mode ? 1 : 0, G.zone, SB.settings.lang, tr || '', tr ? (WM.nextGate() || {}).zone : '', G.c ? G.c.id : ''].join('|');
  if (key === MM.key) return; MM.key = key; leg.style.display = WM.mode ? 'block' : 'none'; if (!WM.mode) return;
  const field = Z.kind === 'field' && Z.lv; let h = '';
  if (field) { const lo = Z.lv[0], hi = Z.lv[1], n = 8, st = []; for (let i = 0; i <= n; i++) st.push(rgbCss(ramp(i / n)) + ' ' + Math.round(i / n * 100) + '%'); h += `<div class="mmbar" style="background:linear-gradient(90deg,${st.join(',')})"></div><div class="mmrow"><span>${T('mm_center')} Lv ${lo}</span><span>${T('mm_edge')} Lv ${hi}</span></div>`; }
  else h += `<div class="mmrow"><span>${T('mm_safe')}${Z.lv && Z.kind !== 'town' && G.zone !== 'town' ? ' · ' + T('mm_lv', { a: Z.lv[0], b: Z.lv[1] }) : ''}</span></div>`;
  const ng = tr ? WM.nextGate() : null; if (ng) h += ng.arrived ? `<div class="mmtrk">${T('wm_arrived', { z: E(N(D.ZONES[ng.target].name)) })}</div>` : `<div class="mmtrk">&#9654; ${T('wm_next', { z: E(N(D.ZONES[ng.zone].name)) })} <span class="dim">(${E(N(D.ZONES[ng.target].name))})</span></div>`;
  leg.innerHTML = h;
}
WM.setMode = function (on) {
  WM.mode = !!on; try { SB.ls.set('sb_wm', { tint: !!WM.lvTint, mode: WM.mode }); } catch (e) { }
  const cv = $('mini'); if (cv && !WM.mode && cv.width !== MM.w0) { cv.width = MM.w0; cv.height = MM.h0; }
  if (MM.btn) MM.btn.classList.toggle('on', WM.mode); MM.key = ''; updateLegend();
};
const drawMini0 = UI.drawMini;
UI.drawMini = function () {
  if (WM.mode && G.map && G.p) {
    try { drawMiniLv(); updateLegend(); if (WM.track && G.zone === WM.track) { const ng = WM.nextGate(); if (ng && ng.arrived) { UI.toast(T('wm_arrived', { z: N(D.ZONES[WM.track].name) }), '#58e0ff'); WM.setTrack(null); MM.key = ''; } } return; }
    catch (e) { warn('minimap', e && e.message); WM.mode = false; WM.setMode(false); }
  }
  const cv = $('mini'); if (cv && cv.width !== MM.w0) { cv.width = MM.w0; cv.height = MM.h0; }
  updateLegend(); return drawMini0.apply(this, arguments);
};
(function initMiniUI() {
  try { const st = SB.ls.get('sb_wm', null); if (st) { WM.mode = !!st.mode; WM.lvTint = !!st.tint; } } catch (e) { }
  const box = $('minibox'); if (!box) return; box.style.position = 'relative';
  const b = document.createElement('button'); b.id = 'mmlv'; b.type = 'button'; b.textContent = 'Lv'; b.title = T('mm_mode_tip'); b.setAttribute('data-kbskip', '1'); b.tabIndex = -1;
  b.style.cssText = 'position:absolute;left:.35em;top:1.55em;z-index:3;font:700 .7em/1 sans-serif;padding:.2em .35em;background:#1c130b;color:#cdb98e;border:1px solid #7a6446;cursor:pointer;opacity:.85';
  b.addEventListener('click', e => { e.stopPropagation(); WM.setMode(!WM.mode); b.blur(); });
  box.appendChild(b); MM.btn = b; const leg = document.createElement('div'); leg.id = 'mmleg'; leg.style.display = 'none'; const gr = $('goldrow'); box.insertBefore(leg, gr || null); MM.leg = leg;
  const css = document.createElement('style'); css.textContent = '#mmlv.on{background:#6a4a1c;color:#ffe9b0;border-color:#ffd23f}#mmleg{font-size:.62em;line-height:1.25;color:#cdb98e;text-align:left;padding:.2em .1em 0}#mmleg .mmbar{height:.55em;border:1px solid #000}#mmleg .mmrow{display:flex;justify-content:space-between;gap:.4em}#mmleg .mmtrk{color:#58e0ff;margin-top:.15em}#mmleg .dim{opacity:.7}'; document.head.appendChild(css);
  b.classList.toggle('on', WM.mode);
  document.addEventListener('keydown', e => {
    if (e.code !== 'KeyL' || e.ctrlKey || e.metaKey || e.altKey || G.state !== 'play' || (UI && UI.modal)) return; const tg = e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return; if (SB.GM && SB.GM.chatOpen) return;
    WM.setMode(!WM.mode); e.preventDefault();
  });
})();
/*END*/
})();
