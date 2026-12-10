/* SINBOUND world: map generation, tile baking, pixel-art sprite drawing */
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
const hash = (x, y) => { let h = (x * 73856093) ^ (y * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

SB.tileAt = (m, px, py) => { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return 1; return m.t[ty * m.w + tx]; };
SB.solidAt = (m, px, py) => { const v = SB.tileAt(m, px, py); return v === 1 || v === 3; };

SB.makeMap = function (zone, o) {
  o = o || {};
  const Z = D.ZONES[zone]; const w = o.w || Z.w, h = o.h || Z.h; const rng = SB.makeRng(o.seed || 12345);
  const rr = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const m = { id: zone, w, h, t: new Uint8Array(w * h), theme: Z.theme, spawns: [], npcs: [], portals: [], doors: [], blds: [], chests: [], pw: w * TS, ph: h * TS };
  const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < w && y < h) m.t[y * w + x] = v; };
  const rect = (x0, y0, x1, y1, v) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, v); };
  const border = n => { for (let i = 0; i < n; i++) { rect(0, i, w - 1, i, 1); rect(0, h - 1 - i, w - 1, h - 1 - i, 1); rect(i, 0, i, h - 1, 1); rect(w - 1 - i, 0, w - 1, h - 1, 1); } };
  const blob = (cx, cy, r, v, p) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && rng() < (p || 1)) set(cx + x, cy + y, v); };
  const clearAround = (cx, cy, r) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) { const X = cx + x, Y = cy + y; if (X > 1 && Y > 1 && X < w - 2 && Y < h - 2) set(X, Y, 0); } };
  m.rect = rect; m.set = set;
  if (zone === 'town') {
    border(2);
    const xs = [8, 14, 20, 26, 32]; // buildings behind NPCs
    const cols = ['#6b3d2e', '#3d4a6b', '#5b4a2a', '#4a2d5b', '#2d5b4a'];
    xs.forEach((x, i) => { rect(x - 2, 4, x + 2, 6, 1); m.blds.push({ x0: x - 2, y0: 4, x1: x + 2, y1: 6, col: cols[i] }); });
    rect(20, 12, 22, 14, 1); m.blds.push({ x0: 20, y0: 12, x1: 22, y1: 14, col: '#4a6b7a', fountain: true });
    const keys5 = ['shop', 'smith', 'stash', 'portalhall', 'guild']; m.blds.forEach((b, i) => { if (!b.fountain) b.key = keys5[i % 5]; });
    m.noDecor = new Set();
    const extra = [['merc', 6, 13, '#7a5a3a'], ['awaken', 12, 13, '#4a3a6b'], ['quest', 25, 11, '#6b5a2a'], ['arena', 34, 13, '#6b2a3a'], ['rewards', 29, 18, '#6b6a2a']];
    for (const [k, x0, y0, col] of extra) { rect(x0 - 1, y0 - 1, x0 + 5, y0 + 3, 0); rect(x0, y0, x0 + 4, y0 + 2, 1); m.blds.push({ x0, y0, x1: x0 + 4, y1: y0 + 2, col, key: k }); }
    // solid props (stalls, well, ...): block their base tile so they behave like the crates they look like
    m.props = [['market_stall_blue', 26, 21], ['market_stall_green', 5, 21], ['market_stall_red', 18, 20], ['well', 30, 9], ['campfire', 10, 10]];
    for (const [k, tx, ty] of m.props) { rect(tx - 1, ty - 1, tx + 1, ty + 1, 0); if (k !== 'campfire') { set(tx, ty, 1); m.noDecor.add(ty * w + tx); } }
    for (let i = 0; i < 14; i++) { const x = rr(4, w - 5), y = rr(8, h - 4); if (Math.abs(x - 21) < 6 && y < 18) continue; if (Math.abs(x - 22) < 3 && y > 18) continue; blob(x, y, 1, 1); }
    clearAround(22, 22, 5);
    m.spawn = { x: 22 * TS, y: 21 * TS };
    m.npcs = [
      { id: 'vendor', x: 8, y: 8, col: '#d4a017', ico: '$' }, { id: 'smith', x: 14, y: 8, col: '#c0392b', ico: '⚒' }, { id: 'stash', x: 20, y: 8, col: '#8e7a3b', ico: '▣' },
      { id: 'portal', x: 26, y: 8, col: '#8e44ad', ico: '◎' }, { id: 'guild', x: 32, y: 8, col: '#16a085', ico: '⚑' },
      { id: 'merc', x: 8, y: 17, col: '#7f8fa6', ico: '⚔' }, { id: 'arena', x: 36, y: 17, col: '#e84393', ico: '♛' },
      { id: 'quest', x: 27, y: 15, col: '#f1c40f', ico: '!' }, { id: 'rewards', x: 33, y: 22, col: '#fdcb6e', ico: '✦' },
      { id: 'dummy', x: 12, y: 23, dummy: 1 }, { id: 'dummy', x: 16, y: 23, dummy: 2 }, { id: 'awaken', x: 14, y: 17, col: '#ecf0f1', ico: '☼' }
    ];
  } else if (zone === 'plains' || zone === 'ruins') {
    border(2);
    const n = Math.floor(w * h / 70);
    for (let i = 0; i < n; i++) blob(rr(3, w - 4), rr(3, h - 4), rr(1, 3), 1, 0.85);
    const hz = Z.hazard;
    for (let i = 0; i < 9; i++) blob(rr(14, w - 6), rr(4, h - 5), rr(2, 4), 2, 0.9);
    const sx = 5, sy = Math.floor(h / 2);
    clearAround(sx, sy, 6);
    m.spawn = { x: sx * TS + 8, y: sy * TS + 8 };
    m.portals.push({ x: sx * TS + 8, y: (sy - 2) * TS + 8, to: 'town', label: 'exit' });
    for (let i = 0; i < Z.count; i++) {
      for (let tries = 0; tries < 30; tries++) {
        const x = rr(10, w - 4), y = rr(3, h - 4); if (m.t[y * w + x] !== 0) continue;
        const f = U.clamp((x - 8) / (w - 14), 0, 1); m.spawns.push({ x: x * TS + 8, y: y * TS + 8, f }); break;
      }
    }
  } else if (zone === 'dungeon' || zone === 'worldboss' || zone === 'world' || zone === 'arena') {
    const kind = o.room || (zone === 'arena' ? 'arena' : 'boss');
    border(2);
    const cx = Math.floor(w / 2), cy = Math.floor(h / 2);
    const np = kind === 'arena' ? 4 : kind === 'boss' ? 6 : rr(5, 9);
    for (let i = 0; i < np; i++) {
      let x, y, ok = false;
      for (let t = 0; t < 30 && !ok; t++) { x = rr(6, w - 7); y = rr(4, h - 5); ok = Math.abs(y - cy) > 3 || Math.abs(x - cx) > 6; if (x < 7 || x > w - 8) ok = ok && Math.abs(y - cy) > 4; }
      if (ok) rect(x, y, x + 1, y + 1, 1);
    }
    if (kind === 'treasure') { for (let i = 0; i < 6; i++) blob(rr(8, w - 9), rr(4, h - 5), 1, 2, 1); }
    m.spawn = { x: 4 * TS, y: cy * TS + 8 };
    if (zone === 'arena') { m.spawn = { x: 5 * TS, y: cy * TS }; m.botSpawn = { x: (w - 6) * TS, y: cy * TS }; }
    if (kind === 'boss' && zone !== 'arena') { m.bossSpawn = { x: (w - 10) * TS, y: cy * TS }; }
    if (zone === 'dungeon' && kind !== 'boss') { for (let y = cy - 2; y <= cy + 1; y++) { rect(w - 2, y, w - 1, y, 3); } m.doors = [{ tx: w - 1, ty: cy - 1, open: false }]; }
    if (kind === 'treasure') m.chests.push({ x: (w - 8) * TS, y: cy * TS, open: false });
    if (kind !== 'arena') { clearAround(4, cy, 3); }
    if (zone === 'arena') clearAround(5, cy, 3), clearAround(w - 6, cy, 3);
    // enemy spawn candidates
    const cnt = kind === 'boss' || kind === 'arena' ? 0 : kind === 'elite' ? 9 : kind === 'treasure' ? 4 : 8;
    for (let i = 0; i < cnt; i++) for (let t = 0; t < 30; t++) { const x = rr(10, w - 5), y = rr(3, h - 4); if (m.t[y * w + x] === 0) { m.spawns.push({ x: x * TS + 8, y: y * TS + 8, f: 0.5 }); break; } }
    if (zone !== 'arena') m.portals.push({ x: 3 * TS, y: (cy - 3) * TS, to: 'town', label: 'exit', hidden: kind !== 'boss' ? true : false });
  }
  // connectivity guarantee: every NPC / spawn must be reachable from the player spawn (no sealed pockets)
  const flood = () => { const seen = new Uint8Array(w * h); if (!m.spawn) return seen; const sx = Math.floor(m.spawn.x / TS), sy = Math.floor(m.spawn.y / TS), st = [[sx, sy]]; seen[sy * w + sx] = 1;
    while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h || seen[Y * w + X]) continue; const v = m.t[Y * w + X]; if (v !== 0 && v !== 2 && v !== 4) continue; seen[Y * w + X] = 1; st.push([X, Y]); } } return seen; };
  if (zone === 'town') {
    m.npcs.forEach(n => clearAround(n.x, n.y + 1, 2));
    let seen = flood();
    for (const n of m.npcs) if (!seen[(n.y + 1) * w + n.x]) { const tx = Math.floor(m.spawn.x / TS), ty = Math.floor(m.spawn.y / TS); const yy = n.y + 1; for (let x = Math.min(n.x, tx); x <= Math.max(n.x, tx); x++) set(x, yy, 0); for (let y = Math.min(yy, ty); y <= Math.max(yy, ty); y++) set(tx, y, 0); seen = flood(); }
  } else if (m.spawns.length && m.spawn) { const seen = flood(); m.spawns = m.spawns.filter(sp => seen[Math.floor(sp.y / TS) * w + Math.floor(sp.x / TS)]); }
  SB.bakeMap(m);
  return m;
};

