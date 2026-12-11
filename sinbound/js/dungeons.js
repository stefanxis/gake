/* SINBOUND dungeons: the Dungeon Quarter in the town (7 dungeon categories + Gem Cutter), generated instances, records and rewards.
   Entry: walk up to a Dungeon Quarter NPC (E) -> panel -> Enter. Instances run through SB.Game.enterZone('dg', {mode,...}) which this file
   intercepts (wrapper); the map id stays 'dungeon' so existing code paths are safe, G.run.zone === 'dg'.
   Hooks (wrappers only): SB.makeMap('town') (adds the quarter), Game.enterZone / bossDown / playerDied, SB.Combat.killEnemy, SB.UI.frame (tick + HUD),
   SB.migrate (c.dg), sprites (SB.Sprites.defNpc). Everything is wrapped in try/catch so a bug here never stops the game from booting. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, G = SB.G, TS = 16;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const C = SB.Combat, Game = SB.Game, UI = SB.UI;
const MAXLV = () => D.MAX_LV || 30;
const cur = () => G.c;
const IC = (k, c) => UI && UI.IC ? UI.IC(k, c) : '';
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const clamp = U.clamp;
const log = (...a) => { try { console.error('[dungeons]', ...a); } catch (e) { } };
const safe = (name, fn) => function () { try { return fn.apply(this, arguments); } catch (e) { log(name, e); } };

const Dg = SB.Dungeons = { modes: {}, order: ['rush', 'tower', 'horde', 'vault', 'elem', 'rift', 'daily'], npcs: {} };

/* ======================================================================================================
   1. categories (metadata); level requirements are fractions of the level cap (never hard-coded levels)
   ====================================================================================================== */
const META = {
  horde: { npc: 'dghorde', ico: 'sin:gluttony', col: '#6aa84f', frac: 0.04 },
  vault: { npc: 'dgvault', ico: 'ui:gold', col: '#e0a526', frac: 0.06 },
  daily: { npc: 'dgdaily', ico: 'ui:star', col: '#1abc9c', frac: 0.08 },
  tower: { npc: 'dgtower', ico: 'sin:pride', col: '#5b8bd9', frac: 0.12 },
  rush: { npc: 'dgrush', ico: 'sin:wrath', col: '#c0392b', frac: 0.20 },
  elem: { npc: 'dgelem', ico: 'sin:lust', col: '#9b59b6', frac: 0.30 },
  rift: { npc: 'dgrift', ico: 'sin:envy', col: '#8e1b4f', frac: 0.40 }
};
for (const k of Dg.order) { Dg.modes[k] = Object.assign({ id: k }, META[k]); }
Dg.reqLv = id => Math.max(3, Math.round(MAXLV() * Dg.modes[id].frac));
Dg.byNpc = npc => Dg.order.find(k => META[k].npc === npc) || null;

/* ---------- per character records (migrated defensively) ---------- */
function ensure(c) {
  if (!c) return null;
  const d = c.dg = (c.dg && typeof c.dg === 'object') ? c.dg : {};
  const rec = d.rec = (d.rec && typeof d.rec === 'object') ? d.rec : {};
  for (const k of Dg.order) {
    const r = rec[k] = (rec[k] && typeof rec[k] === 'object') ? rec[k] : {};
    r.runs = +r.runs || 0; r.wins = +r.wins || 0; r.best = (r.best && typeof r.best === 'object') ? r.best : {};
    if (!Array.isArray(r.clears)) r.clears = [0, 0, 0];
  }
  d.daily = (d.daily && typeof d.daily === 'object') ? d.daily : { day: 0, done: false };
  return d;
}
Dg.ensure = ensure;
Dg.rec = (id, c) => { c = c || cur(); return ensure(c).rec[id]; };
{ const _mig = SB.migrate; SB.migrate = function (c) { const r = _mig ? (_mig.call(this, c) || c) : c; try { ensure(r); } catch (e) { log('migrate', e); } return r; }; }

/* ======================================================================================================
   2. NPC sprites (SB.Sprites.defNpc, added in sprites.js) + town placement
   ====================================================================================================== */
