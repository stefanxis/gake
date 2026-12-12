/* SINBOUND world: map generation (town, field maps, instances), tile baking, pixel-art sprite drawing */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U;
const TS = SB.TS = 16;
const TH = {
  town: { f: ['#4a4338', '#51493c', '#463f34'], w: ['#2a241f', '#3a322a'], hz: ['#7a3a2a', '#a04a30'] },
  ash: { f: ['#3b2f2a', '#40332d', '#372b26'], w: ['#1d1614', '#2e231f'], hz: ['#c0390f', '#ff7a1a'] },
  ruin: { f: ['#2d3340', '#323947', '#2a303c'], w: ['#14171f', '#252b38'], hz: ['#2f6b2f', '#4ea34e'] },
  keep: { f: ['#3a2020', '#432626', '#361c1c'], w: ['#150a0a', '#2e1616'], hz: ['#c0390f', '#ff7a1a'] },
  lair: { f: ['#3d3a2a', '#454130', '#393626'], w: ['#1b1a12', '#302e20'], hz: ['#c9a227', '#ffe066'] },
  arena: { f: ['#40382f', '#473e34', '#3c342b'], w: ['#201b16', '#352d24'], hz: ['#880000', '#cc3333'] }
};
const thFlat = th => { if (TH[th]) return TH[th]; const i = D.THEME_INFO && D.THEME_INFO[th]; return i ? (TH[th] = { f: [i.f, i.f, i.f], w: [i.w, i.w], hz: [i.hz, i.hz] }) : TH.ash; };
const hash = (x, y) => { let h = (x * 73856093) ^ (y * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const strHash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, f = t => t * t * (3 - 2 * t), o = s * 131; const a = hash(xi + o, yi), b = hash(xi + 1 + o, yi), c = hash(xi + o, yi + 1), d = hash(xi + 1 + o, yi + 1), u = f(xf), v = f(yf); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };

SB.tileAt = (m, px, py) => { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return 1; return m.t[ty * m.w + tx]; };
SB.solidAt = (m, px, py) => { const v = SB.tileAt(m, px, py); return v === 1 || v === 3; };

/* wall mode: 'wall' = real dungeon wall tiles (caves, canyons, buildings); 'deco' = open-air maps where walls are trees / rocks standing on floor */
const WALLMODE = { rooms: 1, cavern: 1, canyon: 1, ridge: 1, mansion: 1, factory: 1, sky: 1, temple: 1, rift: 1, maw: 1, colonnade: 1, ledge: 1 };
D.GEN_WALLMODE = WALLMODE;
const WALK = v => v === 0 || v === 4;

/* ======================== generator toolkit ======================== */
function kit(zid, Z, o) {
  const w = o.w || Z.w, h = o.h || Z.h, rng = SB.makeRng(o.seed || 12345);
  const m = { id: zid, w, h, t: new Uint8Array(w * h), theme: o.theme || Z.theme, spawns: [], npcs: [], portals: [], doors: [], blds: [], chests: [], pw: w * TS, ph: h * TS, road: new Uint8Array(w * h), labels: [], props: [], mode: WALLMODE[Z.gen] ? 'wall' : 'deco' };
  m.opt = Z.opt || {};
  const k = { m, w, h, rng, Z, seed: o.seed || 12345 };
  k.rr = (a, b) => a + Math.floor(rng() * (b - a + 1));
  k.set = (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) m.t[y * w + x] = v; };
  k.get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 1 : m.t[y * w + x];
  k.fill = v => m.t.fill(v);
  k.rect = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) k.set(x, y, v); };
  k.border = n => { for (let i = 0; i < n; i++) { k.rect(0, i, w - 1, i, 1); k.rect(0, h - 1 - i, w - 1, h - 1 - i, 1); k.rect(i, 0, i, h - 1, 1); k.rect(w - 1 - i, 0, w - 1 - i, h - 1, 1); } };
  k.disc = (cx, cy, r, v, p) => { const r2 = r * r; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r2 && (p == null || rng() < p)) k.set(x, y, v); };
  k.blob = (cx, cy, r, v, p) => k.disc(cx, cy, r, v, p == null ? 0.9 : p);
  k.lake = (cx, cy, rx, ry, v, wob) => { const s = Math.floor(rng() * 997), A = wob == null ? 0.9 : wob; for (let y = Math.floor(cy - ry * 1.6); y <= cy + ry * 1.6; y++) for (let x = Math.floor(cx - rx * 1.6); x <= cx + rx * 1.6; x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy <= 1 + (vn(x * 0.22, y * 0.22, s) - 0.5) * A) k.set(x, y, v); } };
  /* carve a floor disc; mark: 0 none, 1 dirt road, 3 plaza; hazard under it becomes a bridge (road=2) */
  k.carve = (cx, cy, r, mark) => { const r2 = r * r; for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { if (x < 0 || y < 0 || x >= w || y >= h) continue; if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r2) continue; const i = y * w + x; const was = m.t[i]; m.t[i] = 0; if (mark) m.road[i] = was === 2 ? 2 : Math.max(m.road[i], mark); } };
  /* winding path of floor between two points (wid tiles wide) */
  k.path = (x0, y0, x1, y1, wid, op) => {
    op = op || {}; const len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(2, Math.ceil(len * 1.2)), nx = -(y1 - y0) / len, ny = (x1 - x0) / len;
    const amp = op.amp != null ? op.amp : Math.min(9, len * 0.1), fr = 1 + rng() * 1.6, ph = rng() * 6.28, ph2 = rng() * 6.28, mark = op.mark == null ? 1 : op.mark;
    for (let i = 0; i <= n; i++) { const t = i / n, env = Math.sin(Math.PI * Math.min(1, t * 1.0)) ** 0.6, off = amp * env * (0.65 * Math.sin(t * fr * 3.14 + ph) + 0.35 * Math.sin(t * fr * 7.1 + ph2)); k.carve(x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off, wid / 2, mark); }
  };
  /* winding river (hazard) with n bridges (floor paths across) */
  k.river = (x0, y0, x1, y1, wid, nb, amp) => {
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(len * 1.2), nx = -(y1 - y0) / len, ny = (x1 - x0) / len, ux = (x1 - x0) / len, uy = (y1 - y0) / len, fr = 1 + rng() * 1.5, ph = rng() * 6.28, A = amp != null ? amp : Math.min(10, len * 0.12), pts = [];
    const at = t => { const off = A * Math.sin(Math.PI * t) * (0.7 * Math.sin(t * fr * 3.14 + ph) + 0.3 * Math.sin(t * fr * 6.9 + ph * 2)); return [x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off]; };
    for (let i = 0; i <= n; i++) { const p = at(i / n); k.disc(p[0], p[1], wid / 2 + (vn(i * 0.1, 3, 5) - 0.5) * 1.2, 2); pts.push(p); }
    for (let b = 0; b < nb; b++) { const t = (b + 0.5 + (rng() - 0.5) * 0.4) / nb, p = at(Math.max(0.08, Math.min(0.92, t))), L = wid / 2 + 6; k.path(p[0] - nx * L, p[1] - ny * L, p[0] + nx * L, p[1] + ny * L, 3, { amp: 0, mark: 1 }); }
    return pts;
  };
  return k;
}

