/* SINBOUND tiles2: 22 new tile themes + their object sets + town assets + buildings. Generated in code, baked lazily per theme/key.
   Uses the helper kit exported by tiles.js (SB.Tiles._kit). Deterministic, no Math.random.

   ============================ KEY TABLE (for the MAPS agent) ============================
   SCALE: player ~27px tall, tile 16px. Objects are canvases drawn with SB.Tiles.drawObj(ctx,key,x,y,t) where (x,y) = the FOOT/BASE point
   (bottom-centre of the object, on the ground). For tile (tx,ty) the usual base point is (tx*16+8, ty*16+15). SB.Tiles.obj(key) -> {cv,w,h,frames,fps,ax,ay}|null (always guard).
   Block-type objects (solid) visually occupy about ceil(w/16) tiles wide; collision is up to the map code (use 1 tile for trees/rocks, w/16 for big ones).

   THEMES (ids): old  town ash ruin keep lair arena
                 new  forest snow desert swamp coast volcano crystal graveyard meadow canyon jungle icecave mine mansion sunken void sky clockwork mushroom autumn sandruin bog
   API per theme (all 22 new + 6 old): SB.Tiles.floor(theme,v) floorShade(theme,mask) wall(theme,mask,v) hazard(theme,frame) door(theme,open)
   SB.Tiles.themeInfo[theme] = {name:{en,th}, ground:'#rrggbb', wallc:'#rrggbb', accent:'#rrggbb', hazard:{en,th}}   (minimap / world map colours)
   SB.Tiles.deco[theme] = {solid:[keys], med:[keys], open:[keys], small:[keys], wall:[keys], hazardName:'water'|'lava'|...}   (old themes included; keys are SB.Tiles.obj keys)
   Every key of deco[theme] is prefixed '<theme>_' for the 22 new themes (old themes list their legacy keys). SB.Tiles.decoKeys(theme) -> flat array.

   BUILDINGS: SB.Tiles.building(key, wTiles, hTiles[, roofColour]) -> canvas (wTiles*16 x hTiles*16) drawn at the footprint's TOP-LEFT (tx*16, ty*16).
     The facade fills the whole rectangle; the DOOR is at the bottom centre (door ~14x24px; door bottom = rect bottom-3px; the entrance stoop is the bottom row).
     Any size >= 4x4 works (tiny sizes are clamped); recommended sizes (w x h tiles):
       castle 14x8 (central gate: opening 2 tiles wide at tx=6..7 (0-based), drawbridge runs down the bottom 2 rows; towers at both ends; banners)
       house_a 5x5 (red gable, timber)      house_b 5x5 (blue slate, stone, chimney)   house_c 4x4 (thatched green cottage)
       house_d 5x6 (tall 2-storey, orange tiles, balcony)   house_e 4x5 (purple/teal, flower box)   house_f 6x5 (long house, brown roof, annex)
       inn 7x6   church 6x7   shop 5x5   smith 6x5   stash 5x5   guild 7x6   merc 6x5   arena 8x7   quest 5x5   rewards 5x5   awaken 5x6   house 5x5   portalhall 6x6 (legacy, kept)
       extra: tower 3x6  gatehouse 4x5  hut 3x4  windmill 5x7 (animated sails are NOT animated: static)  farmhouse 6x5  tavern = inn  lighthouse 3x8  tent_big 4x4  dock 6x3
   GROUND TILES for the town (tile images, 16x16): SB.Tiles.ground(name, v)  -- name: 'grass' v0..11, 'road' v0..11 (cobbled), 'plaza' v0..11 (pale paving), 'plaza_ring' v0..11 (gold/dark ring pattern),
       'yard' v0..11 (training-yard packed sand with chalk marks), 'flowerfield' v0..11, 'road_edge'/'plaza_edge'/'yard_edge' with v=mask (bits N=1 E=2 S=4 W=8 = that neighbour is NOT road/plaza/yard; draws kerb + grass fringe).
       SB.Tiles.townDeco keys are in deco.town below (prefix town_).
   (town object keys + footprint sizes are filled in below as the art is finished)
   ========================================================================================= */