function defSprites() {
  const SP = SB.Sprites; if (!SP || !SP.defNpc || !SP.npcKit) return;
  const K = SP.npcKit, { held, belt, shoulder, hood, face, glowDot, sway, RP, PI, TAU } = K;
  const round = Math.round, sin = Math.sin, cos = Math.cos;
  const orb = (f, x, y, col) => { f.ell(x, y, 1.5, 1.5, RP(col), true); f.px(x - .4, y - .5, '#fff'); };
  const S = {
    dgrush() { const c = '#c0392b'; return { v: { hd: 'helm', hc: '#8a92a0', chest: c, belt: '#2a2028', buckle: '#c9a227', paul: '#8d96a4', cape: '#7a1a1a', capeW: .8 }, post(f, J) { held(f, J.hL[0], J.hL[1] + 2, -PI / 2, 'spear', .8, '#c8ccd4'); }, skin: '#d0a888', legs: '#3a3e4a', boots: '#22202a', arm: '#7a828e', arm2: '#9aa2ae', glove: '#3a3238', torso: '#7a828e', tw: 1.2, lr: 1.7,
      back(f, J) { const w = sway(J, 1) * .5; f.poly([J.shbX + .5, J.shY - .5, J.shbX - 2.5, J.shY - .5, J.shbX - 6 - w, J.hipY + 6, J.shbX - 1.5, J.hipY + 5.5], '#7a1a1a', true); f.line(J.shbX - 3, J.shY + 9, J.shbX - 3, J.shY - 12, '#6a4a2a'); f.poly([J.shbX - 2.5, J.shY - 12, J.shbX + 3 + w * .3, J.shY - 11, J.shbX + 3 + w * .3, J.shY - 6, J.shbX - 2.5, J.shY - 6], c, true); f.px(J.shbX + .2, J.shY - 9, '#f4e8c0'); f.px(J.shbX + 1.2, J.shY - 9, '#f4e8c0'); f.px(J.shbX + .7, J.shY - 8, '#f4e8c0'); },
      torsoDeco(f, J) { belt(f, J, '#2a2028', '#c9a227'); f.rect(round(J.shX - 2), round(J.shY + 2), 4, 2, c); },
      head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.fill(hx - hr - 1, hy - hr - 1, hx + hr + 1, hy + hr, (x, y) => { const nx = (x - hx) / (hr + .6), ny = (y - hy) / (hr + .5), q = nx * nx + ny * ny; return q <= 1 && (y < hy - 1.2 || x < hx - 1.6) ? .4 - ny * .3 : null; }, '#8a92a0', true); f.poly([hx - hr, hy - 2, hx - hr - 2.5, hy - hr - 3.5, hx - hr + 1.2, hy - hr], '#e8e0cc', true); f.poly([hx + hr, hy - 2, hx + hr + 2, hy - hr - 3.5, hx + hr - 1.2, hy - hr], '#e8e0cc', true); f.rect(round(hx - 1), round(hy - 2.2), 4, 1, '#2a2e38'); },
      front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#8d96a4'), 1, 3.2, 2.5); } }; },
    dgtower() { const c = '#5b8bd9'; return { v: { hd: 'hood', hc: '#3a4f7a' }, post(f, J) { held(f, J.hL[0], J.hL[1] + 4, -PI / 2, 'staff', 1.1, '#9fd0ff'); }, skin: '#e0b898', robe: '#3a4f7a', hem: 5, torso: '#3a4f7a', boots: '#2a2a3a', arm: '#3a4f7a', arm2: '#5b8bd9', glove: '#e0b898', lean0: .8,
      torsoDeco(f, J) { belt(f, J, '#c9a227', '#ffe07a'); f.rect(round(J.shX - 1), round(J.shY + 1), 2, 8, c); f.px(J.shX, J.shY + 3, '#fff'); },
      head(f, J) { hood(f, J, '#3a4f7a', { tip: 1.8 }); const hx = J.hcx, hy = J.hcy; f.rect(round(hx - 1), round(hy - J.hr - 1), 4, 1, '#c9a227'); },
      front(f, J) { held(f, J.armF[2] + .5, J.armF[3] + 3, -PI / 2 + .1, 'staff', 1.1, '#9fd0ff'); } }; },
    dghorde() { const c = '#6aa84f'; return { v: { hd: 'bandana', hc: c, hair: '#3a2a1e', chest: '#6a4a38', chest2: 1, belt: '#241a16', buckle: c }, post(f, J) { held(f, J.hR[0], J.hR[1], -PI / 2 + .3, 'axe', 1, '#b4bccb'); }, skin: '#c99068', legs: '#4a3a2e', boots: '#2e2220', arm: '#c99068', arm2: '#b88058', glove: '#3a2a22', torso: '#6a4a38', tw: 1.3, ar: 1.6, lr: 1.7, atk: 'stab',
      torsoDeco(f, J) { f.line(J.shX - 3, J.shY + .6, J.hipX + 2.8, J.hipY + 1, '#2e2220'); belt(f, J, '#241a16', c); f.poly([J.shX - 4.4, J.shY + .5, J.shX - 1, J.shY + .5, J.shX - 1.6, J.shY + 3.4], c, true); },
      head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr, w = sway(J, 2); f.rect(round(hx - hr), round(hy - 2), 7, 1, c); f.ell(hx - .5, hy - 2.4, hr, 1.6, c, true); f.line(hx - hr + .5, hy - 1.5, hx - hr - 3 - w, hy - .2 + w * .5, RP(c)[1]); f.rect(round(hx + 1), round(hy + 1.6), 3, 1, '#5a3a26'); },
      front(f, J) { shoulder(f, J.shX + .2, J.shY + 1.1, RP('#3e2e28'), 1, 2.6, 2); held(f, J.hf[0], J.hf[1], J.o.wa * .3 - 1.2, 'axe', 1, '#b4bccb'); } }; },
    dgvault() { const c = '#e0a526'; return { v: { hd: 'hood', hc: '#4a3a1e' }, skin: '#d9a888', legs: '#3a2e22', boots: '#1e1814', arm: '#4a3a1e', arm2: '#6a5428', glove: '#2a2018', torso: '#5a4a28', tw: 1.1, lean0: .7,
      back(f, J) { f.box(J.shbX - 6.5, J.shY - 1, 7, 9, '#7a5a28', true, 1.2); f.ell(J.shbX - 3, J.shY - 1.6, 3.6, 1.6, '#c9a227', true); f.px(J.shbX - 3, J.shY + 2, '#ffe07a'); f.px(J.shbX - 5, J.shY + 4, '#fff6c0'); },
      torsoDeco(f, J) { belt(f, J, '#241a12', c); for (let i = 0; i < 3; i++) f.px(J.hipX - 2 + i * 2, J.hipY + 2, '#c9a227'); },
      head(f, J) { hood(f, J, '#4a3a1e', { tip: 1.4 }); },
      handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#d9a888', true); const x = J.armF[2] + 1.8, y = J.armF[3] - 1.5, u = J.P.u; f.line(x, y, x, y + 3, '#ffd24d'); f.ell(x, y - .6, 1.5, 1.5, '#ffd24d', false); f.px(x, y - .6, '#5a4a28'); glowDot(f, x + 2, y - 3 - sin(u * PI) * 2, '#ffe07a', u); } }; },
    dgelem() { return { v: { hd: 'hood', hc: '#4a2a6a', face: '#140a1c' }, skin: '#e0b898', robe: '#4a2a6a', hem: 5.2, torso: '#4a2a6a', boots: '#2a1a38', arm: '#4a2a6a', arm2: '#7a4aa0', glove: '#e0b898', lean0: .6,
      torsoDeco(f, J) { belt(f, J, '#c9a227', '#fff0b0'); f.poly([J.shX - 3.4, J.shY + .6, J.shX - 1, J.shY + .6, J.shX + 1, J.hipY + 6, J.shX - 1, J.hipY + 6], RP('#7a4aa0'), false); },
      head(f, J) { hood(f, J, '#4a2a6a', { tip: 2 }); },
      front(f, J) { const u = J.P.u * TAU, cx = J.armF[2] + 2, cy = J.armF[3] - 7; const cols = ['#ff5a2a', '#7fd8ff', '#ffe04a', '#b06cff']; for (let i = 0; i < 4; i++) { const a = u + i * PI / 2; orb(f, cx + cos(a) * 5, cy + sin(a) * 2.6, cols[i]); } } }; },
    dgrift() { return { v: { hd: 'hood', hc: '#2a0a24', face: '#0a0408', eye: '#ff3a6a' }, skin: '#1a0a14', robe: '#3a0a2a', hem: 5.4, torso: '#3a0a2a', boots: '#1a0a14', arm: '#3a0a2a', arm2: '#6a1a4a', glove: '#1a0a14', lean0: 1,
      back(f, J) { const u = J.P.u * TAU; for (let i = 0; i < 5; i++) { const x = J.shbX - 5 + sin(u + i * 1.3) * 2.4, y = J.shY - 4 + i * 3 + cos(u + i) * 1.3; f.px(x, y, i % 2 ? '#ff3a6a' : '#c0306a'); f.px(x, y + 1, '#ff3a6a'); } },
      torsoDeco(f, J) { belt(f, J, '#6a1a4a', '#ff3a6a'); f.px(J.shX + .2, J.shY + 3, '#ff3a6a'); f.px(J.shX + .2, J.shY + 5, '#ff3a6a'); },
      head(f, J) { hood(f, J, '#2a0a24', { tip: 2.2, skin: '#0a0408', eye: '#ff3a6a' }); f.px(J.hcx + J.hr * .62 + 1, J.hcy, '#ff3a6a'); },
      front(f, J) { const x = J.armF[2] + 3, y = J.armF[3] - 2, u = J.P.u * TAU; f.poly([x - 1.5, y, x, y - 3.4, x + 1.5, y, x, y + 3.4], '#c0306a', true); f.px(x, y - 1, '#ffd0e0'); for (let i = 0; i < 2; i++) f.px(x + cos(u + i * 3.1) * 4, y + sin(u + i * 3.1) * 3, '#ff9ab8'); } }; },
    dgdaily() { const c = '#1abc9c'; return { v: { hd: 'default', hair: '#2a2a3a', belt: '#0e6a58', buckle: '#f4e8c0' }, skin: '#e0b898', robe: '#17806a', hem: 5, torso: '#17806a', boots: '#2a3a3a', arm: '#17806a', arm2: c, glove: '#e0b898', lean0: .7,
      back(f, J) { const u = J.P.u * TAU; f.ell(J.shbX - 4, J.shY + 1, 5, 5, '#ffd24d', true); f.ell(J.shbX - 4, J.shY + 1, 3.4, 3.4, '#fff0a0', false); for (let i = 0; i < 8; i++) f.px(J.shbX - 4 + cos(u * .5 + i * .785) * 7, J.shY + 1 + sin(u * .5 + i * .785) * 7, '#ffd24d'); },
      torsoDeco(f, J) { belt(f, J, '#0e6a58', '#f4e8c0'); f.rect(round(J.shX - 2), round(J.shY + 2), 4, 4, '#f4e8c0'); f.rect(round(J.shX - 2), round(J.shY + 2), 4, 1, '#d9534f'); },
      head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.ell(hx - 1.2, hy - 1.8, hr * .9, hr * .65, '#2a2a3a', true); f.px(hx + hr * .6 + .5, hy - .3, '#1a0f18'); f.rect(round(hx - 1), round(hy - hr - 1), 5, 1, c); },
      front(f, J) { held(f, J.hb[0] + 1.5, J.hb[1], 0, 'scroll', 1.2); } }; },
    gemcut() { const c = '#00cec9'; return { v: { hd: 'bald', beard: '#6a4a2a', belt: '#4a3a22', buckle: c }, post(f, J) { held(f, J.hR[0], J.hR[1], -PI / 2 + .35, 'hammer', .8); }, skin: '#d4a07c', legs: '#3a3a44', boots: '#222228', arm: '#d4a07c', arm2: '#c49070', glove: '#6a4a2a', torso: '#c9c2b0', tw: 1.15, ar: 1.6, lr: 1.7, lean0: .6,
      torsoDeco(f, J) { f.poly([J.shX - 3, J.shY + 1.4, J.shX + 3.2, J.shY + 1.4, J.shX + 3.8, J.hipY + 6.6, J.shX - 3.6, J.hipY + 6.6], '#6a4a2a', true); belt(f, J, '#4a3a22', c); f.px(J.shX, J.shY + 4, '#7ff'); f.px(J.shX + 1, J.shY + 5, '#f7a'); },
      head(f, J) { face(f, J); const hx = J.hcx, hy = J.hcy, hr = J.hr; f.poly([hx + hr, hy + .5, hx + 1.2, hy + hr + 1.8, hx - 1.5, hy + hr + 1.4, hx - hr, hy - .5], '#6a4a2a', true); f.rect(round(hx - hr), round(hy - 1.2), 7, 2, '#2a2a30'); f.rect(round(hx + 1), round(hy - .8), 2, 1, '#7ff'); f.rect(round(hx + 3.4), round(hy - .8), 1, 1, '#7ff'); },
      handF(f, J) { f.ell(J.armF[2], J.armF[3], 1.4, 1.4, '#d4a07c', true); const x = J.armF[2] + 2, y = J.armF[3] - 2.4, u = J.P.u; f.poly([x - 2, y, x, y - 2.4, x + 2, y, x, y + 2.4], '#7fe6ff', true); f.px(x - .6, y - .8, '#fff'); if (u > .5) { f.px(x + 3, y - 2, '#fff'); f.px(x - 3, y + 1, '#fff'); } },
      front(f, J) { held(f, J.hf[0], J.hf[1], J.o.wa - .2, 'hammer', .8); } }; }
  };
  for (const id in S) SP.defNpc(id, S[id]);
}
try { defSprites(); } catch (e) { log('sprites', e); }

/* town placement: a paved row of NPCs north of the quest / rewards / arena buildings */
const NPC_DEF = [['dgrush', '#c0392b', '⚔'], ['dgtower', '#5b8bd9', '▲'], ['dghorde', '#6aa84f', '☠'], ['dgvault', '#e0a526', '$'], ['dgelem', '#9b59b6', '✦'], ['dgrift', '#ff3a6a', '◆'], ['dgdaily', '#1abc9c', '☼'], ['gemcut', '#00cec9', '◇']];
const QX0 = 64, QX1 = 96, QY0 = 19, QY1 = 24, QROW = 22;
function decorateTown(m) {
  if (!m || m.id !== 'town') return;
  const w = m.w, h = m.h; if (w < 100 || h < 40) return;
  const G0 = m.ground, nd = m.noDecor;
  for (let y = QY0; y <= QY1; y++) for (let x = QX0 - 1; x <= QX1; x++) {
    const i = y * w + x; if (m.t[i] === 1) m.t[i] = 0; if (G0) G0[i] = (y === QY0 || y === QY1) ? 2 : 1; if (nd) nd.add(i);
  }
  /* road link from the quarter down to the east road so it is reachable on the paved route */
  for (let y = QY1; y <= 34; y++) for (let x = 61; x <= 62; x++) { const i = y * w + x; if (m.t[i] === 1) m.t[i] = 0; if (G0 && G0[i] === 0) G0[i] = 1; }
  NPC_DEF.forEach(([id, col, ico], i) => { const x = QX0 + 1 + i * 4, n = { id, x, y: QROW, col, ico }; m.npcs.push(n); Dg.npcs[id] = n; });
  const prop = (k, x, y) => { if (m.t[y * w + x] === 0) { m.props.push({ k, x, y }); m.t[y * w + x] = 1; if (nd) nd.add(y * w + x); } };
  for (let i = 0; i <= NPC_DEF.length; i++) { const x = QX0 + i * 4 - 1; prop('lantern_post', x, QY0 + 1); }
  m.props.push({ k: 'banner_red', x: QX0 + 1, y: QY0 }, { k: 'banner_blue', x: QX0 + 9, y: QY0 }, { k: 'banner_red', x: QX0 + 17, y: QY0 }, { k: 'banner_blue', x: QX0 + 25, y: QY0 });
  if (m.labels) { m.props.push({ k: 'signpost', x: QX0 - 2, y: QROW }); m.t[QROW * w + QX0 - 2] = 1; m.labels.push({ x: QX0 - 2, y: QROW, text: { en: SB.STR.dg_quarter[0], th: SB.STR.dg_quarter[1] } }); }
}
{ const _mm = SB.makeMap; SB.makeMap = function (zone, o) {
    if (zone !== 'town') return _mm.apply(this, arguments);
    const noBake = o && o.noBake, m = _mm.call(this, zone, Object.assign({}, o, { noBake: true }));
    try { decorateTown(m); } catch (e) { log('town', e); }
    if (!noBake) SB.bakeMap(m);
    return m;
  }; }


/* ======================================================================================================
   3. helpers: levels, enemy pools, bosses, rewards
   ====================================================================================================== */
const DIFF_LV = [-2, 0, 3];                       // enemy level offset vs the player per difficulty tier
const baseLv = (diff, extra) => clamp(Math.round((cur() ? cur().lv : 1) + DIFF_LV[diff || 0] + (extra || 0)), 1, MAXLV());
Dg.baseLv = baseLv;
/* enemy pool by level: uses the level bands of the field zones (whatever scale data_zones uses) */
let EIDX = null;
function eidx() {
  if (EIDX) return EIDX; EIDX = {};
  for (const zid in D.ZONES) { const Z = D.ZONES[zid]; if (Z.kind !== 'field' || !Z.mons || !Z.lv) continue; for (const id of Z.mons) { if (!D.ENEMIES[id]) continue; const e = EIDX[id] || (EIDX[id] = { id, lo: 1e9, hi: -1 }); e.lo = Math.min(e.lo, Z.lv[0]); e.hi = Math.max(e.hi, Z.lv[1]); } }
  return EIDX;
}
Dg.invalidate = () => { EIDX = null; };
function monPool(lv, ele) {
  const ix = eidx(), all = Object.values(ix); if (!all.length) return ['ash_imp', 'flame_brute', 'cinder_hound', 'bone_archer'].filter(i => D.ENEMIES[i]);
  const dist = e => lv < e.lo ? e.lo - lv : lv > e.hi ? lv - e.hi : 0;
  let L = all.slice().sort((a, b) => dist(a) - dist(b));
  if (ele) { const el = L.filter(e => D.ENEMIES[e.id].ele === ele); if (el.length >= 2) { L = el; } }
  const d0 = dist(L[0]), tol = d0 + Math.max(3, lv * 0.12), out = L.filter(e => dist(e) <= tol).slice(0, 8);
  return (out.length ? out : L.slice(0, 4)).map(e => e.id);
}
Dg.monPool = monPool;
const BOSS_IDS = () => Object.keys(D.BOSSES).sort((a, b) => D.BOSSES[a].lv[0] - D.BOSSES[b].lv[0]);
/* boss at an explicit level: makeBoss reads b.lv[di], so override it for the call (re-uses the game's own scaling) */
function mkBoss(bid, lv, x, y, diff) {
  const b = D.BOSSES[bid], di = clamp(diff || 0, 0, b.lv.length - 1), old = b.lv[di]; let e;
  b.lv[di] = clamp(Math.round(lv), 1, 9999);
  try { e = Game.makeBoss(bid, di, x, y); } finally { b.lv[di] = old; }
  return e;
}
const THEME_OF_ELE = { fire: 'volcano', ice: 'icecave', lightning: 'clockwork', dark: 'void', poison: 'sunken', light: 'lair', phys: 'keep' };
const THEMES_OK = () => (SB.Tiles && SB.Tiles.themes) || [];
const theme = t => (THEMES_OK().includes(t) ? t : 'keep');
function foe(run, lv, x, y, o) {
  o = o || {}; const id = o.id || pick(monPool(lv, o.ele || run.ele));
  const e = Game.makeEnemy(id, clamp(Math.round(lv), 1, 9999), x, y, { diff: run.diff, elite: o.elite || null, hpMul: (o.hpMul || 1) * (run.hpMul || 1) });
  const am = (o.atkMul || 1) * (run.atkMul || 1); if (am !== 1) { e.st.P *= am; e.st.M *= am; }
  if (run.spdMul && run.spdMul !== 1) e.spd *= run.spdMul;
  e.ai.state = 'chase'; e.ai.alert = true; e.dg = true; G.ents.push(e); return e;
}
const eliteRoll = (run, force) => { if (!force && Math.random() >= (D.DIFFS[run.diff].elite * 1.6 + (run.eliteP || 0))) return null; const ks = Object.keys(D.ELITE_MODS); const el = [pick(ks)]; if (run.diff >= 2 && Math.random() < 0.4) el.push(pick(ks.filter(k => k !== el[0]))); return el; };
const foesAlive = () => { let n = 0; for (const e of G.ents) if (!e.dead && (e.kind === 'enemy' || e.kind === 'boss')) n++; return n; };

/* ---------- boons (temporary buffs for the length of one run) ---------- */
const BOONS = {
  might: { n: 'dg_b_might', s: { allDmg: 14 } }, iron: { n: 'dg_b_iron', s: { maxHp: 0 } }, wind: { n: 'dg_b_wind', s: { move: 12, aspd: 10 } },
  blood: { n: 'dg_b_blood', s: { leech: 5 } }, focus: { n: 'dg_b_focus', s: { critDmg: 20, crit: 6 } }, ward: { n: 'dg_b_ward', s: { def: 0, mdef: 0 } },
  time: { n: 'dg_b_time', s: { cdr: 20 } }, fortune: { n: 'dg_b_fortune', s: { drop: 25, gold: 20 } }
};
function boonStats(id) { // hp / defence boons scale with the character, not with a fixed number
  const b = BOONS[id], p = G.p, s = Object.assign({}, b.s);
  if (id === 'iron') s.maxHp = Math.round((p.st.maxHp || 100) * 0.25);
  if (id === 'ward') { s.def = Math.round((p.st.def || 10) * 0.3 + 3); s.mdef = Math.round((p.st.mdef || 10) * 0.3 + 3); }
  return s;
}
function addBoon(id) { const run = G.run; if (!BOONS[id] || !run) return; run.boons.push(id); Game.addTBuff('dgb_' + id + '_' + run.boons.length, boonStats(id), 99999); UI.toast(T('dg_boon_got', { b: T(BOONS[id].n) }), '#ffd23f'); }
function clearBuffs() { const p = G.p; if (!p || !p.tbuf) return; const n = p.tbuf.length; p.tbuf = p.tbuf.filter(b => !/^dg[b_]/.test(b.id)); if (p.tbuf.length !== n) Game.recalc(); }
Dg.addBoon = addBoon;

/* ---------- reward helpers ---------- */
const matOk = id => !!(D.MATS && D.MATS[id]);
const gemTier = (bonus) => clamp(1 + Math.floor(5 * (cur().lv - 1) / Math.max(1, MAXLV())) + (bonus || 0), 1, (SB.Gems && SB.Gems.NT) || 5);
const GEMTYPE = { fire: 'ruby', ice: 'sapphire', storm: 'topaz', shadow: 'onyx', any: null };
function gemItem(type, bonus, qty) { const Gm = SB.Gems; if (!Gm || !Gm.mk || !Gm.TYPES) return null; type = type || pick(Gm.TYPES); return Gm.mk(type, gemTier(bonus), qty || 1); }
const goldFor = (lv, k) => Math.round((60 + lv * 12) * (k || 1));
/* give an item: inventory -> stash -> converted to gold. returns {ok, where} */
function giveItem(it) {
  const c = cur(); if (!it) return null;
  if (SB.addItem(c, it)) return { it, where: 'inv' };
  if (c.stash && SB.addToList(c.stash, SB.STASH_SIZE, it)) return { it, where: 'stash' };
  const g = Math.max(10, Math.round((SB.itemValue ? SB.itemValue(it) : 40) * 0.5)); C.gold(g); return { it, where: 'gold', gold: g };
}
function payout(R0) { // R0 = {gold, xp (fraction of the current level's need), mats:[[id,n]], gems:[[type|null, bonus, n]], gear:[[minRar, n, bonus]], lv}
  const c = cur(), out = { gold: 0, xp: 0, items: [], notes: [] }; if (!c) return out;
  if (R0.gold) { out.gold = Math.round(R0.gold); C.gold(out.gold); }
  if (R0.xp) { out.xp = Math.round(SB.expNeed(Math.min(c.lv, MAXLV() - 1 || 1)) * R0.xp); if (out.xp > 0) C.xp(out.xp); }
  for (const [id, n] of R0.mats || []) if (n > 0 && matOk(id)) { const r = giveItem(SB.mat(id, n)); if (r) out.items.push(r); }
  for (const [ty, bo, n] of R0.gems || []) { const it = gemItem(ty, bo, n); if (it) { const r = giveItem(it); if (r) out.items.push(r); } }
  for (const [mn, n, bo] of R0.gear || []) for (let i = 0; i < n; i++) { const it = SB.genItem(R0.lv || c.lv, { min: mn, bonus: bo || 0, drop: G.p ? G.p.st.drop : 0 }); const r = giveItem(it); if (r) out.items.push(r); }
  for (const [id, n] of R0.cons || []) if (D.CONS[id]) { const r = giveItem(SB.cons(id, n)); if (r) out.items.push(r); }
  return out;
}
Dg.payout = payout;


/* ======================================================================================================
   4. instance maps (own layouts on top of SB.makeMap('dungeon') so the baker / minimap / collision all work)
   ====================================================================================================== */
const EXITP = { kind: 'exit', to: 'return', r: 14, name: { en: 'Exit', th: 'ทางออก' } };
function mapBase(w, h, th, seed) {
  const m = SB.makeMap('dungeon', { w, h, room: 'fight', seed: seed >>> 0, noBake: true });
  m.t.fill(1); m.spawns = []; m.portals = []; m.doors = []; m.chests = []; m.props = []; m.blds = []; m.labels = []; m.npcs = []; m.road.fill(0);
  m.bossSpawn = null; m.theme = theme(th); m.mode = 'wall'; m.id = 'dungeon'; m.dg = { cy: Math.floor(h / 2), rooms: [], pts: [] };
  return m;
}
const carve = (m, x0, y0, x1, y1, v) => { v = v || 0; for (let y = Math.max(1, y0); y <= Math.min(m.h - 2, y1); y++) for (let x = Math.max(1, x0); x <= Math.min(m.w - 2, x1); x++) m.t[y * m.w + x] = v; };
const disc = (m, cx, cy, r, v) => { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r && x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1) m.t[y * m.w + x] = v || 0; };
const tileAt = (m, x, y) => (x < 0 || y < 0 || x >= m.w || y >= m.h) ? 1 : m.t[y * m.w + x];
function addDoor(m) { const cy = m.dg.cy, w = m.w; for (let y = cy - 2; y <= cy + 1; y++) { for (let x = w - 4; x <= w - 3; x++) m.t[y * w + x] = 0; m.t[y * w + w - 2] = 3; m.t[y * w + w - 1] = 3; } m.doors = [{ tx: w - 1, ty: cy - 1, open: false }]; }
function openDoors(m) {
  if (!m || !m.doors.length || m.doors[0].open) return;
  for (const d of m.doors) { for (let y = 0; y < m.h; y++) for (let x = d.tx - 1; x <= d.tx; x++) if (m.t[y * m.w + x] === 3) m.t[y * m.w + x] = 4; d.open = true; }
  SB.bakeMap(m); UI.toast(T('dg_door_open'), '#ffd23f');
}
const exitPortal = (m, x, y, hidden) => m.portals.push(Object.assign({}, EXITP, { x: x * TS + 8, y: y * TS + 8, hidden: hidden !== false }));
/* free floor points (3x3 floor around), away from a point */
function freePts(m, n, o) {
  o = o || {}; const out = [], sx = o.fx == null ? m.spawn.x : o.fx, sy = o.fy == null ? m.spawn.y : o.fy, minD = (o.minD == null ? 9 : o.minD) * TS, x0 = o.x0 == null ? 3 : o.x0, x1 = o.x1 == null ? m.w - 4 : o.x1, y0 = o.y0 == null ? 3 : o.y0, y1 = o.y1 == null ? m.h - 4 : o.y1;
  for (let t = 0; t < n * 80 && out.length < n; t++) {
    const x = ri(x0, x1), y = ri(y0, y1); let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (tileAt(m, x + dx, y + dy) !== 0) { ok = false; break; }
    if (!ok) continue; const px = x * TS + 8, py = y * TS + 8;
    if (Math.hypot(px - sx, py - sy) < minD) continue;
    if (out.some(q => Math.hypot(q.x - px, q.y - py) < (o.sep || 28))) continue;
    out.push({ x: px, y: py });
  }
  return out;
}
function lakes(m, n, v, rmin, rmax, avoid) { // hazard blobs (tile 2); never on the spawn / door lanes
  for (let i = 0, t = 0; i < n && t < n * 30; t++) {
    const x = ri(8, m.w - 9), y = ri(4, m.h - 5), r = rnd(rmin, rmax), cy = m.dg.cy;
    if (Math.abs(y - cy) < r + 2 && (x < 11 || x > m.w - 10)) continue; if (avoid && avoid(x, y, r)) continue;
    let ok = true; for (let dy = -r; dy <= r && ok; dy++) for (let dx = -r; dx <= r; dx++) if (tileAt(m, Math.round(x + dx), Math.round(y + dy)) === 1) { ok = false; break; }
    if (!ok) continue; disc(m, x, y, r, v); i++;
  }
}
function finishMap(m) { // sets the spawn tile open, bakes
  SB.bakeMap(m); m.pw = m.w * TS; m.ph = m.h * TS; return m;
}
/* chain of rooms left -> right (fight floors); spawns in rooms 2..n */
function layoutRooms(m, n, density) {
  const w = m.w, h = m.h, cy = m.dg.cy, inner = w - 8, seg = Math.floor(inner / n); let x = 4;
  for (let i = 0; i < n; i++) {
    const rw = seg - (i < n - 1 ? 5 : 0), rh = ri(Math.min(10, h - 6), Math.min(18, h - 5)), oy = ri(-2, 2), y0 = clamp(cy - (rh >> 1) + oy, 3, h - 4 - rh), x1 = x + rw - 1;
    carve(m, x, y0, x1, y0 + rh - 1); m.dg.rooms.push({ x0: x, y0, x1, y1: y0 + rh - 1 });
    if (i < n - 1) carve(m, x1, cy - 1, x1 + 6, cy + 1);
    if (rw >= 8 && rh >= 9 && i > 0) { const px = ri(x + 2, x1 - 3), py = ri(y0 + 2, y0 + rh - 4); if (Math.abs(py - cy) > 2) carve(m, px, py, px + 1, py + 1, 1); }
    x += seg;
  }
  const last = m.dg.rooms[n - 1]; carve(m, last.x1 - 1, cy - 2, w - 3, cy + 1);
  m.spawn = { x: 6 * TS, y: cy * TS + 8 }; m.dg.cy = cy; addDoor(m); exitPortal(m, 3, cy - 3);
  for (let i = 1; i < n; i++) { const r = m.dg.rooms[i], cnt = Math.round(density * (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1) / 55); for (const q of freePts(m, cnt, { x0: r.x0 + 1, x1: r.x1 - 1, y0: r.y0 + 1, y1: r.y1 - 1, minD: 6 })) m.spawns.push({ x: q.x, y: q.y, f: 0.5 }); }
  const r0 = m.dg.rooms[0]; for (const q of freePts(m, 2, { x0: r0.x0 + 6, x1: r0.x1 - 1, y0: r0.y0 + 1, y1: r0.y1 - 1, minD: 8 })) m.spawns.push({ x: q.x, y: q.y, f: 0.5 });
}
/* big hall (boss rooms, rest shrines): spawn left, boss right */
function layoutHall(m, pillars) {
  const w = m.w, h = m.h, cy = m.dg.cy; carve(m, 3, 3, w - 4, h - 4);
  for (const [x, y] of [[3, 3], [w - 4, 3], [3, h - 4], [w - 4, h - 4]]) for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (dx + dy < 2) m.t[(y + (y > h / 2 ? -dy : dy)) * w + (x + (x > w / 2 ? -dx : dx))] = 1;
  if (pillars) for (const px of [Math.floor(w * 0.3), Math.floor(w * 0.5), Math.floor(w * 0.7)]) for (const py of [Math.floor(h * 0.25), Math.floor(h * 0.75) - 1]) carve(m, px, py, px + 1, py + 1, 1);
  m.spawn = { x: 5 * TS + 8, y: cy * TS + 8 }; m.bossSpawn = { x: (w - 11) * TS, y: cy * TS }; exitPortal(m, 3, cy - 3);
}
/* round pit with four gate pockets (survival horde) */
function layoutRing(m) {
  const w = m.w, h = m.h, cx = w >> 1, cy = h >> 1, r = Math.min(cx, cy) - 5; disc(m, cx, cy, r, 0);
  carve(m, cx - 2, 3, cx + 1, cy, 0); carve(m, cx - 2, cy, cx + 1, h - 4, 0); carve(m, 3, cy - 2, cx, cy + 1, 0); carve(m, cx, cy - 2, w - 4, cy + 1, 0);
  for (const a of [0.785, 2.356, 3.927, 5.498]) { const px = Math.round(cx + Math.cos(a) * r * 0.55), py = Math.round(cy + Math.sin(a) * r * 0.55); carve(m, px, py, px + 1, py + 1, 1); }
  m.spawn = { x: cx * TS + 8, y: (cy + 2) * TS }; m.dg.cy = cy; exitPortal(m, cx - 1, cy + r - 1);
  m.dg.gates = [{ x: cx * TS, y: 4 * TS }, { x: cx * TS, y: (h - 5) * TS }, { x: 4 * TS, y: cy * TS }, { x: (w - 5) * TS, y: cy * TS }];
}
/* braided corridor maze (treasure vault) */
function layoutMaze(m) {
  const cw = Math.floor((m.w - 3) / 4), ch = Math.floor((m.h - 3) / 4), seen = new Uint8Array(cw * ch), deg = new Uint8Array(cw * ch), link = [];
  const cell = (cx, cy) => { carve(m, 3 + 4 * cx, 3 + 4 * cy, 4 + 4 * cx, 4 + 4 * cy); };
  const join = (a, b) => { const ax = a % cw, ay = Math.floor(a / cw), bx = b % cw, by = Math.floor(b / cw); carve(m, 3 + 4 * Math.min(ax, bx), 3 + 4 * Math.min(ay, by), 4 + 4 * Math.max(ax, bx), 4 + 4 * Math.max(ay, by)); deg[a]++; deg[b]++; };
  for (let i = 0; i < cw * ch; i++) cell(i % cw, Math.floor(i / cw));
  // cells are carved first; walls between them are re-closed unless linked
  for (let y = 1; y < m.h - 1; y++) for (let x = 1; x < m.w - 1; x++) { const lx = (x - 3) & 3, ly = (y - 3) & 3; if (x >= 3 && y >= 3 && (lx > 1 || ly > 1)) m.t[y * m.w + x] = 1; }
  const stack = [0]; seen[0] = 1;
  while (stack.length) {
    const a = stack[stack.length - 1], ax = a % cw, ay = Math.floor(a / cw), nb = [];
    if (ax > 0 && !seen[a - 1]) nb.push(a - 1); if (ax < cw - 1 && !seen[a + 1]) nb.push(a + 1); if (ay > 0 && !seen[a - cw]) nb.push(a - cw); if (ay < ch - 1 && !seen[a + cw]) nb.push(a + cw);
    if (!nb.length) { stack.pop(); continue; } const b = pick(nb); seen[b] = 1; join(a, b); stack.push(b);
  }
  for (let i = 0; i < cw * ch * 0.35; i++) { const a = ri(0, cw * ch - 1), ax = a % cw, ay = Math.floor(a / cw); const b = Math.random() < 0.5 ? (ax < cw - 1 ? a + 1 : -1) : (ay < ch - 1 ? a + cw : -1); if (b >= 0 && tileAt(m, 3 + 4 * (b % cw) - 1, 3 + 4 * Math.floor(b / cw) - 1) === 1 || b >= 0) join(a, b); }
  m.spawn = { x: (3 + 1) * TS, y: (3 + 1) * TS }; m.dg.cells = { cw, ch, deg }; exitPortal(m, 3, 3); m.dg.cy = 4;
  const ends = []; for (let i = 1; i < cw * ch; i++) ends.push(i); shuffle(ends); ends.sort((a, b) => (deg[a] === 1 ? 0 : 1) - (deg[b] === 1 ? 0 : 1));
  m.dg.cellPos = i => ({ x: (4 + 4 * (i % cw)) * TS, y: (4 + 4 * Math.floor(i / cw)) * TS });
  m.dg.order = ends; m.dg.exitCell = cw * ch - 1;
}
/* long trap corridor hall */
function layoutTrap(m) {
  const w = m.w, h = m.h, cy = h >> 1; carve(m, 3, cy - 4, w - 4, cy + 3); carve(m, w - 9, cy - 6, w - 4, cy + 5);
  m.spawn = { x: 5 * TS, y: cy * TS + 8 }; m.dg.cy = cy; exitPortal(m, 3, cy - 3); m.dg.rooms.push({ x0: 3, y0: cy - 4, x1: w - 4, y1: cy + 3 });
}