/* ======================== generators (terrain only; gates / roads / spawns come from finishField) ======================== */
const GEN = {};
GEN.open = k => { // meadow / farmland: groves, ponds, hedgerows
  const { w, h, rr, rng, m } = k, farm = k.Z.opt.farm;
  for (let i = 0, n = Math.round(w * h / 850); i < n; i++) { const cx = rr(6, w - 7), cy = rr(6, h - 7), r = rr(4, 8); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y); if (d < r && rng() < 0.4 * (1 - d / r) + 0.05) k.set(cx + x, cy + y, 1); } }
  for (let i = 0, n = Math.round(w * h / 400); i < n; i++) k.blob(rr(3, w - 4), rr(3, h - 4), rr(0, 1), 1, 0.9);
  for (let i = 0, n = rr(3, 5); i < n; i++) k.lake(rr(12, w - 12), rr(10, h - 10), rr(4, 8), rr(3, 6), 2);
  if (farm) { for (let gx = 14; gx < w - 22; gx += 26) for (let gy = 10; gy < h - 16; gy += 20) { if (rng() < 0.25) continue; const pw = rr(16, 22), ph = rr(11, 15); const side = [[0, 1], [0, 2], [1, 1], [1, 2]]; for (let x = gx; x <= gx + pw; x++) { if ((x - gx) % 9 > 4 || rng() < 0.2) { k.set(x, gy, 1); } if ((x - gx) % 9 > 4 || rng() < 0.2) k.set(x, gy + ph, 1); } for (let y = gy; y <= gy + ph; y++) { if ((y - gy) % 8 > 3) { k.set(gx, y, 1); k.set(gx + pw, y, 1); } } m.props.push({ k: 'hay_bale', x: gx + rr(3, pw - 3), y: gy + rr(3, ph - 3) }); } }
};
GEN.blobs = k => { // ash plains / ruins / snowfields: blob obstacles + hazard lakes
  const { w, h, rr, rng } = k, o = k.Z.opt;
  for (let i = 0, n = Math.round(w * h / 110); i < n; i++) k.blob(rr(3, w - 4), rr(3, h - 4), rr(1, 3), 1, 0.85);
  for (let i = 0, n = rr(7, 10); i < n; i++) k.lake(rr(12, w - 8), rr(6, h - 7), rr(3, 6), rr(3, 5), 2);
  if (o.ruin) for (let i = 0, n = 20; i < n; i++) { const x = rr(8, w - 14), y = rr(6, h - 12), len = rr(6, 14), hz = rng() < 0.5; for (let j = 0; j < len; j++) { if (j % 7 === 4) continue; k.set(hz ? x + j : x, hz ? y : y + j, 1); } if (rng() < 0.5) for (let j = 0; j < 5; j++) k.set(hz ? x + len : x + j, hz ? y + j : y + len, 1); }
};
GEN.forest = k => { // dense tree walls, clearings joined by trails (jungle: + a river with bridges)
  const { w, h, rr, rng, m } = k, o = k.Z.opt, thr = k.Z.theme === 'jungle' ? 0.5 : 0.53; const s1 = rr(1, 90);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = vn(x / 6.5, y / 6.5, s1) * 0.7 + vn(x / 2.6, y / 2.6, s1 + 5) * 0.3; if (v > thr) k.set(x, y, 1); }
  const cl = []; for (let i = 0, n = rr(10, 14); i < n; i++) { const c = [rr(8, w - 9), rr(8, h - 9), rr(4, 8)]; cl.push(c); k.carve(c[0], c[1], c[2], 0); }
  cl.sort((a, b) => a[0] - b[0]); for (let i = 1; i < cl.length; i++) k.path(cl[i - 1][0], cl[i - 1][1], cl[i][0], cl[i][1], 3, { mark: 1, amp: 6 }); for (let i = 0; i < 4; i++) { const a = cl[rr(0, cl.length - 1)], b = cl[rr(0, cl.length - 1)]; k.path(a[0], a[1], b[0], b[1], 3, { mark: 1 }); }
  for (let i = 0; i < 3; i++) k.lake(rr(10, w - 10), rr(10, h - 10), rr(3, 5), rr(2, 4), 2);
  if (o.river) k.river(rr(w * 0.3, w * 0.7), 3, rr(w * 0.3, w * 0.7), h - 4, 5, 3, 14);
  if (o.ruin) for (let i = 0; i < 4; i++) { const cx = rr(14, w - 15), cy = rr(12, h - 13); k.rect(cx - 6, cy - 4, cx + 6, cy + 4, 0); for (let x = cx - 6; x <= cx + 6; x += 3) { k.set(x, cy - 4, 1); k.set(x, cy + 4, 1); } for (let y = cy - 4; y <= cy + 4; y += 3) { k.set(cx - 6, y, 1); k.set(cx + 6, y, 1); } }
};
GEN.river = k => { // coast: sandy shore, sea to the south with a pier, two rivers with bridges, rock and palm clumps
  const { w, h, rr, rng, m } = k, s = rr(1, 80), shore = x => Math.round(h * 0.76 + 4 * Math.sin(x / 9 + s) + (vn(x / 7, 2, s) - 0.5) * 7);
  for (let x = 0; x < w; x++) for (let y = shore(x); y < h; y++) k.set(x, y, 2);
  for (let i = 0, n = Math.round(w * h / 300); i < n; i++) { const x = rr(3, w - 4), y = rr(3, shore(x) - 5); k.blob(x, y, rr(0, 2), 1, 0.9); }
  for (let i = 0; i < 3; i++) { const x = rr(12, w - 12), y = rr(6, shore(rr(12, w - 12)) - 8); k.lake(x, y, rr(3, 6), rr(2, 4), 2); }
  const x1 = rr(Math.round(w * 0.2), Math.round(w * 0.4)), x2 = rr(Math.round(w * 0.6), Math.round(w * 0.8));
  k.river(x1, 3, x1 + rr(-8, 8), shore(x1) + 2, 5, 3, 8); k.river(x2, 3, x2 + rr(-8, 8), shore(x2) + 2, 4, 3, 8);
  const px = rr(Math.round(w * 0.4), Math.round(w * 0.6)); k.path(px, shore(px) - 6, px, Math.min(h - 6, shore(px) + 12), 3, { amp: 0, mark: 1 });
  m.pier = { x: px, y: shore(px) + 10 };
};
GEN.islands = k => { // swamp / marsh: hazard everywhere except islands joined by causeways
  const { w, h, rr, rng } = k, dense = k.Z.opt.dense; k.fill(2);
  const isl = [], n = Math.round(w * h / (dense ? 300 : 400));
  for (let t = 0; t < n * 14 && isl.length < n; t++) { const r = dense ? rr(4, 7) : rr(5, 10), x = rr(r + 5, w - r - 5), y = rr(r + 5, h - r - 5); if (isl.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 3)) continue; isl.push([x, y, r]); k.lake(x, y, r * 1.1, r * 0.85, 0, 0.8); for (let i = 0, c = rr(1, 3); i < c; i++) k.blob(x + rr(-r + 2, r - 2), y + rr(-r + 2, r - 2), rr(0, 1), 1, 0.9); }
  const done = [isl[0]], rest = isl.slice(1);
  while (rest.length) { let best = null; for (const a of done) for (const b of rest) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!best || d < best.d) best = { a, b, d }; } k.path(best.a[0], best.a[1], best.b[0], best.b[1], 3, { mark: 1, amp: 3 }); done.push(best.b); rest.splice(rest.indexOf(best.b), 1); }
  for (let i = 0; i < Math.min(5, isl.length); i++) { const a = isl[rr(0, isl.length - 1)], b = isl[rr(0, isl.length - 1)]; if (a !== b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 38) k.path(a[0], a[1], b[0], b[1], 3, { mark: 1, amp: 3 }); }
  k.m.isl = isl; k.hub = { x: isl[0][0], y: isl[0][1] };
};
function bsp(k, x0, y0, x1, y1, minW, minH, out, depth) {
  const w = x1 - x0, h = y1 - y0, { rr, rng } = k;
  if (depth > 5 || (w < minW * 2 + 2 && h < minH * 2 + 2) || (depth > 1 && rng() < 0.18)) { out.push({ x0, y0, x1, y1 }); return; }
  const horiz = w < minW * 2 + 2 ? true : h < minH * 2 + 2 ? false : (w / h > 1.25 ? false : w / h < 0.8 ? true : rng() < 0.5);
  if (horiz) { const c = rr(y0 + minH, y1 - minH); bsp(k, x0, y0, x1, c, minW, minH, out, depth + 1); bsp(k, x0, c, x1, y1, minW, minH, out, depth + 1); } else { const c = rr(x0 + minW, x1 - minW); bsp(k, x0, y0, c, y1, minW, minH, out, depth + 1); bsp(k, c, y0, x1, y1, minW, minH, out, depth + 1); }
}
GEN.rooms = (k, flood) => { // mines / crystal caverns / temples: BSP rooms joined by wide corridors
  const { w, h, rr, rng, m } = k, o = k.Z.opt; k.fill(1); const leaves = []; bsp(k, 3, 3, w - 3, h - 3, 20, 15, leaves, 0);
  const rooms = []; for (const L of leaves) { const rw = rr(11, Math.max(11, L.x1 - L.x0 - 4)), rh = rr(9, Math.max(9, L.y1 - L.y0 - 4)), rx = rr(L.x0 + 2, Math.max(L.x0 + 2, L.x1 - rw - 2)), ry = rr(L.y0 + 2, Math.max(L.y0 + 2, L.y1 - rh - 2)); const R = { x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) }; rooms.push(R); k.rect(rx, ry, rx + rw - 1, ry + rh - 1, 0); }
  const cor = (a, b) => { const x0 = a.cx, y0 = a.cy, x1 = b.cx, y1 = b.cy; if (rng() < 0.5) { k.rect(Math.min(x0, x1) - 1, y0 - 1, Math.max(x0, x1) + 1, y0 + 1, 0); k.rect(x1 - 1, Math.min(y0, y1) - 1, x1 + 1, Math.max(y0, y1) + 1, 0); } else { k.rect(x0 - 1, Math.min(y0, y1) - 1, x0 + 1, Math.max(y0, y1) + 1, 0); k.rect(Math.min(x0, x1) - 1, y1 - 1, Math.max(x0, x1) + 1, y1 + 1, 0); } };
  const done = [rooms[0]], rest = rooms.slice(1); while (rest.length) { let best = null; for (const a of done) for (const b of rest) { const d = Math.abs(a.cx - b.cx) + Math.abs(a.cy - b.cy); if (!best || d < best.d) best = { a, b, d }; } cor(best.a, best.b); done.push(best.b); rest.splice(rest.indexOf(best.b), 1); }
  for (let i = 0; i < Math.ceil(rooms.length / 3); i++) { const a = rooms[rr(0, rooms.length - 1)], b = rooms[rr(0, rooms.length - 1)]; if (a !== b) cor(a, b); }
  const big = rooms.slice().sort((a, b) => b.w * b.h - a.w * a.h); k.hub = { x: big[0].cx, y: big[0].cy };
  for (const R of rooms) { if (R.w >= 13 && R.h >= 10 && rng() < (flood ? 0.9 : o.deep ? 0.6 : 0.4)) { const px = R.cx, py = R.cy, rx = (R.w >> 1) - 3, ry = (R.h >> 1) - 3; k.lake(px, py, rx, ry, 2, 0.4); const cw = flood ? 2 : 0; if (flood) { k.rect(px - 1, R.y, px + 1, R.y + R.h - 1, 0); k.rect(R.x, py - 1, R.x + R.w - 1, py + 1, 0); } for (const q of [[R.x + 1, R.y + 1], [R.x + R.w - 3, R.y + 1], [R.x + 1, R.y + R.h - 3], [R.x + R.w - 3, R.y + R.h - 3]]) if (rng() < 0.6) k.rect(q[0], q[1], q[0] + 1, q[1] + 1, 1); } }
  m.rooms = rooms;
};
GEN.temple = k => GEN.rooms(k, true);
GEN.cavern = k => { // cellular caves with open chambers and hazard pools
  const { w, h, rr, rng } = k, deep = k.Z.opt.deep; let a = new Uint8Array(w * h);
  for (let i = 0; i < a.length; i++) a[i] = rng() < (deep ? 0.47 : 0.44) ? 1 : 0;
  for (let it = 0; it < 5; it++) { const b = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; c += (X < 0 || Y < 0 || X >= w || Y >= h) ? 1 : a[Y * w + X]; } b[y * w + x] = c >= 5 ? 1 : 0; } a = b; }
  k.m.t.set(a);
  for (let i = 0, n = rr(8, 10); i < n; i++) k.carve(rr(12, w - 12), rr(10, h - 10), rr(5, 8), 0);
  for (let i = 0, n = rr(5, 8); i < n; i++) { const x = rr(10, w - 10), y = rr(8, h - 8); if (k.get(x, y) === 0) k.lake(x, y, rr(2, 4), rr(2, 3), 2, 0.5); }
};
GEN.canyon = k => { // long ridges: stacked winding valleys joined by passes, a hazard stream with bridges
  const { w, h, rr, rng, m } = k, bone = k.Z.opt.bone; k.fill(1);
  const bands = Math.max(3, Math.round(h / 20)), ys = []; for (let b = 0; b < bands; b++) ys.push(Math.round(8 + (h - 16) * (b + 0.5) / bands));
  const ph = rng() * 6.28, hw = 5; const yc = (x, b) => ys[b] + 3.5 * Math.sin(x / 11 + ph + b) + 2 * Math.sin(x / 4.7 + b * 2);
  for (let b = 0; b < bands; b++) { for (let x = 3; x < w - 3; x++) { const c = yc(x, b), hh = hw + 2 * Math.sin(x / 8 + b * 3); for (let y = Math.floor(c - hh); y <= c + hh; y++) k.set(x, y, 0); } }
  for (let b = 0; b < bands; b++) { if (rng() < 0.7) { for (let x = 4; x < w - 4; x++) k.disc(x, yc(x, b), 1.6, 2); for (let x = 10 + rr(0, 8); x < w - 8; x += 22 + rr(0, 8)) k.rect(x - 2, Math.round(yc(x, b)) - 4, x + 2, Math.round(yc(x, b)) + 4, 0); } for (let i = 0, n = rr(3, 6); i < n; i++) { const x = rr(8, w - 9); k.blob(x, yc(x, b) + rr(-3, 3), rr(1, 2), 1, 0.9); } }
  for (let b = 0; b + 1 < bands; b++) for (let i = 0, n = rr(2, 3); i < n; i++) { const x = rr(14, w - 15); k.rect(x - 3, Math.round(yc(x, b)), x + 3, Math.round(yc(x, b + 1)), 0); }
  k.hub = { x: Math.round(w / 2), y: Math.round(yc(w / 2, Math.floor(bands / 2))) };
  for (let i = 0; i < 5; i++) k.lake(rr(10, w - 10), rr(6, h - 6), rr(2, 3), rr(2, 3), 1, 0.5);
};
GEN.ridge = k => { // snowy pass: wide winding valley with side bowls and ponds
  const { w, h, rr, rng } = k; k.fill(1); const y0 = Math.round(h * 0.5);
  k.path(4, y0, w - 5, y0 + rr(-6, 6), 15, { mark: 0, amp: 14 }); for (let i = 0; i < 6; i++) { const x = rr(12, w - 12), up = i % 2 ? 1 : -1; k.path(x, y0, x + rr(-6, 6), Math.max(8, Math.min(h - 8, y0 + up * rr(18, 30))), 11, { mark: 0, amp: 5 }); k.carve(x, y0 + up * 26, rr(7, 10), 0); }
  for (let i = 0; i < 18; i++) { const x = rr(10, w - 10), y = rr(8, h - 8); if (k.get(x, y) === 0) k.blob(x, y, rr(1, 2), 1, 0.9); }
  for (let i = 0; i < 4; i++) { const x = rr(14, w - 14), y = rr(10, h - 10); if (k.get(x, y) === 0 && k.get(x + 4, y) === 0 && k.get(x - 4, y) === 0) k.lake(x, y, 3, 2, 2, 0.4); }
};
GEN.dunes = k => { // desert: sandstone mesas, an oasis, quicksand pockets, sandstone ridges
  const { w, h, rr, rng } = k;
  for (let i = 0, n = rr(14, 20); i < n; i++) k.blob(rr(5, w - 6), rr(5, h - 6), rr(2, 4), 1, 0.9);
  for (let i = 0, n = 5; i < n; i++) { const x = rr(10, w - 20), y = rr(8, h - 8), len = rr(14, 26), up = rng() < 0.5; for (let j = 0; j < len; j++) { if (j % 9 >= 6) continue; k.set(x + j, y + Math.round(Math.sin(j / 4) * 2) + (up ? 0 : 0), 1); k.set(x + j, y + Math.round(Math.sin(j / 4) * 2) + 1, 1); } }
  k.lake(rr(w * 0.35, w * 0.65), rr(h * 0.3, h * 0.7), 7, 4, 2, 0.5);
  for (let i = 0, n = rr(4, 6); i < n; i++) k.lake(rr(10, w - 10), rr(8, h - 8), rr(3, 5), rr(3, 4), 2, 0.7);
  for (let i = 0; i < 4; i++) { const cx = rr(14, w - 15), cy = rr(10, h - 11); for (let j = 0; j < 5; j++) { k.set(cx + j * 2, cy, 1); k.set(cx + j * 2, cy + 5, 1); } }
};
GEN.graves = k => { // fenced plots, a crypt, dead trees, fog pools
  const { w, h, rr, rng, m } = k, crypt = k.Z.opt.crypt;
  for (let i = 0, n = Math.round(w * h / 320); i < n; i++) k.blob(rr(3, w - 4), rr(3, h - 4), rr(0, 1), 1, 0.9);
  for (let gx = 8; gx < w - 26; gx += 24) for (let gy = 8; gy < h - 20; gy += 20) { if (rng() < 0.3) continue; const pw = rr(13, 18), ph = rr(9, 13); k.rect(gx - 1, gy - 1, gx + pw + 1, gy + ph + 1, 0); for (let x = gx; x <= gx + pw; x++) { k.set(x, gy, 1); k.set(x, gy + ph, 1); } for (let y = gy; y <= gy + ph; y++) { k.set(gx, y, 1); k.set(gx + pw, y, 1); } const gp = [[gx + (pw >> 1) - 2, gy], [gx + (pw >> 1) - 2, gy + ph], [gx, gy + (ph >> 1) - 2], [gx + pw, gy + (ph >> 1) - 2]]; for (let g = 0; g < 2; g++) { const q = gp[(g * 2 + rr(0, 1)) % 4]; if (q[1] === gy || q[1] === gy + ph) k.rect(q[0], q[1], q[0] + 3, q[1], 0); else k.rect(q[0], q[1], q[0], q[1] + 3, 0); } for (let y = gy + 2; y < gy + ph - 1; y += 3) for (let x = gx + 2; x < gx + pw - 1; x += 3) if (rng() < 0.7) m.props.push({ k: 'grave', x, y }); }
  const cx = Math.round(w / 2 + rr(-8, 8)), cy = Math.round(h / 2 + rr(-6, 6)), cw = crypt ? 22 : 16, ch = crypt ? 14 : 10; k.rect(cx - cw / 2 - 1, cy - ch / 2 - 1, cx + cw / 2 + 1, cy + ch / 2 + 1, 0); for (let x = cx - cw / 2; x <= cx + cw / 2; x++) { k.set(x, cy - ch / 2, 1); k.set(x, cy + ch / 2, 1); } for (let y = cy - ch / 2; y <= cy + ch / 2; y++) { k.set(cx - cw / 2, y, 1); k.set(cx + cw / 2, y, 1); } k.rect(cx - 2, cy + ch / 2, cx + 1, cy + ch / 2, 0); if (crypt) { k.rect(cx - 1, cy - ch / 2, cx, cy + ch / 2 - 4, 1); k.rect(cx - 1, cy - 2, cx, cy + 1, 0); }
  k.hub = { x: cx, y: cy + ch / 2 + 4 };
  for (let i = 0, n = rr(3, 5); i < n; i++) k.lake(rr(10, w - 10), rr(8, h - 8), rr(3, 5), rr(2, 4), 2, 0.7);
};
GEN.mansion = k => { // garden, hedges, central manor with rooms and doorways
  const { w, h, rr, rng, m } = k; k.fill(0);
  for (let i = 0, n = Math.round(w * h / 300); i < n; i++) k.blob(rr(3, w - 4), rr(3, h - 4), rr(1, 2), 1, 0.85);
  const mw = 46, mh = 30, mx = Math.round((w - mw) / 2), my = Math.round(h / 2 - mh / 2 - 4);
  k.rect(mx - 3, my - 3, mx + mw + 3, my + mh + 3, 0); k.rect(mx, my, mx + mw, my + mh, 1); k.rect(mx + 2, my + 2, mx + mw - 2, my + mh - 2, 0);
  const cols = [mx + 2, mx + 17, mx + 30, mx + mw - 2], rows = [my + 2, my + 15, my + mh - 2];
  for (const x of [cols[1], cols[2]]) for (let y = my + 2; y <= my + mh - 2; y++) k.set(x, y, 1); for (const y of [rows[1]]) for (let x = mx + 2; x <= mx + mw - 2; x++) k.set(x, y, 1);
  for (const x of [cols[1], cols[2]]) { k.rect(x, my + 6, x, my + 9, 0); k.rect(x, my + 20, x, my + 23, 0); } for (let i = 0; i < 3; i++) { const x = [mx + 8, mx + 23, mx + 38][i]; k.rect(x, rows[1], x + 3, rows[1], 0); }
  for (const x of [mx + 8, mx + 22, mx + 37]) k.rect(x, my + mh - 2, x + 3, my + mh, 0); k.rect(mx + 22, my, mx + 25, my + 2, 0);
  for (let i = 0; i < 6; i++) k.rect(mx + 5 + i * 7, my + 6, mx + 5 + i * 7 + 1, my + 7, 1);
  k.lake(mx - 12, my + mh + 6, 5, 3, 2, 0.5); k.lake(mx + mw + 12, my - 4, 5, 3, 2, 0.5);
  k.hub = { x: mx + mw / 2, y: my + mh + 6 }; m.manor = { x0: mx, y0: my, x1: mx + mw, y1: my + mh };
};
GEN.factory = k => { // lattice of machine halls joined by wide corridors, oil / lava pits with walkways
  const { w, h, rr, rng, m } = k, deep = k.Z.opt.deep; k.fill(1);
  const cw = 28, ch = 22, cx0 = 4, cy0 = 4, nx = Math.floor((w - 8) / cw), ny = Math.floor((h - 8) / ch), rooms = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = cx0 + i * cw + 3, y = cy0 + j * ch + 3, rw = cw - 8, rh = ch - 7; k.rect(x, y, x + rw - 1, y + rh - 1, 0); rooms.push({ x, y, w: rw, h: rh, cx: x + (rw >> 1), cy: y + (rh >> 1), i, j }); }
  const at = (i, j) => rooms.find(r => r.i === i && r.j === j);
  for (const r of rooms) { const e = at(r.i + 1, r.j); if (e && (rng() < 0.85 || r.i === 0)) k.rect(r.x + r.w - 1, r.cy - 2, e.x, r.cy + 1, 0); const s = at(r.i, r.j + 1); if (s && (rng() < 0.85 || r.j === 0)) k.rect(r.cx - 2, r.y + r.h - 1, r.cx + 1, s.y, 0); }
  for (const r of rooms) { if (rng() < (deep ? 0.8 : 0.55) && r.w >= 16) { k.rect(r.cx - 5, r.cy - 2, r.cx + 4, r.cy + 1, 2); k.rect(r.cx - 1, r.cy - 5, r.cx, r.cy + 4, 0); } k.rect(r.x + 1, r.y + 1, r.x + 2, r.y + 2, 1); k.rect(r.x + r.w - 3, r.y + 1, r.x + r.w - 2, r.y + 2, 1); k.rect(r.x + 1, r.y + r.h - 3, r.x + 2, r.y + r.h - 2, 1); k.rect(r.x + r.w - 3, r.y + r.h - 3, r.x + r.w - 2, r.y + r.h - 2, 1); }
  const c = at(Math.floor(nx / 2), Math.floor(ny / 2)) || rooms[0]; k.hub = { x: c.cx + 6, y: c.cy + 3 }; m.rooms = rooms;
};
GEN.lava = k => { // volcanic ash plateau: lava lakes and rivers with bridges, obsidian boulders
  const { w, h, rr, rng } = k, deep = k.Z.opt.deep;
  for (let i = 0, n = Math.round(w * h / 200); i < n; i++) k.blob(rr(3, w - 4), rr(3, h - 4), rr(1, 2), 1, 0.85);
  for (let i = 0, n = rr(4, 6) + (deep ? 3 : 0); i < n; i++) k.lake(rr(12, w - 12), rr(10, h - 10), rr(5, 10), rr(4, 7), 2, 0.9);
  k.river(rr(w * 0.2, w * 0.4), 3, rr(w * 0.2, w * 0.5), h - 4, 4, 3, 10); k.river(rr(w * 0.6, w * 0.85), 3, rr(w * 0.55, w * 0.85), h - 4, 4, 3, 10);
};
GEN.sky = k => { // floating islands in the void joined by plank bridges
  const { w, h, rr, rng, m } = k; k.fill(1); const isl = [], n = rr(8, 10);
  for (let t = 0; t < 400 && isl.length < n; t++) { const r = rr(8, 13), x = rr(r + 6, w - r - 6), y = rr(r + 5, h - r - 5); if (isl.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 6)) continue; isl.push([x, y, r]); k.lake(x, y, r * 1.1, r * 0.85, 0, 0.5); if (rng() < 0.7) k.lake(x + rr(-4, 4), y + rr(-3, 3), rr(2, 3), rr(2, 3), 2, 0.4); }
  const done = [isl[0]], rest = isl.slice(1); while (rest.length) { let best = null; for (const a of done) for (const b of rest) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (!best || d < best.d) best = { a, b, d }; } k.path(best.a[0], best.a[1], best.b[0], best.b[1], 3, { mark: 2, amp: 2 }); done.push(best.b); rest.splice(rest.indexOf(best.b), 1); }
  for (let i = 0; i < 3; i++) { const a = isl[rr(0, isl.length - 1)], b = isl[rr(0, isl.length - 1)]; if (a !== b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 40) k.path(a[0], a[1], b[0], b[1], 3, { mark: 2, amp: 2 }); }
  m.isl = isl; k.hub = { x: isl[0][0], y: isl[0][1] };
};
GEN.farm = GEN.open;