SB.bakeFlat = function (m) {
  const th = TH[m.theme] || TH.ash;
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
      if (r < 0.06) { c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x * TS + 4, y * TS + 5, 2, 2); }
      if (v === 2) { c.fillStyle = th.hz[0]; c.fillRect(x * TS, y * TS, TS, TS); c.fillStyle = th.hz[1]; c.fillRect(x * TS + (x * 5 + y * 3) % 8, y * TS + (x * 7 + y) % 9, 4, 3); }
      if (v === 4) { c.fillStyle = 'rgba(255,220,120,.25)'; c.fillRect(x * TS, y * TS, TS, TS); }
    }
  }
  for (const b of m.blds) {
    const x = b.x0 * TS, y = b.y0 * TS, w = (b.x1 - b.x0 + 1) * TS, h = (b.y1 - b.y0 + 1) * TS;
    c.fillStyle = '#1a1512'; c.fillRect(x, y, w, h);
    c.fillStyle = b.col; c.fillRect(x + 1, y + 1, w - 2, h - 8);
    c.fillStyle = 'rgba(0,0,0,.28)'; for (let i = 0; i < w; i += 8) c.fillRect(x + i, y + 1, 2, h - 8);
    c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(x + 1, y + 1, w - 2, 3);
    if (b.fountain) { c.fillStyle = '#7ec8e3'; c.fillRect(x + 6, y + 6, w - 12, h - 12); }
    else { c.fillStyle = '#0b0807'; c.fillRect(x + w / 2 - 5, y + h - 14, 10, 14); }
  }
  m.cache = cv;
};