/* ======================================================================================================
   5. the run engine: enter, stages, tick, finish
   ====================================================================================================== */
const H = {};                                   // mode handlers (section 6)
Dg.H = H;
const baseOf = run => H[run.base || run.mode];
const todayNo = () => (SB.Daily && SB.Daily.today) ? SB.Daily.today() : Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
Dg.today = todayNo; Dg.weekday = () => ((todayNo() % 7) + 4 + 7) % 7;     // 0 = Sunday
const inRun = () => !!(G.run && G.run.zone === 'dg');
Dg.inRun = inRun;

function resetWorld() { // same reset Game.enterZone does, without building a field map
  G.ents = []; G.proj.length = 0; G.tele.length = 0; G.fx.length = 0; SB.FX.reset(); G.loot.length = 0; G.parts.length = 0; G.texts.length = 0; G.delayed.length = 0; G.respawn.length = 0; G.boss = null; G.recall = 0;
  const p = G.p; p.dead = false; p.act = null; p.dash = null; p.status = {}; p.kx = p.ky = 0; p.iframes = 0; p.stagger = 0; p.stun = 0;
  try { if (SB.Bots && SB.Bots.clearLive) SB.Bots.clearLive(); } catch (e) { }
}
function makeRun(o) {
  const c = cur(), mode = o.mode, run = { zone: 'dg', mode, base: null, diff: clamp(o.diff | 0, 0, 2), opts: Object.assign({}, o), t0: G.time, t: 0, kills: 0, bossKills: 0, stage: -1, phase: 'init', boons: [], aff: [], pending: [], over: false, won: false, hpMul: 1, atkMul: 1, spdMul: 1, eliteP: 0, ele: null, lv: 0, challenge: false, seed: (Math.random() * 4294967295) >>> 0, _lt: G.time, stageT0: G.time, chests: 0, score: 0 };
  run.lv = baseLv(run.diff);
  if (mode === 'daily') { const wd = Dg.weekday(); run.wd = wd; run.base = ['elem', 'rush', 'horde', 'vault', 'rift', 'tower', 'rush'][wd]; o = Object.assign({}, o, DAILY_CFG[wd]); run.rewMul = 0.6; }
  const h = baseOf(run); if (h && h.init) h.init(run, o);
  return run;
}
function enterDg(o) {
  o = o || {}; const c = cur(); if (!c || !G.p) return; const mode = Dg.modes[o.mode] ? o.mode : 'horde';
  o.mode = mode; const need = Dg.reqLv(mode); if (c.lv < need && !(SB.GM && SB.GM.cheat && SB.GM.cheat.noReq) && !o.force) { UI.toast(T('dg_req', { n: need }), '#f88'); return; }
  if (G.run && G.run.zone === 'dg' && !G.run.over) abandon(G.run, true);
  clearBuffs(); resetWorld(); const p = G.p; ensure(c);
  G.run = makeRun(o); const run = G.run;
  G.ents.push(p); loadStage(0);
  if (!G.ret || G.ret.zone !== 'town') { const n = Dg.npcs[Dg.modes[mode].npc]; G.ret = { zone: 'town', x: ((n ? n.x : 78) + 0.5) * TS, y: ((n ? n.y : 22) + 2) * TS }; }
  ensure(c).rec[mode].runs++; run.counted = true;
  if (G.run !== run) return;
  Game.refreshMerc(); const m = G.map; for (const e of G.ents) if (e.kind === 'merc') { e.x = p.x - 12; e.y = p.y + 4; }
  G.arriveCd = 0.5; G.zone = 'dungeon'; G.cam.x = p.x - G.W / 2; G.cam.y = p.y - G.H / 2;
  if (UI) { UI.zoneTitle({ name: SB.STR['dg_' + mode + '_name'] ? { en: SB.STR['dg_' + mode + '_name'][0], th: SB.STR['dg_' + mode + '_name'][1] } : { en: mode, th: mode }, kind: 'dungeon' }); UI.dirty = true; }
  Game.persist();
}
Dg.enter = enterDg;