/* ---- void / volcano variant layouts (each map of a family gets its own silhouette) ---- */
GEN.rift = k => { // SHATTERED RIFT: a hall split by jagged void fissures into shards, joined by narrow bridges
  const { w, h, rr, rng } = k; k.fill(0);
  for (let i = 0, n = Math.round(w * h / 650); i < n; i++) k.blob(rr(6, w - 7), rr(6, h - 7), rr(1, 2), 1, 0.9);
  k.river(rr(w * 0.18, w * 0.34), 3, rr(w * 0.3, w * 0.5), h - 4, 4, 3, 12); k.river(rr(w * 0.62, w * 0.82), 3, rr(w * 0.5, w * 0.74), h - 4, 4, 3, 12);
  k.river(3, rr(h * 0.24, h * 0.4), w - 4, rr(h * 0.3, h * 0.52), 4, 3, 10); k.river(3, rr(h * 0.64, h * 0.8), w - 4, rr(h * 0.58, h * 0.8), 3, 3, 10);
  for (let i = 0; i < 5; i++) k.lake(rr(10, w - 10), rr(8, h - 8), rr(2, 4), rr(2, 3), 2, 0.8);
};
GEN.maw = k => { // ABYSSAL RIFT: a bottomless pit in the middle, a ring road around it and causeways to a central dais
  const { w, h, rr, rng } = k; GEN.cavern(k); const cx = Math.round(w / 2), cy = Math.round(h / 2), R = 15;
  k.carve(cx, cy, R + 7, 0); k.disc(cx, cy, R - 3, 2);
  for (let a = 0; a < 8; a++) { const t = a * Math.PI / 4 + 0.39, x = cx + Math.cos(t) * (R + 4.5), y = cy + Math.sin(t) * (R + 4.5) * 0.85; k.rect(Math.round(x), Math.round(y), Math.round(x) + 1, Math.round(y) + 1, 1); }
  k.carve(cx, cy, 4.6, 0);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.path(cx, cy, cx + dx * (R + 2), cy + dy * (R + 2) * 0.85, 3, { amp: 0, mark: 1 });
  k.hub = { x: cx, y: cy };
};
GEN.colonnade = k => { // RIFT OF NOTHING: an empty hall of monoliths and four still wells
  const { w, h, rr, rng } = k; k.fill(0); const cx = Math.round(w / 2), cy = Math.round(h / 2);
  for (let y = 12; y < h - 8; y += 8) for (let x = 12; x < w - 8; x += 8) { if (Math.hypot(x - cx, y - cy) < 10 || rng() < 0.22) continue; k.rect(x + rr(-1, 1), y + rr(-1, 1), x + 1, y + 1, 1); }
  for (const [dx, dy] of [[-24, -15], [24, -15], [-24, 15], [24, 15]]) k.lake(cx + dx, cy + dy, 6, 4.5, 2, 0.25);
  k.disc(cx, cy, 7, 2); k.carve(cx, cy, 3.6, 0); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.path(cx, cy, cx + dx * 10, cy + dy * 8, 3, { amp: 0, mark: 1 });
  k.hub = { x: cx, y: cy + 14 };
};
GEN.ledge = k => { // EDGE OF OBLIVION: a broken cliff ledge; the south falls away into the void, with stepping-stone islands
  const { w, h, rr, rng } = k, s = rr(1, 80), edge = x => Math.round(h * 0.56 + 6 * Math.sin(x / 8 + s) + (vn(x / 6, 3, s) - 0.5) * 9);
  k.fill(0);
  for (let x = 0; x < w; x++) for (let y = edge(x); y < h; y++) k.set(x, y, 2);
  for (let i = 0, n = Math.round(w * edge(w >> 1) / 420); i < n; i++) k.blob(rr(5, w - 6), rr(5, Math.max(6, edge(rr(5, w - 6)) - 6)), rr(1, 2), 1, 0.9);
  for (let i = 0; i < 7; i++) { const x = rr(10, w - 10), y = Math.min(h - 8, edge(x) + rr(4, 16)); k.lake(x, y, rr(3, 6), rr(2, 4), 0, 0.5); }
  for (let i = 0; i < 4; i++) { const x = rr(12, w - 12), y = edge(x) + rr(8, 18); if (y < h - 6) { k.blob(x, y, 1, 1, 1); k.blob(x + rr(-8, 8), y + rr(-3, 3), 1, 1, 1); } }
  k.hub = { x: Math.round(w * 0.45), y: Math.max(14, edge(Math.round(w * 0.45)) - 8) };
};
GEN.caldera = k => { // EMBER CALDERA: a lava crater with an altar island, a broken rim of boulders, outer lava rivers
  const { w, h, rr, rng } = k; GEN.lava(k); const cx = Math.round(w / 2), cy = Math.round(h * 0.5), R = 13;
  k.disc(cx, cy, R + 8, 0); k.lake(cx, cy, R, R * 0.72, 2, 0.35);
  for (let a = 0; a < 18; a++) { const t = a * Math.PI / 9 + 0.1; if (a % 6 === 0) continue; const x = cx + Math.cos(t) * (R + 5), y = cy + Math.sin(t) * (R + 5) * 0.8; k.blob(x, y, 1, 1, 1); }
  k.carve(cx, cy, 4.2, 0);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) k.path(cx, cy, cx + dx * (R + 6), cy + dy * (R + 4), 3, { amp: 0, mark: 1 });
  k.hub = { x: cx, y: cy };
};
GEN.lattice = k => { // MAGMA HEART: obsidian plates divided by a lattice of magma channels with bridges
  const { w, h, rr, rng } = k; k.fill(0);
  for (let i = 0, n = Math.round(w * h / 260); i < n; i++) k.blob(rr(3, w - 4), rr(3, h - 4), rr(1, 2), 1, 0.85);
  const vx = [0.25, 0.5, 0.75], hy = [0.34, 0.68];
  for (const f of vx) k.river(Math.round(w * f) + rr(-3, 3), 3, Math.round(w * f) + rr(-6, 6), h - 4, 4, 3, 5);
  for (const f of hy) k.river(3, Math.round(h * f) + rr(-2, 2), w - 4, Math.round(h * f) + rr(-4, 4), 4, 4, 4);
  for (let i = 0; i < 3; i++) k.lake(rr(12, w - 12), rr(10, h - 10), rr(3, 5), rr(3, 4), 2, 0.6);
  k.hub = { x: Math.round(w * 0.5) + 9, y: Math.round(h * 0.5) };
};