/* ------------ tileset-driven bake (SB.Tiles from tiles.js); falls back to the flat renderer if unavailable ------------ */
SB.bakeMap = function (m) {
  const T = SB.Tiles;
  if (!T || !T.floor || !T.wall || !T.hazard) return SB.bakeFlat(m);
  try { bakeArt(m, T); } catch (e) { m.decor = []; m.flatAnim = []; m.hz = []; SB.bakeFlat(m); }
};
function bakeArt(m, T) {
  const th = T.themes.includes(m.theme) ? m.theme : 'ash', W = m.w, H = m.h;
  const cv = document.createElement('canvas'); cv.width = W * TS; cv.height = H * TS; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
  const vAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 1 : m.t[y * W + x];
  const flr = (x, y) => { const v = vAt(x, y); return v === 0 || v === 2 || v === 4; };
  const border = (x, y) => x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
  const field = m.id === 'plains' || m.id === 'ruins' || m.id === 'town';
  const inBld = (x, y) => m.blds.some(b => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
  const decor = m.decor = [], flat = m.flatAnim = [], hz = m.hz = [];
  const H1 = (x, y, k) => hash(x * 31 + (k || 0) * 17, y * 57 + (k || 0) * 5);
  const solidSets = { plains: ['tree_ash', 'tree_dead', 'boulder', 'rock_c', 'tree_gnarled', 'stalagmite', 'bush_thorn', 'boulder'], ruins: ['tree_pine', 'tree_gnarled', 'pillar_broken', 'pillar', 'pillar_short', 'rubble', 'statue_angel_broken', 'tombstone_cross', 'sarcophagus', 'boulder', 'crystal_blue'], town: ['crate_stack', 'barrel_pair', 'rock_b', 'hay_bale', 'sack_pile', 'wheelbarrow', 'crate_stack'] };
  const smallSets = { ash: ['grass_ash', 'grass_ash', 'rock_a', 'bones_pile', 'scorch_decal', 'cracks_decal', 'ash_pile'], ruin: ['grass_tuft_a', 'mushrooms', 'rubble', 'puddle', 'bones_pile', 'blood_decal_a', 'grass_tuft_b'], town: ['flowers_pale', 'puddle', 'grass_tuft_b'], keep: ['blood_decal_a', 'blood_decal_b', 'bones_pile', 'skull_pile', 'cracks_decal', 'rubble'], lair: ['rubble', 'cracks_decal', 'bones_pile', 'gold_pile'], arena: ['blood_decal_a', 'blood_decal_b', 'bones_pile', 'rock_a', 'cracks_decal'] };
  // keep decorations away from interactive points
  const pts = []; if (m.spawn) pts.push([m.spawn.x, m.spawn.y]); for (const p of m.portals) pts.push([p.x, p.y]); for (const n of m.npcs) pts.push([(n.x + 0.5) * TS, (n.y + 0.5) * TS]); for (const ch of m.chests) pts.push([ch.x, ch.y]); for (const sp of m.spawns) pts.push([sp.x, sp.y]); if (m.bossSpawn) pts.push([m.bossSpawn.x, m.bossSpawn.y]);
  const near = (x, y, r) => pts.some(q => Math.abs(q[0] - (x * TS + 8)) < r && Math.abs(q[1] - (y * TS + 8)) < r);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = vAt(x, y), r = H1(x, y), vr = Math.floor(r * 64);
    if (v === 1 || v === 3) {
      if (!border(x, y) && field && v === 1 && !inBld(x, y)) {
        c.drawImage(T.floor(th, vr), x * TS, y * TS);
        if (m.noDecor && m.noDecor.has(y * W + x)) continue;
        const set = solidSets[m.id], k = H1(x, y, 3), nWall = [[1, 0], [-1, 0], [0, 1], [0, -1]].reduce((a, d) => a + (flr(x + d[0], y + d[1]) ? 0 : 1), 0);
        const key = nWall >= 4 && k < 0.6 && m.id !== 'town' ? set[Math.floor(H1(x, y, 4) * 2)] : set[2 + Math.floor(H1(x, y, 5) * (set.length - 2))];
        decor.push({ key: key || set[0], x: x * TS + 8, y: y * TS + 15, ph: r * 9 });
        continue;
      }
      if (inBld(x, y)) { c.drawImage(T.floor(th, vr), x * TS, y * TS); continue; }
      const mask = (flr(x, y - 1) ? 1 : 0) | (flr(x + 1, y) ? 2 : 0) | (flr(x, y + 1) ? 4 : 0) | (flr(x - 1, y) ? 8 : 0);
      c.drawImage(T.wall(th, mask, vr), x * TS, y * TS);
      if (v === 3 && T.door) c.drawImage(T.door(th, false), x * TS, y * TS);
      if ((mask & 4) && th !== 'town' && th !== 'ash' && H1(x, y, 9) < 0.07 && T.obj('torch_wall')) flat.push({ key: 'torch_wall', x: x * TS + 8, y: y * TS + 15 });
      continue;
    }
    c.drawImage(T.floor(th, vr), x * TS, y * TS);
    if (v === 2) { c.drawImage(T.hazard(th, 0), x * TS, y * TS); hz.push({ x: x * TS, y: y * TS }); continue; }
    const wl = (X, Y) => !flr(X, Y) && !(field && !border(X, Y) && !inBld(X, Y));
    const wm = (wl(x, y - 1) ? 1 : 0) | (wl(x + 1, y) ? 2 : 0) | (wl(x, y + 1) ? 4 : 0) | (wl(x - 1, y) ? 8 : 0);
    if (wm && T.floorShade) c.drawImage(T.floorShade(th, wm), x * TS, y * TS);
    if (v === 4 && T.door) { c.drawImage(T.door(th, true), x * TS, y * TS); continue; }
    // medium set dressing (visual only): leaning on walls in dungeons, scattered in the open in fields
    if (v === 0 && !near(x, y, 40)) {
      const medSets = { keep: ['brazier', 'chains_hanging', 'cage', 'sarcophagus', 'statue_knight', 'torch_stand', 'banner_red', 'weapon_rack', 'crate', 'barrel', 'spike_trap', 'pedestal'], lair: ['pillar', 'crystal_blue', 'crystal_red', 'altar', 'banner_gold', 'brazier', 'statue_angel_broken', 'obelisk', 'pillar_short', 'pedestal'], arena: ['arena_weapons_rack', 'banner_red', 'arena_post', 'spike_trap', 'torch_stand', 'barrel_pair', 'hay_bale', 'weapon_rack'] };
      const fieldMed = { ash: ['bush_dry', 'bush_thorn', 'stump', 'log_fallen', 'ribcage', 'skull_pile', 'cart', 'campfire', 'stalagmite'], ruin: ['tombstone_a', 'tombstone_b', 'tombstone_cross', 'grave_mound', 'mushrooms', 'crystal_blue', 'bush_dry', 'stump', 'log_fallen'], town: [] };
      const openSets = { keep: ['crate', 'barrel', 'sack', 'rubble', 'stalagmite'], lair: ['crystal_blue', 'crystal_red', 'rubble', 'pillar_short', 'sack_pile'], arena: ['barrel', 'hay_bale', 'sack', 'rock_b'] };
      if (!wm && openSets[th] && H1(x, y, 13) < 0.014) { const os = openSets[th], key = os[Math.floor(H1(x, y, 14) * os.length)]; if (T.obj(key)) decor.push({ key, x: x * TS + 8, y: y * TS + 15, ph: r * 9 }); }
      const ms = medSets[th]; const rate = ms ? (wm & 1 ? 0.12 : 0) : (fieldMed[th] && fieldMed[th].length ? 0.016 : 0);
      if (H1(x, y, 11) < rate) { const key = (ms || fieldMed[th])[Math.floor(H1(x, y, 12) * (ms || fieldMed[th]).length)]; if (T.obj(key)) decor.push({ key, x: x * TS + 8, y: y * TS + 15, ph: r * 9 }); }
    }
    // small deterministic ground decor (visual only)
    const dens = th === 'town' ? 0.012 : 0.045;
    if (v === 0 && r < dens && !wm && !near(x, y, 36)) { const set = smallSets[th] || smallSets.ash, key = set[Math.floor(H1(x, y, 7) * set.length)]; if (T.obj(key)) { const o = T.obj(key); if (o.frames > 1) flat.push({ key, x: x * TS + 8, y: y * TS + 13 }); else T.drawObj(c, key, x * TS + 8, y * TS + 13, 0); } }
  }
  // town: facades, fountain, props
  if (m.id === 'town') {
    const bk = ['shop', 'smith', 'stash', 'portalhall', 'guild']; let bi = 0;
    for (const b of m.blds) {
      const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1;
      if (b.fountain) { if (T.obj('fountain')) { const o = T.obj('fountain'); if (o.frames > 1) flat.push({ key: 'fountain', x: (b.x0 + bw / 2) * TS, y: (b.y1 + 1) * TS - 2 }); else T.drawObj(c, 'fountain', (b.x0 + bw / 2) * TS, (b.y1 + 1) * TS - 2, 0); } }
      else if (T.building) { const cvb = T.building(bk[bi++ % bk.length], bw, bh, b.col); if (cvb) c.drawImage(cvb, b.x0 * TS, b.y0 * TS); }
    }
    const P = (key, tx, ty, ox, oy) => { if (T.obj(key)) decor.push({ key, x: tx * TS + 8 + (ox || 0), y: ty * TS + 15 + (oy || 0), ph: tx }); };
    for (const [k, tx, ty] of (m.props || [])) P(k, tx, ty);
    P('arena_post', 33, 16); P('arena_post', 39, 16); P('signpost', 31, 16); P('torch_stand', 18, 16); P('torch_stand', 26, 16); P('lantern_post', 17, 13); P('lantern_post', 24, 10); P('banner_red', 6, 10); P('banner_blue', 38, 10);
    P('weapon_rack', 14, 22); P('water_trough', 3, 15); P('tombstone_cross', 40, 25); P('statue_knight', 22, 9); P('cart', 38, 22); P('sack_pile', 12, 21);
  }
  if (m.id === 'world' && m.bossSpawn && T.obj('throne')) decor.push({ key: 'throne', x: Math.min(W * TS - 40, m.bossSpawn.x + 56), y: m.bossSpawn.y + 14, ph: 0 });
  for (const p of m.portals) if (T.obj('portal_pad')) flat.push({ key: 'portal_pad', x: p.x, y: p.y + 10, portal: p });
  decor.sort((a, b) => a.y - b.y);
  m.cache = cv;
}
// animated floor pieces (hazards, torches, pads): drawn right after the baked map, camera-culled
SB.drawMapAnim = function (ctx, m, cx, cy, vw, vh, t) {
  const T = SB.Tiles; if (!T || !T.hazard) return; const th = T.themes.includes(m.theme) ? m.theme : 'ash';
  if (m.hz && m.hz.length) { const fr = Math.floor(t * 5) % 4, tile = T.hazard(th, fr); for (const h of m.hz) if (h.x > cx - TS && h.x < cx + vw && h.y > cy - TS && h.y < cy + vh) ctx.drawImage(tile, h.x, h.y); }
  if (m.flatAnim) for (const f of m.flatAnim) if (!(f.portal && f.portal.hidden) && f.x > cx - 32 && f.x < cx + vw + 32 && f.y > cy - 32 && f.y < cy + vh + 48) T.drawObj(ctx, f.key, f.x, f.y, t);
};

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
