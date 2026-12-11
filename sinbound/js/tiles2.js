/* SINBOUND tiles2: 22 new tile themes + their object sets + town assets + buildings. Generated in code, baked lazily per theme/key.
   Uses the helper kit exported by tiles.js (SB.Tiles._kit). Deterministic, no Math.random.

   ============================ KEY TABLE (for the MAPS agent) ============================
   SCALE: player ~27px tall, tile 16px. Objects are canvases drawn with SB.Tiles.drawObj(ctx,key,x,y,t) where (x,y) = the FOOT/BASE point
   (bottom-centre of the object, on the ground). For tile (tx,ty) the usual base point is (tx*16+8, ty*16+15). SB.Tiles.obj(key) -> {cv,w,h,frames,fps,ax,ay}|null (always guard).
   Block-type objects (solid) visually occupy about ceil(w/16) tiles wide; collision is up to the map code (use 1 tile for trees/rocks, w/16 for big ones).

   THEMES (ids): old  town ash ruin keep lair arena
                 new  forest snow desert swamp coast volcano crystal graveyard meadow canyon jungle icecave mine mansion sunken void sky clockwork mushroom autumn sandruin bog
   API per theme (all 22 new + 6 old): SB.Tiles.floor(theme,v) floorShade(theme,mask) wall(theme,mask,v) hazard(theme,frame) door(theme,open)
   SB.Tiles.themeInfo[theme] = {name:{en,th}, ground:'#rrggbb', wallc:'#rrggbb', accent:'#rrggbb', hazard:'water'|'lava'|...}   (minimap / world map colours)
   SB.Tiles.deco[theme] = {solid:[keys], med:[keys], open:[keys], small:[keys], wall:[keys], hazardName:'water'|'lava'|...}   (old themes included; keys are SB.Tiles.obj keys)
   Every key of deco[theme] is prefixed '<theme>_' for the 22 new themes (old themes list their legacy keys). SB.Tiles.decoKeys(theme) -> flat array.

   BUILDINGS: SB.Tiles.building(key, wTiles, hTiles[, roofColour]) -> canvas (wTiles*16 x hTiles*16) drawn at the footprint's TOP-LEFT (tx*16, ty*16).
     The facade fills the whole rectangle; the DOOR is at the bottom centre (door 14x26px; door bottom = rect bottom-3px; the entrance stoop is the bottom row).
     Any size >= 3x4 works (smaller is clamped; unknown keys fall back to legacy 'house'); recommended sizes (w x h tiles):
       castle 14x8 (central gate: opening 2 tiles wide at tx=6..7 (0-based), drawbridge runs down the bottom 2 rows; towers at both ends; banners)
       house_a 5x5 (red gable, timber)      house_b 5x5 (blue slate, stone, chimney)   house_c 4x4 (thatched green cottage)
       house_d 5x6 (tall 2-storey, orange tiles, balcony)   house_e 4x5 (purple/teal, flower box)   house_f 6x5 (long house, brown roof, annex)
       inn 7x6   church 6x7   shop 5x5   smith 6x5   stash 5x5   guild 7x6   merc 6x5   arena 8x7   quest 5x5   rewards 5x5   awaken 5x6   house 5x5   portalhall 6x6 (legacy, kept)
       extra: tower 3x5  gatehouse 4x5 (stone twin towers + glowing arch)  hut 3x4   (SB.Tiles.buildingSizes = recommended size table; SB.Tiles.townKeys() lists everything)
       castle: arch opening 32px wide at px x=96..127, 48px tall; its ground line is 2 rows (32px) above the canvas bottom (the drawbridge fills the last 2 rows).
   GROUND TILES for the town (tile images, 16x16): SB.Tiles.ground(name, v)  -- name: 'grass' v0..11, 'road' v0..11 (cobbled), 'plaza' v0..11 (pale paving), 'plaza_ring' v0..11 (gold/dark ring pattern),
       'yard' v0..11 (training-yard packed sand with chalk marks), 'flowerfield' v0..11, 'road_edge'/'plaza_edge'/'yard_edge' with v=mask (bits N=1 E=2 S=4 W=8 = that neighbour is NOT road/plaza/yard; draws kerb + grass fringe).
       SB.Tiles.townDeco keys are in deco.town below (prefix town_).
   TOWN OBJECTS  SB.Tiles.deco.town.{solid,med,open,small,wall}  (all prefixed 'town_'; sizes = content w x h px; * = animated frames; base point = bottom-centre)
     solid: lamp 14x44* lamp_double 30x46* banner_pole 18x52* well 32x30 statue_hero 28x42 statue_angel 28x50 fountain_big 78x62* (use ~5x4 tiles)
            tree_oak 40x52 tree_birch 30x50 tree_cypress 18x54 tree_round 26x36  stall_fruit|cloth|potion|weapon|fish|bread 36x34 (6 distinct, ~2.5 tiles wide)
            dummy_wood|straw|armor|target|iron|magic*|post  (all ~player height 26px)  yard_gate 52x40 yard_sign 26x34 castle_brazier 20x40* trough 28x16
     med:   bench 30x18 bench_side 16x28 barrels 30x20 crates 28x24 cart 40x26 signpost 22x32 noticeboard 34x38 planter 18x22 hedge_s 18x14 hedge_l 50x16
            dummy_rack 30x28 yard_fence_h 34x18 (1 tile wide pitch 2) yard_fence_v 12x36
     small: plaza_ring 144x144 (flat decal, anchor = CENTRE of the ring: drawObj at (cx, cy+72)), flowerbed_red|yellow|blue 36x16, hay_pile 24x12, puddle_cobble 20x8, flowers_town 16x12
     wall:  castle_banner 18x40*
   Legacy object keys used by world.js (fountain, lantern_post, market_stall_*, statue_knight, ...) still exist unchanged (a few were shrunk: barrel, chest, fence_h, tufts, tombstone_cross).
   ========================================================================================= */
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const wp = (P, x, y, c) => P.px(md(x, 16), md(y, 16), c);
const gp = (P, x, y) => P.get(md(x, 16), md(y, 16));
const mixp = (P, x, y, c, t) => { x = md(x, 16); y = md(y, 16); P.px(x, y, mix(P.get(x, y), c, t)); };
const NEWTHEMES = [];
const TH = {};
/* voronoi on a 16px torus: n cells per side */
function vor(x, y, s, n) {
  const cs = 16 / n, gx = floor(x / cs), gy = floor(y / cs); let d1 = 1e9, d2 = 1e9, id = 0, cx = 0, cy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const ci = gx + i, cj = gy + j, mi = md(ci, n), mj = md(cj, n), px = (ci + .15 + .7 * H(mi, mj, s)) * cs, py = (cj + .15 + .7 * H(mi, mj, s + 1)) * cs, dx = x - px, dy = y - py, d = sqrt(dx * dx + dy * dy);
    if (d < d1) { d2 = d1; d1 = d; id = mi * n + mj; cx = px; cy = py; } else if (d < d2) d2 = d;
  }
  return { id, d1, d2, e: d2 - d1, cx, cy };
}
const lp = (a, b, t) => a + (b - a) * t;
/* ---- generic tile bases ---- */
function bGrass(P, rp, s, n, len, cols) {
  noiseBase(P, rp, s, .75);
  cols = cols || [rp[1], rp[3], rp[4]];
  for (let i = 0; i < n; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16), h = 1 + floor(H(i, 3, s) * len), lean = H(i, 4, s) < .5 ? -1 : 1; for (let j = 0; j < h; j++) wp(P, x + (j > 1 ? lean : 0), y - j, cols[j === h - 1 ? 2 : j ? 1 : 0]); }
}
function bSnow(P, rp, s) {
  noiseBase(P, rp, s, .45);
  for (let k = 0; k < 2; k++) for (let x = 0; x < 16; x++) { const y = round(3 + k * 8 + 2.2 * sin(TAU * x / 16 + s + k)); wp(P, x, y, mix(gp(P, x, y), rp[4], .55)); wp(P, x + 1, y + 1, mix(gp(P, x + 1, y + 1), rp[1], .4)); }
  for (let i = 0; i < 3; i++) wp(P, floor(H(i, 1, s + 5) * 16), floor(H(i, 2, s + 5) * 16), '#ffffff');
}
function bDune(P, rp, s, amp, k) {
  noiseBase(P, rp, s, .55); const ph = (s % 7) * .4; k = k || 3;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = sin(TAU * k * y / 16 + amp * sin(TAU * x / 16 + ph)); if (v > .86) P.px(x, y, mix(P.get(x, y), rp[4], .5)); else if (v < -.88) P.px(x, y, mix(P.get(x, y), rp[1], .5)); }
}
function bVor(P, rp, s, n, o) {
  o = o || {};
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const q = vor(x + .5, y + .5, s, n), t = H(q.id, 3, s), nn = wn(x, y, s + 2, 4);
    let c = t < .3 ? mix(rp[2], rp[1], o.sp || .4) : t > .65 ? mix(rp[2], rp[3], o.sp || .4) : rp[2]; c = mix(c, nn < .5 ? rp[1] : rp[3], abs(nn - .5) * (o.nz === undefined ? .35 : o.nz));
    if (o.facet) { const dx = x + .5 - q.cx, dy = y + .5 - q.cy; c = mix(c, (dx + dy) < 0 ? rp[4] : rp[0], min(.55, abs(dx + dy) * .09 + .1)); }
    if (q.e < (o.edge === undefined ? 1.1 : o.edge)) c = o.line ? (o.hiLine && (x + y) % 2 ? mix(o.line, rp[3], .4) : o.line) : rp[0];
    else if (q.e < (o.edge || 1.1) + .9 && (x + .5 - q.cx) + (y + .5 - q.cy) < 0) c = mix(c, rp[3], .22);
    P.px(x, y, c);
  }
}
function bStrata(P, rp, s, bandH, wob) {
  const nb = 16 / bandH;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const yy = y + wob * sin(TAU * x / 16 + 1.1) + wob * .5 * sin(TAU * 2 * x / 16), b = floor(yy / bandH), bi = md(b, nb), t = H(bi, 5, sd('strata')), n = wn(x, y, s, 4);
    let c = t < .3 ? mix(rp[2], rp[1], .5) : t > .7 ? mix(rp[2], rp[3], .45) : rp[2]; c = mix(c, n < .5 ? rp[1] : rp[3], abs(n - .5) * .5);
    const fr = yy / bandH - b; if (fr < .12) c = mix(c, rp[3], .35); else if (fr > .86) c = mix(c, rp[0], .4);
    P.px(x, y, c);
  }
}
function bPlank(P, rp, s, w, herring) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let bx, by, off;
    if (herring) { const q = floor(x / 4), r = floor(y / 4), dir = (q + r) & 1; const u = dir ? x % 4 : y % 4; bx = q * 2 + dir; by = r; const edge = u === 3, endE = (dir ? y : x) % 4 === 3 && 0; const t = H(q, r, s); let c = t < .3 ? mix(rp[2], rp[1], .4) : t > .7 ? mix(rp[2], rp[3], .3) : rp[2]; if (edge) c = rp[0]; else if (u === 0) c = mix(c, rp[3], .25); const grain = H(x + (dir ? 0 : y), y + (dir ? x : 0), s + 3) < .1; if (grain) c = mix(c, rp[1], .3); P.px(x, y, c); continue; }
    const col = floor(y / w); off = (col * 5 + floor(H(col, 0, s) * 8)) % 16; const px = md(x + off, 16), seg = floor(px / 8), t = H(col, seg, s + 2), u = y % w;
    let c = t < .3 ? mix(rp[2], rp[1], .4) : t > .7 ? mix(rp[2], rp[3], .3) : rp[2]; if (u === w - 1) c = rp[0]; else if (u === 0) c = mix(c, rp[3], .25); if (px % 8 === 0) c = rp[0]; if (H(x, y, s + 3) < .07) c = mix(c, rp[1], .35);
    P.px(x, y, c);
  }
}
function bBrass(P, rp, s) {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const u = x % 8, v = y % 8, d = abs(u - 3.5) + abs(v - 3.5); let c = rp[2];
    if (d < 3) c = (u + v < 7) ? rp[3] : rp[2]; else if (d < 4.2) c = rp[1]; else c = rp[1]; if (d >= 4.2) c = mix(rp[1], rp[0], .3);
    if (d < 3 && u < 4 && v < 4) c = rp[4]; const n = wn(x, y, s, 4); c = mix(c, n < .5 ? rp[0] : rp[4], abs(n - .5) * .22); P.px(x, y, c);
  }
  for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) { wp(P, x, y, rp[4]); wp(P, x + 1, y + 1, rp[0]); }
}
function bLeafLitter(P, rp, s, cols, n) {
  noiseBase(P, rp, s, .8);
  for (let i = 0; i < n; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16), c = cols[floor(H(i, 3, s) * cols.length)], d = H(i, 4, s) < .5; wp(P, x, y, c); wp(P, x + 1, y + (d ? 1 : 0), mix(c, rp[3], .3)); wp(P, x + 2, y + (d ? 1 : 0), mix(c, rp[1], .4)); wp(P, x + 1, y + (d ? 0 : 1), mix(c, rp[1], .25)); }
}
/* detail library; D(name,P,rp,s,c) with c = theme accent palette */
const DL = {
  leaves(P, rp, s, c) { for (let i = 0; i < 4; i++) { const x = 1 + floor(H(i, 1, s) * 14), y = 1 + floor(H(i, 2, s) * 14), k = c.a[i % c.a.length]; wp(P, x, y, k); wp(P, x + 1, y, mix(k, '#000', .25)); wp(P, x, y + 1, mix(k, '#fff', .2)); } },
  flowers(P, rp, s, c) { for (let i = 0; i < 4; i++) { const x = 2 + floor(H(i, 1, s) * 12), y = 2 + floor(H(i, 2, s) * 12), k = c.a[(i + floor(H(i, 5, s) * 3)) % c.a.length]; wp(P, x, y, c.b || '#f0d050'); wp(P, x - 1, y, k); wp(P, x + 1, y, k); wp(P, x, y - 1, k); wp(P, x, y + 1, mix(k, '#000', .2)); } },
  pebbles(P, rp, s) { pebbles(P, rp, s, 3); },
  crack(P, rp, s, c) { const col = c.k || mix(rp[2], rp[0], .75); crack(P, col, s, 3 + floor(H(1, 1, s) * 8), 4 + floor(H(2, 2, s) * 8), 7 + floor(H(1, 2, s) * 3), 1, rp[3]); if (H(2, 2, s) < .6) crack(P, col, s + 1, 9, 10, 4, -1); },
  patchD(P, rp, s, c) { blob(P, 4 + floor(H(1, 1, s) * 8), 4 + floor(H(1, 2, s) * 8), 3, s, c.k || rp[0], .5); },
  patchL(P, rp, s, c) { blob(P, 4 + floor(H(1, 1, s) * 8), 4 + floor(H(1, 2, s) * 8), 3, s, c.l || rp[4], .45); },
  patchC(P, rp, s, c) { blob(P, 4 + floor(H(1, 1, s) * 8), 4 + floor(H(1, 2, s) * 8), 3, s, c.a[0], .55); blob(P, 11, 11, 2, s + 3, c.a[0], .5); },
  sparkle(P, rp, s, c) { for (let i = 0; i < 3; i++) { const x = 2 + floor(H(i, 1, s) * 12), y = 2 + floor(H(i, 2, s) * 12); wp(P, x, y, c.s || '#fff'); if (i === 0) { wp(P, x - 1, y, mix(gp(P, x - 1, y), c.s || '#fff', .5)); wp(P, x + 1, y, mix(gp(P, x + 1, y), c.s || '#fff', .5)); wp(P, x, y - 1, mix(gp(P, x, y - 1), c.s || '#fff', .5)); wp(P, x, y + 1, mix(gp(P, x, y + 1), c.s || '#fff', .5)); } } },
  spots(P, rp, s, c) { for (let i = 0; i < 9; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), c.a[i % c.a.length]); },
  shroom(P, rp, s, c) { const x = 4 + floor(H(1, 1, s) * 8), y = 7 + floor(H(1, 2, s) * 6); wp(P, x, y, '#d8d0b8'); wp(P, x, y - 1, '#d8d0b8'); wp(P, x - 1, y - 2, c.a[0]); wp(P, x, y - 2, mix(c.a[0], '#fff', .25)); wp(P, x + 1, y - 2, mix(c.a[0], '#000', .3)); wp(P, x, y - 3, c.a[0]); if (H(2, 2, s) < .6) { wp(P, x + 4, y + 1, '#d8d0b8'); wp(P, x + 4, y, c.a[0]); wp(P, x + 3, y, mix(c.a[0], '#000', .3)); } },
  twig(P, rp, s, c) { const k = c.k || '#4a3624'; const x = 2 + floor(H(1, 1, s) * 6), y = 4 + floor(H(1, 2, s) * 8); for (let i = 0; i < 6; i++) wp(P, x + i, y + (i > 3 ? 1 : 0), k); wp(P, x + 2, y - 1, k); wp(P, x + 3, y - 2, k); wp(P, x + 1, y + 1, mix(k, '#fff', .25)); },
  lines(P, rp, s, c) { for (let i = 0; i < 3; i++) { const x = 1 + floor(H(i, 1, s) * 9), y = 2 + floor(H(i, 2, s) * 12), l = 3 + floor(H(i, 3, s) * 4); for (let k = 0; k < l; k++) wp(P, x + k, y, c.l || rp[4]); for (let k = 1; k < l; k++) wp(P, x + k, y + 1, c.k || rp[1]); } },
  puddle(P, rp, s, c) { const cx = 5 + floor(H(1, 1, s) * 6), cy = 6 + floor(H(1, 2, s) * 5); for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) { const q = x * x / 9 + y * y / 4 + (H(x + 9, y + 9, s) - .5) * .4; if (q < 1) wp(P, cx + x, cy + y, q < .5 ? (c.w || '#27425a') : mix(c.w || '#27425a', rp[2], .5)); } wp(P, cx - 1, cy - 1, c.wl || '#8ab0c8'); wp(P, cx, cy - 1, c.wl || '#8ab0c8'); },
  bones(P, rp, s, c) { const x = 3 + floor(H(1, 1, s) * 7), y = 5 + floor(H(1, 2, s) * 7); for (let i = 0; i < 5; i++) wp(P, x + i, y + (i & 1 ? 0 : 0), '#d6ceb4'); wp(P, x, y - 1, '#ece6d0'); wp(P, x, y + 1, '#d6ceb4'); wp(P, x + 4, y - 1, '#ece6d0'); wp(P, x + 4, y + 1, '#d6ceb4'); for (let i = 1; i < 5; i++) wp(P, x + i, y + 1, '#8a8068'); },
  glint(P, rp, s, c) { for (let i = 0; i < 4; i++) { const x = 2 + floor(H(i, 1, s) * 12), y = 2 + floor(H(i, 2, s) * 12); wp(P, x, y, c.a[i % c.a.length]); wp(P, x + 1, y, mix(c.a[i % c.a.length], '#000', .4)); wp(P, x, y + 1, mix(c.a[i % c.a.length], '#000', .4)); } },
  rune(P, rp, s, c) { const x = 4 + floor(H(1, 1, s) * 4), y = 4 + floor(H(1, 2, s) * 4), k = c.a[0]; for (let i = 0; i < 5; i++) { wp(P, x + 2, y + i, k); } wp(P, x, y + 1, k); wp(P, x + 1, y + 1, k); wp(P, x + 4, y + 3, k); wp(P, x + 3, y + 3, k); wp(P, x + 1, y + 4, k); wp(P, x + 3, y, mix(k, '#fff', .4)); },
  rivet(P, rp, s, c) { for (const [x, y] of [[4, 4], [12, 4], [4, 12], [12, 12]]) { wp(P, x, y, rp[4]); wp(P, x + 1, y + 1, rp[0]); } wp(P, 8, 8, c.a[0]); wp(P, 7, 7, mix(c.a[0], '#fff', .4)); },
  rail(P, rp, s, c) { for (const x of [3, 11]) { for (let y = 0; y < 16; y++) wp(P, x, y, y % 4 === 1 ? '#8a8e9a' : '#4a4e58'); } for (const y of [1, 5, 9, 13]) { for (let x = 1; x < 14; x++) if (x !== 3 && x !== 11) wp(P, x, y, x % 3 ? '#5a4028' : '#3a2a1c'); } },
  rail_h(P, rp, s, c) { for (const y of [4, 11]) { for (let x = 0; x < 16; x++) wp(P, x, y, x % 4 === 1 ? '#a8acba' : '#6a6e7a'); wp(P, 0, y + 1, '#2a2c34'); for (let x = 0; x < 16; x++) wp(P, x, y + 1, '#2a2c34'); } for (const x of [1, 5, 9, 13]) for (let y = 5; y < 11; y++) wp(P, x, y, y % 2 ? '#5a4028' : '#6a4c30'); },
  gears(P, rp, s, c) { const x = 8, y = 8; for (let a = 0; a < 8; a++) { const t = a / 8 * TAU; wp(P, x + round(cos(t) * 4), y + round(sin(t) * 4), a % 2 ? rp[4] : rp[0]); } for (let a = 0; a < 12; a++) { const t = a / 12 * TAU; wp(P, x + round(cos(t) * 2.4), y + round(sin(t) * 2.4), rp[3]); } wp(P, x, y, rp[0]); },
  slab(P, rp, s, c) { for (let i = 0; i < 16; i++) { wp(P, i, 7, rp[0]); wp(P, 7, i, i < 8 ? rp[0] : rp[2]); } for (let i = 1; i < 16; i++) { wp(P, i, 8, mix(gp(P, i, 8), rp[3], .3)); } },
  vine(P, rp, s, c) { const x = 3 + floor(H(1, 1, s) * 10); for (let y = 0; y < 14; y++) { const o = round(sin(y * .7 + s) * 1.3); wp(P, x + o, y, c.a[0]); if (y % 3 === 1) { wp(P, x + o + 1, y, c.a[1] || c.a[0]); wp(P, x + o - 1, y + 1, c.a[1] || c.a[0]); } } },
  stain(P, rp, s, c) { blob(P, 5 + floor(H(1, 1, s) * 6), 5 + floor(H(1, 2, s) * 6), 3, s, c.k || '#000', .35); },
  rug(P, rp, s, c) { for (let y = 3; y < 13; y++) for (let x = 2; x < 14; x++) { const e = x === 2 || x === 13 || y === 3 || y === 12, e2 = x === 3 || x === 12 || y === 4 || y === 11; P.px(x, y, e ? c.a[1] : e2 ? c.a[0] : ((x + y) & 1 ? c.a[2] : c.a[3])); } },
  eyeglow(P, rp, s, c) { for (let i = 0; i < 3; i++) { const x = 2 + floor(H(i, 1, s) * 12), y = 2 + floor(H(i, 2, s) * 12); wp(P, x, y, c.a[0]); wp(P, x + 1, y, c.a[1] || c.a[0]); wp(P, x, y + 1, mix(c.a[0], '#000', .5)); } },
  crackLava(P, rp, s, c) { const k = c.a[0]; let x = 2, y = 4 + floor(H(1, 1, s) * 8); for (let i = 0; i < 12; i++) { wp(P, x, y, k); if (i % 3 === 0) wp(P, x, y + 1, mix(k, '#000', .55)); x++; const h = H(i, s, 5); if (h < .4) y++; else if (h > .75) y--; } wp(P, 6, y - 1, c.a[1]); },
};
/* ---- registration ---- */
const HZ = {}, DR = {};
function registerTheme(id, sp) {
  TH[id] = sp; NEWTHEMES.push(id);
  const rpF = RP(sp.f);
  TD[id] = { st: 'x', f: sp.f, w: sp.w, wt: sp.wt, mo: mix(rpF[0], rpF[1], .45), tf: sp.tf || [rpF[1], rpF[2], rpF[3]], sp: sp.f, stc: sp.f };
  if (!THEMES.includes(id)) THEMES.push(id);
  EXT[id] = {
    floor: v => { const P = new Pn(16, 16), rp = RP(sp.f), s = sd(id) + v * 97; sp.floor(P, rp, s, v, TILE_DET[v]); grain(P, rp, s, sp.grain === undefined ? .06 : sp.grain); return pcv(P); },
    wall: (mask, v) => mkWall(id, sp, mask, v),
    hazard: f => { const P = new Pn(16, 16); sp.hazard(P, f, sd('hz' + id)); return pcv(P); },
    door: o => mkDoor(id, sp, o)
  };
}
const TILE_DET = [0, 0, 1, 2, 0, 3, 0, 4, 0, 5, 6, 7];
/* ---- walls ---- */
function wallEdges(P, rp, mask, hi) {
  const N = mask & 1;
  if (N) { P.hl(0, 0, 16, rp[0]); P.hl(0, 1, 16, rp[4]); } else P.hl(0, 0, 16, mix(rp[3], rp[4], .6));
  if (mask & 8) { P.vl(0, 0, 16, rp[0]); P.vl(1, N ? 2 : 1, 14, rp[3]); } if (mask & 2) { P.vl(15, 0, 16, rp[0]); P.vl(14, N ? 2 : 1, 14, rp[1]); }
}
function mkWall(id, sp, mask, v) {
  const P = new Pn(16, 16), face = !!(mask & 4), s = sd(id) + v * 131 + (face ? 5 : 9);
  if (face) {
    const rp = RP(sp.w); sp.face(P, rp, s, v, mask); if (!sp.noEdge) wallEdges(P, rp, mask);
    if (sp.faceAfter) sp.faceAfter(P, rp, s, v, mask);
  } else {
    const rp = RP(sp.wt), fr = RP(sp.w); sp.top(P, rp, s, v, mask);
    const lt = mix(fr[3], rp[2], .35), md2 = mix(fr[2], rp[2], .3);
    if (!sp.noTopEdge) {
      if (mask & 1) { P.hl(0, 0, 16, lt); P.hl(0, 1, 16, md2); }
      if (mask & 8) { P.vl(0, 0, 16, lt); P.vl(1, 0, 16, md2); if (mask & 1) P.px(0, 0, fr[4]); }
      if (mask & 2) { P.vl(15, 0, 16, rp[0]); P.vl(14, 0, 16, mix(md2, rp[0], .55)); if (mask & 1) P.px(15, 0, lt); }
    }
  }
  return pcv(P);
}
/* ---- doors ---- */
function mkDoor(id, sp, open) {
  const P = new Pn(16, 16), st = RP(sp.w), dc = sp.door || {}, wd = RP(dc.c || '#5a3a22'), fe = RP(dc.m || '#4e5058'), style = dc.style || 'wood', gl = dc.g || '#e8b860';
  P.rect(0, 0, 16, 16, st[2]); P.hl(0, 0, 16, st[4]); P.hl(0, 1, 16, st[3]); P.vl(0, 0, 16, st[3]); P.vl(15, 0, 16, st[1]);
  for (let y = 2; y < 16; y++) { P.px(1, y, st[1]); P.px(14, y, st[1]); }
  if (dc.frame) { P.hl(1, 1, 14, RP(dc.frame)[3]); P.vl(1, 2, 14, RP(dc.frame)[2]); P.vl(14, 2, 14, RP(dc.frame)[1]); }
  if (!open) {
    for (let y = 2; y < 16; y++) for (let x = 2; x < 14; x++) {
      let c;
      if (style === 'crystal') { const q = vor(x, y, 5, 3); c = mix(wd[2], q.id % 2 ? wd[4] : wd[1], .5); if (q.e < .9) c = wd[0]; else if ((x + y) % 7 === 0) c = wd[4]; }
      else if (style === 'stone') { c = (x + y) % 9 === 0 ? wd[3] : wd[2]; if (y < 3 || x === 2 || x === 13) c = wd[1]; if (H(x, y, 3) < .1) c = wd[1]; }
      else if (style === 'bars') { c = (x % 3 === 0) ? fe[3] : (x % 3 === 1 ? fe[2] : fe[1]); if (y % 6 === 2) c = fe[1]; c = (x % 3 === 2) ? '#0a0610' : c; }
      else { const pl = floor((x - 2) / 3), px = (x - 2) % 3; c = wd[px === 0 ? 3 : px === 2 ? 1 : 2]; if (pl % 2) c = mix(c, wd[1], .3); if (y === 2) c = wd[0]; else if (y === 3) c = mix(c, wd[0], .35); if (H(x, y, 5) < .08) c = mix(c, wd[0], .35); }
      P.px(x, y, c);
    }
    if (style === 'wood') { for (let x = 2; x < 14; x++) if ((x - 2) % 3 === 2) for (let y = 3; y < 16; y++) P.px(x, y, wd[0]); for (const by of [4, 11]) { P.hl(2, by, 12, fe[3]); P.hl(2, by + 1, 12, fe[1]); P.hl(2, by + 2, 12, fe[0]); for (const rx of [3, 7, 10]) P.px(rx, by, fe[4]); } const go = RP(dc.k || '#d4a82c'); P.rect(6, 7, 4, 4, go[2]); P.hl(6, 7, 4, go[4]); P.vl(6, 7, 4, go[3]); P.hl(6, 10, 4, go[1]); P.vl(9, 7, 4, go[1]); P.px(7, 8, '#241608'); P.px(7, 9, '#241608'); }
    if (style === 'stone') { const k = RP(dc.k || '#d0b060'); P.rect(6, 6, 4, 5, k[2]); P.hl(6, 6, 4, k[4]); P.px(7, 8, '#201008'); P.px(8, 8, '#201008'); P.px(7, 9, '#201008'); P.hl(3, 4, 10, k[1]); P.hl(3, 12, 10, k[1]); }
    if (style === 'crystal') { const k = RP(dc.k || '#ffffff'); P.px(7, 6, k[4]); P.px(8, 7, k[4]); P.px(7, 8, k[3]); P.px(6, 7, k[3]); }
    P.hl(1, 15, 14, st[0]);
  } else {
    for (let y = 2; y < 16; y++) for (let x = 2; x < 14; x++) { const k = (y - 2) / 13; let c = mix('#07040a', dc.d || '#2a1c22', k * k); if (y > 8) c = mix(c, gl, (y - 8) / 7 * .75 + (bay(x, y) - .5) * .12); P.px(x, y, c); }
    for (let y = 8; y < 15; y++) { const w = 2 + (y - 8); for (let x = 8 - w; x < 8 + w; x++) if ((x + y) % 2 === 0) P.px(x, y, mix(P.get(x, y), '#fff0b0', .3)); }
    for (let y = 2; y < 16; y++) { P.px(2, y, wd[y % 2 ? 1 : 2]); P.px(3, y, wd[0]); P.px(13, y, wd[1]); P.px(12, y, wd[0]); }
    P.hl(2, 14, 12, mix(st[3], '#fff0b0', .4)); P.hl(2, 15, 12, st[2]); P.hl(2, 2, 12, '#000');
  }
  return pcv(P);
}

/* leaf/cap clumps on the 16px torus: n cells per side, ramp rp; gaps dark. o: {gap, nz, hiBias} */
function clump(P, rp, s, n, o) {
  o = o || {};
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const q = vor(x + .5, y + .5, s, n), r = 16 / n * .62, nx = (x + .5 - q.cx) / r, ny = (y + .5 - q.cy) / r, qq = nx * nx + ny * ny, nz = (H(x, y, s + 4) - .5) * (o.nz === undefined ? .35 : o.nz);
    if (q.e < (o.gap === undefined ? .9 : o.gap) && qq > .5) { P.px(x, y, mix(rp[0], rp[1], .3 + H(x, y, s + 8) * .3)); continue; }
    const l = lit(nx, ny, sqrt(max(0, 1 - min(1, qq)))) + nz + (o.bias || 0);
    P.px(x, y, rp[tone(l)]);
  }
}
const PT = { floor: {}, face: {}, top: {}, hz: {}, door: {}, face2: {}, col: {} };
T._t2 = { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, K, lp };
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const F = PT.face, TP = PT.top;
const foot = (P, rp, rows) => { for (let y = 16 - (rows || 2); y < 16; y++) for (let x = 0; x < 16; x++) P.px(x, y, mix(P.get(x, y), rp[0], y === 15 ? .55 : .3)); };
const seq = (a, b, f) => { for (let i = a; i <= b; i++) f(i); };
const fillN = (P, rp, s, amp) => noiseBase(P, rp, s, amp);
/* ---------------- forest: tree wall ---------------- */
F.forest = (P, rp, s, v) => {
  const lf = RP('#2e5a28'), bk = RP('#5a4430');
  P.rect(0, 0, 16, 16, '#0e1a10');
  for (let y = 5; y < 16; y++) for (let x = 0; x < 16; x++) { const n = H(x, y, s) ; P.px(x, y, mix('#0e1a10', '#1c3020', n * .6 + (15 - y) / 30)); }
  const tr = v === 0 ? [[0, 5], [8, 6]] : v === 1 ? [[2, 6], [10, 5]] : [[-1, 6], [6, 5], [12, 5]];
  for (const [x0, w] of tr) {
    for (let y = 5; y < 16; y++) { const fl = y > 12 ? (y - 12) : 0; for (let x = x0 - fl; x < x0 + w + fl; x++) { const u = (x - (x0 - fl)) / (w + fl * 2); let t = u < .2 ? 3 : u < .38 ? 4 : u < .6 ? 3 : u < .78 ? 2 : u < .92 ? 1 : 0; if (H(x, y, s + 2) < .08 || (x + (y >> 2)) % 4 === 0 && H(x, y >> 2, s) < .5) t = max(0, t - 1); if (x >= 0 && x < 16) P.px(x, y, bk[t]); } }
    if (H(x0, v, s) < .6) for (let y = 8; y < 13; y++) wp(P, x0 + w - 2, y, '#3c6a2c');
  }
  const c2 = new Pn(16, 16); clump(c2, lf, s, 4, { gap: .8 });
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = 5 + round(1.4 * sin(x * 1.7 + s) + H(x, 1, s) * 1.5); if (y <= edge) P.px(x, y, c2.get(x, y)); else if (y === edge + 1) P.bl(x, y, '#000', .45); else if (y === edge + 2) P.bl(x, y, '#000', .25); }
  foot(P, RP('#14281a'), 2);
};
TP.forest = (P, rp, s, v) => { clump(P, RP('#2a5424'), s, 4, { gap: 1 }); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, '#6aa84a'); } };
/* ---------------- snow: ice cliff ---------------- */
F.snow = (P, rp, s, v) => {
  cobIce(P, rp, s);
  const sn = RP('#eef6ff');
  for (let x = 0; x < 16; x++) { const h = 3 + floor(H(x >> 1, v, s) * 2.5); for (let y = 0; y < h; y++) P.px(x, y, y > h - 2 ? sn[3] : y === 0 ? '#ffffff' : sn[4]); P.px(x, h, mix(sn[2], rp[2], .5)); if (H(x, v, s + 3) < .22) { const l = 3 + floor(H(x, 2, s) * 4); for (let j = 0; j < l; j++) P.px(x, h + 1 + j, j === l - 1 ? '#ffffff' : '#bfe0f4'); } }
  foot(P, rp, 2);
};
function cobIce(P, rp, s) { K.cob(P, rp, s, [5, 6, 5], 4, 4, false, mix(rp[0], rp[1], .4), .55); for (let i = 0; i < 6; i++) wp(P, floor(H(i, 1, s) * 16), 6 + floor(H(i, 2, s) * 9), '#cfe8ff'); }
TP.snow = (P, rp, s, v) => { fillN(P, rp, s, .4); for (let k = 0; k < 2; k++) for (let x = 0; x < 16; x++) { const y = round(3 + k * 8 + 2 * sin(TAU * x / 16 + s + k)); wp(P, x, y, mix(gp(P, x, y), '#fff', .6)); wp(P, x, y + 1, mix(gp(P, x, y + 1), rp[1], .4)); } for (let i = 0; i < 3; i++) wp(P, floor(H(i, 1, s + 5) * 16), floor(H(i, 2, s + 5) * 16), '#ffffff'); };
/* ---------------- desert: sandstone ---------------- */
F.desert = (P, rp, s, v) => {
  K.cob(P, rp, s, [5, 6, 5], 5, 5, true, mix(rp[0], rp[1], .35), .55);
  for (let i = 0; i < 5; i++) { const x = 1 + floor(H(i, 1, s) * 13), y = 2 + floor(H(i, 2, s) * 11); wp(P, x, y, rp[1]); wp(P, x + 1, y, mix(rp[2], rp[1], .5)); }
  for (let x = 0; x < 16; x++) { const h = floor(H(x, 4, s) * 2.5); for (let j = 0; j < h; j++) P.px(x, 13 - j, mix(RP('#e8cc88')[3], rp[2], .3)); }
  for (let x = 0; x < 16; x++) for (let y = 13; y < 16; y++) P.px(x, y, mix(P.get(x, y), '#e8cc88', .5 - (y - 13) * .1));
  foot(P, rp, 1);
};
TP.desert = (P, rp, s, v) => { bDune(P, rp, s, 1.2, 2); for (let i = 0; i < 3; i++) { const x = 2 + floor(H(i, 1, s) * 12), y = 2 + floor(H(i, 2, s) * 12); wp(P, x, y, rp[1]); wp(P, x + 1, y, rp[4]); } };
/* ---------------- swamp: mangrove / mud bank ---------------- */
F.swamp = (P, rp, s, v) => {
  fillN(P, rp, s, .8);
  for (let i = 0; i < 4; i++) { let x = 1 + floor(H(i, 1, s) * 14); const col = i % 2 ? '#4a3a24' : '#5a4a2c'; for (let y = 3; y < 16; y++) { wp(P, x, y, col); wp(P, x + 1, y, mix(col, '#000', .4)); x += H(i, y, s + 4) < .3 ? 1 : H(i, y, s + 4) > .75 ? -1 : 0; } }
  for (let x = 0; x < 16; x++) { const h = 2 + floor(H(x, v, s + 6) * 4); for (let y = 0; y < h; y++) P.px(x, y, y === h - 1 ? '#3a5a22' : y === 0 ? '#6a9a38' : '#4a7a2c'); if (H(x, v, s + 7) < .3) for (let j = 0; j < 4; j++) P.px(x, h + j, j % 2 ? '#3a5a22' : '#4a7a2c'); }
  for (let x = 0; x < 16; x++) { P.px(x, 13, '#1a2a1a'); P.px(x, 14, mix('#1a2a1a', '#4a7a6a', (x * 5 % 7) / 14)); P.px(x, 15, '#0a140c'); }
};
TP.swamp = (P, rp, s, v) => { clump(P, RP('#26401a'), s, 3, { gap: 1.2 }); for (let i = 0; i < 3; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), '#7a9a38'); };
/* ---------------- coast: sea cliff ---------------- */
F.coast = (P, rp, s, v) => {
  bStrata(P, rp, s, 4, 1);
  for (let i = 0; i < 3; i++) { const x = 1 + floor(H(i, 1, s) * 14); for (let y = 2; y < 11; y++) wp(P, x, y, y % 3 ? rp[1] : rp[0]); }
  for (let y = 11; y < 16; y++) for (let x = 0; x < 16; x++) P.px(x, y, mix(P.get(x, y), '#1e3a4a', .3 + (y - 11) * .1));
  for (let x = 0; x < 16; x++) { const h = floor(H(x, v, s + 6) * 3); P.px(x, 14 - (h > 0 ? 1 : 0), '#d8f0f8'); if (h > 1) P.px(x, 13, '#ffffff'); P.px(x, 15, '#2a5a70'); }
};
TP.coast = (P, rp, s, v) => { bVor(P, rp, s, 3, { edge: 1.0, nz: .4 }); for (let i = 0; i < 2; i++) { const x = 3 + floor(H(i, 1, s) * 10), y = 3 + floor(H(i, 2, s) * 10); wp(P, x, y, '#6aa8b8'); wp(P, x + 1, y, '#3a6878'); } };
/* ---------------- volcano: basalt columns with glowing joints ---------------- */
F.volcano = (P, rp, s, v) => {
  fillN(P, rp, s, .4);
  for (let c = 0; c < 4; c++) { const x0 = c * 4 + (v === 1 ? -1 : 0); for (let y = 1; y < 16; y++) for (let i = 0; i < 4; i++) { const x = x0 + i; let t = i === 0 ? 3 : i === 3 ? 0 : i === 1 ? 4 : 2; const j = (y + c * 3 + v * 2) % 7; if (j === 0) t = max(0, t - 2); if (y < 3) t = min(4, t + 1); wp(P, x, y, rp[t]); } }
  for (let c = 0; c < 4; c++) for (let y = 1; y < 15; y++) if ((y + c * 3 + v * 2) % 7 === 0) { wp(P, c * 4 + 1 + (v === 1 ? -1 : 0), y, '#ff7a1a'); wp(P, c * 4 + 2 + (v === 1 ? -1 : 0), y, H(c, y, s) < .5 ? '#ffb030' : '#c4400c'); }
  for (let x = 0; x < 16; x++) { P.px(x, 14, mix(P.get(x, 14), '#c4400c', .25)); }
  foot(P, rp, 1);
};
TP.volcano = (P, rp, s, v) => { bVor(P, rp, s, 3, { edge: 1.1, nz: .3 }); DL.crackLava(P, rp, s, { a: ['#ff6a1a', '#ffb030'] }); };
/* ---------------- crystal: purple stone studded with crystals ---------------- */
F.crystal = (P, rp, s, v) => {
  bVor(P, rp, s, 3, { edge: 1, nz: .3, facet: true });
  const cs = [['#7a4af0', '#d8c0ff'], ['#e050d0', '#ffc8f4'], ['#40c8e8', '#d0faff']];
  for (let k = 0; k < 2; k++) { const [c, h] = cs[(v + k) % 3], x0 = 3 + k * 7 + (v % 2) * 2, hh = 5 + (k + v) % 3 * 2, base = 14; const rr = RP(c); for (let j = 0; j < hh; j++) { const w = j > hh - 3 ? 0 : 1; for (let x = x0 - w; x <= x0 + w; x++) wp(P, x, base - j, x < x0 ? rr[4] : x > x0 ? rr[1] : rr[3]); } wp(P, x0, base - hh, h); wp(P, x0 - 1, base - hh + 2, '#fff'); }
};
TP.crystal = (P, rp, s, v) => { bVor(P, rp, s, 3, { edge: .9, nz: .25, facet: true }); for (let i = 0; i < 2; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), '#e8d8ff'); };
/* ---------------- graveyard: brick wall with iron spikes ---------------- */
F.graveyard = (P, rp, s, v) => {
  K.cob(P, rp, s, [4, 4, 4, 4], 4, 3, false, mix(rp[0], rp[1], .3), .5);
  for (let x = 0; x < 16; x++) if (H(x, v, s + 3) < .3) { const l = 2 + floor(H(x, 3, s) * 5); for (let j = 0; j < l; j++) P.px(x, 3 + j, j < 1 ? '#5a7a4a' : '#3a5a3a'); }
  for (let i = 0; i < 3; i++) { const x = 1 + floor(H(i, 1, s + 4) * 12), y = 4 + floor(H(i, 2, s + 4) * 9); P.rect(x, y, 2, 2, '#16161c'); }
  for (let x = 1; x < 16; x += 4) { const g = RP('#1c1c24'); P.vl(x, 0, 3, g[2]); P.px(x, 0, g[4]); P.px(x - 1, 1, g[3]); }
  P.hl(0, 3, 16, '#20202a');
  foot(P, rp, 1);
};
TP.graveyard = (P, rp, s, v) => { K.cob(P, rp, s, [8, 8], 5, 4, false, mix(rp[0], rp[1], .3), .5); DL.patchC(P, rp, s, { a: ['#3a5a3a'] }); };
/* ---------------- meadow: trimmed hedge ---------------- */
F.meadow = (P, rp, s, v) => {
  clump(P, rp, s, 4, { gap: .7, bias: .05 });
  for (let i = 0; i < 4; i++) { const x = 1 + floor(H(i, 1, s) * 14), y = 2 + floor(H(i, 2, s) * 9); const c = ['#f06a8a', '#f8e070', '#ffffff', '#c080e8'][(i + v) % 4]; wp(P, x, y, c); wp(P, x + 1, y, mix(c, '#fff', .3)); wp(P, x, y + 1, mix(c, '#000', .25)); }
  for (let x = 0; x < 16; x++) { P.px(x, 13, mix('#3a2a18', rp[0], .3)); P.px(x, 14, '#2a1c10'); P.px(x, 15, '#140c08'); if (x % 5 === 2) { P.px(x, 12, '#4a3220'); } }
};
TP.meadow = (P, rp, s, v) => { clump(P, RP('#3e8a3c'), s, 4, { gap: .6, bias: .08 }); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16), c = ['#f06a8a', '#f8e070', '#fff'][(i + v) % 3]; wp(P, x, y, c); wp(P, x + 1, y, mix(c, '#000', .2)); } };
/* ---------------- canyon: red rock cliff ---------------- */
F.canyon = (P, rp, s, v) => {
  bStrata(P, rp, s, 4, 1.4);
  for (let i = 0; i < 3; i++) { let x = 1 + floor(H(i, 1, s) * 14); for (let y = 1; y < 15; y++) { wp(P, x, y, rp[0]); wp(P, x + 1, y, mix(gp(P, x + 1, y), rp[3], .35)); x += H(i, y, s + 4) < .25 ? 1 : H(i, y, s + 4) > .8 ? -1 : 0; } }
  for (let x = 0; x < 16; x++) for (let y = 12; y < 16; y++) P.px(x, y, mix(P.get(x, y), '#d89a60', .25 - (y - 12) * .05));
  foot(P, rp, 2);
};
TP.canyon = (P, rp, s, v) => { bVor(P, rp, s, 3, { edge: .9, nz: .45, line: mix(rp[0], rp[1], .3) }); };
/* ---------------- jungle: vine-choked ruin wall ---------------- */
F.jungle = (P, rp, s, v) => {
  K.cob(P, rp, s, [5, 6, 5], 5, 4, true, mix(rp[0], rp[1], .35), .5);
  const g = RP('#2e7a30');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 6, 4); if (n > .6 + y * .012) P.px(x, y, g[n > .75 ? 3 : n > .68 ? 2 : 1]); }
  for (let i = 0; i < 3; i++) { const x = 1 + floor(H(i, 1, s) * 14), l = 5 + floor(H(i, 2, s) * 9); for (let y = 0; y < l; y++) { wp(P, x + (y % 4 === 2 ? 1 : 0), y, y > l - 3 ? '#52b048' : '#2a6a2c'); if (y % 3 === 1) { wp(P, x + 1, y, '#3c8a38'); wp(P, x - 1, y + 1, '#48a040'); } } }
  foot(P, rp, 2);
};
TP.jungle = (P, rp, s, v) => { clump(P, RP('#2c7a2c'), s, 3, { gap: .9, bias: .05 }); for (let i = 0; i < 2; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, '#e8505a'); wp(P, x + 1, y, '#ffb040'); } };
/* ---------------- icecave: translucent ice wall ---------------- */
F.icecave = (P, rp, s, v) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = vor(x + .5, y * .8 + .5, s, 3); let t = .4 + (y / 16) * -.35 + (H(q.id, 1, s) - .5) * .5; let c = rp[tone(t)]; if (q.e < .9) c = mix(rp[3], '#fff', .6); P.px(x, y, c); }
  for (let i = 0; i < 3; i++) { const x = 1 + floor(H(i, 1, s) * 14), y = 3 + floor(H(i, 2, s) * 6), l = 3 + floor(H(i, 3, s) * 4); for (let k = 0; k < l; k++) wp(P, x + k, y + (k >> 1), k === 0 ? '#fff' : '#d8f0ff'); }
  for (let x = 0; x < 16; x++) if (H(x, v, s + 6) < .3) { const l = 2 + floor(H(x, 2, s) * 3); for (let j = 0; j < l; j++) P.px(x, 1 + j, j === l - 1 ? '#fff' : '#bfe0f8'); }
  foot(P, rp, 2);
};
TP.icecave = (P, rp, s, v) => { bVor(P, rp, s, 3, { edge: 1, nz: .3, line: mix(rp[3], '#fff', .6), facet: true }); };
/* ---------------- mine: rock with timber props ---------------- */
F.mine = (P, rp, s, v) => {
  K.cob(P, rp, s, [4, 4, 4, 4], 3, 4, true, mix(rp[0], rp[1], .4), .6);
  for (let i = 0; i < 4; i++) { const x = floor(H(i, 1, s) * 14), y = 2 + floor(H(i, 2, s) * 11); if (H(i, 5, s) < .5) { wp(P, x, y, '#8a6a2a'); wp(P, x + 1, y, '#e8c848'); } }
  if (v === 0 || v === 2) { const wd = RP('#6a4a28'); P.rect(1, 0, 3, 16, wd[2]); P.vl(1, 0, 16, wd[3]); P.vl(3, 0, 16, wd[1]); P.rect(12, 0, 3, 16, wd[2]); P.vl(12, 0, 16, wd[3]); P.vl(14, 0, 16, wd[1]); P.rect(0, 0, 16, 3, wd[2]); P.hl(0, 0, 16, wd[3]); P.hl(0, 2, 16, wd[1]); for (const x of [2, 13]) { P.px(x, 4, '#b8b4a8'); P.px(x, 10, '#b8b4a8'); } }
  foot(P, rp, 1);
};
TP.mine = (P, rp, s, v) => { K.cob(P, rp, s, [5, 5, 6], 3, 4, true, mix(rp[0], rp[1], .4), .6); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 14), y = floor(H(i, 2, s) * 14); wp(P, x, y, '#e8c848'); } };
/* ---------------- mansion: damask wallpaper over wood wainscot ---------------- */
F.mansion = (P, rp, s, v) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = rp[2]; const u = x % 8, w = y % 8;
    const d = abs(u - 3.5) + abs(w - 3.5); if (d < 3.1) c = (u + w < 7) ? mix(rp[2], '#c8a038', .5) : mix(rp[2], '#8a6a20', .4); if (d >= 3.1 && d < 4.1) c = rp[1];
    if (x % 8 === 0) c = mix(c, rp[3], .3); P.px(x, y, c);
  }
  const wd = RP('#4a2a1a');
  for (let y = 9; y < 16; y++) for (let x = 0; x < 16; x++) { let c = wd[2]; if (y === 9) c = wd[4]; else if (y === 10) c = wd[1]; else if (x % 8 === 0 || y === 15) c = wd[0]; else if (x % 8 === 1) c = wd[3]; else if (y === 12 && x % 8 !== 7) c = wd[1]; P.px(x, y, c); }
  P.hl(0, 1, 16, '#c8a038'); P.hl(0, 2, 16, '#8a6a20'); P.hl(0, 0, 16, '#e8d070');
  foot(P, rp, 1);
};
TP.mansion = (P, rp, s, v) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = H(x >> 1, y, s) < .5 ? rp[2] : rp[1]; P.px(x, y, (y % 8 === 7) ? rp[0] : (x % 8 === 0 ? mix(rp[3], rp[2], .4) : n)); } P.hl(0, 8, 16, '#8a6a20'); };
/* ---------------- sunken: algae-covered drowned stone ---------------- */
F.sunken = (P, rp, s, v) => {
  K.cob(P, rp, s, [5, 5, 6], 5, 4, true, mix(rp[0], rp[1], .35), .55);
  const al = RP('#3ab07a');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 6, 4); if (n > .7 - y * .006) P.px(x, y, mix(P.get(x, y), al[n > .8 ? 3 : 2], .7)); }
  for (let i = 0; i < 4; i++) { const x = 1 + floor(H(i, 1, s) * 14), y = 8 + floor(H(i, 2, s) * 6); wp(P, x, y, '#d8f0e8'); wp(P, x + 1, y, '#9ac0b8'); }
  for (let x = 0; x < 16; x++) if (H(x, v, s + 3) < .3) { const l = 3 + floor(H(x, 2, s) * 4); for (let j = 0; j < l; j++) wp(P, x, 1 + j, j === l - 1 ? '#6ad8a0' : '#2a8a60'); }
  foot(P, rp, 2);
};
TP.sunken = (P, rp, s, v) => { clump(P, rp, s, 4, { gap: 1 }); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i === 0 ? '#f08aa0' : '#7ae8c8'); } };
/* ---------------- void: obsidian panels with glowing seams ---------------- */
F.void = (P, rp, s, v) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4); let c = mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * .8); const u = x % 8, w = y % 8; if (u === 0 || w === 0 || (u === 7 && w > 0)) c = rp[0]; else if (u === 1 || w === 1) c = mix(c, rp[3], .25); P.px(x, y, c); }
  const g = ['#6a40e8', '#b090ff'];
  for (let x = 0; x < 16; x++) { if (H(x >> 1, v, s) < .55) wp(P, x, 8, g[x % 3 ? 0 : 1]); }
  for (let y = 0; y < 16; y++) { if (H(y >> 1, v, s + 1) < .45) wp(P, 7, y, g[y % 3 ? 0 : 1]); }
  wp(P, 7, 8, '#fff');
  foot(P, rp, 1);
};
TP.void = (P, rp, s, v) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 8) * .6 + wn(x, y, s + 2, 4) * .4; P.px(x, y, mix(rp[1], n > .55 ? '#1a1038' : rp[0], abs(n - .5) * .8)); } for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i % 2 ? '#fff' : '#b090ff'); } };
/* ---------------- sky: marble cloud blocks, gold trim ---------------- */
F.sky = (P, rp, s, v) => {
  K.cob(P, rp, s, [8, 8], 6, 4, false, mix(rp[0], rp[1], .2), .35);
  for (let i = 0; i < 2; i++) { let x = 1 + floor(H(i, 1, s) * 14); for (let y = 1; y < 15; y++) { wp(P, x, y, mix(gp(P, x, y), '#a8b8d8', .5)); x += H(i, y, s + 4) < .3 ? 1 : H(i, y, s + 4) > .7 ? -1 : 0; } }
  P.hl(0, 1, 16, '#f0d878'); P.hl(0, 2, 16, '#b89838'); P.hl(0, 8, 16, '#d8c070');
  const cl = RP('#ffffff'); for (let x = 0; x < 16; x++) { const h = 1 + floor(H(x >> 1, v, s + 6) * 3); for (let j = 0; j < h; j++) P.px(x, 15 - j, j === h - 1 ? '#ffffff' : '#dfe8f8'); }
};
TP.sky = (P, rp, s, v) => { clump(P, rp, s, 3, { gap: .6, nz: .15 }); for (let i = 0; i < 2; i++) { const x = 1 + floor(H(i, 1, s) * 11), y = 2 + floor(H(i, 2, s) * 11); for (let j = 0; j < 4; j++) wp(P, x + j, y + (j === 1 || j === 2 ? -1 : 0), j % 3 ? '#e8f0ff' : '#b8cdf0'); wp(P, x + 1, y, '#ffffff'); wp(P, x + 2, y, '#ffffff'); } };
/* ---------------- clockwork: brass plating with gears ---------------- */
F.clockwork = (P, rp, s, v) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4); let c = mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * .55); if (y % 8 === 7) c = rp[0]; else if (y % 8 === 0) c = mix(c, rp[4], .35); if (x === 0) c = mix(c, rp[4], .3); P.px(x, y, c); }
  for (const [x, y] of [[2, 2], [13, 2], [2, 10], [13, 10]]) { wp(P, x, y, rp[4]); wp(P, x + 1, y + 1, rp[0]); }
  if (v !== 1) { const cx = 8, cy = 8 + (v === 2 ? 0 : 0), g = RP('#4a4a52'); for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; wp(P, cx + round(cos(t) * 5), cy + round(sin(t) * 5), a % 2 ? g[3] : g[1]); } for (let a = 0; a < 16; a++) { const t = a / 16 * TAU; wp(P, cx + round(cos(t) * 3), cy + round(sin(t) * 3), g[2]); } wp(P, cx, cy, g[0]); wp(P, cx - 1, cy - 1, g[4]); }
  else { for (let y = 0; y < 16; y++) { wp(P, 5, y, '#3a3a42'); wp(P, 6, y, '#8a8a96'); wp(P, 7, y, '#52525c'); } }
  foot(P, rp, 1);
};
TP.clockwork = (P, rp, s, v) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4); let c = mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * .5); if (x % 8 === 0 || y % 8 === 0) c = rp[0]; else if (x % 8 === 1 || y % 8 === 1) c = mix(c, rp[4], .3); P.px(x, y, c); } for (const [x, y] of [[3, 3], [11, 3], [3, 11], [11, 11]]) { wp(P, x, y, rp[4]); } };
/* ---------------- mushroom: fungal flesh wall with bracket shelves ---------------- */
F.mushroom = (P, rp, s, v) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4) * .6 + wn(x, y, s + 2, 8) * .4; P.px(x, y, mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * 1.1)); }
  for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) if (H(x >> 1, y, s) < .4) P.px(x, y, rp[1]);
  const shelf = [[2 + v * 2, 5, 6], [8 - v, 11, 6]]; const cc = RP('#d8508a');
  for (const [x, y, w] of shelf) { for (let i = 0; i < w; i++) { const h = i < 1 || i > w - 2 ? 1 : 2; for (let j = 0; j < h; j++) wp(P, x + i, y + j, j === 0 ? cc[4] : cc[2]); wp(P, x + i, y + h, cc[0]); } wp(P, x + 2, y, '#fff'); }
  for (let i = 0; i < 4; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), '#60f0e0');
  foot(P, rp, 1);
};
TP.mushroom = (P, rp, s, v) => { clump(P, RP('#8a4a98'), s, 3, { gap: .8 }); for (let i = 0; i < 4; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), i % 2 ? '#f0e0f8' : '#d8508a'); };
/* ---------------- autumn: stone wall under red ivy ---------------- */
F.autumn = (P, rp, s, v) => {
  K.cob(P, rp, s, [5, 6, 5], 5, 5, true, mix(rp[0], rp[1], .35), .55);
  const iv = ['#7a2418', '#a8381c', '#c87a28'];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 6, 4); if (n > .7 + y * .012 && H(x, y, s) < .8) P.px(x, y, iv[n > .78 ? 2 : n > .68 ? 1 : 0]); }
  for (let i = 0; i < 4; i++) wp(P, 1 + floor(H(i, 1, s) * 14), 12 + floor(H(i, 2, s) * 3), iv[i % 3]);
  foot(P, rp, 1);
};
TP.autumn = (P, rp, s, v) => { clump(P, RP('#b04a18'), s, 4, { gap: .9, bias: .0 }); for (let i = 0; i < 3; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), ['#f0b838', '#e8e048', '#8a2a14'][i]); };
/* ---------------- sandruin: carved sandstone with hieroglyph band ---------------- */
F.sandruin = (P, rp, s, v) => {
  K.cob(P, rp, s, [5, 6, 5], 8, 4, false, mix(rp[0], rp[1], .35), .5);
  P.rect(0, 5, 16, 6, rp[1]); P.hl(0, 5, 16, rp[0]); P.hl(0, 10, 16, rp[3]);
  const g = RP('#3a6a8a')[3]; const gl = [[0, 1, 2, 4], [1, 0, 1, 3], [2, 2, 0, 1]];
  for (let i = 0; i < 4; i++) { const x = 1 + i * 4, t = floor(H(i, v, s) * 4); wp(P, x + 1, 6, g); wp(P, x + 1, 7, g); wp(P, x + 1, 8, g); wp(P, x + 1, 9, g); if (t === 0) { wp(P, x, 7, g); wp(P, x + 2, 8, g); } else if (t === 1) { wp(P, x, 6, g); wp(P, x + 2, 6, g); wp(P, x, 9, g); wp(P, x + 2, 9, g); } else if (t === 2) { wp(P, x, 8, g); wp(P, x + 2, 7, g); wp(P, x + 2, 9, g); } else { wp(P, x, 7, g); wp(P, x + 2, 7, g); wp(P, x + 1, 5, '#d8b448'); } }
  for (let x = 0; x < 16; x++) if (H(x, 7, s) < .3) P.px(x, 13, mix(P.get(x, 13), '#e8d090', .5));
  foot(P, rp, 1);
};
TP.sandruin = (P, rp, s, v) => { K.cob(P, rp, s, [8, 8], 6, 4, false, mix(rp[0], rp[1], .3), .5); DL.crack(P, rp, s, {}); };
/* ---------------- bog: peat bank with dead reeds ---------------- */
F.bog = (P, rp, s, v) => {
  fillN(P, rp, s, 1);
  for (let i = 0; i < 6; i++) { const x = floor(H(i, 1, s) * 16), y0 = 1 + floor(H(i, 2, s) * 4), l = 5 + floor(H(i, 3, s) * 6); for (let j = 0; j < l; j++) wp(P, x + (j > 6 ? 1 : 0), y0 + j, j < 2 ? '#c8b070' : j % 3 ? '#8a7a48' : '#5a4a2c'); }
  for (let i = 0; i < 5; i++) { const x = floor(H(i, 5, s) * 16), y = 4 + floor(H(i, 6, s) * 8); blob(P, x, y, 2, s + i, '#2a3a1a', .55); }
  for (let x = 0; x < 16; x++) { P.px(x, 13, '#14100a'); P.px(x, 14, mix('#1c1810', '#5a7a5a', (x * 3 % 5) / 12)); P.px(x, 15, '#0a0806'); }
};
TP.bog = (P, rp, s, v) => { clump(P, RP('#2a3418'), s, 4, { gap: 1.2 }); for (let i = 0; i < 4; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, '#b8a868'); wp(P, x + 1, y + 1, '#b8a868'); } };
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const FL = PT.floor;
const det = (P, rp, s, d, list, c) => { if (d > 0 && list[d - 1]) { const [n, o] = typeof list[d - 1] === 'string' ? [list[d - 1], c] : list[d - 1]; DL[n](P, rp, s + 11 * d, o || c); } };
/* each: (P, rp, s, v, d) ; d = detail index 0..7 */
FL.forest = (P, rp, s, v, d) => { bGrass(P, rp, s, 38, 3, [rp[1], mix(rp[3], '#6aa84a', .3), mix(rp[4], '#a0d070', .3)]); det(P, rp, s, d, ['leaves', 'patchD', 'shroom', 'patchL', 'twig', 'flowers', 'pebbles'], { a: ['#8a5a2a', '#b87a30', '#a04a20'], k: '#4a3620', l: '#7ab050' }); if (d === 6) DL.flowers(P, rp, s, { a: ['#f8f8f8'], b: '#f0d050' }); };
FL.snow = (P, rp, s, v, d) => { bSnow(P, rp, s); det(P, rp, s, d, ['sparkle', 'patchD', 'pebbles', 'lines', 'crack', 'spots', 'patchD'], { s: '#ffffff', k: '#8aa8c8', a: ['#b8d0e8'], l: '#ffffff' }); if (d === 6) DL.twig(P, rp, s, { k: '#5a4a3a' }); };
FL.desert = (P, rp, s, v, d) => { bDune(P, rp, s, 1.6 + (v % 3) * .4, 3); det(P, rp, s, d, ['pebbles', 'crack', 'lines', 'spots', 'bones', 'patchD', 'sparkle'], { k: '#a07a3c', a: ['#a8843c', '#8a6a2c'], l: '#f4dca0', s: '#fff4c0' }); };
FL.swamp = (P, rp, s, v, d) => { noiseBase(P, rp, s, 1.1); for (let i = 0; i < 6; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); DL.patchD(P, rp, s + i, { k: '#1c2c1a' }); } bGrass(P, rp, s + 3, 10, 2, [rp[1], '#5a7a3a', '#86a64a']); det(P, rp, s, d, ['puddle', 'shroom', 'twig', 'patchC', 'bones', 'pebbles', 'puddle'], { w: '#2a3c2c', wl: '#7a9a6a', a: ['#c8a070'], k: '#3a2c1c' }); };
FL.coast = (P, rp, s, v, d) => { bDune(P, rp, s, .8, 2); det(P, rp, s, d, ['pebbles', 'puddle', 'lines', 'patchD', 'glint', 'crack', 'spots'], { w: '#9acad8', wl: '#e8fcff', k: '#b8a070', a: ['#f0c0b0', '#f8f0e0', '#e890a0'], l: '#fff8e0' }); if (d === 6) DL.glint(P, rp, s, { a: ['#fff', '#f0b0c0'] }); };
FL.volcano = (P, rp, s, v, d) => { bVor(P, rp, s, 4, { edge: .9, nz: .3, line: mix(rp[0], '#000', .3) }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = vor(x + .5, y + .5, s, 4); if (q.e < .9 && H(q.id, 2, s) < .1 + (v % 4) * .03) P.px(x, y, (x + y) % 3 ? '#a8300c' : '#ff7a1a'); } det(P, rp, s, d, ['crackLava', 'pebbles', 'patchD', 'spots', 'crackLava', 'sparkle', 'crack'], { a: ['#ff6a1a', '#ffc040'], k: '#14090c', s: '#ffb040' }); };
FL.crystal = (P, rp, s, v, d) => { bVor(P, rp, s, 4, { edge: .8, nz: .25, facet: true, line: mix(rp[0], '#000', .2) }); det(P, rp, s, d, ['sparkle', 'glint', 'patchL', 'sparkle', 'crack', 'glint', 'spots'], { s: '#e8d8ff', a: ['#c090ff', '#60e0ff', '#ff80e0'], l: '#b090f0' }); };
FL.graveyard = (P, rp, s, v, d) => { bVor(P, rp, s, 3, { edge: 1, nz: .4, line: mix(rp[0], '#000', .2) }); for (let i = 0; i < 4; i++) DL.patchC(P, rp, s + i * 7, { a: ['#38583a'] }); det(P, rp, s, d, ['bones', 'crack', 'patchD', 'flowers', 'leaves', 'pebbles', 'rune'], { a: ['#8a7aa8', '#60805a'], k: '#10140f', b: '#c8c0a0' }); if (d === 4) DL.flowers(P, rp, s, { a: ['#c8c0e0'], b: '#e8d060' }); };
FL.meadow = (P, rp, s, v, d) => { bGrass(P, rp, s, 44, 3, [rp[1], rp[3], mix(rp[4], '#d0f090', .3)]); det(P, rp, s, d, ['flowers', 'flowers', 'patchL', 'flowers', 'pebbles', 'patchD', 'flowers'], { a: [['#f06a8a', '#f8f8ff', '#c080e8', '#f8e070'][v % 4], '#ffffff', '#f8e070'], b: '#f8d040', k: '#2e6a30', l: '#9ad06a' }); };
FL.canyon = (P, rp, s, v, d) => { bStrata(P, rp, s, 4, 0); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, rp[1]); wp(P, x + 1, y, rp[3]); } det(P, rp, s, d, ['crack', 'pebbles', 'lines', 'patchD', 'bones', 'crack', 'sparkle'], { k: mix(rp[0], '#000', .3), l: '#e8a070', s: '#ffd0a0' }); };
FL.jungle = (P, rp, s, v, d) => { bLeafLitter(P, rp, s, ['#1e6a2c', '#3a9a3a', '#7ac85a'], 20); DL.vine(P, rp, s + 4, { a: ['#4a2a1a', '#6a4a2a'] }); det(P, rp, s, d, ['flowers', 'patchD', 'twig', 'shroom', 'patchL', 'leaves', 'pebbles'], { a: ['#e8505a', '#ffb040', '#f8f0d0', '#2e8a30'], b: '#fff0a0', k: '#10301a', l: '#8ad868' }); };
FL.icecave = (P, rp, s, v, d) => { bVor(P, rp, s, 3, { edge: .7, nz: .3, facet: false, line: mix(rp[3], '#ffffff', .6) }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 5, 8); if (n > .66) P.px(x, y, mix(P.get(x, y), '#ffffff', .35)); } det(P, rp, s, d, ['crack', 'sparkle', 'patchL', 'lines', 'crack', 'sparkle', 'spots'], { k: '#3a6a9a', s: '#ffffff', l: '#ffffff', a: ['#ffffff', '#d8f4ff'] }); };
FL.mine = (P, rp, s, v, d) => { noiseBase(P, rp, s, .9); for (let i = 0; i < 14; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i % 3 ? rp[3] : rp[0]); wp(P, x + 1, y, rp[1]); } det(P, rp, s, d, ['rail_h', 'glint', 'pebbles', 'rail_h', 'crack', 'patchD', 'glint'], { a: ['#e8c848', '#60c8e0', '#e86a50'], k: '#1a120c' }); if (d === 1 || d === 4) { for (let x = 0; x < 16; x += 4) P.vl(x + 1, 0, 0, 0); } };
FL.mansion = (P, rp, s, v, d) => { bPlank(P, rp, s, 4, v % 3 === 2); det(P, rp, s, d, ['stain', 'crack', 'pebbles', 'sparkle', 'crack', 'stain', 'pebbles'], { a: ['#d8b848', '#8a1c2c', '#a82a3c', '#7a1424'], k: '#1c0e08', s: '#fff0b0' }); if (d === 5) DL.sparkle(P, rp, s, { s: '#ffe8b0' }); };
FL.sunken = (P, rp, s, v, d) => { bVor(P, rp, s, 3, { edge: 1, nz: .4, line: mix(rp[0], '#000', .3) }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 7, 4); if (n > .62) P.px(x, y, mix(P.get(x, y), '#3ab07a', .55)); } det(P, rp, s, d, ['sparkle', 'puddle', 'bones', 'glint', 'patchC', 'crack', 'spots'], { s: '#aef0e0', w: '#1c4a58', wl: '#8ad8e8', a: ['#e8d8c0', '#f08aa0', '#7ae8c8'], k: '#0c2830' }); };
FL.void = (P, rp, s, v, d) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 8) * .55 + wn(x, y, s + 2, 4) * .45; P.px(x, y, mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * .9)); const u = x % 8, w = y % 8; if (u === 0 || w === 0) P.px(x, y, mix(P.get(x, y), rp[0], .6)); else if (u === 1 || w === 1) P.px(x, y, mix(P.get(x, y), rp[3], .2)); } for (let i = 0; i < 3; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), i === 0 ? '#ffffff' : '#9a78ff'); det(P, rp, s, d, ['rune', 'eyeglow', 'crack', 'sparkle', 'rune', 'patchL', 'eyeglow'], { a: ['#8a60ff', '#e0d0ff'], k: '#6a40e8', s: '#b090ff', l: '#5a3aa0' }); };
FL.sky = (P, rp, s, v, d) => { noiseBase(P, rp, s, .35); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 3, 8); if (abs(n - .5) < .035) P.px(x, y, mix(P.get(x, y), '#9aaed4', .6)); } for (let i = 0; i < 16; i++) { wp(P, i, 0, '#e8d890'); wp(P, 0, i, '#e8d890'); wp(P, i, 1, mix(gp(P, i, 1), '#ffffff', .6)); wp(P, 1, i, mix(gp(P, 1, i), '#ffffff', .6)); } det(P, rp, s, d, ['sparkle', 'patchL', 'crack', 'glint', 'rune', 'spots', 'patchD'], { s: '#fffbe0', a: ['#f0d878', '#ffffff'], k: '#9aaed4', l: '#ffffff' }); };
FL.clockwork = (P, rp, s, v, d) => { bBrass(P, rp, s); det(P, rp, s, d, ['gears', 'rivet', 'crack', 'gears', 'stain', 'glint', 'rivet'], { a: ['#c8a838', '#6ac8e8'], k: '#1c1208' }); };
FL.mushroom = (P, rp, s, v, d) => { noiseBase(P, rp, s, 1); for (let i = 0; i < 12; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16), c = i % 3 ? '#60f0e0' : '#e060c0'; wp(P, x, y, mix(gp(P, x, y), c, .75)); } for (let i = 0; i < 4; i++) DL.patchL(P, rp, s + i * 5, { l: '#7a5a8a' }); det(P, rp, s, d, ['shroom', 'patchD', 'sparkle', 'shroom', 'spots', 'glint', 'patchC'], { a: ['#d8508a', '#60e0d0'], s: '#80fff0', k: '#241a30' }); };
FL.autumn = (P, rp, s, v, d) => { bLeafLitter(P, rp, s, ['#d8661c', '#b8321c', '#e8a02c', '#8a2a14', '#e8d058'], 26); det(P, rp, s, d, ['pebbles', 'twig', 'patchD', 'shroom', 'leaves', 'patchL', 'crack'], { a: ['#e8a02c', '#c8481c', '#8a2a14'], k: '#3a2418', l: '#e8c050' }); };
FL.sandruin = (P, rp, s, v, d) => { bVor(P, rp, s, 2, { edge: 1.1, nz: .5, line: mix(rp[0], rp[1], .4) }); bDune(P, rp, s + 3, .6, 2); det(P, rp, s, d, ['crack', 'rune', 'bones', 'pebbles', 'rune', 'patchD', 'glint'], { a: ['#3a6a8a', '#d8b448'], k: mix(rp[0], '#000', .2), b: '#d8d0b0' }); if (d === 2) DL.rune(P, rp, s, { a: ['#c89a30'] }); };
FL.bog = (P, rp, s, v, d) => { noiseBase(P, rp, s, 1.2); for (let i = 0; i < 5; i++) DL.patchD(P, rp, s + i * 9, { k: '#1a160c' }); for (let i = 0; i < 18; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i % 2 ? '#4a5a2a' : '#2a3418'); wp(P, x, y - 1, i % 2 ? '#6a7a3a' : '#2a3418'); } det(P, rp, s, d, ['puddle', 'twig', 'patchC', 'shroom', 'bones', 'puddle', 'pebbles'], { w: '#1e2a24', wl: '#7a9a78', a: ['#5a7a2a', '#b8a868'], k: '#3a2e1c' }); };
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const HZ = PT.hz, DRm = PT.door;
const pal6 = (b, hi) => { const r = RP(b); return [r[0], r[1], r[2], r[3], r[4], C(hi || mix(r[4], '#ffffff', .6))]; };
const ph4 = f => f * PI / 2;
function bub(P, f, s, pal, n) { for (let i = 0; i < (n || 2); i++) { const q = (f + i * 2) % 4, x = 2 + floor(H(i, 7, s + 2) * 11), y = 2 + floor(H(i, 8, s + 2) * 11); if (q === 1) P.px(x, y, pal[5]); else if (q === 2) { P.px(x, y, pal[5]); P.px(x + 1, y, pal[4]); P.px(x, y + 1, pal[4]); P.px(x + 1, y + 1, pal[3]); } else if (q === 3) { P.px(x - 1, y, pal[5]); P.px(x + 2, y, pal[5]); P.px(x, y - 1, pal[4]); P.px(x + 1, y + 2, pal[4]); } } }
/* generic fluid: wave field + optional features */
function fluid(P, f, pal, s, o) {
  o = o || {}; const ph = ph4(f), k = o.k || 1;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = .5 + .25 * sin(TAU * (x * k + y * (o.dir || 1)) / 16 + ph) + .2 * sin(TAU * (y * 2 - x) / 16 - ph + (o.p2 || 0)) + (bay(x, y) - .5) * .14 + (o.nz ? (wn(x, y, s, 4) - .5) * o.nz : 0);
    P.px(x, y, pal[v < .4 ? 1 : v < .68 ? 2 : v < .9 ? 3 : 4]);
  }
  if (o.foam) for (let x = 0; x < 16; x++) { const y = md(round(4 + 8 * ((x + f * 4) % 16) / 16 * 0 + 3 * sin(TAU * x / 16 + ph)) + (o.foam === 2 ? 8 : 0), 16); P.px(x, y, pal[5]); if ((x + f) % 3) P.px(x, md(y + 1, 16), pal[4]); }
  if (o.sparkle) for (let i = 0; i < 2; i++) { const x = 2 + floor(H(i, 2, s) * 11), y = 2 + floor(H(i, 3, s) * 12); if ((f + i) % 3 === 0) { P.px(x, y, pal[5]); P.px(x + 1, y, pal[4]); } }
  if (o.bubbles) bub(P, f, s, pal, o.bubbles);
  if (o.lily) for (const [x, y] of [[4, 5], [11, 11]]) { const g = ['#2e7a3a', '#48a850', '#78d060']; P.rect(x - 2, y - 1, 5, 3, g[1]); P.hl(x - 1, y - 2, 3, g[1]); P.hl(x - 2, y - 1, 5, g[2]); P.px(x, y - 1, pal[2]); P.px(x + 1, y, pal[2]); P.hl(x - 1, y + 2, 3, g[0]); if (o.lily === 2) { P.px(x - 1, y - 2, '#f8e0f0'); P.px(x - 1, y - 3, '#f070a0'); P.px(x, y - 2, '#f070a0'); } }
  if (o.leaves) for (let i = 0; i < 4; i++) { const x = md(floor(H(i, 1, s) * 16) + f, 16), y = 1 + floor(H(i, 2, s) * 14), c = o.leaves[i % o.leaves.length]; P.px(x, y, c); P.px(x + 1, y, mix(c, '#000', .35)); }
  if (o.floes) for (let i = 0; i < 3; i++) { const cx = md(floor(H(i, 1, s) * 16) + (f >> 1), 16), cy = 2 + floor(H(i, 2, s) * 12); for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) { if (abs(x) + abs(y) * 1.5 > 2.6) continue; const wx = md(cx + x, 16), wy = md(cy + y, 16); P.px(wx, wy, y < 0 || (x < 0 && y === 0) ? '#f4fcff' : '#bfe0f4'); } }
  if (o.streak) for (let i = 0; i < 3; i++) { const y = 2 + floor(H(i, 1, s) * 12), x0 = md(floor(H(i, 2, s) * 16) + f * 2, 16); for (let k2 = 0; k2 < 4; k2++) P.px(md(x0 + k2, 16), y, pal[4]); }
  if (o.caustic) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = sin(TAU * (x * 2 + y) / 16 + ph) + sin(TAU * (y * 2 - x * 1) / 16 - ph * 1) ; if (abs(a) < .22) P.px(x, y, pal[4]); }
  if (o.drift) for (let i = 0; i < 3; i++) { const x = md(floor(H(i, 1, s) * 16) + f * 2, 16), y = 2 + floor(H(i, 2, s) * 12); P.px(x, y, o.drift[0]); P.px(x + 1, y, o.drift[1]); P.px(x, y + 1, o.drift[1]); }
}
const mkf = (base, hi, o, sk) => (P, f, s) => fluid(P, f, pal6(base, hi), s + (sk || 0), o);
HZ.forest = mkf('#2e6a4e', '#c8f0d8', { lily: 1, sparkle: 1, nz: .2 });
HZ.meadow = mkf('#2e7ab0', '#d8f4ff', { lily: 2, sparkle: 1 });
HZ.coast = mkf('#2a9ab8', '#ffffff', { foam: 1, sparkle: 1, k: 1 });
HZ.canyon = mkf('#8a5a34', '#e8c898', { streak: 1, nz: .3 });
HZ.mine = mkf('#2a9a8a', '#c8fff0', { bubbles: 2, sparkle: 1 });
HZ.mushroom = mkf('#5a3a98', '#a8fff0', { bubbles: 3, sparkle: 1, nz: .2 });
HZ.mansion = mkf('#6a2a98', '#e8b8ff', { bubbles: 2, nz: .35 });
HZ.autumn = mkf('#2a4a5a', '#b8d8e0', { leaves: ['#d8661c', '#b8321c', '#e8a02c', '#8a2a14'], sparkle: 1 });
HZ.icecave = mkf('#4a8ac0', '#ffffff', { floes: 1, sparkle: 1 });
HZ.sunken = mkf('#1a4a6a', '#9aeaf8', { caustic: 1, k: 1 });
HZ.sandruin = (P, f, s) => { const pal = pal6('#2a2430', '#a89060'); fluid(P, f, pal, s, { nz: .5, k: 1 }); bub(P, f, s, pal, 3); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (H(x, y, s + 9) < .02) P.px(x, y, '#d8b448'); };
HZ.swamp = mkf('#26382a', '#b0cc78', { lily: 2, bubbles: 2, nz: .3 }); /* MAPQA: murky bog water (was a bright green that read as grass) */
HZ.bog = (P, f, s) => { const pal = pal6('#3a2e1c', '#9a8a58'); fluid(P, f, pal, s, { nz: .5, bubbles: 3 }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 2, 4); if (n > .66) P.px(x, y, mix(P.get(x, y), '#5a7a2a', .7)); } };
HZ.jungle = (P, f, s) => { const pal = pal6('#4ab828', '#e8ff98'); fluid(P, f, pal, s, { bubbles: 3, nz: .25 }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 2, 4); if (n > .7) P.px(x, y, mix(P.get(x, y), '#1a5a1c', .7)); } };
HZ.graveyard = (P, f, s) => { const pal = pal6('#4a7a6a', '#e8fff0'); fluid(P, f, pal, s, { nz: .5, k: 1 }); bub(P, f, s, pal, 2); const q = f % 4; for (const [x, y] of [[5, 10], [11, 4]]) { const k = (q + x) % 4; if (k === 1) { P.px(x, y, '#e8f0e0'); P.px(x + 1, y, '#e8f0e0'); P.px(x, y + 1, '#2a3a30'); P.px(x + 1, y + 1, '#2a3a30'); } } };
HZ.volcano = (P, f, s) => hzMolten(P, f, HPAL.lava.map(C), s, .58);
HZ.snow = (P, f, s) => {
  const rp = RP('#a8d0ec');
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = vor(x + .5, y + .5, s, 3), t = H(q.id, 2, s), fl = (f + q.id) % 4 === 0 && H(q.id, 4, s) < .4; let c = t < .35 ? rp[3] : t < .7 ? rp[2] : mix(rp[3], '#fff', .4); if (fl) c = mix(c, '#fff', .5); if (q.e < 1.2) c = mix('#1a3a60', rp[1], .3); else if (q.e < 2) c = mix(c, rp[1], .25); P.px(x, y, c); }
  for (let i = 0; i < 2; i++) { const x = 2 + floor(H(i, 1, s) * 12), y = 2 + floor(H(i, 2, s) * 12); if ((f + i) % 2 === 0) { P.px(x, y, '#fff'); P.px(x + 1, y, '#e8f8ff'); } }
};
HZ.desert = (P, f, s) => {
  const rp = RP('#d4a860'); const ph = ph4(f);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = sin(TAU * 3 * y / 16 + 1.5 * sin(TAU * x / 16) - ph) ; P.px(x, y, v > .6 ? rp[3] : v < -.6 ? rp[1] : rp[2]); }
  for (const [cx, cy] of [[5, 5], [11, 11]]) { const r = (f + (cx > 8 ? 2 : 0)) % 4; for (let y = -3; y <= 3; y++) for (let x = -4; x <= 4; x++) { const d = sqrt(x * x + y * y * 1.6); if (d < 1.6 + r * .35) P.px(cx + x, cy + y, '#4a3418'); else if (d < 2.4 + r * .35) P.px(cx + x, cy + y, d < 2.6 ? '#7a5828' : rp[1]); } P.px(cx - 1, cy - 1, '#2a1c0c'); }
  for (let i = 0; i < 3; i++) P.px(floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), '#f4dca0');
};
function electric(P, f, s, base, c1, c2) {
  const rp = RP(base);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4); P.px(x, y, mix(rp[1], n < .5 ? rp[0] : rp[2], abs(n - .5))); }
  for (let b = 0; b < 2; b++) { let x = 0, y = 3 + b * 8 + floor(H(f, b, s) * 3); for (; x < 16; x++) { P.px(x, y, c2); P.px(x, y + 1, mix(c1, '#000', .45)); const r = H(x, f * 3 + b, s + 4); y += r < .3 ? -1 : r > .7 ? 1 : 0; y = max(1, min(14, y)); P.px(x, y, c1); if (r > .85) { P.px(x, y + 1, c1); P.px(x, y + 2, c2); } } }
  for (let i = 0; i < 3; i++) { const x = floor(H(i, f, s) * 16), y = floor(H(i, f + 9, s) * 16); P.px(x, y, '#fff'); }
}
HZ.crystal = (P, f, s) => electric(P, f, s, '#2a1a5a', '#a070ff', '#ffffff');
HZ.clockwork = (P, f, s) => electric(P, f, s, '#2a2418', '#ffd848', '#ffffff');
HZ.void = (P, f, s) => {
  const ph = ph4(f);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const a = sin(TAU * (x + y) / 16 + ph) + sin(TAU * (2 * x - y) / 16 - ph + 1) , n = wn(x, y, s, 4); let c = mix('#05020c', '#1a0e38', n); if (a > 1.3) c = '#6a40e8'; else if (a > .8) c = '#3a2290'; else if (a > .3) c = '#1a1048'; P.px(x, y, c); }
  for (let i = 0; i < 4; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); if ((f + i) % 3) P.px(x, y, (f + i) % 3 === 1 ? '#fff' : '#b090ff'); }
  for (let i = 0; i < 16; i++) { const d = i; P.px(i, 0, mix(gp(P, i, 0), '#8a60ff', .4)); P.px(0, i, mix(gp(P, 0, i), '#8a60ff', .4)); }
};
HZ.sky = (P, f, s) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = y / 16; P.px(x, y, mix('#2a5aa8', '#78b8f0', t * .6 + wn(x, y, s, 8) * .25)); }
  for (const [cx, cy, r] of [[4, 4, 3], [12, 11, 4], [8, 14, 2]]) { const X = md(cx + f * 2, 16); for (let y = -2; y <= 2; y++) for (let x = -r; x <= r; x++) { const q = x * x / (r * r) + y * y / 5; if (q < 1) wp(P, X + x, cy + y, y < 0 ? '#ffffff' : q < .6 ? '#dce8f8' : '#a8c4e8'); } }
  for (let i = 0; i < 2; i++) P.px(floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), '#fff');
};
/* ---------------- doors ---------------- */
DRm.forest = { c: '#6a4a2a', m: '#3a4a2a', style: 'wood', g: '#a8e890', d: '#10281a', frame: '#2a5424' };
DRm.snow = { c: '#7aa8d0', m: '#c8e0f4', style: 'crystal', g: '#e0f4ff', d: '#10203a', k: '#ffffff' };
DRm.desert = { c: '#8a6a34', m: '#a8884a', style: 'stone', g: '#ffd070', d: '#2a1a0c', k: '#e8c060' };
DRm.swamp = { c: '#4a3a22', m: '#3a4a30', style: 'wood', g: '#a8c060', d: '#0c1a10', k: '#8a9a50' };
DRm.coast = { c: '#6a5a3a', m: '#7a8a9a', style: 'wood', g: '#a8e8f0', d: '#0c2030', k: '#c8d8e0' };
DRm.volcano = { c: '#2a1c20', m: '#c4400c', style: 'bars', g: '#ff8a30', d: '#3a0c08' };
DRm.crystal = { c: '#7a58d0', m: '#8a6af0', style: 'crystal', g: '#d0b0ff', d: '#1a1040', k: '#ffffff' };
DRm.graveyard = { c: '#2a2a32', m: '#5a5a66', style: 'bars', g: '#90e0a8', d: '#0a1410' };
DRm.meadow = { c: '#8a5a2a', m: '#6a4a2a', style: 'wood', g: '#fff0b0', d: '#4a3a20', k: '#f0d060', frame: '#3e8a3c' };
DRm.canyon = { c: '#6a3a24', m: '#8a5a3a', style: 'wood', g: '#ffb860', d: '#2a1008', k: '#e0a050' };
DRm.jungle = { c: '#5a3a1a', m: '#2e6a30', style: 'wood', g: '#c8f080', d: '#0c2810', frame: '#2c7a2c' };
DRm.icecave = { c: '#8ac8f0', m: '#e0f4ff', style: 'crystal', g: '#e8fbff', d: '#0a1830', k: '#ffffff' };
DRm.mine = { c: '#6a4a28', m: '#7a7a86', style: 'wood', g: '#ffc858', d: '#201408', k: '#d0a040' };
DRm.mansion = { c: '#4a2418', m: '#c8a038', style: 'wood', g: '#fff0b8', d: '#301820', k: '#e8c848', frame: '#c8a038' };
DRm.sunken = { c: '#2a5a5a', m: '#5a8a80', style: 'stone', g: '#7ae8c8', d: '#041820', k: '#9ae8d0' };
DRm.void = { c: '#1a0e38', m: '#8a60ff', style: 'stone', g: '#b090ff', d: '#08040e', k: '#8a60ff' };
DRm.sky = { c: '#e8f0ff', m: '#f0d878', style: 'stone', g: '#fffbe0', d: '#6a8ac8', k: '#f0d878', frame: '#f0d878' };
DRm.clockwork = { c: '#5a4a28', m: '#b89038', style: 'bars', g: '#ffd070', d: '#2a1c0c' };
DRm.mushroom = { c: '#7a3a8a', m: '#d8508a', style: 'wood', g: '#80fff0', d: '#1a0c28', k: '#f0e0f8' };
DRm.autumn = { c: '#6a3a1a', m: '#8a4a28', style: 'wood', g: '#ffd070', d: '#301808', k: '#e0a040', frame: '#c8581c' };
DRm.sandruin = { c: '#9a7a40', m: '#3a6a8a', style: 'stone', g: '#ffd878', d: '#2a1c0a', k: '#3a6a8a' };
DRm.bog = { c: '#3a3022', m: '#4a5a2a', style: 'wood', g: '#a8b860', d: '#0c1008', k: '#8a9a50' };
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const DECO = T.deco = T.deco || {};
const dd = (th, cat) => { DECO[th] = DECO[th] || { solid: [], med: [], open: [], small: [], wall: [], hazardName: '' }; return (name, w, h, n, fps, fn, o) => { const key = th + '_' + name; def(key, w, h, n, fps, fn, o); DECO[th][cat].push(key); }; };
T._t2.dd = dd; T._t2.DECO = DECO;
/* ---- shared archetypes ---- */
function trunk(P, x, h, w, col, flare) { P.cyl(x - (w >> 1), -h, w, h + 1, col); if (flare !== 0) { P.cap(x - (w >> 1), 0, x - (w >> 1) - 2, 1, .9, col); P.cap(x + (w >> 1), 0, x + (w >> 1) + 2, 1, .9, col); } }
function leafBlob(P, cx, cy, rx, ry, main, hi, lo, s) { lump(P, cx, cy, rx, ry, main, s, .35); }
/* canopy built from lumps: list of [dx,dy,rx,ry,tone] tone 0 dark 1 main 2 light */
function canopy(P, cols, lumps, s) { lumps.forEach(([x, y, rx, ry, t], i) => lump(P, x, y, rx, ry, cols[t], (s || 0) + i * 3, .35)); }
function pine(P, o) {
  gs(P, o.sh || 8, 3); P.cyl(-1, -o.tr, 3, o.tr + 1, o.tk || '#4a3524');
  o.tiers.forEach(([b, hw, h], i) => { P.fill(-hw - 1, b - h, hw + 1, b + 1, (x, y) => { const t = (y - (b - h)) / h; if (t < 0 || t > 1) return null; const wd = (hw + .6) * t + (H(floor(y), i, 7) < .5 ? .6 : -.2); if (abs(x) > wd) return null; let l = lit(x / hw * .9, (t - .5) * .5, .55); if (t > .86) l -= .5; else if (((floor(y) + i) & 1) && t > .4) l -= .12; return l; }, o.col, .2);
    if (o.snow) { for (let y = b - h; y < b - h * .45; y++) { const t = (y - (b - h)) / h, wd = (hw + .6) * t; for (let x = -wd; x <= wd; x++) { const sl = x < -wd * .2 ? 0 : 1; if (H(floor(x), y, i + 4) < .78 - t * .5) P.px(x, y, sl ? '#dce8f4' : '#ffffff'); } } }
  });
}
function cactus(P, o) {
  const rp = RP(o.col); gs(P, 7, 2); P.cyl(-3, -o.h, 7, o.h + 1, rp);
  for (let y = 4; y < o.h - 2; y += 4) { P.px(-2, -y, rp[4]); P.px(2, -y - 1, rp[0]); } P.ell(0, -o.h, 3.4, 1.8, o.col);
  for (const [s, y, l, up] of o.arms) { const x0 = s * 3; P.hl(min(x0, x0 + s * l), -y, l + 1, rp[2]); P.cyl(x0 + s * l - 1, -y - up, 3, up + 1, rp); P.ell(x0 + s * l, -y - up, 1.8, 1.2, o.col); P.hl(min(x0, x0 + s * l), -y, l, rp[3]); }
  if (o.flower) P.px(0, -o.h - 1, o.flower), P.px(-1, -o.h - 1, '#fff'), P.px(1, -o.h - 1, '#fff');
}
function flameLight(P, f, cx, cy, r, col) { P.glow(cx, cy, r, col, .3 + [0, .06, 0, -.04][f % 4]); }
function leafVine(P, x, len, cols, s) { for (let i = 0; i < len; i++) { const o = round(sin(i * .6 + s) * 1.2); P.px(x + o, -i - 1 + 0, cols[0]); if (i % 4 === 2) { P.px(x + o + 1, -i, cols[1]); P.px(x + o + 2, -i, cols[2]); P.px(x + o - 1, -i - 1, cols[1]); } } }
T._t2.A = { trunk, canopy, pine, cactus, flameLight, leafVine };
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine } = A;
const bush = (P, cols, spec, s) => canopy(P, cols, spec, s);
/* ============ FOREST ============ */
{ const S = dd('forest', 'solid'), M = dd('forest', 'med'), O = dd('forest', 'open'), Sm = dd('forest', 'small'), W = dd('forest', 'wall'); DECO.forest.hazardName = 'pond';
  S('oak', 40, 52, 1, 0, P => { gs(P, 13, 3.5); trunk(P, 0, 20, 7, '#5a4030'); P.cap(0, -14, -9, -23, 1.4, '#4a3426'); P.cap(0, -16, 9, -24, 1.4, '#4a3426'); P.px(-1, -8, '#2a1c14'); P.px(-1, -7, '#2a1c14');
    canopy(P, ['#1e4a20', '#2e6a2c', '#4a8e3a'], [[-13, -26, 8, 7, 0], [13, -27, 8, 7, 0], [0, -24, 10, 7, 0], [-9, -35, 10, 8, 1], [10, -35, 10, 8, 1], [0, -42, 12, 9, 1], [-6, -44, 8, 6, 2], [6, -40, 6, 4, 2], [-12, -40, 5, 4, 2]], 2); });
  S('oak_tall', 30, 54, 1, 0, P => { gs(P, 9, 3); trunk(P, 0, 22, 5, '#5a4030'); P.cap(0, -18, -5, -26, 1, '#4a3426');
    canopy(P, ['#1e4a20', '#34752c', '#5a9e3c'], [[-6, -28, 7, 8, 0], [6, -30, 7, 8, 0], [0, -34, 9, 10, 1], [-3, -42, 7, 8, 1], [3, -48, 6, 6, 2], [-5, -38, 5, 5, 2]], 5); });
  S('thicket', 30, 24, 1, 0, P => { gs(P, 11, 2.5); canopy(P, ['#1c4020', '#2c5e2a', '#4a8a38'], [[-8, -6, 7, 6, 0], [8, -6, 7, 6, 0], [0, -9, 9, 8, 1], [-5, -15, 6, 5, 1], [5, -14, 6, 5, 2]], 7); for (const [x, y] of [[-8, -8], [3, -5], [8, -11], [-2, -14], [10, -5]]) { P.px(x, y, '#d02838'); P.px(x + 1, y, '#8a1020'); P.px(x, y - 1, '#ff7080'); } });
  M('stump_moss', 20, 16, 1, 0, P => { gs(P, 7, 2); const rp = RP('#5a4030'); P.fill(-6, -11, 6, 1, (x, y) => { if (y > 0 || y < -10 || abs(x) > 6) return null; return lit(x / 6, .3, .5); }, rp, .1); P.cap(-6, 0, -8, 1, 1, rp); P.cap(6, 0, 8, 1, 1, rp); P.ell(0, -10, 6.4, 2.8, '#8a6a46'); P.ell(0, -10, 4, 1.7, '#6e5236'); P.px(0, -10, '#4a3624'); for (let x = -6; x <= -1; x++) P.px(x, -11 + (x > -4 ? 0 : 1), x % 2 ? '#4a8a3a' : '#2e6a2c'); P.px(-5, -8, '#4a8a3a'); P.px(-6, -6, '#2e6a2c'); P.px(5, -4, '#c83a3a'); P.px(6, -4, '#e8d8c0'); P.px(5, -3, '#e8d8c0'); P.px(4, -4, '#9a2a2a'); });
  M('log_hollow', 36, 18, 1, 0, P => { gs(P, 14, 3); const rp = RP('#5a4230'); P.fill(-15, -12, 13, 0, (x, y) => { const ny = (y + 6) / 6; if (abs(ny) > 1) return null; return lit(0, ny * 1.1, .6); }, rp, .1); for (let i = 0; i < 6; i++) P.hl(-13 + floor(H(i, 1, 6) * 22), -10 + floor(H(i, 2, 6) * 8), 2, rp[1]); P.ell(14, -6, 3.6, 6, '#6a4a30'); P.ell(14, -6, 2.4, 4.6, '#16100a'); P.px(13, -9, '#8a6a46'); for (let x = -14; x < -4; x++) P.px(x, -12, x % 2 ? '#4a8a3a' : '#2e6a2c'); P.px(-9, -13, '#3a7a30'); P.px(-5, -13, '#4a8a3a'); P.px(-2, -14, '#c83a3a'); P.px(-1, -14, '#e8d8c0'); });
  M('fern', 24, 15, 1, 0, P => { gs(P, 8, 2, .3); const g = ['#1e5a28', '#2e8a38', '#6ac85a']; for (const [a, l] of [[-70, 11], [-40, 14], [-10, 15], [20, 14], [50, 12], [80, 9], [-95, 9]]) { const t = a * PI / 180; for (let i = 1; i <= l; i++) { const x = round(sin(t) * i * .85), y = -round(i * .75 * cos(t * .5)) - round(i * i * .006 * abs(sin(t)) * 2) + round(i * i * .018); P.px(x, y, i % 3 === 0 ? g[1] : g[1]); if (i % 2 === 0 && i < l - 1) { P.px(x - 1, y + 1, g[0]); P.px(x + 1, y + 1, g[2]); } } } P.px(0, -1, g[0]); });
  O('toadstool_ring', 34, 16, 2, 2, (P, f) => { P.glow(0, -2, 15, '#ff6080', .12 + f * .04); P.shadow(0, 1, 14, 3, .2); for (let i = 0; i < 9; i++) { const t = i / 9 * TAU, x = round(cos(t) * 13), y = round(sin(t) * 4) - 1; const h = 3 + (i % 3); P.vl(x, y - h + 1, h, '#e8e0cc'); P.ell(x, y - h, 2.2, 1.6, i % 2 ? '#d8344a' : '#e85a3a'); P.px(x - 1, y - h - 1, '#fff'); if ((i + f) % 4 === 0) P.px(x, y - h - 3, '#ffb0c0'); } });
  O('fireflies', 30, 28, 4, 3, (P, f) => { P.done = true; gs(P, 9, 2, .2); const g = ['#2e7a30', '#58b048']; for (let i = -3; i <= 3; i++) { const h = 4 + (abs(i) % 3); for (let j = 0; j < h; j++) P.px(i * 2, -j, j > h - 2 ? g[1] : g[0]); } for (const [x, y, c] of [[-5, -5, '#f8f8f8'], [4, -6, '#f8e070'], [0, -7, '#ffffff']]) { P.px(x, y, c); P.px(x + 1, y, c); } for (let i = 0; i < 6; i++) { const q = (f + i) % 4, t = i * 1.3 + f * .5, x = round(cos(t) * (6 + i)), y = -9 - round(abs(sin(t * 1.2)) * 12); const on = (f + i) % 3; P.glow(x, y, 3, '#d8ff60', on === 0 ? .55 : .25); P.px(x, y, on === 2 ? '#fff8a0' : '#e8ff60'); } });
  Sm('leafpile', 20, 9, 1, 0, P => { P.done = true; for (let i = 0; i < 18; i++) { const x = -8 + floor(H(i, 1, 3) * 16), y = -5 + floor(H(i, 2, 3) * 8), c = ['#a85a20', '#c87a28', '#6a8a30', '#8a4a1c'][i % 4]; if ((x * x) / 80 + (y + 1) * (y + 1) / 14 > 1) continue; P.px(x, y, c); P.px(x + 1, y, mix(c, '#000', .35)); P.px(x, y - 1, mix(c, '#fff', .2)); } }, { ay: 6, nol: 1 });
  Sm('clover', 16, 9, 1, 0, P => { P.done = true; blades(P, 0, 6, 4, ['#1e5a28', '#2e8a38', '#6ac85a'], 3, 1.6); for (const [x, y] of [[-3, -4], [2, -5], [4, -3]]) { P.px(x, y, '#ffffff'); P.px(x - 1, y, '#e8e8f0'); P.px(x + 1, y, '#e8e8f0'); P.px(x, y - 1, '#e8e8f0'); P.px(x, y, '#f8d848'); } }, { nol: 1, ay: 7 });
  W('vines', 16, 30, 1, 0, P => { P.done = true; for (const [x, l, s] of [[-4, 24, 0], [1, 30, 2], [5, 20, 4]]) { for (let i = 0; i < l; i++) { const o = round(sin(i * .5 + s) * 1.3), y = -l + i + 0; P.px(x + o, y + 0, i > l - 3 ? '#58b048' : '#2e6a2c'); if (i % 5 === 2) { P.px(x + o + 1, y, '#4a9a3c'); P.px(x + o + 2, y + 1, '#6ac85a'); P.px(x + o - 1, y + 1, '#3a8030'); } } } for (let x = -7; x <= 7; x++) P.px(x, -30 + (abs(x) > 5 ? 1 : 0), '#1e4a20'); }, { ay: 27, nol: 1 });
  W('branch', 24, 22, 1, 0, P => { gs(P, 0, 0); P.cap(-10, -20, 4, -17, 1.2, '#5a4030'); P.cap(0, -18, 8, -10, .8, '#4a3426'); canopy(P, ['#1e4a20', '#2e6a2c', '#4a8e3a'], [[-8, -14, 5, 4, 1], [0, -12, 6, 5, 1], [8, -8, 4, 4, 2], [3, -17, 4, 3, 2]], 4); }, { ay: 20 });
}
/* ============ SNOW ============ */
{ const S = dd('snow', 'solid'), M = dd('snow', 'med'), O = dd('snow', 'open'), Sm = dd('snow', 'small'), W = dd('snow', 'wall'); DECO.snow.hazardName = 'thin ice';
  S('pine', 26, 46, 1, 0, P => pine(P, { tr: 7, tiers: [[-5, 11, 10], [-12, 9, 9], [-19, 8, 9], [-26, 6, 8], [-33, 4, 8]], col: '#2a5a48', snow: true, sh: 8 }));
  S('pine_big', 36, 56, 1, 0, P => pine(P, { tr: 8, sh: 11, tiers: [[-6, 16, 12], [-14, 14, 11], [-22, 12, 11], [-30, 9, 10], [-38, 7, 9], [-46, 4, 9]], col: '#2a5a48', snow: true }));
  S('deadtree', 28, 44, 1, 0, P => { gs(P, 8, 3); const rp = '#5a4a40', rd = RP('#4a3c34'); P.cyl(-2, -26, 4, 27, rp); P.cap(0, -22, -9, -34, 1, rd); P.cap(-5, -30, -11, -32, .8, rd); P.cap(0, -24, 8, -36, 1, rd); P.cap(4, -32, 10, -34, .8, rd); P.cap(0, -26, 0, -42, 1, rd); for (const [x, y] of [[-9, -35], [-5, -31], [8, -37], [4, -33], [0, -43], [-2, -28], [2, -30], [-1, -20]]) { P.px(x, y, '#ffffff'); P.px(x + 1, y, '#dce8f4'); } });
  S('icespire', 20, 44, 1, 0, P => { P.glow(0, -20, 14, '#80c8ff', .12); gs(P, 8, 2.5, .3); const sh = (cx, h, w, l) => P.fill(cx - w - 1, -h - 1, cx + w + 1, 1, (x, y) => { const t = -y / h; if (t < 0 || t > 1.02) return null; const wd = w * (t < .75 ? 1 : (1 - t) / .25) + .3; const xl = x - cx - l * t * h * .12; if (abs(xl) > wd) return null; return xl < -wd * .2 ? .75 : xl < wd * .3 ? .25 : -.3; }, '#6ab0e8'); sh(0, 40, 4, 0); sh(-6, 22, 3, -1); sh(6, 26, 3, 1); P.px(-1, -30, '#fff'); P.px(0, -34, '#e8faff'); P.vl(-1, -26, 6, '#d8f4ff'); });
  M('boulder', 26, 20, 1, 0, P => { gs(P, 10, 3); rock(P, 0, 0, 10, 15, '#7a8498', 4); P.hl(-6, -15, 11, '#f4faff'); P.hl(-8, -14, 14, '#dce8f4'); P.hl(-5, -16, 8, '#fff'); P.px(-9, -13, '#dce8f4'); P.px(8, -12, '#cfdcea'); P.px(-3, -9, '#4a5260'); });
  M('drift', 32, 12, 1, 0, P => { gs(P, 13, 2, .2); lump(P, -6, -3, 12, 5, '#dce8f4', 3, .3); lump(P, 8, -3, 9, 4, '#e8f2fa', 4, .3); P.px(-9, -7, '#fff'); P.px(4, -6, '#fff'); P.px(10, -5, '#9ab4d0'); });
  M('snowman', 18, 30, 1, 0, P => { gs(P, 7, 2); P.ell(0, -6, 7, 6, '#eef6ff'); P.ell(0, -16, 5.4, 5, '#eef6ff'); P.ell(0, -23, 4.2, 4, '#f8fcff'); P.px(-2, -24, '#16161c'); P.px(2, -24, '#16161c'); P.px(0, -22, '#e8741c'); P.px(1, -22, '#e8741c'); P.px(2, -21, '#e8741c'); for (const y of [-17, -13]) P.px(0, y, '#16161c'); P.hl(-3, -17, 7, '#c83a3a'); P.px(3, -16, '#c83a3a'); P.px(3, -15, '#a02a2a'); P.cap(-5, -15, -10, -20, .5, '#5a4030'); P.cap(5, -15, 10, -19, .5, '#5a4030'); P.hl(-3, -27, 7, '#2a2a3a'); P.rect(-2, -31, 5, 4, '#2a2a3a'); P.hl(-2, -28, 5, '#c83a3a'); });
  O('campfire_snow', 26, 22, 4, 6, (P, f) => { litglow(P, 0, -6, 11, f); gs(P, 10, 3); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; rock(P, round(cos(t) * 9), round(sin(t) * 3.4) + 1, 2, 3, '#7a8498', i); } P.hl(-9, -4, 18, 'rgba(0,0,0,0)'); P.cap(-6, -1, 5, -4, 1.4, '#4a3524'); P.cap(5, 0, -5, -4, 1.4, '#5a4230'); P.outline(); P.hl(-4, -3, 8, '#7a1c08'); flame(P, 0, -3, 9, f, 3); ember(P, f, 0, -6, 3, 8); for (const x of [-10, 9, -7, 7]) P.px(x, -4 + (x & 1), '#fff'); }, { ay: 18 });
  O('sled', 30, 16, 1, 0, P => { gs(P, 12, 2); P.cap(-13, -2, 12, -2, .8, '#6a4a2c'); P.cap(-13, -1, -13, -5, .8, '#6a4a2c'); wood(P, -10, -9, 20, 5, '#8a5a30', 3, false); P.hl(-10, -9, 20, '#b88a52'); P.vl(-6, -11, 2, '#6a4a2c'); P.vl(6, -11, 2, '#6a4a2c'); sack(P, 0, -9, 4, 5, '#a08a60', 2); P.hl(-9, -4, 18, '#3a2616'); P.hl(-10, -2, 22, '#aeb0ba'); });
  Sm('footprints', 20, 8, 1, 0, P => { P.done = true; for (const [x, y] of [[-7, -1], [-3, -3], [1, -1], [5, -3]]) { P.rect(x, y, 2, 3, '#a8c0dc'); P.px(x, y, '#8aa4c4'); P.px(x + 1, y + 2, '#fff'); } }, { ay: 5, nol: 1 });
  Sm('frostbush', 18, 12, 1, 0, P => { gs(P, 7, 2, .3); const c = RP('#6a5a4a'); for (const [x, a] of [[-5, -60], [-2, -25], [1, 15], [4, 50], [0, -5]]) { const t = a * PI / 180; for (let i = 0; i < 9; i++) { P.px(round(x + sin(t) * i * .8), -round(i * .95), i < 2 ? c[0] : i % 3 ? c[2] : '#e8f4ff'); } } for (const [x, y] of [[-5, -6], [-1, -8], [3, -7], [5, -4], [0, -3]]) { P.px(x, y, '#fff'); P.px(x + 1, y, '#bfe0f4'); } P.hl(-6, -1, 13, '#dce8f4'); });
  W('icicles', 20, 18, 1, 0, P => { P.done = true; for (let x = -8; x <= 8; x += 2) { const h = 4 + floor(H(x + 20, 1, 5) * 9); for (let j = 0; j < h; j++) { const w = j < h - 3 ? 1 : 0; P.px(x, -18 + j, j === h - 1 ? '#ffffff' : '#bfe0f8'); if (w) { P.px(x - 1, -18 + j, '#e8f8ff'); } } P.px(x + 1, -18 + (j => 0)(0), '#80a8d0'); } for (let x = -9; x <= 9; x++) P.px(x, -19, '#f4fcff'); }, { ay: 20, nol: 1 });
  W('frost_lantern', 18, 26, 4, 5, (P, f) => { P.glow(0, -12, 10, '#80d8ff', .3 + (f & 1) * .08); P.cyl(-1, -4, 3, 5, '#6a7a90'); P.box(-4, -16, 9, 12, '#4a5a78', 1); P.rect(-3, -15, 7, 10, ['#b8f0ff', '#e0fbff', '#b8f0ff', '#90d8f0'][f]); P.px(0, -10, '#fff'); P.hl(-4, -17, 9, '#e8f4ff'); P.px(0, -19, '#9ab4d0'); P.vl(0, -19, 3, '#6a7a90'); }, { ay: 23 });
}
/* ============ DESERT ============ */
{ const S = dd('desert', 'solid'), M = dd('desert', 'med'), O = dd('desert', 'open'), Sm = dd('desert', 'small'), W = dd('desert', 'wall'); DECO.desert.hazardName = 'quicksand';
  S('cactus', 20, 40, 1, 0, P => cactus(P, { col: '#3a8a48', h: 34, arms: [[-1, 14, 5, 9], [1, 20, 5, 8]], flower: '#f06a8a' }));
  S('cactus_barrel', 18, 20, 1, 0, P => { gs(P, 7, 2); const rp = RP('#3a8a48'); P.fill(-8, -18, 8, 1, (x, y) => { const nx = x / 7.4, ny = (y + 9) / 9.5; const q = nx * nx + ny * ny; return q > 1 ? null : lit(nx, ny, sqrt(1 - q)); }, rp, .1); for (const x of [-4, -1, 2, 5]) { P.vl(x, -14, 12, rp[1]); } for (let y = 3; y < 17; y += 3) for (const x of [-5, -2, 1, 4]) P.px(x, -y, '#f0e8c0'); P.ell(0, -18, 2.2, 1.3, '#f0b8d0'); P.px(0, -19, '#f8e060'); });
  S('palm', 34, 52, 1, 0, P => { gs(P, 9, 3); const rp = RP('#7a5a38'); for (let i = 0; i < 30; i++) { const t = i / 30, x = round(sin(t * 1.4) * 4), y = -i - 1; P.rect(x - 1, y, 3, 1, rp[(i % 4 < 2) ? 2 : 1]); P.px(x - 1, y, rp[3]); } const cx = 4, cy = -31; const gg = ['#1e5a2c', '#2e8a3c', '#6ac85a']; for (const [a, l] of [[-170, 13], [-130, 14], [-95, 9], [-50, 14], [-10, 13], [20, 9], [160, 9]]) { const t = a * PI / 180; for (let i = 1; i <= l; i++) { const x = cx + round(cos(t) * i), y = cy + round(sin(t) * i * .55) + round(i * i * .028); P.px(x, y, gg[i % 3 === 0 ? 2 : 1]); P.px(x, y + 1, gg[0]); if (i % 2 === 0) { P.px(x, y + 2, gg[1]); } } } P.ell(cx, cy + 2, 2, 2, '#6a4a2a'); P.ell(cx + 3, cy + 3, 1.6, 1.6, '#7a5a2a'); });
  M('rock_red', 26, 18, 1, 0, P => { gs(P, 10, 3); rock(P, -2, 0, 9, 13, '#b08050', 3); rock(P, 8, 0, 5, 8, '#9a6c40', 4); P.hl(-8, -12, 8, '#e8c898'); P.px(-5, -6, '#6a4a28'); });
  M('skull_ox', 24, 16, 1, 0, P => { gs(P, 9, 2); P.cap(-9, -8, -2, -5, 1, '#d8d0b4'); P.cap(9, -8, 2, -5, 1, '#d8d0b4'); P.ell(0, -5, 5, 4.5, '#e8e0c4'); P.ell(0, -1, 3, 2, '#c8c0a4'); P.px(-2, -6, '#2a2018'); P.px(2, -6, '#2a2018'); P.px(-1, -2, '#2a2018'); P.px(1, -2, '#2a2018'); P.px(-9, -9, '#f0ead0'); P.px(9, -9, '#f0ead0'); P.hl(-6, 1, 13, '#c8a868'); });
  M('tent_nomad', 38, 28, 1, 0, P => { gs(P, 15, 3); P.fill(-17, -24, 17, 1, (x, y) => { const t = (y + 24) / 24; if (t < 0 || t > 1.04) return null; const w = 6 + 11 * t; if (abs(x) > w) return null; if (t > .45 && abs(x) < (t - .35) * 8 && y > -14) return -2; let l = x < -w * .1 ? .5 : -.2; if (floor(x + 30) % 6 < 2) l -= .22; return l; }, '#c85a3a'); P.hl(-9, -23, 19, '#e8b858'); P.hl(-16, -2, 33, '#e8b858'); P.hl(-17, -1, 35, '#9a6a30'); P.vl(0, -26, 3, '#6a4a2c'); P.px(0, -27, '#f0d060'); P.fill(-4, -14, 4, 1, (x, y) => { const t = (y + 14) / 14; return abs(x) < t * 4 + .5 && y > -14 ? lit(0, -.7, 0) : null; }, '#1c0c08'); });
  O('pots', 24, 20, 1, 0, P => { gs(P, 9, 2); const pot = (x, h, w, c) => { P.fill(x - w - 1, -h, x + w + 1, 1, (px, y) => { const t = (-y) / h, ww = w * (t < .3 ? .7 + t : t < .75 ? 1.1 : .55 + (1 - t) * 1.2); const nx = (px - x) / ww; if (abs(nx) > 1 || y > 0 || t > 1) return null; return lit(nx, 0, .6) + (floor(-y) % 4 === 0 ? -.15 : 0); }, c, .1); P.hl(x - w + 1, -h + 1, w * 2 - 1, '#5a2a1c'); }; pot(-6, 14, 5, '#b8603a'); pot(5, 10, 4, '#c8783c'); P.hl(-9, -6, 7, '#e8c070'); P.hl(2, -4, 6, '#3a2a1c'); });
  O('well_sand', 28, 26, 1, 0, P => { gs(P, 11, 3); P.fill(-10, -10, 10, 1, (x, y) => { const nx = x / 10; if (abs(nx) > 1 || y > 0) return null; return lit(nx, (y + 5) / 5 * .4, .6) - (floor(y + 20) % 4 === 0 ? .2 : 0) + (((floor(x + 30) + (floor((y + 20) / 4) & 1) * 2) % 4) === 0 ? -.2 : 0); }, '#c8a468', .2); P.ell(0, -10, 10, 3.6, '#e0c488'); P.ell(0, -10, 7.5, 2.4, '#1a1008'); P.cyl(-9, -24, 2, 15, '#7a5a38'); P.cyl(8, -24, 2, 15, '#7a5a38'); P.cap(-9, -24, 9, -24, 1, '#8a6a42'); P.vl(0, -23, 7, '#a89870'); P.rect(-1, -16, 3, 2, '#7a5a34'); });
  Sm('tumbleweed', 16, 12, 1, 0, P => { gs(P, 6, 1.5, .2); const c = RP('#a8884a'); for (let a = 0; a < 40; a++) { const t = a / 40 * TAU * 2.3, r = 4.5 + sin(a * 3.1) * 1.3; P.px(cos(t) * r, -6 + sin(t) * r * .9, a % 3 ? c[2] : c[3]); } P.px(-3, -8, c[4]); P.px(2, -4, c[0]); });
  Sm('dryshrub', 18, 12, 1, 0, P => { gs(P, 7, 2, .3); const c = RP('#8a7a40'); for (const [x, a] of [[-4, -50], [-1, -20], [1, 10], [4, 45], [0, -35]]) { const t = a * PI / 180; for (let i = 0; i < 8; i++) { P.px(round(x + sin(t) * i * .8), -round(i * .95), i < 2 ? c[0] : i % 3 ? c[2] : c[4]); } } });
  W('banner_tattered', 18, 30, 2, 2, (P, f) => { P.cap(-7, -28, 7, -28, 1, '#5a3e24'); for (let y = -27; y <= -4; y++) { const t = (y + 27) / 23, sw = round(sin(t * 3 + f * PI) * 1.8 * t); for (let x = -5; x <= 5; x++) { if (y > -10 && H(x + 9, y, 5) < .08 + (y + 10) * -.01) continue; if (y > -8 && ((x + y) % 4 === 0 && y > -6)) continue; const l = x < -2 ? '#d8a848' : x > 2 ? '#a87a30' : '#c89a3c'; P.px(x + sw, y, y < -26 ? '#7a5a1c' : l); } } for (const x of [-3, 0, 3]) P.px(x + 0, -6 + (x & 1), 0); P.px(0, -16, '#6a2a1c'); P.px(0, -15, '#6a2a1c'); P.px(-1, -14, '#6a2a1c'); P.px(1, -14, '#6a2a1c'); P.hl(-2, -12, 5, '#6a2a1c'); }, { ay: 27 });
  W('brazier_wall', 18, 26, 4, 6, (P, f) => { litglow(P, 0, -14, 9, f, '#ffa040'); P.box(-5, -12, 11, 6, '#8a6a3a', 1); P.hl(-5, -12, 11, '#e8c070'); P.cap(0, -6, 0, -2, .9, '#6a4a2c'); P.cap(-3, -2, 3, -2, .9, '#6a4a2c'); P.outline(); flame(P, 0, -12, 8, f, 3); }, { ay: 23 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine } = A;
/* ============ SWAMP ============ */
{ const S = dd('swamp', 'solid'), M = dd('swamp', 'med'), O = dd('swamp', 'open'), Sm = dd('swamp', 'small'), W = dd('swamp', 'wall'); DECO.swamp.hazardName = 'bog water';
  S('cypress', 40, 52, 1, 0, P => { gs(P, 13, 3, .35); const rp = RP('#4a4030'); P.cyl(-3, -26, 7, 27, rp); for (const [x, l] of [[-5, 5], [-8, 3], [5, 5], [8, 3]]) { P.cap(x > 0 ? 3 : -3, -4, x, 1, 1.1, rp); P.cap(x * 1.3, 0, x * 1.5, 2, .6, rp); } P.cap(0, -24, -10, -32, 1.2, rp); P.cap(0, -26, 10, -34, 1.2, rp);
    canopy(P, ['#1a3a22', '#2e5a34', '#4a7a40'], [[-13, -34, 8, 5, 0], [12, -36, 8, 5, 0], [0, -40, 12, 7, 1], [-7, -46, 8, 5, 1], [6, -47, 7, 5, 2]], 3); for (const x of [-16, -12, -8, 8, 12, 16, -3, 3]) { const l = 6 + floor(H(x + 20, 1, 4) * 12); for (let j = 0; j < l; j++) P.px(x, -34 + j, j % 3 ? '#8a9a78' : '#a8b894'); } });
  S('mangrove', 36, 34, 1, 0, P => { gs(P, 12, 3, .35); const rp = RP('#4a3a28'); for (const [x, t] of [[-9, -5], [-4, -2], [4, 2], [9, 5], [0, 0]]) P.cap(t, -16, x, 1, 1.1, rp); P.cyl(-3, -20, 7, 6, rp);
    canopy(P, ['#1e3a1c', '#2e5a28', '#4a7a30'], [[-9, -22, 8, 6, 0], [9, -22, 8, 6, 0], [0, -27, 10, 7, 1], [-5, -31, 6, 4, 2]], 9); });
  S('deadtree_swamp', 28, 46, 1, 0, P => { gs(P, 8, 3); const rp = '#4a4238', rd = RP('#3a342c'); P.cyl(-3, -26, 6, 27, rp); P.cap(-3, -1, -6, 1, 1, rp); P.cap(3, -1, 6, 1, 1, rp); P.cap(0, -22, -9, -34, 1, rd); P.cap(0, -24, 8, -38, 1, rd); P.cap(0, -26, 0, -42, 1, rd); P.cap(-6, -30, -12, -30, .7, rd); P.cap(5, -33, 11, -32, .7, rd); for (let i = 0; i < 20; i++) { const x = -10 + floor(H(i, 1, 8) * 20), l = 3 + floor(H(i, 2, 8) * 7); if (x > -12) for (let j = 0; j < l; j++) P.px(x, -30 + j, j % 2 ? '#6a8a58' : '#8aa070'); } });
  M('reeds', 26, 28, 1, 0, P => { gs(P, 9, 2, .3); for (let i = -4; i <= 4; i++) { const h = 14 + floor(H(i + 9, 1, 5) * 12), lean = i * .25; for (let j = 0; j < h; j++) P.px(round(i * 2 + lean * j * .3), -j, j > h - 6 && abs(i) % 2 ? '#c8a060' : j < 4 ? '#3a5a2a' : '#5a8a3a'); if (abs(i) % 2) { P.rect(round(i * 2 + lean * h * .3) - 1, -h, 2, 5, '#6a4a2a'); P.px(round(i * 2 + lean * h * .3) - 1, -h, '#8a6a3a'); } } });
  M('stump_swamp', 20, 16, 1, 0, P => { gs(P, 7, 2); const rp = RP('#4a4030'); P.fill(-6, -10, 6, 1, (x, y) => (y > 0 || y < -9 || abs(x) > 6 ? null : lit(x / 6, .3, .5)), rp, .1); P.cap(-6, 0, -8, 1, 1, rp); P.cap(6, 0, 8, 1, 1, rp); P.ell(0, -9, 6, 2.4, '#6a5a40'); P.px(0, -9, '#3a3020'); for (let x = -5; x < 6; x++) if (x % 3) P.px(x, -10, '#5a8a3a'); P.px(-4, -6, '#6a9a3a'); P.px(3, -4, '#6a9a3a'); P.px(5, -7, '#c8c8a0'); });
  M('hut_stilt', 36, 44, 1, 0, P => { gs(P, 14, 3, .3); for (const x of [-11, -4, 4, 11]) P.cyl(x - 1, -14, 2, 15, '#4a3a28'); wood(P, -14, -18, 29, 4, '#6a5030', 2, false); P.hl(-14, -18, 29, '#9a7a48'); wood(P, -12, -33, 25, 15, '#6a5030', 5, false); P.rect(-4, -28, 8, 10, '#1a1008'); P.px(0, -22, '#c8a038'); P.hl(-4, -28, 8, '#2a1c0c'); P.rect(6, -30, 4, 4, '#e8c860'); P.hl(5, -31, 6, '#3a2a18'); P.poly([-16, -33, 0, -44, 16, -33], '#7a8a3a'); for (let x = -13; x < 14; x += 3) P.px(x, -34 + floor(abs(x) / 5) , '#5a6a28'); P.vl(-4, -14, 14, '#6a5030'); for (let y = -14; y < 0; y += 3) P.hl(-5, y, 3, '#8a6a40'); });
  O('wisp', 20, 26, 4, 4, (P, f) => { P.done = true; const t = f * 1.57; const x = round(sin(t) * 3), y = -14 - round(cos(t) * 2); P.glow(x, y, 8, '#60ffb0', .35); P.glow(x, y, 4, '#c8ffe0', .5); P.px(x, y, '#ffffff'); P.px(x - 1, y, '#a8ffd0'); P.px(x + 1, y, '#a8ffd0'); P.px(x, y - 1, '#a8ffd0'); P.px(x, y + 1, '#60e0a0'); for (let i = 1; i < 4; i++) P.px(x - i * 2 * (f % 2 ? 1 : -1) , y + i + 2, i === 1 ? '#80f0c0' : '#40a880'); }, { ay: 20, nol: 1 });
  O('bubbles', 20, 14, 4, 4, (P, f) => { P.done = true; for (let y = -3; y <= 3; y++) for (let x = -8; x <= 8; x++) { const q = x * x / 64 + y * y / 9; if (q < 1) P.bl(x, y, q < .6 ? '#1c2a1a' : '#2a3a22', .8); } for (let i = 0; i < 3; i++) { const q = (f + i * 2) % 4, x = -5 + i * 5, y = -2 - (q < 3 ? q : 0); if (q === 0) continue; P.ell(x, y, q === 2 ? 2 : 1.4, q === 2 ? 2 : 1.4, '#6a8a58'); P.px(x - 1, y - 1, '#d8f0c8'); if (q === 3) P.px(x, y - 2, '#d8f0c8'); } }, { ay: 6, nol: 1 });
  Sm('lilies', 20, 8, 1, 0, P => { P.done = true; for (const [x, y] of [[-5, -2], [4, -1], [-1, -4]]) { P.ell(x, y, 3, 1.6, '#3a8a40'); P.px(x + 1, y, '#1a3a1c'); P.px(x - 1, y - 1, '#78d060'); } P.px(2, -3, '#f8c0e0'); P.px(2, -4, '#f070a0'); }, { ay: 6, nol: 1 });
  Sm('skull_mud', 14, 10, 1, 0, P => { gs(P, 5, 1.5); P.ell(0, -2, 4, 3, '#8a7a58'); skull(P, -3, -7); for (let x = -5; x < 6; x++) P.px(x, 0, '#2a3a22'); P.px(-5, -1, '#5a8a3a'); P.px(4, -1, '#5a8a3a'); });
  W('moss_hang', 18, 24, 1, 0, P => { P.done = true; for (let x = -8; x <= 8; x++) { const l = 5 + floor(H(x + 12, 1, 6) * 14); for (let j = 0; j < l; j++) P.px(x, -24 + j, j > l - 3 ? '#a8c888' : j % 4 === 1 ? '#6a9a58' : '#7aa868'); } for (let x = -8; x <= 8; x++) P.px(x, -25, '#3a5a2a'); }, { ay: 24, nol: 1 });
  W('lantern', 16, 28, 4, 4, (P, f) => { litglow(P, 0, -12, 9, f, '#a8ff90'); P.cap(0, -26, 0, -20, .5, '#4a4030'); P.cap(-4, -26, 4, -26, .6, '#4a4030'); P.box(-3, -19, 7, 9, '#3a3a30', 1); P.rect(-2, -17, 5, 6, ['#b8ff90', '#d8ffb0', '#b8ff90', '#98e870'][f]); P.hl(-3, -20, 7, '#6a6a58'); P.px(0, -13, '#fff'); }, { ay: 26 });
}
/* ============ COAST ============ */
{ const S = dd('coast', 'solid'), M = dd('coast', 'med'), O = dd('coast', 'open'), Sm = dd('coast', 'small'), W = dd('coast', 'wall'); DECO.coast.hazardName = 'sea';
  S('palm', 36, 50, 1, 0, P => { gs(P, 9, 3); const rp = RP('#a08860'); for (let i = 0; i < 30; i++) { const t = i / 30, x = round(-sin(t * 1.5) * 5), y = -i - 1; P.rect(x - 1, y, 3, 1, rp[(i % 4 < 2) ? 2 : 1]); P.px(x - 1, y, rp[3]); } const cx = -5, cy = -31, gg = ['#2a7a3a', '#3aa84a', '#8ae070']; for (const [a, l] of [[-175, 13], [-135, 15], [-90, 10], [-45, 15], [-5, 13], [25, 10], [155, 10]]) { const t = a * PI / 180; for (let i = 1; i <= l; i++) { const x = cx + round(cos(t) * i), y = cy + round(sin(t) * i * .55) + round(i * i * .03); P.px(x, y, gg[i % 3 === 0 ? 2 : 1]); P.px(x, y + 1, gg[0]); if (i % 2 === 0) P.px(x, y + 2, gg[1]); } } P.ell(cx - 1, cy + 3, 2, 2, '#5a3a1a'); P.ell(cx + 2, cy + 4, 2, 2, '#6a4a22'); });
  S('rock_sea', 30, 28, 1, 0, P => { gs(P, 11, 3); rock(P, -4, 0, 9, 20, '#6a7480', 3); rock(P, 8, 0, 6, 11, '#5a6470', 4); P.hl(-9, -19, 9, '#a8b4c0'); for (let x = -12; x < 6; x++) P.px(x, 0 - (x % 3 === 0 ? 1 : 0), '#2a5a70'); for (let i = 0; i < 7; i++) P.px(-12 + i * 3, -1, i % 2 ? '#e8f8ff' : '#9ac8d8'); P.px(-2, -12, '#4a8a58'); P.px(-1, -11, '#4a8a58'); });
  S('lighthouse', 30, 70, 4, 3, (P, f) => { gs(P, 12, 3); const rp = RP('#e8e0d0'); P.fill(-12, -52, 12, 1, (x, y) => { const t = (y + 52) / 52, hw = 6 + t * 5; if (t < 0 || abs(x) > hw) return null; let l = lit(x / hw, 0, .6); if (floor(-y / 8) % 2 === 0) { return l - .15 + 0; } return l; }, rp, .1); for (let y = -50; y < 0; y += 16) P.fill(-12, y, 12, y + 7, (x, yy) => { const t = (-52 - -yy) / -52, hw = 6 + ((yy + 52) / 52) * 5; return abs(x) > hw ? null : lit(x / hw, 0, .6) - .2; }, '#c8383a'); P.rect(-2, -18, 4, 6, '#1a1810'); P.px(0, -14, '#ffe080'); P.box(-9, -57, 19, 5, '#3a3c44', 0); P.hl(-10, -52, 21, '#6a6c76'); P.rect(-5, -64, 11, 7, '#ffe8a0'); P.vl(0, -64, 7, '#3a3c44'); P.hl(-5, -64, 11, '#3a3c44'); P.poly([-7, -64, 0, -70, 8, -64], '#c8383a'); litglow(P, 0, -60, 14, f, '#fff0a0'); }, { ay: 66 });
  M('boat', 40, 20, 1, 0, P => { gs(P, 15, 3); P.fill(-17, -10, 17, 1, (x, y) => { const t = (y + 10) / 10; if (t < 0 || t > 1.05) return null; const w = 17 * (1 - (1 - t) * (1 - t) * .5) - (t > .9 ? 3 : 0); if (abs(x) > w) return null; let l = lit(x / 17, (t - .5) * .6, .5); if (floor(y) % 3 === 0) l -= .2; return l; }, '#7a5a38', .15); P.hl(-17, -10, 35, '#b8905a'); P.hl(-16, -9, 33, '#2a1c10'); P.hl(-12, -4, 25, '#c8383a'); P.cap(-6, -9, 12, -4, .8, '#6a4a2c'); P.line(-4, -10, 14, -5, '#8a6a42'); P.vl(14, -12, 3, '#6a4a2c'); });
  M('crab_pot', 20, 16, 1, 0, P => { gs(P, 8, 2); P.fill(-8, -12, 8, 1, (x, y) => { const nx = x / 8, ny = (y + 6) / 7; const q = nx * nx + ny * ny; return q > 1 || y > 0 ? null : lit(nx, ny, sqrt(1 - q)); }, '#7a5a38', .1); for (let x = -7; x <= 7; x += 3) P.vl(x, -11, 11, '#3a2a18'); for (let y = -9; y <= -1; y += 3) P.hl(-7, y, 15, '#3a2a18'); P.px(5, -8, '#e8603a'); P.px(6, -8, '#e8603a'); P.px(-5, -3, '#e8603a'); });
  M('anchor', 18, 26, 1, 0, P => { gs(P, 7, 2); const c = '#5a6270'; P.cap(0, -24, 0, -4, 1, c); P.ell(0, -23, 2.2, 2.2, c); P.ell(0, -23, 1, 1, '#1a1a20'); P.hl(-5, -19, 11, '#4a5260'); for (let a = -80; a <= 80; a += 6) { const t = a * PI / 180; P.px(round(sin(t) * 8), -4 + round(-cos(t) * 5) + 6, c); P.px(round(sin(t) * 8), -3 + round(-cos(t) * 5) + 6, '#3a4250'); } P.poly([-9, -4, -6, -7, -7, -2], '#8a96a4'); P.poly([9, -4, 6, -7, 7, -2], '#6a7684'); P.px(-1, -22, '#a8b4c0'); P.vl(-1, -20, 14, '#8a96a4'); });
  O('waves', 30, 12, 4, 5, (P, f) => { P.done = true; for (let x = -12; x <= 12; x++) { const y = -4 + round(sin(x * .5 + f * 1.57) * 1.5); P.px(x, y, '#e8fcff'); P.px(x, y + 1, '#9ad8e8'); if ((x + f) % 4 === 0) P.px(x, y + 2, '#6ac0d8'); } for (let x = -9; x <= 9; x++) { const y = 0 + round(sin(x * .6 - f * 1.57) * 1.2); if ((x + f) % 3) P.px(x, y, '#d8f4f8'); } }, { ay: 6, nol: 1 });
  O('crate_net', 26, 20, 1, 0, P => { gs(P, 10, 2); P.box(-8, -12, 14, 12, '#7a5a34', 0); P.hl(-8, -12, 14, '#a07a48'); P.line(-7, -11, 5, -1, '#4a3220'); P.line(5, -11, -7, -1, '#4a3220'); P.fill(-4, -10, 12, 1, (x, y) => (y > 0 || y < -9 ? null : (((x + y) & 1) ? .3 : -.1)), '#b8a880', .1); for (let i = 0; i < 4; i++) { P.px(2 + i * 2, -9 + (i & 1) * 3, '#8a8a96'); } P.px(8, -3, '#e8603a'); });
  Sm('shell', 12, 8, 1, 0, P => { gs(P, 3, 1, .2); P.fill(-3, -4, 3, 0, (x, y) => { const nx = x / 3, ny = (y + 2) / 2.5; return nx * nx + ny * ny > 1 ? null : lit(nx, ny, .5); }, '#f0b8c0', .1); for (const x of [-2, 0, 2]) P.px(x, -2, '#c88898'); P.px(-1, -4, '#fff'); });
  Sm('starfish', 12, 10, 1, 0, P => { gs(P, 3, 1, .2); const c = '#e86a3a'; for (let a = 0; a < 5; a++) { const t = a / 5 * TAU - PI / 2; for (let i = 0; i <= 4; i++) P.px(round(cos(t) * i), -4 + round(sin(t) * i), i % 2 ? c : '#f08a50'); } P.px(0, -4, '#f8c090'); });
  W('net_hang', 24, 24, 1, 0, P => { P.done = true; for (let y = 0; y < 14; y++) for (let x = -10; x <= 10; x++) { const w = 10 - floor(y * .35); if (abs(x) > w) continue; if ((x + y * 2) % 4 === 0 || (x - y * 2) % 4 === 0) P.px(x, -22 + y, '#c8b078'); } P.hl(-10, -23, 21, '#6a4a2c'); for (const [x, y] of [[-4, 0], [3, -3], [-1, 3]]) { P.px(x, -8 + y, '#e8f8ff'); P.px(x + 1, -8 + y, '#9ac8d8'); } P.ell(-6, -7, 2, 1.4, '#e86a3a'); }, { ay: 24, nol: 1 });
  W('lantern_ship', 16, 28, 4, 5, (P, f) => { litglow(P, 0, -13, 9, f, '#ffcc60'); P.cap(0, -26, 0, -22, .5, '#3a3c44'); P.cap(-3, -22, 3, -22, .6, '#3a3c44'); P.box(-3, -21, 7, 10, '#8a5a28', 1); P.rect(-2, -19, 5, 6, ['#ffe080', '#fff0a0', '#ffe080', '#ffd060'][f]); P.hl(-3, -22, 7, '#c8a060'); P.hl(-3, -11, 7, '#4a3018'); }, { ay: 26 });
}
/* ============ VOLCANO ============ */
{ const S = dd('volcano', 'solid'), M = dd('volcano', 'med'), O = dd('volcano', 'open'), Sm = dd('volcano', 'small'), W = dd('volcano', 'wall'); DECO.volcano.hazardName = 'lava';
  S('basalt_spire', 22, 42, 1, 0, P => { gs(P, 8, 2.5); for (const [x, h, w] of [[-5, 26, 4], [0, 40, 5], [6, 30, 4]]) { const rp = RP('#3a2e34'); for (let i = 0; i < w * 2 - 1; i++) { const xx = x - w + 1 + i, u = (i + .5) / (w * 2 - 1), t = u < .25 ? 3 : u < .5 ? 4 : u < .75 ? 2 : 1; for (let j = 0; j < h; j++) P.px(xx, -j, j > h - 2 ? rp[4] : (j % 9 === 0 ? rp[0] : rp[t])); } for (let j = 5; j < h; j += 9) { P.px(x, -j, '#ff7a1a'); P.px(x + 1, -j, '#c4400c'); } } });
  S('lavarock', 30, 24, 1, 0, P => { gs(P, 11, 3); rock(P, 0, 0, 11, 18, '#3a2e34', 5); rock(P, 9, 0, 5, 9, '#2e242a', 6); for (const [x, y] of [[-4, -8], [-3, -7], [-2, -6], [1, -9], [2, -8], [-6, -4], [4, -4], [5, -3]]) P.px(x, y, '#ff7a1a'); for (const [x, y] of [[-3, -8], [2, -9]]) P.px(x, y, '#ffc040'); P.hl(-7, -17, 8, '#6a5a60'); });
  S('charred_tree', 28, 46, 1, 0, P => { gs(P, 8, 3); const rp = '#2a2224', rd = RP('#1e181a'); P.cyl(-2, -28, 5, 29, rp); P.cap(-2, -1, -5, 1, 1, rp); P.cap(3, -1, 5, 1, 1, rp); P.cap(0, -24, -9, -34, 1, rd); P.cap(-4, -30, -10, -32, .7, rd); P.cap(0, -26, 8, -38, 1, rd); P.cap(0, -28, 1, -44, 1, rd); for (const [x, y] of [[-1, -10], [0, -18], [1, -25], [-8, -33], [7, -37], [-3, -5]]) { P.px(x, y, '#c4400c'); P.px(x, y + 1, '#ff7a1a'); } });
  M('obsidian', 20, 30, 1, 0, P => { P.glow(0, -12, 9, '#a060ff', .12); gs(P, 7, 2, .3); const sh = (cx, h, w, l) => P.fill(cx - w - 1, -h - 1, cx + w + 1, 1, (x, y) => { const t = -y / h; if (t < 0 || t > 1.02) return null; const wd = w * (t < .6 ? 1 : (1 - t) / .4) + .3; const xl = x - cx - l * t * h * .1; if (abs(xl) > wd) return null; return xl < -wd * .2 ? .9 : xl < wd * .3 ? .3 : -.4; }, '#2a1a3a'); sh(0, 26, 4, 0); sh(-6, 14, 3, -1); sh(6, 16, 3, 1); P.vl(-1, -22, 8, '#a888e8'); P.px(-1, -24, '#e8d8ff'); });
  M('bones_lava', 26, 14, 1, 0, P => { gs(P, 10, 2); bone(P, -9, -1, 8, -2); bone(P, -6, -5, 6, -1); skull(P, -10, -7); P.px(9, -4, '#ece6d0'); for (const x of [-7, 5, 9]) P.px(x, 0, '#c4400c'); });
  M('chain_post', 16, 32, 1, 0, P => { gs(P, 5, 2); P.cyl(-1, -26, 3, 27, '#2a2630'); P.box(-4, -3, 9, 4, '#3a3640', 0); for (let i = 0; i < 10; i++) { const x = 1 + round(sin(i * .6) * 2), y = -24 + i * 1.5; P.px(x + (i & 1), round(y), i % 2 ? '#8a8c96' : '#4a4c56'); } P.hl(-2, -27, 5, '#6a6c76'); });
  O('vent', 24, 26, 4, 6, (P, f) => { litglow(P, 0, -6, 10, f); gs(P, 9, 3); rock(P, 0, 0, 9, 7, '#3a2e34', 4); P.ell(0, -6, 6, 2.4, '#1a0e10'); P.ell(0, -6, 4.5, 1.6, '#c4400c'); P.ell(0, -6, 2.5, 1, '#ffc040'); P.outline(); for (let i = 0; i < 3; i++) { const q = (f + i * 1.3) % 4, y = -8 - q * 4, a = [.5, .4, .25, .1][floor(q) % 4]; for (let x = -2; x <= 2; x++) P.bl(round(x * (1 + q * .3) + sin(q + i) * 2), y, '#4a4448', a * 1.6); } ember(P, f, 0, -8, 3, 8); }, { ay: 22 });
  O('fire_pit', 24, 22, 4, 6, (P, f) => { litglow(P, 0, -6, 11, f); gs(P, 9, 3); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; rock(P, round(cos(t) * 8), round(sin(t) * 3.2) + 1, 2, 3, '#4a3e44', i); } P.ell(0, -2, 6, 2, '#1a0e10'); P.outline(); P.hl(-4, -3, 8, '#7a1c08'); flame(P, -2, -3, 9, f, 3); flame(P, 3, -3, 6, f + 2, 2); ember(P, f, 0, -6, 4, 10); }, { ay: 18 });
  Sm('ember_ash', 20, 10, 2, 3, (P, f) => { gs(P, 7, 2, .3); lump(P, -2, -2, 7, 3.5, '#3a3236', 1, .5); lump(P, 4, -2, 4, 2.5, '#2e282c', 2, .5); for (const [x, y] of [[-4, -3], [0, -2], [4, -3], [-2, -1]]) P.px(x, y, (x + f) & 1 ? '#ff7a1a' : '#c4400c'); });
  Sm('glow_crack', 20, 10, 2, 3, (P, f) => { P.done = true; let x = -8, y = -3; for (let i = 0; i < 17; i++) { P.px(x, y, '#14090c'); P.px(x, y + 1, f ? '#ff7a1a' : '#c4400c'); if (i % 4 === 0) P.px(x, y + 2, f ? '#ffc040' : '#ff7a1a'); x++; const h = H(i, 7, 5); y += h < .3 ? -1 : h > .7 ? 1 : 0; y = max(-5, min(-1, y)); } }, { ay: 6, nol: 1 });
  W('torch_iron', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -14, 10, f, '#ff7030'); P.cap(0, -9, 0, -1, .9, '#3a3640'); P.box(-4, -13, 9, 5, '#4a464e', 1); P.hl(-4, -13, 9, '#8a8690'); P.outline(); flame(P, 0, -13, 9, f, 3); ember(P, f, 0, -15, 2, 6); }, { ay: 24 });
  W('lava_fall', 18, 30, 4, 5, (P, f) => { P.done = true; for (let y = -29; y < 0; y++) for (let x = -3; x <= 3; x++) { const w = 3 - (abs(x) > 2 ? 1 : 0); const v = sin(y * .6 + f * 1.57 + x); P.px(x, y, v > .6 ? '#ffc040' : v > -.2 ? '#ff7a1a' : '#c4400c'); } P.hl(-5, -30, 11, '#2e242a'); for (let x = -5; x <= 5; x++) P.px(x, 0, (x + f) & 1 ? '#ff9a30' : '#ffc040'); }, { ay: 28, nol: 1 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine } = A;
/* shaped crystal spike: tapered prism with facets; col base */
const spike = (P, cx, h, w, lean, col) => { const rp = RP(col); P.fill(cx - w - 2, -h - 1, cx + w + 2, 1, (x, y) => { const t = (-y) / h; if (t < 0 || t > 1.02) return null; const wd = w * (t < .72 ? 1 : (1 - t) / .28) + .3; const xl = x - cx - lean * t * h * .22; if (abs(xl) > wd) return null; return xl < -wd * .15 ? .75 : xl < wd * .35 ? .22 : -.38; }, rp); };
T._t2.A.spike = spike;
/* ============ CRYSTAL ============ */
{ const S = dd('crystal', 'solid'), M = dd('crystal', 'med'), O = dd('crystal', 'open'), Sm = dd('crystal', 'small'), W = dd('crystal', 'wall'); DECO.crystal.hazardName = 'arcane current';
  S('spire_violet', 26, 46, 3, 4, (P, f) => { P.glow(0, -20, 14, '#a060ff', .16 + (f === 1 ? .06 : 0)); gs(P, 9, 2.5, .35); spike(P, 0, 36, 4.6, 0, '#8a4af0'); spike(P, -8, 20, 3.4, -1, '#6a3ad0'); spike(P, 8, 24, 3.4, 1, '#a060ff'); P.outline(); P.vl(-2, -30, 10, '#e8d8ff'); P.px(-2, -32, '#fff'); const sp = [[2, -20], [3, -10], [-6, -14]][f]; P.px(sp[0], sp[1], '#fff'); P.px(sp[0], sp[1] - 1, '#e0d0ff'); });
  S('cluster_cyan', 28, 30, 3, 4, (P, f) => { P.glow(0, -12, 12, '#40e0ff', .18); gs(P, 10, 2.5, .35); spike(P, -6, 18, 3.4, -1, '#28b8d8'); spike(P, 2, 28, 4.4, 0, '#40d8f0'); spike(P, 9, 20, 3.4, 1, '#20a0c8'); spike(P, -1, 12, 3, 1, '#6ae8ff'); P.outline(); const sp = [[3, -18], [8, -12], [-6, -10]][f]; P.px(sp[0], sp[1], '#fff'); });
  S('crystal_tree', 34, 48, 1, 0, P => { gs(P, 10, 3); P.cyl(-2, -22, 5, 23, '#4a3a6a'); P.cap(0, -18, -8, -28, 1, '#4a3a6a'); P.cap(0, -20, 8, -30, 1, '#4a3a6a'); for (const [x, y, h, c, l] of [[-9, -28, 12, '#e050d0', -1], [9, -30, 12, '#40c8e8', 1], [0, -34, 16, '#a060ff', 0], [-4, -26, 8, '#ff90f0', -1], [5, -28, 8, '#80e8ff', 1]]) { const P2 = P; P.fill(x - 4, y - h, x + 4, y + 1, (xx, yy) => { const t = (y - yy) / h; if (t < 0 || t > 1.02) return null; const wd = 2.4 * (t < .7 ? 1 : (1 - t) / .3) + .3; const xl = xx - x - l * t * h * .15; return abs(xl) > wd ? null : xl < 0 ? .7 : .1; }, c); } });
  M('geode', 24, 18, 1, 0, P => { gs(P, 9, 2); rock(P, 0, 0, 10, 12, '#5a4a7a', 2); P.ell(0, -6, 6, 4.5, '#1c1030'); for (const [x, y, c] of [[-3, -6, '#e050d0'], [0, -8, '#a060ff'], [3, -6, '#40c8e8'], [-1, -4, '#ff90f0'], [2, -4, '#80e8ff']]) { P.vl(x, y, 3, c); P.px(x, y - 1, '#fff'); } });
  M('pillar_crystal', 20, 40, 1, 0, P => { gs(P, 8, 2.5); pillarShaft(P, -4, -30, 9, 30, '#5a4a8a'); capital(P, -6, -33, 13, '#7a68b0'); capital(P, -6, -3, 13, '#7a68b0'); P.vl(-1, -26, 4, '#e050d0'); P.vl(1, -18, 6, '#40c8e8'); P.px(0, -10, '#a060ff'); P.px(-2, -22, '#fff'); });
  M('orb_stand', 18, 34, 4, 4, (P, f) => { P.glow(0, -26, 11, '#c080ff', .22 + (f & 1) * .07); gs(P, 6, 2); P.cyl(-2, -18, 5, 19, '#4a3a6a'); P.box(-5, -3, 11, 4, '#5a4a7a', 0); P.cap(-4, -18, 4, -18, 1, '#7a68b0'); P.ell(0, -25, 6, 6, '#b080ff'); P.ell(-2, -27, 2, 2, '#f0e0ff'); P.outline(); P.px(2 + (f & 1), -23, '#fff'); });
  O('geyser_glow', 22, 24, 4, 5, (P, f) => { P.glow(0, -8, 10, '#a060ff', .2); gs(P, 7, 2); spike(P, -5, 8, 2, -1, '#6a3ad0'); spike(P, 5, 10, 2, 1, '#8a4af0'); P.outline(); for (let i = 0; i < 6; i++) { const q = (f + i) % 4, x = round(sin(i * 2 + f) * 4), y = -8 - q * 3 - i; P.px(x, y, q < 2 ? '#e8d8ff' : '#a060ff'); } });
  O('floating_gem', 18, 30, 4, 4, (P, f) => { P.glow(0, -18 + [0, -1, 0, 1][f], 10, '#60e8ff', .22); P.shadow(0, 1, 5, 1.5, .25); const y = -16 + [0, -1, -2, -1][f]; P.fill(-6, y - 8, 6, y + 8, (x, yy) => { const d = abs(x) / 5 + abs(yy - y) / 8; if (d > 1) return null; return x < 0 ? (yy < y ? .8 : .3) : (yy < y ? .1 : -.4); }, '#40c8e8'); P.outline(); P.px(-2, y - 3, '#fff'); P.px(-2, y - 4, '#d8ffff'); });
  Sm('shards', 18, 10, 1, 0, P => { gs(P, 7, 1.5, .25); for (const [x, h, c] of [[-5, 4, '#a060ff'], [-1, 6, '#40c8e8'], [3, 4, '#e050d0'], [6, 3, '#a060ff']]) { P.px(x, -h, '#fff'); P.vl(x, -h + 1, h, c); P.px(x + 1, -h + 2, mix(c, '#000', .4)); P.vl(x + 1, -h + 3, h - 2, mix(c, '#000', .3)); } });
  Sm('dust', 16, 8, 3, 4, (P, f) => { P.done = true; for (let i = 0; i < 6; i++) { const x = -6 + floor(H(i, 1, 4) * 12), y = -5 + floor(H(i, 2, 4) * 5); const on = (f + i) % 3; P.px(x, y, on === 0 ? '#fff' : on === 1 ? '#c8a0ff' : '#6a4aa8'); if (on === 0) { P.px(x + 1, y, '#e8d8ff'); P.px(x, y - 1, '#e8d8ff'); } } }, { ay: 6, nol: 1 });
  W('vein', 20, 24, 3, 4, (P, f) => { P.done = true; let x = -8, y = -20; for (let i = 0; i < 18; i++) { P.px(x, y, '#e8d8ff'); P.px(x, y + 1, i % 2 ? '#a060ff' : '#6a3ad0'); x += 1; y += i % 3 === 0 ? 1 : 0; if (i === 6 || i === 12) { P.px(x, y - 1, '#40c8e8'); } } const sp = [4, 9, 14][f]; P.px(-8 + sp, -20 + floor(sp / 3), '#fff'); }, { ay: 20, nol: 1 });
  W('lamp_crystal', 16, 28, 4, 4, (P, f) => { P.glow(0, -16, 10, '#c080ff', .28 + (f & 1) * .08); P.cap(0, -8, 0, -1, .8, '#4a3a6a'); P.box(-4, -9, 9, 3, '#5a4a7a', 0); P.fill(-5, -26, 5, -8, (x, y) => { const t = (y + 26) / 18; if (t < 0 || t > 1) return null; const wd = 4 * Math.sin(t * PI * .9 + .2) + .8; return abs(x) > wd ? null : (x < 0 ? .7 : -.1); }, ['#b080ff', '#d0a0ff', '#b080ff', '#9060e0'][f]); P.px(-1, -18, '#fff'); }, { ay: 24 });
}
/* ============ GRAVEYARD ============ */
{ const S = dd('graveyard', 'solid'), M = dd('graveyard', 'med'), O = dd('graveyard', 'open'), Sm = dd('graveyard', 'small'), W = dd('graveyard', 'wall'); DECO.graveyard.hazardName = 'ectoplasm';
  S('crypt', 40, 40, 1, 0, P => { gs(P, 15, 3); P.box(-16, -24, 33, 24, '#5a5a66', 0); stoneBlk(P, -15, -23, 31, 22, '#5a5a66', 4, 5); P.poly([-18, -24, 0, -38, 18, -24], '#4a4a56'); P.hl(-18, -24, 37, '#8a8a98'); P.hl(-17, -23, 35, '#2a2a34'); P.fill(-5, -20, 5, 0, (x, y) => { if (y > 0 || abs(x) > 4.6 || (y < -14 && x * x + (y + 14) ** 2 > 21)) return null; return -.9; }, '#0a0810'); P.px(0, -24, '#a8a8b8'); P.vl(0, -34, 5, '#a8a8b8'); P.hl(-2, -32, 5, '#a8a8b8'); P.hl(-6, -2, 13, '#3a3a44'); for (const x of [-12, 12]) { P.vl(x, -22, 18, '#4a4a56'); } P.px(-13, -7, '#4a7a4a'); P.px(-12, -6, '#4a7a4a'); P.px(13, -10, '#4a7a4a'); });
  S('deadtree', 30, 46, 1, 0, P => { gs(P, 9, 3); const rp = '#3a3640', rd = RP('#2e2a34'); P.cyl(-2, -28, 5, 29, rp); P.cap(-2, -1, -5, 1, 1, rp); P.cap(3, -1, 5, 1, 1, rp); P.cap(0, -24, -10, -36, 1, rd); P.cap(-5, -32, -12, -34, .8, rd); P.cap(0, -26, 9, -38, 1, rd); P.cap(5, -34, 11, -33, .8, rd); P.cap(0, -28, 1, -44, 1, rd); P.px(-1, -14, '#14101a'); P.px(0, -13, '#14101a'); P.px(-1, -12, '#14101a'); P.px(1, -15, '#14101a'); });
  S('angel', 22, 40, 1, 0, P => { gs(P, 8, 2.5); const c = '#9a9aa8'; P.box(-6, -5, 13, 6, '#5e5e68', 0); P.hl(-6, -5, 13, '#8a8a98'); P.box(-3, -22, 7, 17, c, 0); P.ell(0, -27, 3.2, 3.6, c); P.px(-1, -27, '#3a3a44'); P.cap(-4, -20, -5, -12, 1, c); P.cap(4, -20, 5, -14, 1, c); P.poly([-3, -24, -9, -34, -10, -26, -7, -17], '#b0b0be'); P.poly([3, -24, 9, -34, 10, -26, 7, -17], '#8a8a98'); for (let i = 0; i < 3; i++) { P.line(-6 - i, -26 + i * 2, -8 - i * .5, -22 + i * 2, '#6a6a76'); P.line(6 + i, -26 + i * 2, 8 + i * .5, -22 + i * 2, '#5a5a66'); } P.px(-2, -3, '#4a7a4a'); P.px(3, -2, '#4a7a4a'); });
  M('cross_grave', 18, 28, 1, 0, P => { gs(P, 6, 2); P.box(-4, -5, 9, 6, '#62626a', 0); P.box(-1, -22, 3, 18, '#6a6a72', 0); P.box(-5, -18, 11, 3, '#6a6a72', 0); P.hl(-5, -18, 11, '#9a9aa4'); P.hl(-1, -23, 3, '#9a9aa4'); P.px(0, -11, '#3c3c44'); P.px(0, -10, '#3c3c44'); P.px(-3, -2, '#4a7a4a'); P.px(4, -1, '#5a8a5a'); });
  M('open_grave', 28, 16, 1, 0, P => { gs(P, 11, 2); lump(P, -10, -2, 5, 3, '#4a3a2c', 5, .5); lump(P, 11, -2, 4, 2.5, '#3a2e22', 6, .5); P.fill(-8, -6, 8, 0, (x, y) => (abs(x) > 8 || y > 0 || y < -5 ? null : (y < -3 ? -.8 : -.3)), '#0a0608'); P.hl(-8, -6, 17, '#6a6a76'); P.hl(-8, -1, 17, '#2a2830'); for (const x of [-7, -2, 3, 7]) P.vl(x, -6, 2, '#4a4a56'); P.rect(11, -9, 2, 9, '#5a4a38'); P.rect(9, -10, 6, 1, '#5a4a38'); P.rect(-12, -12, 3, 12, '#5a5a66'); P.hl(-12, -12, 3, '#8a8a98'); });
  M('iron_fence', 30, 22, 1, 0, P => { gs(P, 12, 1.5, .3); P.hl(-13, -4, 27, '#2a2a34'); P.hl(-13, -14, 27, '#2a2a34'); for (let x = -12; x <= 12; x += 4) { P.vl(x, -18, 18, '#3a3a46'); P.px(x, -19, '#aeb0ba'); P.px(x, -20, '#6a6c76'); P.vl(x - 1, -17, 16, '#1a1a22'); P.px(x + 1, -17, '#6a6c76'); } for (const x of [-13, 13]) { P.box(x - 1, -22, 3, 23, '#4a4a56', 0); P.px(x, -23, '#8a8c96'); } });
  O('lantern_grave', 20, 34, 4, 4, (P, f) => { litglow(P, 0, -26, 11, f, '#80ffa8'); gs(P, 5, 2); P.cyl(-1, -22, 3, 22, '#2a2a34'); P.box(-4, -2, 9, 3, '#3a3a46', 0); P.cap(0, -22, 5, -24, .8, '#2a2a34'); P.cap(5, -24, 5, -22, .8, '#2a2a34'); P.box(2, -22, 7, 8, '#2a2a34', 1); P.rect(3, -20, 5, 5, ['#90ffb0', '#b8ffd0', '#90ffb0', '#78e898'][f]); P.px(5, -18, '#fff'); }, { ay: 30 });
  O('candles', 20, 14, 4, 6, (P, f) => { gs(P, 7, 2, .3); for (const [x, h] of [[-5, 6], [0, 9], [5, 5]]) { P.rect(x - 1, -h, 3, h, '#e8e0c8'); P.vl(x - 1, -h, h, '#fff8e8'); P.px(x + 1, -3, '#c8c0a0'); P.px(x, -h - 1 , '#fff0a0'); P.px(x, -h - 2 - ((f + x) & 1), '#ffb040'); P.glow(x, -h - 2, 4, '#ffc060', .3); } P.hl(-8, 0, 17, '#8a8070'); });
  Sm('bones', 20, 10, 1, 0, P => { gs(P, 8, 2); bone(P, -7, -1, 6, -3); bone(P, -4, -5, 7, 0); skull(P, 6, -6); P.px(-8, -2, '#ece6d0'); });
  Sm('mist', 28, 14, 4, 3, (P, f) => { P.done = true; for (let y = -6; y <= 1; y++) for (let x = -12; x <= 12; x++) { const v = sin((x + f * 3) * .45) + cos(y * .8 + x * .2 - f); const q = x * x / 150 + (y + 2) * (y + 2) / 20; if (q < 1 && v > .2) P.bl(x, y, '#b8d8d0', .4 * (1 - q * .6)); } }, { ay: 6, nol: 1 });
  W('cobweb', 18, 18, 1, 0, P => { P.done = true; const c = '#c8c8d8'; for (let i = 0; i <= 14; i++) { P.px(-i * .6 - 1, -17 + i, 0); } for (const [dx, dy] of [[0, 1], [1, 1], [1, 0.4], [.4, 1]]) for (let i = 0; i < 14; i++) P.px(round(-8 + dx * i), round(-17 + dy * i), mix(c, '#000', .15)); for (let r = 4; r <= 12; r += 4) for (let a = 0; a <= 8; a++) { const t = a / 8 * PI / 2; P.px(-8 + cos(t) * r, -17 + sin(t) * r, c); } }, { ay: 18, nol: 1 });
  W('torch_green', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -13, 10, f, '#60ff90'); P.rect(-1, -10, 3, 9, '#4a4a54'); P.vl(-1, -10, 9, '#6a6a76'); metal(P, -2, -4, 5, 2, '#2a2a34'); metal(P, -2, -11, 5, 2, '#2a2a34'); P.outline(); const sw = [0, 1, 0, -1][f]; for (let y = 0; y < 8; y++) { const w = round(2.4 * sin(min(1, (y / 8) * .9 + .12) * PI * .95)); for (let x = -w; x <= w; x++) P.px(x + round(sw * y / 8 * 1.4), -12 - y, abs(x) > 1 || y > 6 ? '#20a850' : y > 3 ? '#50e880' : '#c8ffd8'); } }, { ay: 24 });
}
/* ============ MEADOW ============ */
{ const S = dd('meadow', 'solid'), M = dd('meadow', 'med'), O = dd('meadow', 'open'), Sm = dd('meadow', 'small'), W = dd('meadow', 'wall'); DECO.meadow.hazardName = 'pond';
  S('apple_tree', 40, 50, 1, 0, P => { gs(P, 13, 3.5); trunk(P, 0, 18, 7, '#6a4a2c'); P.cap(0, -14, -8, -22, 1.3, '#5a3e24'); P.cap(0, -15, 8, -23, 1.3, '#5a3e24'); canopy(P, ['#3a8a30', '#58b844', '#8ada5c'], [[-13, -26, 8, 7, 0], [13, -27, 8, 7, 0], [0, -24, 10, 7, 0], [-9, -35, 10, 8, 1], [10, -35, 10, 8, 1], [0, -42, 12, 9, 1], [-6, -44, 8, 6, 2], [6, -40, 6, 4, 2]], 4); for (const [x, y] of [[-10, -28], [6, -26], [-3, -36], [11, -34], [-14, -33], [2, -44], [-7, -22], [9, -30]]) { P.px(x, y, '#d82a2a'); P.px(x + 1, y, '#8a1010'); P.px(x, y - 1, '#ff8a8a'); } });
  S('blossom_tree', 40, 50, 1, 0, P => { gs(P, 13, 3.5); trunk(P, 0, 18, 6, '#5a4034'); P.cap(0, -14, -8, -22, 1.2, '#4a3428'); P.cap(0, -15, 8, -23, 1.2, '#4a3428'); canopy(P, ['#d8789a', '#f0a0be', '#ffd0e0'], [[-13, -26, 8, 7, 0], [13, -27, 8, 7, 0], [0, -24, 10, 7, 0], [-9, -35, 10, 8, 1], [10, -35, 10, 8, 1], [0, -42, 12, 9, 1], [-6, -44, 8, 6, 2], [6, -40, 6, 4, 2]], 8); for (const [x, y] of [[-12, -22], [8, -20], [0, -17], [14, -24], [-4, -14]]) P.px(x, y, '#ffd0e0'); });
  S('windmill', 44, 64, 4, 2, (P, f) => { gs(P, 14, 3); P.fill(-12, -40, 12, 1, (x, y) => { const t = (y + 40) / 40, hw = 6 + t * 6; if (t < 0 || abs(x) > hw) return null; let l = lit(x / hw, 0, .6); if (floor(-y / 5) % 2 === 0 && 0) l -= .1; return l - (floor(y + 40) % 6 === 0 ? .18 : 0); }, '#e8d8b8', .1); P.rect(-3, -12, 6, 12, '#5a3a22'); P.px(1, -6, '#d8a838'); P.rect(-2, -26, 4, 5, '#3a4a6a'); P.hl(-3, -27, 6, '#6a4a2c'); P.poly([-9, -40, 0, -52, 9, -40], '#a83a2a'); P.hl(-9, -40, 19, '#6a2218'); P.px(0, -52, '#6a2218'); const cx = 0, cy = -42; P.ell(cx, cy, 2.5, 2.5, '#4a3220'); for (let b = 0; b < 4; b++) { const a = b * PI / 2 + f * PI / 8 + .3; const ex = cx + cos(a) * 24, ey = cy + sin(a) * 24; P.line(cx, cy, ex, ey, '#6a4a2c'); for (let k = 4; k < 24; k += 1) { const px = cx + cos(a) * k, py = cy + sin(a) * k; for (let w = 1; w <= 3; w++) { const nx = -sin(a) * w * (k > 8 ? 1 : 0), ny = cos(a) * w * (k > 8 ? 1 : 0); P.px(px + nx, py + ny, w === 3 ? '#a89870' : '#e8e0c8'); } } } }, { ay: 60 });
  M('haystack', 28, 26, 1, 0, P => { gs(P, 11, 3); P.fill(-12, -22, 12, 1, (x, y) => { const t = (y + 22) / 22; if (t < 0 || t > 1.02) return null; const w = 12 * Math.pow(t, .6); if (abs(x) > w) return null; return lit(x / 12, (t - .5) * .5, .5) + (floor(x * 1.3 + y * 2) % 4 === 0 ? -.2 : 0) + (H(floor(x), floor(y), 3) < .12 ? .3 : 0); }, '#d4b04a', .2); P.px(-3, -23, '#e8d070'); P.px(2, -21, '#e8d070'); P.hl(-12, -2, 25, '#8a6c28'); P.hl(-10, -10, 21, '#8a6c28'); });
  M('scarecrow', 22, 36, 1, 0, P => { gs(P, 7, 2); P.cyl(-1, -30, 3, 31, '#6a4a2c'); P.cap(-10, -22, 10, -22, .9, '#6a4a2c'); P.rect(-4, -26, 9, 10, '#4a6a9a'); P.hl(-4, -26, 9, '#7a9aca'); P.rect(-3, -17, 7, 2, '#4a6a9a'); P.ell(0, -31, 3.6, 3.6, '#d8b878'); P.px(-1, -31, '#1a1008'); P.px(2, -31, '#1a1008'); P.hl(-1, -29, 3, '#6a2a1c'); P.hl(-5, -35, 11, '#6a4a2c'); P.rect(-3, -39, 7, 4, '#6a4a2c'); P.rect(-3, -36, 7, 1, '#a83a2a'); for (const x of [-12, -9, 9, 12]) { P.vl(x, -22, 3, '#d4b04a'); P.px(x, -19, '#e8d070'); } P.px(-2, -14, '#d4b04a'); P.px(2, -14, '#d4b04a'); P.px(0, -14, '#d4b04a'); });
  M('beehive', 18, 24, 2, 2, (P, f) => { gs(P, 6, 2); P.box(-4, -9, 9, 2, '#6a4a2c', 0); P.cyl(-4, -8, 2, 8, '#6a4a2c'); P.cyl(3, -8, 2, 8, '#6a4a2c'); for (let i = 0; i < 4; i++) { const w = 6 - abs(i - 1.5) * .8; P.fill(-w, -22 + i * 3, w, -20 + i * 3, (x, y) => (abs(x) > w ? null : lit(x / w, 0, .6)), i % 2 ? '#c89a2a' : '#e8b83a'); } P.rect(-1, -10, 3, 3, '#2a1a08'); P.px(6 + (f ? 1 : 0), -17 - f, '#f8d848'); P.px(-7 - f, -12, '#f8d848'); });
  M('fence_wood', 28, 18, 1, 0, P => { gs(P, 12, 1.5, .3); for (const y of [-12, -6]) { wood(P, -13, y, 27, 3, '#c8a064', 5 + y, false); P.hl(-13, y + 2, 27, '#6a4a2c'); } for (const x of [-12, 0, 12]) { P.cyl(x - 1, -16, 3, 17, '#b88a50'); P.px(x, -17, '#d8a868'); } });
  O('flowerbed', 28, 12, 1, 0, P => { P.done = false; gs(P, 11, 2, .2); lump(P, 0, -3, 12, 4, '#6a4a2c', 3, .4); for (let i = 0; i < 12; i++) { const x = -10 + i * 1.8, y = -6 + (i % 3) * -1, c = ['#f06a8a', '#f8e070', '#c080e8', '#ffffff', '#f08a3a'][i % 5]; P.vl(round(x), y + 1, 3, '#2e8a38'); P.px(round(x), y, c); P.px(round(x) - 1, y, mix(c, '#fff', .3)); P.px(round(x) + 1, y, mix(c, '#000', .2)); P.px(round(x), y - 1, mix(c, '#fff', .3)); } });
  O('butterflies', 22, 24, 4, 4, (P, f) => { P.done = true; for (let i = 0; i < 3; i++) { const t = f * 1.57 + i * 2.1, x = round(cos(t) * (4 + i * 2)), y = -10 - i * 4 - round(sin(t * 1.3) * 3), c = ['#f8a8c8', '#80c8f8', '#f8e070'][i], w = (f + i) % 2; P.px(x, y, '#3a2a2a'); P.px(x - 1, y - (w ? 1 : 0), c); P.px(x - 2, y - (w ? 2 : 0), c); P.px(x + 1, y - (w ? 1 : 0), mix(c, '#fff', .3)); P.px(x + 2, y - (w ? 2 : 0), mix(c, '#fff', .3)); P.px(x - 1, y + 1, mix(c, '#000', .2)); P.px(x + 1, y + 1, mix(c, '#000', .2)); } }, { ay: 20, nol: 1 });
  Sm('sunflower', 14, 20, 1, 0, P => { gs(P, 3, 1, .2); P.vl(0, -14, 14, '#2e8a38'); P.px(-2, -7, '#2e8a38'); P.px(-3, -8, '#48a850'); P.px(2, -5, '#2e8a38'); P.px(3, -6, '#48a850'); for (let a = 0; a < 10; a++) { const t = a / 10 * TAU; P.px(cos(t) * 4, -16 + sin(t) * 4, a % 2 ? '#f8d030' : '#e8b020'); } P.ell(0, -16, 2.4, 2.4, '#5a3a1a'); P.px(-1, -17, '#8a5a2a'); });
  Sm('wheat', 18, 16, 1, 0, P => { gs(P, 7, 1.5, .2); for (let i = -4; i <= 4; i++) { const h = 9 + floor(H(i + 9, 1, 2) * 4), l = i * .15; for (let j = 0; j < h; j++) P.px(i * 2 + round(l * j * .5), -j, j > h - 5 ? (j % 2 ? '#e8c050' : '#c8a030') : '#a8a040'); P.px(i * 2 + round(l * h * .5), -h, '#f0d870'); } });
  W('ivy', 18, 26, 1, 0, P => { P.done = true; for (const [x, l] of [[-5, 20], [0, 26], [5, 16]]) for (let i = 0; i < l; i++) { const o = round(sin(i * .5 + x) * 1.2); P.px(x + o, -l + i, '#2e7a30'); if (i % 3 === 0) { P.px(x + o + 1, -l + i, '#58b844'); P.px(x + o + 2, -l + i + 1, '#7ada5c'); P.px(x + o - 1, -l + i + 1, '#3a8a30'); } } P.px(-3, -12, '#f06a8a'); P.px(4, -8, '#f8e070'); }, { ay: 24, nol: 1 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine, spike } = A;
/* ============ CANYON ============ */
{ const S = dd('canyon', 'solid'), M = dd('canyon', 'med'), O = dd('canyon', 'open'), Sm = dd('canyon', 'small'), W = dd('canyon', 'wall'); DECO.canyon.hazardName = 'muddy river';
  S('mesa', 36, 48, 1, 0, P => { gs(P, 14, 3); const rp = RP('#b05a38'); P.fill(-14, -46, 14, 1, (x, y) => { const t = (y + 46) / 46, hw = 9 + t * 5 - (t < .1 ? 3 : 0); if (t < 0 || abs(x) > hw + (floor(y / 7) % 2 ? 1 : -1)) return null; let l = lit(x / hw, 0, .6); const b = floor((y + 46) / 6); l += (H(b, 1, 3) - .5) * .5; if ((y + 46) % 6 === 0) l -= .4; return l; }, rp, .1); P.hl(-9, -46, 19, '#e8a878'); P.hl(-8, -45, 17, '#d08858'); for (let i = 0; i < 4; i++) P.px(-6 + i * 4, -4 - i * 8, '#6a2e1c'); });
  S('hoodoo', 20, 42, 1, 0, P => { gs(P, 8, 2.5); const rp = RP('#c0704a'); P.fill(-9, -40, 9, 1, (x, y) => { const t = (y + 40) / 40; if (t < 0) return null; const hw = t < .2 ? 7 - (1 - t * 5) * 1.5 : t < .5 ? 3.4 + (t - .2) * 3 : 3 + (t - .5) * 4; if (abs(x) > hw) return null; let l = lit(x / hw, 0, .6); if (floor(y + 40) % 5 === 0) l -= .35; return l; }, rp, .1); P.hl(-6, -40, 12, '#f0b890'); });
  S('juniper', 28, 36, 1, 0, P => { gs(P, 9, 2.5); P.cap(0, 0, -2, -14, 1.6, '#6a4a30'); P.cap(-2, -14, 3, -22, 1.2, '#6a4a30'); P.cap(0, -8, 7, -14, 1, '#6a4a30'); canopy(P, ['#3a5a32', '#58783c', '#88a050'], [[-6, -22, 6, 5, 0], [7, -17, 5, 4, 1], [2, -28, 7, 6, 1], [-4, -30, 4, 3, 2]], 6); });
  M('boulder_red', 24, 20, 1, 0, P => { gs(P, 9, 3); rock(P, -1, 0, 9, 14, '#a8583a', 5); rock(P, 8, 0, 4, 7, '#8a4630', 6); P.hl(-6, -13, 8, '#e8a070'); P.px(-5, -6, '#5a2818'); P.px(-4, -5, '#5a2818'); });
  M('wagon_broken', 40, 26, 1, 0, P => { gs(P, 15, 3); wood(P, -15, -12, 28, 8, '#7a5a34', 3, false); P.hl(-16, -13, 30, '#a07a48'); for (let i = 0; i < 4; i++) P.vl(-12 + i * 8, -20, 8, '#6a4a2c'); P.fill(-14, -24, 12, -20, (x, y) => (y > -20 || abs(x) > 12 ? null : lit(x / 12, -.2, .5)), '#b8a880', .1); P.ell(-8, -5, 7, 7, '#4a3220'); P.ell(-8, -5, 5, 5, '#14100c'); for (let k = 0; k < 4; k++) { const a = k * PI / 4; P.line(-8 - cos(a) * 5, -5 - sin(a) * 5, -8 + cos(a) * 5, -5 + sin(a) * 5, '#7a5a34'); } P.cap(10, -4, 22, 0, .8, '#4a3220'); P.cap(5, -9, 17, 1, .6, '#5a3e24'); P.px(14, -3, '#c8c0a0'); });
  M('totem', 16, 40, 1, 0, P => { gs(P, 6, 2.5); P.cyl(-4, -34, 9, 35, '#8a5a34'); for (const [y, c] of [[-30, '#d83a2a'], [-20, '#2a7a9a'], [-10, '#e8b83a']]) { P.rect(-4, y, 9, 8, c); P.rect(-3, y + 2, 2, 2, '#14100c'); P.rect(1, y + 2, 2, 2, '#14100c'); P.hl(-2, y + 5, 5, '#14100c'); P.px(-4, y, mix(c, '#fff', .3)); } P.poly([-5, -35, 0, -42, 6, -35], '#e8b83a'); P.px(0, -38, '#14100c'); P.hl(-6, -30, 13, '#5a3a20'); });
  O('teepee', 36, 34, 1, 0, P => { gs(P, 14, 3); P.fill(-15, -30, 15, 1, (x, y) => { const t = (y + 30) / 30; if (t < 0 || t > 1.04) return null; const w = 14 * t + .5; if (abs(x) > w) return null; if (t > .35 && abs(x) < (t - .3) * 6 && y > -18) return -2; let l = x < -w * .1 ? .5 : -.2; if (floor(x + 30) % 5 === 0) l -= .2; return l; }, '#c8b48a'); P.hl(-12, -9, 25, '#c83a2a'); for (let x = -10; x < 11; x += 4) { P.px(x, -8, '#2a7a9a'); P.px(x + 1, -7, '#e8b83a'); } P.vl(-2, -36, 8, '#6a4a2c'); P.vl(2, -36, 8, '#6a4a2c'); P.px(-1, -36, '#a8885a'); P.px(0, -33, '#6a4a2c'); P.fill(-5, -18, 5, 1, (x, y) => (y > 0 || y < -17 ? null : abs(x) < (y + 17) * .3 ? lit(0, -.7, 0) : null), '#1c0c08'); });
  O('campfire_dry', 24, 22, 4, 6, (P, f) => { litglow(P, 0, -6, 11, f); gs(P, 9, 3); for (let i = 0; i < 7; i++) { const t = i / 7 * TAU; rock(P, round(cos(t) * 8), round(sin(t) * 3.2) + 1, 2, 3, '#b8785a', i); } P.cap(-6, -1, 5, -4, 1.4, '#4a3524'); P.cap(5, 0, -5, -4, 1.4, '#5a4230'); P.outline(); P.hl(-4, -3, 8, '#7a1c08'); flame(P, 0, -3, 9, f, 3); ember(P, f, 0, -6, 3, 8); }, { ay: 18 });
  Sm('bones_big', 22, 12, 1, 0, P => { gs(P, 9, 2); bone(P, -8, -2, 7, -3); bone(P, -6, -6, 8, 0); skull(P, 6, -7); for (let i = 0; i < 4; i++) P.px(-7 + i * 3, -1, '#d6ceb4'); });
  Sm('cactus_small', 14, 16, 1, 0, P => cactus(P, { col: '#6a8a3a', h: 12, arms: [[1, 6, 3, 4]], flower: '#f8e060' }));
  W('totem_banner', 18, 30, 2, 2, (P, f) => { P.cap(-6, -28, 6, -28, .8, '#6a4a2c'); for (let y = -27; y <= -6; y++) { const sw = round(sin((y + 27) / 21 * 2.4 + f * PI) * 1.6); for (let x = -4; x <= 4; x++) { if (y > -10 && abs(x) < (y + 10) * .35) continue; const stripe = floor((y + 27) / 4) % 2; P.px(x + sw, y, stripe ? '#d83a2a' : '#e8b83a'); } } P.px(-2, -20, '#14100c'); P.px(2, -20, '#14100c'); P.hl(-2, -16, 5, '#14100c'); for (const x of [-4, 0, 4]) P.px(x, -5, '#8a5a34'); }, { ay: 27 });
  W('torch_bone', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -14, 10, f, '#ffa040'); P.cap(0, -12, 0, -1, 1, '#d6ceb4'); P.px(-1, -12, '#ece6d0'); skull(P, -3, -16); P.outline(); flame(P, 0, -17, 8, f, 3); }, { ay: 25 });
}
/* ============ JUNGLE ============ */
{ const S = dd('jungle', 'solid'), M = dd('jungle', 'med'), O = dd('jungle', 'open'), Sm = dd('jungle', 'small'), W = dd('jungle', 'wall'); DECO.jungle.hazardName = 'toxic pool';
  S('giant_tree', 44, 56, 1, 0, P => { gs(P, 14, 3.5); const rp = RP('#5a4630'); P.fill(-11, -22, 11, 3, (x, y) => { const t = (y + 22) / 24; if (t < 0) return null; const hw = 4 + Math.pow(t, 3) * 7; if (abs(x) > hw) return null; return lit(x / hw, 0, .6) - (abs(x) > hw - 1.5 ? .15 : 0); }, rp, .1); P.cyl(-3, -34, 7, 20, '#5a4630'); for (const x of [-4, 3]) for (let j = 0; j < 14; j++) P.px(x + (j % 3 ? 0 : 1), -6 - j * 2, '#2e7a30'); canopy(P, ['#1a5a24', '#2c8a34', '#5ac848'], [[-14, -34, 9, 7, 0], [14, -36, 9, 7, 0], [0, -32, 12, 7, 0], [-10, -44, 10, 8, 1], [10, -45, 10, 8, 1], [0, -50, 13, 9, 1], [-5, -53, 8, 5, 2], [8, -52, 6, 4, 2]], 7); for (const x of [-16, -10, 8, 14]) leafVine(P, x, 8 + (x & 3), ['#2e7a30', '#58b844', '#7ada5c'], x); });
  S('banana', 26, 34, 1, 0, P => { gs(P, 8, 2.5); const rp = RP('#8a7a48'); P.cyl(-2, -20, 5, 21, rp); const gg = ['#2a7a30', '#4ab048', '#8ae060']; for (const [a, l] of [[-155, 14], [-110, 15], [-70, 13], [-30, 14], [10, 11], [170, 10]]) { const t = a * PI / 180; for (let i = 1; i <= l; i++) { const x = round(cos(t) * i), y = -21 + round(sin(t) * i * .5) + round(i * i * .03); for (let w = -1; w <= 1; w++) P.px(x, y + w, w < 0 ? gg[2] : w > 0 ? gg[0] : gg[1]); } } for (let i = 0; i < 4; i++) { P.px(-1 + i % 2, -18 + i, '#e8d040'); P.px(i % 2, -18 + i, '#c8b028'); } });
  S('giant_fern', 30, 28, 1, 0, P => { gs(P, 11, 2.5); const g = ['#1a5a24', '#2c8a34', '#6ae058']; for (const [a, l] of [[-80, 14], [-55, 17], [-28, 18], [0, 19], [28, 18], [55, 17], [80, 14]]) { const t = a * PI / 180; for (let i = 1; i <= l; i++) { const x = round(sin(t) * i * .9), y = -round(cos(t) * i * .95) + round(i * i * .012); P.px(x, y, g[1]); P.px(x + 1, y + 1, g[0]); if (i % 2 === 0 && i > 3) { P.px(x - 1, y, g[2]); P.px(x + 2, y, g[2]); } } } });
  M('flower_giant', 24, 28, 2, 2, (P, f) => { gs(P, 8, 2); P.vl(0, -18, 18, '#2e7a30'); P.cap(0, -9, -6, -12, .8, '#3a9a3a'); P.cap(0, -7, 6, -10, .8, '#3a9a3a'); for (let a = 0; a < 8; a++) { const t = a / 8 * TAU; P.ell(round(cos(t) * 6), -22 + round(sin(t) * 4), 2.6, 2.2, a % 2 ? '#e8305a' : '#c8204a'); } P.ell(0, -22, 3.4, 2.6, '#ffd040'); P.px(-1 + f, -23, '#fff0a0'); P.px(1, -21, '#a86a10'); });
  M('idol', 24, 40, 1, 0, P => { gs(P, 9, 2.5); stoneBlk(P, -8, -10, 17, 10, '#5a6a52', 2, 5); P.box(-6, -34, 13, 24, '#6a7a60', 1); stoneBlk(P, -6, -34, 13, 24, '#6a7a60', 3, 6); P.rect(-4, -30, 3, 3, '#14100c'); P.rect(2, -30, 3, 3, '#14100c'); P.px(-3, -29, '#ffd040'); P.px(3, -29, '#ffd040'); P.hl(-3, -24, 7, '#14100c'); P.px(-3, -23, '#14100c'); P.px(3, -23, '#14100c'); P.hl(-7, -35, 15, '#8a9a80'); P.px(-5, -36, '#6a7a60'); P.px(5, -36, '#6a7a60'); for (let i = 0; i < 12; i++) P.px(-6 + floor(H(i, 1, 4) * 13), -34 + floor(H(i, 2, 4) * 24), H(i, 3, 4) < .5 ? '#3a8a38' : '#58b044'); });
  M('ruin_pillar', 18, 34, 1, 0, P => { gs(P, 7, 2); pillarShaft(P, -4, -24, 9, 24, '#6a7a60'); capital(P, -6, -27, 13, '#7a8a70'); capital(P, -6, -3, 13, '#7a8a70'); for (let i = 0; i < 4; i++) leafVine(P, -3 + i * 2, 12 + i * 3, ['#2e7a30', '#58b044', '#7ada5c'], i); });
  O('parrot_perch', 20, 34, 2, 1, (P, f) => { gs(P, 5, 2); P.cyl(-1, -22, 3, 23, '#6a4a2a'); P.cap(-1, -20, 7, -22, .7, '#6a4a2a'); P.ell(5, -26, 3, 4, '#e8302a'); P.px(7, -28, '#fff'); P.px(8, -28, '#1a1008'); P.poly([8, -27, 11, -26, 8, -25], '#e8a82a'); P.cap(4, -23, 3, -16, 1, '#2a6ae8'); P.px(3, -15, '#2a6ae8'); P.px(f ? 4 : 5, -19, '#f8d830'); P.px(3, -22, '#f8d830'); });
  O('lily_pad_big', 24, 10, 1, 0, P => { P.done = true; P.ell(0, -3, 9, 3.5, '#2a7a30'); P.ell(0, -3, 8, 2.8, '#48b048'); P.px(8, -3, 0); P.hl(0, -3, 9, '#2a7a30'); P.px(-3, -4, '#8ae060'); P.px(-2, -5, '#8ae060'); P.ell(-3, -6, 2, 1.6, '#f8a8d0'); P.px(-3, -7, '#fff'); }, { ay: 8, nol: 1 });
  Sm('leaf_big', 18, 10, 1, 0, P => { gs(P, 7, 1.5, .25); const g = ['#1a5a24', '#2c8a34', '#6ae058']; for (const [x, a] of [[-4, -.5], [3, .5]]) { for (let i = 0; i < 7; i++) { const px = x + round(cos(a) * i), py = -2 - round(sin(a) * i * .4); P.px(px, py, g[2]); P.px(px, py + 1, g[1]); P.px(px, py + 2, g[0]); } } });
  Sm('mushroom_jungle', 14, 12, 1, 0, P => { gs(P, 5, 1.5, .25); for (const [x, h, c] of [[-3, 5, '#e8d848'], [3, 7, '#e8503a'], [0, 4, '#f08aa8']]) { P.vl(x, -h, h, '#e8e0c8'); P.ell(x, -h - 1, 3, 1.8, c); P.px(x - 1, -h - 2, '#fff'); } });
  W('vines_heavy', 22, 34, 1, 0, P => { P.done = true; for (let k = 0; k < 7; k++) { const x = -9 + k * 3, l = 16 + floor(H(k, 1, 8) * 18); for (let i = 0; i < l; i++) { const o = round(sin(i * .5 + k) * 1.2); P.px(x + o, -34 + i, i > l - 3 ? '#7ada5c' : '#2a7a30'); if (i % 4 === 1) { P.px(x + o + 1, -34 + i, '#58b044'); P.px(x + o - 1, -34 + i + 1, '#3a9a3a'); } } } for (let x = -11; x <= 11; x++) P.px(x, -35, '#1a5a24'); }, { ay: 33, nol: 1 });
  W('tiki_torch', 18, 32, 4, 6, (P, f) => { litglow(P, 0, -17, 10, f, '#ffa040'); P.cyl(-1, -18, 3, 19, '#6a4a2a'); P.hl(-2, -12, 5, '#3a2a18'); P.hl(-2, -7, 5, '#3a2a18'); P.box(-3, -22, 7, 5, '#5a3a1a', 1); P.px(-1, -20, '#e8b83a'); P.px(1, -20, '#e8b83a'); P.outline(); flame(P, 0, -22, 9, f, 3); ember(P, f, 0, -24, 2, 6); }, { ay: 28 });
}
/* ============ ICECAVE ============ */
{ const S = dd('icecave', 'solid'), M = dd('icecave', 'med'), O = dd('icecave', 'open'), Sm = dd('icecave', 'small'), W = dd('icecave', 'wall'); DECO.icecave.hazardName = 'icy water';
  S('spire', 24, 46, 3, 3, (P, f) => { P.glow(0, -20, 14, '#80d0ff', .16); gs(P, 9, 2.5, .3); spike(P, 0, 38, 5, 0, '#70b8f0'); spike(P, -8, 22, 3.4, -1, '#5aa0e0'); spike(P, 8, 26, 3.4, 1, '#88c8f8'); P.outline(); P.vl(-2, -32, 10, '#e8faff'); P.px(-2, -34, '#fff'); const sp = [[2, -20], [-7, -14], [8, -16]][f]; P.px(sp[0], sp[1], '#fff'); });
  S('frozen_pillar', 20, 44, 1, 0, P => { gs(P, 8, 2.5); const rp = RP('#8ac8f0'); for (let i = 0; i < 10; i++) { const u = (i + .5) / 10, t = u < .2 ? 3 : u < .4 ? 4 : u < .65 ? 3 : u < .85 ? 2 : 1; for (let j = 0; j < 40; j++) P.px(-5 + i, -j, (j % 9 === 0 || (i + j) % 11 === 0) && 0 ? rp[0] : rp[t]); } P.hl(-6, -40, 12, '#e8faff'); P.hl(-7, -2, 14, '#4a80b0'); for (let i = 0; i < 5; i++) P.px(-3 + i, -36 + (i % 2) * 6 - i * 3, '#ffffff'); P.line(-3, -20, 3, -14, '#3a70a8'); P.line(3, -14, 1, -8, '#3a70a8'); });
  S('frozen_knight', 24, 42, 1, 0, P => { gs(P, 9, 2.5); const c = '#98c0e0'; P.fill(-10, -40, 10, 1, (x, y) => { const t = (y + 40) / 40; if (t < 0) return null; const hw = 9 * Math.pow(t, .35); return abs(x) > hw ? null : (x < -hw * .1 ? .7 : x < hw * .4 ? .2 : -.35); }, '#6ab0e8'); P.box(-3, -32, 7, 10, '#4a5a78', 1); P.box(-3, -33, 7, 3, '#4a5a78', 1); P.rect(-2, -31, 5, 1, '#0a0a14'); P.box(-4, -22, 9, 11, '#4a5a78', 0); P.cap(5, -24, 7, -6, .6, '#aeb0ba'); P.hl(-5, -23, 11, '#8a9ab8'); P.hl(-9, -1, 19, '#e8faff'); P.px(-6, -30, '#fff'); P.px(6, -28, '#fff'); P.vl(-8, -24, 14, '#e8faff'); });
  M('stalagmite_ice', 16, 26, 1, 0, P => { gs(P, 6, 2); spike(P, 0, 24, 5, 0, '#7ac0f0'); P.outline(); P.vl(-1, -18, 8, '#e8faff'); });
  M('ice_boulder', 26, 20, 1, 0, P => { gs(P, 10, 3); rock(P, 0, 0, 10, 15, '#78b8e8', 4); P.hl(-7, -15, 12, '#f0fcff'); P.line(-4, -11, 2, -6, '#3a70a8'); P.line(2, -6, 0, -2, '#3a70a8'); P.px(-8, -10, '#fff'); P.px(7, -11, '#e8faff'); });
  M('frozen_chest', 22, 20, 1, 0, P => { gs(P, 8, 2); P.box(-8, -12, 17, 12, '#5a4a38', 0); P.hl(-8, -12, 17, '#8a7a60'); P.vl(-7, -12, 12, '#7a8a9a'); P.vl(7, -12, 12, '#7a8a9a'); P.rect(-2, -9, 4, 4, '#a8d8f8'); for (let x = -9; x <= 9; x++) { const h = 1 + floor(H(x + 12, 1, 3) * 4); for (let j = 0; j < h; j++) P.px(x, -13 - j + 1, j === 0 ? '#ffffff' : '#c8ecff'); } for (let x = -7; x < 8; x += 4) { const l = 3 + (x & 3); for (let j = 0; j < l; j++) P.px(x, -11 + j, j === l - 1 ? '#fff' : '#a8d8f8'); } });
  O('crystal_glow', 20, 26, 4, 4, (P, f) => { P.glow(0, -10, 11, '#60d8ff', .22 + (f & 1) * .07); gs(P, 7, 2, .3); spike(P, -4, 14, 3, -1, '#40c0f0'); spike(P, 3, 20, 3.6, 1, '#60d8ff'); spike(P, 7, 10, 2.4, 1, '#30a8e0'); P.outline(); P.px(2 + (f & 1), -14, '#fff'); });
  O('frost_flower', 14, 14, 1, 0, P => { gs(P, 4, 1.5, .2); P.vl(0, -8, 8, '#90c8e8'); for (let a = 0; a < 6; a++) { const t = a / 6 * TAU; P.px(cos(t) * 4, -10 + sin(t) * 3, a % 2 ? '#e8faff' : '#b8e0f8'); } P.ell(0, -10, 1.4, 1.4, '#fff'); P.px(-3, -4, '#90c8e8'); P.px(3, -5, '#90c8e8'); });
  Sm('snow_pile', 20, 9, 1, 0, P => { gs(P, 8, 2, .2); lump(P, -3, -2, 8, 3.5, '#e8f4ff', 1, .3); lump(P, 5, -2, 5, 2.5, '#f4fcff', 2, .3); P.px(-5, -5, '#fff'); P.px(3, -4, '#fff'); });
  Sm('ice_shards', 16, 9, 1, 0, P => { gs(P, 6, 1.5, .2); for (const [x, h, c] of [[-4, 4, '#a8d8f8'], [0, 6, '#d8f4ff'], [4, 4, '#88c8f0']]) { P.px(x, -h, '#fff'); P.vl(x, -h + 1, h, c); P.vl(x + 1, -h + 3, h - 2, mix(c, '#2a5a98', .5)); } });
  W('icicles_big', 24, 24, 1, 0, P => { P.done = true; for (let x = -10; x <= 10; x += 3) { const h = 5 + floor(H(x + 20, 1, 5) * 12); for (let j = 0; j < h; j++) { const w = j < h * .6 ? 1 : 0; for (let k = -w; k <= w; k++) P.px(x + k, -23 + j, k < 0 ? '#e8faff' : k > 0 ? '#80b8e0' : (j === h - 1 ? '#ffffff' : '#bfe4fa')); } } for (let x = -11; x <= 11; x++) P.px(x, -24, '#4a80b0'); }, { ay: 24, nol: 1 });
  W('frost_brazier', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -14, 10, f, '#60c8ff'); P.box(-5, -11, 11, 6, '#4a5a78', 1); P.hl(-5, -11, 11, '#a8c8e8'); P.cap(0, -5, 0, -1, .9, '#3a4a68'); P.cap(-3, -1, 3, -1, .9, '#3a4a68'); P.outline(); const sw = [0, 1, 0, -1][f]; for (let y = 0; y < 9; y++) { const w = round(3 * sin(min(1, (y / 9) * .9 + .12) * PI * .95)); for (let x = -w; x <= w; x++) P.px(x + round(sw * y / 9 * 1.4), -12 - y, abs(x) > w - 1 || y > 7 ? '#2a78d8' : y > 3 ? '#60c8ff' : '#e8fcff'); } }, { ay: 24 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine, spike } = A;
const bronze = RP('#b8904a');
/* ============ MINE ============ */
{ const S = dd('mine', 'solid'), M = dd('mine', 'med'), O = dd('mine', 'open'), Sm = dd('mine', 'small'), W = dd('mine', 'wall'); DECO.mine.hazardName = 'flooded shaft';
  S('support', 34, 40, 1, 0, P => { gs(P, 14, 2.5); for (const x of [-13, 12]) { P.cyl(x - 2, -34, 5, 35, '#6a4a28'); P.hl(x - 3, -34, 7, '#9a7a48'); P.px(x, -20, '#2a1a0c'); P.px(x, -19, '#2a1a0c'); P.cap(x, -4, x + (x < 0 ? 4 : -4), -10, .8, '#5a3a20'); } wood(P, -15, -39, 31, 6, '#6a4a28', 4, false); P.hl(-15, -39, 31, '#9a7a48'); P.hl(-15, -34, 31, '#3a2616'); for (const x of [-13, 12]) { P.px(x - 1, -36, '#b8b4a8'); } });
  S('rock_ore_gold', 28, 24, 1, 0, P => { gs(P, 10, 3); rock(P, 0, 0, 11, 19, '#5a4a40', 3); for (const [x, y] of [[-5, -14], [-4, -13], [0, -10], [1, -9], [4, -15], [-6, -6], [5, -6], [6, -5]]) { P.px(x, y, '#f0d048'); P.px(x + 1, y, '#a88418'); } for (const [x, y] of [[-5, -15], [0, -11], [4, -16]]) P.px(x, y, '#fff8c0'); P.hl(-6, -18, 8, '#8a7a68'); });
  S('rock_ore_blue', 28, 24, 1, 0, P => { gs(P, 10, 3); rock(P, 0, 0, 11, 19, '#4a4650', 4); for (const [x, y, c] of [[-5, -13, '#60c8f0'], [-4, -12, '#30a0d8'], [2, -9, '#60c8f0'], [3, -8, '#30a0d8'], [5, -15, '#60c8f0'], [-5, -5, '#40b8e8']]) { P.px(x, y, c); P.px(x + 1, y, '#2080b0'); } P.px(-5, -14, '#e8fcff'); P.px(2, -10, '#e8fcff'); P.hl(-6, -18, 8, '#7a7684'); });
  M('minecart', 34, 22, 1, 0, P => { gs(P, 13, 2.5); P.fill(-13, -14, 13, 1, (x, y) => { const t = (y + 14) / 12; if (t < 0 || y > -2) return null; const hw = 12 - (1 - t) * -1; return abs(x) > hw ? null : lit(x / 12, t - .5, .5) + (floor(x + 20) % 6 === 0 ? -.15 : 0); }, '#6a6a76', .1); P.hl(-13, -14, 27, '#aeb0ba'); P.hl(-12, -3, 25, '#3a3a44'); for (const [x, y, c] of [[-8, -17, '#f0d048'], [-3, -18, '#d8b838'], [2, -17, '#f0d048'], [7, -17, '#a88418'], [-5, -15, '#a88418'], [4, -15, '#f0d048']]) { P.ell(x, y, 2.6, 2, c); P.px(x - 1, y - 1, '#fff8c0'); } P.ell(-8, -1, 3.4, 3.4, '#2a2a32'); P.ell(8, -1, 3.4, 3.4, '#2a2a32'); P.px(-9, -2, '#8a8c96'); P.px(7, -2, '#8a8c96'); P.hl(-13, 2, 27, '#2a2a30'); });
  M('ore_pile', 24, 16, 1, 0, P => { gs(P, 9, 2); lump(P, -2, -4, 9, 5, '#5a4a40', 1, .5); lump(P, 6, -3, 5, 4, '#4a4048', 2, .5); for (const [x, y, c] of [[-6, -6, '#f0d048'], [-1, -8, '#60c8f0'], [4, -5, '#f0d048'], [8, -5, '#e86a50'], [-4, -3, '#60c8f0']]) { P.px(x, y, c); P.px(x + 1, y, mix(c, '#000', .4)); P.px(x, y - 1, '#fff'); } });
  M('tnt_crate', 20, 18, 1, 0, P => { gs(P, 8, 2); wood(P, -7, -13, 15, 13, '#8a3a2a', 3, false); P.vl(-7, -13, 13, '#c8584a'); P.hl(-7, -13, 15, '#c8584a'); P.hl(-7, -1, 15, '#3a1a14'); P.hl(-7, -9, 15, '#e8d8b0'); P.hl(-7, -5, 15, '#e8d8b0'); P.rect(-4, -8, 9, 3, '#e8d8b0'); for (const [x, y] of [[-3, -8], [-1, -8], [1, -8], [3, -8]]) P.px(x, y, '#2a1a14'); P.px(0, -14, '#6a4a28'); P.px(1, -15, '#f0d048'); });
  O('lantern', 18, 30, 4, 5, (P, f) => { litglow(P, 0, -22, 11, f, '#ffb040'); gs(P, 5, 2); P.cyl(-1, -20, 3, 20, '#5a3a20'); P.cap(-4, 0, 0, -3, .9, '#5a3a20'); P.cap(4, 0, 0, -3, .9, '#5a3a20'); P.cap(0, -20, 4, -22, .7, '#3a3a44'); P.box(1, -22, 7, 9, '#3a3a44', 1); P.rect(2, -20, 5, 6, ['#ffc858', '#ffe080', '#ffc858', '#ffb040'][f]); P.hl(1, -23, 7, '#7a7a86'); P.px(4, -17, '#fff'); }, { ay: 27 });
  O('rail_end', 22, 14, 1, 0, P => { P.done = true; for (const y of [-3, 3]) for (let x = -10; x <= 6; x++) P.px(x, y - 1, x % 4 === 1 ? '#a8acba' : '#6a6e7a'); for (const x of [-9, -5, -1, 3]) for (let y = -4; y <= 3; y++) P.px(x, y, y % 2 ? '#5a4028' : '#6a4c30'); P.box(7, -5, 4, 10, '#8a3a2a', 0); P.px(8, -4, '#e8584a'); P.px(7, 5, '#3a1a14'); }, { ay: 6, nol: 1 });
  Sm('pickaxe', 14, 14, 1, 0, P => { gs(P, 5, 1.5, .25); P.cap(-4, -2, 4, -8, .6, '#6a4a28'); P.poly([-1, -10, 3, -12, 8, -9, 5, -7, 1, -8], '#aeb0ba'); P.px(2, -12, '#fff'); P.px(8, -9, '#e8eaf2'); });
  Sm('bucket', 12, 12, 1, 0, P => { gs(P, 5, 1.5, .25); P.fill(-4, -8, 4, 0, (x, y) => (y > 0 || y < -7 || abs(x) > 4 - (y + 7) * -.1 ? null : lit(x / 4, 0, .6)), '#6a6a76', .1); P.hl(-4, -8, 9, '#aeb0ba'); P.hl(-4, -5, 9, '#3a3a44'); P.cap(-4, -8, 0, -11, .4, '#3a3a44'); P.cap(4, -8, 0, -11, .4, '#3a3a44'); P.px(-1, -7, '#60c8f0'); });
  W('lantern_wall', 16, 28, 4, 5, (P, f) => { litglow(P, 0, -12, 9, f, '#ffb040'); P.rect(-1, -26, 3, 8, '#5a3a20'); P.cap(0, -19, 5, -17, .7, '#3a3a44'); P.box(1, -17, 7, 9, '#3a3a44', 1); P.rect(2, -15, 5, 6, ['#ffc858', '#ffe080', '#ffc858', '#ffb040'][f]); P.hl(1, -18, 7, '#7a7a86'); P.px(4, -12, '#fff'); }, { ay: 24 });
  W('beam', 24, 22, 1, 0, P => { wood(P, -11, -20, 23, 5, '#6a4a28', 6, false); P.hl(-11, -20, 23, '#9a7a48'); P.hl(-11, -16, 23, '#3a2616'); P.cap(-11, -15, -4, -6, .8, '#5a3a20'); P.cap(11, -15, 4, -6, .8, '#5a3a20'); for (const x of [-10, 10]) P.px(x, -18, '#b8b4a8'); }, { ay: 22 });
}
/* ============ MANSION ============ */
{ const S = dd('mansion', 'solid'), M = dd('mansion', 'med'), O = dd('mansion', 'open'), Sm = dd('mansion', 'small'), W = dd('mansion', 'wall'); DECO.mansion.hazardName = 'miasma';
  S('clock', 20, 46, 2, 1, (P, f) => { gs(P, 8, 2.5); P.box(-7, -5, 15, 6, '#4a2a1a', 0); P.hl(-7, -5, 15, '#8a5a38'); wood(P, -6, -40, 13, 35, '#5a2e1c', 4, true); P.rect(-5, -39, 11, 4, '#3a1c10'); P.hl(-7, -42, 15, '#8a5a38'); P.rect(-4, -36, 9, 9, '#e8e0c8'); P.ell(0, -32, 4, 4, '#e8e0c8'); P.px(0, -32, '#2a1a10'); P.line(0, -32, f ? 2 : 3, f ? -34 : -31, '#2a1a10'); P.line(0, -32, 0, -35, '#2a1a10'); P.hl(-4, -37, 9, '#c8a038'); P.rect(-4, -24, 9, 16, '#2a160c'); P.ell(0, f ? -12 : -14, 2, 2, '#d8b448'); P.vl(0, -24, 9, '#a88428'); P.hl(-5, -23, 11, '#8a5a38'); P.hl(-5, -7, 11, '#8a5a38'); });
  S('armor', 18, 40, 1, 0, P => { gs(P, 7, 2.5); P.box(-6, -5, 13, 5, '#4a2a1a', 0); P.hl(-6, -5, 13, '#8a5a38'); P.box(-3, -16, 3, 11, '#aeb0ba', 0); P.box(1, -16, 3, 11, '#aeb0ba', 0); P.box(-4, -27, 9, 11, '#aeb0ba', 0); P.hl(-4, -17, 9, '#5a5c66'); P.box(-7, -26, 4, 8, '#9a9ca6', 0); P.box(5, -26, 3, 8, '#8a8c96', 0); P.box(-3, -34, 7, 8, '#aeb0ba', 1); P.rect(-2, -31, 5, 1, '#16161c'); P.px(0, -35, '#c83a3a'); P.vl(0, -38, 3, '#c83a3a'); P.cap(8, -30, 8, -8, .6, '#c8cad4'); P.hl(6, -24, 5, '#c8a038'); });
  S('piano', 38, 34, 1, 0, P => { gs(P, 14, 3); P.box(-15, -22, 31, 16, '#14101a', 1); P.hl(-15, -22, 31, '#4a4458'); P.rect(-15, -12, 31, 5, '#e8e0d0'); for (let x = -14; x < 15; x += 3) P.vl(x, -12, 5, '#8a8478'); for (let x = -13; x < 14; x += 6) { P.rect(x, -12, 2, 3, '#14101a'); P.px(x + 3, -12, '#14101a'); } P.hl(-15, -7, 31, '#2a2230'); P.cyl(-14, -6, 3, 6, '#14101a'); P.cyl(12, -6, 3, 6, '#14101a'); P.poly([-12, -22, -2, -32, 14, -26, 12, -22], '#14101a'); P.hl(-10, -23, 23, '#6a6478'); P.rect(-4, -4, 8, 3, '#4a2418'); });
  M('sofa', 34, 22, 1, 0, P => { gs(P, 13, 2.5); P.box(-14, -16, 29, 10, '#7a1c2c', 2); P.hl(-14, -16, 29, '#c8485a'); P.box(-15, -12, 6, 11, '#6a1424', 2); P.box(10, -12, 6, 11, '#6a1424', 2); P.box(-9, -9, 19, 8, '#9a2a3c', 2); P.hl(-9, -9, 19, '#d8586a'); P.vl(0, -9, 8, '#5a1020'); for (const x of [-13, 12]) { P.px(x, 0, '#d8b448'); } for (const x of [-9, -1, 7]) P.px(x, -14, '#d8b448'); });
  M('dining_table', 38, 26, 1, 0, P => { gs(P, 15, 3); P.cyl(-14, -8, 3, 9, '#4a2418'); P.cyl(12, -8, 3, 9, '#4a2418'); P.box(-16, -14, 33, 7, '#6a3a24', 1); P.hl(-16, -14, 33, '#a86a44'); P.hl(-14, -7, 29, '#2a1208'); P.rect(-12, -16, 4, 2, '#e8e0d0'); P.rect(-1, -16, 4, 2, '#e8e0d0'); P.rect(9, -16, 4, 2, '#e8e0d0'); for (const x of [-4, 6]) { P.vl(x, -20, 6, '#d8b448'); P.px(x, -21, '#ffe080'); } P.hl(-4, -19, 9, '#d8b448'); P.ell(-14, -15, 2, 1.2, '#c83a3a'); });
  M('vase', 14, 24, 1, 0, P => { gs(P, 5, 2); P.fill(-6, -22, 6, 1, (x, y) => { const t = (-y) / 20; if (t < 0 || t > 1.05 || y > 0) return null; const w = 4.2 * Math.sin(Math.min(1, t) * 2.6 + .4) * 1 + 1.2 - (t > .85 ? (t - .85) * 6 : 0); const nx = x / Math.max(.5, w); return abs(nx) > 1 ? null : lit(nx, 0, .6) + (floor(-y) % 6 === 0 ? -.2 : 0); }, '#2a5a9a', .1); P.hl(-3, -10, 7, '#e8d8a8'); P.px(-2, -14, '#fff'); P.hl(-2, -21, 5, '#e8d8a8'); P.vl(0, -23, 3, '#3a8a40'); P.px(-1, -25, '#f06a8a'); P.px(1, -24, '#f8e070'); });
  O('candelabra', 20, 32, 4, 6, (P, f) => { gs(P, 6, 2); P.cyl(-1, -18, 3, 18, '#c8a038'); P.box(-5, -3, 11, 4, '#a88428', 0); P.hl(-5, -3, 11, '#f0d870'); P.cap(-7, -20, 7, -20, .7, '#c8a038'); P.cap(-7, -20, -7, -17, .5, '#c8a038'); P.cap(7, -20, 7, -17, .5, '#c8a038'); for (const x of [-7, 0, 7]) { P.rect(x, -25, 2, 5, '#f0e8d0'); } for (const [x, i] of [[-7, 0], [0, 1], [7, 2]]) { P.glow(x, -29, 4, '#ffc060', .35); P.px(x, -26, '#fff0a0'); P.px(x, -27 - ((f + i) & 1), '#ffb040'); P.px(x, -28, (f + i) % 3 ? '#ff8a28' : '#ffb040'); } P.outline(); }, { ay: 28 });
  O('plant', 18, 30, 1, 0, P => { gs(P, 6, 2); P.fill(-5, -9, 5, 1, (x, y) => (y > 0 || y < -8 || abs(x) > 5 - (y + 8) * -.05 ? null : lit(x / 5, 0, .6)), '#b86a3a', .1); P.hl(-5, -9, 11, '#e8a070'); for (const [a, l] of [[-50, 10], [-20, 14], [10, 15], [40, 12], [70, 8]]) { const t = a * PI / 180; for (let i = 1; i <= l; i++) { const x = round(sin(t) * i * .7), y = -9 - round(cos(t) * i * 1.1); P.px(x, y, i > l - 4 ? '#6ac850' : '#2e8a38'); P.px(x + 1, y, '#1a5a24'); if (i % 3 === 0) { P.px(x - 1, y, '#58b044'); P.px(x + 2, y, '#58b044'); } } } });
  Sm('rug', 30, 12, 1, 0, P => { P.done = true; for (let y = -5; y <= 5; y++) for (let x = -13; x <= 13; x++) { const e = abs(x) === 13 || abs(y) === 5, e2 = abs(x) === 12 || abs(y) === 4, m = abs(x) + abs(y) * 2 < 9 && (x + y) % 2 === 0; P.px(x, y - 3, e ? '#d8b448' : e2 ? '#5a0a18' : m ? '#d8b448' : '#8a1a2c'); } for (let x = -13; x <= 13; x += 2) { P.px(x, -9, '#d8b448'); P.px(x, 3, '#d8b448'); } }, { ay: 10, nol: 1 });
  Sm('book_stack', 14, 10, 1, 0, P => { gs(P, 5, 1.5, .25); for (const [y, w, c] of [[-1, 9, '#8a2a2a'], [-4, 8, '#2a4a8a'], [-7, 7, '#3a6a3a']]) { P.rect(-w / 2 | 0, y - 2, w, 3, c); P.hl(-w / 2 | 0, y - 2, w, mix(c, '#fff', .35)); P.hl(-w / 2 | 0, y, w, '#e8e0c8'); } });
  W('portrait', 20, 26, 1, 0, P => { P.done = true; P.rect(-8, -24, 17, 22, '#c8a038'); P.hl(-8, -24, 17, '#f0d870'); P.vl(-8, -24, 22, '#f0d870'); P.vl(8, -24, 22, '#8a6a20'); P.hl(-8, -3, 17, '#8a6a20'); P.rect(-6, -22, 13, 18, '#2a3a4a'); P.ell(0, -15, 3.4, 4, '#d8b890'); P.px(-1, -16, '#2a1a10'); P.px(1, -16, '#2a1a10'); P.hl(-1, -13, 3, '#8a3a2a'); P.fill(-6, -11, 6, -4, (x, y) => (y > -4 || abs(x) > 6 - (y + 11) * -.3 ? null : .1), '#6a1c2c'); P.hl(-3, -23, 7, '#3a2a18'); }, { ay: 24, nol: 1 });
  W('curtain', 24, 32, 1, 0, P => { P.done = true; for (const s of [-1, 1]) for (let y = -30; y < 0; y++) for (let i = 0; i < 8; i++) { const x = s * (4 + i) + (s < 0 ? -1 : 0); const t = i % 3; P.px(x, y, t === 0 ? '#c8485a' : t === 1 ? '#9a2a3c' : '#6a1424'); } P.hl(-14, -31, 29, '#d8b448'); for (let x = -13; x <= 13; x += 4) P.px(x, -30, '#f0d870'); P.hl(-14, -32, 29, '#8a6a20'); for (const s of [-1, 1]) { P.cap(s * 4, -16, s * 8, -10, .8, '#d8b448'); } for (let y = -26; y < -2; y++) for (let x = -3; x <= 3; x++) P.px(x, y, y < -20 ? '#a8d0f0' : '#80b0d8'); P.hl(-3, -26, 7, '#e8f4ff'); }, { ay: 30, nol: 1 });
  W('fireplace', 34, 32, 4, 6, (P, f) => { P.box(-15, -4, 31, 4, '#6a5a52', 0); stoneBlk(P, -14, -28, 29, 25, '#7a6a62', 3, 5); P.rect(-8, -22, 17, 18, '#0e0806'); P.hl(-10, -27, 21, '#a89888'); P.hl(-14, -29, 29, '#c8b8a8'); litglow(P, 0, -10, 12, f, '#ff8a30'); P.fill(-8, -22, 8, -4, (x, y) => null, '#000'); for (const x of [-5, 0, 5]) P.rect(x - 1, -6, 3, 3, '#5a3a20'); P.outline(); flame(P, -2, -5, 11, f, 4); flame(P, 4, -5, 7, f + 2, 3); ember(P, f, 0, -14, 3, 10); P.hl(-8, -23, 17, '#3a2a22'); }, { ay: 29 });
}
/* ============ SUNKEN ============ */
{ const S = dd('sunken', 'solid'), M = dd('sunken', 'med'), O = dd('sunken', 'open'), Sm = dd('sunken', 'small'), W = dd('sunken', 'wall'); DECO.sunken.hazardName = 'deep water';
  S('coral_tree', 34, 42, 1, 0, P => { gs(P, 11, 3); const cc = [['#e85a7a', '#ff9ab0'], ['#e8803a', '#ffb870']]; const br = (x0, y0, x1, y1, c) => { P.cap(x0, y0, x1, y1, 1.6, c); P.ell(x1, y1 - 1, 1.8, 1.8, mix(c, '#fff', .3)); }; P.cap(0, 0, 0, -16, 2.6, '#e85a7a'); br(0, -12, -9, -22, '#e85a7a'); br(0, -14, 9, -26, '#ff7a98'); br(-9, -22, -12, -32, '#e85a7a'); br(-9, -22, -4, -36, '#ff7a98'); br(9, -26, 12, -34, '#e85a7a'); br(0, -16, 1, -30, '#ff9ab0'); });
  S('coral_fan', 30, 34, 1, 0, P => { gs(P, 11, 2.5); P.fill(-14, -34, 14, -8, (x, y) => { const nx = x / 13, ny = (y + 22) / 12, q = nx * nx + ny * ny; if (q > 1 || y > -10) return null; if ((abs(x) + floor(y)) % 4 === 0 && q > .3) return null; return lit(nx, ny, sqrt(1 - q)); }, '#a050d8', .1); P.cap(0, 0, 0, -12, 1.6, '#7a3ab0'); P.cap(-4, -1, 4, -1, 1, '#7a3ab0'); for (const x of [-8, -3, 3, 8]) P.px(x, -20 + abs(x) * .3, '#e8b8ff'); });
  S('column', 22, 44, 1, 0, P => { gs(P, 9, 2.5); pillarShaft(P, -4, -32, 9, 32, '#4a7a7a'); capital(P, -6, -35, 13, '#5a8a88'); capital(P, -6, -3, 13, '#5a8a88'); for (let i = 0; i < 14; i++) P.px(-4 + floor(H(i, 1, 4) * 9), -32 + floor(H(i, 2, 4) * 30), H(i, 3, 4) < .5 ? '#3ab07a' : '#2a8a60'); for (let i = 0; i < 5; i++) { P.px(-3 + i * 2, -12 + (i & 1), '#d8f0e8'); } for (let i = 0; i < 4; i++) leafVine(P, -3 + i * 2, 6 + i * 3, ['#2a8a60', '#3ab07a', '#6ad8a0'], i); });
  M('anchor_rust', 20, 28, 1, 0, P => { gs(P, 7, 2); const c = '#7a5a48'; P.cap(0, -26, 0, -4, 1, c); P.ell(0, -25, 2.2, 2.2, c); P.ell(0, -25, 1, 1, '#1a1210'); P.hl(-5, -21, 11, '#6a4a38'); for (let a = -80; a <= 80; a += 6) { const t = a * PI / 180; P.px(round(sin(t) * 8), -4 + round(-cos(t) * 5) + 6, c); P.px(round(sin(t) * 8), -3 + round(-cos(t) * 5) + 6, '#4a3228'); } P.poly([-9, -4, -6, -7, -7, -2], '#9a7a60'); P.poly([9, -4, 6, -7, 7, -2], '#7a5a48'); for (let i = 0; i < 8; i++) P.px(-1 + (i & 1), -24 + i * 3, '#3ab07a'); });
  M('wreck_hull', 40, 28, 1, 0, P => { gs(P, 15, 3); P.fill(-17, -22, 17, 1, (x, y) => { const t = (y + 22) / 22; if (t < 0 || t > 1.05) return null; const w = 17 * (.55 + t * .45) - (floor(y) % 5 === 0 ? 1 : 0); if (abs(x) > w) return null; if (y < -8 && x > 2 && x < 8) return null; return lit(x / 17, (t - .5) * .6, .5) + (floor(y + 40) % 4 === 0 ? -.22 : 0); }, '#5a4a38', .15); for (const x of [-10, 4, 10]) { P.vl(x, -22, 12, '#3a2c20'); } P.cap(-10, -22, -18, -30, .8, '#4a3a2c'); P.cap(6, -22, 4, -30, .8, '#4a3a2c'); for (let i = 0; i < 12; i++) P.px(-14 + floor(H(i, 1, 6) * 28), -21 + floor(H(i, 2, 6) * 18), H(i, 3, 6) < .5 ? '#3ab07a' : '#2a8a60'); P.ell(-4, -10, 2, 2, '#1a1210'); P.ell(-4, -10, 1, 1, '#6a5a48'); });
  M('chest_sunken', 22, 16, 1, 0, P => { gs(P, 8, 2); P.box(-8, -10, 17, 10, '#4a5a58', 0); P.hl(-8, -10, 17, '#7a9a96'); P.vl(-7, -10, 10, '#8a8a60'); P.vl(7, -10, 10, '#8a8a60'); P.fill(-8, -15, 8, -9, (x, y) => (y > -10 || abs(x) > 8 - (-9 - y) * .3 ? null : lit(x / 8, .1, .5)), '#5a6a68'); P.rect(-2, -9, 4, 4, '#c8a038'); for (let i = 0; i < 7; i++) P.px(-7 + floor(H(i, 1, 2) * 15), -14 + floor(H(i, 2, 2) * 12), H(i, 3, 2) < .5 ? '#3ab07a' : '#d8f0e8'); });
  O('kelp', 22, 36, 4, 3, (P, f) => { gs(P, 7, 2, .2); const g = ['#1a6a40', '#2a9a58', '#5ad088']; for (const [x, h] of [[-5, 22], [0, 30], [5, 24]]) for (let j = 0; j < h; j++) { const o = round(sin(j * .35 + f * 1.57 + x) * (1 + j * .05)); for (let w = -1; w <= 0; w++) P.px(x + o + w, -j, w < 0 ? g[2] : g[1]); if (j % 6 === 3) { P.px(x + o + 2, -j, g[1]); P.px(x + o + 3, -j - 1, g[2]); } } }, { ay: 32 });
  O('bubbles_vent', 18, 26, 4, 5, (P, f) => { gs(P, 7, 2); rock(P, 0, 0, 7, 6, '#4a6a6a', 4); P.ell(0, -5, 4, 1.6, '#0e2a30'); P.outline(); for (let i = 0; i < 5; i++) { const q = (f + i * 1.7) % 4, y = -7 - q * 5, x = round(sin(i * 2 + q) * 2.5), r = 1 + (q > 2 ? 1 : 0); P.ell(x, y, r, r, 'rgba(0,0,0,0)'); P.px(x, y, '#d8f8ff'); P.px(x - 1, y, '#8ad8e8'); P.px(x + 1, y, '#8ad8e8'); P.px(x, y - 1, '#8ad8e8'); P.px(x, y + 1, '#4a9ab8'); } }, { ay: 22 });
  Sm('shell_big', 14, 10, 1, 0, P => { gs(P, 5, 1.5, .25); P.fill(-5, -7, 5, 0, (x, y) => { const nx = x / 5, ny = (y + 3) / 4; return nx * nx + ny * ny > 1 || y > 0 ? null : lit(nx, ny, .5); }, '#f0a8b8', .1); for (const x of [-3, -1, 1, 3]) P.vl(x, -6 + (abs(x) > 2 ? 1 : 0), 5, '#c87888'); P.px(-2, -6, '#fff'); });
  Sm('fish_bones', 18, 8, 1, 0, P => { gs(P, 7, 1.5, .25); P.hl(-7, -2, 13, '#d6ceb4'); for (let x = -5; x <= 3; x += 2) { P.px(x, -4, '#ece6d0'); P.px(x, -3, '#d6ceb4'); P.px(x, 0, '#d6ceb4'); P.px(x, -1, '#a89f86'); } P.poly([-9, -5, -7, -2, -9, 1], '#d6ceb4'); P.ell(7, -2, 2.4, 2.4, '#e8e0cc'); P.px(7, -3, '#1a1410'); });
  W('barnacles', 20, 18, 1, 0, P => { P.done = true; for (let i = 0; i < 16; i++) { const x = -8 + floor(H(i, 1, 4) * 17), y = -16 + floor(H(i, 2, 4) * 15); P.px(x, y, '#d8d0c0'); P.px(x + 1, y, '#a89f90'); P.px(x, y - 1, '#f0e8d8'); P.px(x, y + 1, '#6a6458'); } for (let i = 0; i < 4; i++) { const x = -8 + i * 5, l = 4 + (i * 3) % 7; for (let j = 0; j < l; j++) P.px(x, -17 + j, j > l - 3 ? '#6ad8a0' : '#2a8a60'); } }, { ay: 18, nol: 1 });
  W('glow_jelly', 18, 30, 4, 4, (P, f) => { const y = -18 + [0, -1, 0, 1][f]; P.glow(0, y, 11, '#60e8ff', .3); P.fill(-6, y - 6, 6, y + 1, (x, yy) => { const q = x * x / 36 + (yy - y) * (yy - y) / 30; return q > 1 || yy > y ? null : lit(x / 6, (yy - y) / 5, .5); }, '#7ac8f8', .1); P.outline(); P.px(-2, y - 3, '#fff'); for (let i = -4; i <= 4; i += 2) { const l = 5 + (i & 3); for (let j = 1; j <= l; j++) P.px(i + round(sin(j * .8 + f * 1.57 + i) * 1), y + j, j % 2 ? '#a8f0ff' : '#60c8f0'); } }, { ay: 26 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine, spike } = A;
/* ============ VOID ============ */
{ const S = dd('void', 'solid'), M = dd('void', 'med'), O = dd('void', 'open'), Sm = dd('void', 'small'), W = dd('void', 'wall'); DECO.void.hazardName = 'void rift';
  S('obelisk', 20, 46, 4, 4, (P, f) => { P.glow(0, -22, 12, '#8a50ff', .2 + (f & 1) * .06); gs(P, 7, 2.5, .4); P.box(-6, -4, 13, 5, '#1c1430', 0); P.hl(-6, -4, 13, '#4a3a78'); P.fill(-6, -42, 6, -3, (x, y) => { const t = (y + 42) / 38; if (t < 0) return null; const w = 3 + t * 2.5; return abs(x) > w ? null : (x < -.5 ? .5 : x < 1.5 ? .1 : -.4); }, '#2a1c48'); P.poly([-3, -39, 0, -45, 3, -39], '#3a2a60'); P.outline(); const c = ['#6a40e8', '#b090ff', '#6a40e8', '#3a2290']; for (const [x, y, t, l] of [[0, -35, 'v', 3], [-1, -28, 'h', 3], [1, -21, 'v', 3], [0, -14, 'h', 4], [-1, -9, 'v', 3]]) { const cc = c[(f + (y & 3)) % 4]; if (t === 'v') P.vl(x, y, l, cc); else P.hl(x - 1, y, l, cc); } });
  S('tendril', 24, 40, 4, 3, (P, f) => { gs(P, 8, 2.5, .4); P.glow(0, -20, 12, '#a060ff', .12); for (const [x0, h, k] of [[-4, 34, 0], [3, 40, 1.7], [8, 28, 3.1]]) { for (let j = 0; j < h; j++) { const o = round(sin(j * .22 + f * 1.57 * (k > 1 ? -1 : 1) + k) * (2 + j * .08)); const w = j < h - 6 ? 2 : j < h - 3 ? 1 : 0; for (let i = -w; i <= w; i++) P.px(x0 + o + i, -j, i < 0 ? '#5a3aa8' : i > 0 ? '#1a0e38' : '#3a2478'); } } P.outline(); for (const [x, y] of [[-4, -20], [3, -26], [8, -14]]) P.px(x + round(sin(-y * .22 + f * 1.57) * 2), y, '#d8c0ff'); });
  S('crystal_black', 22, 36, 3, 4, (P, f) => { P.glow(0, -14, 12, '#7a40ff', .14); gs(P, 8, 2.5, .35); spike(P, 0, 32, 4.4, 0, '#2a1a4a'); spike(P, -7, 18, 3.2, -1, '#1a1030'); spike(P, 7, 22, 3.2, 1, '#3a2a60'); P.outline(); P.vl(-1, -26, 8, '#8a60ff'); P.px(-1, -28, '#e8d8ff'); const sp = [[2, -14], [-6, -10], [7, -12]][f]; P.px(sp[0], sp[1], '#b090ff'); });
  M('eye', 22, 30, 4, 3, (P, f) => { gs(P, 7, 2, .3); P.glow(0, -16, 11, '#a060ff', .18); const y = -16 + [0, -1, 0, 1][f]; P.ell(0, y, 8, 6, '#0e0818'); P.ell(0, y, 6.6, 4.6, '#f0e8ff'); const px = [0, 1, 0, -1][f]; P.ell(px, y, 3, 3.2, '#8a40e8'); P.ell(px, y, 1.4, 1.8, '#0e0818'); P.px(px - 1, y - 1, '#fff'); P.outline(); for (let i = -5; i <= 5; i += 2) P.px(i, y - 6 + (abs(i) > 3 ? 1 : 0), '#2a1c48'); });
  M('floating_rock', 24, 30, 4, 3, (P, f) => { const y = -16 + [0, -1, -2, -1][f]; P.shadow(0, 1, 7, 2, .3); P.glow(0, y, 10, '#7a40ff', .12); rock(P, 0, y + 6, 8, 11, '#3a2a58', 3); rock(P, -9, y - 3, 3, 4, '#2a1c48', 5); rock(P, 9, y + 7, 2, 3, '#3a2a58', 6); for (const [x, yy] of [[-2, y - 2], [1, y + 1]]) P.px(x, yy, '#8a60ff'); P.px(-4, y - 1, '#b090ff'); for (let j = 0; j < 4; j++) P.px(-2 + (j & 1) * 2, y + 7 + j * 2, j % 2 ? '#3a2290' : '#6a40e8'); });
  M('totem', 16, 38, 1, 0, P => { gs(P, 6, 2.5); P.box(-5, -5, 11, 5, '#1c1430', 0); P.box(-4, -34, 9, 30, '#2a1c48', 0); for (const y of [-30, -20, -10]) { P.rect(-3, y, 7, 7, '#3a2a60'); P.rect(-2, y + 2, 2, 2, '#b090ff'); P.rect(1, y + 2, 2, 2, '#b090ff'); P.hl(-2, y + 5, 5, '#6a40e8'); } P.poly([-5, -34, 0, -40, 6, -34], '#3a2a60'); P.px(0, -37, '#e8d8ff'); });
  O('rift_small', 28, 28, 4, 5, (P, f) => { P.done = true; P.glow(0, -10, 12, '#8a50ff', .2); for (let y = -22; y <= 2; y++) { const t = (y + 10) / 12, hw = max(0, 3.4 * (1 - t * t) + (f & 1) * .6); for (let x = -ceil(hw); x <= ceil(hw); x++) { const d = abs(x) / (hw + .5); P.px(x, y, d > .75 ? '#6a40e8' : d > .35 ? '#2a1a70' : '#05020c'); } } for (let i = 0; i < 4; i++) { const q = (f + i) % 4, a = i * 1.7 + f * .3; P.px(round(cos(a) * (3 + q)), -10 + round(sin(a) * (6 + q)), q < 2 ? '#fff' : '#b090ff'); } }, { ay: 24, nol: 1 });
  O('rune_void', 34, 24, 4, 5, (P, f) => { P.done = true; const cs = ['#2a1c78', '#6a40e8', '#b090ff', '#6a40e8'], c = cs[f], c2 = cs[(f + 2) % 4]; for (let a = 0; a < 100; a++) { const t = a / 100 * TAU; P.px(cos(t) * 14, sin(t) * 7, c); if (a % 2) P.px(cos(t) * 10, sin(t) * 5, c2); } for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; P.px(cos(t) * 12, sin(t) * 6 - 1, c2); P.px(cos(t) * 12, sin(t) * 6, '#e8d8ff'); } P.px(0, 0, f % 2 ? '#fff' : '#d8c8ff'); P.line(-3, 0, 3, 0, c2); P.line(0, -2, 0, 2, c2); }, { ay: 12, nol: 1 });
  Sm('orb', 14, 18, 4, 4, (P, f) => { const y = -9 + [0, -1, 0, 1][f]; P.shadow(0, 1, 4, 1.4, .25); P.glow(0, y, 7, '#a060ff', .35); P.ell(0, y, 3.4, 3.4, '#8a50ff'); P.ell(-1, y - 1, 1.2, 1.2, '#f0e8ff'); P.outline(); }, { ay: 14 });
  Sm('stars', 18, 10, 4, 4, (P, f) => { P.done = true; for (let i = 0; i < 6; i++) { const x = -7 + floor(H(i, 1, 4) * 15), y = -7 + floor(H(i, 2, 4) * 7), on = (f + i) % 4; P.px(x, y, on === 0 ? '#fff' : on === 2 ? '#8a60ff' : '#3a2290'); if (on === 0) { P.px(x - 1, y, '#b090ff'); P.px(x + 1, y, '#b090ff'); P.px(x, y - 1, '#b090ff'); P.px(x, y + 1, '#b090ff'); } } }, { ay: 8, nol: 1 });
  W('chain_void', 12, 30, 1, 0, P => { P.done = false; for (const [x, n] of [[-3, 14], [2, 18]]) { for (let i = 0; i < n; i++) { const y = -28 + i * 1.5; P.px(x + (i & 1), round(y), i % 2 ? '#6a40e8' : '#2a1c48'); P.px(x + (i & 1), round(y) + 1, '#1a1030'); } P.hl(x - 1, -29, 4, '#3a2a60'); } P.ell(2, 0, 2, 2, '#3a2a60'); P.px(1, -1, '#b090ff'); }, { ay: 26 });
  W('torch_violet', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -13, 10, f, '#8a50ff'); P.rect(-1, -10, 3, 9, '#2a1c48'); P.vl(-1, -10, 9, '#4a3a78'); metal(P, -2, -4, 5, 2, '#1c1430'); metal(P, -2, -11, 5, 2, '#1c1430'); P.outline(); const sw = [0, 1, 0, -1][f]; for (let y = 0; y < 8; y++) { const w = round(2.4 * sin(min(1, (y / 8) * .9 + .12) * PI * .95)); for (let x = -w; x <= w; x++) P.px(x + round(sw * y / 8 * 1.4), -12 - y, abs(x) > 1 || y > 6 ? '#5a2ad8' : y > 3 ? '#a070ff' : '#f0e8ff'); } }, { ay: 24 });
}
/* ============ SKY ============ */
{ const S = dd('sky', 'solid'), M = dd('sky', 'med'), O = dd('sky', 'open'), Sm = dd('sky', 'small'), W = dd('sky', 'wall'); DECO.sky.hazardName = 'open sky';
  S('column', 22, 46, 1, 0, P => { gs(P, 9, 2.5); pillarShaft(P, -4, -34, 9, 34, '#e8eef8'); capital(P, -7, -38, 15, '#f4f8ff'); capital(P, -7, -3, 15, '#f4f8ff'); P.hl(-7, -38, 15, '#f0d878'); P.hl(-7, -3, 15, '#f0d878'); P.vl(0, -30, 20, '#c8d4ea'); P.px(0, -34, '#f0d878'); });
  S('winged_statue', 26, 48, 1, 0, P => { gs(P, 9, 2.5); const c = '#e8eef8'; P.box(-7, -6, 15, 7, '#c8d4ea', 0); P.hl(-7, -6, 15, '#fff'); P.hl(-7, -1, 15, '#f0d878'); P.box(-3, -26, 7, 20, c, 0); P.ell(0, -31, 3.4, 3.8, c); P.px(-1, -31, '#8a9abc'); P.cap(-4, -24, -6, -14, 1, c); P.cap(4, -24, 5, -17, 1, c); P.poly([-3, -28, -11, -42, -13, -30, -8, -20, -4, -16], '#f8fbff'); P.poly([3, -28, 11, -42, 13, -30, 8, -20, 4, -16], '#c8d4ea'); for (let i = 0; i < 4; i++) { P.line(-6 - i, -30 + i * 2, -10 - i * .6, -25 + i * 2, '#b0bcd8'); P.line(6 + i, -30 + i * 2, 10 + i * .6, -25 + i * 2, '#a0acc8'); } P.hl(-2, -35, 5, '#f0d878'); P.px(0, -36, '#fffbe0'); });
  S('cloud_tree', 34, 46, 1, 0, P => { gs(P, 10, 3, .2); trunk(P, 0, 16, 5, '#e8d8c0'); P.cap(0, -12, -8, -20, 1, '#d8c8b0'); P.cap(0, -14, 8, -22, 1, '#d8c8b0'); canopy(P, ['#c8d8f4', '#eef4ff', '#ffffff'], [[-11, -24, 8, 6, 0], [11, -24, 8, 6, 0], [0, -22, 10, 6, 0], [-7, -32, 9, 7, 1], [8, -32, 9, 7, 1], [0, -38, 10, 7, 1], [-5, -40, 6, 4, 2], [5, -36, 5, 3, 2]], 3); for (const [x, y] of [[-12, -26], [8, -30], [-2, -34], [12, -22]]) { P.px(x, y, '#f8d0e8'); P.px(x + 1, y, '#f0a8d0'); } });
  M('harp', 22, 34, 1, 0, P => { gs(P, 8, 2); P.cap(-6, -2, 6, -2, 1, '#d8b448'); P.cap(6, -2, 4, -28, 1.2, '#d8b448'); P.cap(-6, -2, -6, -10, 1, '#d8b448'); P.cap(-6, -10, 4, -28, .9, '#f0d878'); for (let i = 0; i < 6; i++) { const x = -4 + i * 1.7, y1 = -10 - i * 2.6; P.line(round(x), -3, round(x + 1.4), y1 + 0, '#fffbe0'); } P.px(4, -29, '#fffbe0'); });
  M('cloud_bench', 30, 16, 1, 0, P => { gs(P, 11, 2, .2); P.box(-13, -8, 27, 4, '#f4f8ff', 1); P.hl(-13, -8, 27, '#fff'); P.hl(-13, -5, 27, '#c8d4ea'); P.box(-13, -14, 27, 4, '#e8eef8', 1); for (const x of [-11, 10]) { P.cyl(x - 1, -5, 3, 5, '#c8d4ea'); } P.hl(-13, -14, 27, '#f0d878'); });
  M('fountain_small', 28, 30, 4, 5, (P, f) => { gs(P, 11, 3, .3); const wt = ['#78b8f0', '#b8e0ff', '#e8f8ff']; P.ell(0, -6, 12, 5, '#c8d4ea'); P.ell(0, -6, 10, 3.8, '#78b8f0'); for (let x = -8; x <= 8; x++) if ((x + f) % 3 === 0) P.px(x, -6 + (x & 1), wt[2]); P.cyl(-2, -18, 5, 14, '#e8eef8'); P.ell(0, -19, 5, 2, '#f4f8ff'); P.outline(); for (let j = 0; j < 5; j++) P.px(0, -20 - j, j > 2 ? wt[2] : wt[1]); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) P.px(s * (1 + i), -24 + i * i * .35 + (f & 1) * 0, wt[1]); });
  O('orb_pedestal', 20, 36, 4, 4, (P, f) => { P.glow(0, -28, 12, '#fff0a0', .26 + (f & 1) * .07); gs(P, 6, 2); P.cyl(-3, -20, 7, 21, '#e8eef8'); P.box(-6, -3, 13, 4, '#c8d4ea', 0); P.hl(-6, -3, 13, '#f0d878'); P.cap(-5, -20, 5, -20, 1, '#f0d878'); P.ell(0, -27, 5.6, 5.6, '#fffbe0'); P.ell(-1, -28, 2, 2, '#fff'); P.outline(); P.px(3 + (f & 1), -25, '#f8e890'); }, { ay: 32 });
  O('halo_ring', 28, 22, 4, 4, (P, f) => { P.done = true; const y = -10 + [0, -1, 0, 1][f]; P.glow(0, y, 12, '#fff0a0', .18); for (let a = 0; a < 70; a++) { const t = a / 70 * TAU; P.px(cos(t) * 10, y + sin(t) * 4, (a + f * 4) % 12 < 4 ? '#ffffff' : '#f0d878'); } for (let a = 0; a < 70; a++) { const t = a / 70 * TAU; if (a % 2) P.px(cos(t) * 9, y + sin(t) * 3.3 + 1, '#b89838'); } P.shadow(0, 2, 8, 2, .2); }, { ay: 18, nol: 1 });
  Sm('puff', 22, 10, 1, 0, P => { gs(P, 8, 1.5, .15); lump(P, -5, -3, 6, 3.4, '#eef4ff', 2, .2); lump(P, 4, -4, 7, 4, '#ffffff', 3, .2); lump(P, 10, -2, 4, 2.6, '#dce8f8', 4, .2); });
  Sm('feather', 14, 10, 1, 0, P => { gs(P, 5, 1.2, .15); P.line(-5, -2, 5, -5, '#f0d878'); for (let i = -4; i <= 4; i++) { const y = -2 - (i + 5) * .3; for (let k = 1; k <= 3; k++) { P.px(i, round(y) - k, k === 3 ? '#e8eef8' : '#ffffff'); P.px(i, round(y) + k, k === 3 ? '#c8d4ea' : '#f4f8ff'); } } });
  W('banner_cloud', 16, 30, 2, 2, (P, f) => banner2(P, f, '#f4f8ff', 'star', '#f0d878'), { ay: 25 });
  W('lamp_float', 16, 30, 4, 4, (P, f) => { litglow(P, 0, -16, 10, f, '#fff0a0'); P.cap(0, -28, 0, -22, .5, '#d8b448'); P.ell(0, -16 + [0, -1, 0, 1][f], 5, 6, '#fffbe0'); P.ell(-1, -17 + [0, -1, 0, 1][f], 2, 2, '#fff'); P.outline(); P.hl(-3, -23 + [0, -1, 0, 1][f], 7, '#d8b448'); }, { ay: 26 });
}
/* ============ CLOCKWORK ============ */
function cog(P, cx, cy, r, teeth, rot, col, hubc) { const rp = RP(col); for (let y = -r - 3; y <= r + 3; y++) for (let x = -r - 3; x <= r + 3; x++) { const d = sqrt(x * x + y * y), a = Math.atan2(y, x), tooth = (Math.cos(a * teeth + rot) > .2) ? 2 : 0; if (d > r + tooth * .8 || d < 1) continue; if (d < r * .35) { P.px(cx + x, cy + y, hubc || rp[0]); continue; } if (d > r * .5 && d < r * .72 && (Math.cos(a * 3 + rot * 1.01) > .55)) { P.px(cx + x, cy + y, rp[0]); continue; } P.px(cx + x, cy + y, rp[tone(lit(x / r, y / r, .6) + (d > r * .85 ? -.25 : 0))]); } }
{ const S = dd('clockwork', 'solid'), M = dd('clockwork', 'med'), O = dd('clockwork', 'open'), Sm = dd('clockwork', 'small'), W = dd('clockwork', 'wall'); DECO.clockwork.hazardName = 'electric plates';
  S('cog_big', 40, 40, 8, 3, (P, f) => { gs(P, 13, 3); P.rect(-2, -4, 5, 4, '#4a3a20'); cog(P, 0, -20, 16, 10, f * TAU / 8 / 10, '#b88a38', '#4a3a20'); P.ell(0, -20, 3, 3, '#6a5a38'); P.px(-1, -21, '#fff0c0'); P.outline(); });
  S('boiler', 30, 40, 4, 4, (P, f) => { litglow(P, 0, -8, 10, f, '#ff8a30'); gs(P, 12, 3); P.box(-11, -30, 23, 30, '#7a5028', 3); P.hl(-11, -30, 23, '#d8a850'); for (const y of [-24, -14, -4]) { P.hl(-11, y, 23, '#4a3018'); P.hl(-11, y - 1, 23, '#c89848'); } for (const [x, y] of [[-9, -26], [8, -26], [-9, -8], [8, -8]]) P.px(x, y, '#f0d890'); P.rect(-3, -20, 7, 8, '#16100a'); P.rect(-2, -19, 5, 6, ['#c4400c', '#ff7a1a', '#c4400c', '#ffa030'][f]); P.cyl(-9, -42, 4, 12, '#5a4028'); P.ell(-7, -42, 3, 1.5, '#3a2818'); P.outline(); for (let i = 0; i < 3; i++) { const q = (f + i * 1.3) % 4; for (let x = -1; x <= 1; x++) P.bl(-7 + x + round(sin(q + i)), -44 - q * 3, '#d8d8e0', [.55, .45, .3, .12][floor(q) % 4]); } }, { ay: 38 });
  S('tesla', 24, 44, 4, 6, (P, f) => { P.glow(0, -34, 11, '#80c8ff', .16 + (f & 1) * .08); gs(P, 9, 2.5); P.box(-8, -6, 17, 7, '#5a4a30', 0); P.cyl(-3, -26, 7, 21, '#7a5a30'); for (const y of [-12, -18, -24]) P.hl(-4, y, 9, '#d8a850'); P.ell(0, -33, 6, 6, '#c8a048'); P.ell(-1, -34, 2, 2, '#f0d890'); P.outline(); const bl = [[8, -30], [-8, -36], [7, -42], [-7, -28]]; for (let k = 0; k < 2; k++) { const [tx, ty] = bl[(f + k * 2) % 4]; let x = 0, y = -33; for (let i = 0; i < 8; i++) { x += (tx - x) / (8 - i) + (H(i, f + k, 4) - .5) * 3; y += (ty - y) / (8 - i); P.px(x, y, i % 2 ? '#e8f8ff' : '#80c8ff'); } } });
  M('piston', 20, 36, 8, 5, (P, f) => { gs(P, 8, 2.5); P.box(-8, -5, 17, 6, '#4a4a52', 0); P.hl(-8, -5, 17, '#8a8a96'); P.cyl(-5, -16, 11, 12, '#7a5a30'); P.hl(-5, -15, 11, '#d8a850'); P.hl(-5, -5, 11, '#4a3018'); const ext = round(sin(f / 8 * TAU) * 6 + 7); P.cyl(-2, -18 - ext, 5, ext + 3, '#aeb0ba'); P.box(-6, -22 - ext, 13, 5, '#7a5a30', 0); P.hl(-6, -22 - ext, 13, '#d8a850'); P.px(-5, -9, '#f0d890'); P.px(5, -9, '#f0d890'); P.outline(); });
  M('pipe_steam', 24, 28, 4, 5, (P, f) => { gs(P, 9, 2.5); P.cyl(-3, -20, 7, 21, '#7a5a30'); for (const y of [-6, -14]) { P.hl(-5, y, 11, '#d8a850'); P.hl(-5, y + 1, 11, '#4a3018'); } P.cap(0, -20, 9, -20, 3, '#7a5a30'); P.box(8, -24, 4, 9, '#5a4028', 0); P.outline(); for (let i = 0; i < 4; i++) { const q = (f + i) % 4, x = 10 + q * 1.3, y = -28 - q * 4; for (let dx = -1; dx <= 1; dx++) P.bl(x + dx, y, '#e8e8f0', [.6, .5, .35, .15][q]); } });
  M('automaton', 18, 40, 2, 1, (P, f) => { gs(P, 7, 2.5); P.box(-5, -16, 4, 15, '#7a5a30', 0); P.box(1, -16, 4, 15, '#7a5a30', 0); P.box(-6, -28, 13, 13, '#b88a38', 1); P.hl(-6, -28, 13, '#f0d890'); P.rect(-2, -24, 5, 5, '#2a1c0c'); P.px(0, -22, f ? '#ffd040' : '#ff8a30'); P.cap(-8, -27, -8, -16, 1.2, '#7a5a30'); P.cap(8, -27, 8, -16, 1.2, '#7a5a30'); P.box(-4, -37, 9, 9, '#c89a48', 1); P.rect(-3, -34, 2, 2, f ? '#ffe080' : '#40c8ff'); P.rect(1, -34, 2, 2, f ? '#ffe080' : '#40c8ff'); P.hl(-2, -30, 5, '#2a1c0c'); P.vl(0, -41, 4, '#7a5a30'); P.ell(0, -42, 1.4, 1.4, '#c83a3a'); });
  O('gear_small', 26, 20, 8, 4, (P, f) => { gs(P, 9, 2.5, .3); cog(P, -5, -7, 7, 8, f * TAU / 8 / 8, '#b88a38', '#4a3a20'); cog(P, 7, -5, 5, 6, -f * TAU / 8 / 6 + .3, '#8a6a30', '#3a2a18'); P.outline(); });
  O('crate_brass', 18, 18, 1, 0, P => { gs(P, 7, 2); P.box(-7, -13, 15, 13, '#8a6a30', 0); P.hl(-7, -13, 15, '#e8c870'); P.vl(-7, -13, 13, '#d8a850'); P.hl(-7, -1, 15, '#3a2810'); P.line(-6, -12, 6, -2, '#5a4220'); P.line(6, -12, -6, -2, '#5a4220'); for (const [x, y] of [[-5, -11], [5, -11], [-5, -3], [5, -3]]) P.px(x, y, '#f0d890'); P.px(0, -7, '#4a3418'); });
  Sm('scrap', 18, 10, 1, 0, P => { gs(P, 7, 1.5, .25); for (const [x, y, r, c] of [[-5, -2, 3, '#8a6a30'], [3, -3, 2.4, '#6a5a38'], [7, -1, 1.6, '#b88a38']]) { P.ell(x, y, r, r * .8, c); } P.px(-6, -4, '#f0d890'); P.hl(-2, -1, 5, '#4a4a52'); P.px(1, -5, '#c8cad4'); });
  Sm('bolts', 12, 8, 1, 0, P => { gs(P, 4, 1, .2); for (const [x, y] of [[-3, -2], [1, -3], [4, -1]]) { P.rect(x, y, 3, 2, '#aeb0ba'); P.px(x, y, '#fff'); P.px(x + 2, y + 1, '#5a5c66'); } });
  W('gauge', 16, 20, 4, 3, (P, f) => { P.ell(0, -10, 8, 8, '#d8a850'); P.ell(0, -10, 6.4, 6.4, '#f4ecd0'); for (let a = -150; a <= -30; a += 20) { const t = a * PI / 180; P.px(cos(t) * 5, -10 + sin(t) * 5, '#2a1c0c'); } const t = (-140 + [0, 30, 60, 30][f] * 1.2 + (f === 2 ? 20 : 0)) * PI / 180; P.line(0, -10, cos(t) * 5, -10 + sin(t) * 5, '#c83a3a'); P.px(0, -10, '#2a1c0c'); P.px(-3, -15, '#fff'); P.outline(); }, { ay: 17 });
  W('gear_wall', 24, 24, 8, 3, (P, f) => { cog(P, 0, -11, 10, 9, f * TAU / 8 / 9, '#9a7430', '#3a2a18'); P.ell(0, -11, 2, 2, '#c8a048'); P.outline(); }, { ay: 21 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, cactus, flameLight, leafVine, spike } = A;
/* big mushroom: stem + cap */
function bigShroom(P, f, o) { const sc = o.sc || 1; gs(P, o.cw * .6, 3, .35); const sw = o.sw || 3; P.cyl(-sw, -o.sh, sw * 2 + 1, o.sh + 1, o.stem || '#e8dcc8'); P.cap(-sw, 0, -sw - 2, 1, 1, o.stem || '#e8dcc8'); P.cap(sw, 0, sw + 2, 1, 1, o.stem || '#e8dcc8'); const rp = RP(o.cap), cy = -o.sh - 1; P.fill(-o.cw - 1, cy - o.ch - 1, o.cw + 1, cy + 3, (x, y) => { const nx = x / o.cw, ny = (y - cy) / o.ch, q = nx * nx + ny * ny; if (y > cy + 2 - (abs(nx) * 2.5 | 0) * 0 && ny > .25) return null; if (q > 1) return null; return lit(nx, ny, sqrt(1 - q)); }, rp, .12); P.hl(-o.cw + 1, cy + 1, o.cw * 2 - 1, rp[0]); for (let x = -o.cw + 2; x < o.cw - 1; x += 3) P.px(x, cy + 2, rp[1]); if (o.spots) for (const [x, y, r] of o.spots) { P.ell(x, cy + y, r, r * .7, o.spot || '#fff4e0'); } }
{ const S = dd('mushroom', 'solid'), M = dd('mushroom', 'med'), O = dd('mushroom', 'open'), Sm = dd('mushroom', 'small'), W = dd('mushroom', 'wall'); DECO.mushroom.hazardName = 'spore pool';
  S('giant_red', 40, 44, 1, 0, P => bigShroom(P, 0, { cw: 18, ch: 12, sh: 24, sw: 4, cap: '#c8344a', spots: [[-8, -6, 3], [2, -9, 3.4], [9, -4, 2.6], [-2, -3, 2], [13, -2, 1.6]] }));
  S('giant_blue', 36, 46, 1, 0, P => bigShroom(P, 0, { cw: 15, ch: 11, sh: 28, sw: 3, cap: '#4a6ae0', stem: '#d8e0f0', spot: '#a8fff0', spots: [[-6, -5, 2.6], [4, -8, 3], [8, -3, 2]] }));
  S('giant_purple', 34, 38, 4, 3, (P, f) => { P.glow(0, -30, 14, '#d060ff', .1 + (f & 1) * .04); bigShroom(P, f, { cw: 14, ch: 9, sh: 22, sw: 3, cap: '#9a44c8', stem: '#e8d8f0', spot: '#ffd0f8', spots: [[-6, -4, 2.2], [5, -6, 2.6], [9, -2, 1.6]] }); });
  M('cluster_glow', 30, 20, 4, 3, (P, f) => { P.glow(0, -8, 12, '#40f0d0', .18 + (f & 1) * .06); P.glow(5, -8, 7, '#a060ff', .12); gs(P, 11, 2, .3); const m = (x, h, w, c) => { P.cyl(x - 1, -h, 3, h, '#d8e8e0'); P.ell(x, -h - 1, w, w * .62, c); P.px(x - 1, -h - 2, '#e8fff8'); }; m(-8, 6, 4, '#26b098'); m(-2, 11, 5, '#8a50d0'); m(5, 7, 4, '#26b098'); m(10, 4, 3, '#d8508a'); m(-12, 3, 2.4, '#8a50d0'); P.outline(); });
  M('log_shroom', 34, 18, 1, 0, P => { gs(P, 13, 3); const rp = RP('#5a4234'); P.fill(-14, -11, 12, 0, (x, y) => { const ny = (y + 5.5) / 5.5; return abs(ny) > 1 ? null : lit(0, ny * 1.1, .6); }, rp, .1); P.ell(13, -5, 3, 5.4, '#7a5a40'); P.px(13, -5, '#4a3624'); for (const [x, y, w, c] of [[-8, -12, 4, '#d8508a'], [-1, -12, 5, '#e8d0f0'], [5, -11, 3, '#d8508a']]) { P.ell(x, y, w, 2, c); P.px(x - 1, y - 1, '#fff'); } });
  M('stalk_tall', 14, 36, 1, 0, P => { gs(P, 5, 2); P.cyl(-2, -26, 5, 27, '#e8d8f0'); for (const y of [-20, -12, -5]) P.hl(-2, y, 5, '#b8a0c8'); P.ell(0, -28, 6, 3, '#7a4aa8'); P.ell(0, -30, 4, 2.2, '#a870d8'); P.px(-2, -31, '#e8d0ff'); for (let x = -5; x <= 5; x += 2) P.px(x, -26, '#4a2a68'); });
  O('spore_cloud', 24, 26, 4, 3, (P, f) => { P.done = true; gs(P, 6, 2, .2); P.cyl(-1, -6, 3, 6, '#d8e8e0'); P.ell(0, -7, 4, 2.4, '#d8508a'); P.outline(); for (let i = 0; i < 8; i++) { const q = (f + i) % 4, x = round(sin(i * 1.9 + q * .6) * (3 + q * 1.5)), y = -9 - q * 3 - (i % 3), c = i % 2 ? '#80fff0' : '#ffb0e8'; P.px(x, y, q < 3 ? c : mix(c, '#000', .4)); if (q === 1) P.px(x + 1, y, mix(c, '#000', .3)); } }, { ay: 22 });
  O('puffballs', 22, 14, 1, 0, P => { gs(P, 9, 2, .3); for (const [x, r, c] of [[-6, 3, '#e8dcc8'], [0, 4.4, '#f0e8d8'], [7, 3.2, '#d8c8b0']]) { P.ell(x, -r + 0.5, r, r * .9, c); P.px(x - 1, round(-r * 1.3), '#fff'); P.px(x + 1, round(-r * .4), '#a89878'); } });
  Sm('shroom_tiny', 14, 10, 1, 0, P => { gs(P, 4, 1, .2); for (const [x, h, c] of [[-3, 3, '#d8508a'], [1, 4, '#60e0d0'], [4, 2, '#d8508a']]) { P.vl(x, -h, h, '#e8e0d0'); P.ell(x, -h - 1, 2, 1.4, c); P.px(x - 1, -h - 2, '#fff'); } });
  Sm('spore_dots', 18, 8, 4, 4, (P, f) => { P.done = true; for (let i = 0; i < 6; i++) { const x = -7 + floor(H(i, 1, 4) * 15), y = -5 + floor(H(i, 2, 4) * 5), on = (f + i) % 4; P.px(x, y, on === 0 ? '#ffffff' : on === 1 ? '#80fff0' : on === 2 ? '#40b8a8' : '#1a5a58'); } }, { ay: 6, nol: 1 });
  W('shelf_fungus', 22, 18, 1, 0, P => { for (const [x, y, w, c] of [[-8, -12, 9, '#d8508a'], [-2, -5, 8, '#e8a0d0'], [4, -14, 7, '#9a44c8']]) { for (let i = 0; i < w; i++) { const h = i < 1 || i > w - 2 ? 1 : 2; for (let j = 0; j < h; j++) P.px(x + i, y + j, j === 0 ? mix(c, '#fff', .35) : c); P.px(x + i, y + h, mix(c, '#000', .55)); } } }, { ay: 14 });
  W('glow_lamp', 16, 24, 4, 4, (P, f) => { P.glow(0, -12, 10, '#40f0d0', .3 + (f & 1) * .08); P.cyl(-1, -8, 3, 8, '#d8e8e0'); P.ell(0, -12, 5, 4.4, '#26d8b8'); P.ell(-1, -14, 2, 1.6, '#c8fff0'); P.outline(); P.px(3, -10 + (f & 1), '#fff'); }, { ay: 20 });
}
/* ============ AUTUMN ============ */
{ const S = dd('autumn', 'solid'), M = dd('autumn', 'med'), O = dd('autumn', 'open'), Sm = dd('autumn', 'small'), W = dd('autumn', 'wall'); DECO.autumn.hazardName = 'leaf pond';
  const maple = (P, cols, tr) => { gs(P, 13, 3.5); trunk(P, 0, 20, 6, tr || '#5a4030'); P.cap(0, -14, -9, -23, 1.3, '#4a3426'); P.cap(0, -16, 9, -24, 1.3, '#4a3426'); canopy(P, cols, [[-13, -26, 8, 7, 0], [13, -27, 8, 7, 0], [0, -24, 10, 7, 0], [-9, -35, 10, 8, 1], [10, -35, 10, 8, 1], [0, -42, 12, 9, 1], [-6, -44, 8, 6, 2], [6, -40, 6, 4, 2], [-12, -40, 5, 4, 2]], 6); for (let i = 0; i < 8; i++) P.px(-14 + floor(H(i, 1, 4) * 28), -20 + floor(H(i, 2, 4) * 18), cols[2]); };
  S('maple', 40, 52, 1, 0, P => maple(P, ['#8a2a14', '#c8481c', '#f08a2c']));
  S('birch_gold', 30, 50, 1, 0, P => { gs(P, 9, 3); P.cyl(-2, -26, 5, 27, '#e8e0d0'); for (const y of [-6, -12, -18, -23]) { P.hl(-2, y, 3, '#3a3228'); P.px(1, y - 1, '#3a3228'); } P.cap(-3, -1, -5, 1, 1, '#e8e0d0'); canopy(P, ['#c89a1c', '#e8c030', '#f8e870'], [[-6, -30, 7, 8, 0], [7, -32, 7, 8, 0], [0, -38, 9, 10, 1], [-4, -46, 6, 5, 2], [5, -44, 5, 4, 2]], 9); });
  S('oak_red', 38, 48, 1, 0, P => maple(P, ['#6a1c14', '#a83420', '#d85a28'], '#4a3028'));
  M('pumpkin_patch', 30, 16, 1, 0, P => { gs(P, 12, 2.5); P.vl(-6, -3, 3, '#4a7a2a'); P.cap(-10, -2, 12, -1, .6, '#4a7a2a'); for (const [x, r] of [[-8, 5], [2, 6.4], [10, 4.4]]) { P.ell(x, -r * .8, r, r * .85, '#e87a1c'); for (const k of [-.5, 0, .5]) P.vl(round(x + k * r), round(-r * 1.4), round(r * 1.2), '#b8501c'); P.vl(x, round(-r * 1.8), 2, '#4a6a2a'); P.px(round(x - r * .4), round(-r * 1.1), '#ffc070'); } for (const x of [-4, 6]) P.px(x, -4, '#3a6a24'); });
  M('bench_park', 28, 20, 1, 0, P => { gs(P, 11, 2.5); for (const x of [-10, 9]) { P.cyl(x - 1, -8, 3, 9, '#3a3a44'); } wood(P, -12, -9, 25, 3, '#8a5a30', 4, false); P.hl(-12, -9, 25, '#b88a52'); wood(P, -12, -16, 25, 4, '#8a5a30', 5, false); P.hl(-12, -16, 25, '#b88a52'); for (const x of [-10, 9]) P.cyl(x - 1, -16, 3, 8, '#3a3a44'); P.hl(-12, -13, 25, '#5a3a1c'); P.px(2, -11, '#c8481c'); P.px(-5, -10, '#e8a020'); });
  M('woodpile', 28, 20, 1, 0, P => { gs(P, 11, 2.5); for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) { const x = -10 + i * 4 + r * 2, y = -3 - r * 5; P.ell(x, y, 2.6, 2.6, '#6a4a2c'); P.ell(x, y, 1.8, 1.8, '#c8a068'); P.px(x, y, '#8a6a42'); } P.hl(-11, -1, 23, '#3a2818'); });
  M('scarecrow', 22, 36, 1, 0, P => { gs(P, 7, 2); P.cyl(-1, -30, 3, 31, '#6a4a2c'); P.cap(-10, -22, 10, -22, .9, '#6a4a2c'); P.rect(-4, -26, 9, 10, '#8a4a2a'); P.hl(-4, -26, 9, '#c8783a'); P.rect(-3, -17, 7, 2, '#8a4a2a'); P.ell(0, -31, 3.6, 3.6, '#e87a1c'); P.px(-1, -31, '#1a1008'); P.px(2, -31, '#1a1008'); P.hl(-1, -29, 3, '#1a1008'); P.hl(-5, -35, 11, '#4a3a2a'); P.rect(-3, -39, 7, 4, '#4a3a2a'); for (const x of [-12, -9, 9, 12]) { P.vl(x, -22, 3, '#d4a04a'); } });
  O('leaf_fall', 24, 36, 4, 3, (P, f) => { P.done = true; for (let i = 0; i < 6; i++) { const t = (f + i * .7) % 4, x = round(sin(i * 2.3 + t * .9) * 8), y = -34 + t * 8 + i % 3 * 2, c = ['#c8481c', '#f08a2c', '#e8c030', '#8a2a14'][i % 4]; P.px(x, y, c); P.px(x + 1, y + 1, mix(c, '#000', .3)); P.px(x - 1, y, mix(c, '#fff', .2)); } }, { ay: 30, nol: 1 });
  O('stump_acorn', 20, 16, 1, 0, P => { gs(P, 7, 2); const rp = RP('#5a4030'); P.fill(-6, -10, 6, 1, (x, y) => (y > 0 || y < -9 || abs(x) > 6 ? null : lit(x / 6, .3, .5)), rp, .1); P.cap(-6, 0, -8, 1, 1, rp); P.cap(6, 0, 8, 1, 1, rp); P.ell(0, -9, 6, 2.6, '#8a6a46'); P.ell(0, -9, 3.6, 1.5, '#6e5236'); for (const [x, y] of [[-4, -3], [3, -2]]) { P.ell(x, y, 1.6, 1.8, '#a86a2c'); P.px(x, y - 2, '#5a3a1c'); } });
  Sm('leaf_pile', 20, 9, 1, 0, P => { P.done = true; for (let i = 0; i < 26; i++) { const x = -8 + floor(H(i, 1, 3) * 16), y = -6 + floor(H(i, 2, 3) * 8), c = ['#a83a1c', '#c8661c', '#e8a02c', '#8a2a14', '#e8c850'][i % 5]; if ((x * x) / 80 + (y + 2) * (y + 2) / 18 > 1) continue; P.px(x, y, c); P.px(x + 1, y, mix(c, '#000', .35)); P.px(x, y - 1, mix(c, '#fff', .2)); } }, { ay: 7, nol: 1 });
  Sm('acorns', 12, 8, 1, 0, P => { gs(P, 4, 1, .2); for (const [x, y] of [[-3, -2], [1, -3], [4, -1]]) { P.ell(x, y, 1.5, 1.8, '#a86a2c'); P.hl(x - 1, y - 2, 3, '#5a3a1c'); P.px(x, y - 3, '#3a2410'); } });
  W('ivy_red', 18, 26, 1, 0, P => { P.done = true; for (const [x, l] of [[-5, 20], [0, 26], [5, 16]]) for (let i = 0; i < l; i++) { const o = round(sin(i * .5 + x) * 1.2), c = ['#a83a1c', '#c8661c', '#e8a02c'][(i + x + 9) % 3]; P.px(x + o, -l + i, '#5a2a14'); if (i % 3 === 0) { P.px(x + o + 1, -l + i, c); P.px(x + o + 2, -l + i + 1, mix(c, '#fff', .2)); P.px(x + o - 1, -l + i + 1, mix(c, '#000', .2)); } } }, { ay: 24, nol: 1 });
  W('lantern_hang', 16, 28, 4, 4, (P, f) => { litglow(P, 0, -12, 9, f, '#ffb040'); P.vl(0, -26, 8, '#3a3a44'); P.box(-4, -19, 9, 11, '#6a3a1c', 1); P.rect(-3, -17, 7, 7, ['#ffc858', '#ffe080', '#ffc858', '#ffb040'][f]); P.hl(-4, -20, 9, '#e8a050'); P.hl(-4, -8, 9, '#3a2010'); P.px(0, -13, '#fff'); }, { ay: 26 });
}
/* ============ SANDRUIN ============ */
{ const S = dd('sandruin', 'solid'), M = dd('sandruin', 'med'), O = dd('sandruin', 'open'), Sm = dd('sandruin', 'small'), W = dd('sandruin', 'wall'); DECO.sandruin.hazardName = 'tar pit';
  const sp = '#c8a468';
  S('pillar', 20, 44, 1, 0, P => { gs(P, 8, 2.5); pillarShaft(P, -4, -32, 9, 32, sp); capital(P, -6, -36, 13, '#d8b878'); capital(P, -6, -3, 13, '#d8b878'); for (const y of [-26, -18, -10]) { P.px(-1, y, '#3a6a8a'); P.px(0, y, '#3a6a8a'); P.px(1, y + 1, '#3a6a8a'); } P.hl(-6, -33, 13, '#3a6a8a'); });
  S('pillar_broken', 22, 34, 1, 0, P => { gs(P, 9, 2.5); pillarShaft(P, -4, -20, 9, 20, sp); capital(P, -6, -3, 13, '#d8b878'); const rp = RP(sp); for (let i = -4; i <= 4; i++) { const hh = 20 + [3, 1, 4, 0, 2, 5, 1, 3, 2][i + 4]; for (let j = 20; j < hh; j++) P.px(i, -j, rp[i < -2 ? 3 : i > 2 ? 1 : 2]); P.px(i, -hh, rp[i < 0 ? 4 : 3]); } rock(P, 9, 1, 3, 3, sp, 3); rock(P, -9, 1, 2, 2, sp, 4); P.px(-1, -12, '#3a6a8a'); P.px(0, -12, '#3a6a8a'); });
  S('sphinx', 46, 34, 1, 0, P => { gs(P, 18, 3.5); const c = '#d0b070'; P.fill(-20, -16, 20, 1, (x, y) => { if (y > 0 || y < -14) return null; const t = (y + 14) / 14; if (x < -20 + (1 - t) * 4 || x > 18) return null; return lit(x / 20, t * .5 - .3, .5) - (y > -2 ? .25 : 0); }, c, .15); P.box(-6, -21, 16, 14, '#d0b070', 1); P.hl(-6, -21, 16, '#f0d898'); P.box(-3, -33, 12, 13, '#d8b878', 2); P.rect(-1, -28, 2, 2, '#2a1c0c'); P.rect(4, -28, 2, 2, '#2a1c0c'); P.hl(1, -25, 3, '#8a6a30'); P.poly([-5, -33, -3, -30, -3, -24, -6, -26], '#d8b448'); P.poly([10, -33, 8, -30, 8, -24, 11, -26], '#a88428'); P.hl(-4, -34, 12, '#d8b448'); P.hl(-3, -31, 10, '#a88428'); P.vl(3, -23, 5, '#8a6a30'); for (const x of [-16, 14]) { P.rect(x, -3, 6, 3, '#c0a060'); } P.px(-10, -14, '#8a6a30'); P.px(8, -12, '#8a6a30'); });
  M('obelisk_hiero', 16, 40, 1, 0, P => { gs(P, 6, 2.5); P.box(-5, -4, 11, 5, '#a8884a', 0); P.hl(-5, -4, 11, '#d8b878'); P.fill(-6, -38, 6, -3, (x, y) => { const t = (y + 38) / 34; if (t < 0) return null; const w = 2.6 + t * 2.4; return abs(x) > w ? null : (x < -.5 ? .5 : x < 1.5 ? .1 : -.35); }, '#c8a468'); P.poly([-3, -36, 0, -42, 3, -36], '#d8b878'); for (const [y, k] of [[-31, 0], [-25, 1], [-19, 2], [-13, 0], [-8, 1]]) { P.px(-1, y, '#3a6a8a'); P.px(1, y, '#3a6a8a'); if (k === 0) P.px(0, y + 1, '#3a6a8a'); if (k === 1) P.hl(-1, y + 1, 3, '#3a6a8a'); if (k === 2) { P.px(-1, y + 1, '#3a6a8a'); P.px(1, y + 1, '#3a6a8a'); } } });
  M('arch_broken', 36, 40, 1, 0, P => { gs(P, 14, 3); for (const x of [-12, 8]) { pillarShaft(P, x, -26, 6, 26, sp); capital(P, x - 2, -3, 10, '#d8b878'); } P.fill(-14, -34, 6, -26, (x, y) => (abs(x + 4) > 10 || y > -26 || (x > 1 && y > -30) ? null : lit((x + 4) / 10, -.4, .5)), '#d8b878', .1); P.hl(-14, -26, 12, '#8a6a30'); for (let i = 0; i < 4; i++) P.px(-12 + i * 3, -30, '#3a6a8a'); rock(P, 14, 1, 3, 4, sp, 2); });
  M('urn', 16, 22, 1, 0, P => { gs(P, 5, 2); P.fill(-6, -20, 6, 1, (x, y) => { const t = (-y) / 18; if (t < 0 || t > 1.05 || y > 0) return null; const w = 4.4 * sin(min(1, t) * 2.8 + .3) + 1 - (t > .85 ? (t - .85) * 7 : 0); const nx = x / max(.5, w); return abs(nx) > 1 ? null : lit(nx, 0, .6) + (floor(-y) % 6 === 0 ? -.2 : 0); }, '#b8683a', .1); P.hl(-3, -10, 7, '#3a6a8a'); P.px(-3, -14, '#e8a070'); P.hl(-3, -9, 7, '#d8b448'); P.hl(-2, -19, 5, '#5a2a14'); });
  M('scarab_statue', 22, 22, 1, 0, P => { gs(P, 8, 2.5); P.box(-8, -5, 17, 5, '#a8884a', 0); P.hl(-8, -5, 17, '#d8b878'); P.ell(0, -12, 7, 6, '#3a6a8a'); P.ell(0, -12, 6, 5, '#4a8aa8'); P.vl(0, -17, 10, '#1a3a4a'); P.ell(0, -19, 3, 2.4, '#3a6a8a'); P.px(-1, -20, '#d8b448'); P.px(1, -20, '#d8b448'); P.px(-3, -14, '#a0d0e8'); for (const x of [-6, 6]) { P.cap(x, -9, x * 1.4, -4, .6, '#3a6a8a'); } });
  O('brazier', 22, 30, 4, 6, (P, f) => { litglow(P, 0, -17, 11, f); gs(P, 7, 2); P.cap(-5, 0, -2, -7, .9, '#8a6a30'); P.cap(5, 0, 2, -7, .9, '#8a6a30'); P.cap(0, 0, 0, -7, .9, '#8a6a30'); P.fill(-7, -14, 7, -6, (x, y) => { const nx = x / 7, ny = (y + 10) / 4; const q = nx * nx * .85 + (y > -10 ? ny * ny * .9 : 0); return y < -14 || q > 1 ? null : lit(nx, .3, .7); }, '#c8a048'); P.hl(-7, -14, 14, '#f0d890'); P.hl(-6, -13, 12, '#16100c'); P.hl(-5, -9, 10, '#3a6a8a'); P.outline(); P.hl(-5, -14, 10, '#8a2a0c'); flame(P, 0, -15, 9, f, 4); ember(P, f, 0, -18, 3, 8); }, { ay: 26 });
  O('sand_pile', 24, 12, 1, 0, P => { gs(P, 10, 2, .2); lump(P, -4, -3, 9, 5, '#d8bc7c', 3, .3); lump(P, 7, -2, 6, 3.4, '#c8a468', 4, .3); P.px(-8, -6, '#f0dca0'); P.px(2, -7, '#f0dca0'); });
  Sm('bones', 20, 10, 1, 0, P => { gs(P, 8, 2); bone(P, -7, -1, 6, -3); bone(P, -4, -5, 7, 0); skull(P, 6, -6); });
  Sm('glyph_slab', 18, 8, 1, 0, P => { gs(P, 7, 1.5, .2); P.box(-7, -4, 14, 4, '#c8a468', 0); P.hl(-7, -4, 14, '#f0d898'); for (let i = 0; i < 4; i++) { P.px(-5 + i * 3, -2, '#3a6a8a'); P.px(-4 + i * 3, -3, '#3a6a8a'); } });
  W('hieroglyph_panel', 22, 26, 1, 0, P => { P.rect(-9, -24, 19, 22, '#a8884a'); P.hl(-9, -24, 19, '#e8cc88'); P.vl(-9, -24, 22, '#d8b878'); P.vl(9, -24, 22, '#6a5028'); P.hl(-9, -3, 19, '#6a5028'); P.rect(-7, -22, 15, 18, '#c8a468'); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = -6 + c * 4, y = -21 + r * 4, t = floor(H(r, c, 7) * 4); P.px(x + 1, y, '#3a6a8a'); P.px(x + 1, y + 1, '#3a6a8a'); P.px(x + 1, y + 2, '#3a6a8a'); if (t === 0) P.px(x, y + 1, '#3a6a8a'); if (t === 1) { P.px(x, y, '#3a6a8a'); P.px(x + 2, y, '#3a6a8a'); } if (t === 2) P.px(x + 2, y + 2, '#3a6a8a'); if (t === 3) P.hl(x, y + 2, 3, '#3a6a8a'); } }, { ay: 24 });
  W('torch_sand', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -14, 10, f); P.rect(-1, -10, 3, 9, '#8a6a30'); P.vl(-1, -10, 9, '#d8b878'); P.vl(1, -10, 9, '#5a4020'); metal(P, -2, -4, 5, 2, '#a88838'); metal(P, -2, -11, 5, 2, '#a88838'); P.outline(); flame(P, 0, -12, 8, f, 3); P.px(0, -13, '#fff0a0'); }, { ay: 24 });
}
/* ============ BOG ============ */
{ const S = dd('bog', 'solid'), M = dd('bog', 'med'), O = dd('bog', 'open'), Sm = dd('bog', 'small'), W = dd('bog', 'wall'); DECO.bog.hazardName = 'peat water';
  S('deadtree', 30, 46, 1, 0, P => { gs(P, 9, 3); const rp = '#3a3426', rd = RP('#2e2a1e'); P.cyl(-3, -26, 6, 27, rp); P.cap(-3, -1, -6, 1, 1, rp); P.cap(3, -1, 6, 1, 1, rp); P.cap(0, -22, -10, -34, 1.1, rd); P.cap(0, -24, 9, -38, 1.1, rd); P.cap(0, -26, 0, -43, 1, rd); P.cap(-6, -29, -12, -29, .7, rd); P.cap(6, -32, 12, -30, .7, rd); P.cap(-10, -34, -13, -39, .6, rd); for (const [x, y] of [[-1, -14], [1, -8], [-2, -20]]) { P.px(x, y, '#5a7a2a'); P.px(x + 1, y, '#3a5a1c'); } });
  S('twisted_willow', 40, 48, 1, 0, P => { gs(P, 13, 3.5); const rp = RP('#4a4030'); P.cap(0, 0, -2, -10, 2.4, rp); P.cap(-2, -10, 2, -22, 2, rp); P.cap(0, -2, -9, 1, 1.4, rp); P.cap(2, -1, 10, 1, 1.4, rp); canopy(P, ['#2a3a1c', '#3e5a28', '#5a7a38'], [[-8, -28, 8, 6, 0], [9, -28, 8, 6, 0], [0, -32, 10, 7, 1], [-4, -38, 7, 5, 1], [5, -38, 6, 4, 2]], 5); for (let x = -16; x <= 16; x += 2) { const l = 8 + floor(H(x + 20, 1, 3) * 14); for (let j = 0; j < l; j++) P.px(x + round(sin(j * .3 + x) * .8), -26 + j, j > l - 3 ? '#8aaa5a' : j % 3 ? '#4a6a30' : '#5a7a38'); } });
  S('brambles', 30, 22, 1, 0, P => { gs(P, 11, 2.5); for (let i = 0; i < 9; i++) { const x = -10 + i * 2.4, h = 10 + floor(H(i, 1, 5) * 10); for (let j = 0; j < h; j++) { const o = round(sin(j * .5 + i) * 2.2); P.px(x + o, -j, j % 4 === 0 ? '#5a4a30' : '#3a3220'); if (j % 5 === 2) { P.px(x + o + 1, -j, '#d8d0b8'); } } } canopy(P, ['#1c2410', '#2e3c1c', '#46602a'], [[-6, -14, 6, 4, 1], [4, -12, 6, 4, 1], [0, -17, 5, 3, 2]], 8); for (const [x, y] of [[-4, -9], [5, -7], [0, -13]]) { P.px(x, y, '#7a1c3a'); P.px(x + 1, y, '#4a0c22'); } });
  M('reeds_dead', 26, 28, 1, 0, P => { gs(P, 9, 2, .3); for (let i = -4; i <= 4; i++) { const h = 14 + floor(H(i + 9, 1, 6) * 12), lean = i * .3; for (let j = 0; j < h; j++) P.px(round(i * 2 + lean * j * .3), -j, j > h - 6 && abs(i) % 2 ? '#8a6a3a' : j < 4 ? '#4a4a28' : '#a89858'); if (abs(i) % 2) P.rect(round(i * 2 + lean * h * .3) - 1, -h, 2, 5, '#5a3a1c'); } });
  M('peat_mound', 28, 14, 1, 0, P => { gs(P, 11, 2.5); lump(P, -4, -4, 11, 5.5, '#3a2e20', 2, .5); lump(P, 8, -3, 6, 4, '#2e241a', 3, .5); for (let i = 0; i < 6; i++) { const x = -10 + floor(H(i, 1, 3) * 20), y = -8 + floor(H(i, 2, 3) * 6); P.px(x, y, i % 2 ? '#5a7a2a' : '#6a5a3a'); } P.px(-6, -9, '#7a9a3a'); P.px(3, -8, '#7a9a3a'); });
  M('cauldron', 26, 28, 4, 5, (P, f) => { litglow(P, 0, -6, 10, f, '#80ff60'); gs(P, 10, 3); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; rock(P, round(cos(t) * 8), round(sin(t) * 3) + 1, 2, 2, '#5a5a62', i); } P.cap(-5, 0, -3, -4, .8, '#3a2418'); P.cap(5, 0, 3, -4, .8, '#3a2418'); P.fill(-9, -16, 9, -3, (x, y) => { const nx = x / 9, ny = (y + 9) / 7; const q = nx * nx * .8 + ny * ny * .8; return q > 1 ? null : lit(nx, ny, sqrt(1 - q)); }, '#2e2e38', .1); P.ell(0, -15, 8, 2.4, '#3a3a46'); P.ell(0, -15, 6.5, 1.8, ['#60e040', '#80f060', '#60e040', '#48c030'][f]); P.hl(-9, -9, 3, '#6a6a76'); P.outline(); for (let i = 0; i < 3; i++) { const q = (f + i * 1.3) % 4; P.px(round(sin(i * 2) * 4), -17 - q * 2.5, q < 2 ? '#a0ff80' : '#60c040'); } }, { ay: 24 });
  O('wisp', 20, 26, 4, 4, (P, f) => { P.done = true; const t = f * 1.57, x = round(sin(t) * 3), y = -14 - round(cos(t) * 2); P.glow(x, y, 8, '#80ff60', .35); P.glow(x, y, 4, '#d8ffc0', .5); P.px(x, y, '#ffffff'); P.px(x - 1, y, '#c8ffa8'); P.px(x + 1, y, '#c8ffa8'); P.px(x, y - 1, '#c8ffa8'); P.px(x, y + 1, '#80e060'); for (let i = 1; i < 4; i++) P.px(x - i * 2 * (f % 2 ? 1 : -1), y + i + 2, i === 1 ? '#a0f080' : '#50a030'); }, { ay: 20, nol: 1 });
  O('skeleton', 28, 14, 1, 0, P => { gs(P, 11, 2); bone(P, -9, -1, 8, -2); bone(P, -6, -5, 6, -1); skull(P, -12, -7); for (let i = 0; i < 4; i++) bone(P, -4 + i * 3, -4, -3 + i * 3, 0); for (const x of [-10, 5, 9]) P.px(x, 0, '#3a2e20'); });
  Sm('moss_clump', 16, 10, 1, 0, P => { gs(P, 6, 1.5, .25); lump(P, -3, -3, 6, 3.4, '#4a6a2a', 1, .5); lump(P, 4, -3, 4, 2.6, '#5a7a30', 2, .5); P.px(-4, -6, '#8aaa4a'); P.px(3, -5, '#8aaa4a'); });
  Sm('mushrooms_bog', 16, 10, 1, 0, P => { gs(P, 5, 1.5, .25); for (const [x, h, c] of [[-4, 4, '#b8a868'], [0, 6, '#8a7a4a'], [4, 3, '#b8a868']]) { P.vl(x, -h, h, '#d8d0b8'); P.ell(x, -h - 1, 2.4, 1.6, c); P.px(x - 1, -h - 2, '#f0e8c0'); } });
  W('moss_hang', 18, 24, 1, 0, P => { P.done = true; for (let x = -8; x <= 8; x++) { const l = 5 + floor(H(x + 12, 1, 6) * 14); for (let j = 0; j < l; j++) P.px(x, -24 + j, j > l - 3 ? '#9aba6a' : j % 4 === 1 ? '#5a7a38' : '#6a8a40'); } for (let x = -8; x <= 8; x++) P.px(x, -25, '#2a3a1c'); }, { ay: 24, nol: 1 });
  W('torch_marsh', 18, 28, 4, 6, (P, f) => { litglow(P, 0, -13, 10, f, '#a0ff70'); P.rect(-1, -10, 3, 9, '#4a4028'); P.vl(-1, -10, 9, '#6a5a38'); metal(P, -2, -4, 5, 2, '#2a2a20'); metal(P, -2, -11, 5, 2, '#2a2a20'); P.outline(); const sw = [0, 1, 0, -1][f]; for (let y = 0; y < 8; y++) { const w = round(2.4 * sin(min(1, (y / 8) * .9 + .12) * PI * .95)); for (let x = -w; x <= w; x++) P.px(x + round(sw * y / 8 * 1.4), -12 - y, abs(x) > 1 || y > 6 ? '#48a020' : y > 3 ? '#a0f060' : '#e8ffc8'); } }, { ay: 24 });
}
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const { A, dd, DECO } = T._t2; const { trunk, canopy, pine, flameLight, leafVine } = A;
/* ================= TOWN GROUND TILES: SB.Tiles.ground(name, v) ================= */
const GC = {};
function gTile(name, fn) { return (v) => memo('g' + name + v, () => { const P = new Pn(16, 16); fn(P, v, sd('g' + name) + (v & 15) * 97); return pcv(P); }); }
const roadRp = RP('#9a8a70'), plazaRp = RP('#c8b898'), ringRp = RP('#5a6078'), yardRp = RP('#c0a470'), grassRp = RP('#4e8c3a');
const gGrass = (P, v, s) => { bGrass(P, grassRp, s, 36, 3, [grassRp[1], grassRp[3], mix(grassRp[4], '#c0f080', .3)]); const d = v % 12; if (d === 3 || d === 7) DL.flowers(P, grassRp, s, { a: [['#f06a8a', '#f8e070', '#ffffff'][d % 3], '#ffffff'], b: '#f8d040' }); if (d === 5) DL.patchL(P, grassRp, s, { l: '#9ad06a' }); if (d === 9) DL.pebbles(P, grassRp, s); grain(P, grassRp, s, .05); };
const gRoad = (P, v, s) => { K.cob(P, roadRp, s, [5, 5, 6], 4, 4, true, mix(roadRp[0], roadRp[1], .5), .6); const d = v % 12; if (d === 4 || d === 9) DL.crack(P, roadRp, s, {}); if (d === 6) DL.pebbles(P, roadRp, s); if (d === 2) for (let i = 0; i < 3; i++) wp(P, 2 + i * 5, 3 + (i * 7) % 10, '#6a8a42'); grain(P, roadRp, s, .07); };
const gPlaza = (P, v, s) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const bx = floor(x / 8), by = floor(y / 8), t = H(bx + (v % 3), by, s); let c = t < .3 ? mix(plazaRp[2], plazaRp[1], .3) : t > .7 ? mix(plazaRp[2], plazaRp[3], .3) : plazaRp[2]; const u = x % 8, w = y % 8; if (u === 0 || w === 0) c = mix(plazaRp[1], plazaRp[0], .4); else if (u === 1 || w === 1) c = mix(c, plazaRp[4], .25); P.px(x, y, c); } if (v % 12 === 5) DL.crack(P, plazaRp, s, {}); if (v % 12 === 8) DL.sparkle(P, plazaRp, s, { s: '#fff8e0' }); grain(P, plazaRp, s, .05); };
const gRing = (P, v, s) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const u = x % 8, w = y % 8; let c = ((floor(x / 8) + floor(y / 8)) & 1) ? ringRp[2] : mix(ringRp[2], ringRp[3], .4); if (u === 0 || w === 0) c = ringRp[0]; else if (u === 1 || w === 1) c = mix(c, ringRp[4], .25); P.px(x, y, c); } for (const [x, y] of [[4, 4], [12, 12]]) { wp(P, x, y, '#e8c860'); wp(P, x + 1, y, '#a88428'); wp(P, x, y + 1, '#a88428'); } if (v % 12 === 3) for (let i = 0; i < 16; i++) wp(P, i, 7, i % 2 ? '#e8c860' : '#a88428'); };
const gYard = (P, v, s) => { noiseBase(P, yardRp, s, 1); for (let i = 0; i < 20; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), i % 3 ? yardRp[3] : yardRp[1]); const d = v % 12; if (d === 2) for (let x = 0; x < 16; x++) if (x % 4 < 3) wp(P, x, 7, '#f0ead8'); if (d === 5) { for (const [x, y] of [[3, 4], [10, 9]]) { wp(P, x, y, yardRp[1]); wp(P, x + 1, y, yardRp[1]); wp(P, x, y + 1, yardRp[0]); wp(P, x + 1, y + 2, yardRp[1]); } } if (d === 8) DL.bones(P, yardRp, s, {}), 0; if (d === 10) { for (let i = 0; i < 4; i++) { const x = floor(H(i, 5, s) * 16), y = floor(H(i, 6, s) * 16); wp(P, x, y, '#d8c060'); wp(P, x + 1, y, '#a89038'); } } grain(P, yardRp, s, .06); };
const gFlower = (P, v, s) => { gGrass(P, 1, s); const cs = ['#f06a8a', '#f8e070', '#ffffff', '#c080e8', '#f08a3a']; for (let i = 0; i < 10; i++) { const x = 1 + floor(H(i, 1, s) * 14), y = 1 + floor(H(i, 2, s) * 14), c = cs[(i + v) % 5]; wp(P, x, y, c); wp(P, x - 1, y, mix(c, '#fff', .3)); wp(P, x + 1, y, mix(c, '#000', .2)); wp(P, x, y - 1, mix(c, '#fff', .3)); wp(P, x, y + 1, mix(c, '#000', .25)); wp(P, x, y, '#f8d040'); } };
GC.grass = gTile('grass', gGrass); GC.road = gTile('road', gRoad); GC.plaza = gTile('plaza', gPlaza); GC.plaza_ring = gTile('ring', gRing); GC.yard = gTile('yard', gYard); GC.flowerfield = gTile('ff', gFlower);
/* edge variants: kerb + grass fringe on the sides flagged in mask (N=1 E=2 S=4 W=8) */
function edged(name, base, kerb, kerbHi) {
  return (mask) => { mask &= 15; return memo('ge' + name + mask, () => { const P = new Pn(16, 16), b = base(0), g = b.getContext('2d').getImageData(0, 0, 16, 16); new Uint32Array(P.d.buffer).set(new Uint32Array(g.data.buffer)); P.d.set(new Uint32Array(g.data.buffer));
    const k = RP(kerb), gr = grassRp;
    const side = (bit, fn) => { if (mask & bit) fn(); };
    const put = (x, y, c) => P.px(x, y, c);
    const edgeBand = (px, py, depth) => { for (let d = 0; d < 5; d++) { const [x, y] = px(d); if (d < 2) put(x, y, d === 0 ? gr[d + 1 + 1] : gr[2]); } };
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let d = 99; if (mask & 1) d = min(d, y); if (mask & 4) d = min(d, 15 - y); if (mask & 2) d = min(d, 15 - x); if (mask & 8) d = min(d, x);
      if (d > 5) continue;
      const wob = floor(H(x >> 1, y >> 1, 77) * 1.6); const dd2 = d - wob;
      if (dd2 < 2) { put(x, y, bayc(x, y) ? gr[2] : gr[1]); if (H(x, y, 5) < .2) put(x, y, gr[3]); }
      else if (dd2 < 4) { const t = (dd2 === 2) ? kerbHi : kerb; put(x, y, dd2 === 2 ? k[3] : k[1]); if (dd2 === 2 && (x + y) % 5 === 0) put(x, y, k[4]); }
      else if (dd2 === 4) put(x, y, k[0]);
    }
    if ((mask & 1) && (mask & 8)) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i + j < 4) put(i, j, gr[2]);
    return pcv(P); }); };
}
const bayc = (x, y) => ((x + y) & 1);
const road_edge = edged('road', GC.road, '#7a6e5e', '#b8a888'), plaza_edge = edged('plaza', GC.plaza, '#8a7a62', '#d8c8a8'), yard_edge = edged('yard', GC.yard, '#6a4a2c', '#9a7a48');
T.ground = function (name, v) { try { v = v | 0; if (name === 'road_edge') return road_edge(v); if (name === 'plaza_edge') return plaza_edge(v); if (name === 'yard_edge') return yard_edge(v); const f = GC[name]; return f ? f(md(v, 12)) : null; } catch (e) { (T._errs = T._errs || {})['ground' + name] = String(e && e.stack || e); return null; } };
T.groundNames = ['grass', 'road', 'plaza', 'plaza_ring', 'yard', 'flowerfield', 'road_edge', 'plaza_edge', 'yard_edge'];

/* ================= TOWN OBJECTS ================= */
const S = dd('town', 'solid'), M = dd('town', 'med'), O = dd('town', 'open'), Sm = dd('town', 'small'), W = dd('town', 'wall');
DECO.town.hazardName = 'fountain pool';
/* lamps (40-48px) */
S('lamp', 14, 44, 4, 4, (P, f) => { litglow(P, 0, -36, 12, f, '#ffcc60'); gs(P, 5, 2); P.cyl(-1, -32, 3, 33, '#2e3038'); P.box(-4, -3, 9, 4, '#44464e', 1); P.hl(-4, -3, 9, '#7a7c86'); P.cap(0, -32, 0, -34, .8, '#2e3038'); P.box(-4, -43, 9, 10, '#2a2c34', 1); P.rect(-3, -41, 7, 7, ['#ffd878', '#fff0a0', '#ffd878', '#ffc860'][f]); P.hl(-5, -44, 11, '#5a5c66'); P.px(0, -46, '#5a5c66'); P.outline(); P.px(0, -39, '#fff'); P.hl(-4, -26, 9, '#2e3038'); }, { ay: 40 });
S('lamp_double', 30, 46, 4, 4, (P, f) => { litglow(P, -9, -34, 11, f, '#ffcc60'); litglow(P, 9, -34, 11, f + 1, '#ffcc60'); gs(P, 6, 2); P.cyl(-1, -34, 3, 35, '#2e3038'); P.box(-4, -3, 9, 4, '#44464e', 1); P.cap(0, -28, -9, -30, .7, '#2e3038'); P.cap(0, -28, 9, -30, .7, '#2e3038'); for (const [x, k] of [[-9, 0], [9, 1]]) { P.box(x - 4, -41, 9, 10, '#2a2c34', 1); P.rect(x - 3, -39, 7, 7, ['#ffd878', '#fff0a0', '#ffd878', '#ffc860'][(f + k) % 4]); P.hl(x - 5, -42, 11, '#5a5c66'); } P.outline(); }, { ay: 42 });
S('banner_pole', 18, 52, 2, 2, (P, f) => { gs(P, 5, 2); P.cyl(-1, -46, 3, 47, '#4a3220'); P.hl(-2, -47, 5, '#d8b448'); P.ell(0, -49, 2, 2, '#d8b448'); P.box(-4, -3, 9, 4, '#5a4a38', 1); const rp = RP('#a02028'); for (let y = -44; y <= -16; y++) { const t = (y + 44) / 28, sw = round(sin(t * 2.4 + f * PI) * 2.2 * t); for (let x = 1; x <= 12 - round(t * 4); x++) { let c = y < -42 ? rp[1] : x < 3 ? rp[3] : x > 9 ? rp[1] : rp[2]; if (y > -20 && (x + y) % 2 === 0 && x > 9) continue; P.px(x + sw, y, c); } } P.ell(5 + round(sin(.4 * 2.4 + f * PI) * .8), -34, 2.4, 2.4, '#f0d878'); P.outline(); }, { ay: 48 });
S('well', 32, 32, 1, 0, P => { gs(P, 12, 3); P.fill(-11, -12, 11, 1, (x, y) => { const nx = x / 11; if (abs(nx) > 1 || y > 0) return null; return lit(nx, (y + 6) / 6 * .4, .6) - (floor(y + 20) % 4 === 0 ? .2 : 0) + (((floor(x + 30) + (floor((y + 20) / 4) & 1) * 2) % 4) === 0 ? -.22 : 0); }, '#8a8478', .2); P.ell(0, -12, 11, 4, '#b8b0a0'); P.ell(0, -12, 8.5, 3, '#14202a'); P.hl(-5, -13, 5, '#3a5a78'); P.cyl(-10, -25, 3, 14, '#5a3e24'); P.cyl(8, -25, 3, 14, '#5a3e24'); P.cap(-10, -25, 10, -25, 1, '#6a4a2c'); for (let i = 0; i < 14; i++) { const x = -13 + i * 2; P.rect(x, -31 + floor(abs(x) / 3.5), 2, 5, i % 2 ? '#7a3a2a' : '#8a4a32'); } P.vl(0, -25, 9, '#a89870'); P.rect(-2, -17, 5, 4, '#7a5a34'); P.hl(-3, -17, 7, '#9a7a4c'); }, { ay: 28 });
S('statue_hero', 28, 42, 1, 0, P => { gs(P, 11, 3); P.box(-9, -6, 19, 6, '#6a6a76', 0); P.hl(-9, -6, 19, '#a8a8b4'); P.box(-7, -9, 15, 4, '#7a7a86', 0); P.hl(-7, -9, 15, '#b8b8c4'); const c = '#a8a8b8'; P.box(-4, -19, 3, 10, c, 0); P.box(1, -19, 3, 10, c, 0); P.box(-5, -28, 11, 10, c, 0); P.hl(-5, -20, 11, '#5a5a68'); P.box(-9, -27, 4, 9, c, 0); P.box(6, -27, 4, 8, '#9898a8', 0); P.box(-3, -35, 7, 8, c, 1); P.rect(-2, -32, 5, 1, '#16161c'); P.poly([-3, -35, 0, -40, 4, -35], '#c8c8d4'); P.cap(9, -30, 9, -9, .8, '#d0d2dc'); P.hl(7, -24, 5, '#d8b448'); P.px(9, -31, '#fff'); P.vl(-9, -27, 9, '#4a6a9a'); P.vl(-8, -27, 9, '#6a8aba'); P.hl(-9, -25, 5, '#d8b448'); }, { ay: 40 });
S('statue_angel', 28, 50, 1, 0, P => { gs(P, 10, 3); P.box(-9, -8, 19, 8, '#8a8a96', 0); P.hl(-9, -8, 19, '#c8c8d4'); P.box(-4, -30, 9, 22, '#e0e0ea', 0); P.ell(0, -35, 3.6, 4, '#e8e8f0'); P.px(-1, -35, '#8a8a98'); P.cap(-5, -28, -6, -16, 1.1, '#e0e0ea'); P.cap(5, -28, 6, -18, 1.1, '#d0d0dc'); P.poly([-4, -32, -12, -46, -14, -34, -9, -22, -5, -18], '#f4f4fa'); P.poly([4, -32, 12, -46, 14, -34, 9, -22, 5, -18], '#c8c8d8'); for (let i = 0; i < 4; i++) { P.line(-6 - i, -34 + i * 2, -10 - i * .6, -29 + i * 2, '#b0b0c4'); P.line(6 + i, -34 + i * 2, 10 + i * .6, -29 + i * 2, '#a0a0b8'); } P.hl(-3, -40, 7, '#f0d878'); });
S('fountain_big', 78, 62, 4, 5, (P, f) => { gs(P, 33, 6, .38); const st = '#8a8a96', wt = ['#3f6478', '#6a98ae', '#b4d4e0', '#2a4558']; P.fill(-36, -16, 36, 3, (x, y) => { const nx = x / 36, ny = (y + 6) / 10, q = nx * nx + ny * ny; return q > 1 ? null : (y < -5 ? lit(nx, -1, .3) : lit(nx, .5, .5)) - (y > 1 ? .3 : 0) + (floor(x + 60) % 8 === 0 ? -.2 : 0); }, st, .2); P.ell(0, -10, 35, 9.5, '#aaaab6'); P.ell(0, -9, 32, 7.8, '#5a8aa0'); for (let y = -17; y <= -2; y++) for (let x = -32; x <= 32; x++) { if ((x * x) / 1024 + ((y + 9) ** 2) / 60 > 1) continue; const v = sin(x * .4 + f * 1.57) * .5 + sin((y + 9) * 1.2 - f * 1.57 + x * .15) * .5; P.px(x, y, v > .75 ? wt[2] : v > .1 ? wt[1] : v > -.5 ? wt[0] : wt[3]); } P.cyl(-5, -30, 10, 22, '#9a9aa6'); P.ell(0, -22, 11, 3.6, '#aaaab6'); P.ell(0, -22, 8.6, 2.6, '#5a8aa0'); P.cyl(-3, -40, 7, 12, '#9a9aa6'); P.ell(0, -33, 7, 2.6, '#aaaab6'); P.ell(0, -33, 5, 1.8, '#7ab0c8'); P.cyl(-1, -50, 3, 10, '#9a9aa6'); P.ell(0, -51, 3, 1.4, '#aaaab6'); P.outline(); const jh = [10, 11, 10, 9][f]; for (let j = 0; j < jh; j++) P.px(0, -52 - j, j > 6 ? wt[2] : wt[1]); P.px(0, -53 - jh, '#fff'); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const t = i / 8; P.px(s * (1 + t * 6), -52 - jh + 2 + t * t * (jh + 20), (i + f) % 3 ? wt[1] : wt[2]); } for (let i = 0; i < 8; i++) { const t = i / 7; P.px(s * (4 + t * 6), -33 + t * t * 11, (i + f) % 3 ? wt[1] : wt[2]); } } for (let i = 0; i < 6; i++) { const q = (f + i) % 4; P.px(-30 + i * 12, -8 + (q & 1), q === 0 ? '#e8f4f8' : q === 2 ? wt[2] : wt[1]); } }, { ay: 56 });
/* big circular plaza decal (flat, drawn on the ground, anchor = centre) */
Sm('plaza_ring', 144, 144, 1, 0, P => { P.done = true; const R = 70; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const r = sqrt(x * x + y * y); if (r > R) continue; const a = Math.atan2(y, x); let c = null; if (r > R - 3) c = '#3a3046'; else if (r > R - 6) c = ((floor((a + PI) / TAU * 72)) & 1) ? '#e0c060' : '#a88428'; else if (r > R - 9) c = '#4a4458'; else if (r > R - 22) c = ((floor((a + PI) / TAU * 48) + floor(r / 4)) & 1) ? '#9a8a78' : '#b8a890'; else if (r > R - 25) c = '#3a3046'; else if (r > R - 28) c = '#e0c060'; else if (r > 20) c = ((floor(x / 6) + floor(y / 6)) & 1) ? '#c8b898' : '#bcac8c'; else if (r > 17) c = '#e0c060'; else if (r > 14) c = '#3a3046'; if (c === null) continue; P.px(x, y, c); } for (let i = 0; i < 8; i++) { const a = i * PI / 4; for (let r2 = 20; r2 < 42; r2++) { P.px(cos(a) * r2, sin(a) * r2, i % 2 ? '#a88428' : '#d8b448'); } } }, { ay: 72, nol: 1 });
/* seating & props */
M('bench', 30, 18, 1, 0, P => { gs(P, 12, 2.5); for (const x of [-11, 10]) P.cyl(x - 1, -9, 3, 10, '#3a3a44'); wood(P, -13, -9, 27, 3, '#8a5a30', 4, false); P.hl(-13, -9, 27, '#b88a52'); wood(P, -13, -15, 27, 3, '#8a5a30', 5, false); P.hl(-13, -15, 27, '#b88a52'); for (const x of [-11, 10]) P.cyl(x - 1, -17, 3, 8, '#3a3a44'); P.hl(-13, -12, 27, '#5a3a1c'); });
M('bench_side', 16, 28, 1, 0, P => { gs(P, 6, 3); for (const y of [-2, -20]) P.cyl(-3, y - 2, 3, 4, '#3a3a44'); P.rect(-4, -22, 7, 22, '#8a5a30'); P.vl(-4, -22, 22, '#b88a52'); P.vl(2, -22, 22, '#5a3a1c'); P.rect(-5, -26, 3, 24, '#7a4a28'); P.vl(-5, -26, 24, '#a07040'); P.hl(-4, -22, 7, '#c8a068'); });
M('barrels', 30, 20, 1, 0, P => { gs(P, 12, 3); barrel(P, -8, 1); barrel(P, 2, 2); barrel(P, 11, 3); });
M('crates', 28, 24, 1, 0, P => { gs(P, 11, 3); const cr = (x, y, w, h, c, s) => { wood(P, x, y, w, h, c, s, false); P.vl(x, y, h, '#a07a48'); P.hl(x, y, w, '#a07a48'); P.hl(x, y + h - 1, w, '#3a2616'); P.vl(x + w - 1, y, h, '#4a3220'); P.line(x + 1, y + 1, x + w - 2, y + h - 2, '#4a3220'); nail(P, x + 1, y + 1); nail(P, x + w - 2, y + h - 2); }; cr(-12, -13, 14, 14, '#7a5a34', 2); cr(3, -11, 11, 12, '#6a4c2c', 3); cr(-8, -24, 11, 11, '#86643a', 4); });
M('cart', 40, 26, 1, 0, P => { gs(P, 15, 3); P.cap(10, -8, 21, -4, .8, '#4a3220'); P.cap(10, -5, 20, -2, .7, '#5a3e24'); wood(P, -16, -14, 28, 9, '#7a5a34', 2, false); P.hl(-17, -15, 30, '#a07a48'); P.hl(-17, -5, 30, '#3a2616'); sack(P, -9, -14, 4, 5, '#a08a60', 2); sack(P, 0, -14, 4, 6, '#8a7650', 3); for (const [x, c] of [[-4, '#d83a2a'], [4, '#e8a02c'], [8, '#7ac04a']]) { P.ell(x, -16, 2.4, 2, c); P.px(x - 1, -17, '#fff4dc'); } P.ell(-1, -6, 6.5, 6.5, '#4a3220'); P.ell(-1, -6, 4.8, 4.8, '#14100c'); for (let k = 0; k < 4; k++) { const a = k * PI / 4; P.line(-1 - cos(a) * 5, -6 - sin(a) * 5, -1 + cos(a) * 5, -6 + sin(a) * 5, '#7a5a34'); } P.ell(-1, -6, 1.5, 1.5, '#9a7a4c'); });
M('signpost', 22, 32, 1, 0, P => { gs(P, 5, 2); P.cyl(-1, -26, 3, 27, '#5a3e24'); wood(P, -9, -26, 18, 7, '#7a5a34', 3, false); P.px(9, -25, 0); P.px(9, -20, 0); P.px(10, -23, '#7a5a34'); P.hl(-7, -23, 5, '#2a1a0e'); P.hl(-1, -23, 6, '#2a1a0e'); wood(P, -8, -16, 16, 6, '#6a4a2c', 5, false); P.px(-9, -15, 0); P.px(-9, -12, 0); P.px(-10, -14, '#6a4a2c'); P.hl(-5, -13, 8, '#2a1a0e'); nail(P, -7, -25); nail(P, 7, -25); });
M('noticeboard', 34, 38, 1, 0, P => { gs(P, 12, 2.5); P.cyl(-14, -30, 3, 31, '#5a3e24'); P.cyl(12, -30, 3, 31, '#5a3e24'); wood(P, -15, -33, 31, 5, '#6a4a2c', 4, false); P.hl(-15, -33, 31, '#9a7a4c'); P.rect(-12, -28, 25, 20, '#8a6a44'); P.hl(-12, -28, 25, '#b8905a'); P.vl(-12, -28, 20, '#b8905a'); for (const [x, y, w, h, c] of [[-10, -26, 8, 9, '#e8d8a8'], [0, -26, 7, 8, '#d8c898'], [8, -25, 4, 7, '#e8d8a8'], [-8, -16, 9, 7, '#d8c898'], [3, -16, 8, 7, '#e8d8a8']]) { P.rect(x, y, w, h, c); P.hl(x, y, w, '#fff8e0'); for (let l = 0; l < min(3, h / 3 | 0); l++) P.hl(x + 1, y + 2 + l * 2, w - 3, '#6a5a38'); P.px(x + (w >> 1), y, '#a02a2a'); } P.hl(-15, -7, 31, '#3a2616'); });
Sm('flowerbed_red', 36, 16, 1, 0, P => { P.done = false; gs(P, 14, 2.5, .2); wood(P, -15, -5, 31, 5, '#6a4a2c', 3, false); P.hl(-15, -5, 31, '#9a7a4c'); lump(P, 0, -7, 14, 3.4, '#4a3220', 3, .4); for (let i = 0; i < 14; i++) { const x = -12 + i * 1.9, y = -11 + (i % 3) * -1, c = ['#d83a4a', '#f06a8a', '#ffffff'][i % 3]; P.vl(round(x), y + 1, 4, '#2e8a38'); P.px(round(x), y, c); P.px(round(x) - 1, y, mix(c, '#fff', .3)); P.px(round(x) + 1, y, mix(c, '#000', .25)); P.px(round(x), y - 1, mix(c, '#fff', .3)); P.px(round(x), y, '#f8d040'); } });
Sm('flowerbed_yellow', 36, 16, 1, 0, P => { gs(P, 14, 2.5, .2); wood(P, -15, -5, 31, 5, '#6a4a2c', 4, false); P.hl(-15, -5, 31, '#9a7a4c'); lump(P, 0, -7, 14, 3.4, '#4a3220', 4, .4); for (let i = 0; i < 14; i++) { const x = -12 + i * 1.9, y = -11 + (i % 3) * -1, c = ['#f8d030', '#f8a830', '#fff0a0'][i % 3]; P.vl(round(x), y + 1, 4, '#2e8a38'); P.px(round(x), y, c); P.px(round(x) - 1, y, mix(c, '#fff', .3)); P.px(round(x) + 1, y, mix(c, '#000', .25)); P.px(round(x), y - 1, mix(c, '#fff', .3)); P.px(round(x), y, '#a86a10'); } });
Sm('flowerbed_blue', 36, 16, 1, 0, P => { gs(P, 14, 2.5, .2); wood(P, -15, -5, 31, 5, '#6a4a2c', 5, false); P.hl(-15, -5, 31, '#9a7a4c'); lump(P, 0, -7, 14, 3.4, '#4a3220', 5, .4); for (let i = 0; i < 14; i++) { const x = -12 + i * 1.9, y = -11 + (i % 3) * -1, c = ['#5a7ae8', '#a080f0', '#ffffff'][i % 3]; P.vl(round(x), y + 1, 4, '#2e8a38'); P.px(round(x), y, c); P.px(round(x) - 1, y, mix(c, '#fff', .3)); P.px(round(x) + 1, y, mix(c, '#000', .25)); P.px(round(x), y - 1, mix(c, '#fff', .3)); P.px(round(x), y, '#f8e060'); } });
M('planter', 18, 22, 1, 0, P => { gs(P, 6, 2); P.box(-6, -9, 13, 9, '#8a5a30', 0); P.hl(-6, -9, 13, '#c8a068'); P.hl(-6, -4, 13, '#5a3a1c'); lump(P, 0, -12, 6, 4, '#2e7a30', 4, .4); for (const [x, y, c] of [[-3, -14, '#f06a8a'], [2, -15, '#f8e070'], [4, -12, '#ffffff'], [-5, -11, '#c080e8']]) { P.px(x, y, c); P.px(x + 1, y, mix(c, '#000', .2)); } });
const hedge = (w) => (P) => { gs(P, w / 2, 2.5, .3); canopy(P, ['#1e5a26', '#2e7a30', '#58b044'], Array.from({ length: Math.round(w / 8) }, (_, i) => [-w / 2 + 5 + i * 8, -7 - (i % 2), 6, 6, i % 3 === 0 ? 2 : 1]), 3); for (const x of [-w / 2 + 3, w / 2 - 3]) P.px(x, -9, '#f06a8a'); P.hl(-w / 2 + 1, -1, w - 2, '#1a3a1c'); };
M('hedge_s', 18, 14, 1, 0, hedge(18)); M('hedge_l', 50, 16, 1, 0, hedge(50));
S('tree_oak', 40, 52, 1, 0, P => { gs(P, 13, 3.5); trunk(P, 0, 20, 7, '#6a4a30'); P.cap(0, -14, -9, -23, 1.4, '#5a3c28'); P.cap(0, -16, 9, -24, 1.4, '#5a3c28'); canopy(P, ['#2a6a2a', '#3e8c38', '#68b848'], [[-13, -26, 8, 7, 0], [13, -27, 8, 7, 0], [0, -24, 10, 7, 0], [-9, -35, 10, 8, 1], [10, -35, 10, 8, 1], [0, -42, 12, 9, 1], [-6, -44, 8, 6, 2], [6, -40, 6, 4, 2], [-12, -40, 5, 4, 2]], 12); });
S('tree_birch', 30, 50, 1, 0, P => { gs(P, 9, 3); P.cyl(-2, -26, 5, 27, '#e8e0d0'); for (const y of [-6, -12, -18, -23]) { P.hl(-2, y, 3, '#3a3228'); P.px(1, y - 1, '#3a3228'); } P.cap(-3, -1, -5, 1, 1, '#e8e0d0'); canopy(P, ['#4a8a30', '#6ab040', '#98d868'], [[-6, -30, 7, 8, 0], [7, -32, 7, 8, 0], [0, -38, 9, 10, 1], [-4, -46, 6, 5, 2], [5, -44, 5, 4, 2]], 14); });
S('tree_cypress', 18, 54, 1, 0, P => { gs(P, 6, 2.5); P.cyl(-1, -6, 3, 7, '#4a3524'); P.fill(-8, -52, 8, -4, (x, y) => { const t = (y + 52) / 48; if (t < 0 || t > 1.02) return null; const w = 7 * Math.sin(Math.min(1, t) * 1.5 + .1) * (t > .9 ? (1 - t) * 10 : 1) + .6; if (abs(x) > w) return null; return lit(x / 7, (t - .5) * .4, .5) - (floor(y) % 5 === 0 ? .2 : 0) + (H(floor(x), floor(y), 3) - .5) * .25; }, '#2a5a34', .2); });
S('tree_round', 26, 36, 1, 0, P => { gs(P, 8, 2.5); trunk(P, 0, 12, 4, '#6a4a30', 0); canopy(P, ['#2e7a30', '#48a040', '#78d058'], [[-5, -20, 6, 6, 0], [5, -20, 6, 6, 0], [0, -26, 8, 7, 1], [-2, -30, 5, 4, 2]], 16); for (const [x, y] of [[-4, -22], [4, -19], [0, -28]]) { P.px(x, y, '#f8f0f0'); P.px(x + 1, y, '#f0a8c0'); } });
/* market stalls: ~36w x 34h, 6 distinct */
function stallT(P, o) {
  const rp = RP(o.col); gs(P, 15, 3); P.cyl(-16, -25, 3, 26, '#5a3e24'); P.cyl(14, -25, 3, 26, '#5a3e24'); wood(P, -15, -11, 31, 11, '#6a4a2c', o.s, false); P.hl(-15, -11, 31, '#9a7a4c'); P.hl(-15, -1, 31, '#2a1a0e');
  for (let i = 0; i < 8; i++) { const x = -17 + i * 4.1, st = i % 2; P.rect(round(x), -30, 5, 7, st ? o.alt : o.col); P.hl(round(x), -30, 5, st ? mix(o.alt, '#fff', .35) : rp[4]); P.hl(round(x), -24 + (st ? 1 : 0), 5, st ? mix(o.alt, '#000', .3) : rp[1]); P.px(round(x) + 2, -22 + st, st ? o.alt : o.col); }
  P.hl(-18, -31, 36, '#3a2616'); P.hl(-18, -32, 36, '#6a4a2c'); o.wares(P);
}
S('stall_fruit', 36, 34, 1, 0, P => stallT(P, { col: '#c83a2a', alt: '#f4ecd8', s: 1, wares: P => { for (let i = 0; i < 6; i++) { const c = ['#d83a2a', '#e8a02c', '#7ac04a', '#d83a2a', '#e8d048', '#a83a8a'][i]; P.ell(-12 + i * 5, -13, 2.4, 2, c); P.px(-13 + i * 5, -14, '#fff4dc'); } for (let i = 0; i < 4; i++) P.ell(-9 + i * 6, -8, 2.2, 1.8, ['#d83a2a', '#7ac04a', '#e8a02c', '#d83a2a'][i]); } }), { ay: 33 });
S('stall_cloth', 36, 34, 1, 0, P => stallT(P, { col: '#2a5ab8', alt: '#f4ecd8', s: 2, wares: P => { for (let i = 0; i < 5; i++) { const c = ['#a82a3a', '#3a8a5a', '#d8a838', '#6a3a9a', '#2a7aa8'][i]; P.rect(-13 + i * 6, -17, 5, 6, c); P.hl(-13 + i * 6, -17, 5, mix(c, '#fff', .4)); P.vl(-13 + i * 6, -17, 6, mix(c, '#fff', .2)); P.hl(-13 + i * 6, -12, 5, mix(c, '#000', .35)); } P.cap(-8, -20, 12, -20, .5, '#6a4a2c'); for (let i = 0; i < 3; i++) P.vl(-6 + i * 8, -26, 6, ['#a82a3a', '#d8a838', '#3a8a5a'][i]); } }), { ay: 33 });
S('stall_potion', 36, 34, 1, 0, P => stallT(P, { col: '#7a3aa8', alt: '#d8c8f0', s: 3, wares: P => { for (let i = 0; i < 6; i++) { const c = ['#e8305a', '#30c8e8', '#50d850', '#e8c030', '#b050f0', '#e8305a'][i], h = 5 + (i % 3); P.rect(-13 + i * 5, -11 - h, 3, h, c); P.hl(-13 + i * 5, -11 - h, 3, mix(c, '#fff', .5)); P.px(-12 + i * 5, -12 - h, '#c8a878'); P.vl(-13 + i * 5, -11 - h + 1, h - 1, mix(c, '#fff', .25)); } P.glow(0, -16, 12, '#d0a0ff', .12); } }), { ay: 33 });
S('stall_weapon', 36, 34, 1, 0, P => stallT(P, { col: '#4a5a6a', alt: '#c8cad4', s: 4, wares: P => { for (let i = 0; i < 4; i++) { P.cap(-11 + i * 7, -12, -11 + i * 7 + (i % 2 ? 2 : -1), -24, .5, '#c8cad4'); P.px(-11 + i * 7, -25, '#fff'); P.hl(-13 + i * 7, -14, 5, '#8a6a30'); } P.ell(10, -17, 4, 4, '#aeb0ba'); P.ell(10, -17, 2.4, 2.4, '#c83a3a'); P.px(9, -19, '#fff'); } }), { ay: 33 });
S('stall_fish', 36, 34, 1, 0, P => stallT(P, { col: '#2a8a9a', alt: '#f4ecd8', s: 5, wares: P => { for (let i = 0; i < 4; i++) { const x = -11 + i * 7; P.ell(x, -14 + (i % 2), 3.4, 1.6, ['#8aa8c8', '#c8a888', '#8aa8c8', '#e8805a'][i]); P.px(x + 3, -14 + (i % 2), '#8a98a8'); P.px(x - 2, -15 + (i % 2), '#fff'); P.hl(x - 2, -13 + (i % 2), 5, '#e8e8f0'); } P.ell(-6, -9, 7, 1.6, '#9ac0d0'); P.ell(9, -9, 5, 1.6, '#9ac0d0'); P.ell(9, -10, 2, 1, '#e8805a'); } }), { ay: 33 });
S('stall_bread', 36, 34, 1, 0, P => stallT(P, { col: '#d8a838', alt: '#fff4d8', s: 6, wares: P => { for (let i = 0; i < 5; i++) { const x = -12 + i * 6; P.ell(x, -14 + (i % 2), 3, 2.2, '#c8883a'); P.hl(x - 1, -16 + (i % 2), 3, '#e8b868'); P.px(x, -14 + (i % 2), '#8a5a1c'); } for (let i = 0; i < 3; i++) P.ell(-9 + i * 7, -8, 2.6, 1.8, '#b8783a'); P.cap(10, -13, 16, -10, .8, '#d8a860'); } }), { ay: 33 });
/* training yard */
const dummyBase = (P) => { gs(P, 8, 2.5); P.cyl(-1, -6, 3, 7, '#5a3e24'); P.cap(-6, 0, 0, -3, .8, '#4a3220'); P.cap(6, 0, 0, -3, .8, '#4a3220'); };
S('dummy_wood', 20, 26, 1, 0, P => { dummyBase(P); P.cyl(-2, -18, 5, 12, '#a07a48'); P.cap(-9, -14, 9, -14, 1.2, '#8a6a3c'); P.hl(-3, -10, 7, '#3a2616'); P.ell(0, -21, 3.4, 3.4, '#b88a52'); P.px(-1, -21, '#2a1a0e'); P.px(1, -21, '#2a1a0e'); P.line(-2, -11, 2, -16, '#5a3e22'); P.px(-9, -14, '#d8c8a0'); P.px(9, -14, '#d8c8a0'); }, { ay: 24 });
S('dummy_straw', 20, 26, 1, 0, P => { dummyBase(P); P.box(-4, -17, 9, 10, '#d4b04a', 1); for (let i = 0; i < 8; i++) P.px(-4 + floor(H(i, 1, 3) * 9), -17 + floor(H(i, 2, 3) * 10), H(i, 3, 3) < .5 ? '#a88828' : '#f0d070'); P.cap(-10, -14, 10, -14, 1.4, '#c8a038'); P.hl(-4, -10, 9, '#6a4a28'); P.ell(0, -21, 3.6, 3.6, '#e0c060'); P.px(-1, -21, '#2a1a0e'); P.px(1, -21, '#2a1a0e'); P.hl(-1, -19, 3, '#6a2a1c'); P.px(-10, -13, '#f0d070'); P.px(10, -13, '#f0d070'); }, { ay: 24 });
S('dummy_armor', 20, 26, 1, 0, P => { dummyBase(P); P.box(-4, -17, 9, 10, '#8a8c96', 1); P.hl(-4, -17, 9, '#d0d2dc'); P.hl(-4, -11, 9, '#4a4c56'); P.cap(-10, -14, 10, -14, 1.2, '#6a4a2c'); P.box(-7, -16, 3, 5, '#7a7c86', 0); P.box(5, -16, 3, 5, '#6a6c76', 0); P.box(-3, -24, 7, 7, '#aeb0ba', 1); P.rect(-2, -21, 5, 1, '#16161c'); P.px(0, -25, '#c83a3a'); }, { ay: 26 });
S('dummy_target', 22, 26, 1, 0, P => { gs(P, 8, 2.5); P.cap(-6, 0, -3, -8, .8, '#4a3220'); P.cap(6, 0, 3, -8, .8, '#4a3220'); P.cyl(-1, -12, 3, 13, '#5a3e24'); P.ell(0, -16, 8, 8, '#e8e0c8'); P.ell(0, -16, 6.4, 6.4, '#c83a3a'); P.ell(0, -16, 4.8, 4.8, '#f4ecd8'); P.ell(0, -16, 3.2, 3.2, '#2a5ab8'); P.ell(0, -16, 1.6, 1.6, '#f0d030'); P.outline(); P.line(2, -19, 4, -22, '#6a4a2c'); P.px(4, -23, '#e8e8f0'); P.px(-4, -14, '#3a2616'); P.line(-4, -14, -7, -11, '#6a4a2c'); }, { ay: 26 });
S('dummy_iron', 20, 26, 1, 0, P => { dummyBase(P); P.cyl(-2, -18, 5, 12, '#6a6c76'); P.cap(-9, -14, 9, -14, 1.2, '#5a5c66'); for (const y of [-17, -11]) P.hl(-2, y, 5, '#aeb0ba'); P.ell(0, -21, 3.6, 3.6, '#8a8c96'); P.px(-1, -21, '#16161c'); P.px(1, -21, '#16161c'); for (const x of [-8, 8]) { P.px(x, -14, '#d8d8e0'); P.px(x, -15, '#3a3c44'); } P.px(0, -14, '#e8c448'); P.hl(-3, -7, 7, '#3a3c44'); }, { ay: 26 });
S('dummy_magic', 20, 26, 4, 4, (P, f) => { P.glow(0, -19, 10, '#a060ff', .16 + (f & 1) * .05); dummyBase(P); P.cyl(-2, -16, 5, 10, '#7a5a8a'); P.cap(-8, -12, 8, -12, 1, '#6a4a7a'); P.ell(0, -20, 3.6, 3.6, ['#b080ff', '#d0a8ff', '#b080ff', '#9060e0'][f]); P.px(-1, -21, '#f0e0ff'); P.outline(); for (let i = 0; i < 4; i++) { const t = f * 1.57 + i * 1.57; P.px(cos(t) * 7, -20 + sin(t) * 3, '#e8d0ff'); } P.hl(-3, -9, 7, '#d8b8ff'); }, { ay: 26 });
S('dummy_post', 14, 26, 1, 0, P => { gs(P, 5, 2); P.cyl(-2, -23, 5, 24, '#6a4a2c'); P.box(-5, -3, 11, 4, '#4a3220', 0); P.hl(-3, -23, 7, '#a07a48'); for (const y of [-20, -15, -10]) { P.hl(-2, y, 5, '#3a3c44'); P.hl(-2, y + 1, 5, '#6a6c76'); } P.cap(-2, -16, -8, -14, .6, '#8a8c96'); P.px(-8, -14, '#e8eaf2'); P.cap(2, -11, 7, -9, .6, '#8a8c96'); P.px(7, -9, '#e8eaf2'); P.px(0, -18, '#7a1214'); P.px(1, -17, '#7a1214'); }, { ay: 24 });
M('dummy_rack', 30, 28, 1, 0, P => { gs(P, 12, 2.5); P.cyl(-12, -20, 3, 21, '#5a3e24'); P.cyl(10, -20, 3, 21, '#5a3e24'); wood(P, -12, -21, 26, 3, '#6a4a2c', 4, false); wood(P, -12, -9, 26, 2, '#6a4a2c', 5, false); for (const [x, h, c] of [[-8, 15, '#c8cad4'], [-3, 18, '#aeb0ba'], [3, 14, '#c8cad4']]) { P.cap(x, -h - 4, x, -9, .5, c); P.px(x, -h - 5, '#fff'); P.hl(x - 2, -9 - 3, 5, '#8a6a30'); } P.cap(8, -21, 8, -9, .5, '#7a5a34'); P.poly([8, -26, 6.5, -21, 9.5, -21], '#c8cad4'); P.ell(-1, -4, 2.2, 2.2, '#7a2a20'); });
S('yard_gate', 52, 38, 1, 0, P => { gs(P, 22, 3); for (const x of [-22, 18]) { P.cyl(x - 1, -30, 5, 31, '#6a4a2c'); P.hl(x - 2, -31, 7, '#9a7a4c'); P.ell(x + 1, -32, 3, 2, '#8a6a42'); } wood(P, -22, -35, 45, 6, '#6a4a2c', 3, false); P.hl(-22, -35, 45, '#9a7a4c'); P.hl(-22, -30, 45, '#2a1a0e'); P.rect(-10, -45, 21, 10, '#5a3e24'); P.hl(-10, -45, 21, '#9a7a4c'); P.vl(-10, -45, 10, '#9a7a4c'); P.vl(10, -45, 10, '#3a2616'); P.line(-5, -43, 5, -37, '#c8cad4'); P.line(5, -43, -5, -37, '#aeb0ba'); P.hl(-6, -40, 3, '#8a6a30'); P.hl(3, -40, 3, '#8a6a30'); P.px(-7, -43, '#fff'); for (const x of [-21, 19]) P.px(x, -28, '#aeb0ba'); P.cap(-20, -28, -20, -2, .6, '#5a3e24'); P.cap(20, -28, 20, -2, .6, '#5a3e24'); }, { ay: 46 });
S('yard_sign', 26, 34, 1, 0, P => { gs(P, 7, 2); P.cyl(-1, -26, 3, 27, '#5a3e24'); wood(P, -11, -33, 23, 13, '#7a5a34', 3, false); P.hl(-11, -33, 23, '#a07a48'); P.vl(-11, -33, 13, '#a07a48'); P.hl(-11, -21, 23, '#3a2616'); P.line(-6, -30, 6, -23, '#d0d2dc'); P.line(6, -30, -6, -23, '#aeb0ba'); P.hl(-8, -29, 3, '#d8b448'); P.hl(5, -29, 3, '#d8b448'); P.ell(0, -26, 2, 2, '#c83a3a'); nail(P, -10, -32); nail(P, 10, -32); nail(P, -10, -22); nail(P, 10, -22); });
M('yard_fence_h', 34, 18, 1, 0, P => { gs(P, 15, 1.5, .3); for (const y of [-10, -5]) { wood(P, -16, y, 33, 2, '#7a5a34', 2 + y, false); P.hl(-16, y + 1, 33, '#3a2616'); } for (const x of [-15, 0, 15]) fpost(P, x, 12); });
M('yard_fence_v', 12, 36, 1, 0, P => { gs(P, 3, 2, .3); for (const y of [-34, -17, 0]) fpost(P, 0, 12 + 0); P.rect(-2, -34, 2, 34, '#7a5a34'); P.vl(-2, -34, 34, '#a07a48'); P.vl(-1, -34, 34, '#6a4a2c'); P.rect(1, -30, 2, 28, '#6a4a2c'); P.vl(1, -30, 28, '#8a6a44'); P.vl(2, -30, 28, '#3a2616'); for (const y of [-32, -17, -2]) { P.cyl(-1, y - 8, 3, 9, '#6a4a2c'); P.px(0, y - 9, '#9a7a4c'); } }, { ay: 32 });
/* castle-area & misc */
S('castle_brazier', 20, 40, 4, 6, (P, f) => { litglow(P, 0, -26, 12, f); gs(P, 7, 2); P.cyl(-2, -22, 5, 22, '#44464e'); P.box(-5, -3, 11, 4, '#5a5c66', 1); P.fill(-8, -30, 8, -20, (x, y) => { const nx = x / 8, ny = (y + 25) / 5; const q = nx * nx * .8 + (y > -25 ? ny * ny * .9 : 0); return y < -30 || q > 1 ? null : lit(nx, .3, .7); }, '#5a5c66'); P.hl(-8, -30, 16, '#aeb0ba'); P.hl(-6, -29, 12, '#16100c'); P.outline(); flame(P, 0, -30, 10, f, 4); ember(P, f, 0, -34, 3, 8); }, { ay: 36 });
S('trough', 28, 16, 1, 0, P => { gs(P, 11, 2); wood(P, -11, -9, 23, 8, '#6a4a2c', 3, false); P.rect(-10, -10, 21, 3, '#3f6478'); P.hl(-10, -10, 21, '#6a98ae'); P.hl(-6, -9, 5, '#b4d4e0'); P.hl(-11, -11, 23, '#8a6a44'); P.cyl(-11, -6, 2, 7, '#4a3220'); P.cyl(10, -6, 2, 7, '#4a3220'); });
Sm('hay_pile', 24, 12, 1, 0, P => { gs(P, 9, 2, .2); lump(P, -3, -4, 9, 5, '#d4b04a', 3, .4); lump(P, 7, -3, 6, 3.6, '#c8a038', 4, .4); P.px(-7, -8, '#f0d870'); P.px(2, -9, '#f0d870'); });
Sm('puddle_cobble', 20, 8, 1, 0, P => { P.done = true; for (let y = -3; y <= 3; y++) for (let x = -8; x <= 8; x++) { const q = (x * x) / 64 + (y * y) / 10 + (H(x, y, 3) - .5) * .25; if (q < 1) P.bl(x, y, q < .6 ? '#2a3c4c' : '#364a5a', q < .6 ? .75 : .5); } P.px(-3, -1, '#9ac0d8'); P.px(-2, -1, '#7aa0b8'); }, { ay: 5, nol: 1 });
Sm('flowers_town', 16, 12, 1, 0, P => { P.done = true; blades(P, 0, 6, 5, ['#24401e', '#44703a', '#78a850'], 4, 1.8); for (const [x, y, c] of [[-4, -7, '#f06a8a'], [0, -9, '#f8e070'], [4, -6, '#ffffff'], [-1, -5, '#c080e8']]) { P.vl(x, y + 1, -y - 1, '#44703a'); P.px(x - 1, y, c); P.px(x + 1, y, c); P.px(x, y - 1, c); P.px(x, y, '#f8d040'); } }, { nol: 1, ay: 10 });
W('castle_banner', 18, 40, 2, 2, (P, f) => banner2(P, f, '#2a4ea0', 'circle', '#d8b448'), { ay: 25 });
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
/* ================= TOWN BUILDINGS (T.building wrapper) ================= */
const BLD = {};
const hx = n => '#' + [n & 255, n >> 8 & 255, n >> 16 & 255].map(v => v.toString(16).padStart(2, '0')).join('');
function plasterFill(P, x0, y0, x1, y1, col, s) { const rp = RP(col); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = H(x >> 1, y >> 1, s), u = H(x, y, s + 3); let c = t < .25 ? mix(rp[2], rp[1], .22) : t > .78 ? mix(rp[2], rp[3], .3) : rp[2]; if (u < .06) c = rp[1]; else if (u > .95) c = rp[3]; if (y - y0 < 2) c = mix(c, rp[1], .35); P.px(x, y, c); } }
function foundation(P, x0, x1, Hh, s) { for (let x = x0 - 1; x < x1 + 1; x++) { P.px(x, Hh - 3, '#7a7468'); P.px(x, Hh - 2, H(x >> 2, 1, s) < .5 ? '#5a554c' : '#4a463e'); P.px(x, Hh - 1, '#2a2620'); if (x % 5 === 0) P.px(x, Hh - 2, '#2a2620'); } }
function eaveShadow(P, x0, x1, rh) { for (let x = x0; x < x1; x++) { P.bl(x, rh + 1, '#08040e', .4); P.bl(x, rh + 2, '#08040e', .3); P.bl(x, rh + 3, '#08040e', .16); } }
function roofEdge(P, W, rh) { P.hl(1, rh, W - 2, '#0e0a10'); for (let x = 3; x < W - 3; x++) { P.px(x, rh + 1, '#241a1a'); if (x & 1) P.px(x, rh + 2, '#3a2c2a'); } }
function thatchRoof(P, W, y0, y1, col, s, inset) { const rp = RP(col), h = y1 - y0; for (let y = y0; y < y1; y++) { const ins = round(max(0, (1 - (y - y0) / max(1, h - 1)) * inset)), ry = (y - y0); for (let x = ins; x < W - ins; x++) { const t = H(x, floor(ry / 5), s), b = ry % 5; let c = t < .3 ? rp[1] : t > .75 ? rp[3] : rp[2]; if (H(x, y, s + 9) < .12) c = rp[1]; if (H(x, y, s + 4) > .93) c = rp[4]; if (b === 4) c = mix(c, rp[0], .45); if (b === 0) c = mix(c, rp[3], .25); if (y > y1 - 3 && H(x, y, s + 8) < .35 * (y - (y1 - 3) + 1) * .5) continue; P.px(x, y, c); } } }
function tileRoof(P, W, y0, y1, col, s, inset) { const rp = RP(col), h = y1 - y0; for (let y = y0; y < y1; y++) { const ins = round(max(0, (1 - (y - y0) / max(1, h - 1)) * inset)), ry = (y - y0) % 5; for (let x = ins; x < W - ins; x++) { const m = x % 5; let c = m === 0 ? rp[1] : m === 1 ? rp[3] : m === 4 ? mix(rp[2], rp[1], .4) : rp[2]; if (ry === 4) c = rp[0]; else if (ry === 3) c = mix(c, rp[1], .5); if (H(x / 5 | 0, floor((y - y0) / 5), s) < .12) c = mix(c, rp[3], .3); if (y - y0 < 1) c = rp[4]; if (y === y1 - 1) c = rp[0]; P.px(x, y, c); } } }
function cone(P, cx, y0, y1, hw, col, s) { const rp = RP(col); for (let y = y0; y < y1; y++) { const t = (y - y0) / (y1 - y0), w = hw * t + .5, r = (y - y0) % 4; for (let x = round(cx - w); x <= round(cx + w); x++) { const u = (x - cx) / max(1, w); let c = u < -.55 ? rp[3] : u < -.05 ? rp[2] : u < .5 ? rp[1] : rp[0]; if (r === 3) c = mix(c, rp[0], .5); if (((x + floor((y - y0) / 4) * 2) % 5) === 0) c = mix(c, rp[0], .3); if (y === y0) c = rp[4]; if (y === y1 - 1) c = rp[0]; P.px(x, y, c); } } P.hl(round(cx - hw - 1), y1, round(hw * 2 + 3), '#14101a'); P.hl(round(cx - hw - 1), y1 - 1, round(hw * 2 + 3), rp[1]); }
function merlons(P, x0, x1, y, h, col) { const rp = RP(col); for (let x = x0; x + 6 <= x1; x += 10) { P.rect(x, y - h, 6, h, rp[2]); P.hl(x, y - h, 6, rp[4]); P.vl(x, y - h, h, rp[3]); P.vl(x + 5, y - h, h, rp[1]); } }
function towerShade(P, x0, x1, y0, y1) { const w = x1 - x0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const t = (x - x0) / w; if (t > .8) P.bl(x, y, '#06040c', .3); else if (t > .62) P.bl(x, y, '#06040c', .13); else if (t < .12) P.bl(x, y, '#ffffff', .1); } }
function arch(P, cx, by, w, h, fn) { const r = w / 2; for (let y = by - h; y < by; y++) for (let x = cx - floor(r); x < cx + ceil(r); x++) { const dx = x + .5 - cx, top = by - h + r; if (y < top && dx * dx + (y + .5 - top) ** 2 > r * r) continue; P.px(x, y, fn(x, y, dx / r, (y - (by - h)) / h)); } }
function archRing(P, cx, by, w, h, t, col) { const rp = RP(col), r = w / 2 + t; const top = by - h + w / 2; for (let y = by - h - t; y < by; y++) for (let x = cx - ceil(r); x < cx + ceil(r); x++) { const dx = x + .5 - cx; const inOuter = y < top ? dx * dx + (y + .5 - top) ** 2 <= r * r : abs(dx) <= r; const inInner = y < top ? dx * dx + (y + .5 - top) ** 2 <= (w / 2) * (w / 2) : abs(dx) <= w / 2; if (inOuter && !inInner) { const a = Math.atan2(y + .5 - top, dx), k = floor((a + PI) * 5); P.px(x, y, y === by - h - t ? rp[4] : (k & 1) ? rp[3] : rp[2]); } } }
function slit(P, x, y, h) { P.rect(x, y, 3, h, '#0a0810'); P.vl(x + 1, y + 1, h - 2, '#241a30'); P.hl(x - 1, y - 1, 5, '#8a867e'); P.hl(x - 1, y + h, 5, '#4a463e'); }
function awin(P, x, y, w, h, glow) { arch(P, x + (w >> 1), y + h, w, h, (X, Y, u, v) => { let c = mix(glow || '#ffe080', '#d8782a', v * .8); if (X === x + (w >> 1) || Y === y + (h >> 1) + 1) c = '#2e2018'; if (u < -.7 && v < .5) c = '#fff4c0'; return c; }); archRing(P, x + (w >> 1), y + h, w, h, 1, '#6a6258'); P.hl(x - 2, y + h, w + 4, '#6a5a48'); P.hl(x - 2, y + h + 1, w + 4, '#2a2018'); }
function flowerBox(P, x, y, w, cols) { P.rect(x, y, w, 3, '#6a4a2c'); P.hl(x, y, w, '#9a7a4c'); P.hl(x, y + 2, w, '#3a2616'); for (let i = 0; i < w; i += 2) { const c = cols[(i >> 1) % cols.length]; P.px(x + i, y - 1, '#2e8a38'); P.px(x + i, y - 2, c); if (i % 4 === 0) P.px(x + i + 1, y - 3, mix(c, '#fff', .3)); } }
function chimney(P, x, y0, y1, col) { const rp = RP(col || '#7a6a60'); P.rect(x, y0, 9, y1 - y0, rp[2]); P.hl(x - 1, y0, 11, rp[4]); P.hl(x - 1, y0 + 1, 11, rp[1]); P.vl(x, y0 + 2, y1 - y0 - 2, rp[3]); P.vl(x + 8, y0 + 2, y1 - y0 - 2, rp[1]); for (let y = y0 + 4; y < y1; y += 4) { P.hl(x, y, 9, rp[1]); P.px(x + 3 + (y & 3), y - 2, rp[1]); } P.rect(x + 2, y0 - 1, 5, 1, '#16100c'); }
function doorFrame(P, cx, fl, wcol, rnd) { bdoor(P, cx, fl, 14, 26, wcol, rnd); steps(P, cx, fl, 18); }
function lantern(P, x, y) { P.px(x, y, '#2a2c34'); P.vl(x, y + 1, 2, '#2a2c34'); P.rect(x - 1, y + 3, 3, 4, '#ffd060'); P.px(x, y + 4, '#fff4c0'); P.hl(x - 1, y + 7, 3, '#2a2c34'); bglow(P, x, y + 5, 8, '#ffb040', .22); }

/* generic house builder */
function mkHouse(o) {
  return (wt, ht, col) => {
    const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), cx = W >> 1, s = sd('h' + o.id), fl = Hh - 3;
    const wallH = o.wallH || (ht <= 4 ? 40 : 44), rh = Hh - 3 - wallH, tm = o.tm !== undefined ? o.tm : (ht <= 4 ? 4 : 7), wx0 = 3, wx1 = W - 3, rc = col || o.rc;
    const c = { P, W, H: Hh, cx, s, fl, rh, tm, wx0, wx1, wallH };
    if (o.pre) o.pre(c);
    if (o.wall === 'plaster') plasterFill(P, wx0, rh - 2, wx1, fl, o.wc, s); else wallFill(P, wx0, rh - 2, wx1, fl, o.wall, o.wc, s);
    if (o.timber) timber(P, wx0, rh - 2, wx1, fl, o.timber);
    if (o.wall === 'plank') P.hl(wx0, fl - 3, wx1 - wx0, '#2a1a0e');
    foundation(P, wx0, wx1, Hh, s);
    if (o.mid) o.mid(c);
    const ins = round(o.inset * W);
    if (o.roof === 'thatch') thatchRoof(P, W, tm, rh, rc, s, ins); else if (o.roof === 'tile') tileRoof(P, W, tm, rh, rc, s, ins); else shingles(P, W, tm, rh, rc, s, ins);
    P.hl(ins, tm, W - 2 * ins, mix(RP(rc)[4], '#fff', .3)); roofEdge(P, W, rh);
    if (o.roofx) o.roofx(c);
    eaveShadow(P, wx0, wx1, rh);
    if (o.post) o.post(c);
    P.outline(); return pcv(P);
  };
}
const WIN = (P, x, y, shut, glow) => bwin(P, x, y, 8, 10, glow || '#ffe080', shut);
BLD.house_a = mkHouse({ id: 'a', wall: 'plaster', wc: '#d8c8a0', timber: '#4a3020', rc: '#a8422e', roof: 'shingle', inset: .2,
  mid: c => { const { P, rh, fl, cx } = c; for (const x of [cx - 15, cx + 14]) { P.rect(x, rh + 2, 2, fl - rh - 2, '#4a3020'); P.vl(x, rh + 2, fl - rh - 2, '#7a5a3c'); } P.line(c.wx0 + 3, rh + 2, cx - 15, rh + 14, '#4a3020'); P.line(c.wx1 - 3, rh + 2, cx + 15, rh + 14, '#4a3020'); },
  post: c => { const { P, cx, rh, fl, W } = c; WIN(P, cx - 27, rh + 8, '#2a5a8a'); WIN(P, cx + 19, rh + 8, '#2a5a8a'); flowerBox(P, cx - 29, rh + 22, 13, ['#d83a4a', '#f06a8a', '#ffffff']); flowerBox(P, cx + 17, rh + 22, 13, ['#f8d030', '#f06a8a', '#ffffff']); doorFrame(P, cx, fl, '#5a3a22', false); chimney(P, W - 26, 0, c.tm + 12, '#8a6a58'); lantern(P, cx + 11, rh + 12); }
});
BLD.house_b = mkHouse({ id: 'b', wall: 'stone', wc: '#7a7e8a', rc: '#3a5a8a', roof: 'shingle', inset: .36, tm: 3,
  roofx: c => { const { P, cx, rh } = c; P.ell(cx, rh - 14, 5, 5, '#2a1a10'); P.ell(cx, rh - 14, 3.6, 3.6, '#ffd878'); P.vl(cx, rh - 18, 9, '#2a1a10'); P.hl(cx - 4, rh - 14, 9, '#2a1a10'); P.px(cx - 2, rh - 16, '#fff4c0'); P.hl(cx - 6, rh - 8, 13, '#8a867e'); },
  post: c => { const { P, cx, rh, fl, wx0, wx1 } = c; WIN(P, cx - 26, rh + 9, '#4a2a2a', '#ffd070'); WIN(P, cx + 18, rh + 9, '#4a2a2a', '#ffd070'); doorFrame(P, cx, fl, '#4a2e1c', true); for (let i = 0; i < 9; i++) { const x = wx0 + 1 + floor(H(i, 3, 5) * 7), y0 = rh + 4 + floor(H(i, 4, 5) * 6); for (let j = 0; j < 4 + i % 5; j++) { P.px(x + (j & 1), fl - 2 - j * 3 - (i % 3), (i + j) % 3 ? '#2e7a30' : '#58b044'); P.px(x + (j & 1) + 1, fl - 3 - j * 3 - (i % 3), '#3e8c38'); } } for (let i = 0; i < 7; i++) { const x = wx1 - 9 + floor(H(i, 9, 5) * 7); for (let j = 0; j < 3 + i % 4; j++) { P.px(x + (j & 1), fl - 2 - j * 3, (i + j) % 3 ? '#2e7a30' : '#58b044'); P.px(x + 1, fl - 3 - j * 3, '#3e8c38'); } } lantern(P, cx - 11, rh + 14); chimney(P, cx + 14, 0, rh - 16, '#6a6e7a'); }
});
BLD.house_c = mkHouse({ id: 'c', wall: 'plank', wc: '#a8885a', rc: '#c8a850', roof: 'thatch', inset: .12, tm: 3, wallH: 40,
  post: c => { const { P, cx, rh, fl, W } = c; WIN(P, 8, rh + 8, '#5a7a3a'); doorFrame(P, cx + 11, fl, '#5a3a22', false); for (let i = 0; i < 7; i++) { const x = 5 + i * 3, y = fl - 2; P.px(x, y, '#2e8a38'); P.px(x, y - 1, '#2e8a38'); P.px(x, y - 3 - (i % 2), ['#f06a8a', '#f8d030', '#fff'][i % 3]); P.px(x, y - 2 - (i % 2), '#2e8a38'); } P.rect(W - 16, 0, 7, 12, '#6a5a50'); P.hl(W - 17, 0, 9, '#8a7a70'); P.vl(W - 16, 1, 11, '#8a7a70'); },
  mid: c => { c.P.hl(c.wx0, c.rh + 4, c.wx1 - c.wx0, '#6a4a2c'); }
});
BLD.house_d = mkHouse({ id: 'd', wall: 'plaster', wc: '#e0d4b8', timber: '#5a3a22', rc: '#c8642a', roof: 'tile', inset: .22, tm: 5, wallH: 46,
  mid: c => { const { P, rh, fl, cx, W } = c; P.hl(c.wx0, rh + 22, c.wx1 - c.wx0, '#5a3a22'); P.hl(c.wx0, rh + 23, c.wx1 - c.wx0, '#8a6a44'); for (const x of [cx - 20, cx + 19]) P.vl(x, rh, fl - rh, '#5a3a22'); },
  roofx: c => { const { P, rh, cx } = c; for (const dx of [-17, 17]) { const x = cx + dx; P.fill(x - 6, rh - 16, x + 7, rh, (X, Y) => { const t = (Y - rh + 16) / 16; return abs(X - x) > 6.5 * Math.min(1, t * 1.8 + .1) ? null : lit((X - x) / 6, t - .5, .5); }, '#c8642a'); P.rect(x - 3, rh - 12, 7, 10, '#e0d4b8'); WIN(P, x - 2, rh - 11, '#5a3a22'); } },
  post: c => { const { P, cx, rh, fl, W } = c; WIN(P, cx - 33, rh + 9, '#5a3a22'); WIN(P, cx + 25, rh + 9, '#5a3a22'); doorFrame(P, cx, fl, '#4a2e1c', false); /* balcony */ const by = rh + 23; P.rect(cx - 17, by, 34, 3, '#7a5a34'); P.hl(cx - 17, by, 34, '#b88a52'); P.hl(cx - 17, by + 3, 34, '#2a1a0e'); for (let x = cx - 16; x <= cx + 16; x += 4) P.vl(x, by - 8, 8, '#6a4a2c'); P.hl(cx - 17, by - 9, 34, '#9a7a4c'); P.hl(cx - 17, by - 5, 34, '#6a4a2c'); for (const x of [cx - 17, cx + 16]) P.vl(x, by - 9, 12, '#5a3a22'); bdoor(P, cx, by, 12, 18, '#5a3a22', false); P.hl(cx - 8, by + 6, 2, '#5a3a22'); flowerBox(P, cx - 12, by - 4, 8, ['#d83a4a', '#f8d030']); chimney(P, W - 18, 0, c.tm + 16, '#8a6a58'); lantern(P, cx - 12, rh + 30); lantern(P, cx + 12, rh + 30); }
});
BLD.house_e = mkHouse({ id: 'e', wall: 'plaster', wc: '#6aa89a', timber: '#2a5a52', rc: '#6a4aa0', roof: 'shingle', inset: .3, tm: 4,
  roofx: c => { const { P, cx, tm } = c; P.vl(cx, 0, tm + 2, '#d8b448'); P.px(cx, 0, '#fff0a0'); P.px(cx - 1, 1, '#d8b448'); P.px(cx + 1, 1, '#d8b448'); },
  post: c => { const { P, cx, rh, fl, W } = c; const fx = cx - 9; P.ell(fx, rh + 12, 6, 6, '#2a1a30'); P.ell(fx, rh + 12, 4.4, 4.4, '#ffe080'); P.vl(fx, rh + 7, 11, '#2a1a30'); P.hl(fx - 5, rh + 12, 11, '#2a1a30'); P.px(fx - 2, rh + 10, '#fff4c0'); flowerBox(P, fx - 7, rh + 21, 15, ['#f06a8a', '#ffffff', '#c080e8', '#f8d030']); doorFrame(P, cx + 8, fl, '#4a2a5a', true); P.px(cx + 3, fl - 12, '#e8c860'); for (let i = 0; i < 5; i++) { P.px(cx - 22 + i * 3, fl - 2 - (i & 1), '#2e8a38'); P.px(cx - 22 + i * 3, fl - 4 - (i & 1), ['#f06a8a', '#ffffff', '#c080e8'][i % 3]); } }
});
BLD.house_f = (wt, ht, col) => {
  const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), s = sd('hf'), fl = Hh - 3, mw = 62, cx = 33;
  const wallH = 44, rh = Hh - 3 - wallH, tm = 6, rc = col || '#7a5a3a';
  wallFill(P, 3, rh - 2, mw, fl, 'plank', '#8a6238', s); timber(P, 3, rh - 2, mw, fl, '#3a2616'); P.hl(3, fl - 3, mw - 3, '#2a1a0e'); foundation(P, 3, mw, Hh, s);
  // annex (lower, right)
  const ah = 30, arh = Hh - 3 - ah; wallFill(P, mw - 2, arh, W - 3, fl, 'plank', '#9a7242', s + 5); P.vl(mw - 2, arh, ah, '#2a1a0e'); foundation(P, mw - 2, W - 3, Hh, s);
  for (let y = arh; y < arh + ah; y++) for (let x = mw - 2; x < W - 3; x++) if ((x - mw) % 12 === 0) P.px(x, y, '#2a1a0e');
  // annex shed roof (leans against main)
  for (let y = arh - 14; y < arh; y++) { const t = (y - (arh - 14)) / 14, x0 = mw - 3 + round((1 - t) * 6); for (let x = x0; x < W - 1; x++) { const k = floor((x + (floor(y / 4) & 1) * 3) / 6), r = y % 4; let c = H(k, floor(y / 4), s) < .35 ? '#5a3a24' : '#6a4a2e'; if (r === 0) c = '#8a6a44'; if (r === 3) c = '#3a2616'; P.px(x, y, c); } } P.hl(mw - 3, arh, W - mw + 2, '#0e0a10'); P.hl(mw + 2, arh - 14, W - mw - 3, '#a0805a');
  const ins = round(.22 * W);
  shingles(P, W, tm, rh, rc, s, ins, 0, mw + 2); P.hl(ins, tm, mw - ins, '#b89a6e'); P.hl(1, rh, mw, '#0e0a10'); for (let x = 3; x < mw; x++) { P.px(x, rh + 1, '#241a1a'); if (x & 1) P.px(x, rh + 2, '#3a2c2a'); }
  eaveShadow(P, 3, mw, rh); eaveShadow(P, mw, W - 3, arh - 1);
  bwin(P, 9, rh + 8, 8, 10, '#ffe080', '#4a3a24'); bwin(P, 44, rh + 8, 8, 10, '#ffe080', '#4a3a24'); bdoor(P, cx, fl, 14, 26, '#4a2e1c', false); steps(P, cx, fl, 18);
  // annex: big double barn-ish door with wood pile
  P.rect(W - 28, fl - 24, 22, 24, '#2a1a0e'); P.rect(W - 27, fl - 23, 10, 23, '#6a4a2c'); P.rect(W - 16, fl - 23, 9, 23, '#5a3e24'); P.vl(W - 17, fl - 23, 23, '#16100c'); for (const y of [fl - 19, fl - 6]) { P.hl(W - 27, y, 20, '#3a3c44'); } P.vl(W - 27, fl - 23, 23, '#8a6a44'); P.px(W - 19, fl - 12, '#d8b448'); P.px(W - 15, fl - 12, '#d8b448');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) { P.rect(W - 3 - 22 + 2 + i * 4 + r * 2, fl - 4 - r * 4, 4, 4, '#a07a48'); P.px(W - 3 - 22 + 3 + i * 4 + r * 2, fl - 3 - r * 4, '#6a4a2c'); }
  chimney(P, 40, 0, tm + 12, '#8a6a58'); P.outline(); return pcv(P);
};
/* inn: 7x6 two-storey timber building with dormers, sign and lanterns */
BLD.inn = (wt, ht, col) => {
  const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), s = sd('inn'), fl = Hh - 3, cx = W >> 1, wallH = 46, rh = Hh - 3 - wallH, tm = 4, rc = col || '#8a4a2a';
  plasterFill(P, 3, rh - 2, W - 3, fl, '#e0d0a8', s); timber(P, 3, rh - 2, W - 3, fl, '#4a2e1c'); P.hl(3, rh + 22, W - 6, '#4a2e1c'); P.hl(3, rh + 23, W - 6, '#8a6a44');
  for (const x of [cx - 24, cx - 8, cx + 8, cx + 24]) P.vl(x, rh, fl - rh, '#4a2e1c'); P.line(4, rh + 22, cx - 24, rh + 2, '#4a2e1c'); P.line(W - 5, rh + 22, cx + 24, rh + 2, '#4a2e1c');
  foundation(P, 3, W - 3, Hh, s);
  shingles(P, W, tm, rh, rc, s, round(W * .22)); P.hl(round(W * .22), tm, W - 2 * round(W * .22), '#d8a070'); roofEdge(P, W, rh);
  for (const dx of [-24, 24]) { const x = cx + dx; P.fill(x - 7, rh - 18, x + 8, rh - 1, (X, Y) => { const t = (Y - rh + 18) / 18; return abs(X - x) > 7.5 * Math.min(1, t * 1.9 + .1) ? null : lit((X - x) / 7, t - .5, .5); }, rc); P.rect(x - 3, rh - 13, 7, 11, '#e0d0a8'); bwin(P, x - 2, rh - 12, 5, 9, '#ffe080'); }
  chimney(P, W - 20, 0, tm + 14, '#8a6a58'); chimney(P, 14, 0, tm + 14, '#8a6a58');
  eaveShadow(P, 3, W - 3, rh);
  for (const dx of [-37, -20, 20, 37]) { bwin(P, cx + dx - 4, rh + 6, 8, 10, '#ffd870', '#3a5a3a'); }
  for (const dx of [-37, 20]) flowerBox(P, cx + dx - 6, rh + 18 + 0, 12, ['#d83a4a', '#f8d030', '#ffffff']);
  for (const dx of [-37, 20]) { bwin(P, cx + dx + 2 - 2 + 2 - 4, rh + 28, 8, 10, '#ffd870', '#3a5a3a'); }
  bdoor(P, cx, fl, 14, 26, '#4a2a18', true); steps(P, cx, fl, 18); P.rect(cx - 12, rh + 24, 25, 4, '#c8884a'); P.hl(cx - 12, rh + 24, 25, '#e8a868'); for (let i = 0; i < 6; i++) P.rect(cx - 12 + i * 4, rh + 27, 2, 4, i & 1 ? '#a02a2a' : '#f4ecd8');
  P.cap(cx + 26, rh + 22, cx + 36, rh + 22, .5, '#3a3c44'); P.rect(cx + 27, rh + 23, 18, 12, '#5a3e24'); P.hl(cx + 27, rh + 23, 18, '#8a6a44'); mugGlyph(P, cx + 36, rh + 29);
  lantern(P, cx - 15, rh + 30); lantern(P, cx + 15, rh + 30); P.outline(); return pcv(P);
};
/* church: stone nave + central bell tower with spire, round window, arched doorway */
BLD.church = (wt, ht, col) => {
  const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), s = sd('church'), fl = Hh - 3, cx = W >> 1, wallH = 46, rh = Hh - 3 - wallH, rc = col || '#4a5a7a', sc = '#aaa498';
  wallFill(P, 3, rh - 2, W - 3, fl, 'stone', sc, s); foundation(P, 3, W - 3, Hh, s);
  shingles(P, W, 34, rh, rc, s, round(W * .2)); P.hl(round(W * .2), 34, W - 2 * round(W * .2), '#b8c8e8'); roofEdge(P, W, rh); eaveShadow(P, 3, W - 3, rh);
  const tw = 30, tx0 = cx - tw / 2, tx1 = cx + tw / 2;
  wallFill(P, tx0, 14, tx1, fl, 'stone', '#b8b2a6', s + 7); towerShade(P, tx0, tx1, 14, fl);
  P.hl(tx0 - 1, 13, tw + 2, '#d8d2c6'); P.hl(tx0 - 1, 14, tw + 2, '#6a665c'); merlons(P, tx0, tx1, 13, 0, '#b8b2a6');
  /* spire */ for (let y = 0; y < 14; y++) { const hw = 1 + (y / 13) * (tw / 2 + 1); for (let x = round(cx - hw); x <= round(cx + hw); x++) { const u = (x - cx) / max(1, hw); P.px(x, y, u < -.3 ? '#6a7a9a' : u < .3 ? '#4a5a7a' : '#2e3a5a'); } }
  P.hl(tx0 - 2, 13, tw + 4, '#1e2640'); P.vl(cx, -0, 1, '#e8c860');
  /* belfry opening + bell */ arch(P, cx, 38, 12, 20, (X, Y, u, v) => '#120a18'); archRing(P, cx, 38, 12, 20, 2, '#d8d2c6'); P.ell(cx, 30, 3.4, 4, '#d8b448'); P.hl(cx - 3, 34, 7, '#a88428'); P.px(cx - 1, 28, '#fff0a0'); P.hl(cx - 5, 25, 11, '#6a4a2c'); P.px(cx, 36, '#a88428');
  /* clock/rose window */ P.ell(cx, 50, 6, 6, '#2a1a30'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.px(cos(a) * 4.5 + cx, 50 + sin(a) * 4.5, ['#e84a4a', '#4a7ae8', '#f8d030'][i % 3]); } P.ell(cx, 50, 1.6, 1.6, '#f8f0c0'); archRing(P, cx, 56, 12, 12, 0, '#8a867e');
  /* door */ arch(P, cx, fl, 16, 26, (X, Y, u, v) => { const wd = RP('#5a3a22'); let c = wd[((X + 8) % 4 === 0) ? 3 : ((X + 8) % 4 === 3) ? 1 : 2]; if (Y === fl - 20 || Y === fl - 8) c = '#3e4048'; return c; }); archRing(P, cx, fl, 16, 26, 2, '#d8d2c6'); P.px(cx + 3, fl - 11, '#d8b448'); P.vl(cx, fl - 26 + 8, 26 - 8, '#2a1a0e'); steps(P, cx, fl, 22);
  /* side windows */ for (const dx of [-30, 30]) { awin(P, cx + dx - 4, rh + 6, 8, 16, '#6a9aff'); P.vl(cx + dx, rh + 8, 14, '#2a2e5a'); }
  /* cross */ P.vl(cx, 0, 0, '#e8c860');
  P.outline(); return pcv(P);
};
/* castle: 224x128, curtain wall, 2 towers, central gatehouse with keep, banners, drawbridge (rows 6-7 walkable) */
BLD.castle = (wt, ht, col) => {
  const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), s = sd('castle'), sc = col || '#8a8478', cx = W >> 1, gy = Hh - 32, rp = RP(sc); // gy = ground line of the facade (y of start of the walkable rows)
  const top = 0, gb = gy; // gate base
  // curtain wall
  wallFill(P, 12, gb - 54, W - 12, gb, 'stone', sc, s); P.hl(12, gb - 54, W - 24, rp[4]); merlons(P, 14, W - 14, gb - 54, 6, sc); for (let x = 14; x + 6 <= W - 14; x += 10) P.vl(x + 3, gb - 58, 3, rp[1]);
  for (let x = 12; x < W - 12; x++) { P.bl(x, gb - 53, '#06040c', .35); P.bl(x, gb - 52, '#06040c', .15); }
  // keep behind gatehouse
  wallFill(P, cx - 22, 14, cx + 22, gb - 54, 'stone', hx(mix(sc, '#a8a290', .25)), s + 3); towerShade(P, cx - 22, cx + 22, 14, gb - 54); P.hl(cx - 24, 13, 48, rp[4]); merlons(P, cx - 22, cx + 22, 13, 0, sc);
  cone(P, cx, 0, 14, 28, '#2a4ea8', s); P.vl(cx, -0, 1, '#f0d878');
  awin(P, cx - 12, 22, 7, 12, '#ffd870'); awin(P, cx + 6, 22, 7, 12, '#ffd870'); P.px(cx, 6, '#e8c860');
  // gatehouse
  const g0 = cx - 42, g1 = cx + 42; wallFill(P, g0, gb - 62, g1, gb, 'stone', hx(mix(sc, '#c8c2b0', .2)), s + 11); towerShade(P, g0, g1, gb - 62, gb); P.hl(g0 - 2, gb - 63, 88, '#d8d2c6'); P.hl(g0 - 2, gb - 62, 88, rp[1]); merlons(P, g0, g1, gb - 63, 7, hx(mix(sc, '#c8c2b0', .2)));
  for (let x = g0; x < g1; x++) { P.bl(x, gb - 61, '#06040c', .35); P.bl(x, gb - 60, '#06040c', .15); }
  // towers
  for (const sgn of [-1, 1]) {
    const tx0 = sgn < 0 ? 0 : W - 46, tx1 = tx0 + 46, tcx = tx0 + 23;
    wallFill(P, tx0, 30, tx1, gb, 'stone', sc, s + 20 + (sgn > 0 ? 3 : 0)); towerShade(P, tx0, tx1, 30, gb);
    P.rect(tx0 - 2, 30, 50, 4, rp[2]); P.hl(tx0 - 2, 30, 50, rp[4]); P.hl(tx0 - 2, 33, 50, rp[0]); for (let x = tx0 - 2; x < tx1 + 2; x += 3) P.px(x, 32, rp[1]);
    cone(P, tcx, 4, 30, 27, '#2a4ea8', s + 2); P.px(tcx, 3, '#f0d878'); P.vl(tcx, 0, 4, '#4a3220'); for (let i = 0; i < 4; i++) P.hl(tcx + 1, 0 + i, 5 - i, '#c82a38');
    slit(P, tcx - 1, 44, 12); awin(P, tcx - 4, 62, 8, 14, '#ffd870'); slit(P, tcx - 12, 66, 10); slit(P, tcx + 10, 66, 10);
    P.hl(tx0, gb - 5, 46, rp[1]); P.hl(tx0 - 1, gb - 6, 48, rp[3]);
  }
  // arch + portcullis + interior
  const aw = 32, ah = 48, ay = gb;
  arch(P, cx, ay, aw, ah, (X, Y, u, v) => { const k = clamp01(v); return mix('#05040a', '#24182a', Math.max(0, (Y - (ay - ah)) / ah)); });
  for (let y = ay - ah + 1; y < ay; y++) for (let x = cx - 15; x < cx + 16; x++) { const dx = x + .5 - cx, top2 = ay - ah + 16; if (y < top2 && dx * dx + (y + .5 - top2) ** 2 > 256) continue; const t = (y - (ay - ah)) / ah; if (t > .72) P.bl(x, y, '#ffb860', (t - .72) * .9); if (y < ay - ah + 26 && (x - cx + 16) % 4 === 1) P.px(x, y, '#5a5c66'), y % 6 === 0 && P.px(x, y, '#aeb0ba'); }
  for (let y = ay - ah + 3; y < ay - ah + 26; y += 6) for (let x = cx - 15; x < cx + 16; x++) { const dx = x + .5 - cx, top2 = ay - ah + 16; if (y < top2 && dx * dx + (y + .5 - top2) ** 2 > 256) continue; P.px(x, y, '#44464e'); }
  for (let x = cx - 15; x < cx + 16; x += 4) { const y = ay - ah + 26; P.px(x + 1, y, '#8a8c96'); P.px(x + 1, y + 1, '#aeb0ba'); P.px(x + 1, y + 2, '#5a5c66'); }
  archRing(P, cx, ay, aw, ah, 4, '#c8c2b0');
  for (const sgn of [-1, 1]) { const x = cx + sgn * 28; P.vl(x, gb - 36, 6, '#2a2c34'); P.rect(x - 2, gb - 32, 5, 3, '#44464e'); P.rect(x - 1, gb - 40, 3, 5, '#ff9a1a'); P.px(x, gb - 41, '#ffd060'); P.px(x, gb - 38, '#fff0a0'); bglow(P, x, gb - 37, 11, '#ff9a30', .28); }
  // crest above arch + banners
  shield(P, cx, gb - 60 + 3, 5, 9, '#2a4ea8', '#e8d8a0');
  for (const x of [58, W - 68]) { P.hl(x - 1, gb - 50, 12, '#4a3220'); P.rect(x, gb - 49, 10, 32, '#a02028'); P.hl(x, gb - 49, 10, '#d05a62'); P.vl(x, gb - 49, 32, '#c03a44'); P.vl(x + 9, gb - 49, 32, '#701018'); for (let i = 0; i < 5; i++) P.rect(x + 1 + i * 2, gb - 17 + (i & 1) * 2, 2, 3, '#a02028'), P.px(x + 1 + i * 2, gb - 17 + (i & 1) * 2 + 3, 0); P.ell(x + 5, gb - 38, 3, 3, '#e8c860'); P.px(x + 4, gb - 39, '#fff4b0'); }
  awin(P, g0 + 8, gb - 46, 7, 13, '#ffd870'); awin(P, g1 - 15, gb - 46, 7, 13, '#ffd870');
  // drawbridge (rows below) : planks, studs, rails, abutments
  const bx0 = cx - 16, bx1 = cx + 16;
  for (let y = gb; y < Hh; y++) for (let x = bx0; x < bx1; x++) { const pl = floor((y - gb) / 4), r = (y - gb) % 4, t = H(x >> 3, pl, s); let c = t < .3 ? '#6a4a2c' : t > .7 ? '#8a6a44' : '#7a5a34'; if (r === 3) c = '#3a2616'; else if (r === 0) c = '#9a7a4c'; if (x === bx0 || x === bx1 - 1) c = '#3a2616'; P.px(x, y, c); }
  for (let y = gb + 2; y < Hh; y += 8) { P.px(bx0 + 2, y, '#aeb0ba'); P.px(bx1 - 3, y, '#aeb0ba'); }
  for (const x of [bx0 - 3, bx1]) { P.rect(x, gb - 2, 4, Hh - gb, '#6a665c'); P.vl(x, gb - 2, Hh - gb, '#a8a498'); P.vl(x + 3, gb - 2, Hh - gb, '#3a362e'); P.hl(x, gb - 3, 4, '#d8d2c6'); for (let y = gb + 3; y < Hh; y += 6) P.hl(x, y, 4, '#4a463e'); }
  P.outline(); return pcv(P);
};
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
/* arena gatehouse: stone twin towers with an archway (portal) */
BLD.gatehouse = (wt, ht, col) => {
  const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), s = sd('gh'), sc = col || '#6a6a74', cx = W >> 1, gb = Hh - 3, rp = RP(sc), wt0 = 30;
  wallFill(P, 2, 22, W - 2, gb, 'stone', sc, s); towerShade(P, 2, W - 2, 22, gb); P.hl(0, 21, W, rp[4]); merlons(P, 3, W - 3, 21, 6, sc); for (let x = 2; x < W - 2; x++) { P.bl(x, 23, '#06040c', .35); P.bl(x, 24, '#06040c', .15); }
  for (const sgn of [-1, 1]) { const x0 = sgn < 0 ? 0 : W - 16; P.rect(x0, 10, 16, gb - 10, hx(mix(sc, '#000', .08))); wallFill(P, x0, 10, x0 + 16, gb, 'stone', hx(mix(sc, '#c8c2b0', .12)), s + 4 + (sgn > 0 ? 1 : 0)); towerShade(P, x0, x0 + 16, 10, gb); P.hl(x0 - 1, 9, 18, rp[4]); merlons(P, x0, x0 + 16, 9, 6, sc); slit(P, x0 + 6, 28, 10); }
  arch(P, cx, gb, 24, 36, (X, Y, u, v) => { const wv = sin(u * 5 + (Y - gb) * .45) + sin(u * 2.2 - (Y - gb) * .3 + 1); return wv > 1.1 ? '#e8f0ff' : wv > .35 ? '#8a8aff' : wv > -.4 ? '#5a48e0' : '#2a1a8a'; }); archRing(P, cx, gb, 24, 36, 3, '#c8c2b0'); bglow(P, cx, gb - 18, 18, '#7a68ff', .28);
  swordsX(P, cx, 14, 6);
  for (const x of [cx - 18, cx + 18]) { P.rect(x - 1, gb - 22, 3, 4, '#ff9a1a'); P.px(x, gb - 23, '#ffd060'); P.rect(x - 2, gb - 18, 5, 2, '#44464e'); bglow(P, x, gb - 20, 8, '#ff9a30', .22); }
  P.hl(0, gb - 1, W, '#3a362e'); P.outline(); return pcv(P);
};
/* tower + hut (extras, cheap) */
BLD.tower = (wt, ht, col) => { const W = wt * 16, Hh = ht * 16, P = new Pn(W, Hh), s = sd('tw'), sc = col || '#7a7468', cx = W >> 1, gb = Hh - 3; wallFill(P, 4, 24, W - 4, gb, 'stone', sc, s); towerShade(P, 4, W - 4, 24, gb); P.hl(2, 23, W - 4, RP(sc)[4]); cone(P, cx, 2, 24, W / 2 + 2, col || '#7a2a2a', s); slit(P, cx - 1, 34, 12); awin(P, cx - 4, gb - 40, 8, 14, '#ffd870'); bdoor(P, cx, gb, 14, 26, '#4a2e1c', true); foundation(P, 4, W - 4, Hh, s); P.outline(); return pcv(P); };
BLD.hut = mkHouse({ id: 'hut', wall: 'plank', wc: '#8a6a40', rc: '#a89048', roof: 'thatch', inset: .14, tm: 3, wallH: 40, post: c => { WIN(c.P, 8, c.rh + 10, '#5a3a22'); doorFrame(c.P, c.cx + 10, c.fl, '#4a2e1c', false); } });
T.buildingKeys2 = Object.keys(BLD);
const oldBuilding = T.building;
T.building = function (key, wTiles, hTiles, col) {
  const f = BLD[key];
  if (!f) return oldBuilding(key, wTiles, hTiles, col);
  try { const wt = max(3, wTiles | 0 || 5), ht = max(3, hTiles | 0 || 4); return memo('b2' + key + wt + 'x' + ht + (col || ''), () => f(wt, ht, col)); } catch (e) { (T._errs = T._errs || {})['b2' + key] = String(e && e.stack || e); return oldBuilding(key, wTiles, hTiles, col); }
};
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
/* ================= API TAIL: themeInfo, deco for old themes, decoKeys, sheet/scene helpers ================= */
const { DECO } = T._t2;
const INFO = {
  town: ['Town', 'เมือง', '#6a6050', '#7a6a5a', '#d8b448'], ash: ['Ashlands', 'ดินแดนเถ้าถ่าน', '#4a3c34', '#2e2824', '#d8561a'], ruin: ['Ruins', 'ซากปรักหักพัง', '#5a564e', '#6a665e', '#8aa0b8'], keep: ['Keep', 'ป้อมปราการ', '#4a3636', '#5a4040', '#c83a3a'], lair: ['Lair', 'รังมังกร', '#4a3c2a', '#5a4a30', '#e8b838'], arena: ['Arena', 'สังเวียน', '#a8895a', '#8a6a40', '#e84393'],
  forest: ['Whispering Forest', 'ป่ากระซิบ', '#37542c', '#5a4430', '#68b848'], snow: ['Frostfield', 'ทุ่งน้ำแข็ง', '#d8e6f2', '#7e9cc0', '#8ad0f0'], desert: ['Scorched Desert', 'ทะเลทรายร้อน', '#d4b474', '#b88848', '#e8a838'],
  swamp: ['Mirewood Swamp', 'หนองน้ำมืด', '#3c4c2a', '#3a3626', '#a0d830'], coast: ['Sunlit Coast', 'ชายฝั่งแสงแดด', '#e0cc98', '#8a8478', '#38a8d8'], volcano: ['Ember Volcano', 'ภูเขาไฟเพลิง', '#40302e', '#2e2228', '#ff6a1a'],
  crystal: ['Crystal Caverns', 'ถ้ำคริสตัล', '#3a2e5a', '#4c3c78', '#c080ff'], graveyard: ['Graveyard', 'สุสาน', '#3e4a42', '#4e4a56', '#a8e0c8'], meadow: ['Blooming Meadow', 'ทุ่งดอกไม้', '#5a9a40', '#2e6a30', '#f06a8a'],
  canyon: ['Red Canyon', 'หุบเขาแดง', '#b86a40', '#9a4e32', '#f0a060'], jungle: ['Deep Jungle', 'ป่าดงดิบ', '#2a5a2c', '#4a5a40', '#38d878'], icecave: ['Ice Cave', 'ถ้ำน้ำแข็ง', '#8ec0e0', '#5a88b8', '#d0f4ff'],
  mine: ['Abandoned Mine', 'เหมืองร้าง', '#5a4a3a', '#44382e', '#e8a838'], mansion: ['Haunted Mansion', 'คฤหาสน์ผีสิง', '#6a3a2a', '#6a2036', '#d83a5a'], sunken: ['Sunken Temple', 'วิหารใต้น้ำ', '#3a6a78', '#3a6270', '#38d8c8'],
  void: ['The Void', 'ห้วงว่างเปล่า', '#1c1432', '#2a2048', '#a060ff'], sky: ['Sky Isles', 'เกาะลอยฟ้า', '#e0eaf8', '#c0d0ec', '#ffe070'], clockwork: ['Clockwork Citadel', 'นครกลไก', '#6a5030', '#8a6a30', '#e8c040'],
  mushroom: ['Mushroom Grove', 'ป่าเห็ด', '#4a3a5a', '#5a3a6a', '#40e0c0'], autumn: ['Autumn Woods', 'ป่าใบไม้ร่วง', '#8a5a2a', '#6a5a4c', '#e8701c'], sandruin: ['Sand Ruins', 'ซากทราย', '#c8a868', '#b08c50', '#40b8d0'], bog: ['Rotten Bog', 'บึงเน่า', '#3a3426', '#3a3022', '#90b830']
};
T.themeInfo = {}; for (const id in INFO) { const a = INFO[id]; T.themeInfo[id] = { name: { en: a[0], th: a[1] }, ground: a[2], wallc: a[3], accent: a[4], hazard: (DECO[id] && DECO[id].hazardName) || '' }; }
T.themeInfo.ash.hazard = 'lava'; T.themeInfo.ruin.hazard = 'water'; T.themeInfo.keep.hazard = 'blood'; T.themeInfo.lair.hazard = 'lava'; T.themeInfo.arena.hazard = 'blood'; T.themeInfo.town.hazard = 'fountain pool';
const old = {
  ash: { solid: ['tree_ash', 'tree_dead', 'boulder', 'stalagmite'], med: ['rock_a', 'rock_b', 'rubble', 'log_fallen', 'bones_pile', 'campfire'], open: ['rock_c', 'rubble', 'ash_pile'], small: ['grass_ash', 'ash_pile', 'scorch_decal', 'cracks_decal'], wall: ['torch_wall'] },
  ruin: { solid: ['pillar', 'tree_dead', 'boulder'], med: ['pillar_broken', 'pillar_short', 'statue_angel_broken', 'rubble', 'altar'], open: ['rubble', 'rock_a', 'stump'], small: ['grass_tuft_b', 'cracks_decal', 'rock_c', 'bones_pile'], wall: ['torch_wall'] },
  keep: { solid: ['pillar', 'stalagmite'], med: ['brazier', 'chains_hanging', 'cage', 'sarcophagus', 'statue_knight', 'torch_stand', 'banner_red', 'weapon_rack', 'crate', 'barrel', 'spike_trap', 'pedestal'], open: ['crate', 'barrel', 'sack', 'rubble'], small: ['blood_decal_a', 'blood_decal_b', 'bones_pile', 'skull_pile', 'cracks_decal'], wall: ['torch_wall'] },
  lair: { solid: ['pillar', 'obelisk'], med: ['altar', 'banner_gold', 'brazier', 'statue_angel_broken', 'pedestal', 'pillar_short'], open: ['rubble', 'sack_pile', 'gold_pile'], small: ['rubble', 'cracks_decal', 'bones_pile', 'gold_pile'], wall: ['torch_wall'] },
  arena: { solid: ['pillar'], med: ['arena_weapons_rack', 'banner_red', 'arena_post', 'spike_trap', 'torch_stand', 'barrel_pair', 'hay_bale', 'weapon_rack'], open: ['barrel', 'hay_bale', 'sack', 'rock_b'], small: ['blood_decal_a', 'blood_decal_b', 'bones_pile', 'rock_a', 'cracks_decal'], wall: ['torch_wall'] }
};
for (const th in old) if (!DECO[th]) { const o = {}; for (const c in old[th]) o[c] = old[th][c].filter(k => OB[k]); o.hazardName = T.themeInfo[th].hazard; DECO[th] = o; }
for (const [th, lm] of [['coast', 'coast_lighthouse'], ['meadow', 'meadow_windmill'], ['canyon', 'canyon_mesa'], ['sky', 'sky_winged_statue'], ['jungle', 'jungle_giant_tree']]) { const d = DECO[th]; if (d && d.solid.includes(lm)) { const base = d.solid.filter(k => k !== lm); d.solid = base.concat(base, base, [lm]); } }
T.deco = DECO;
T.decoKeys = function (theme) { const d = DECO[theme]; if (!d) return []; const r = []; for (const c of ['solid', 'med', 'open', 'small', 'wall']) for (const k of (d[c] || [])) if (r.indexOf(k) < 0) r.push(k); return r; };
T.townKeys = function () { return { objects: T.decoKeys('town'), buildings: ['castle', 'house_a', 'house_b', 'house_c', 'house_d', 'house_e', 'house_f', 'inn', 'church', 'shop', 'smith', 'stash', 'guild', 'portalhall', 'merc', 'arena', 'quest', 'rewards', 'awaken', 'house', 'gatehouse', 'tower', 'hut'], ground: T.groundNames.slice() }; };
/* sheets: 'objs' with a theme string -> that theme's deco; 'blds' -> town building set; 'ground' -> town ground tiles */
const oldSheet = T.sheet;
const BSIZE = { castle: [14, 8], house_a: [5, 5], house_b: [5, 5], house_c: [4, 4], house_d: [5, 6], house_e: [4, 5], house_f: [6, 5], inn: [7, 6], church: [6, 7], shop: [5, 5], smith: [6, 5], stash: [5, 5], guild: [7, 6], merc: [6, 5], arena: [8, 7], quest: [5, 5], rewards: [5, 5], awaken: [5, 6], house: [5, 5], portalhall: [6, 6], gatehouse: [4, 5], tower: [3, 5], hut: [3, 4] };
T.buildingSizes = BSIZE;
T.sheet = function (kind, theme, sc) {
  try {
    if (kind === 'objs' && typeof theme === 'string') return oldSheet('objs', T.decoKeys(theme), sc);
    if (kind === 'blds') {
      const S = sc || 2, ks = Array.isArray(theme) ? theme : Object.keys(BSIZE), W = 1500, pad = 10; let x = pad, y = pad, rowH = 0; const pos = [];
      for (const k of ks) { const sz = BSIZE[k] || [5, 5], b = T.building(k, sz[0], sz[1]); if (!b) continue; const w = b.width * S + pad; if (x + w > W) { x = pad; y += rowH + pad; rowH = 0; } pos.push([k, b, x, y]); x += w; rowH = Math.max(rowH, b.height * S + 12); }
      const c = cv(W, y + rowH + pad), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#4c8c3a'; g.fillRect(0, 0, W, c.height);
      for (const [k, b, px, py] of pos) { g.drawImage(b, px, py, b.width * S, b.height * S); g.font = '9px monospace'; g.fillStyle = '#fff'; g.fillText(k + ' ' + b.width / 16 + 'x' + b.height / 16, px, py + b.height * S + 9); } return c;
    }
    if (kind === 'ground') {
      const S = sc || 3, c = cv(12 * 16 * S + 20, T.groundNames.length * (16 * S + 6) + 10), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.fillStyle = '#222'; g.fillRect(0, 0, c.width, c.height); let y = 4;
      for (const n of T.groundNames) { if (/_edge$/.test(n)) { const ms = [1, 2, 4, 8, 3, 6, 12, 9, 15, 5, 10, 7]; ms.forEach((m, i) => g.drawImage(T.ground(n, m), 8 + i * 16 * S, y, 16 * S, 16 * S)); } else for (let v = 0; v < 12; v++) g.drawImage(T.ground(n, v), 8 + v * 16 * S, y, 16 * S, 16 * S); y += 16 * S + 6; }
      return c;
    }
    return oldSheet(kind, theme, sc);
  } catch (e) { (T._errs = T._errs || {}).sheet = String(e && e.stack || e); return null; }
};
/* sample scene for a theme: tw x th tiles at 1x, floor + wall ring/blocks + hazard + door + scattered deco + player for scale */
T.scene = function (theme, tw, th, seed) {
  tw = tw || 40; th = th || 25; const c = cv(tw * 16, th * 16), g = c.getContext('2d'); g.imageSmoothingEnabled = false; seed = seed || 1;
  const R = (x, y, k) => H(x, y, (seed * 13 + k) | 0);
  const t = new Uint8Array(tw * th); // 1 wall 2 hazard
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { if (x < 2 || y < 2 || x >= tw - 2 || y >= th - 2) t[y * tw + x] = 1; }
  for (let i = 0; i < 6; i++) { const bx = 4 + floor(R(i, 1, 1) * (tw - 12)), by = 4 + floor(R(i, 2, 1) * (th - 10)), bw = 2 + floor(R(i, 3, 1) * 4), bh = 2 + floor(R(i, 4, 1) * 3); if (i < 3) for (let y = by; y < by + bh && y < th - 3; y++) for (let x = bx; x < bx + bw && x < tw - 3; x++) t[y * tw + x] = 1; }
  const hx = 24, hy = 12; for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) if ((x * x) / 16 + (y * y) / 4 <= 1.1) t[(hy + y) * tw + hx + x] = 2;
  const at = (x, y) => (x < 0 || y < 0 || x >= tw || y >= th) ? 1 : t[y * tw + x], fl = (x, y) => at(x, y) !== 1;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) { const v = at(x, y); if (v === 1) { const m = (fl(x, y - 1) ? 1 : 0) | (fl(x + 1, y) ? 2 : 0) | (fl(x, y + 1) ? 4 : 0) | (fl(x - 1, y) ? 8 : 0); g.drawImage(T.wall(theme, m, floor(R(x, y, 5) * 3)), x * 16, y * 16); } else if (v === 2) { g.drawImage(T.hazard(theme, 0), x * 16, y * 16); if (T.bank25) { const bk = T.bank25(theme, (at(x, y - 1) !== 2 ? 1 : 0) | (at(x + 1, y) !== 2 ? 2 : 0) | (at(x, y + 1) !== 2 ? 4 : 0) | (at(x - 1, y) !== 2 ? 8 : 0), 3); if (bk) g.drawImage(bk, x * 16, y * 16); } } else { g.drawImage(T.floor(theme, floor(R(x, y, 9) * 64)), x * 16, y * 16); } }
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) if (at(x, y) === 0) { let m = 0; if (at(x, y - 1) === 1) m |= 1; if (at(x + 1, y) === 1) m |= 2; if (at(x, y + 1) === 1) m |= 4; if (at(x - 1, y) === 1) m |= 8; if (m) { try { const s = T.floorShade(theme, m); if (s) g.drawImage(s, x * 16, y * 16); } catch (e) { } } }
  g.drawImage(T.door(theme, false), 10 * 16, 1 * 16);
  if (T.cap25) for (let y = 1; y < th; y++) for (let x = 0; x < tw; x++) if (at(x, y) === 1 && fl(x, y - 1) && !(x === 10 && y === 1)) { const cp = T.cap25(theme, (fl(x + 1, y) ? 2 : 0) | (fl(x - 1, y) ? 8 : 0), floor(R(x, y, 5) * 3)); if (cp) g.drawImage(cp, x * 16, y * 16 - (T.CAPH || 6)); }
  const d = DECO[theme] || { solid: [], med: [], open: [], small: [], wall: [] }, pts = [];
  const put = (list, n, k) => { if (!list || !list.length) return; for (let i = 0, tries = 0; i < n && tries < 400; tries++) { const x = 3 + floor(R(tries, i, k) * (tw - 6)), y = 3 + floor(R(tries, i, k + 1) * (th - 6)); if (at(x, y) !== 0 || pts.some(p => abs(p[0] - x) < 2 && abs(p[1] - y) < 2)) continue; if ((x - 20) ** 2 + (y - 14) ** 2 < 6) continue; pts.push([x, y]); const key = list[floor(R(x, y, k + 2) * list.length)]; pts[pts.length - 1].push(key); i++; } };
  put(d.solid, 8, 20); put(d.med, 8, 30); put(d.open, 6, 40);
  const small = []; for (let i = 0; i < 24; i++) { const x = 3 + floor(R(i, 7, 50) * (tw - 6)), y = 3 + floor(R(i, 8, 50) * (th - 6)); if (at(x, y) === 0 && d.small && d.small.length) small.push([x, y, d.small[floor(R(x, y, 51) * d.small.length)]]); }
  const all = pts.concat(small).sort((a, b) => a[1] - b[1]);
  for (const [x, y, k] of all) T.drawObj(g, k, x * 16 + 8, y * 16 + 13, 0);
  try { SB.Sprites.draw(g, 'player_swordsman', 'idle', 0, 20 * 16 + 8, 14 * 16 + 14, false, false, { dir: 'r', noShadow: true }); } catch (e) { }
  return c;
};
})();
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt, ceil = Math.ceil;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const COL = {
  forest: { f: '#37542c', w: '#5a4430', wt: '#2a5424' }, snow: { f: '#d8e6f2', w: '#7e9cc0', wt: '#6a82ac' }, desert: { f: '#d4b474', w: '#b88848', wt: '#e0c488' },
  swamp: { f: '#3c4c2a', w: '#3a3626', wt: '#26401a' }, coast: { f: '#e0cc98', w: '#8a8478', wt: '#a89c88' }, volcano: { f: '#40302e', w: '#2e2228', wt: '#3c2a2c' },
  crystal: { f: '#3a2e5a', w: '#4c3c78', wt: '#6a58a0' }, graveyard: { f: '#3e4a42', w: '#4e4a56', wt: '#5a5a64' }, meadow: { f: '#5a9a40', w: '#2e6a30', wt: '#3e8a3c' },
  canyon: { f: '#b86a40', w: '#9a4e32', wt: '#7a3a28' }, jungle: { f: '#2a5a2c', w: '#4a5a40', wt: '#1e4a28' }, icecave: { f: '#8ec0e0', w: '#5a88b8', wt: '#3c68a4' },
  mine: { f: '#5a4a3a', w: '#44382e', wt: '#2e2822' }, mansion: { f: '#6a3a2a', w: '#6a2036', wt: '#2e1a16' }, sunken: { f: '#46808a', w: '#3a6270', wt: '#0c2c36' },
  void: { f: '#30245a', w: '#2a2048', wt: '#07040f' }, sky: { f: '#e0eaf8', w: '#c0d0ec', wt: '#4468b0' }, clockwork: { f: '#6a5030', w: '#8a6a30', wt: '#5a5a64' },
  mushroom: { f: '#4a3a5a', w: '#5a3a6a', wt: '#8a4a98' }, autumn: { f: '#8a5a2a', w: '#6a5a4c', wt: '#c8581c' }, sandruin: { f: '#c8a868', w: '#b08c50', wt: '#d8bc7c' }, bog: { f: '#3a3426', w: '#3a3022', wt: '#2a3418' }
};
for (const id in COL) {
  if (!PT.floor[id] || !PT.face[id]) { console && 0; continue; }
  registerTheme(id, { f: COL[id].f, w: COL[id].w, wt: COL[id].wt, floor: PT.floor[id], face: PT.face[id], top: PT.top[id], hazard: PT.hz[id] || ((P, f, s) => hzWater(P, f, K.HPAL.water.map(C), s)), door: PT.door[id] || {} });
}
})();
/* ================= MAPQA: recoloured theme variants + landmark objects (same art, different palette) =================
   SB.Tiles.variant(id, base, o) registers a tileset id that renders `base` recoloured. o: {hue,sat,lum,tint:[r,g,b,a]} for ordinary pixels,
   o.hot = transform for glowing (lava/fire) pixels, o.hz = transform for the hazard tile. Objects: SB.Tiles.recolorObj(newKey, baseKey, o).
   Variant decoration sets: SB.Tiles.deco[id] = recoloured copies ('<id>:<key>') of the base theme's sets.                                   */
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit || !T.ext) return;
const K = T._kit, TD = K.TD, EXT = T.ext, OB = K.OB, OBK = K.OBK, DECO = T.deco = T.deco || {};
function recolor(src, o, fr) {
  if (!src || !o) return src;
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; const g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
  const mk = q => { q = q || {}; const h = -(q.hue || 0) * Math.PI / 180; return { co: Math.cos(h), si: Math.sin(h), sat: q.sat == null ? 1 : q.sat, lum: q.lum == null ? 1 : q.lum, t: q.tint || null, add: q.add || 0 }; };
  const A = mk(o), B = o.hot ? mk(o.hot) : null;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    let r = d[i], gg = d[i + 1], b = d[i + 2], X = A;
    if (B) { const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b); if (mx > 150 && r >= mx - 2 && r > b * 1.7 && (mx - mn) / mx > .4) X = B; }
    const Y = .299 * r + .587 * gg + .114 * b, I = .596 * r - .274 * gg - .322 * b, Q = .211 * r - .523 * gg + .312 * b;
    const I2 = (I * X.co - Q * X.si) * X.sat, Q2 = (I * X.si + Q * X.co) * X.sat, Y2 = Y * X.lum + X.add;
    r = Y2 + .956 * I2 + .621 * Q2; gg = Y2 - .272 * I2 - .647 * Q2; b = Y2 - 1.106 * I2 + 1.703 * Q2;
    if (X.t) { const a = X.t[3]; r += (X.t[0] - r) * a; gg += (X.t[1] - gg) * a; b += (X.t[2] - b) * a; }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r; d[i + 1] = gg < 0 ? 0 : gg > 255 ? 255 : gg; d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  g.putImageData(id, 0, 0); return c;
}
T.recolor = recolor;
T.recolorObj = function (key, base, o) {
  if (OB[key]) return true; const info = T.obj(base); if (!info) return false; const d0 = OB[base];
  OB[key] = { key, w: d0.w, h: d0.h, n: d0.n, fps: d0.fps, ax: d0.ax, ay: d0.ay, nol: d0.nol, fn: d0.fn, info: { cv: recolor(info.cv, o), w: info.w, h: info.h, frames: info.frames, fps: info.fps, ax: info.ax, ay: info.ay } };
  OBK.push(key); return true;
};
/* tileset variant: the base theme's art through a colour transform (lazy: canvases are only recoloured when first requested) */
T.variant = function (id, base, o) {
  if (!TD[base]) return false;
  TD[id] = TD[base];
  const hz = o.hz || o;
  EXT[id] = {
    floor: v => recolor(T.floor(base, v), o), wall: (mask, v) => recolor(T.wall(base, mask, v), o),
    hazard: f => recolor(T.hazard(base, f), hz), door: op => recolor(T.door(base, op), o)
  };
  if (T.themeInfo && T.themeInfo[base]) T.themeInfo[id] = Object.assign({}, T.themeInfo[base]);
  Object.defineProperty(DECO, id, { configurable: true, enumerable: true, get() { /* built on first use: recolouring ~15 objects per variant is not done at load time */
    const bd = DECO[base], nd = { hazardName: bd ? bd.hazardName : '', solid: [], med: [], open: [], small: [], wall: [] };
    if (bd) for (const cat of ['solid', 'med', 'open', 'small', 'wall']) for (const k of (bd[cat] || [])) { const nk = id + ':' + k; nd[cat].push(T.recolorObj(nk, k, o.deco || o) ? nk : k); }
    Object.defineProperty(DECO, id, { value: nd, writable: true, enumerable: true, configurable: true }); return nd;
  }, set(v) { Object.defineProperty(DECO, id, { value: v, writable: true, enumerable: true, configurable: true }); } });
  return true;
};
/* VOID x4 and VOLCANO x3 (ids are stable: zones reference them via Z.opt.tset) */
T.variant('void_a', 'void', { hue: -48, sat: 1.15, lum: 1.12, hz: { hue: -55, sat: 1.25, lum: 1.2 } });             // Shattered Rift: electric blue
T.variant('void_b', 'void', { hue: 72, sat: 1.3, lum: .92, tint: [70, 0, 30, .12], hz: { hue: 78, sat: 1.4, lum: 1.0 } }); // Abyssal Rift: crimson
T.variant('void_c', 'void', { hue: 0, sat: .1, lum: 1.28, add: 4, hz: { hue: 0, sat: .12, lum: 1.1 } });             // Rift of Nothing: silver-white
T.variant('void_d', 'void', { hue: -118, sat: .95, lum: .98, hz: { hue: -125, sat: 1.1, lum: 1.1 } });            // Edge of Oblivion: teal
T.variant('volcano_a', 'volcano', { hue: 0, sat: .5, lum: .82, tint: [34, 44, 86, .38], hot: { hue: 24, sat: 1, lum: 1.28 }, hz: { hue: 24, sat: .95, lum: 1.3 } }); // Magma Heart: obsidian + white-gold magma
T.variant('sky_a', 'sky', { hue: 108, sat: .85, lum: 1.12, hz: { hue: 108, sat: .9 } });                             // Aether Isles: dusk-gold sky
T.variant('mine_a', 'mine', { hue: -25, sat: .7, lum: .78, tint: [30, 50, 120, .34], hz: { hue: -20, sat: 1.2, lum: .9 } });  // Deepdelve: cold dark rock
T.variant('icecave_a', 'icecave', { hue: 48, sat: 1.25, lum: .9, hz: { hue: 48, sat: 1.2, lum: .85 } });                 // Frozen Abyss: deep violet-blue ice
T.variant('clockwork_a', 'clockwork', { hue: 22, sat: .8, lum: .86, tint: [40, 80, 70, .2], hz: { hue: 20, sat: 1.0 } });  // Gearworks Depths: verdigris brass
T.variant('canyon_a', 'canyon', { hue: 8, sat: .4, lum: 1.12, tint: [230, 220, 200, .18], hz: { hue: 0, sat: .6, lum: 1.0 } }); // Dragonbone Gorge: bleached bone sandstone
T.variant('graveyard_a', 'graveyard', { hue: -45, sat: 1.0, lum: .82, tint: [50, 20, 70, .2], hz: { hue: -50, sat: 1.1 } });  // Black Chapel Crypts: violet dark
T.variant('jungle_a', 'jungle', { hue: 38, sat: .85, lum: 1.02, tint: [200, 170, 80, .1], hz: { hue: 30, sat: 1.0, lum: .95 } }); // Temple of Vines: overgrown gold
T.variant('volcano_b', 'volcano', { hue: 0, sat: .75, lum: .9, tint: [70, 24, 40, .28], hot: { hue: -30, sat: 1.0, lum: .8 }, hz: { hue: -30, sat: .95, lum: .68 } }); // Hellmouth: blood rock + violet hellfire
})();
/* ===== tiles25: 2.5D (oblique) shading layer. Wraps T.wall / T.floorShade (post-process of whatever the theme painter returns) and adds
   T.cap25 (lit wall-top lip drawn OVER the floor tile north of a wall, y-sorted with entities so actors behind a wall are occluded),
   T.bank25 (depth/bank overlay for hazard tiles) and T.shadow25. Kill switch: SB.cfg25.on = false (then rebake). Never throws: on error the original tile is returned. */
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T.wall || T.wall25) return;
const cfg = SB.cfg25 = SB.cfg25 || { on: true };
const CAPH = T.CAPH = 6; /* height (px) of the wall-top lip that spills onto the floor tile north of a wall */
const W0 = T.wall, FS0 = T.floorShade;
const memo = {}; let depth = 0;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const cl = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
function stats(cv) { const g = cv.getContext('2d'), d = g.getImageData(0, 0, cv.width, cv.height).data; let r = 0, gg = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 100) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } n = n || 1; r /= n; gg /= n; b /= n; return [r, gg, b, .299 * r + .587 * gg + .114 * b]; }
function raw(th, mask, v) { depth++; try { return W0(th, mask, v); } finally { depth--; } }
const TS_ = {}; /* per-theme top/face stats */
function themeStats(th) {
  if (TS_[th]) return TS_[th];
  const f = raw(th, 4 | 1, 0), t = raw(th, 1, 0), fs = stats(f), ts = stats(t), fl = [0, 3, 6, 9].map(v => stats(T.floor(th, v))), fa = [0, 1, 2].map(i => (fl[0][i] + fl[1][i] + fl[2][i] + fl[3][i]) / 4);
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), ds = dist(ts, fa), MIN = 54, lumF = .299 * fa[0] + .587 * fa[1] + .114 * fa[2], darker = ts[3] < lumF;
  /* the top face must stay clearly different from the floor (the maps' wall/floor contrast was tuned on purpose): themes that already contrast keep their
     own colours (just sunlit); the others get their top lifted toward a lit version of the face colour, pushed away from the floor until it reads */
  let mode = 'keep', tg = null;
  if (ds < MIN) {
    mode = 'lift'; tg = ts.slice(0, 3); /* same hue as the original top, just lit: scale brightness up until it reads against the floor */
    for (let st = 1; st <= 10 && dist(tg, fa) < MIN; st++) tg = [0, 1, 2].map(i => Math.min(255, ts[i] * (1 + .13 * st) + 7 * st));
  }
  return TS_[th] = { f: fs, t: ts, fa, mode, tg, darker };
}
/* kind: 'face' | 'top' | 'cap' ; returns a fresh canvas */
function shade(src, th, mask, kind) {
  const S = themeStats(th), w = src.width, h = src.height, c = mk(w, h), g = c.getContext('2d');
  g.drawImage(src, 0, 0); const im = g.getImageData(0, 0, w, h), d = im.data;
  const E = !!(mask & 2), Wf = !!(mask & 8), Nf = !!(mask & 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] === 0) continue;
    let r = d[i], gg = d[i + 1], b = d[i + 2];
    if (kind === 'top' || kind === 'cap') {
      if (S.mode === 'lift') { const k = 1.25; r = S.tg[0] + (r - S.t[0]) * k; gg = S.tg[1] + (gg - S.t[1]) * k; b = S.tg[2] + (b - S.t[2]) * k; }
      else if (S.darker) { r *= .97; gg *= .97; b *= .97; } /* already darker than the floor: never lighten it toward the floor colour */
      else { r = r * 1.06 + 5; gg = gg * 1.06 + 5; b = b * 1.06 + 6; }
      /* sunlit: slightly warm, gentle gradient (north/west brighter) */
      const lt = 1 + .06 * (1 - x / 15) * .5 + .05 * (1 - y / 15) * (kind === 'top' ? .6 : .3); r *= lt; gg *= lt; b *= lt;
      /* side faces: east edge in shadow, west edge lit */
      if (E) { if (x === 15) { r *= .52; gg *= .52; b *= .55; } else if (x === 14) { r *= .8; gg *= .8; b *= .83; } }
      if (Wf) { if (x === 0) { r = r * 1.3 + 14; gg = gg * 1.3 + 14; b = b * 1.25 + 12; } else if (x === 1) { r = r * 1.1 + 4; gg = gg * 1.1 + 4; b = b * 1.08 + 4; } }
      if (kind === 'cap') { if (y === 0) { r *= .3; gg *= .3; b *= .34; } else if (y === 1) { r = r * 1.28 + 22; gg = gg * 1.28 + 22; b = b * 1.22 + 18; } else if (y === 2) { r *= 1.08; gg *= 1.08; b *= 1.06; } }
    } else { /* front (south-facing) face: darker, light lip on top, base occlusion at the bottom */
      let k = .8;
      if (y === 0) { r = r * 1.3 + 26; gg = gg * 1.3 + 24; b = b * 1.25 + 20; k = 1; }
      else if (y === 1) k = .52;
      else if (y === 2) k = .66;
      else if (y >= 12) k = .8 * (1 - .13 * (y - 11));
      r *= k; gg *= k; b *= k;
      /* sunlit tint lower, cooler in shade */
      if (E) { if (x === 15) { r *= .5; gg *= .5; b *= .54; } else if (x === 14) { r *= .72; gg *= .72; b *= .76; } else if (x === 13) { r *= .88; gg *= .88; b *= .9; } }
      if (Wf) { if (x === 0) { r = r * 1.45 + 18; gg = gg * 1.45 + 16; b = b * 1.4 + 14; } else if (x === 1) { r = r * 1.18 + 5; gg = gg * 1.18 + 5; b = b * 1.15 + 5; } }
    }
    d[i] = cl(r); d[i + 1] = cl(gg); d[i + 2] = cl(b);
  }
  g.putImageData(im, 0, 0); return c;
}
T.wall25 = function (theme, mask, variant) {
  try {
    if (!cfg.on || depth > 0) return W0(theme, mask, variant);
    mask &= 15; const v = (variant | 0) % 3, th = theme, key = th + '|' + mask + '|' + v; if (memo[key]) return memo[key];
    const orig = raw(theme, mask, variant); if (!orig) return orig;
    return memo[key] = shade(orig, th, mask, (mask & 4) ? 'face' : 'top');
  } catch (e) { (T._errs = T._errs || {}).wall25 = String(e && e.stack || e); return W0(theme, mask, variant); }
};
T.wall = function (theme, mask, variant) { return depth > 0 || !cfg.on ? W0(theme, mask, variant) : T.wall25(theme, mask, variant); };
/* the lit top-face lip over the floor tile north of a wall tile. mask: bits 2 (E) / 8 (W) = floor beside. returns a 16 x CAPH canvas */
T.cap25 = function (theme, mask, variant) {
  try {
    if (!cfg.on) return null; const side = mask & 10, v = (variant | 0) % 3, key = 'c' + theme + '|' + side + '|' + v; if (memo[key]) return memo[key];
    const topTile = raw(theme, 1 | side, v); if (!topTile) return null;
    const strip = mk(16, CAPH); strip.getContext('2d').drawImage(topTile, 0, 0, 16, CAPH, 0, 0, 16, CAPH);
    return memo[key] = shade(strip, theme, 1 | side, 'cap');
  } catch (e) { (T._errs = T._errs || {}).cap25 = String(e && e.stack || e); return null; }
};
/* floor shading next to walls: stronger, directional (light from the north-west: shadows fall south and east of walls) */
T.floorShade = function (theme, mask) {
  const base = FS0 ? FS0(theme, mask) : null; if (!base || !cfg.on) return base;
  try {
    mask &= 15; const key = 'fs' + theme + '|' + mask; if (memo[key]) return memo[key];
    const c = mk(16, 16), g = c.getContext('2d'); g.drawImage(base, 0, 0);
    const col = '0,0,0'; /* extra cast shadow: south of a north wall (rows 4-8) and east of a west wall (cols 3-6) */
    if (mask & 1) { [[4, .2], [5, .15], [6, .1], [7, .06], [8, .03]].forEach(([y, a]) => { g.fillStyle = 'rgba(' + col + ',' + a + ')'; g.fillRect(0, y, 16, 1); }); }
    if (mask & 8) { [[3, .12], [4, .09], [5, .06], [6, .03]].forEach(([x, a]) => { g.fillStyle = 'rgba(' + col + ',' + a + ')'; g.fillRect(x, 0, 1, 16); }); }
    if ((mask & 9) === 9) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(1, 1, 5, 5); }
    return memo[key] = c;
  } catch (e) { return base; }
};
/* hazard depth: overlay for a hazard tile. mask bits N=1 E=2 S=4 W=8 = that neighbour is NOT hazard (a bank). Drawn after the animated hazard frame. */
const HZC = {};
const FLC = {}; function floorTint(th) { if (FLC[th]) return FLC[th]; let s; try { s = stats(T.floor(th, 0)); } catch (e) { s = [90, 80, 70, 80]; } return FLC[th] = s; }
function hzTint(th) { if (HZC[th]) return HZC[th]; let s; try { s = stats(T.hazard(th, 0)); } catch (e) { s = [90, 110, 130, 100]; } return HZC[th] = s; }
T.bank25 = function (theme, mask, lvl) {
  try {
    lvl = lvl | 0; if (!cfg.on) return null; mask &= 15; if (!mask && !lvl) return null; const key = 'b' + theme + '|' + mask + '|' + lvl; if (memo[key] !== undefined) return memo[key];
    const c = mk(16, 16), g = c.getContext('2d'), S = hzTint(theme), rim = 'rgba(' + cl(S[0] * .5 + 150) + ',' + cl(S[1] * .5 + 150) + ',' + cl(S[2] * .5 + 150) + ',';
    const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    if (lvl) px(0, 0, 16, 16, 'rgba(6,4,10,' + (lvl * .04).toFixed(3) + ')'); /* depth: deeper (further from the bank) = darker; also breaks up the tile repetition */
    if (mask & 1) { /* far bank: the earth/stone wall dropping into the pool (colour from the theme's floor), then the waterline */
      const F = floorTint(theme), bc = (k, a) => 'rgba(' + cl(F[0] * k) + ',' + cl(F[1] * k) + ',' + cl(F[2] * k) + ',' + a + ')';
      px(0, 0, 16, 1, bc(.8, 1)); px(0, 1, 16, 1, bc(.5, 1)); px(0, 2, 16, 2, bc(.36, 1)); px(0, 4, 16, 1, bc(.26, 1)); px(0, 5, 16, 1, 'rgba(6,4,8,.55)'); px(0, 6, 16, 1, 'rgba(6,4,8,.3)'); px(0, 7, 16, 1, 'rgba(6,4,8,.12)');
      for (let x = (theme.length & 3); x < 16; x += 4) px(x, 2, 1, 2, bc(.5, 1)); /* a few cracks / roots so it is not a flat bar */
    }
    if (mask & 8) { px(0, 0, 1, 16, 'rgba(8,6,6,.75)'); px(1, 0, 1, 16, 'rgba(8,6,6,.5)'); px(2, 0, 1, 16, 'rgba(8,6,6,.28)'); px(3, 0, 1, 16, 'rgba(8,6,6,.1)'); }
    if (mask & 2) { px(15, 0, 1, 16, 'rgba(8,6,6,.55)'); px(14, 0, 1, 16, 'rgba(8,6,6,.3)'); px(13, 0, 1, 16, 'rgba(8,6,6,.12)'); }
    if (mask & 4) { px(0, 15, 16, 1, rim + '.5)'); px(0, 14, 16, 1, rim + '.18)'); } /* near rim catches the light */
    if ((mask & 9) === 9) px(1, 1, 3, 3, 'rgba(8,6,6,.25)');
    return memo[key] = c;
  } catch (e) { return null; }
};
/* hazard frame + its bank/depth overlay pre-composited (one drawImage per tile per frame) */
T.hzComp = function (theme, f, mask, lvl) {
  const base = T.hazard(theme, f); if (!cfg.on) return base; const bk = T.bank25(theme, mask, lvl); if (!bk || !base) return base;
  const key = 'hz' + theme + '|' + (f & 3) + '|' + mask + '|' + lvl; if (memo[key]) return memo[key];
  const c = mk(16, 16), g = c.getContext('2d'); g.drawImage(base, 0, 0); g.drawImage(bk, 0, 0); return memo[key] = c;
};
/* gallery: the sheet of a single theme also shows the 2.5D layers (wall-top lips over a floor tile, hazard banks at several depths) */
(function () {
  const S0 = T.sheet; if (!S0) return;
  T.sheet = function (kind, theme, sc) {
    const c = S0.apply(this, arguments);
    try {
      if (kind !== 'tiles' || !c || !cfg.on || !theme || !T.themes.includes(theme) && !(T.ext && T.ext[theme])) return c;
      const g = c.getContext('2d'), S = 3, s2 = S / 1.5, y0 = 3 * (16 * s2 + 3) + 10; g.imageSmoothingEnabled = false;
      g.fillStyle = '#9a9aa8'; g.font = '9px monospace'; g.fillText('2.5D: wall-top lips (over the floor tile north of a wall) / hazard banks (depth 0, 4, 8)', 2, y0 - 2);
      let x = 0; for (const side of [0, 2, 8, 10]) for (let v = 0; v < 3; v++) { const cp = T.cap25(theme, side, v); g.drawImage(T.floor(theme, v), x, y0, 32, 32); g.drawImage(T.wall(theme, 1 | side, v), x, y0 + 32, 32, 32); if (cp) g.drawImage(cp, x, y0 + 32 - T.CAPH * s2, 32, T.CAPH * s2); x += 34; }
      const y1 = y0 + 70; x = 0; for (const mk of [1, 2, 4, 8, 15, 9]) for (const lv of [0, 4, 8]) { g.drawImage(T.hzComp(theme, 0, mk, lv), x, y1, 16 * s2, 16 * s2); x += 16 * s2 + 2; }
    } catch (e) { }
    return c;
  };
})();
/* soft ground shadow ellipse (cached) */
T.shadow25 = function (rx, ry, a) {
  const key = 'e' + rx + '|' + ry + '|' + a; if (memo[key]) return memo[key];
  const w = Math.ceil(rx * 2 + 2), h = Math.ceil(ry * 2 + 2), c = mk(w, h), g = c.getContext('2d');
  for (let k = 0; k < 3; k++) { const f = 1 - k * .22; g.fillStyle = 'rgba(0,0,0,' + (a / 3) + ')'; g.beginPath(); g.ellipse(w / 2, h / 2, Math.max(1, rx * f), Math.max(1, ry * f), 0, 0, 6.2832); g.fill(); }
  return memo[key] = c;
};
})();