/* ======================== shared post pass: gates, roads, points of interest, spawns ======================== */
const strFrac = s => (strHash(s) % 1000) / 1000;
function gateFor(zid, lk, w, h) {
  const key = zid < lk.to ? zid + '|' + lk.to : lk.to + '|' + zid, f = 0.32 + 0.36 * strFrac(key);
  if (lk.side === 'w') return { side: 'w', tx: 3, ty: Math.round(h * f), ax: 7, ay: Math.round(h * f) };
  if (lk.side === 'e') return { side: 'e', tx: w - 4, ty: Math.round(h * f), ax: w - 8, ay: Math.round(h * f) };
  if (lk.side === 'n') return { side: 'n', tx: Math.round(w * f), ty: 3, ax: Math.round(w * f), ay: 7 };
  return { side: 's', tx: Math.round(w * f), ty: h - 4, ax: Math.round(w * f), ay: h - 8 };
}
function floodFrom(m, sx, sy, wide, dist) { // BFS over walkable (hazard blocked) tiles; wide = needs a free 2x2 footprint
  const { w, h, t } = m, ok = (x, y) => x >= 0 && y >= 0 && x < w - (wide ? 1 : 0) && y < h - (wide ? 1 : 0) && WALK(t[y * w + x]) && (!wide || (WALK(t[y * w + x + 1]) && WALK(t[(y + 1) * w + x]) && WALK(t[(y + 1) * w + x + 1])));
  const d = dist || new Uint16Array(w * h).fill(65535); if (!ok(sx, sy)) return d;
  const q = [sy * w + sx]; d[q[0]] = 0; for (let qi = 0; qi < q.length; qi++) { const i = q[qi], x = i % w, y = (i / w) | 0, nd = d[i] + 1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (!ok(X, Y)) continue; const j = Y * w + X; if (d[j] !== 65535) continue; d[j] = nd; q.push(j); } }
  return d;
}
SB.floodFrom = floodFrom;
function finishField(k) {
  const { m, w, h, rr, rng, Z } = k, zid = m.id;
  k.border(2);
  // 1. hub plaza
  const hub = k.hub || { x: Math.round(w * (0.42 + rng() * 0.16)), y: Math.round(h * (0.42 + rng() * 0.16)) };
  hub.x = Math.max(12, Math.min(w - 13, Math.round(hub.x))); hub.y = Math.max(12, Math.min(h - 13, Math.round(hub.y)));
  k.carve(hub.x, hub.y, 5, 3); m.hub = hub;
  // 2. gates on the border + roads to the hub
  const gates = []; for (const lk of Z.links) { const g = gateFor(zid, lk, w, h); g.to = lk.to; gates.push(g); }
  for (const g of gates) {
    if (g.side === 'w') k.rect(0, g.ty - 2, 4, g.ty + 1, 0); else if (g.side === 'e') k.rect(w - 5, g.ty - 2, w - 1, g.ty + 1, 0); else if (g.side === 'n') k.rect(g.tx - 2, 0, g.tx + 1, 4, 0); else k.rect(g.tx - 2, h - 5, g.tx + 1, h - 1, 0);
    const sx = g.side === 'w' ? 5 : g.side === 'e' ? w - 6 : g.tx, sy = g.side === 'n' ? 5 : g.side === 's' ? h - 6 : g.ty;
    k.carve(g.tx, g.ty, 2.2, 1); k.path(sx, sy, hub.x, hub.y, 4, { mark: 1 }); k.carve(g.ax, g.ay, 3, 1);
  }
  // 3. instance gates (stone gatehouses) off the main road
  const pois = gates.map(g => [g.tx, g.ty]).concat([[hub.x, hub.y]]);
  const onRoad = (x, y) => { for (let yy = y - 6; yy <= y + 3; yy++) for (let xx = x - 4; xx <= x + 3; xx++) if (xx >= 0 && yy >= 0 && xx < w && yy < h && m.road[yy * w + xx]) return true; return false; };
  const spot = (minH, maxH, sep) => { for (let t = 0; t < 400; t++) { const x = rr(14, w - 15), y = rr(12, h - 8), dh = Math.hypot(x - hub.x, y - hub.y); if (dh < minH || dh > maxH) continue; if (pois.some(p => Math.hypot(p[0] - x, p[1] - y) < sep)) continue; if (onRoad(x, y)) continue; return [x, y]; } return null; };
  const branch = (x, y) => { let best = null, bd = 1e9; for (let yy = 2; yy < h - 2; yy += 2) for (let xx = 2; xx < w - 2; xx += 2) if (m.road[yy * w + xx] && Math.hypot(xx - x, yy - y) < bd) { bd = Math.hypot(xx - x, yy - y); best = [xx, yy]; } if (best) k.path(x, y, best[0], best[1], 3, { mark: 1, amp: 3 }); };
  m.gates = [];
  for (const ig of (Z.inst || [])) {
    const p = spot(16, Math.min(w, h) * 0.5, 12) || spot(10, 99, 8); if (!p) continue; const gx = p[0], gy = p[1];
    k.carve(gx, gy + 1, 5.5, 0); k.rect(gx - 2, gy - 4, gx + 1, gy - 1, 1); branch(gx, gy + 3); pois.push([gx, gy]);
    m.blds.push({ x0: gx - 2, y0: gy - 4, x1: gx + 1, y1: gy, key: 'gatehouse', col: '#6a6a74', inst: true }); // bottom row stays open (the doorway)
    m.gates.push({ inst: ig, x: gx * TS, y: gy * TS + 6, ax: gx * TS, ay: (gy + 3) * TS + 8 });
  }
  // 3b. landmarks: hand-composed vignettes (Z.opt.lm). Blocking props are stamped as wall tiles that bake as floor + prop (m.propBlk)
  m.lmSpots = [];
  if (Z.opt.lm && SB.Tiles) {
    const T = SB.Tiles, lr = SB.makeRng((strHash(zid) * 31 + (k.seed >>> 0)) >>> 0), gp0 = gates.map(g => [g.tx, g.ty]).concat(m.gates.map(g => [g.x / TS, g.y / TS]));
    m.propBlk = m.propBlk || new Set();
    for (const lm of Z.opt.lm) {
      const r = lm.r || 3; let at = null;
      for (let t = 0; t < 900 && !at; t++) {
        const x = 8 + Math.floor(lr() * (w - 16)), y = 8 + Math.floor(lr() * (h - 16));
        if (Math.hypot(x - hub.x, y - hub.y) < (lm.hub != null ? lm.hub : 9) + r) continue;
        if (gp0.some(q => Math.hypot(q[0] - x, q[1] - y) < 9 + r)) continue;
        if (m.lmSpots.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + r + 6)) continue;
        let ok = true; for (let dy = -r - 1; dy <= r + 1 && ok; dy++) for (let dx = -r - 1; dx <= r + 1; dx++) { const X = x + dx, Y = y + dy; if (m.t[Y * w + X] !== 0 || m.road[Y * w + X]) { ok = false; break; } }
        if (ok) at = [x, y];
      }
      if (!at) continue; m.lmSpots.push([at[0], at[1], r]);
      for (const pr of lm.props) {
        const key = pr[0], bw = pr[3] || 0, bh = pr[4] || 1; if (!T.obj(key)) continue; const x = at[0] + pr[1], y = at[1] + pr[2];
        if (bw) for (let yy = y; yy < y + bh; yy++) for (let xx = x; xx < x + bw; xx++) { k.set(xx, yy, 1); m.propBlk.add(yy * w + xx); }
        m.props.push({ k: key, x, y, ox: bw ? (bw - 1) * 8 : (pr[5] || 0), oy: pr[6] || 0 });
      }
    }
  }
  // 4. cleanup: floor that cannot be reached on foot becomes wall; flood distances from the entry gate
  const seen = floodFrom(m, hub.x, hub.y, false);
  let preFloor = 0; for (let i = 0; i < m.t.length; i++) if (m.t[i] === 0) preFloor++;
  for (let i = 0; i < m.t.length; i++) if (m.t[i] === 0 && seen[i] === 65535) m.t[i] = 1;
  const entry = gates.slice().sort((a, b) => D.ZONES[a.to].lv[0] - D.ZONES[b.to].lv[0] || (a.to < b.to ? -1 : 1))[0] || { ax: hub.x, ay: hub.y };
  m.entry = entry; let dist = floodFrom(m, entry.ax, entry.ay, true);
  { const cov = new Uint8Array(w * h); for (let i = 0; i < dist.length; i++) if (dist[i] !== 65535) { cov[i] = 1; cov[i + 1] = 1; cov[i + w] = 1; cov[i + w + 1] = 1; } for (let i = 0; i < m.t.length; i++) if (m.t[i] === 0 && !cov[i]) m.t[i] = 1; dist = floodFrom(m, entry.ax, entry.ay, true); }
  m.dist = dist;
  { let post = 0; for (let i = 0; i < m.t.length; i++) if (m.t[i] === 0) post++; m.qaFill = post / Math.max(1, preFloor); }
  let maxd = 1; for (let i = 0; i < dist.length; i++) if (dist[i] !== 65535 && dist[i] > maxd) maxd = dist[i];
  const wideAt = (x, y) => x >= 0 && y >= 0 && x < w && y < h && dist[y * w + x] !== 65535;
  const clear3 = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const v = k.get(x + dx, y + dy); if (!WALK(v)) return false; } return true; };
  const cand = []; for (let y = 3; y < h - 3; y++) for (let x = 3; x < w - 3; x++) if (wideAt(x, y)) cand.push(x + y * w);
  const gp = gates.map(g => [g.tx, g.ty]).concat(m.gates.map(g => [g.x / TS, g.y / TS])), pickC = (fn, tries) => { for (let t = 0; t < (tries || 300); t++) { const i = cand[Math.floor(rng() * cand.length)]; if (i == null) return null; const x = i % w, y = (i / w) | 0; if (fn(x, y, dist[i] / maxd)) return [x, y]; } return null; };
  // chests (2-3), then the mini-boss, then ordinary spawns
  const used = m.lmSpots.map(q => [q[0], q[1]]); const far = (x, y, r) => used.every(p => Math.hypot(p[0] - x, p[1] - y) >= r);
  for (let c = 0, n = rr(2, 3); c < n; c++) { const p = pickC((x, y, f) => f > 0.3 && clear3(x, y) && far(x, y, 14) && gp.every(q => Math.hypot(q[0] - x, q[1] - y) > 9)); if (p) { used.push(p); m.chests.push({ x: p[0] * TS + 8, y: p[1] * TS + 8, open: false }); } }
  let mp = null, bestD = -1; for (const i of cand) { const x = i % w, y = (i / w) | 0; if (dist[i] > bestD && clear3(x, y) && gp.every(q => Math.hypot(q[0] - x, q[1] - y) > 10) && used.every(q => Math.hypot(q[0] - x, q[1] - y) > 6)) { bestD = dist[i]; mp = [x, y]; } }
  if (mp) { used.push(mp); m.spawns.push({ x: mp[0] * TS + 8, y: mp[1] * TS + 8, f: 1, mini: true }); }
  const sp = []; for (let t = 0; t < Z.count * 40 && sp.length < Z.count; t++) { const p = pickC((x, y, f) => gp.every(q => Math.hypot(q[0] - x, q[1] - y) > 11) && sp.every(q => Math.hypot(q[0] - x, q[1] - y) >= 5) && used.every(q => Math.hypot(q[0] - x, q[1] - y) >= 5), 40); if (p) { sp.push(p); m.spawns.push({ x: p[0] * TS + 8, y: p[1] * TS + 8, f: Math.min(1, dist[p[0] + p[1] * w] / (0.85 * maxd)) }); } }
  // 5. portals
  for (const g of gates) {
    const to = D.ZONES[g.to];
    m.portals.push({ kind: 'edge', to: g.to, side: g.side, x: g.tx * TS + 8, y: g.ty * TS + 8, ax: g.ax * TS + 8, ay: g.ay * TS + 8, r: 14, name: to.name });
  }
  for (const g of m.gates) m.portals.push({ kind: 'inst', inst: g.inst, x: g.x, y: g.y, ax: g.ax, ay: g.ay, r: 15, name: instName(g.inst) });
  m.spawn = { x: entry.ax * TS + 8, y: entry.ay * TS + 8 };
  m.maxd = maxd;
  return m;
}
function instName(ig) { if (ig.k === 'dungeon') return D.ZONES.dungeon.name; if (ig.k === 'world') return ig.boss && D.BOSSES[ig.boss] ? D.BOSSES[ig.boss].name : D.ZONES.world.name; if (ig.k === 'arena') return D.ZONES.arena.name; if (ig.k === 'trial') return D.BOSSES[ig.boss].name; return { en: '?', th: '?' }; }
SB.instName = instName;

/* ======================== the town ======================== */
function buildTown(Z, o) {
  const k = kit('town', Z, o), { m, w, h, rng, rr } = k;
  const nd = m.noDecor = new Set(); const blk = (x0, y0, x1, y1) => { k.rect(x0, y0, x1, y1, 1); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) nd.add(y * w + x); };
  const G = m.ground = new Uint8Array(w * h); // 0 grass 1 road 2 plaza 3 plaza ring 4 training yard 5 flowers
  m.mode = 'town';
  const CX = 52, PY = 36, R = 6;
  const gset = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) G[y * w + x] = v; };
  const grect = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) gset(x, y, v); };
  // outer tree belt
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.min(x, y, w - 1 - x, h - 1 - y); if (d < 2 || (d < 5 && hash(x, y) < 0.8 - (d - 2) * 0.22)) k.set(x, y, 1); }
  // roads (5 wide) and plaza
  grect(2, 34, w - 3, 38, 1); grect(50, 12, 54, h - 3, 1); grect(44, 12, 60, 17, 2);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y); if (d <= R) gset(CX + x, PY + y, d >= R - 2 ? 3 : 2); }
  k.rect(0, 34, 4, 38, 0); k.rect(w - 5, 34, w - 1, 38, 0); k.rect(50, h - 5, 54, h - 1, 0);
  // fountain
  blk(CX - 2, PY - 1, CX + 2, PY + 1); m.props.push({ k: 'fountain', x: CX, y: PY + 1 });
  // castle: 14x8, gate columns 6..7, drawbridge = bottom two rows (walkable)
  const cs = { x0: 45, y0: 4, x1: 58, y1: 11 }; blk(cs.x0, cs.y0, cs.x1, cs.y1 - 2); m.blds.push({ x0: cs.x0, y0: cs.y0, x1: cs.x1, y1: cs.y1, key: 'castle', col: '#7a6a5a', castle: true });
  // buildings: key, x0, y0, w, h, npc
  const B = [
    ['inn', 8, 27, 7, 6], ['guild', 18, 27, 7, 6, 'guild'], ['shop', 27, 28, 5, 5, 'vendor'], ['smith', 34, 28, 6, 5, 'smith'],
    ['quest', 62, 28, 5, 5, 'quest'], ['rewards', 70, 28, 5, 5, 'rewards'], ['house_c', 78, 29, 4, 4], ['arena', 84, 26, 8, 7, 'arena'],
    ['merc', 10, 40, 6, 5, 'merc'], ['house_b', 22, 40, 5, 5], ['house_e', 30, 40, 4, 5],
    ['house_a', 62, 40, 5, 5], ['house_d', 70, 40, 5, 6], ['awaken', 80, 40, 5, 6, 'awaken'],
    ['stash', 42, 48, 5, 5, 'stash'], ['church', 40, 58, 6, 7], ['house_e', 58, 50, 4, 5], ['house_f', 58, 60, 6, 5]
  ];
  const COL = { inn: '#7a4a2a', guild: '#2a4ea8', shop: '#a02a2a', smith: '#5a554c', quest: '#8a6a2a', rewards: '#8a5a2c', arena: '#8a2a3a', merc: '#5a3e24', awaken: '#4a2268', stash: '#4a4c56' };
  const NCOL = { vendor: ['#d4a017', '$'], smith: ['#c0392b', '⚒'], stash: ['#8e7a3b', '▣'], guild: ['#16a085', '⚑'], merc: ['#7f8fa6', '⚔'], arena: ['#e84393', '♛'], quest: ['#f1c40f', '!'], rewards: ['#fdcb6e', '✦'], awaken: ['#ecf0f1', '☼'] };
  for (const [key, x0, y0, bw, bh, npc] of B) {
    const x1 = x0 + bw - 1, y1 = y0 + bh - 1; blk(x0, y0, x1, y1); m.blds.push({ x0, y0, x1, y1, key, col: COL[key] || null });
    if (npc) m.npcs.push({ id: npc, x: x0 + bw / 2 - 0.5, y: y1 + 1, col: NCOL[npc][0], ico: NCOL[npc][1] });
  }
  // arena gate (stone gatehouse) east of the arena
  blk(94, 29, 97, 32); m.blds.push({ x0: 94, y0: 29, x1: 97, y1: 33, key: 'gatehouse', col: '#6a6a74', inst: true });
  // training yard (SW corner) with a fence, two gaps, 8 dummies
  const Y = { x0: 4, y0: 52, x1: 36, y1: 78 };
  grect(Y.x0 + 1, Y.y0 + 1, Y.x1 - 1, Y.y1 - 1, 4); m.fences = [];
  for (let x = Y.x0; x <= Y.x1; x++) for (const y of [Y.y0, Y.y1]) { if (y === Y.y0 && x >= 19 && x <= 24) continue; blk(x, y, x, y); m.fences.push({ x, y, d: 'h' }); }
  for (let y = Y.y0 + 1; y < Y.y1; y++) for (const x of [Y.x0, Y.x1]) { if (x === Y.x1 && y >= 60 && y <= 65) continue; blk(x, y, x, y); m.fences.push({ x, y, d: 'v' }); }
  let di = 1; for (const yy of [60, 70]) for (const xx of [11, 17, 23, 29]) m.npcs.push({ id: 'dummy', x: xx, y: yy, dummy: di++ });
  m.props.push({ k: 'weapon_rack', x: 6, y: 56 }, { k: 'weapon_rack', x: 34, y: 56 }, { k: 'arena_post', x: 6, y: 75 }, { k: 'arena_post', x: 34, y: 75 }, { k: 'banner_red', x: 15, y: 54 }, { k: 'banner_blue', x: 28, y: 54 });
  // market stalls (2 tiles wide each) around the plaza's south side
  [[43, 47, 'red'], [46, 47, 'blue'], [58, 47, 'green'], [61, 47, 'red'], [65, 47, 'blue'], [69, 47, 'green']].forEach(([x, y, c]) => { blk(x, y, x + 1, y); m.props.push({ k: 'market_stall_' + c, x: x + 1, y, ox: -8 }); });
  // lamp posts along the roads (skip near NPCs / gates / plaza)
  const near = (x, y, r) => m.npcs.some(n => Math.abs(n.x - x) < r && Math.abs(n.y - y) < r);
  for (let x = 8; x < w - 6; x += 8) for (const y of [33, 39]) { if (Math.abs(x - CX) < 12 || near(x, y, 3) || x < 8 || x > w - 9) continue; if (k.get(x, y) === 0) { blk(x, y, x, y); m.props.push({ k: 'lantern_post', x, y }); } }
  for (let a = 0; a < 8; a++) { const x = Math.round(CX + Math.cos(a * 0.785 + 0.39) * (R + 1.8)), y = Math.round(PY + Math.sin(a * 0.785 + 0.39) * (R + 1.8)); if (k.get(x, y) === 0 && G[y * w + x] !== 1) { blk(x, y, x, y); m.props.push({ k: 'lantern_post', x, y }); } }
  for (const [x, y] of [[48, 14], [56, 14], [48, 17], [56, 17]]) { blk(x, y, x, y); m.props.push({ k: 'lantern_post', x, y }); }
  m.props.push({ k: 'banner_red', x: 45, y: 13 }, { k: 'banner_blue', x: 58, y: 13 }, { k: 'statue_knight', x: 47, y: 24 }, { k: 'statue_knight', x: 57, y: 24 }, { k: 'well', x: 78, y: 47 }, { k: 'cart', x: 90, y: 41 }, { k: 'water_trough', x: 4, y: 42 });
  for (const p of m.props) if (['statue_knight', 'well', 'cart', 'water_trough', 'banner_red', 'banner_blue', 'weapon_rack', 'arena_post'].includes(p.k)) { const big = p.k === 'cart' || p.k === 'well' || p.k === 'water_trough'; if (k.get(p.x, p.y) === 0 && G[p.y * w + p.x] !== 1) blk(p.x, p.y, p.x + (big ? 1 : 0), p.y); }
  // benches / flower beds are decor only; sprinkle trees and flower patches in the open grass
  const free = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y2 = y + dy; if (X < 0 || Y2 < 0 || X >= w || Y2 >= h) return false; if (k.get(X, Y2) !== 0 || G[Y2 * w + X] !== 0) return false; } return !near(x, y, 4); };
  for (let t = 0, n = 0; t < 4000 && n < 90; t++) { const x = rr(6, w - 7), y = rr(6, h - 7); if (free(x, y) ) { k.set(x, y, 1); n++; } }
  for (let i = 0; i < 26; i++) { const cx = rr(6, w - 7), cy = rr(6, h - 7); for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) if (x * x / 9 + y * y / 4 <= 1 && G[(cy + y) * w + cx + x] === 0 && k.get(cx + x, cy + y) === 0) gset(cx + x, cy + y, 5); }
  // signposts
  const sign = (x, y, en, th) => { if (k.get(x, y) === 0) { blk(x, y, x, y); m.props.push({ k: 'signpost', x, y }); m.labels.push({ x, y, text: { en, th } }); } };
  sign(41, 40, '← West Gate', '← ประตูตะวันตก'); sign(63, 33, 'East Gate →', 'ประตูตะวันออก →'); sign(56, 45, '↓ South Road', '↓ ถนนใต้'); sign(48, 22, '↑ Castle', '↑ ปราสาท');
  sign(21, 50, 'Training Yard', 'ลานฝึกซ้อม'); sign(45, 45, 'Market', 'ตลาด'); sign(26, 33, "Adventurers' Row", 'ถนนนักผจญภัย'); sign(83, 33, 'Arena', 'สังเวียน');
  m.hub = { x: CX, y: PY };
  // gates: west / east / south edge roads and the castle gate
  const edge = (lk, tx, ty, ax, ay) => m.portals.push({ kind: 'edge', to: lk.to, side: lk.side, x: tx * TS + 8, y: ty * TS + 8, ax: ax * TS + 8, ay: ay * TS + 8, r: 14, name: D.ZONES[lk.to].name });
  for (const lk of Z.links) {
    if (lk.side === 'w') edge(lk, 3, 36, 7, 36); else if (lk.side === 'e') edge(lk, w - 4, 36, w - 8, 36); else if (lk.side === 's') edge(lk, 52, h - 4, 52, h - 8);
    else m.portals.push({ kind: 'edge', to: lk.to, side: 'n', castle: true, x: 52 * TS, y: (cs.y1) * TS + 4, ax: 52 * TS, ay: 15 * TS + 8, r: 15, name: D.ZONES[lk.to].name });
  }
  m.gates = [{ inst: { k: 'arena' }, x: 96 * TS, y: 33 * TS + 6, ax: 96 * TS, ay: 36 * TS + 8 }];
  m.portals.push({ kind: 'inst', inst: { k: 'arena' }, x: 96 * TS, y: 33 * TS + 6, ax: 96 * TS, ay: 36 * TS + 8, r: 15, name: D.ZONES.arena.name });
  m.spawn = { x: CX * TS + 8, y: 41 * TS + 8 };
  m.road = new Uint8Array(w * h); for (let i = 0; i < G.length; i++) if (G[i] >= 1 && G[i] <= 3) m.road[i] = 3;
  m.entry = { ax: 52, ay: 41 };
  return m;
}