function vacuumLoot() { for (let i = G.loot.length - 1; i >= 0; i--) { try { if (C.pickup(G.loot[i])) G.loot.splice(i, 1); } catch (e) { } } }
function loadStage(i) {
  const run = G.run, h = baseOf(run), p = G.p;
  const spec = h.spec(run, i); if (!spec) { finish(true); return; }
  if (i > 0) vacuumLoot();
  run.stage = i; run.spec = spec; run.phase = 'fight'; run.pending = []; run.stageT0 = G.time; run.picked = false; run.manual = !!spec.manual; run.sealed = false;
  G.ents = G.ents.filter(e => e.kind === 'player' || e.kind === 'merc'); G.proj.length = 0; G.tele.length = 0; G.loot.length = 0; G.fx.length = 0; G.delayed.length = 0; G.texts.length = 0; G.boss = null;
  try { if (SB.Bots && SB.Bots.clearLive) SB.Bots.clearLive(); } catch (e) { }
  const m = G.map = h.build(run, spec);
  p.x = m.spawn.x; p.y = m.spawn.y; p.kx = p.ky = 0; p.vx = p.vy = 0; p.act = null;
  for (const e of G.ents) if (e.kind === 'merc') { e.x = p.x - 12; e.y = p.y + 4; }
  G.arriveCd = 0.5; G.cam.x = p.x - G.W / 2; G.cam.y = p.y - G.H / 2;
  if (h.spawn) h.spawn(run, spec, m);
  spawnAlly(run);
  if (spec.k === 'rest') startRest(run, m); else if (!foesAlive() && !run.pending.length && !run.manual && !spec.noClear) C.delay(0.5, () => { if (G.run === run && run.stage === i) onClear(run); });
  if (spec.msg) UI.toast(spec.msg, '#ffd23f');
  if (i > 0) Game.persist();
}
function startRest(run, m) {
  run.phase = 'rest'; run.restT = G.time; const p = G.p; C.heal(p, p.maxHp * 0.5); p.mp = Math.min(p.st.maxMp, p.mp + p.st.maxMp * 0.5);
  for (const pt of m.portals) pt.hidden = false;
  const ids = shuffle(Object.keys(BOONS)).slice(0, 3); run.offer = ids; UI.toast(T('dg_rest_heal'), '#7f7');
  C.delay(0.4, () => { if (G.run === run && run.phase === 'rest') UI.open('dgboon'); });
}
function onClear(run) {
  if (run.over || run.phase !== 'fight') return; const m = G.map, h = baseOf(run);
  run.phase = 'clear'; vacuumLoot(); if (h.cleared) h.cleared(run, run.spec, m);
  if (run.over) return;
  const nxt = h.spec(run, run.stage + 1);
  if (!nxt) { finish(true); return; }
  UI.toast(T('dg_cleared'), '#ffd23f'); openDoors(m); if (!m.doors.length) loadStage(run.stage + 1);
}
function advance() { const run = G.run; if (!run || run.over || run.phase === 'adv') return; run.phase = 'adv'; run.restDone = false; loadStage(run.stage + 1); }

/* ---------- finish / payout / records ---------- */
function bestUpdate(rec, key, v, lowerBetter) { const o = rec.best[key]; if (o == null || (lowerBetter ? v < o : v > o)) { rec.best[key] = v; return o != null || true; } return false; }
function finish(win, silent) {
  const run = G.run; if (!run || run.zone !== 'dg' || run.over) return; run.over = true; run.won = !!win; run.tEnd = G.time; run.dur = run.t;
  const c = cur(), h = baseOf(run), rec = ensure(c).rec[run.mode]; let rew = { gold: 0 };
  try { rew = h.reward(run, win) || rew; } catch (e) { log('reward', e); }
  /* daily first clear bonus */
  run.first = false;
  if (run.mode === 'daily' && win) { const dd = ensure(c).daily, today = todayNo(), g = SB.Daily && SB.Daily.guard ? SB.Daily.guard() : { ok: true }; if (g.ok && dd.day !== today) { dd.day = today; dd.done = true; run.first = true; const lv = run.lv, k = 1 + run.diff * 0.5; rew.gold = (rew.gold || 0) + goldFor(lv, 6 * k); rew.xp = (rew.xp || 0) + 0.25 * k; rew.mats = (rew.mats || []).concat([['sinshard', 3 + run.diff * 2]]); rew.gems = (rew.gems || []).concat([[null, 1 + run.diff, 1]]); rew.gear = (rew.gear || []).concat([[4, 1, run.diff * 0.5]]); } }
  rew.lv = run.lv; if (run.rewMul && !run.first) { rew.gold = (rew.gold || 0) * run.rewMul; rew.xp = (rew.xp || 0) * run.rewMul; }
  run.result = payout(rew); run.result.first = run.first;
  /* records */
  rec.wins += win ? 1 : 0; if (win) rec.clears[run.diff] = (rec.clears[run.diff] || 0) + 1;
  const nr = [];
  const b = h.record ? h.record(run, win) : {}; for (const k in b) { const better = !rec.best[run.diff + k] || (b[k].low ? b[k].v < rec.best[run.diff + k] : b[k].v > rec.best[run.diff + k]); if (b[k].v > 0 && better) { rec.best[run.diff + k] = b[k].v; if (!b[k].quiet) nr.push(k); } }
  run.result.newRec = nr.length > 0;
  if (win && !run.skipRank) { try { SB.stat('dungeons'); } catch (e) { } }
  if (run.mode === 'tower' && run.floorsDone > 0) { try { SB.rankAdd('dg_tower', { v: run.floorsDone, diff: run.diff }); } catch (e) { } }
  clearBuffs(); stopFx(run); run.cleanup = true;                      // entities / telegraphs are removed from tick(): finish() can run inside the update loops
  if (G.map && G.map.portals) for (const pt of G.map.portals) if (pt.kind === 'exit') pt.hidden = false;
  try { Game.persist(); } catch (e) { }
  if (!silent) C.delay(win ? 1.6 : 0.4, () => { if (G.run === run) UI.open('dgresult'); });
}
function abandon(run, silent) { // left the instance without finishing: bank what was earned (no panel)
  if (!run || run.over) return; if (run.stage <= 0 && !run.kills && run.phase !== 'clear') { run.over = true; clearBuffs(); stopFx(run); return; }
  finish(false, true); if (!silent) UI.toast(T('dg_rewards_given'), '#7f7');
}
const stopFx = run => { const d = document.getElementById('dgdark'); if (d) d.style.display = 'none'; };
Dg.finish = finish;

/* ---------- per-frame tick (driven from SB.UI.frame, timed from G.time so it never runs while the world is paused) ---------- */
const AFF = {};                                 // rift affix definitions (section 6)
function tick() {
  const run = G.run; if (!run || run.zone !== 'dg') { hudHide(); return; }
  const p = G.p; if (!p) return;
  const dt = Math.min(0.1, G.time - (run._lt == null ? G.time : run._lt)); run._lt = G.time;
  if (run.over) {
    if (run.cleanup) { run.cleanup = false; for (const e of G.ents) if (e.kind !== 'player' && e.kind !== 'merc') { e.dead = true; e.hp = 0; e.fade = 0; } G.tele.length = 0; G.proj.length = 0; G.boss = null; }
    hudUpdate(run); return;
  }
  if (dt <= 0) { hudUpdate(run); return; }
  run.t += dt; const h = baseOf(run);
  for (const a of run.aff) { const d = AFF[a]; if (d && d.tick) try { d.tick(run, dt); } catch (e) { log('aff', a, e); } }
  if (run.elemTick) try { run.elemTick(run, dt); } catch (e) { log('elem', e); }
  if (h.tick) h.tick(run, dt);
  for (let i = run.pending.length - 1; i >= 0; i--) { const q = run.pending[i]; if (G.time >= q.at) { run.pending.splice(i, 1); try { q.fn(); } catch (e) { log('pending', e); } } }
  if (run.over) return;
  if (run.phase === 'fight' && !run.manual && G.time > run.stageT0 + 1 && !run.pending.length && foesAlive() === 0) onClear(run);
  if (run.phase === 'rest' && !run.picked && UI.modal !== 'dgboon' && G.time > run.restT + 1.5) { run.picked = true; addBoon(pick(run.offer || Object.keys(BOONS))); openDoors(G.map); run.phase = 'clear'; }
  if (run.phase === 'clear' && !p.dead && SB.tileAt(G.map, p.x, p.y) === 4) advance();
  hudUpdate(run);
}
{ const _f = UI.frame; UI.frame = function () { const r = _f.apply(this, arguments); try { tick(); } catch (e) { log('tick', e); } return r; }; }