(function () {'use strict';
const SB = window.SB = window.SB || {};
const T = SB.Tiles = SB.Tiles || {};
if (!T._kit) return;
const K = T._kit;
const { Pn, RP, C, pk, mix, lite, dark, H, wn, sd, md, bay, lit, tone, cv, blit, pcv, strip, memo, def, gs, lump, rock, wood, metal, nail, flame, litglow, ember, blades, stoneBlk, pillarShaft, capital, sack, barrel, banner2, fpost, shingles, wallFill, timber, bwin, bdoor, steps, coinSign, anvilGlyph, mugGlyph, shield, swordsX, bglow, skull, bone, crystal, noiseBase, grain, crack, pebbles, blob, cob, TD, THEMES, OB, OBK, HPAL, hzMolten, hzSwamp, hzWater, hzBlood, mkBuilding, BCFG, atan2s, EXT, TAU } = K;
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt;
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
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt;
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
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 6, 4); if (n > .62 - y * .008) P.px(x, y, mix(P.get(x, y), al[n > .74 ? 3 : 2], .8)); }
  for (let i = 0; i < 4; i++) { const x = 1 + floor(H(i, 1, s) * 14), y = 8 + floor(H(i, 2, s) * 6); wp(P, x, y, '#d8f0e8'); wp(P, x + 1, y, '#9ac0b8'); }
  for (let x = 0; x < 16; x++) if (H(x, v, s + 3) < .3) { const l = 3 + floor(H(x, 2, s) * 4); for (let j = 0; j < l; j++) wp(P, x, 1 + j, j === l - 1 ? '#6ad8a0' : '#2a8a60'); }
  foot(P, rp, 2);
};
TP.sunken = (P, rp, s, v) => { clump(P, RP('#2e6a68'), s, 4, { gap: 1 }); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i === 0 ? '#f08aa0' : '#7ae8c8'); } };
/* ---------------- void: obsidian panels with glowing seams ---------------- */
F.void = (P, rp, s, v) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 4); let c = mix(rp[2], n < .5 ? rp[1] : rp[3], abs(n - .5) * .8); const u = x % 8, w = y % 8; if (u === 0 || w === 0 || (u === 7 && w > 0)) c = rp[0]; else if (u === 1 || w === 1) c = mix(c, rp[3], .25); P.px(x, y, c); }
  const g = ['#6a40e8', '#b090ff'];
  for (let x = 0; x < 16; x++) { if (H(x >> 1, v, s) < .55) wp(P, x, 8, g[x % 3 ? 0 : 1]); }
  for (let y = 0; y < 16; y++) { if (H(y >> 1, v, s + 1) < .45) wp(P, 7, y, g[y % 3 ? 0 : 1]); }
  wp(P, 7, 8, '#fff');
  foot(P, rp, 1);
};
TP.void = (P, rp, s, v) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s, 8) * .6 + wn(x, y, s + 2, 4) * .4; P.px(x, y, mix(rp[1], n > .55 ? '#3a2468' : rp[0], abs(n - .5) * .8)); } for (let i = 0; i < 5; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i % 2 ? '#fff' : '#b090ff'); } };
/* ---------------- sky: marble cloud blocks, gold trim ---------------- */
F.sky = (P, rp, s, v) => {
  K.cob(P, rp, s, [8, 8], 6, 4, false, mix(rp[0], rp[1], .2), .35);
  for (let i = 0; i < 2; i++) { let x = 1 + floor(H(i, 1, s) * 14); for (let y = 1; y < 15; y++) { wp(P, x, y, mix(gp(P, x, y), '#a8b8d8', .5)); x += H(i, y, s + 4) < .3 ? 1 : H(i, y, s + 4) > .7 ? -1 : 0; } }
  P.hl(0, 1, 16, '#f0d878'); P.hl(0, 2, 16, '#b89838'); P.hl(0, 8, 16, '#d8c070');
  const cl = RP('#ffffff'); for (let x = 0; x < 16; x++) { const h = 1 + floor(H(x >> 1, v, s + 6) * 3); for (let j = 0; j < h; j++) P.px(x, 15 - j, j === h - 1 ? '#ffffff' : '#dfe8f8'); }
};
TP.sky = (P, rp, s, v) => { clump(P, RP('#f0f6ff'), s, 3, { gap: .6, nz: .15 }); };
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
  const iv = ['#b8321c', '#d8661c', '#e8a02c'];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 6, 4); if (n > .58 + y * .015) P.px(x, y, iv[n > .78 ? 2 : n > .68 ? 1 : 0]); }
  for (let i = 0; i < 4; i++) wp(P, 1 + floor(H(i, 1, s) * 14), 12 + floor(H(i, 2, s) * 3), iv[i % 3]);
  foot(P, rp, 1);
};
TP.autumn = (P, rp, s, v) => { clump(P, RP('#c8581c'), s, 4, { gap: .9, bias: .05 }); for (let i = 0; i < 3; i++) wp(P, floor(H(i, 1, s) * 16), floor(H(i, 2, s) * 16), ['#f0b838', '#e8e048', '#8a2a14'][i]); };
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
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const FL = PT.floor;
const det = (P, rp, s, d, list, c) => { if (d > 0 && list[d - 1]) { const [n, o] = typeof list[d - 1] === 'string' ? [list[d - 1], c] : list[d - 1]; DL[n](P, rp, s + 11 * d, o || c); } };
/* each: (P, rp, s, v, d) ; d = detail index 0..7 */
FL.forest = (P, rp, s, v, d) => { bGrass(P, rp, s, 38, 3, [rp[1], mix(rp[3], '#6aa84a', .3), mix(rp[4], '#a0d070', .3)]); det(P, rp, s, d, ['leaves', 'patchD', 'shroom', 'patchL', 'twig', 'flowers', 'pebbles'], { a: ['#8a5a2a', '#b87a30', '#a04a20'], k: '#4a3620', l: '#7ab050' }); if (d === 6) DL.flowers(P, rp, s, { a: ['#f8f8f8'], b: '#f0d050' }); };
FL.snow = (P, rp, s, v, d) => { bSnow(P, rp, s); det(P, rp, s, d, ['sparkle', 'patchD', 'pebbles', 'lines', 'crack', 'spots', 'patchD'], { s: '#ffffff', k: '#8aa8c8', a: ['#b8d0e8'], l: '#ffffff' }); if (d === 6) DL.twig(P, rp, s, { k: '#5a4a3a' }); };
FL.desert = (P, rp, s, v, d) => { bDune(P, rp, s, 1.6 + (v % 3) * .4, 3); det(P, rp, s, d, ['pebbles', 'crack', 'lines', 'spots', 'bones', 'patchD', 'sparkle'], { k: '#a07a3c', a: ['#a8843c', '#8a6a2c'], l: '#f4dca0', s: '#fff4c0' }); };
FL.swamp = (P, rp, s, v, d) => { noiseBase(P, rp, s, 1.1); for (let i = 0; i < 6; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); DL.patchD(P, rp, s + i, { k: '#1c2c1a' }); } bGrass(P, rp, s + 3, 10, 2, [rp[1], '#5a7a3a', '#86a64a']); det(P, rp, s, d, ['puddle', 'shroom', 'twig', 'patchC', 'bones', 'pebbles', 'puddle'], { w: '#2a3c2c', wl: '#7a9a6a', a: ['#c8a070'], k: '#3a2c1c' }); };
FL.coast = (P, rp, s, v, d) => { bDune(P, rp, s, .8, 2); det(P, rp, s, d, ['pebbles', 'puddle', 'lines', 'patchD', 'glint', 'crack', 'spots'], { w: '#9acad8', wl: '#e8fcff', k: '#b8a070', a: ['#f0c0b0', '#f8f0e0', '#e890a0'], l: '#fff8e0' }); if (d === 6) DL.glint(P, rp, s, { a: ['#fff', '#f0b0c0'] }); };
FL.volcano = (P, rp, s, v, d) => { bVor(P, rp, s, 4, { edge: .9, nz: .3, line: mix(rp[0], '#000', .3) }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const q = vor(x + .5, y + .5, s, 4); if (q.e < .9 && H(q.id, 2, s) < .25 + (v % 4) * .06) P.px(x, y, (x + y) % 3 ? '#a8300c' : '#ff7a1a'); } det(P, rp, s, d, ['crackLava', 'pebbles', 'patchD', 'spots', 'crackLava', 'sparkle', 'crack'], { a: ['#ff6a1a', '#ffc040'], k: '#14090c', s: '#ffb040' }); };
FL.crystal = (P, rp, s, v, d) => { bVor(P, rp, s, 4, { edge: .8, nz: .25, facet: true, line: mix(rp[0], '#000', .2) }); det(P, rp, s, d, ['sparkle', 'glint', 'patchL', 'sparkle', 'crack', 'glint', 'spots'], { s: '#e8d8ff', a: ['#c090ff', '#60e0ff', '#ff80e0'], l: '#b090f0' }); };
FL.graveyard = (P, rp, s, v, d) => { bVor(P, rp, s, 3, { edge: 1, nz: .4, line: mix(rp[0], '#000', .2) }); for (let i = 0; i < 4; i++) DL.patchC(P, rp, s + i * 7, { a: ['#38583a'] }); det(P, rp, s, d, ['bones', 'crack', 'patchD', 'flowers', 'leaves', 'pebbles', 'rune'], { a: ['#8a7aa8', '#60805a'], k: '#10140f', b: '#c8c0a0' }); if (d === 4) DL.flowers(P, rp, s, { a: ['#c8c0e0'], b: '#e8d060' }); };
FL.meadow = (P, rp, s, v, d) => { bGrass(P, rp, s, 44, 3, [rp[1], rp[3], mix(rp[4], '#d0f090', .3)]); det(P, rp, s, d, ['flowers', 'flowers', 'patchL', 'flowers', 'pebbles', 'patchD', 'flowers'], { a: [['#f06a8a', '#f8f8ff', '#c080e8', '#f8e070'][v % 4], '#ffffff', '#f8e070'], b: '#f8d040', k: '#2e6a30', l: '#9ad06a' }); };
FL.canyon = (P, rp, s, v, d) => { bStrata(P, rp, s, 4, 0); for (let i = 0; i < 3; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, rp[1]); wp(P, x + 1, y, rp[3]); } det(P, rp, s, d, ['crack', 'pebbles', 'lines', 'patchD', 'bones', 'crack', 'sparkle'], { k: mix(rp[0], '#000', .3), l: '#e8a070', s: '#ffd0a0' }); };
FL.jungle = (P, rp, s, v, d) => { bLeafLitter(P, rp, s, ['#1e6a2c', '#3a9a3a', '#7ac85a'], 20); DL.vine(P, rp, s + 4, { a: ['#4a2a1a', '#6a4a2a'] }); det(P, rp, s, d, ['flowers', 'patchD', 'twig', 'shroom', 'patchL', 'leaves', 'pebbles'], { a: ['#e8505a', '#ffb040', '#f8f0d0', '#2e8a30'], b: '#fff0a0', k: '#10301a', l: '#8ad868' }); };
FL.icecave = (P, rp, s, v, d) => { bVor(P, rp, s, 3, { edge: .7, nz: .3, facet: false, line: mix(rp[3], '#ffffff', .6) }); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = wn(x, y, s + 5, 8); if (n > .66) P.px(x, y, mix(P.get(x, y), '#ffffff', .35)); } det(P, rp, s, d, ['crack', 'sparkle', 'patchL', 'lines', 'crack', 'sparkle', 'spots'], { k: '#3a6a9a', s: '#ffffff', l: '#ffffff', a: ['#ffffff', '#d8f4ff'] }); };
FL.mine = (P, rp, s, v, d) => { noiseBase(P, rp, s, .9); for (let i = 0; i < 14; i++) { const x = floor(H(i, 1, s) * 16), y = floor(H(i, 2, s) * 16); wp(P, x, y, i % 3 ? rp[3] : rp[0]); wp(P, x + 1, y, rp[1]); } det(P, rp, s, d, ['rail_h', 'glint', 'pebbles', 'rail_h', 'crack', 'patchD', 'glint'], { a: ['#e8c848', '#60c8e0', '#e86a50'], k: '#1a120c' }); if (d === 1 || d === 4) { for (let x = 0; x < 16; x += 4) P.vl(x + 1, 0, 0, 0); } };
FL.mansion = (P, rp, s, v, d) => { bPlank(P, rp, s, 4, v % 3 === 2); det(P, rp, s, d, ['rug', 'stain', 'crack', 'rug', 'pebbles', 'sparkle', 'stain'], { a: ['#d8b848', '#8a1c2c', '#a82a3c', '#7a1424'], k: '#1c0e08', s: '#fff0b0' }); if (d === 5) DL.sparkle(P, rp, s, { s: '#ffe8b0' }); };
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
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt;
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
HZ.swamp = (P, f, s) => { hzSwamp(P, f, K.HPAL.swamp.map(C), s); };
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
const floor = Math.floor, round = Math.round, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, max = Math.max, min = Math.min, sqrt = Math.sqrt;
const { PT, clump, TH, NEWTHEMES, registerTheme, DL, vor, bGrass, bSnow, bDune, bVor, bStrata, bPlank, bBrass, bLeafLitter, wp, gp, mixp, lp } = T._t2;
const COL = {
  forest: { f: '#37542c', w: '#5a4430', wt: '#2a5424' }, snow: { f: '#d8e6f2', w: '#7e9cc0', wt: '#d0e2f0' }, desert: { f: '#d4b474', w: '#b88848', wt: '#e0c488' },
  swamp: { f: '#3c4c2a', w: '#3a3626', wt: '#26401a' }, coast: { f: '#e0cc98', w: '#8a8478', wt: '#a89c88' }, volcano: { f: '#40302e', w: '#2e2228', wt: '#3c2a2c' },
  crystal: { f: '#3a2e5a', w: '#4c3c78', wt: '#6a58a0' }, graveyard: { f: '#3e4a42', w: '#4e4a56', wt: '#5a5a64' }, meadow: { f: '#5a9a40', w: '#2e6a30', wt: '#3e8a3c' },
  canyon: { f: '#b86a40', w: '#9a4e32', wt: '#c07850' }, jungle: { f: '#2a5a2c', w: '#4a5a40', wt: '#1e4a28' }, icecave: { f: '#8ec0e0', w: '#5a88b8', wt: '#a8d4f0' },
  mine: { f: '#5a4a3a', w: '#44382e', wt: '#2e2822' }, mansion: { f: '#6a3a2a', w: '#6a2036', wt: '#2e1a16' }, sunken: { f: '#3a6a78', w: '#3a6270', wt: '#2e6a68' },
  void: { f: '#1c1432', w: '#2a2048', wt: '#120a28' }, sky: { f: '#e0eaf8', w: '#c0d0ec', wt: '#f0f6ff' }, clockwork: { f: '#6a5030', w: '#8a6a30', wt: '#5a5a64' },
  mushroom: { f: '#4a3a5a', w: '#5a3a6a', wt: '#8a4a98' }, autumn: { f: '#8a5a2a', w: '#6a5a4c', wt: '#c8581c' }, sandruin: { f: '#c8a868', w: '#b08c50', wt: '#d8bc7c' }, bog: { f: '#3a3426', w: '#3a3022', wt: '#2a3418' }
};
for (const id in COL) {
  if (!PT.floor[id] || !PT.face[id]) { console && 0; continue; }
  registerTheme(id, { f: COL[id].f, w: COL[id].w, wt: COL[id].wt, floor: PT.floor[id], face: PT.face[id], top: PT.top[id], hazard: PT.hz[id] || ((P, f, s) => hzWater(P, f, K.HPAL.water.map(C), s)), door: PT.door[id] || {} });
}
})();