/* ======================== instances (dungeon rooms, archon's lair, arena) ======================== */
function buildInstance(zone, Z, o) {
  const kind = o.room || (zone === 'arena' ? 'arena' : 'boss');
  const k = kit(zone, Z, o), { m, w, h, rr, rng } = k; m.mode = 'wall';
  k.border(2);
  const cx = Math.floor(w / 2), cy = Math.floor(h / 2);
  const np = kind === 'arena' ? 4 : kind === 'boss' ? 6 : rr(5, 9);
  const pvpLay = zone === 'arena' && o.layout && SB.PVP && SB.PVP.layout;
  if (pvpLay) SB.PVP.layout(k, o);
  else for (let i = 0; i < np; i++) {
    let x, y, ok = false;
    for (let t = 0; t < 30 && !ok; t++) { x = rr(6, w - 7); y = rr(4, h - 5); ok = Math.abs(y - cy) > 4 || Math.abs(x - cx) > 7; if (x < 8 || x > w - 9) ok = ok && Math.abs(y - cy) > 5; }
    if (ok) k.rect(x, y, x + 1, y + 1, 1);
  }
  if (kind === 'treasure') for (let i = 0; i < 6; i++) k.blob(rr(8, w - 9), rr(4, h - 5), 1, 2, 1);
  m.spawn = { x: 4 * TS, y: cy * TS + 8 };
  if (zone === 'arena') { m.spawn = { x: 5 * TS, y: cy * TS }; m.botSpawn = { x: (w - 6) * TS, y: cy * TS }; }
  if (kind === 'boss' && zone !== 'arena') m.bossSpawn = { x: (w - 10) * TS, y: cy * TS };
  if (zone === 'dungeon' && kind !== 'boss') { for (let y = cy - 2; y <= cy + 1; y++) k.rect(w - 2, y, w - 1, y, 3); m.doors = [{ tx: w - 1, ty: cy - 1, open: false }]; }
  if (kind === 'treasure') m.chests.push({ x: (w - 8) * TS, y: cy * TS, open: false });
  if (kind !== 'arena') k.carve(4, cy, 3.5, 0);
  if (zone === 'arena') { k.carve(5, cy, 3.5, 0); k.carve(w - 6, cy, 3.5, 0); }
  const cnt = kind === 'boss' || kind === 'arena' ? 0 : kind === 'elite' ? 9 : kind === 'treasure' ? 4 : 8;
  for (let i = 0; i < cnt; i++) for (let t = 0; t < 30; t++) { const x = rr(10, w - 5), y = rr(3, h - 4); if (m.t[y * w + x] === 0) { m.spawns.push({ x: x * TS + 8, y: y * TS + 8, f: 0.5 }); break; } }
  if (zone !== 'arena') m.portals.push({ kind: 'exit', x: 3 * TS, y: (cy - 3) * TS, to: 'return', label: 'exit', hidden: kind !== 'boss', r: 14, name: { en: 'Exit', th: 'ทางออก' } });
  // reachability: drop spawns that ended up sealed in
  const sx = Math.floor(m.spawn.x / TS), sy = Math.floor(m.spawn.y / TS), seen = floodFrom(m, sx, sy, false);
  m.spawns = m.spawns.filter(sp => seen[Math.floor(sp.y / TS) * w + Math.floor(sp.x / TS)] !== 65535);
  return m;
}

function mapOk(m) {
  if (m.qaFill != null && m.qaFill < 0.5) return false;
  const w = m.w, d = m.dist; if (!d) return true;
  for (const p of m.portals) { if (p.kind === 'exit') continue; const tx = Math.floor(p.ax / TS), ty = Math.floor(p.ay / TS); if (d[ty * w + tx] === 65535) return false; }
  return true;
}
SB.makeMap = function (zone, o) {
  o = o || {}; let Z = D.ZONES[zone]; if (!Z) { zone = 'town'; Z = D.ZONES.town; }
  let m;
  if (zone === 'town') m = buildTown(Z, o);
  else if (Z.kind === 'field') {
    /* a gate house or hazard can occasionally sever the walkable map (everything unreachable turns to wall): validate, reseed and retry */
    const seed0 = o.seed || 12345;
    for (let tr = 0; tr < 6; tr++) { const k = kit(zone, Z, tr ? Object.assign({}, o, { seed: (seed0 + tr * 7919) >>> 0 }) : o); (GEN[Z.gen] || GEN.open)(k); m = finishField(k); m.qaTries = tr; if (mapOk(m)) break; }
  }
  else m = buildInstance(zone, Z, o);
  if (!o.noBake) SB.bakeMap(m);
  return m;
};

SB.bakeFlat = function (m) {
  const th = thFlat(m.theme);
  const cv = document.createElement('canvas'); cv.width = m.w * TS; cv.height = m.h * TS;
  const c = cv.getContext('2d');
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const v = m.t[y * m.w + x], r = hash(x, y);
    if (v === 1 || v === 3) {
      c.fillStyle = th.w[r > 0.5 ? 1 : 0]; c.fillRect(x * TS, y * TS, TS, TS);
      c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x * TS, y * TS, TS, 2);
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x * TS, y * TS + TS - 3, TS, 3);
      if (v === 3) { c.fillStyle = '#6a4a2a'; c.fillRect(x * TS + 2, y * TS, TS - 4, TS); c.fillStyle = '#c9a227'; c.fillRect(x * TS + 6, y * TS + 6, 3, 3); }
    } else {
      c.fillStyle = th.f[Math.floor(r * 3)]; c.fillRect(x * TS, y * TS, TS, TS);
      if (r > 0.7) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x * TS + Math.floor(r * 100) % 11, y * TS + Math.floor(r * 1000) % 12, 3, 1); }
      if (v === 2) { c.fillStyle = th.hz[0]; c.fillRect(x * TS, y * TS, TS, TS); c.fillStyle = th.hz[1]; c.fillRect(x * TS + (x * 5 + y * 3) % 8, y * TS + (x * 7 + y) % 9, 4, 3); }
      if (v === 4) { c.fillStyle = 'rgba(255,220,120,.25)'; c.fillRect(x * TS, y * TS, TS, TS); }
      if (m.road && m.road[y * m.w + x]) { c.fillStyle = m.road[y * m.w + x] === 2 ? 'rgba(140,100,50,.8)' : 'rgba(200,170,110,.25)'; c.fillRect(x * TS, y * TS, TS, TS); }
    }
  }
  for (const b of m.blds) {
    const x = b.x0 * TS, y = b.y0 * TS, w = (b.x1 - b.x0 + 1) * TS, h = (b.y1 - b.y0 + 1) * TS;
    c.fillStyle = '#1a1512'; c.fillRect(x, y, w, h);
    c.fillStyle = b.col || '#5a4a3a'; c.fillRect(x + 1, y + 1, w - 2, h - 8);
    c.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < w; i += 8) c.fillRect(x + i, y + 1, 2, h - 8);
    c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x + 1, y + 1, w - 2, 3);
    c.fillStyle = '#0b0807'; c.fillRect(x + w / 2 - 5, y + h - 14, 10, 14);
  }
  m.cache = cv;
};