/* ---------- HUD ---------- */
let hudEl = null, hudLast = '';
function hudHide() { if (hudEl && hudEl.style.display !== 'none') hudEl.style.display = 'none'; hudLast = ''; }
let hudT = -9;
function hudUpdate(run) {
  const now = performance.now(); if (now - hudT < 180 && hudEl && !run.over) return; hudT = now;
  if (!hudEl) { const host = document.getElementById('hud'); if (!host) return; hudEl = document.createElement('div'); hudEl.id = 'dghud'; hudEl.className = 'p pf'; hudEl.style.cssText = 'right:.5em;top:16.6em;min-width:12em;max-width:17em;padding:.3em .6em;font-size:.85em;pointer-events:none;line-height:1.35'; host.appendChild(hudEl); }
  const h = baseOf(run), lines = (h.hud ? h.hud(run) : []).filter(Boolean), mt = Dg.modes[run.mode];
  const tm = Math.floor(run.t), ts = Math.floor(tm / 60) + ':' + U.pad(tm % 60);
  let html = `<div style="color:${mt.col}"><b>${E(T('dg_' + run.mode + '_name'))}</b> <span class="dim">${E(N(D.DIFFS[run.diff]))}</span></div>`;
  if (run.mode === 'daily') html += `<div class="dim sm">${E(T('dg_wd' + run.wd))}</div>`;
  for (const l of lines) html += `<div>${l}</div>`;
  html += `<div class="dim">${T('dg_h_time')} ${ts} · ${T('dg_h_kills')} ${run.kills}</div>`;
  if (run.aff.length) html += run.aff.map(a => `<div class="sm" style="color:#e88">${E(T('dg_a_' + a))}</div>`).join('');
  if (run.boons.length) html += `<div class="sm" style="color:#9fd">${run.boons.map(b => E(T(BOONS[b].n).split(' (')[0])).join(', ')}</div>`;
  if (run.over) html += `<div class="good">${run.won ? T('dg_result_win') : T('dg_result_lose')}</div>`;
  if (html !== hudLast) { hudLast = html; hudEl.innerHTML = html; } if (hudEl.style.display !== 'block') hudEl.style.display = 'block';
}

/* ---------- wrappers around the core: enter, boss, death, kills, items, chests ---------- */
{ const _ez = Game.enterZone; Game.enterZone = function (zid, o) {
    if (zid === 'dg') { try { return enterDg(o); } catch (e) { log('enter', e); return _ez.call(Game, 'town'); } }
    if (G.run && G.run.zone === 'dg') { const r = G.run; try { abandon(r, true); clearBuffs(); stopFx(r); } catch (e) { log('leave', e); } }
    return _ez.apply(this, arguments);
  }; }
{ const _bd = Game.bossDown; Game.bossDown = function (e) {
    const run = G.run; if (!run || run.zone !== 'dg') return _bd.apply(this, arguments);
    const _ra = SB.rankAdd; SB.rankAdd = function () { };            // dungeon-category boss kills never enter the "fastest boss clear" boards
    try { _bd.apply(this, arguments); } finally { SB.rankAdd = _ra; }
    if (G.map && G.map.portals) for (const pt of G.map.portals) if (pt.kind === 'exit') pt.hidden = !(run.over || (run.spec && run.spec.k === 'rest'));
    run.bossKills++; const h = baseOf(run); if (h.bossDown) try { h.bossDown(run, e); } catch (er) { log('bossDown', er); }
  }; }
{ const _pd = Game.playerDied; Game.playerDied = function () {
    const run = G.run; if (!run || run.zone !== 'dg' || run.over) return _pd.apply(this, arguments);
    const p = G.p; SB.stat('deaths'); p.dead = false; p.hp = p.maxHp; p.mp = p.st.maxMp; p.status = {}; G.state2 = null;
    run.died = true; finish(false);
  }; }
{ const _ke = C.killEnemy; C.killEnemy = function (e) {
    const r = _ke.apply(this, arguments); const run = G.run;
    if (run && run.zone === 'dg' && !run.over && e && e.dg) { run.kills++; const h = baseOf(run); try { if (h.onKill) h.onKill(run, e); for (const a of run.aff) if (AFF[a] && AFF[a].kill) AFF[a].kill(run, e); } catch (er) { log('kill', er); } }
    return r;
  }; }
{ const _hit = C.hit; C.hit = function (att, tgt, o) {
    const d = _hit.apply(this, arguments); const run = G.run;
    if (run && run.zone === 'dg' && run.vamp && att && att.team === 1 && tgt && tgt.kind === 'player' && d > 0 && !att.dead) C.heal(att, d * 0.4);
    return d;
  }; }
{ const _ui = Game.useItem; Game.useItem = function (kind, id) {
    const run = G.run; if (run && run.zone === 'dg' && run.noPot) { const d = kind === 'cons' && D.CONS[id]; if (d && (d.heal || d.mana)) { UI.toast(T('dg_pot_sealed'), '#f88'); return false; } }
    return _ui.apply(this, arguments);
  }; }
{ const _ia = Game.interact; Game.interact = function () {
    const run = G.run; if (run && run.zone === 'dg' && !run.over) { let it = null; try { it = Game.nearestInteract(); } catch (e) { }
      if (it && it.type === 'chest' && !it.ch.open) { const h = baseOf(run); if (h.chest) { let r = false; try { r = h.chest(run, it.ch); } catch (e) { log('chest', e); } if (r) return; } run.chests++; } }
    return _ia.apply(this, arguments);
  }; }


/* ======================================================================================================
   6. category handlers: init / spec(stage) / build / spawn / tick / cleared / reward / record / hud
   ====================================================================================================== */
const OWN = { team: 1, dead: false, kind: 'trap', st: { P: 0, M: 0 }, x: 0, y: 0, r: 0, fade: 0 };
function strike(x, y, r, t, pct, col, status) { // telegraphed ground hazard that hurts the player (percent of max HP)
  C.tele(OWN, 'circle', x, y, r, t, {}, { noHit: true, onDone() {
    const p = G.p; C.fxRing(x, y, r, col, 0.3); C.burst(x, y, col, 8, 70); if (!p || p.dead || !inRun() || G.run.over) return;
    if (Math.hypot(p.x - x, p.y - y) <= r + p.r && p.iframes <= 0) { C.raw(OWN, p, Math.max(1, p.maxHp * pct), col); if (status) C.applyStatus(p, status, OWN, 10); }
  } });
}
const nearPlayer = (spread, avoid) => { const p = G.p, a = Math.random() * 6.283, d = rnd(avoid || 0, spread); const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; return SB.solidAt(G.map, x, y) ? { x: p.x, y: p.y } : { x, y }; };
const addPending = (run, delay, fn) => run.pending.push({ at: G.time + delay, fn });
const elapsedStr = t => Math.floor(t / 60) + ':' + U.pad(Math.floor(t) % 60);
function seedRng() { return (Math.random() * 4294967295) >>> 0; }
const BOSS_THEME = bid => theme(THEME_OF_ELE[(D.BOSSES[bid] || {}).ele] || 'keep');
const FLOOR_THEMES = ['keep', 'ruin', 'graveyard', 'mine', 'crystal', 'icecave', 'volcano', 'void', 'sky', 'clockwork', 'mansion', 'sunken'];
const hallMap = (th, w, h, pillars) => { const m = mapBase(w || 46, h || 30, th, seedRng()); layoutHall(m, pillars !== false); addDoor(m); return finishMap(m); };

/* ---------- Survival Horde ---------- */
H.horde = {
  init(run, o) { run.waveMax = o.waves || (run.diff >= 2 ? 12 : 10); run.wave = 0; run.waveCleared = 0; run.waveLive = false; run.nextAt = G.time + 4; run.waveT0 = 0; run.acc = { gold: 0, xp: 0 }; run.finalBoss = run.waveMax >= 10; },
  spec(run, i) { return i === 0 ? { k: 'pit', manual: true } : null; },
  build(run) { const m = mapBase(44, 36, run.opts.theme || pick(['keep', 'ruin', 'mine', 'graveyard', 'volcano']), seedRng()); layoutRing(m); return finishMap(m); },
  spawn(run) { UI.toast(T('dg_wave_n', { n: 1 }), '#ffd23f'); },
  tick(run, dt) {
    if (!run.waveLive) { if (run.wave < run.waveMax && G.time >= run.nextAt) startWave(run); return; }
    if (!run.pending.length && foesAlive() === 0) {
      run.waveLive = false; run.waveCleared = run.wave; const lv = baseLv(run.diff, run.wave * 0.4); run.acc.gold += goldFor(lv, 0.5 * (1 + run.wave * 0.08)); run.acc.xp += 0.012;
      C.heal(G.p, G.p.maxHp * 0.2); vacuumLoot(); UI.toast(T('dg_cleared'), '#ffd23f');
      if (run.wave >= run.waveMax) { finish(true); return; } run.nextAt = G.time + 6;
    } else if (G.time - run.waveT0 > 50 && run.wave < run.waveMax) { startWave(run); }
  },
  hud(run) { return [run.waveLive || run.wave === 0 ? `${T('dg_h_wave')} <b>${Math.max(1, run.wave)}</b>/${run.waveMax} · ${T('dg_h_left')} ${foesAlive() + run.pending.length}` : `${T('dg_h_next')} ${Math.max(0, Math.ceil(run.nextAt - G.time))}s`]; },
  reward(run, win) {
    const W = run.waveCleared, lv = run.lv, r = { gold: run.acc.gold, xp: run.acc.xp, mats: [['bone', W], ['essence', Math.floor(W / 3)], ['sinshard', Math.floor(W / 4)]], gems: [], gear: [], lv };
    if (W >= 5) r.gems.push([null, run.diff, Math.floor(W / 5)]); if (win) { r.gear.push([3 + (run.diff > 0 ? 1 : 0), 1 + run.diff, run.diff * 0.4]); r.gold += goldFor(lv, 2.5); r.xp += 0.08; } return r;
  },
  record(run) { return { wave: { v: run.waveCleared }, time: run.won ? { v: Math.round(run.t), low: true } : { v: 0 } }; }
};
function startWave(run) {
  const w = ++run.wave, m = G.map, gates = m.dg.gates; run.waveLive = true; run.waveT0 = G.time;
  const lv = baseLv(run.diff, w * 0.4), boss = run.finalBoss && w === run.waveMax, mini = !boss && w % 5 === 0, n = clamp(Math.round((4 + w * 1.6) * (run.swarm || 1)), 4, 30);
  UI.toast(mini || boss ? T('dg_wave_boss') : T('dg_wave_n', { n: w }), mini || boss ? '#f88' : '#ffd23f');
  for (let k = 0; k < n; k++) addPending(run, 0.4 + k * 0.28, () => { if (run.over) return; const g = gates[k % 4], el = eliteRoll(run); const e = foe(run, lv, g.x + rnd(-10, 10), g.y + rnd(-10, 10), { elite: el }); C.burst(e.x, e.y, '#a8f', 6, 50); });
  if (boss) addPending(run, 1.5, () => { const g = gates[2], b = pick(BOSS_IDS()), e = mkBoss(b, lv, g.x + 24, g.y, run.diff); e.dg = true; G.ents.push(e); G.boss = e; });
  else if (mini) addPending(run, 1.2, () => { const g = gates[Math.floor(Math.random() * 4)]; foe(run, lv + 1, g.x, g.y, { elite: ['armored', 'shielded'], hpMul: 3.2, atkMul: 1.15 }); });
}