/* ------------ tileset-driven bake (SB.Tiles); falls back to the flat renderer if unavailable ------------ */
SB.bakeMap = function (m) {
  const T = SB.Tiles; m.bakeErr = null;
  if (!T || !T.floor || !T.wall || !T.hazard) return SB.bakeFlat(m);
  try { bakeArt(m, T); } catch (e) { m.bakeErr = String(e && e.stack || e); m.decor = []; m.flatAnim = []; m.hz = []; SB.bakeFlat(m); }
};
/* fallback prop lists (existing object keys) when SB.Tiles.deco[theme] is missing */
const FB = {
  nature: { solid: ['tree_pine', 'tree_gnarled', 'bush_thorn', 'tree_pine'], med: ['bush_dry', 'stump', 'log_fallen', 'mushrooms'], open: ['bush_thorn', 'stump'], small: ['grass_tuft_a', 'grass_tuft_b', 'flowers_pale', 'mushrooms', 'puddle'] },
  ice: { solid: ['tree_pine', 'boulder', 'crystal_blue', 'rock_c'], med: ['rock_b', 'stump', 'crystal_blue'], open: ['rock_b', 'crystal_blue'], small: ['rock_a', 'puddle', 'cracks_decal'] },
  dry: { solid: ['boulder', 'rock_c', 'tree_dead', 'stalagmite', 'tree_ash'], med: ['bush_dry', 'skull_pile', 'ribcage', 'cart', 'bones_pile', 'stump'], open: ['rock_b', 'bush_dry', 'skull_pile'], small: ['bones_pile', 'rock_a', 'cracks_decal', 'scorch_decal', 'grass_ash'] },
  crypt: { solid: ['tree_dead', 'pillar_broken', 'statue_angel_broken', 'tree_gnarled', 'rubble'], med: ['tombstone_a', 'tombstone_b', 'tombstone_cross', 'grave_mound', 'sarcophagus'], open: ['tombstone_a', 'bones_pile', 'rubble'], small: ['bones_pile', 'blood_decal_a', 'grass_tuft_b', 'rubble'] },
  deep: { solid: ['stalagmite', 'crystal_blue', 'boulder', 'pillar'], med: ['crate', 'barrel', 'crystal_red', 'rubble', 'pillar_short', 'torch_stand'], open: ['crate', 'barrel', 'rubble', 'crystal_blue'], small: ['rubble', 'cracks_decal', 'rock_a'] },
  town: { solid: ['tree_pine', 'tree_gnarled', 'bush_thorn', 'tree_pine'], med: [], open: [], small: ['flowers_pale', 'puddle', 'grass_tuft_b'] },
  keep: { solid: ['pillar', 'stalagmite'], med: ['brazier', 'chains_hanging', 'cage', 'sarcophagus', 'statue_knight', 'torch_stand', 'banner_red', 'weapon_rack', 'crate', 'barrel', 'spike_trap', 'pedestal'], open: ['crate', 'barrel', 'sack', 'rubble', 'stalagmite'], small: ['blood_decal_a', 'blood_decal_b', 'bones_pile', 'skull_pile', 'cracks_decal', 'rubble'] },
  lair: { solid: ['pillar'], med: ['pillar', 'crystal_blue', 'crystal_red', 'altar', 'banner_gold', 'brazier', 'statue_angel_broken', 'obelisk', 'pillar_short', 'pedestal'], open: ['crystal_blue', 'crystal_red', 'rubble', 'pillar_short', 'sack_pile'], small: ['rubble', 'cracks_decal', 'bones_pile', 'gold_pile'] },
  arena: { solid: ['pillar'], med: ['arena_weapons_rack', 'banner_red', 'arena_post', 'spike_trap', 'torch_stand', 'barrel_pair', 'hay_bale', 'weapon_rack'], open: ['barrel', 'hay_bale', 'sack', 'rock_b'], small: ['blood_decal_a', 'blood_decal_b', 'bones_pile', 'rock_a', 'cracks_decal'] }
};
const GROUP = { forest: 'nature', meadow: 'nature', jungle: 'nature', swamp: 'nature', coast: 'nature', bog: 'nature', mushroom: 'nature', autumn: 'nature', snow: 'ice', icecave: 'ice', desert: 'dry', canyon: 'dry', volcano: 'dry', ash: 'dry', sandruin: 'dry', graveyard: 'crypt', ruin: 'crypt', mansion: 'crypt', mine: 'deep', clockwork: 'deep', crystal: 'deep', void: 'deep', sky: 'deep', sunken: 'deep', keep: 'keep', lair: 'lair', arena: 'arena', town: 'town' };
const ROADC = { forest: '#8a6a40', meadow: '#a08050', jungle: '#7a5a34', swamp: '#6a5a3a', coast: '#d8c090', snow: '#98a4b4', icecave: '#a0bcd0', desert: '#d8b878', canyon: '#8a5a3a', volcano: '#5a4036', ash: '#5a4838', graveyard: '#6e6a62', ruin: '#6a665e', mansion: '#6a5a50', mine: '#6a5a48', clockwork: '#6a5a44', crystal: '#7a6aa8', sunken: '#5a8a8a', void: '#5a4a80', sky: '#e8e0c8', keep: '#5a4040', lair: '#6a5a3a', town: '#6a6050' };
function decoSet(T, theme, tset) {
  if (theme === 'town') { const okk = a => a.filter(k => T.obj(k)), tr = okk(['town_tree_oak', 'town_tree_birch', 'town_tree_cypress', 'town_tree_round', 'town_tree_oak']); if (tr.length) return { solid: tr, med: [], open: [], small: okk(['town_flowerbed_red', 'town_flowerbed_yellow', 'town_flowerbed_blue', 'town_flowers_town']), wall: [] }; }
  const d = T.deco && T.deco[tset || theme], g = FB[GROUP[theme] || 'nature'], ok = a => (a || []).filter(k => T.obj(k));
  const pick = (a, b) => { const r = ok(a); return r.length ? r : ok(b); };
  const SPEC = /lighthouse|windmill|crypt|piano|clock|armor|mesa|tower|obelisk|statue/, wsol = a => { const g1 = a.filter(k => !SPEC.test(k)); return g1.length ? g1 : a; }; /* one-off landmarks (lighthouse, windmill, sphinx...) are placed on purpose (opt.lm), never as random fill */
  return { solid: wsol(pick(d && d.solid, g.solid)), med: pick(d && d.med, g.med), open: pick(d && d.open, g.open), small: pick(d && d.small, g.small), wall: pick(d && d.wall, ['torch_wall']) };
}
/* per-map prop overrides: opt.decoSet replaces a category, opt.decoAdd appends keys to it */
function decoOpt(T, S, opt) {
  if (!opt) return S; const ok = a => (a || []).filter(k => T.obj(k));
  for (const c of ['solid', 'med', 'open', 'small', 'wall']) { if (opt.decoSet && opt.decoSet[c]) { const r = ok(opt.decoSet[c]); if (r.length) S[c] = r; } if (opt.decoAdd && opt.decoAdd[c]) S[c] = S[c].concat(ok(opt.decoAdd[c])); }
  return S;
}
function bakeArt(m, T) {
  const th0 = T.themes.includes(m.theme) ? m.theme : ((D.THEME_FALLBACK && D.THEME_FALLBACK[m.theme]) || 'ash'), tset = m.opt && m.opt.tset && T.ext && T.ext[m.opt.tset] ? m.opt.tset : null, th = tset || th0, W = m.w, H = m.h, mode = m.mode || 'wall', town = mode === 'town';
  const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const vAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 1 : m.t[y * W + x];
  const flr = (x, y) => { const v = vAt(x, y); return v === 0 || v === 2 || v === 4; };
  const border = (x, y) => x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
  const deco = mode === 'deco' || town;
  const bmap = new Uint8Array(W * H); for (const b of m.blds) for (let y = b.y0; y <= b.y1; y++) for (let x = b.x0; x <= b.x1; x++) if (x >= 0 && y >= 0 && x < W && y < H) bmap[y * W + x] = 1;
  if (m.propBlk) for (const i of m.propBlk) bmap[i] = 1;
  const inBld = (x, y) => bmap[y * W + x] === 1;
  /* garden = outdoor ground around a manor-style building (m.manor): grass floor, trees/hedges as walls, flowerbeds */
  const MN = m.manor, gar = MN ? (x, y) => !(x >= MN.x0 - 1 && x <= MN.x1 + 1 && y >= MN.y0 - 1 && y <= MN.y1 + 1) && x >= 2 && y >= 2 && x < W - 2 && y < H - 2 : () => false;
  const okK = a => (a || []).filter(q => T.obj(q));
  const GS = MN ? okK(m.opt.garden || ['town_tree_cypress', 'graveyard_deadtree', 'forest_thicket', 'town_tree_cypress', 'bog_deadtree']) : [], GSM = MN ? okK(m.opt.gardenSmall || ['town_flowerbed_red', 'town_flowerbed_blue', 'forest_clover', 'grass_tuft_b', 'town_flowerbed_yellow', 'graveyard_bones']) : [];
  const gtc = {}, gtile = (nm, v) => { const key = nm + v; if (gtc[key]) return gtc[key]; let g0 = null; try { g0 = T.ground(nm, v); } catch (e) { } if (g0 && T.recolor && m.opt.gardenTint) g0 = T.recolor(g0, m.opt.gardenTint); return gtc[key] = g0; };
  const medK = m.opt.medK == null ? 1 : m.opt.medK, smallK = m.opt.smallK == null ? 1 : m.opt.smallK;
  const decor = m.decor = [], flat = m.flatAnim = [], hz = m.hz = [], caps = [], glows = [], c25 = !!(SB.cfg25 && SB.cfg25.on && T.cap25);
  const H1 = (x, y, k) => hash(x * 31 + (k || 0) * 17, y * 57 + (k || 0) * 5);
  const S = decoOpt(T, decoSet(T, m.theme, tset), m.opt), roadCol = (m.opt && m.opt.road) || ROADC[m.theme] || '#6a6050', brg = (m.opt && m.opt.bridge) || ['#6a4a28', '#8a6a3c'];
  const pts = []; if (m.spawn) pts.push([m.spawn.x, m.spawn.y]); for (const p of m.portals) pts.push([p.x, p.y]); for (const n of m.npcs) pts.push([(n.x + 0.5) * TS, (n.y + 0.5) * TS]); for (const ch of m.chests) pts.push([ch.x, ch.y]); for (const sp of m.spawns) pts.push([sp.x, sp.y]); if (m.bossSpawn) pts.push([m.bossSpawn.x, m.bossSpawn.y]);
  const near = (x, y, r) => pts.some(q => Math.abs(q[0] - (x * TS + 8)) < r && Math.abs(q[1] - (y * TS + 8)) < r);
  const road = m.road, hasGround = T.ground && m.ground;
  /* portal pads are drawn under all decor: no tall prop may stand over a gate (swap for a low one) */
  const pads = m.portals.filter(p => p.kind !== 'exit').map(p => [p.x - 15, p.y - 8, p.x + 15, p.y + 17]);
  const padHit = (key, px, py) => { if (!pads.length) return false; const o = T.obj(key); if (!o) return false; const x0 = px - o.w / 2, x1 = px + o.w / 2, y0 = py - o.h; for (const q of pads) if (x1 > q[0] && x0 < q[2] && py > q[1] && y0 < q[3]) return true; return false; };
  const lowSet = [].concat(S.med, S.open).filter((k, i, a) => { const o = T.obj(k); return o && o.h <= 28 && o.w <= 24 && o.frames <= 1 && a.indexOf(k) === i; });
  const lowProp = (x, y) => { if (!lowSet.length) return null; const k = lowSet[Math.floor(H1(x, y, 21) * lowSet.length)]; return padHit(k, x * TS + 8, y * TS + 15) ? null : k; };
  const putObj = (key, px, py, ph) => { const o = T.obj(key); if (!o) return false; if (o.frames > 1) flat.push({ key, x: px, y: py }); else decor.push({ key, x: px, y: py, ph: ph || 0 }); return true; };
  const wallAt = (x, y) => vAt(x, y) === 1 || vAt(x, y) === 3;
  const deepWall = (x, y) => { for (let dy = -2; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!wallAt(x + dx, y + dy)) return false; return true; };
  const groundTile = (x, y, r) => {
    const g = m.ground[y * W + x], vr = Math.floor(r * 64) % 12; const nm = ['grass', 'road', 'plaza', 'plaza_ring', 'yard', 'flowerfield'][g] || 'grass';
    let img = null; try { img = T.ground(nm === 'plaza_ring' ? 'plaza_ring' : nm, vr); } catch (e) { }
    c.drawImage(img || T.floor('town', Math.floor(r * 64)), x * TS, y * TS);
    const edge = { 1: 'road_edge', 2: 'plaza_edge', 4: 'yard_edge' }[g];
    if (edge) { const same = (X, Y) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return true; const q = m.ground[Y * W + X]; return g === 1 ? (q === 1 || q === 2 || q === 3) : g === 2 ? (q === 2 || q === 3 || q === 1) : q === g; }; const mk = (same(x, y - 1) ? 0 : 1) | (same(x + 1, y) ? 0 : 2) | (same(x, y + 1) ? 0 : 4) | (same(x - 1, y) ? 0 : 8); if (mk) { try { const e = T.ground(edge, mk); if (e) c.drawImage(e, x * TS, y * TS); } catch (e2) { } } }
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = m.t[i], r = H1(x, y), vr = Math.floor(r * 64);
    if (v === 1 || v === 3) {
      if (!deco && MN && v === 1 && !border(x, y) && !inBld(x, y) && gar(x, y) && GS.length && T.ground) {
        c.drawImage(gtile('grass', vr % 12) || T.floor(th, vr), x * TS, y * TS);
        const key = GS[Math.floor(H1(x, y, 5) * GS.length)]; if (padHit(key, x * TS + 8, y * TS + 15)) continue;
        if (deepWall(x, y)) T.drawObj(c, key, x * TS + 8, y * TS + 15, 0); else decor.push({ key, x: x * TS + 8, y: y * TS + 15, ph: r * 9 });
        continue;
      }
      if (deco && !border(x, y) && v === 1 && !inBld(x, y)) {
        if (hasGround && m.ground[i] !== 0 && m.ground[i] !== 5) groundTile(x, y, r); else c.drawImage(hasGround ? (T.ground('grass', vr % 12) || T.floor(th, vr)) : T.floor(th, vr), x * TS, y * TS);
        if (m.noDecor && m.noDecor.has(i)) continue;
        const sl = S.solid; if (!sl.length) continue;
        let key = sl[Math.floor(H1(x, y, 5) * sl.length)];
        if (padHit(key, x * TS + 8, y * TS + 15)) { key = lowProp(x, y); if (!key) continue; }
        if (deepWall(x, y)) T.drawObj(c, key, x * TS + 8, y * TS + 15, 0); else decor.push({ key, x: x * TS + 8, y: y * TS + 15, ph: r * 9 });
        continue;
      }
      if (inBld(x, y)) { c.drawImage(T.floor(th, vr), x * TS, y * TS); continue; }
      const mask = (flr(x, y - 1) ? 1 : 0) | (flr(x + 1, y) ? 2 : 0) | (flr(x, y + 1) ? 4 : 0) | (flr(x - 1, y) ? 8 : 0);
      c.drawImage(T.wall(th, mask, vr), x * TS, y * TS);
      if (v === 3 && T.door) c.drawImage(T.door(th, false), x * TS, y * TS);
      if (c25 && v === 1 && (mask & 1) && y > 0 && !inBld(x, y - 1)) caps.push({ x, y, side: mask & 10, v: vr % 3 });
      if ((mask & 4) && !town && H1(x, y, 9) < 0.07 && S.wall.length && mode === 'wall') { const key = S.wall[Math.floor(H1(x, y, 10) * S.wall.length)]; if (T.obj(key)) { flat.push({ key, x: x * TS + 8, y: y * TS + 15 }); if (c25 && /torch|brazier|lantern|lamp|candle|fire|flame/.test(key)) glows.push([x * TS + 8, y * TS + 25]); } }
      continue;
    }
    const isG = v === 0 && MN && T.ground && gar(x, y) && !border(x, y);
    if (isG) { const gi = gtile(road && road[i] ? 'road' : 'grass', vr % 12); c.drawImage(gi || T.floor(th, vr), x * TS, y * TS); }
    else if (hasGround && !border(x, y)) groundTile(x, y, r); else c.drawImage(T.floor(th, vr), x * TS, y * TS);
    if (v === 2) { c.drawImage(T.hazard(th, 0), x * TS, y * TS); hz.push({ x: x * TS, y: y * TS, tx: x, ty: y, th, mk: (vAt(x, y - 1) !== 2 ? 1 : 0) | (vAt(x + 1, y) !== 2 ? 2 : 0) | (vAt(x, y + 1) !== 2 ? 4 : 0) | (vAt(x - 1, y) !== 2 ? 8 : 0), lv: 0, cf: null }); continue; }
    if (road && road[i] && !hasGround && !isG) {
      if (road[i] === 2) { c.fillStyle = brg[0]; c.fillRect(x * TS, y * TS, TS, TS); c.fillStyle = brg[1]; for (let q = 0; q < 4; q++) c.fillRect(x * TS, y * TS + q * 4, TS, 3); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x * TS, y * TS + 3, TS, 1); c.fillRect(x * TS, y * TS + 7, TS, 1); c.fillRect(x * TS, y * TS + 11, TS, 1); c.fillRect(x * TS, y * TS + 15, TS, 1); }
      else { c.globalAlpha = road[i] === 3 ? 0.55 : 0.5; c.fillStyle = roadCol; c.fillRect(x * TS, y * TS, TS, TS); c.globalAlpha = 1; if (r > 0.55) { c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x * TS + (vr % 11), y * TS + ((vr * 7) % 12), 2, 1); } if (r < 0.25) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x * TS + ((vr * 5) % 12), y * TS + ((vr * 3) % 13), 3, 1); } }
    }
    const wl = (X, Y) => !flr(X, Y) && !(deco && !border(X, Y) && !inBld(X, Y));
    const wm = (wl(x, y - 1) ? 1 : 0) | (wl(x + 1, y) ? 2 : 0) | (wl(x, y + 1) ? 4 : 0) | (wl(x - 1, y) ? 8 : 0);
    if (isG) { if (r < 0.06 * smallK && GSM.length && !near(x, y, 36) && !(road && road[i])) { const key = GSM[Math.floor(H1(x, y, 7) * GSM.length)]; T.drawObj(c, key, x * TS + 8, y * TS + 13, 0); } continue; }
    if (wm && T.floorShade && !hasGround) c.drawImage(T.floorShade(th, wm), x * TS, y * TS);
    if (v === 4 && T.door) { c.drawImage(T.door(th, true), x * TS, y * TS); continue; }
    if (v === 0 && !near(x, y, 40) && !(road && road[i]) && !(hasGround && m.ground[i] > 0 && m.ground[i] < 5)) {
      const medSets = { keep: FB.keep.med, lair: FB.lair.med, arena: FB.arena.med };
      if (!wm && H1(x, y, 13) < (town ? 0 : 0.014) && S.open.length) putObj(S.open[Math.floor(H1(x, y, 14) * S.open.length)], x * TS + 8, y * TS + 15, r * 9);
      const ms = mode === 'wall' ? (medSets[th] || S.med) : S.med, rate = ms.length ? (mode === 'wall' ? (wm & 1 ? 0.12 : 0.006) : (town ? 0 : 0.016)) * medK : 0;
      if (H1(x, y, 11) < rate) putObj(ms[Math.floor(H1(x, y, 12) * ms.length)], x * TS + 8, y * TS + 15, r * 9);
    }
    const dens = (town ? 0.03 : 0.045) * smallK;
    if (v === 0 && r < dens && !wm && !near(x, y, 36) && !(road && road[i] && !town) && !(hasGround && m.ground[i] !== 0 && m.ground[i] !== 5) && S.small.length) { const key = S.small[Math.floor(H1(x, y, 7) * S.small.length)], o = T.obj(key); if (o) { if (o.frames > 1) flat.push({ key, x: x * TS + 8, y: y * TS + 13 }); else T.drawObj(c, key, x * TS + 8, y * TS + 13, 0); } }
  }
  /* prop clusters (camps, rock groups, flower patches...): deterministic, hash-placed, kept off roads and gates; opt.rich scales how many */
  const rich = (m.opt.rich || 0) * 1;
  if (rich && !town) {
    const CELL = 6, shortK = a => a.filter(q => { const o = T.obj(q); return o && o.h <= 42 && o.w <= 46; });
    const clkI = shortK([].concat(S.med, S.open)), clkG = MN ? okK(m.opt.gardenMed || ['town_bench', 'graveyard_angel', 'town_statue_angel', 'graveyard_cross_grave', 'town_planter', 'town_hedge_s']) : [];
    const sat = okK([].concat(S.small, S.open));
    const roadNear = (x, y, r) => { if (!road) return false; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && road[Y * W + X]) return true; } return false; };
    const flat3 = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (m.opt.tight && dx && dy) continue; if (vAt(x + dx, y + dy) !== 0 || inBld(x + dx, y + dy)) return false; } return true; };
    for (let cy0 = 3; cy0 < H - 5; cy0 += CELL) for (let cx0 = 3; cx0 < W - 5; cx0 += CELL) {
      if (H1(cx0, cy0, 40) > 0.32 * rich) continue;
      const tx = cx0 + Math.floor(H1(cx0, cy0, 41) * CELL), ty = cy0 + Math.floor(H1(cx0, cy0, 42) * CELL);
      if (tx < 4 || ty < 4 || tx >= W - 4 || ty >= H - 4 || !flat3(tx, ty) || roadNear(tx, ty, 2) || near(tx, ty, 56)) continue;
      const gg = MN && gar(tx, ty), clk = gg ? clkG : (MN ? [] : clkI); if (!clk.length) continue;
      const n = 2 + Math.floor(H1(cx0, cy0, 43) * 3);
      for (let q = 0; q < n; q++) {
        const ax = tx * TS + 8 + Math.round((H1(cx0, cy0, 50 + q) - 0.5) * 36), ay = ty * TS + 15 + Math.round((H1(cx0, cy0, 60 + q) - 0.5) * 24), ttx = Math.floor(ax / TS), tty = Math.floor((ay - 2) / TS);
        if (vAt(ttx, tty) !== 0 || inBld(ttx, tty) || (road && road[tty * W + ttx])) continue;
        const pool = q === 0 || H1(cx0, cy0, 70 + q) < 0.4 ? clk : (sat.length ? sat : clk);
        putObj(pool[Math.floor(H1(cx0, cy0, 80 + q) * pool.length)], ax, ay, H1(cx0, cy0, 90 + q) * 9);
      }
    }
  }
  // buildings (y-sorted decor canvases so actors walk behind them)
  for (const b of m.blds) {
    const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1; if (!T.building) continue;
    const cvb = T.building(b.key, bw, bh, b.col); if (!cvb) continue;
    const open = b.castle ? 2 : b.inst ? 1 : 0;
    decor.push({ cv: cvb, dx: b.x0 * TS, dy: b.y0 * TS, x: (b.x0 + bw / 2) * TS, y: (b.y1 + 1 - open) * TS - 2, ph: 0 });
  }
  // town props, fences
  const KM = { fountain: 'town_fountain_big', weapon_rack: 'town_dummy_rack', arena_post: 'town_dummy_post', banner_red: 'town_banner_pole', banner_blue: 'town_banner_pole', market_stall_red: 'town_stall_cloth', market_stall_blue: 'town_stall_potion', market_stall_green: 'town_stall_fruit', lantern_post: 'town_lamp', statue_knight: 'town_statue_hero', well: 'town_well', cart: 'town_cart', water_trough: 'town_trough', signpost: 'town_signpost' };
  const P = (key, tx, ty, ox, oy) => { const kk = T.obj(KM[key]) ? KM[key] : key; if (!town && padHit(kk, tx * TS + 8 + (ox || 0), ty * TS + 15 + (oy || 0))) return false; return putObj(kk, tx * TS + 8 + (ox || 0), ty * TS + 15 + (oy || 0), tx); };
  for (const p of m.props) { if (p.k === 'grave') { const gk = ['tombstone_a', 'tombstone_b', 'tombstone_cross', 'grave_mound']; const key = (S.med.find(q => /grave|tomb/.test(q)) ? S.med.filter(q => /grave|tomb/.test(q)) : gk); P(key[Math.floor(H1(p.x, p.y, 3) * key.length)], p.x, p.y); } else P(p.k, p.x, p.y, p.ox, p.oy); }
  if (m.fences) for (const f of m.fences) P(f.d === 'h' ? 'fence_h' : 'fence_v', f.x, f.y);
  // gates: arch + animated pad
  for (const p of m.portals) {
    if (p.kind === 'edge' && !p.castle) { putObj(T.obj(KM.gate_arch) ? KM.gate_arch : 'gate_arch', Math.floor(p.x / TS) * TS + 8, Math.floor(p.y / TS) * TS + 15, Math.floor(p.x / TS)); }
    if (p.kind !== 'exit' && T.obj('portal_pad')) flat.push({ key: 'portal_pad', x: p.x, y: p.y + 10, portal: p });
  }
  if (m.id === 'world' && m.bossSpawn && T.obj('throne')) decor.push({ key: 'throne', x: Math.min(W * TS - 40, m.bossSpawn.x + 56), y: m.bossSpawn.y + 14, ph: 0 });
  if (m.pier) P('dock', m.pier.x, m.pier.y);
  if (c25) { try { post25(m, T, c, decor, flat, caps, glows, inBld, near); } catch (e) { m.err25 = String(e && e.stack || e); } }
  decor.sort((a, b) => a.y - b.y);
  m.cache = cv;
}
/* 2.5D pass: glows, building/prop cast shadows (baked into the floor layer) and wall-top lips (y-sorted decor strips so actors north of a wall are occluded) */
function post25(m, T, c, decor, flat, caps, glows, inBld, near) {
  const W = m.w, H = m.h;
  /* hazard depth: distance from the nearest bank (BFS) -> darker towards the middle + banks on the edges (animated tile is drawn first, then this overlay) */
  if (m.hz.length && T.bank25) {
    const di = new Int8Array(W * H).fill(-1), q = []; for (const h of m.hz) if (h.mk) { di[h.ty * W + h.tx] = 0; q.push(h); }
    for (let qi = 0; qi < q.length; qi++) { const h = q[qi], d = di[h.ty * W + h.tx]; if (d >= 4) continue; for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = h.tx + ox, Y = h.ty + oy; if (X < 0 || Y < 0 || X >= W || Y >= H || m.t[Y * W + X] !== 2 || di[Y * W + X] >= 0) continue; di[Y * W + X] = d + 1; q.push({ tx: X, ty: Y, mk: 0 }); } }
    const lava = /lava|volc|ash|keep|magma/.test(m.theme), mx = 9;
    for (const h of m.hz) { const d = di[h.ty * W + h.tx] < 0 ? 4 : di[h.ty * W + h.tx], nz = vn(h.tx * .3, h.ty * .3, 5), lv = Math.max(0, Math.min(mx, Math.round(lava ? ([0, 1.5, 2.5, 3, 3.5][d]) + (nz - .5) * 9 + (vn(h.tx * .9, h.ty * .9, 9) - .5) * 3 : ([0, 2.5, 4.5, 6, 7.5][d]) + (nz - .5) * 4))); h.lv = lv; h.cf = null; }
  }
  /* torch / brazier glow pools on the floor below wall-mounted lights */
  for (const q of glows) { const g = c.createRadialGradient(q[0], q[1], 1, q[0], q[1], 22); g.addColorStop(0, 'rgba(255,170,70,.20)'); g.addColorStop(1, 'rgba(255,140,40,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(q[0] - 22, q[1] - 22, 44, 44); c.restore(); }
  /* building cast shadows (light from the north-west: shadow falls to the east and a thin band south) */
  for (const b of m.blds) {
    const x0 = b.x0 * TS, x1 = (b.x1 + 1) * TS, y0 = b.y0 * TS, yb = (b.y1 + 1) * TS - (b.castle ? 32 : 0), w = x1 - x0;
    c.fillStyle = 'rgba(0,0,0,.26)'; c.fillRect(x1, y0 + 20, 5, yb - y0 - 18); c.fillRect(x0 + 5, yb - 1, w, 3);
    c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x1 + 5, y0 + 30, 4, yb - y0 - 28); c.fillRect(x0 + 9, yb + 2, w, 2);
  }
  /* elongated cast shadows for tall props (decor is drawn y-sorted at runtime, its soft contact shadow is part of the sprite) */
  for (const d of decor) { if (d.cv) continue; const o = T.obj(d.key); if (!o || o.h < 34 || o.frames > 1) continue; const sh = T.shadow25(Math.min(14, Math.round(o.w * .3)), 3, .3); c.drawImage(sh, Math.round(d.x + o.h * .16 - sh.width / 2), Math.round(d.y - 1 - sh.height / 2)); }
  /* wall-top lips */
  if (!caps.length) return;
  const skip = new Set(); for (const d of decor) { if (d.cv) continue; skip.add(Math.floor(d.x / TS) + ',' + (Math.floor((d.y - 1) / TS) + 1)); } for (const f of flat) { const fx = Math.floor(f.x / TS), fy = Math.floor((f.y - 1) / TS); skip.add(fx + ',' + (fy + 1)); skip.add(fx + ',' + fy); skip.add(fx + ',' + (fy - 1)); } /* wall-mounted lights live on the wall tile itself: keep their flame clear of the lip */
  const rows = {}, st = m.capStat = { cand: caps.length, near: 0, skip: 0, spawn: 0 };
  const near2 = (x, y, r) => { const px = x * TS + 8, py = y * TS + 8, hit = (qx, qy) => Math.abs(qx - px) < r && Math.abs(qy - py) < r; for (const p of m.portals) if (!p.hidden && hit(p.x, p.y)) return 1; for (const n of m.npcs) if (hit((n.x + .5) * TS, (n.y + .5) * TS)) return 1; for (const ch of m.chests) if (hit(ch.x, ch.y)) return 1; return 0; };
  for (const q of caps) { if (near2(q.x, q.y - 1, 26)) { st.near++; continue; } if (skip.has(q.x + ',' + q.y)) { st.skip++; continue; } (rows[q.y] = rows[q.y] || []).push(q); }
  const CH = T.CAPH || 6;
  for (const yy in rows) {
    const r = rows[yy].sort((a, b) => a.x - b.x); let i = 0;
    while (i < r.length) {
      let j = i; while (j + 1 < r.length && r[j + 1].x === r[j].x + 1 && j - i < 23) j++;
      const n = j - i + 1, cvs = document.createElement('canvas'); cvs.width = n * TS; cvs.height = CH; const g = cvs.getContext('2d'); g.imageSmoothingEnabled = false;
      let any = false; for (let k = i; k <= j; k++) { const cp = T.cap25(m.opt && m.opt.tset && T.ext && T.ext[m.opt.tset] ? m.opt.tset : (T.themes.includes(m.theme) ? m.theme : ((D.THEME_FALLBACK && D.THEME_FALLBACK[m.theme]) || 'ash')), r[k].side, r[k].v); if (cp) { g.drawImage(cp, (k - i) * TS, 0); any = true; } }
      if (any) decor.push({ cv: cvs, dx: r[i].x * TS, dy: (+yy) * TS - CH, x: (r[i].x + n / 2) * TS, y: (+yy) * TS, ph: 0 });
      i = j + 1;
    }
  }
}
/* animated floor pieces (hazards, pads) + gate glows: drawn right after the baked map, camera-culled */
const GATEC = { edge: ['#9fd8ff', '#e8f6ff'], exit: ['#c8a8ff', '#fff'], dungeon: ['#ff6a3a', '#ffd0a0'], world: ['#ffe066', '#fff8d0'], arena: ['#ff5a8a', '#ffd0e0'], trial: ['#b06cff', '#f0d8ff'] };
SB.gateColor = p => (p.kind === 'inst' ? GATEC[p.inst && p.inst.k] || GATEC.trial : GATEC[p.kind] || GATEC.edge);
SB.drawMapAnim = function (ctx, m, cx, cy, vw, vh, t) {
  const T = SB.Tiles; if (!T || !T.hazard) return; const th = m.opt && m.opt.tset && T.ext && T.ext[m.opt.tset] ? m.opt.tset : T.themes.includes(m.theme) ? m.theme : ((D.THEME_FALLBACK && D.THEME_FALLBACK[m.theme]) || 'ash');
  if (m.hz && m.hz.length) {
    const fr = Math.floor(t * 5) % 4, tile = T.hazard(th, fr), hz = m.hz, c25 = T.hzComp && SB.cfg25 && SB.cfg25.on;
    let lo = 0, hi = hz.length; const y0 = cy - TS; while (lo < hi) { const md = (lo + hi) >> 1; if (hz[md].y <= y0) lo = md + 1; else hi = md; } /* hz is in y-major order: skip straight to the first visible row */
    for (let i = lo; i < hz.length; i++) { const h = hz[i]; if (h.y >= cy + vh) break; if (h.x > cx - TS && h.x < cx + vw) { if (c25 && (h.mk || h.lv)) { const a = h.cf || (h.cf = []); ctx.drawImage(a[fr] || (a[fr] = T.hzComp(h.th || th, fr, h.mk, h.lv)), h.x, h.y); } else ctx.drawImage(tile, h.x, h.y); } }
  }
  if (m.flatAnim) for (const f of m.flatAnim) if (!(f.portal && f.portal.hidden) && f.x > cx - 32 && f.x < cx + vw + 32 && f.y > cy - 32 && f.y < cy + vh + 48) T.drawObj(ctx, f.key, f.x, f.y, t);
  for (const p of m.portals) {
    if (p.hidden || p.kind === 'exit' || p.x < cx - 40 || p.x > cx + vw + 40 || p.y < cy - 40 || p.y > cy + vh + 40) continue;
    const col = SB.gateColor(p), x = Math.round(p.x), y = Math.round(p.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.16 + 0.07 * Math.sin(t * 3 + x); ctx.fillStyle = col[0]; ctx.beginPath(); ctx.ellipse(x, y + 4, 15, 9, 0, 0, 6.283); ctx.fill();
    ctx.globalAlpha = 0.5; ctx.fillStyle = col[1];
    for (let i = 0; i < 6; i++) { const a = t * 1.4 + i * 1.047, rr = 9 + (i % 2) * 3, ph = ((t * 0.7 + i * 0.37) % 1); ctx.fillRect(Math.round(x + Math.cos(a) * rr * 0.9), Math.round(y + 6 - ph * 22), 1, 2); }
    ctx.restore();
  }
};

/* icons for the extra materials (recoloured silhouettes of the originals) */
(function () {
  const I = SB.Icons; if (!I || !I.G) return;
  const VEN = ['.....bb.....', '....cbba....', '....bbbb....', '...cbbbba...', '..cbfbbbbba.', '.cbfbbbbbbba', '.cbbbbbbbbba', '.cbbbbbfbbba', '.bbbbbbbbbba', '..abbbbbbba.', '...aabbbaa..', '.....aaa....'];
  const FRO = ['.......cc.....', '......ccb.....', '..c...cbb..c..', '..cc..cbb.cc..', '..ccb.cbbbcb..', '..cbb.cbbbcb..', '..cbbbcbbbbb..', '...bbbcbbbba..', '...abbbbbbba..', '....abbbbba...', '.....abbba....', '......aba.....'];
  const HID = ['...cbbbb.....', '..cbbbbbbb.b.', '.cbbbbbbbbbb.', 'cbbbfbbbbbbba', 'cbbbbbbbbbbba', 'bbfbbbbbbbbba', 'bbbbbbbbbbba.', '.bbbbbbbbbba.', '.abbbbbbbaa..', '..aabbbbaa...', '....aaaa.....'];
  const MEA = ['...ccbbbb....', '..cbbbbbbbb..', '.cbfbbbbbbbb.', '.cbbbbbbfbbba', 'cbbbbbbbbbbba', 'cbbbbfbbbbbba', '.bbbbbbbbbba.', '.abbbbbbbbaa.', '..aabbbbbaa..', '....aaaaa....'];
  I.G('mat:scale', ['#3aa86a', '#1a5a38', '#d0ffd8'], VEN, {}); I.G('mat:ore', ['#8a8a96', '#4a4a56', '#f0f0f8'], FRO, {}); I.G('mat:prism', ['#c080ff', '#6030c0', '#ffe8ff'], FRO, {});
  I.G('mat:cog', ['#c8963a', '#6a4a18', '#ffe8a0'], HID, {}); I.G('mat:feather', ['#e8f0f8', '#8a9ab8', '#ffffff'], VEN, {}); I.G('mat:shroud', ['#c8c0a8', '#6a6450', '#f0ecd8'], MEA, {});
  I.G('mat:voidcore', ['#8a30d0', '#2a0a50', '#ff90ff'], FRO, {}); I.G('mat:sap', ['#e8a020', '#8a5a08', '#fff0a0'], VEN, {});
})();
/* ------------ pixel sprites ------------ */
const F = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
SB.drawCreature = function (c, e, x, y, t, flash) {
  const d = e.def, pal = flash ? ['#fff', '#fff', '#fff'] : d.pal, s = d.shape, sz = d.size, f = e.face != null && Math.cos(e.face) < 0 ? -1 : 1;
  const bob = Math.round(Math.sin(t * 6 + (e.ph || 0)) * 0.8);
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(f, 1);
  F(c, 'rgba(0,0,0,.35)', -sz, sz - 2, sz * 2, 3);
  const [A, B, C] = pal;
  if (s === 'imp') { F(c, A, -4, -5 + bob, 8, 8); F(c, B, -4, 1 + bob, 8, 2); F(c, A, -5, -8 + bob, 2, 3); F(c, A, 3, -8 + bob, 2, 3); F(c, C, -2, -3 + bob, 1, 1); F(c, C, 1, -3 + bob, 1, 1); F(c, B, -4, 3, 2, 2); F(c, B, 2, 3, 2, 2); }
  else if (s === 'skel') { F(c, A, -3, -7 + bob, 6, 5); F(c, B, -2, -5 + bob, 1, 1); F(c, B, 1, -5 + bob, 1, 1); F(c, A, -2, -2 + bob, 4, 5); F(c, B, -3, -1 + bob, 6, 1); F(c, B, -2, 3, 1, 3); F(c, B, 1, 3, 1, 3); F(c, '#8a5a2b', 3, -6 + bob, 1, 9); }
  else if (s === 'hound') { F(c, A, -6, -3 + bob, 11, 5); F(c, B, -6, 2, 2, 3); F(c, B, 2, 2, 2, 3); F(c, A, 3, -6 + bob, 5, 5); F(c, C, 6, -5 + bob, 1, 1); F(c, C, -7, -4 + bob, 2, 2); }
  else if (s === 'brute') { F(c, A, -7, -8 + bob, 14, 12); F(c, B, -7, 1 + bob, 14, 3); F(c, A, -4, -12 + bob, 8, 5); F(c, C, -3, -10 + bob, 2, 1); F(c, C, 1, -10 + bob, 2, 1); F(c, B, -9, -5 + bob, 3, 8); F(c, B, 6, -5 + bob, 3, 8); F(c, B, -5, 4, 3, 4); F(c, B, 2, 4, 3, 4); }
  else if (s === 'ghost') { F(c, A, -4, -8 + bob, 8, 9); F(c, B, -5, 0 + bob, 10, 4); F(c, A, -3, 4 + bob, 2, 3); F(c, A, 1, 4 + bob, 2, 3); F(c, C, -2, -5 + bob, 1, 2); F(c, C, 1, -5 + bob, 1, 2); }
  else if (s === 'knight') { F(c, A, -4, -11 + bob, 8, 6); F(c, B, -3, -9 + bob, 6, 1); F(c, A, -6, -5 + bob, 12, 9); F(c, B, -6, 0 + bob, 12, 2); F(c, C, -1, -5 + bob, 2, 8); F(c, B, -4, 4, 3, 4); F(c, B, 1, 4, 3, 4); F(c, '#aaa', 6, -9 + bob, 2, 12); }
  else if (s === 'bat') { const w = Math.round(Math.sin(t * 18) * 2); F(c, A, -2, -3, 4, 5); F(c, B, -8, -4 + w, 6, 3); F(c, B, 2, -4 + w, 6, 3); F(c, C, -1, -2, 1, 1); F(c, C, 1, -2, 1, 1); }
  else if (s === 'cultist') { F(c, A, -4, -8 + bob, 8, 13); F(c, B, -5, 2 + bob, 10, 4); F(c, '#111', -2, -6 + bob, 4, 3); F(c, C, -1, -5 + bob, 1, 1); F(c, C, 1, -5 + bob, 1, 1); F(c, '#c9a227', 4, -9 + bob, 1, 12); }
  else if (s === 'spider') { F(c, A, -4, -3 + bob, 8, 6); F(c, B, -7, -4, 3, 1); F(c, B, 4, -4, 3, 1); F(c, B, -7, 3, 3, 1); F(c, B, 4, 3, 3, 1); F(c, C, -2, -2 + bob, 1, 1); F(c, C, 1, -2 + bob, 1, 1); }
  else if (s === 'boss') { F(c, A, -12, -16 + bob, 24, 22); F(c, B, -12, 2 + bob, 24, 6); F(c, A, -7, -24 + bob, 14, 9); F(c, C, -5, -20 + bob, 3, 2); F(c, C, 2, -20 + bob, 3, 2); F(c, C, -9, -28 + bob, 3, 6); F(c, C, 6, -28 + bob, 3, 6); F(c, B, -16, -10 + bob, 5, 16); F(c, B, 11, -10 + bob, 5, 16); F(c, B, -9, 8, 6, 6); F(c, B, 3, 8, 6, 6); F(c, C, -4, -8 + bob, 8, 3); }
  c.restore();
};
SB.drawPlayer = function (c, p, x, y, t, flash) {
  const col = flash ? '#fff' : D.CLASSES[p.cls].color, dark = flash ? '#fff' : '#222', skin = flash ? '#fff' : '#e8c39e';
  const moving = (p.vx * p.vx + p.vy * p.vy) > 4, bob = moving ? Math.round(Math.sin(t * 14)) : 0;
  const f = Math.cos(p.face) < 0 ? -1 : 1;
  c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(f, 1);
  F(c, 'rgba(0,0,0,.35)', -5, 3, 10, 3);
  F(c, dark, -3, 2 + (bob ? 0 : 0), 2, 3); F(c, dark, 1, 2 - bob, 2, 3);
  F(c, col, -4, -5 + bob, 8, 8); F(c, 'rgba(0,0,0,.25)', -4, 0 + bob, 8, 2);
  F(c, skin, -3, -10 + bob, 6, 5); F(c, p.cls === 'mage' ? '#ddd' : p.cls === 'archer' ? '#3a2a1a' : '#5a3a1a', -3, -11 + bob, 6, 2);
  F(c, '#111', 1, -8 + bob, 1, 1);
  if (p.cls === 'mage') F(c, col, -4, -13 + bob, 8, 2);
  if (p.cls === 'swordsman') { F(c, '#aaa', -4, -12 + bob, 8, 2); }
  c.restore();
  // weapon follows the aim angle
  const wt = p.st.wprof || 'sword', a = p.act && p.act.type === 'attack' ? p.act.ang + Math.sin(Math.min(1, p.act.t / Math.max(0.05, p.act.dur)) * Math.PI) * (p.act.idx % 2 ? -0.9 : 0.9) : p.face;
  c.save(); c.translate(Math.round(x), Math.round(y - 3)); c.rotate(a);
  const wc = flash ? '#fff' : (p.wcol || '#cfd8dc');
  if (wt === 'bow') { F(c, '#8a5a2b', 6, -6, 2, 12); F(c, '#ddd', 6, -6, 1, 12); }
  else if (wt === 'staff') { F(c, '#8a5a2b', 2, -1, 12, 2); F(c, flash ? '#fff' : '#ff7ad9', 14, -2, 3, 4); }
  else if (wt === 'spear') { F(c, '#8a5a2b', 2, -1, 18, 1); F(c, wc, 20, -2, 5, 3); }
  else if (wt === 'axe') { F(c, '#8a5a2b', 2, -1, 11, 2); F(c, wc, 11, -5, 4, 9); }
  else if (wt === 'dagger') { F(c, wc, 4, -1, 8, 2); F(c, '#654', 2, -1, 2, 2); }
  else { F(c, '#654', 2, -1, 3, 2); F(c, wc, 5, -1, 11, 2); F(c, '#c9a227', 4, -3, 1, 6); }
  c.restore();
};
SB.drawNpc = function (c, n, x, y, t) {
  if (n.dummy) { F(c, 'rgba(0,0,0,.35)', -5 + x, y + 5, 10, 3); F(c, '#8a5a2b', x - 1, y - 9, 2, 14); F(c, '#c9a227', x - 6, y - 9, 12, 3); F(c, '#b88a5a', x - 4, y - 6, 8, 9); F(c, '#d33', x - 1, y - 3, 2, 2); return; }
  const bob = Math.round(Math.sin(t * 2 + n.x) * 0.7);
  F(c, 'rgba(0,0,0,.35)', x - 5, y + 3, 10, 3); F(c, n.col, x - 4, y - 5 + bob, 8, 9); F(c, '#e8c39e', x - 3, y - 10 + bob, 6, 5); F(c, 'rgba(0,0,0,.3)', x - 3, y - 11 + bob, 6, 2);
  c.fillStyle = '#fff'; c.font = '8px sans-serif'; c.textAlign = 'center'; c.fillText(n.ico || '', x, y - 13 + bob);
};
SB.drawMerc = function (c, m, x, y, t, flash) {
  const col = flash ? '#fff' : D.MERCS[m.type].color;
  F(c, 'rgba(0,0,0,.35)', x - 5, y + 3, 10, 3); F(c, col, x - 4, y - 5, 8, 9); F(c, flash ? '#fff' : '#e8c39e', x - 3, y - 10, 6, 5);
  if (m.type === 'tank') F(c, flash ? '#fff' : '#aab', x - 8, y - 5, 4, 9); else if (m.type === 'healer') F(c, flash ? '#fff' : '#fff', x + 4, y - 11, 1, 14); else F(c, flash ? '#fff' : '#ccc', x + 4, y - 9, 2, 11);
};
})();