/* ---------- Endless Tower ---------- */
const towerFloor = (run, i) => { const blk = Math.floor(i / 6), pos = i % 6; return pos === 5 ? null : run.startFloor + blk * 5 + pos; };
H.tower = {
  init(run, o) { run.startFloor = Math.max(1, o.start | 0 || 1); run.maxFloor = o.maxFloor || 0; run.floorsDone = run.startFloor - 1; },
  spec(run, i) {
    const f = towerFloor(run, i);
    if (f == null) { const nf = run.startFloor + (Math.floor(i / 6) + 1) * 5; return run.maxFloor && nf > run.maxFloor ? null : { k: 'rest' }; }
    if (run.maxFloor && f > run.maxFloor) return null;
    return { k: f % 5 === 0 ? 'boss' : 'fight', floor: f, msg: f % 5 === 0 ? T('dg_floor_boss') : T('dg_floor_n', { n: f }) };
  },
  build(run, spec) {
    if (spec.k === 'rest') return restMap();
    const th = FLOOR_THEMES[Math.floor((spec.floor - 1) / 5) % FLOOR_THEMES.length];
    if (spec.k === 'boss') return hallMap(th);
    const m = mapBase(64, 26, th, seedRng()); layoutRooms(m, 3, 1.0 + Math.min(0.6, spec.floor * 0.02)); return finishMap(m);
  },
  spawn(run, spec, m) {
    if (spec.k === 'rest') return; const f = spec.floor; run.hpMul = 1 + 0.04 * (f - 1); run.atkMul = 1 + 0.02 * (f - 1); const lv = baseLv(run.diff, (f - 1) * 0.35); run.curLv = lv; run.eliteP = Math.min(0.4, f * 0.012);
    if (spec.k === 'boss') { const bs = m.bossSpawn, ids = BOSS_IDS(), e = mkBoss(ids[(Math.floor(f / 5) - 1) % ids.length], lv + 1, bs.x, bs.y, run.diff); e.maxHp = Math.round(e.maxHp * run.hpMul); e.hp = e.maxHp; e.st.P *= run.atkMul; e.st.M *= run.atkMul; e.st.maxHp = e.maxHp; e.dg = true; G.ents.push(e); G.boss = e; return; }
    for (const s of m.spawns) foe(run, lv, s.x, s.y, { elite: eliteRoll(run) });
  },
  cleared(run, spec) { if (spec.floor) run.floorsDone = Math.max(run.floorsDone, spec.floor); },
  hud(run) { const sp = run.spec; return [sp && sp.floor ? `${T('dg_h_floor')} <b>${sp.floor}</b>${sp.k === 'boss' ? ' ☠' : ''} · ${T('dg_h_left')} ${foesAlive()}` : `${T('dg_stage_rest')} · ${T('dg_h_floor')} ${run.floorsDone}`, run.maxFloor ? `/ ${run.maxFloor}` : null]; },
  reward(run, win) {
    const n = Math.max(0, run.floorsDone - run.startFloor + 1), lv = run.lv, r = { gold: 0, xp: 0, mats: [], gems: [], gear: [], lv: baseLv(run.diff, n * 0.35) };
    for (let f = 0; f < n; f++) r.gold += goldFor(baseLv(run.diff, f * 0.35), 0.35 * (1 + f * 0.03)); r.xp = 0.01 * n;
    const g5 = Math.floor(run.floorsDone / 5) - Math.floor((run.startFloor - 1) / 5); if (g5 > 0) r.gear.push([3 + (run.diff > 0 ? 1 : 0), g5, 0.3 * run.diff]);
    const m10 = Math.floor(run.floorsDone / 10) - Math.floor((run.startFloor - 1) / 10); if (m10 > 0) { r.gems.push([null, run.diff + 1, m10]); r.mats.push(['sinshard', 2 * m10], ['essence', 3 * m10]); r.gold += goldFor(lv, 2 * m10); }
    if (win) r.gold += goldFor(lv, 2); return r;
  },
  record(run) { return { floor: { v: run.floorsDone } }; }
};

/* ---------- shared rest shrine (boon pick) ---------- */
function restMap() { const m = mapBase(26, 14, 'lair', seedRng()); layoutHall(m, false); m.bossSpawn = null; m.props.push({ k: 'altar', x: 13, y: 6 }, { k: 'brazier', x: 9, y: 4 }, { k: 'brazier', x: 17, y: 4 }); for (const q of [[13, 6], [9, 4], [17, 4]]) m.t[q[1] * m.w + q[0]] = 1; addDoor(m); return finishMap(m); }
/* ---------- Boss Rush ---------- */
H.rush = {
  init(run, o) { const ids = BOSS_IDS(); run.nb = Math.min(ids.length, o.bosses || [3, 5, 7][run.diff]); run.list = ids.slice(0, run.nb); if (run.diff === 0 && !o.bosses) run.list = shuffle(ids.slice(0, 5)).slice(0, 3); run.acc = { gold: 0 }; },
  spec(run, i) { const j = i >> 1; if (j >= run.nb) return null; if (i & 1) return j + 1 < run.nb ? { k: 'rest' } : null; return { k: 'boss', j, bid: run.list[j], msg: SB.n(D.BOSSES[run.list[j]].name) }; },
  build(run, spec) { return spec.k === 'rest' ? restMap() : hallMap(BOSS_THEME(spec.bid)); },
  spawn(run, spec, m) { if (spec.k !== 'boss') return; const lv = baseLv(run.diff, spec.j * 0.6), bs = m.bossSpawn, e = mkBoss(spec.bid, lv, bs.x, bs.y, run.diff); e.dg = true; G.ents.push(e); G.boss = e; },
  bossDown(run, e) { run.acc.gold += goldFor(e.lv, 1.6); },
  hud(run) { const sp = run.spec; return [`${T('dg_h_boss')} <b>${sp && sp.j != null ? sp.j + 1 : Math.floor(run.stage / 2) + 1}</b>/${run.nb}`]; },
  reward(run, win) {
    const nb = run.bossKills, lv = run.lv, r = { gold: run.acc.gold, xp: 0.05 * nb, mats: [['sinshard', nb], ['essence', nb]], gems: [], gear: [], lv };
    if (nb >= 2) r.gear.push([3 + (run.diff > 0 ? 1 : 0), Math.floor(nb / 2), 0.4 * run.diff]);
    if (win) { r.gear.push([4, 1 + (run.diff > 1 ? 1 : 0), 0.5 + 0.3 * run.diff]); r.gems.push([null, 1 + run.diff, 1 + run.diff]); r.mats.push(['sinshard', run.nb], ['essence', run.nb * 2]); r.gold += goldFor(lv, 3); r.xp += 0.1; } return r;
  },
  record(run) { return { bosses: { v: run.bossKills }, time: run.won ? { v: Math.round(run.t), low: true } : { v: 0 } }; }
};

/* ---------- Treasure Vault ---------- */
H.vault = {
  init(run, o) { run.limit = [160, 140, 120][run.diff]; run.loot = { gold: 0, gear: 0, gems: 0 }; run.nCh = 0; run.keyNeed = 0; },
  spec(run, i) { return i === 0 ? { k: 'maze', manual: true, msg: T('dg_vault_start') } : i === 1 ? { k: 'trap', manual: true, msg: T('dg_trap_fire') } : null; },
  build(run, spec) {
    if (spec.k === 'trap') { const m = mapBase(58, 18, 'mine', seedRng()); layoutTrap(m); return finishMap(m); }
    const m = mapBase(51, 35, pick(['mine', 'ruin', 'crystal', 'keep']), seedRng()); layoutMaze(m); return finishMap(m);
  },
  spawn(run, spec, m) {
    const lv = baseLv(run.diff, 0);
    if (spec.k === 'trap') {
      for (const q of freePts(m, 5 + run.diff, { x0: 20, x1: 48, minD: 10 })) foe(run, lv, q.x, q.y, { elite: eliteRoll(run) });
      const cy = m.dg.cy; m.chests.push({ x: 54 * TS, y: cy * TS, open: false, kind: 'final' }); run.jets = [];
      for (let i = 0; i < 5; i++) run.jets.push({ x: (14 + i * 7) * TS, next: G.time + 1.5 + i * 0.55 }); return;
    }
    const cp = m.dg.cellPos, order = m.dg.order, cells = m.dg.cells, nCh = 9; run.nCh = nCh; run.keyNeed = Math.ceil(nCh / 2);
    const kinds = shuffle(['gold', 'gold', 'gold', 'loot', 'loot', 'loot', 'mimic', 'mimic', 'trap'].slice(0, nCh)).concat([]);
    for (let i = 0; i < nCh; i++) { const q = cp(order[i % order.length]); m.chests.push({ x: q.x, y: q.y, open: false, kind: kinds[i] }); }
    const ex = cp(m.dg.exitCell); const tx = Math.floor(ex.x / TS) - 1, ty = Math.floor(ex.y / TS) - 1;
    for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) m.t[(ty + dy) * m.w + tx + dx] = 3; m.doors = [{ tx: tx + 1, ty, open: false }]; SB.bakeMap(m);
    const ng = 8 + run.diff * 2; const picks = shuffle(Array.from({ length: cells.cw * cells.ch - 3 }, (_, i) => i + 2)).slice(0, ng);
    for (const ci of picks) { const q = cp(ci); if (Math.hypot(q.x - m.spawn.x, q.y - m.spawn.y) > 8 * TS) foe(run, lv, q.x, q.y, { elite: eliteRoll(run) }); }
    for (const e of G.ents) if (e.dg) { e.ai.state = 'patrol'; e.ai.alert = false; }
  },
  tick(run, dt) {
    const sp = run.spec; if (!sp) return; const left = run.limit - run.t;
    if (left <= 0 && !run.over) { UI.toast(T('dg_vault_sealed'), '#f88'); finish(false); return; }
    if (sp.k === 'maze' && run.phase === 'fight' && run.chests >= run.keyNeed) { run.phase = 'clear'; openDoors(G.map); }
    if (sp.k === 'trap' && run.jets) for (const j of run.jets) if (G.time >= j.next) { j.next = G.time + 3.3; const cy = G.map.dg.cy, y = (cy + rnd(-3, 2.5)) * TS; strike(j.x, y, 20, 1.0, 0.1 + run.diff * 0.03, '#ff7a2a', 'burn'); for (let k = 0; k < 2; k++) strike(j.x + rnd(-26, 26), (cy + rnd(-3, 2.5)) * TS, 14, 1.0, 0.07 + run.diff * 0.02, '#ff7a2a'); }
  },
  chest(run, ch) {
    const kind = ch.kind || 'loot', p = G.p, lv = baseLv(run.diff, 0);
    if (kind === 'mimic') { ch.open = true; run.chests++; UI.toast(T('dg_mimic'), '#f88'); const e = foe(run, lv + 1, ch.x, ch.y, { elite: ['armored'], hpMul: 1.6, atkMul: 1.2 }); e.def = Object.assign({}, e.def); C.burst(ch.x, ch.y, '#c9a227', 16, 90); return true; }
    if (kind === 'trap' && !ch.sprung) { ch.sprung = true; UI.toast(T('dg_chest_trap'), '#f88'); if (Math.random() < 0.5) { UI.toast(T('dg_chest_poison'), '#9f4'); C.applyStatus(p, 'poison', OWN, p.maxHp * 0.6); for (let k = 0; k < 3; k++) C.delay(0.2 + k * 0.5, () => { if (!p.dead && inRun()) C.raw(OWN, p, p.maxHp * 0.03, '#9f4'); }); } else for (let k = 0; k < 4 + run.diff; k++) { const a = k * 1.57 + Math.random(), e = foe(run, lv, ch.x + Math.cos(a) * 26, ch.y + Math.sin(a) * 26, {}); } }
    ch.open = true; run.chests++;
    if (kind === 'final') { C.gold(goldFor(lv, 3), ch.x, ch.y); for (let i = 0; i < 3; i++) C.dropItem(ch.x + rnd(-12, 12), ch.y + rnd(-8, 8), SB.genItem(lv, { min: 4, bonus: 0.6 + run.diff * 0.4, drop: p.st.drop })); const gi = gemItem(null, 1 + run.diff, 2); if (gi) C.dropItem(ch.x, ch.y, gi); run.loot.gold += goldFor(lv, 3); run.loot.gear += 3; C.burst(ch.x, ch.y, '#ffd23f', 30, 110); addPending(run, 1.2, () => finish(true)); return true; }
    const g = goldFor(lv, kind === 'gold' ? 1.4 : 0.5); C.gold(g, ch.x, ch.y); run.loot.gold += g;
    if (kind === 'loot' || kind === 'trap' || Math.random() < 0.3) { C.dropItem(ch.x + rnd(-8, 8), ch.y + rnd(-6, 6), SB.genItem(lv, { min: Math.random() < 0.35 ? 3 : 2, bonus: D.DIFFS[run.diff].rar + 0.5, drop: p.st.drop })); run.loot.gear++; }
    if (Math.random() < 0.35) { const gi = gemItem(null, run.diff > 0 ? 1 : 0, 1); if (gi) { C.dropItem(ch.x, ch.y, gi); run.loot.gems++; } }
    C.burst(ch.x, ch.y, '#ffd23f', 18, 90); UI.toast(T(kind === 'gold' ? 'dg_chest_gold' : 'dg_chest_loot'), '#ffd23f'); return true;
  },
  hud(run) { const sp = run.spec, left = Math.max(0, Math.ceil(run.limit - run.t)); return [`<span style="color:${left < 30 ? '#f66' : '#ffd23f'}">${T('dg_h_time')} ${left}s</span>`, sp && sp.k === 'maze' ? `${T('dg_h_chests')} <b>${run.chests}</b>/${run.nCh}${run.chests >= run.keyNeed ? ' ✓' : ' (' + run.keyNeed + ')'}` : T('dg_stage_trap')]; },
  reward(run, win) {
    const lv = run.lv, left = Math.max(0, run.limit - run.t) / run.limit, r = { gold: 0, xp: 0.02 * run.chests, mats: [['essence', Math.floor(run.chests / 2)]], gems: [], gear: [], lv };
    if (win) { r.gold += goldFor(lv, 2 + 3 * left); r.xp += 0.1; r.gems.push([null, run.diff, 1]); r.mats.push(['sinshard', 2 + run.diff]); r.gear.push([3, 1, 0.3 * run.diff]); } return r;
  },
  record(run) { return { loot: { v: run.loot.gold }, time: run.won ? { v: Math.round(run.t), low: true } : { v: 0 } }; }
};


/* ---------- Elemental Trials ---------- */
const ELE = { fire: { ene: 'fire', th: 'volcano', haz: 2, boss: 'wrath_titan', mats: [['ember', 1], ['sinshard', 0.5]], gem: 'ruby', col: '#ff7a2a' }, ice: { ene: 'ice', th: 'icecave', haz: 2, boss: 'sloth_wyrm', mats: [['frost', 1], ['sinshard', 0.5]], gem: 'sapphire', col: '#7fd8ff' },
  storm: { ene: 'lightning', th: 'sky', haz: 0, boss: 'greed_hoarder', mats: [['spark', 1], ['sinshard', 0.5]], gem: 'topaz', col: '#ffe04a' }, shadow: { ene: 'dark', th: 'void', haz: 2, boss: 'lust_siren', mats: [['essence', 1], ['venom', 0.6], ['sinshard', 0.5]], gem: 'onyx', col: '#b06cff' } };
Dg.ELE = ELE;
const eleOf = (run, spec) => (spec && spec.ele) || run.elem;
const ELEM_TICK = {
  fire(run, dt) { if (G.time < (run._et || 0)) return; run._et = G.time + 4.2; const n = 2 + run.diff; for (let i = 0; i < n; i++) { const q = nearPlayer(70, 12); strike(q.x, q.y, 22, 1.2, 0.07 + run.diff * 0.02, '#ff7a2a', 'burn'); } },
  ice(run, dt) { if (G.time < (run._et || 0)) return; run._et = G.time + 5.5; const q = nearPlayer(60, 10); strike(q.x, q.y, 26, 1.2, 0.06 + run.diff * 0.02, '#7fd8ff', 'freeze'); if (Math.random() < 0.5) { const p = G.p; C.applyStatus(p, 'slow', OWN, 5); C.text(p.x, p.y - 18, '❄', '#7fd8ff', true); } },
  storm(run, dt) { if (G.time < (run._et || 0)) return; run._et = G.time + 2.6; const q = nearPlayer(80, 4); strike(q.x, q.y, 16, 0.85, 0.08 + run.diff * 0.02, '#ffe04a', 'shock'); if (run.diff > 0) { const q2 = nearPlayer(80, 4); strike(q2.x, q2.y, 16, 1.0, 0.06, '#ffe04a'); } },
  shadow(run, dt) { darkOn(0.86); }
};
function darkOn(a) { // darkness vignette centred on the hero's screen position
  let d = document.getElementById('dgdark'); if (!d) { const host = document.getElementById('hud'); if (!host) return; d = document.createElement('div'); d.id = 'dgdark'; d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:29;display:none'; host.parentNode.insertBefore(d, host); }
  const p = G.p, cv = document.getElementById('cv'); let x = '50%', y = '50%', k = 2.4;
  if (p && cv) { const r = G.rect || cv.getBoundingClientRect(), sx = r.width / G.W; x = Math.round(r.left + (p.x - Math.round(G.cam.x)) * sx) + 'px'; y = Math.round(r.top + (p.y - Math.round(G.cam.y)) * sx) + 'px'; k = sx; }
  const r1 = Math.round(34 * k), r2 = Math.round(62 * k), r3 = Math.round(120 * k);
  const bg = `radial-gradient(circle at ${x} ${y}, rgba(0,0,0,0) ${r1}px, rgba(0,0,6,${(a * 0.55).toFixed(2)}) ${r2}px, rgba(0,0,6,${a}) ${r3}px)`;
  if (d._bg !== bg) { d._bg = bg; d.style.background = bg; } if (d.style.display !== 'block') d.style.display = 'block';
}
H.elem = {
  init(run, o) { run.elem = o.elem && ELE[o.elem] ? o.elem : 'fire'; run.all = o.elem === 'all'; run.eleSeq = ['fire', 'ice', 'storm', 'shadow']; run.stagesDone = 0; run.ele = ELE[run.all ? 'fire' : run.elem].ene; },
  spec(run, i) {
    if (run.all) return i < 4 ? { k: 'fight', ele: run.eleSeq[i], i, elite: i === 3, msg: T('dg_elem_' + run.eleSeq[i]) } : null;
    return i === 0 ? { k: 'fight', i, msg: T('dg_elem_' + run.elem) } : i === 1 ? { k: 'fight', i, elite: true } : i === 2 ? { k: 'boss', i, msg: SB.n(D.BOSSES[ELE[run.elem].boss].name) } : null;
  },
  build(run, spec) {
    const el = eleOf(run, spec), E0 = ELE[el]; run.ele = E0.ene; run.vamp = el === 'shadow'; run.spdMul = el === 'storm' ? 1.15 : 1; run.elemTick = ELEM_TICK[el]; run._et = G.time + 2.5; if (el !== 'shadow') stopFx(run);
    if (spec.k === 'boss') return hallMap(E0.th);
    const m = mapBase(64, 26, E0.th, seedRng()); layoutRooms(m, 3, 1.0); if (E0.haz) lakes(m, 5, 2, 1.4, 2.6); return finishMap(m);
  },
  spawn(run, spec, m) {
    const el = eleOf(run, spec), lv = baseLv(run.diff, spec.i * 0.5);
    if (spec.k === 'boss') { const bs = m.bossSpawn, e = mkBoss(ELE[el].boss, lv + 1, bs.x, bs.y, run.diff); e.dg = true; G.ents.push(e); G.boss = e; return; }
    m.spawns.forEach((s, k) => foe(run, lv, s.x, s.y, { elite: spec.elite && k < 3 ? eliteRoll(run, true) : eliteRoll(run) }));
  },
  cleared(run) { run.stagesDone++; },
  hud(run) { const el = eleOf(run, run.spec), E0 = ELE[el]; return [`<span style="color:${E0.col}">${T('dg_elem_' + el)}</span> · ${T('dg_h_stage')} <b>${(run.spec ? run.spec.i : 0) + 1}</b>/${run.all ? 4 : 3} · ${T('dg_h_left')} ${foesAlive()}`]; },
  reward(run, win) {
    const sd = run.stagesDone, el = run.all ? 'any' : run.elem, lv = run.lv, k = 1 + run.diff * 0.6, r = { gold: 0, xp: 0.05 * sd, mats: [], gems: [], gear: [], lv };
    for (let i = 0; i < sd; i++) r.gold += goldFor(lv, 1.2);
    const list = run.all ? ['fire', 'ice', 'storm', 'shadow'] : [el]; for (const e of list) for (const [id, q] of ELE[e].mats) r.mats.push([id, Math.max(1, Math.round((run.all ? sd / 4 : sd) * q * 3 * k))]);
    if (win) { for (const e of list) r.gems.push([ELE[e].gem, run.diff, 1]); r.gear.push([3 + (run.diff > 0 ? 1 : 0), 1 + (run.diff > 1 ? 1 : 0), 0.4 + 0.3 * run.diff]); r.gold += goldFor(lv, 2.5); r.xp += 0.1; r.mats.push(['sinshard', 2 + run.diff * 2]); } return r;
  },
  record(run) { return { time: run.won ? { v: Math.round(run.t), low: true } : { v: 0 } }; }
};

/* ---------- Cursed Rift ---------- */
Object.assign(AFF, {
  glass: { apply(run) { run.atkMul *= 1.45; const p = G.p; Game.addTBuff('dgb_glass', { allDmg: 45 }, 99999); } },
  swarm: { apply(run) { run.swarm = 1.6; run.extraSpawn = 0.6; } },
  haste: { apply(run) { run.spdMul *= 1.3; } },
  vamp: { apply(run) { run.vamp = true; } },
  plague: { tick(run, dt) { if (G.time < (run._pl || 0)) return; run._pl = G.time + 4; const p = G.p; C.applyStatus(p, 'poison', OWN, p.maxHp * 0.25); } },
  unstable: { kill(run, e) { if (e.kind === 'enemy') strike(e.x, e.y, 24, 0.8, 0.08, '#ff9a3a'); } },
  titan: { apply(run) { run.hpMul *= 1.7; run.lootBonus = 0.4; } },
  bloodmoon: { apply(run) { run.noPot = true; } },
  frail: { apply(run) { const p = G.p; Game.addTBuff('dgb_frail', { maxHp: -Math.round(p.st.maxHp * 0.25) }, 99999); } },
  elite: { apply(run) { run.eliteP = 1; } },
  lightning: { tick(run, dt) { if (G.time < (run._lt2 || 0)) return; run._lt2 = G.time + 3.2; const q = nearPlayer(70, 5); strike(q.x, q.y, 16, 0.9, 0.08, '#ffe04a', 'shock'); } },
  dark: { tick(run, dt) { darkOn(0.8); } }
});
Dg.AFF = AFF;
H.rift = {
  init(run, o) {
    run.curse = clamp(o.curse | 0 || 1, 1, 4); run.rewMulR = Math.pow(1.3, run.curse); run.stagesDone = 0;
    run.aff = shuffle(Object.keys(AFF)).slice(0, run.curse); run.bossId = pick(BOSS_IDS());
    for (const a of run.aff) if (AFF[a].apply) try { AFF[a].apply(run); } catch (e) { log('affix', a, e); }
  },
  spec(run, i) { return i < 3 ? { k: 'fight', i, elite: i === 2, msg: i === 0 ? T('dg_rift_name') : null } : i === 3 ? { k: 'boss', i, msg: SB.n(D.BOSSES[run.bossId].name) } : null; },
  build(run, spec) {
    const th = ['void', 'graveyard', 'crystal', 'volcano', 'mansion', 'icecave'][Math.floor(run.seed / 7 + spec.i) % 6]; run.rtheme = run.rtheme || th;
    if (spec.k === 'boss') return hallMap(BOSS_THEME(run.bossId));
    const m = mapBase(64, 26, run.rtheme, seedRng()); layoutRooms(m, 3, 1.0 * (run.extraSpawn ? 1.5 : 1)); if (run.aff.includes('dark')) { /* dark affix */ } return finishMap(m);
  },
  spawn(run, spec, m) {
    const lv = baseLv(run.diff, spec.i * 0.6 + run.curse * 0.5);
    if (spec.k === 'boss') { const bs = m.bossSpawn, e = mkBoss(run.bossId, lv + 1, bs.x, bs.y, run.diff); e.maxHp = Math.round(e.maxHp * run.hpMul); e.hp = e.maxHp; e.st.maxHp = e.maxHp; e.st.P *= run.atkMul; e.st.M *= run.atkMul; if (run.spdMul > 1) e.spd *= Math.min(1.15, run.spdMul); e.dg = true; G.ents.push(e); G.boss = e; return; }
    m.spawns.forEach((s, k) => foe(run, lv, s.x, s.y, { elite: spec.elite && k < 3 ? eliteRoll(run, true) : eliteRoll(run) }));
  },
  cleared(run) { run.stagesDone++; },
  hud(run) { return [`${T('dg_curse')} <b>${run.curse}</b> · ${T('dg_h_stage')} ${(run.spec ? run.spec.i : 0) + 1}/4 · ${T('dg_h_left')} ${foesAlive()}`]; },
  reward(run, win) {
    const sd = run.stagesDone, lv = run.lv, k = run.rewMulR * (1 + (run.lootBonus || 0) * 0.5), r = { gold: 0, xp: 0.04 * sd * k, mats: [['sinshard', Math.round(sd * run.curse * 0.8)], ['essence', Math.round(sd * 1.5 * k)]], gems: [], gear: [], lv };
    for (let i = 0; i < sd; i++) r.gold += goldFor(lv, 1.1 * k);
    if (sd >= 2) r.gear.push([3 + (run.curse >= 3 ? 1 : 0), 1, 0.3 * run.curse]);
    if (win) { r.gear.push([4, 1 + (run.curse >= 3 ? 1 : 0), 0.4 * run.curse]); r.gems.push([null, Math.floor(run.curse / 2) + run.diff, 1 + (run.curse >= 3 ? 1 : 0)]); r.gold += goldFor(lv, 3 * k); r.xp += 0.1 * k; } return r;
  },
  record(run) { return { curse: { v: run.won ? run.curse : 0 }, time: run.won ? { v: Math.round(run.t), low: true } : { v: 0 } }; }
};
/* extra enemies for the swarm affix: foe() runs through run.swarm for fight stages */
{ const _spawn = H.rift.spawn; H.rift.spawn = function (run, spec, m) { _spawn.apply(this, arguments); if (run.swarm && spec.k === 'fight') { const lv = baseLv(run.diff, spec.i * 0.6 + run.curse * 0.5); for (const q of freePts(m, Math.round(m.spawns.length * 0.4), { minD: 12 })) foe(run, lv, q.x, q.y, { elite: eliteRoll(run) }); } }; }

/* ---------- Daily Dungeon: a weekday preset on top of another handler ---------- */
const DAILY_CFG = [{ elem: 'all' }, { bosses: 2 }, { waves: 8 }, {}, { curse: 3 }, { maxFloor: 10, start: 1 }, { bosses: 4 }];
Dg.DAILY_CFG = DAILY_CFG;
H.daily = { init() { }, spec() { return null; }, build() { return null; }, reward() { return { gold: 0 }; } };


/* ======================================================================================================
   7. NPC panels, boon / result panels
   ====================================================================================================== */
const panels = UI.panels, acts = UI.acts;
const PS = () => (UI.st.dg = UI.st.dg || { diff: 0, elem: 'fire', curse: 1, start: 1, ally: false });
const gmOn = () => !!(cur() && (cur().gm || (SB.GM && SB.GM.cheat && SB.GM.cheat.noReq)));
const diffOpen = (rec, d) => d === 0 || gmOn() || (rec.clears[d - 1] || 0) > 0;
const fmtT = v => elapsedStr(v);
function recLines(mode, rec, c) {
  const L = [], b = rec.best; const row = (k, v) => L.push(`<span class="dim">${k}</span> <b>${v}</b>`);
  for (let d = 0; d < 3; d++) {
    const parts = [];
    if (b[d + 'floor']) parts.push(`${T('dg_best_floor')} <b>${b[d + 'floor']}</b>`);
    if (b[d + 'wave']) parts.push(`${T('dg_best_wave')} <b>${b[d + 'wave']}</b>`);
    if (b[d + 'bosses']) parts.push(`${T('dg_best_boss')} <b>${b[d + 'bosses']}</b>`);
    if (b[d + 'loot']) parts.push(`${T('dg_best_loot')} <b>${U.fmt(b[d + 'loot'])}g</b>`);
    if (b[d + 'curse']) parts.push(`${T('dg_curse')} <b>${b[d + 'curse']}</b>`);
    if (b[d + 'time']) parts.push(`${T('dg_best_time')} <b>${fmtT(b[d + 'time'])}</b>`);
    if (parts.length || rec.clears[d]) L.push(`<div class="sm"><span style="color:#c9a227">${E(N(D.DIFFS[d]))}</span> · ${T('dg_clears')} ${rec.clears[d] || 0}${parts.length ? ' · ' + parts.join(' · ') : ''}</div>`);
  }
  return `<div>${T('dg_runs')} <b>${rec.runs}</b></div>` + (L.length ? L.join('') : `<div class="dim sm">${T('dg_none')}</div>`);
}
function botsHtml() {
  try {
    const B = SB.Bots; if (!B || !B.online || !B.get) return '';
    const ids = B.online().slice(0, 40).map(id => B.get(id)).filter(r => r && /dungeon|boss/i.test(String(r.personality || r.pers || ''))).slice(0, 4);
    return `<h4>${T('dg_bots_in')}</h4>` + (ids.length ? ids.map(r => `<div class="sm"><span style="color:#8fc">[BOT]</span> ${E(r.name || '?')} <span class="dim">Lv ${r.lv} · ${E(String(r.cls || ''))}</span></div>`).join('') : `<div class="dim sm">${T('dg_bots_none')}</div>`) + `<div class="dim sm">${T('dg_bot_note')}</div>`;
  } catch (e) { return ''; }
}
function modePanel(mode) {
  const c = cur(), s = PS(), mt = Dg.modes[mode], need = Dg.reqLv(mode), rec = ensure(c).rec[mode]; if (!diffOpen(rec, s.diff)) s.diff = 0; if (!ELE[s.elem]) s.elem = 'fire';
  let h = `<div style="display:flex;gap:.7em;align-items:flex-start"><div>${IC(mt.ico, 'm')}</div><div class="dim">${T('dg_' + mode + '_desc')}</div></div>`;
  if (mode === 'daily') { const wd = Dg.weekday(), dd = ensure(c).daily, done = dd.day === Dg.today(); h += `<div class="quest"><b>${T('dg_today')}: ${E(T('dg_wd' + wd))}</b> <span class="dim sm">${T('dg_clock_note')}</span>${done ? `<div class="warn">${T('dg_daily_done')}</div>` : ''}</div>`; }
  h += `<h4>${T('dg_diff')}</h4><div class="btns">` + [0, 1, 2].map(i => `<button class="b sm ${s.diff === i ? 'act' : ''}" ${diffOpen(rec, i) ? '' : 'disabled'} data-a="dg_diff" data-v="${i}">${E(N(D.DIFFS[i]))}${diffOpen(rec, i) ? '' : ' 🔒'}</button>`).join('') + `</div>`;
  if ([1, 2].some(i => !diffOpen(rec, i))) h += `<div class="dim sm">${T('dg_locked')}</div>`;
  if (mode === 'tower') { const best = rec.best[s.diff + 'floor'] || 0, opts = []; for (let k = 0; k * 5 <= best; k++) opts.push(1 + k * 5); if (!opts.includes(s.start)) s.start = 1; h += `<h4>${T('dg_start_floor')}</h4><div class="btns">${opts.map(f => `<button class="b sm ${s.start === f ? 'act' : ''}" data-a="dg_opt" data-k="start" data-v="${f}">${f}</button>`).join('')}</div>`; }
  if (mode === 'elem') h += `<h4>${T('dg_choose_elem')}</h4><div class="btns">${['fire', 'ice', 'storm', 'shadow'].map(e => `<button class="b sm ${s.elem === e ? 'act' : ''}" style="border-color:${ELE[e].col}" data-a="dg_opt" data-k="elem" data-v="${e}">${T('dg_elem_' + e)}</button>`).join('')}</div><div class="sm"><span style="color:${ELE[s.elem].col}">${T('dg_elem_hint')}:</span> ${T('dg_elem_' + s.elem + '_m')}</div>`;
  if (mode === 'rift') h += `<h4>${T('dg_curse')}</h4><div class="btns">${[1, 2, 3, 4].map(n => `<button class="b sm ${s.curse === n ? 'act' : ''}" data-a="dg_opt" data-k="curse" data-v="${n}">${n} (x${Math.pow(1.3, n).toFixed(1)})</button>`).join('')}</div><div class="dim sm">${T('dg_affixes')}: ${Object.keys(AFF).map(a => T('dg_a_' + a).split(':')[0]).join(' · ')}</div>`;
  if (SB.Bots && SB.Bots.makeFighter) h += `<div class="btns"><button class="b sm ${s.ally ? 'act' : ''}" data-a="dg_ally">${s.ally ? '☑' : '☐'} ${T('dg_bot_ally')}</button></div>`;
  h += `<h4>${T('dg_rewards')}</h4><div class="sm">${T('dg_' + mode + '_rew')}</div><h4>${T('dg_record')}</h4>${recLines(mode, rec, c)}`;
  h += `<div class="btns">` + (c.lv >= need || gmOn() ? `<button class="b" data-a="dg_enter" data-m="${mode}">${IC(mt.ico, 's')} ${T('dg_enter')}</button>` : `<span class="bad">${T('dg_req', { n: need })}</span>`) + `</div>` + botsHtml();
  return { title: T('npc_' + mt.npc), html: h };
}
for (const mode of Dg.order) panels['npc_' + META[mode].npc] = () => modePanel(mode);
panels.npc_gemcut = function () { const r = panels.gems.apply(this, arguments); r.title = T('npc_gemcut'); return r; };
acts.dg_diff = d => { PS().diff = +d.v; UI.render(); };
acts.dg_opt = d => { const s = PS(); s[d.k] = isNaN(+d.v) ? d.v : +d.v; UI.render(); };
acts.dg_enter = d => {
  const s = PS(), mode = d.m, n = Dg.npcs[Dg.modes[mode].npc]; UI.close();
  if (G.map && G.map.id === 'town' && n) G.ret = { zone: 'town', x: (n.x + 0.5) * TS, y: (n.y + 2) * TS };
  Game.enterZone('dg', { mode, diff: s.diff, elem: s.elem, curse: s.curse, start: mode === 'tower' ? s.start : 1, ally: !!s.ally });
};
panels.dgboon = function () {
  const run = G.run; if (!run || run.zone !== 'dg' || run.phase !== 'rest' || run.picked) { return { title: T('dg_rest_title'), html: `<div class="dim">${T('dg_go_door')}</div>` }; }
  return { title: T('dg_rest_title'), html: `<div class="dim">${T('dg_rest_pick')}</div><div class="btns col" style="max-width:none">${(run.offer || []).map(b => `<button class="b" data-a="dg_boon" data-b="${b}">${E(T(BOONS[b].n))}</button>`).join('')}</div>` };
};
acts.dg_boon = d => { const run = G.run; if (!run || run.zone !== 'dg' || run.picked) return; run.picked = true; addBoon(d.b); run.phase = 'clear'; openDoors(G.map); UI.close(); };
panels.dgresult = function () {
  const run = G.run; if (!run || run.zone !== 'dg' || !run.result) return { title: T('dg_result_title'), html: '' };
  const r = run.result, tm = Math.floor(run.dur || run.t);
  let h = `<div style="font-size:1.2em;color:${run.won ? '#7f7' : '#f88'}"><b>${run.won ? T('dg_result_win') : T('dg_result_lose')}</b></div><div class="dim">${E(T('dg_' + run.mode + '_name'))} · ${E(N(D.DIFFS[run.diff]))} · ${T('dg_result_time')} ${fmtT(tm)} · ${T('dg_h_kills')} ${run.kills}</div>`;
  if (run.first) h += `<div class="warn">★ ${T('dg_first_clear')} ★</div>`; if (r.newRec) h += `<div class="good">${T('dg_new_record')}</div>`;
  const hb = baseOf(run); const extra = hb.hud ? hb.hud(run) : []; if (run.mode === 'tower') h += `<div>${T('dg_best_floor')}: <b>${run.floorsDone}</b></div>`; if (run.wave) h += `<div>${T('dg_best_wave')}: <b>${run.waveCleared}</b></div>`;
  h += `<h4>${T('dg_result_rew')}</h4><div class="quest">`;
  h += `<div>${IC('ui:gold', 's')} ${U.fmt(r.gold || 0)}g${r.xp ? ` · XP +${U.fmt(r.xp)}` : ''}</div>`;
  for (const g of r.items) { const it = g.it; h += `<div style="color:${it.kind === 'gear' ? SB.rarCol(it) : '#ddd'}">${it.kind === 'mat' ? IC('mat:' + it.id, 's') : ''} ${E(SB.itemName(it))}${it.qty > 1 ? ' x' + it.qty : ''}${g.where === 'stash' ? ' <span class="dim">(stash)</span>' : g.where === 'gold' ? ` <span class="dim">(+${g.gold}g)</span>` : ''}</div>`; }
  h += `</div><div class="dim sm">${T('dg_rewards_given')}</div><div class="btns"><button class="b" data-a="dg_leave">${T('dg_leave')}</button><button class="b" data-a="dg_retry">${T('dg_retry')}</button></div>`;
  return { title: T('dg_result_title'), html: h };
};
acts.dg_leave = () => { UI.close(); Game.leaveInstance(); };
acts.dg_retry = () => { const run = G.run; if (!run) return; const o = Object.assign({}, run.opts); UI.close(); Game.enterZone('dg', o); };


/* ======================================================================================================
   8. optional integrations (all guarded): BOT ally, GM jump section, daily quest credit (via the normal kill/boss hooks)
   ====================================================================================================== */
function spawnAlly(run) {
  try {
    if (!run.opts.ally) return; const B = SB.Bots; if (!B || !B.makeFighter || !B.online || !B.get) return;
    if (G.ents.some(e => e.pb && !e.dead)) return;
    const ids = B.online().map(id => B.get(id)).filter(Boolean); if (!ids.length) return;
    const rec = ids.sort((a, b) => Math.abs((a.lv || 1) - run.lv) - Math.abs((b.lv || 1) - run.lv))[Math.floor(Math.random() * Math.min(3, ids.length))];
    const p = G.p, e = B.makeFighter(rec, { team: 0, x: p.x + 16, y: p.y + 4, lv: run.lv, ai: 'field' }); if (e) run.ally = rec.name;
  } catch (e) { log('ally', e); }
}
acts.dg_ally = () => { const s = PS(); s.ally = !s.ally; UI.render(); };
/* GM: jump section appended to the World tab */
if (SB.GM && SB.GM.TAB && SB.GM.TAB.world) {
  const _w = SB.GM.TAB.world;
  SB.GM.TAB.world = function () {
    const h = _w.apply(this, arguments), i = h.lastIndexOf('</div>'); if (i < 0) return h; const s = PS();
    const mine = `<h4>${E(T('dg_gm'))} <span class="dim sm">${E(T('dg_gm_jump'))}</span></h4><div class="gmrow">${[0, 1, 2].map(d => `<button class="b sm ${s.diff === d ? 'act' : ''}" data-dgj="diff:${d}">${E(N(D.DIFFS[d]))}</button>`).join('')}${['fire', 'ice', 'storm', 'shadow', 'all'].map(e => `<button class="b sm ${s.elem === e ? 'act' : ''}" data-dgj="elem:${e}">${e}</button>`).join('')}${[1, 2, 3, 4].map(n => `<button class="b sm ${s.curse === n ? 'act' : ''}" data-dgj="curse:${n}">☠${n}</button>`).join('')}</div><div class="gmrow">${Dg.order.map(m => `<button class="b sm" data-dgj="go:${m}">${E(T('dg_' + m + '_name').split(':')[0])}</button>`).join('')}<button class="b sm" data-dgj="town">⌂ ${E(T('dg_quarter'))}</button></div>`;
    return h.slice(0, i) + mine + h.slice(i);
  };
  document.addEventListener('click', function (e) {
    const el = e.target.closest && e.target.closest('[data-dgj]'); if (!el || !cur() || !G.p) return; const [a, v] = el.dataset.dgj.split(':'), s = PS();
    try {
      if (a === 'diff') s.diff = +v; else if (a === 'elem') s.elem = v; else if (a === 'curse') s.curse = +v;
      else if (a === 'go') { Game.enterZone('dg', { mode: v, diff: s.diff, elem: s.elem, curse: s.curse, start: s.start, force: true, ally: s.ally }); return; }
      else if (a === 'town') { Game.enterZone('town', { arrive: { x: 78 * TS, y: 25 * TS } }); return; }
    } catch (er) { log('gm', er); }
    if (SB.GM && SB.GM.refreshTab) SB.GM.refreshTab();
  }, true);
}
/*@@MORE@@*/






})();
