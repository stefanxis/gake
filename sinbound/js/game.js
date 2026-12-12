/* SINBOUND game: entities, AI, player control, zones, update + render loop */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, TS = SB.TS, G = SB.G, C = SB.Combat;
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
SB.cv = cv;
const Game = SB.Game = {};
const toast = (m, c) => SB.UI && SB.UI.toast(m, c);
const cap = SB.cap;
// ---- zoom & canvas sizing -------------------------------------------------------------------------------
// The canvas is rendered at (device pixels / s) and shown s device pixels per world pixel. `s` glides smoothly
// (exponential ease) towards the target; when the zoom comes to rest near a whole number it snaps to it, so the
// picture is perfectly crisp at rest and never jumps in coarse steps.
const zdims = () => { const dpr = window.devicePixelRatio || 1, dw = Math.max(1, Math.round(innerWidth * dpr)), dh = Math.max(1, Math.round(innerHeight * dpr)); const base = Math.max(1, Math.round(dh / 270)); return { dpr, dw, dh, base, lo: dh / 600, hi: dh / 135 }; };
function applyScale(s) {
  const d = zdims(); s = U.clamp(s, d.lo, d.hi); G.zoomCur = s; G.zoomScale = +s.toFixed(2);
  const W = Math.ceil(d.dw / s), H = Math.ceil(d.dh / s);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  G.W = W; G.H = H; ctx.imageSmoothingEnabled = false;
  const cw = W * s / d.dpr, ch = H * s / d.dpr, st = cv.style, L = Math.round((innerWidth - cw) / 2 * d.dpr) / d.dpr, T = Math.round((innerHeight - ch) / 2 * d.dpr) / d.dpr;
  st.right = st.bottom = 'auto'; st.width = cw + 'px'; st.height = ch + 'px'; st.left = L + 'px'; st.top = T + 'px';
  G.rect = { left: L, top: T, width: cw, height: ch };
}
function zoomTarget() { const d = zdims(), f = U.clamp(+(SB.settings && SB.settings.zoomF) || 1, d.lo / d.base, d.hi / d.base); return U.clamp(d.base * f, d.lo, d.hi); }
function resize() { G.zoomTgt = zoomTarget(); applyScale(G.zoomTgt); }
let zSaveT = 0, zIdle = 0;
Game.zoomBy = function (f) {
  const S = SB.settings, d = zdims(); S.zoomF = U.clamp((+S.zoomF || 1) * f, d.lo / d.base, d.hi / d.base);
  G.zoomTgt = zoomTarget(); zIdle = 0; clearTimeout(zSaveT); zSaveT = setTimeout(() => SB.saveSettings(), 400);
};
Game.zoom = function (dir) { // dir: +1 in, -1 out, 0 reset to the screen-fitting default
  const S = SB.settings; if (dir === 0) { S.zoomF = 1; G.zoomTgt = zoomTarget(); zIdle = 0; SB.saveSettings(); } else Game.zoomBy(dir > 0 ? 1.18 : 1 / 1.18);
  if (SB.UI && SB.UI.toast && G.state === 'play') SB.UI.toast((S.lang === 'th' ? 'ซูม ' : 'Zoom ') + Math.round(G.zoomTgt / zdims().base * 100) + '%', '#cdb98e');
  return G.zoomTgt;
};
Game.zoomTick = function (dt) {
  if (G.zoomTgt == null) return;
  let cur = G.zoomCur || G.zoomTgt, tgt = G.zoomTgt;
  if (Math.abs(cur - tgt) < 0.004) { // at rest: after a short idle, snap to the nearest whole scale if that is very close (crisp)
    if (cur !== tgt) applyScale(tgt);
    zIdle += dt; if (zIdle > 0.35) { zIdle = -1e9; const r = Math.round(tgt); if (r !== tgt && Math.abs(r - tgt) < tgt * 0.07) { G.zoomTgt = r; SB.settings.zoomF = r / zdims().base; SB.saveSettings(); } }
    return;
  }
  cur += (tgt - cur) * Math.min(1, dt * 11); applyScale(cur);
  if (G.p && G.map) { /* camera is recomputed every update from G.W/G.H; nothing else to do */ }
};
window.addEventListener('resize', resize); resize();
SB.STR.zoom = ['Zoom (+/- keys, mouse wheel)', 'ซูมภาพ (ปุ่ม +/- หรือล้อเมาส์)'];
{ const typing = t => t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  window.addEventListener('keydown', e => {
    if (G.state !== 'play' || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Equal' || e.code === 'NumpadAdd') { Game.zoomBy(1.1); e.preventDefault(); }
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') { Game.zoomBy(1 / 1.1); e.preventDefault(); }
  });
  window.addEventListener('wheel', e => {
    if (G.state !== 'play' || e.ctrlKey || typing(e.target)) return;
    if (e.target.closest && e.target.closest('#menu,#modal,#gmmenu,#autopop')) return;
    const dy = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY; Game.zoomBy(Math.exp(-Math.max(-240, Math.min(240, dy)) * 0.0016)); e.preventDefault();
  }, { passive: false });
}

/* ---------- entity factories ---------- */
function baseEnt(o) { return Object.assign({ x: 0, y: 0, vx: 0, vy: 0, kx: 0, ky: 0, r: 5, face: 0, hp: 1, maxHp: 1, team: 1, status: {}, flash: 0, stagger: 0, iframes: 0, dead: false, ph: Math.random() * 6, cd: {}, st: {}, act: null, stun: 0, broken: 0 }, o); }
function makeEnemy(id, lv, x, y, o) {
  o = o || {}; const d = D.ENEMIES[id], diff = D.DIFFS[o.diff || 0], el = o.elite || null;
  const em = D.enemyMul(lv), hpM = em.hp, atM = em.atk, dfM = em.def; /* identical to 1+0.45(lv-1)/0.35/0.22 up to Lv30; calibrated beyond (data.js) */
  const e = baseEnt({ kind: 'enemy', id0: id, def: d, lv, x, y, r: d.size * 0.8, team: 1, elite: el });
  e.maxHp = Math.round(d.hp * hpM * (el ? 3 : 1) * (o.hpMul || 1)); e.hp = e.maxHp;
  const st = { lv, P: d.atk * atM * diff.dmg * (el ? 1.3 : 1), def: d.def * dfM * (el && el.includes('armored') ? 1.6 : 1), crit: 3, critDmg: 150, allDmg: 0, maxHp: e.maxHp, leech: 0, fx: new Set() };
  st.M = st.P; st.mdef = d.def * dfM * 0.8;
  for (const k in d.res) st['res' + cap(k)] = d.res[k];
  e.st = st; e.weak = d.weak || []; e.spd = d.spd * (el && el.includes('swift') ? 1.4 : 1);
  e.poiseMax = d.ar === 'tank' ? e.maxHp * 0.5 : e.maxHp * 0.25; e.poise = e.poiseMax;
  if (el && el.includes('shielded')) e.barrier = e.maxHp * 0.3;
  e.guardOn = d.ar === 'tank'; e.ai = { state: 'patrol', home: { x, y }, t: Math.random() * 2, cd: Math.random(), wx: x, wy: y };
  e.spawnIdx = o.spawnIdx; return e;
}
function makeBoss(bid, di, x, y) {
  const b = D.BOSSES[bid], diff = D.DIFFS[di], ab = G.run && G.run.abyss, lv = ab && ab.bid === bid ? ab.lv : b.lv[di];
  const def = { pal: b.pal, shape: 'boss', size: b.size, ele: b.ele, ar: 'boss', spawn: b.spawn, mats: {}, gold: [0, 0], name: b.name };
  const e = baseEnt({ kind: 'boss', bid, id0: bid, def, lv, x, y, r: b.size * 0.9, team: 1 });
  const bm = D.bossMul(lv); e.maxHp = Math.round(b.hp * bm.hp * b.hpMul[di] * (ab && ab.bid === bid ? ab.hpX : 1)); e.hp = e.maxHp;
  const st = { lv, P: b.atk * bm.atk * diff.dmg * (ab && ab.bid === bid ? ab.atkX : 1), def: b.def * bm.def, crit: 3, critDmg: 150, allDmg: 0, maxHp: e.maxHp, leech: 0, fx: new Set() };
  st.M = st.P; st.mdef = st.def * 0.8; for (const k in b.res) st['res' + cap(k)] = b.res[k];
  e.st = st; e.weak = b.weak; e.spd = b.spd; e.poiseMax = b.poise * (1 + 0.05 * lv); e.poise = e.poiseMax; e.diff = di;
  e.ai = { state: 'idle', t: 1.5, phase: 0, atkN: 0 }; e.t0 = G.time; return e;
}
function makeMerc(c) {
  const m = c.merc, d = D.MERCS[m.type], lv = c.lv;
  const e = baseEnt({ kind: 'merc', team: 0, type: m.type, r: 4.5, id0: 'merc' });
  e.maxHp = Math.round((90 + lv * 30) * d.hp); e.hp = e.maxHp; e.spd = 76;
  const P = (8 + lv * 4.2) * d.atk;
  e.st = { lv, P, M: P, def: lv * 2.2 + (m.type === 'tank' ? 12 : 3), mdef: lv * 1.6, crit: 5, critDmg: 150, allDmg: 0, maxHp: e.maxHp, leech: 0, fx: new Set() };
  e.taunt = 0; e.cdA = 0; e.cdH = 3; return e;
}
function makePlayer(c) {
  const p = baseEnt({ kind: 'player', team: 0, r: 4.5, cls: c.cls, id0: 'player', dodgeAge: 9, dodgeCd: 0, potCd: 0, gcd: 0, combo: 0, comboT: 0, tbuf: [], still: 0, envy: null, perf: 0, bufDodge: 0, bufSkill: null, cdMax: {}, dvx: 0, dvy: 0, aim: 0 });
  G.p = p; Game.recalc(); p.hp = c.hp != null ? Math.min(c.hp, p.maxHp) : p.maxHp; p.mp = c.mp != null ? Math.min(c.mp, p.st.maxMp) : p.st.maxMp;
  if (p.hp <= 0) p.hp = p.maxHp; return p;
}
function makeBot(botc, diff) {
  const st = SB.calcStats(botc); st.fx = new Set(); const f = [0.85, 1, 1.15][diff]; const pf = [0.55, 0.75, 0.95][diff]; st.P *= pf; st.M *= pf; st.def *= 0.6; st.mdef *= 0.6;
  const e = baseEnt({ kind: 'bot', team: 1, r: 4.5, cls: botc.cls, id0: 'bot', botc, diff, mp: st.maxMp, def: { ele: 'phys', pal: [D.CLASSES[botc.cls].color] } });
  e.st = st; e.maxHp = Math.round(st.maxHp * f); e.hp = e.maxHp; st.maxHp = e.maxHp; e.spd = 78 * st.move; e.dodgeCd = 0; e.cdA = 1; e.dodgeAge = 9;
  e.skills = D.CLASSES[botc.cls].skills.filter(s => botc.skillLv[s]).concat([D.SINS[botc.sin].skill]); e.wcol = '#ddd'; e.act = null;
  return e;
}
function makeDummy(n, x, y) { const e = baseEnt({ kind: 'dummy', team: 1, r: 6, x, y, id0: 'dummy', nostatus: false, log: [], total: 0 }); e.maxHp = 1e9; e.hp = 1e9; e.st = { lv: 10, def: 0, mdef: 0, fx: new Set(), crit: 0, critDmg: 150, P: 0, M: 0 }; e.noKb = true; e.dnum = n.dummy; return e; }

/* ---------- player stats ---------- */
Game.recalc = function () {
  const c = G.c, p = G.p; const extra = {};
  for (const b of p.tbuf) for (const k in b.stats) extra[k] = (extra[k] || 0) + b.stats[k];
  p.st = SB.calcStats(c, extra); p.maxHp = p.st.maxHp; p.hp = Math.min(p.hp, p.maxHp); p.mp = Math.min(p.mp, p.st.maxMp);
  const w = c.equip.weapon; p.wcol = w ? SB.rarCol(w) : '#ccc'; p.cls = c.cls;
};
Game.addTBuff = function (id, stats, dur) { const p = G.p; p.tbuf = p.tbuf.filter(b => b.id !== id); p.tbuf.push({ id, stats, t: dur }); Game.recalc(); };
Game.consumeBonus = function (a) { let m = 1; if (G.c.sin === 'sloth' && a.still > 1) { m = 1.6; a.still = 0; } return m; };
Game.persist = function () {
  const c = G.c; if (!c || G.state !== 'play') return Promise.resolve();
  c.hp = G.p.hp; c.mp = G.p.mp; c.rng = SB.rng.st.s; c.zone = 'town';
  return SB.Save.put(c);
};

/* ---------- movement ---------- */
function blocked(x, y, r) { const m = G.map; return SB.solidAt(m, x - r, y - r) || SB.solidAt(m, x + r, y - r) || SB.solidAt(m, x - r, y + r) || SB.solidAt(m, x + r, y + r); }
function moveBy(e, dx, dy) {
  if (e === G.p && SB.GM && SB.GM.cheat.noclip) { e.x = U.clamp(e.x + dx, 4, G.map.pw - 4); e.y = U.clamp(e.y + dy, 4, G.map.ph - 4); return; } // GM hook
  const r = Math.min(e.r, 6) * 0.85;
  if (dx) { const nx = e.x + dx; if (!blocked(nx, e.y, r)) e.x = nx; }
  if (dy) { const ny = e.y + dy; if (!blocked(e.x, ny, r)) e.y = ny; }
}
function updateKnock(e, dt) {
  if (e.kx * e.kx + e.ky * e.ky > 1) { moveBy(e, e.kx * dt, e.ky * dt); const f = Math.min(1, dt * 10); e.kx -= e.kx * f; e.ky -= e.ky * f; } else { e.kx = 0; e.ky = 0; }
}
function updateDash(e, dt) {
  const d = e.dash; if (!d) return; d.t -= dt;
  moveBy(e, d.vx * dt, d.vy * dt);
  if (d.o && d.o.mul) for (const f of G.ents) { if (f.dead || f.team === e.team || f.nohit || d.hit.has(f)) continue; if (Math.hypot(f.x - e.x, f.y - e.y) <= f.r + d.r) { d.hit.add(f); C.hit(e, f, d.o); } }
  if (d.t <= 0) e.dash = null;
}

/* ---------- AI helpers ---------- */
function foeTargets(e) { // for team 1 attackers: player + mercs
  const out = []; const p = G.p;
  if (p && !p.dead && !(SB.GM && SB.GM.cheat.invis) && !(p.sk && p.sk.stealth)) out.push(p); // GM hook: invisible
  for (const m of G.ents) if ((m.kind === 'merc' || (m.kind === 'bot' && m.pb && m.team === 0)) && !m.dead) out.push(m); // allied simulated adventurers (bots.js) draw aggro too
  return out;
}
function pickTarget(e, range) {
  const tn = e.taunted; if (tn && tn.t > 0 && tn.by && !tn.by.dead && Math.hypot(tn.by.x - e.x, tn.by.y - e.y) <= range + 90) return tn.by;
  let best = null, bs = 1e9;
  for (const t of foeTargets(e)) { const d = Math.hypot(t.x - e.x, t.y - e.y); const s = d - (t.taunt > 0 ? 70 : 0); if (d <= range && s < bs) { bs = s; best = t; } }
  return best;
}
function chaseMove(e, tx, ty, spd, dt, away) {
  const a = Math.atan2(ty - e.y, tx - e.x) + (away ? Math.PI : 0); const sp = spd * C.speedMul(e) * dt;
  moveBy(e, Math.cos(a) * sp, Math.sin(a) * sp);
}
function actStep(e, dt) { // generic scripted act {t,dur,at,fn}
  const a = e.act; if (!a) return false; a.t += dt;
  if (!a.done && a.t >= a.at) { a.done = true; if (a.fn) a.fn(); }
  if (a.t >= a.dur) { e.act = null; return false; }
  return true;
}
const WIND = ['', ''];
function enemyAttack(e, tgt) {
  const d = e.def, ar = d.ar, ai = e.ai, ang = Math.atan2(tgt.y - e.y, tgt.x - e.x); e.face = ang;
  const ele = d.ele === 'poison' ? 'poison' : d.ele;
  const o = { mul: 1, ele, mag: ele !== 'phys', kb: 20 };
  const base = { own: e };
  if (ar === 'melee') {
    e.act = { t: 0, dur: 0.65, at: 0.6 }; C.tele(e, 'cone', e.x, e.y, 28, 0.55, Object.assign(o, { kb: 25 }), { ang, arc: 100, cancelOnStagger: true }); ai.cd = 1.1;
  } else if (ar === 'tank') {
    e.act = { t: 0, dur: 0.95, at: 0.9 }; C.tele(e, 'circle', e.x, e.y, 32, 0.8, Object.assign(o, { mul: 1.3, stag: 1, kb: 50 }), { cancelOnStagger: true }); ai.cd = 2.2;
  } else if (ar === 'assassin') {
    e.act = { t: 0, dur: 0.5, at: 0.3, fn: () => { const a2 = Math.atan2(tgt.y - e.y, tgt.x - e.x); e.dash = { t: 0.2, vx: Math.cos(a2) * 330, vy: Math.sin(a2) * 330, o: Object.assign(o, { mul: 1.1 }), hit: new Set(), r: e.r + 5 }; ai.state = 'retreat'; ai.t = 0.9; } };
    C.tele(e, 'line', e.x, e.y, 70, 0.3, o, { ang, w: 5, noHit: true, cancelOnStagger: true }); ai.cd = 1.4;
  } else if (ar === 'ranged') {
    e.act = { t: 0, dur: 0.6, at: 0.5, fn: () => { const a2 = Math.atan2(tgt.y - e.y, tgt.x - e.x); C.shoot(e, e.x, e.y, a2, Object.assign(o, { mul: 1, mag: false }), { speed: 125, life: 2, col: ele === 'poison' ? '#9d5' : '#ddd', kind: 'arrow' }); } };
    C.tele(e, 'line', e.x, e.y, 90, 0.5, o, { ang, w: 2, noHit: true, cancelOnStagger: true }); ai.cd = 1.7;
  } else if (ar === 'caster') {
    e.act = { t: 0, dur: 1.0, at: 0.95 }; C.tele(e, 'circle', tgt.x, tgt.y, 24, 0.9, Object.assign(o, { mul: 1.5, mag: true }), { cancelOnStagger: true }); ai.cd = 2.6;
  } else if (ar === 'support') {
    let ally = null, lo = 0.6; for (const f of G.ents) if (f !== e && f.team === 1 && !f.dead && f.kind === 'enemy' && Math.hypot(f.x - e.x, f.y - e.y) < 130 && f.hp / f.maxHp < lo) { lo = f.hp / f.maxHp; ally = f; }
    if (ally) { e.act = { t: 0, dur: 0.7, at: 0.5, fn: () => { C.heal(ally, ally.maxHp * 0.25); C.fxRing(ally.x, ally.y, 12, '#6f6', 0.4); C.fxLine(e.x, e.y, ally.x, ally.y, '#6f6', 0.3); } }; ai.cd = 4; }
    else { e.act = { t: 0, dur: 0.6, at: 0.5, fn: () => { const a2 = Math.atan2(tgt.y - e.y, tgt.x - e.x); C.shoot(e, e.x, e.y, a2, Object.assign(o, { mul: 0.8, mag: true }), { speed: 110, life: 2, col: '#b06cff', kind: 'orb' }); } }; C.tele(e, 'line', e.x, e.y, 80, 0.5, o, { ang, w: 2, noHit: true, cancelOnStagger: true }); ai.cd = 2; }
  }
}
function enemyAI(e, dt) {
  const d = e.def, ai = e.ai, ar = d.ar; ai.cd -= dt;
  if (!C.canAct(e)) return;
  if (e.act) { actStep(e, dt); return; }
  const spd = e.spd; const detect = ai.alert ? 170 : 105;
  const tgt = pickTarget(e, ai.state === 'chase' ? 240 : detect);
  const dist = tgt ? Math.hypot(tgt.x - e.x, tgt.y - e.y) : 1e9;
  const home = ai.home;
  if (ai.state === 'patrol') {
    ai.t -= dt; if (ai.t <= 0) { ai.wx = home.x + R.r(-40, 40) * 1, ai.wy = home.y + R.r(-40, 40); ai.t = R.r(1.5, 3.5); }
    if (Math.hypot(ai.wx - e.x, ai.wy - e.y) > 4) { chaseMove(e, ai.wx, ai.wy, spd * 0.35, dt); e.face = Math.atan2(ai.wy - e.y, ai.wx - e.x); }
    if (tgt) { ai.state = 'chase'; ai.lost = 0; for (const f of G.ents) if (f.kind === 'enemy' && f !== e && f.ai.state === 'patrol' && Math.hypot(f.x - e.x, f.y - e.y) < 90) { f.ai.state = 'chase'; f.ai.alert = true; } }
  } else if (ai.state === 'chase') {
    if (!tgt || Math.hypot(home.x - e.x, home.y - e.y) > 300) { ai.lost = (ai.lost || 0) + dt; if (ai.lost > 2.5) { ai.state = 'return'; } return; }
    ai.lost = 0; e.face = Math.atan2(tgt.y - e.y, tgt.x - e.x);
    const range = { melee: 22, tank: 26, assassin: 75, ranged: 120, caster: 115, support: 105 }[ar] || 22;
    const keep = { ranged: 80, caster: 80, support: 75 }[ar];
    if (keep && dist < keep) chaseMove(e, tgt.x, tgt.y, spd, dt, true);
    else if (dist > range * (keep ? 0.9 : 0.85)) chaseMove(e, tgt.x, tgt.y, spd, dt);
    else if (ar === 'assassin' || keep) { const sa = e.face + Math.PI / 2; moveBy(e, Math.cos(sa) * spd * 0.4 * dt, Math.sin(sa) * spd * 0.4 * dt); }
    if (dist <= range && ai.cd <= 0) enemyAttack(e, tgt);
  } else if (ai.state === 'retreat') {
    ai.t -= dt; if (tgt) chaseMove(e, tgt.x, tgt.y, spd * 0.8, dt, true); if (ai.t <= 0) ai.state = 'chase';
  } else if (ai.state === 'return') {
    chaseMove(e, home.x, home.y, spd, dt); e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.2 * dt);
    if (Math.hypot(home.x - e.x, home.y - e.y) < 6) { ai.state = 'patrol'; ai.alert = false; }
    if (tgt && dist < 90) ai.state = 'chase';
  }
}

/* ---------- boss AI ---------- */
function bossAI(e, dt) {
  const b = D.BOSSES[e.bid], ai = e.ai, p = G.p;
  const hpf = e.hp / e.maxHp; let ph = 0; b.phases.forEach((x, i) => { if (hpf <= x.at) ph = i; });
  if (ph !== ai.phase) { ai.phase = ph; if (ph > 0) { toast(SB.n(b.name) + ' — ' + SB.n(b.phases[ph].name), '#ff9d2e'); C.text(e.x, e.y - 30, SB.n(b.phases[ph].name), '#ff9d2e', true); C.fxRing(e.x, e.y, 70, '#f84', 0.6); C.shake(5); e.poise = e.poiseMax; e.barrier = 0; if (G.p && Math.hypot(G.p.x - e.x, G.p.y - e.y) < 70) C.hit(e, G.p, { mul: 0.8, ele: b.ele, mag: true, kb: 90, noEva: true }); } }
  const P = b.phases[ph]; const sp = P.spd || 1;
  if (e.broken > 0) { e.broken -= dt; return; }
  if (!C.canAct(e)) return;
  if (e.act) { actStep(e, dt); if (!e.act) ai.t = R.r(0.7, 1.3) / sp; return; }
  const tgt = pickTarget(e, 400); if (!tgt) { ai.t = 1; return; }
  const dist = Math.hypot(tgt.x - e.x, tgt.y - e.y); e.face = Math.atan2(tgt.y - e.y, tgt.x - e.x);
  if (dist > e.r + 26) chaseMove(e, tgt.x, tgt.y, e.spd * sp, dt);
  ai.t -= dt; if (ai.t > 0) return;
  const list = P.atk; const atk = list[(ai.atkN++ + (Math.random() * list.length | 0)) % list.length];
  const ang = e.face, mulD = P.dmg || 1; const R1 = e.r;
  const o = { mul: 1.6 * mulD, ele: b.ele, mag: true, stag: 1, kb: 60 };
  if (G.time - e.t0 > 300) o.mul *= 1.5;
  const lvAdd = e.diff;
  switch (atk) {
    case 'slam': {
      e.act = { t: 0, dur: 1.2 / sp, at: 99 }; C.tele(e, 'circle', tgt.x, tgt.y, R1 * 2.4, 0.9 / sp, o, { cancelOnStagger: false });
      if (ph === 2) C.tele(e, 'circle', tgt.x + R.r(-50, 50), tgt.y + R.r(-50, 50), R1 * 1.6, 1.3 / sp, o); break;
    }
    case 'charge': {
      e.act = { t: 0, dur: 1.4 / sp, at: 99 };
      C.tele(e, 'line', e.x, e.y, 170, 0.8 / sp, o, { ang, w: R1 * 0.7, noHit: true, onDone: () => { e.dash = { t: 0.4, vx: Math.cos(ang) * 400, vy: Math.sin(ang) * 400, o: Object.assign({}, o, { mul: 1.9 * mulD }), hit: new Set(), r: R1 }; } }); break;
    }
    case 'cone': {
      e.act = { t: 0, dur: 1.2 / sp, at: 99 }; C.tele(e, 'cone', e.x, e.y, R1 * 4.4, 0.8 / sp, Object.assign({}, o, { mul: 1.5 * mulD }), { ang, arc: 84 }); break;
    }
    case 'ring': {
      const n = ph === 2 ? 16 : 12; e.act = { t: 0, dur: 1.2 / sp, at: 99 }; C.fxRing(e.x, e.y, R1 + 8, D.ELE_COLOR[b.ele], 0.5);
      const fire = off => { for (let i = 0; i < n; i++) { const a = off + i * Math.PI * 2 / n; C.shoot(e, e.x, e.y, a, { mul: 0.8 * mulD, ele: b.ele, mag: true }, { speed: 85, life: 3.2, r: 3, col: D.ELE_COLOR[b.ele], kind: 'orb' }); } };
      C.delay(0.5 / sp, () => { if (!e.dead) fire(Math.random()); }); if (ph >= 1) C.delay(1.0 / sp, () => { if (!e.dead) fire(Math.random()); }); break;
    }
    case 'summon': {
      e.act = { t: 0, dur: 1.0, at: 0.5, fn: () => { let alive = G.ents.filter(x => x.kind === 'enemy' && !x.dead).length; for (let i = 0; i < 3 && alive < 7; i++, alive++) { const a = Math.random() * 6.28, x = e.x + Math.cos(a) * (R1 + 14), y = e.y + Math.sin(a) * (R1 + 14); if (blocked(x, y, 5)) continue; const m = makeEnemy(b.spawn, Math.max(1, e.lv - 4), x, y, { diff: e.diff }); m.ai.state = 'chase'; m.ai.alert = true; G.ents.push(m); C.fxRing(x, y, 10, '#c9f', 0.4); } } }; break;
    }
    /* attacks added with the round-5 bosses: fan = a volley of orbs in an arc, rain = a trail of blasts walking toward you, beam = a long telegraphed lance, nova = two nested bursts around the boss */
    case 'fan': {
      e.act = { t: 0, dur: 1.2 / sp, at: 99 }; C.fxRing(e.x, e.y, R1 + 6, D.ELE_COLOR[b.ele], 0.4);
      const shots = ph === 2 ? 9 : 7, volley = () => { if (e.dead) return; for (let i = 0; i < shots; i++) { const a = ang + (i - (shots - 1) / 2) * 0.17; C.shoot(e, e.x, e.y, a, { mul: 0.85 * mulD, ele: b.ele, mag: true }, { speed: 105, life: 2.6, r: 3, col: D.ELE_COLOR[b.ele], kind: 'orb' }); } };
      C.delay(0.45 / sp, volley); C.delay(0.85 / sp, volley); if (ph >= 1) C.delay(1.25 / sp, volley); break;
    }
    case 'rain': {
      e.act = { t: 0, dur: 1.6 / sp, at: 99 }; const n = ph === 2 ? 8 : 6, d0 = Math.hypot(tgt.x - e.x, tgt.y - e.y);
      for (let i = 0; i < n; i++) { const f = Math.min(1, (R1 + 20 + i * 28) / Math.max(40, d0 + 60)); C.tele(e, 'circle', e.x + (tgt.x - e.x) * f + R.r(-14, 14), e.y + (tgt.y - e.y) * f + R.r(-14, 14), 20 + (i % 2) * 6, 0.7 + i * 0.12 / sp, Object.assign({}, o, { mul: 1.15 * mulD, kb: 30 })); } break;
    }
    case 'beam': {
      e.act = { t: 0, dur: 1.5 / sp, at: 99 }; C.tele(e, 'line', e.x, e.y, 280, 1.0 / sp, Object.assign({}, o, { mul: 1.9 * mulD }), { ang, w: R1 * 0.55 });
      if (ph >= 1) C.tele(e, 'line', e.x, e.y, 280, 1.25 / sp, Object.assign({}, o, { mul: 1.5 * mulD }), { ang: ang + 0.5, w: R1 * 0.4 }), C.tele(e, 'line', e.x, e.y, 280, 1.25 / sp, Object.assign({}, o, { mul: 1.5 * mulD }), { ang: ang - 0.5, w: R1 * 0.4 }); break;
    }
    case 'nova': {
      e.act = { t: 0, dur: 1.4 / sp, at: 99 }; C.tele(e, 'circle', e.x, e.y, R1 * 2.2, 0.9 / sp, Object.assign({}, o, { mul: 1.4 * mulD }));
      C.tele(e, 'circle', e.x, e.y, R1 * 3.6, 1.35 / sp, Object.assign({}, o, { mul: 1.2 * mulD, kb: 90 })); break;
    }
    case 'hazard': {
      e.act = { t: 0, dur: 1.5 / sp, at: 99 }; for (let i = 0; i < 7; i++) { const x = tgt.x + (i ? R.r(-80, 80) : 0), y = tgt.y + (i ? R.r(-60, 60) : 0); C.tele(e, 'circle', x, y, 22, 1.0 + i * 0.08, Object.assign({}, o, { mul: 1.1 * mulD, kb: 30 })); } break;
    }
  }
}

/* ---------- merc & bot AI ---------- */
function mercAI(e, dt) {
  const p = G.p; if (!p || p.dead || e.dead) return;
  const stance = G.c.merc.stance || 'follow'; const d = D.MERCS[e.type];
  e.taunt -= dt; e.cdA -= dt; e.cdH -= dt;
  if (!C.canAct(e)) return;
  if (e.act) { actStep(e, dt); return; }
  const dp = Math.hypot(p.x - e.x, p.y - e.y);
  if (dp > 260) { e.x = p.x - 12; e.y = p.y; }
  if (d.heal && e.cdH <= 0 && p.hp / p.maxHp < 0.6 && dp < 120) { e.cdH = 9; C.heal(p, p.maxHp * 0.3); C.fxRing(p.x, p.y, 14, '#6f6', 0.5); C.fxLine(e.x, e.y, p.x, p.y, '#6f6', 0.3); }
  let tgt = null;
  if (stance !== 'retreat') {
    const rng = { follow: 95, attack: 175, defend: 55, focus: 260 }[stance] || 95;
    let ref = p, bd = rng; const m = SB.input.mouse;
    if (stance === 'focus') ref = { x: m.x + G.cam.x, y: m.y + G.cam.y };
    for (const f of G.ents) { if (f.dead || f.team !== 1 || f.nohit || f.kind === 'dummy') continue; const dd = Math.hypot(f.x - ref.x, f.y - ref.y); if (dd < bd && Math.hypot(f.x - p.x, f.y - p.y) < rng + 60) { bd = dd; tgt = f; } }
  }
  if (tgt) {
    const dist = Math.hypot(tgt.x - e.x, tgt.y - e.y), ang = Math.atan2(tgt.y - e.y, tgt.x - e.x); e.face = ang;
    if (dist > d.range) chaseMove(e, tgt.x, tgt.y, e.spd, dt);
    else if (e.cdA <= 0) {
      const o = { mul: 1, ele: 'phys', mag: false, kb: 20 };
      if (d.heal) e.act = { t: 0, dur: 0.5, at: 0.3, fn: () => C.shoot(e, e.x, e.y, ang, Object.assign(o, { mag: true, ele: 'light' }), { speed: 140, life: 1, col: '#ffe', kind: 'orb' }) };
      else e.act = { t: 0, dur: 0.45, at: 0.25, fn: () => { C.fxArc(e.x, e.y, ang, 28, 110, '#ddd', 0.15); for (const f of G.ents) if (!f.dead && f.team === 1 && !f.nohit && C.inCone(e, f, ang, 110, 28)) C.hit(e, f, o); } };
      e.cdA = e.type === 'damage' ? 0.8 : 1.2;
    }
  } else {
    const off = stance === 'retreat' ? 55 : stance === 'defend' ? 18 : 30;
    if (dp > off) { chaseMove(e, p.x, p.y, e.spd * 1.1, dt); e.face = Math.atan2(p.y - e.y, p.x - e.x); }
  }
}
function botAI(e, dt) {
  const p = G.p; if (!p || p.dead || e.dead) return;
  const run = G.run; e.cdA -= dt; e.mp = Math.min(e.st.maxMp, e.mp + 3 * dt); e.dodgeCd -= dt; e.dodgeAge += dt;
  for (const k in e.cd) e.cd[k] -= dt;
  if (run.cd > 0) return;
  if (e.perf > 0) e.perf -= dt;
  if (!C.canAct(e)) return;
  if (e.dash) return;
  if (e.act) { actStep(e, dt); return; }
  const dist = Math.hypot(p.x - e.x, p.y - e.y), ang = Math.atan2(p.y - e.y, p.x - e.x); e.face = ang;
  const wt = D.WTYPE[e.st.wprof || 'sword'], keep = wt.proj ? 95 : 22;
  const react = [0.25, 0.5, 0.8][e.diff];
  if (e.dodgeCd <= 0 && Math.random() < react * dt * 2) {
    let thr = false; for (const q of G.proj) if (q.team === 0 && Math.hypot(q.x - e.x, q.y - e.y) < 55) thr = true;
    if (p.act && p.act.type === 'attack' && dist < 50) thr = true;
    if (thr) { const da = ang + (Math.random() < 0.5 ? 1.57 : -1.57); e.dash = { t: 0.22, vx: Math.cos(da) * 230, vy: Math.sin(da) * 230, o: null, hit: new Set(), r: 0 }; e.iframes = 0.2; e.dodgeAge = 0; e.dodgeCd = [2, 1.4, 0.9][e.diff]; return; }
  }
  if (e.cdA <= 0) {
    for (const id of e.skills) {
      const def = D.SKILLS[id], lv = e.botc.skillLv[id] || 1; if ((e.cd[id] || 0) > 0 || e.mp < def.mp || !C.botOk(def)) continue;
      const q = C.skillParams(def, lv); const reach = q.r || q.dist || q.len || (q.kind === 'proj' ? 140 : q.kind === 'chain' ? 100 : 100);
      if (dist <= reach + (q.kind === 'ground' ? 40 : 0) && (q.kind !== 'dash' || dist > 40)) {
        e.mp -= def.mp; e.cd[id] = C.skillCd(e, def, lv); e.act = { t: 0, dur: def.cast + 0.15, at: def.cast, fn: () => C.execSkill(e, id, lv, Math.atan2(p.y - e.y, p.x - e.x), p.x, p.y) }; e.cdA = 0.9 - e.diff * 0.2; return;
      }
    }
    if (dist <= (wt.proj ? 140 : wt.reach + 6)) {
      const o = { mul: wt.mul[0], ele: 'phys', mag: wt.mag, kb: 15, basic: true }; const dur = wt.dur / e.st.aspd;
      e.act = { t: 0, dur, at: dur * 0.4, fn: () => { const a2 = Math.atan2(p.y - e.y, p.x - e.x); if (wt.proj) C.shoot(e, e.x, e.y, a2, o, { speed: wt.speed, life: 1, kind: wt.proj, col: wt.mag ? '#f9d' : '#ddd' }); else { C.fxArc(e.x, e.y, a2, wt.reach, wt.arc, '#fff', 0.12); if (C.inCone(e, p, a2, wt.arc, wt.reach)) C.hit(e, p, o); } } };
      C.tele(e, 'line', e.x, e.y, wt.proj ? 90 : 30, dur * 0.4, o, { ang, w: 2, noHit: true, cancelOnStagger: true }); e.cdA = dur + 0.55 - e.diff * 0.15; return;
    }
  }
  const sp = e.spd * C.speedMul(e);
  if (dist > keep + 6) chaseMove(e, p.x, p.y, sp, dt);
  else if (dist < keep - 14 && wt.proj) chaseMove(e, p.x, p.y, sp, dt, true);
  else { const sa = ang + 1.57 * (Math.sin(G.time * 0.7) > 0 ? 1 : -1); moveBy(e, Math.cos(sa) * sp * 0.5 * dt, Math.sin(sa) * sp * 0.5 * dt); }
}

/* ---------- player control ---------- */
function canCancel(p, forAttack) {
  const a = p.act; if (!a) return true;
  if (a.type === 'dodge') return false;
  if (forAttack) return a.type === 'attack' && a.hit && a.t >= a.dur * 0.62;
  return a.hit;
}
function startAttack(p) {
  const wt = D.WTYPE[p.st.wprof || 'sword']; const idx = p.comboT > 0 ? p.combo % wt.mul.length : 0; p.combo = idx + 1;
  const dur = wt.dur / p.st.aspd;
  p.act = { type: 'attack', t: 0, dur, hitAt: dur * 0.38, hit: false, idx, ang: p.aim }; p.face = p.aim;
  p.kx += Math.cos(p.aim) * 50; p.ky += Math.sin(p.aim) * 50;
  if (SB.tut) SB.tut('attack');
}
function basicHit(p, a) {
  const wt = D.WTYPE[p.st.wprof || 'sword'];
  const o = { mul: wt.mul[a.idx] * Game.consumeBonus(p), mag: wt.mag, ele: 'phys', kb: a.idx === wt.mul.length - 1 ? 55 : 18, basic: true, poise: wt.poise || 1 };
  if (wt.proj) C.shoot(p, p.x + Math.cos(a.ang) * 6, p.y - 2 + Math.sin(a.ang) * 6, a.ang, o, { speed: wt.speed, life: wt.range / wt.speed, col: wt.mag ? '#ff9be8' : '#e8e0c0', kind: wt.proj, pierce: a.idx === 2 && wt.proj === 'arrow' ? 1 : 0 });
  else {
    const rch = wt.reach + (a.idx === 2 ? 6 : 0); C.fxArc(p.x, p.y, a.ang, rch, wt.arc, a.idx === 2 ? '#ffe9a8' : '#ffffff', 0.15);
    for (const e of G.ents) if (!e.dead && e.team !== 0 && !e.nohit && C.inCone(p, e, a.ang, wt.arc, rch)) C.hit(p, e, o);
  }
}
function startDodge(p, mv) {
  const ang = (mv.x || mv.y) ? Math.atan2(mv.y, mv.x) : p.aim + Math.PI;
  p.act = { type: 'dodge', t: 0, dur: 0.24, ang }; p.iframes = 0.2; p.dodgeAge = 0; p.perfDone = false; p.dodgeCd = 0.7 * (1 - (p.st.cdr || 0) / 200); p.face = p.aim;
  C.burst(p.x, p.y + 3, '#aaa', 5, 30);
  if (p.st.fx.has('thunderStep')) C.aoe(p, p.x, p.y, 34, { mul: 0.8, ele: 'lightning', mag: true, status: 'shock' });
  if (SB.tut) SB.tut('dodge');
}
Game.castSkill = function (id) {
  const p = G.p, c = G.c; if (!p || p.dead) return false;
  const def = D.SKILLS[id], lv = c.skillLv[id] || 0;
  if (!lv) { toast(SB.t('skill_locked'), '#f88'); return false; }
  if (!canCancel(p) || !C.canAct(p)) return false;
  if ((p.cd[id] || 0) > 0) return false;
  const cost = def.mp * (c.sin === 'sloth' ? 0.85 : 1);
  if (p.mp < cost) { toast(SB.t('no_mp'), '#7af'); return false; }
  if (def.hpCost && p.hp <= p.maxHp * def.hpCost + 1) return false;
  p.mp -= cost; if (def.hpCost) p.hp -= p.maxHp * def.hpCost;
  const cd = C.skillCd(p, def, lv); p.cd[id] = cd; p.cdMax[id] = cd;
  const m = SB.input.mouse;
  p.act = { type: 'skill', t: 0, dur: def.cast + 0.12, at: def.cast, hit: false, id, lv, ang: p.aim, tx: m.x + G.cam.x, ty: m.y + G.cam.y }; p.face = p.aim; p.gcd = 0.15;
  if (SB.FX.V && SB.FX.V.start) try { SB.FX.V.start(p, id, def, lv, p.act); } catch (er) { }
  if (SB.tut) SB.tut('skill'); return true;
};
Game.useItem = function (kind, id) {
  const c = G.c, p = G.p, d = D.CONS[id]; if (!d || p.dead) return false;
  if (SB.countOf(c, kind, id) <= 0) { toast(SB.t('none_left'), '#f88'); return false; }
  if (d.heal || d.mana) {
    if (p.potCd > 0) return false; if (G.run && G.run.challenge) { toast(SB.t('chal_nopot'), '#f88'); return false; }
    if (d.heal) C.heal(p, p.maxHp * d.heal); if (d.mana) p.mp = Math.min(p.st.maxMp, p.mp + p.st.maxMp * d.mana);
    p.potCd = d.cd; C.fxRing(p.x, p.y, 10, d.heal ? '#f66' : '#69f', 0.3);
  } else if (d.town) {
    if (G.map.id === 'town') return false; G.recall = 3; toast(SB.t('recalling'), '#ffd');
  } else if (d.food) {
    c.buffs = c.buffs.filter(b => b.id !== id); c.buffs.push({ id, stats: d.buff, left: d.dur }); Game.recalc(); toast(SB.n(d.name) + ' ✓', '#ffb');
  } else return false;
  SB.takeOf(c, kind, id, 1); if (SB.UI) SB.UI.dirty = true; return true;
};
Game.useHotbar = function (i) {
  const h = G.c.hotbar[i]; if (!h) return;
  if (h.t === 'skill') Game.castSkill(h.id); else if (h.t === 'item') Game.useItem(h.kind, h.id);
};
function nearestInteract() {
  const p = G.p, m = G.map; let best = null, bd = 28;
  for (const n of m.npcs) { const x = (n.x + 0.5) * TS, y = (n.y + 0.5) * TS; const d = Math.hypot(x - p.x, y - p.y); if (d < bd && !n.dummy) { bd = d; best = { type: 'npc', n, x, y }; } }
  for (const e of G.ents) if (e.kind === 'dummy') { const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = { type: 'dummy', e, x: e.x, y: e.y }; } }
  for (const pt of m.portals) { if (pt.hidden) continue; const d = Math.hypot(pt.x - p.x, pt.y - p.y); if (d < bd) { bd = d; best = { type: 'portal', pt, x: pt.x, y: pt.y }; } }
  for (const ch of m.chests) { if (ch.open) continue; const d = Math.hypot(ch.x - p.x, ch.y - p.y); if (d < bd) { bd = d; best = { type: 'chest', ch, x: ch.x, y: ch.y }; } }
  return best;
}
Game.interact = function () {
  const it = nearestInteract(); if (!it) return;
  if (it.type === 'npc') { if (SB.tut) SB.tut('npc'); SB.UI.open('npc_' + it.n.id); }
  else if (it.type === 'dummy') SB.UI.open('dummy', it.e);
  else if (it.type === 'portal') Game.usePortal(it.pt, true);
  else if (it.type === 'chest') {
    it.ch.open = true; const lv = (G.run && G.run.lv) || G.c.lv;
    for (let i = 0; i < 3; i++) C.dropItem(it.ch.x + R.r(-10, 10), it.ch.y + R.r(-8, 8), SB.genItem(lv, { min: 3, bonus: D.DIFFS[G.run.diff || 0].rar + 0.6, drop: G.p.st.drop }));
    C.gold(60 + lv * 12, it.ch.x, it.ch.y); toast(SB.t('chest_open'), '#ffd23f'); C.burst(it.ch.x, it.ch.y, '#ffd23f', 20, 90);
  }
};
Game.nearestInteract = nearestInteract;

function updatePlayer(p, dt) {
  const c = G.c, st = p.st, I = SB.input;
  p.dodgeAge += dt; p.iframes = Math.max(0, p.iframes - dt); p.dodgeCd -= dt; p.potCd -= dt; p.gcd -= dt; if (p.perf > 0) p.perf -= dt; p.comboT -= dt; p.bufDodge -= dt;
  for (const k in p.cd) if (p.cd[k] > 0) p.cd[k] -= dt;
  for (let i = p.tbuf.length - 1; i >= 0; i--) { p.tbuf[i].t -= dt; if (p.tbuf[i].t <= 0) { p.tbuf.splice(i, 1); Game.recalc(); } }
  p.mp = Math.min(st.maxMp, p.mp + (1.6 + st.wis * 0.08) * dt * (G.time - (p.lastHurt || -9) > 4 ? 2 : 1));
  if (G.map.id === 'town') { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15 * dt); p.mp = Math.min(st.maxMp, p.mp + st.maxMp * 0.2 * dt); }
  C.updateStatus(p, dt); if (p.stagger > 0) p.stagger -= dt;
  const m = I.mouse; const wx = m.x + G.cam.x, wy = m.y + G.cam.y;
  p.aim = Math.atan2(wy - p.y, wx - p.x);
  if (SB.settings.aimAssist && !m.r) { let bd = 70, ba = null; for (const e of G.ents) { if (e.dead || e.team === 0 || e.nohit) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d > 90) continue; const a = Math.atan2(e.y - p.y, e.x - p.x); if (Math.abs(U.angDiff(p.aim, a)) < 0.35 && d < bd) { bd = d; ba = a; } } if (ba != null) p.aim = ba; }
  const mv = { x: (SB.keyDown('right') ? 1 : 0) - (SB.keyDown('left') ? 1 : 0), y: (SB.keyDown('down') ? 1 : 0) - (SB.keyDown('up') ? 1 : 0) };
  const ml = Math.hypot(mv.x, mv.y); if (ml > 0) { mv.x /= ml; mv.y /= ml; }
  const acting = !!p.act; if (!ml && !acting) p.still += dt; else if (ml) p.still = 0;
  if (SB.keyPressed('dodge') || m.rp) p.bufDodge = 0.18;
  const hbBlock = SB.UI && SB.UI.modal === 'skills';
  for (let i = 0; i < 10; i++) if (!hbBlock && SB.keyPressed('h' + i)) p.bufSkill = { i, t: 0.28 };
  if (p.bufSkill) { p.bufSkill.t -= dt; if (p.bufSkill.t <= 0) p.bufSkill = null; }
  const a = p.act;
  if (a) {
    a.t += dt;
    if (a.type === 'attack') { if (!a.hit && a.t >= a.hitAt) { a.hit = true; basicHit(p, a); } if (a.t >= a.dur) { p.act = null; p.comboT = 0.42; } }
    else if (a.type === 'skill') { if (!a.hit && a.t >= a.at) { a.hit = true; C.execSkill(p, a.id, a.lv, a.ang, a.tx, a.ty); } if (a.t >= a.dur) p.act = null; }
    else if (a.type === 'dodge') { moveBy(p, Math.cos(a.ang) * 220 * dt, Math.sin(a.ang) * 220 * dt); if (a.t >= a.dur) p.act = null; }
  }
  const frozen = !C.canAct(p);
  if (!frozen && p.bufDodge > 0 && p.dodgeCd <= 0 && (!p.act || canCancel(p)) && !(p.act && p.act.type === 'dodge')) { p.bufDodge = 0; startDodge(p, mv); }
  if (!frozen && p.bufSkill && canCancel(p) && p.gcd <= 0) { const i = p.bufSkill.i; p.bufSkill = null; Game.useHotbar(i); }
  if (!frozen && (m.l || (SB.keyDown('attack') && !uiHasFocus())) && p.act === null || (!frozen && (m.l || (SB.keyDown('attack') && !uiHasFocus())) && canCancel(p, true) && p.act && p.act.type === 'attack')) startAttack(p);
  if (!p.act || p.act.type !== 'dodge') {
    let sp = 78 * st.move * C.speedMul(p); if (p.act) sp *= p.act.type === 'attack' ? 0.35 : 0.2; if (frozen) sp = 0;
    if (ml) { moveBy(p, mv.x * sp * dt, mv.y * sp * dt); p.vx = mv.x * sp; p.vy = mv.y * sp; if (!p.act) p.face = p.aim; } else { p.vx = p.vy = 0; }
  }
  if (SB.keyPressed('interact')) Game.interact();
  if (SB.keyPressed('town') && G.map.id !== 'town') Game.useItem('cons', 'scroll');
  if (SB.keyPressed('merc')) SB.UI.cycleMerc();
  const t = SB.tileAt(G.map, p.x, p.y);
  if (t === 2 && p.iframes <= 0) { p.hp -= p.maxHp * 0.03 * dt; p.flash = 0.03; if (p.hp <= 0) C.die(p, null, {}); }
  if (t === 4 && G.run && G.run.zone === 'dungeon') Game.nextRoom();
}

/* ---------- zones ---------- */
function seedFor(zid) { let h = 7; for (const ch of zid) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ((G.c.seed >>> 0) ^ h) >>> 0; }
function spawnField(Z, diff) {
  const m = G.map;
  m.spawns.forEach((s, i) => { const e = spawnAt(Z, s, i, diff); if (e) G.ents.push(e); });
}
/* ---- RADIAL LEVEL SPREAD (round 4b). Centre = the centroid of the walkable floor (some generators put the road hub far off-centre, e.g. sky/crystal/hellmouth,
   so the walkable centroid is what actually reads as "the middle of the map"); level rises smoothly with distance from it: Z.lv[0] at the hub .. Z.lv[1] on the outer ring (the mini-boss sits just above).
   R = 96th percentile of the walkable distances from the hub, so the outermost ~4% of tiles clamp to the maximum. ---- */
function lvInfo(m) {
  if (m.lvc) return m.lvc;
  const w = m.w, h = m.h, ds = []; let sx = 0, sy = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m.t[i] === 0 && (!m.dist || m.dist[i] !== 65535)) { sx += x; sy += y; n++; } }
  const cx = n ? sx / n : w / 2, cy = n ? sy / n : h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (m.t[i] === 0 && (!m.dist || m.dist[i] !== 65535)) ds.push(Math.hypot(x - cx, y - cy)); }
  ds.sort((a, b) => a - b); const R = ds.length ? ds[Math.min(ds.length - 1, Math.floor(ds.length * 0.96))] : Math.hypot(w, h) * 0.3;
  return m.lvc = { cx, cy, R: Math.max(8, R) };
}
const RADIAL_K = 0.39; /* fallback radius for maps that are not loaded: R ~ RADIAL_K * hypot(w,h) tiles (measured, see report) */
function levelT(zid, x, y) { // 0 at the hub .. 1 on the outer ring; x,y in world pixels
  const Z = D.ZONES[zid]; if (!Z || !Z.lv) return 0;
  let cx, cy, R;
  if (G.map && G.map.id === zid && G.map.t && Z.kind === 'field') { const i = lvInfo(G.map); cx = i.cx; cy = i.cy; R = i.R; }
  else { cx = (Z.w || 100) / 2; cy = (Z.h || 76) / 2; R = RADIAL_K * Math.hypot(Z.w || 100, Z.h || 76); }
  let t = Math.max(0, Math.min(1, Math.hypot(x / TS - cx, y / TS - cy) / R));
  /* arrival safety (loaded map only): within ~20 tiles of an edge gate the spread is capped so walking in from the neighbouring map is never a wall of band-maximum monsters */
  if (G.map && G.map.id === zid && G.map.portals) for (const pt of G.map.portals) if (pt.kind === 'edge') { const d = Math.hypot(x - pt.x, y - pt.y) / TS; if (d < 20) t = Math.min(t, 0.15 + 0.85 * Math.max(0, (d - 10) / 10)); }
  return t;
}
Game.levelAt = function (zid, x, y) { // level of a normal monster at a world position (pixels) in a zone, without per-spawn jitter
  const Z = D.ZONES[zid]; if (!Z || !Z.lv) return 1; if (Z.kind !== 'field') return Z.lv[0];
  return Math.round(Z.lv[0] + (Z.lv[1] - Z.lv[0]) * levelT(zid, x, y));
};
Game.levelRingT = function (zid) { return levelT.bind(null, zid); };
Game.levelGeom = function (zid) { // {cx, cy, R} in TILES: centre of the radial level spread and the radius at which the band maximum is reached (exact for the loaded map, estimated otherwise)
  const Z = D.ZONES[zid]; if (!Z) return null;
  if (G.map && G.map.id === zid && G.map.t && Z.kind === 'field') { const i = lvInfo(G.map); return { cx: i.cx, cy: i.cy, R: i.R }; }
  return { cx: (Z.w || 100) / 2, cy: (Z.h || 76) / 2, R: RADIAL_K * Math.hypot(Z.w || 100, Z.h || 76) };
};
const jit = idx => { let h = (idx * 2654435761) >>> 0; h ^= h >>> 15; return ((h % 2001) / 1000) - 1; }; // deterministic -1..1 per spawn slot
function spawnAt(Z, s, idx, diff) {
  const zid = G.map.id, lo = Z.lv[0], hi = Z.lv[1], MAXL = D.MAX_LV;
  if (s.mini && Z.mini && D.ENEMIES[Z.mini.mon]) return makeEnemy(Z.mini.mon, Math.min(MAXL, hi + 1), s.x, s.y, { diff, elite: Z.mini.mod && D.ELITE_MODS[Z.mini.mod] ? [Z.mini.mod] : [R.pick(Object.keys(D.ELITE_MODS))], spawnIdx: idx, hpMul: 1.2 });
  const t = levelT(zid, s.x, s.y);
  let lv = Math.round(lo + (hi - lo) * t + jit(idx) * (0.025 * (hi - lo) + 0.6)); lv = Math.max(lo, Math.min(hi, lv)); lv = Math.max(1, lv);
  /* tougher monster types toward the outer rings, softer ones near the hub */
  const pool = Z.mons, n = pool.length; let id;
  if (n > 2) { const rk = pool.map((m, i) => [D.ENEMIES[m].hp * D.ENEMIES[m].atk, i]).sort((a, b) => a[0] - b[0]).map(x => x[1]); let tot = 0; const ws = rk.map((pi, r) => { const w = Math.max(0.25, 1 + 0.9 * (2 * t - 1) * (2 * r / (n - 1) - 1)); tot += w; return w; }); let x = R.f() * tot, k = 0; for (; k < n - 1; k++) { x -= ws[k]; if (x <= 0) break; } id = pool[rk[k]]; }
  else id = R.pick(pool);
  const eliteP = D.DIFFS[diff].elite * (hi > lo ? 0.5 + t : 1); let elite = null;
  if (Math.random() < eliteP) { const keys = Object.keys(D.ELITE_MODS); elite = [R.pick(keys)]; if (diff >= 2 && Math.random() < 0.5) elite.push(R.pick(keys.filter(k => k !== elite[0]))); }
  return makeEnemy(id, lv, s.x, s.y, { diff, elite, spawnIdx: idx });
}
function populateRoom(kind, i) {
  const m = G.map, run = G.run, Z = D.ZONES.dungeon, bid = run.boss || Z.boss, b = D.BOSSES[bid]; const baseLv = (run.abyss && run.abyss.bid === bid ? run.abyss.lv : b.lv[run.diff]) - 2 + i; run.lv = baseLv;
  if (kind === 'boss') { const bs = m.bossSpawn; const e = makeBoss(bid, run.diff, bs.x, bs.y); G.ents.push(e); G.boss = e; return; }
  m.spawns.forEach((s, k) => {
    let elite = null; if (kind === 'elite' && k < 2) elite = [R.pick(Object.keys(D.ELITE_MODS))];
    G.ents.push(makeEnemy(R.pick(Z.mons), baseLv + (elite ? 1 : 0), s.x, s.y, { diff: run.diff, elite }));
  });
}
function buildRoom(i) {
  const run = G.run, kind = run.rooms[i]; const w = kind === 'boss' ? 46 : 34, h = kind === 'boss' ? 30 : 22;
  G.map = SB.makeMap('dungeon', { w, h, room: kind, seed: (G.c.seed + i * 977 + run.n) >>> 0, theme: D.TRIAL_THEME[run.boss] || null });
  G.ents = G.ents.filter(e => e.kind === 'player' || e.kind === 'merc'); G.proj.length = 0; G.tele.length = 0; G.loot.length = 0; G.fx.length = 0; G.boss = null;
  populateRoom(kind, i); run.room = i;
  if (!G.ents.some(e => e.team === 1 && e.kind !== 'dummy')) openDoors();
}
function openDoors() {
  const m = G.map; if (!m.doors.length) return;
  for (const d of m.doors) { for (let y = 0; y < m.h; y++) for (let x = d.tx - 1; x <= d.tx; x++) if (m.t[y * m.w + x] === 3) m.t[y * m.w + x] = 4; d.open = true; }
  SB.bakeMap(m); toast(SB.t('door_open'), '#ffd23f');
}
Game.nextRoom = function () {
  const run = G.run; if (!run || run.room >= run.rooms.length - 1) return;
  buildRoom(run.room + 1); const p = G.p; p.x = G.map.spawn.x; p.y = G.map.spawn.y; p.kx = p.ky = 0;
  for (const e of G.ents) if (e.kind === 'merc') { e.x = p.x - 10; e.y = p.y; }
  toast(SB.t('room') + ' ' + (run.room + 1) + '/' + run.rooms.length, '#fff'); Game.persist();
};
Game.enterZone = function (zid, o) {
  o = o || {}; const c = G.c; if (!D.ZONES[zid]) zid = 'town'; const Z = D.ZONES[zid];
  G.ents = []; G.proj.length = 0; G.tele.length = 0; G.fx.length = 0; SB.FX.reset(); G.loot.length = 0; G.parts.length = 0; G.texts.length = 0; G.delayed.length = 0; G.respawn.length = 0; G.boss = null; G.recall = 0; G.run = null;
  const p = G.p; p.dead = false; p.act = null; p.dash = null; p.status = {}; p.kx = p.ky = 0; p.iframes = 0; p.stagger = 0; p.stun = 0;
  const diff = o.diff || 0;
  if (zid === 'dungeon') {
    G.run = { zone: 'dungeon', diff, room: 0, rooms: ['fight', 'elite', 'treasure', 'boss'], t0: G.time, kills: 0, n: Date.now() & 0xffff, challenge: !!o.challenge, lv: 0, boss: o.boss || null, abyss: o.abyss || null };
    G.ents.push(p); buildRoom(0);
  } else if (zid === 'world') {
    const wbid = D.BOSSES[o.boss] && D.BOSSES[o.boss].world ? o.boss : Z.boss, wb = D.BOSSES[wbid];
    G.run = { zone: 'world', diff, t0: G.time, kills: 0, challenge: !!o.challenge, lv: wb.lv[diff], boss: wbid };
    G.map = SB.makeMap('world', { seed: seedFor('world') + (wbid === Z.boss ? 0 : wbid.length * 131), room: 'boss', theme: wb.arena || null }); G.ents.push(p);
    const bs = { x: (G.map.w - 10) * TS, y: (G.map.h / 2) * TS }; const e = makeBoss(wbid, diff, bs.x, bs.y); G.ents.push(e); G.boss = e;
  } else if (zid === 'arena' && o.pvp && SB.PVP) {
    SB.PVP.enter(o.pvp, p);
  } else if (zid === 'arena') {
    G.map = SB.makeMap('arena', { seed: seedFor('arena') + (Date.now() & 255) }); G.ents.push(p);
    const botc = SB.botChar(c.lv, o.cls || 'swordsman', diff); const bot = makeBot(botc, diff); bot.x = G.map.botSpawn.x; bot.y = G.map.botSpawn.y; G.ents.push(bot);
    G.run = { zone: 'arena', diff, cd: 3, t: 0, over: false, bot, cls: o.cls };
  } else {
    G.map = SB.makeMap(zid, { seed: seedFor(zid) }); G.ents.push(p);
    if (zid === 'town') { for (const n of G.map.npcs) if (n.dummy) G.ents.push(makeDummy(n, (n.x + 0.5) * TS, (n.y + 0.5) * TS)); if (c.merc) c.merc.down = false; }
    else { G.run = { zone: zid, diff: 0 }; spawnField(Z, 0); }
  }
  p.x = G.map.spawn.x; p.y = G.map.spawn.y; p.vx = p.vy = 0;
  if (o.arrive) { p.x = o.arrive.x; p.y = o.arrive.y; }
  else if (o.from && G.map.portals) { const bp = G.map.portals.find(q => q.to === o.from && q.ax != null); if (bp) { p.x = bp.ax; p.y = bp.ay; } }
  G.arriveCd = 0.5; for (const q of G.map.portals || []) q.armed = false;
  if (c.merc && !c.merc.down && zid !== 'arena') { const m = makeMerc(c); m.x = p.x - 12; m.y = p.y + 4; G.ents.push(m); }
  c.codex.zone[zid] = 1; G.zone = zid; G.cam.x = p.x - G.W / 2; G.cam.y = p.y - G.H / 2;
  if (SB.UI) { SB.UI.zoneTitle((zid === 'world' || zid === 'dungeon') && G.run && G.run.boss && D.BOSSES[G.run.boss] ? Object.assign({}, Z, { name: D.BOSSES[G.run.boss].name }) : Z); SB.UI.dirty = true; }
  if (SB.tut) SB.tut('zone:' + zid);
  Game.persist();
};
Game.refreshMerc = function () {
  const c = G.c, p = G.p; G.ents = G.ents.filter(e => e.kind !== 'merc');
  if (c.merc && !c.merc.down && !(G.run && G.run.zone === 'arena')) { const m = makeMerc(c); m.x = p.x - 12; m.y = p.y + 4; G.ents.push(m); }
};
Game.toTown = function () { G.ret = null; Game.enterZone('town'); };
/* walk-in gates: edge portals travel to the neighbouring map, inst portals open the gate panel, exit portals leave an instance */
Game.leaveInstance = function () {
  const r = G.ret; G.ret = null;
  if (r && D.ZONES[r.zone] && D.ZONES[r.zone].kind !== 'dungeon') Game.enterZone(r.zone, { arrive: { x: r.x, y: r.y } }); else Game.enterZone('town');
};
Game.usePortal = function (pt, byKey) {
  if (!pt || pt.hidden) return;
  if (pt.kind === 'exit' || !pt.kind) { if (byKey) Game.leaveInstance(); return; }
  if (pt.kind === 'edge') {
    const Z = D.ZONES[pt.to]; if (!Z) return;
    if (Z.req && G.c.lv < Z.req) { if (!pt.warnT || G.time - pt.warnT > 2.5) { pt.warnT = G.time; toast(SB.t('lv_req', { n: Z.req }), '#f88'); } pt.armed = false; return; }
    Game.enterZone(pt.to, { from: G.zone }); return;
  }
  if (pt.kind === 'inst') {
    pt.armed = false; G.ret = { zone: G.zone, x: pt.ax, y: pt.ay };
    if (pt.inst && pt.inst.k === 'arena') SB.UI.open('npc_arena'); else SB.UI.open('gate', pt.inst || { k: 'all' });
  }
};
function checkPortals(dt) {
  const p = G.p, m = G.map; if (!p || p.dead || !m || !m.portals) return;
  if (G.arriveCd > 0) { G.arriveCd -= dt; return; }
  if (G.run && G.run.zone === 'arena') return;
  for (const pt of m.portals) {
    if (pt.hidden || (pt.kind !== 'edge' && pt.kind !== 'inst')) continue;
    const d = Math.hypot(pt.x - p.x, pt.y - p.y);
    if (d > pt.r + 10) pt.armed = true;
    else if (d < pt.r && pt.armed) { pt.armed = false; Game.usePortal(pt, false); return; }
  }
}
Game.startDungeon = function (diff, challenge) { Game.enterZone('dungeon', { diff, challenge }); };
Game.startWorld = function (diff, challenge, boss) { Game.enterZone('world', { diff, challenge, boss }); };
Game.startArena = function (cls, diff) { Game.enterZone('arena', { cls, diff }); };
Game.playerDied = function (att) {
  const p = G.p; SB.stat('deaths'); G.state2 = 'dead';
  if (G.run && G.run.pvp) { SB.PVP.playerDown(att); return; }
  if (G.run && G.run.zone === 'arena') { p.dead = false; p.hp = p.maxHp; Game.arenaEnd(false); return; }
  SB.UI.open('death');
};
Game.respawn = function () { const p = G.p; p.dead = false; p.hp = p.maxHp * 0.6; p.mp = p.st.maxMp; G.c.gold = Math.floor(G.c.gold * 0.95); p.status = {}; if (G.c.merc) G.c.merc.down = false; Game.enterZone('town'); };
Game.arenaEnd = function (botDied) {
  const run = G.run; if (!run || run.over) return; run.over = true; run.exitT = 4;
  const c = G.c, bot = run.bot;
  if (botDied) {
    const g = Math.round((60 + c.lv * 12) * (run.diff + 1)); C.gold(g); C.xp(60 * (run.diff + 1) * (1 + c.lv * 0.1));
    SB.stat('arenaWins'); SB.rankAdd('arena', { v: Math.round(run.t * 10) / 10, diff: run.diff }, true);
    toast(SB.t('arena_win') + ' +' + g + 'g', '#7f7'); C.text(G.p.x, G.p.y - 20, SB.t('arena_win'), '#7f7', true);
    if (Math.random() < 0.25 + run.diff * 0.2) C.dropItem(bot.x, bot.y, SB.genItem(c.lv, { min: 3 }));
  } else { toast(SB.t('arena_lose'), '#f88'); }
};
Game.bossDown = function (e) {
  const run = G.run, c = G.c; if (!run) return; SB.stat('bosses'); run.t1 = G.time - run.t0; run.done = true;
  const board = e.bid; SB.rankAdd('boss_' + e.bid, { v: Math.round(run.t1), diff: run.diff }, true);
  if (run.zone === 'dungeon') { SB.stat('dungeons'); const k = 'dungeon'; if (c.unlock.diff[k] === run.diff && run.diff < 2) c.unlock.diff[k]++; if (run.challenge) SB.stat('challenges'); }
  else if (run.zone === 'world') { const k = 'world'; if (c.unlock.diff[k] === run.diff && run.diff < 2) c.unlock.diff[k]++; }
  c.codex.boss[e.bid] = Math.max(c.codex.boss[e.bid] || 0, 1);
  if (run.challenge) { C.gold(500 + c.lv * 40); for (let i = 0; i < 2; i++) C.dropItem(e.x, e.y, SB.genItem(e.lv, { min: 5 })); }
  for (const pt of G.map.portals) pt.hidden = false;
  C.fxRing(e.x, e.y, 90, '#ffd23f', 0.8); toast(SB.t('boss_down') + ' — ' + Math.round(run.t1) + 's', '#ffd23f');
  if (c.sin) { c.guild.xp += 30; }
  C.delay(0.1, () => Game.persist());
};

/* ---------- main update ---------- */
function update(dt) {
  const p = G.p, c = G.c; G.time += dt;
  if (SB.tickHooks) for (let i = 0; i < SB.tickHooks.length; i++) { try { SB.tickHooks[i](dt); } catch (er) { console.error('[tick hook]', er); } }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 14); if (G.flashT > 0) G.flashT -= dt;
  if (G.run && G.run.pvp) SB.PVP.tick(dt);
  else if (G.run && G.run.zone === 'arena') { if (G.run.cd > 0) { G.run.cd -= dt; if (G.run.cd <= 0) C.text(p.x, p.y - 20, SB.t('fight'), '#fff', true); } else if (!G.run.over) { G.run.t += dt; if (G.run.t > 120) { G.run.over = true; G.run.exitT = 3; toast(SB.t('arena_draw'), '#ccc'); } } if (G.run.over) { G.run.exitT -= dt; if (G.run.exitT <= 0) { Game.leaveInstance(); return; } } }
  const lockP = G.run && G.run.zone === 'arena' && G.run.cd > 0;
  if (!p.dead && !lockP) updatePlayer(p, dt);
  checkPortals(dt);
  if (G.recall > 0) { G.recall -= dt; if (G.recall <= 0) { G.recall = 0; Game.toTown(); return; } }
  let cleared = true;
  for (let i = G.ents.length - 1; i >= 0; i--) {
    const e = G.ents[i];
    if (e.dead) { e.fade -= dt; if (e.fade <= 0 && e.kind !== 'player') G.ents.splice(i, 1); continue; }
    if (e === p) continue;
    if (e.flash > 0) e.flash -= dt; if (e.stagger > 0) e.stagger -= dt;
    const near = Math.hypot(e.x - p.x, e.y - p.y) < 340 || e.kind === 'boss';
    if (e.kind === 'enemy' || e.kind === 'boss') cleared = false;
    if (e.kind === 'bot' && (!e.pb || e.team === 1)) cleared = false;
    if (!near && e.kind === 'enemy' && e.ai.state === 'patrol') continue;
    if (SB.GM && SB.GM.cheat.freeze && (e.kind === 'enemy' || e.kind === 'boss' || e.kind === 'bot')) continue; // GM hook: freeze AI
    if (e.kind === 'dummy') { C.updateStatus(e, dt); e.hp = e.maxHp; const lim = G.time - 5; while (e.log.length && e.log[0].t < lim) e.log.shift(); continue; }
    C.updateStatus(e, dt);
    if (e.frzImm > 0) e.frzImm -= 0;
    updateKnock(e, dt); updateDash(e, dt);
    if (e.kind === 'enemy') enemyAI(e, dt); else if (e.kind === 'boss') bossAI(e, dt); else if (e.kind === 'merc') mercAI(e, dt); else if (e.kind === 'bot') { if (e.pb) { if (SB.Bots && SB.Bots.think) SB.Bots.think(e, dt); } else botAI(e, dt); }
    if (e.kind === 'enemy' && e.elite && e.elite.length && Math.random() < 0) e.flash = 0;
  }
  updateKnock(p, dt); updateDash(p, dt); if (p.flash > 0) p.flash -= dt;
  // soft separation
  for (let i = 0; i < G.ents.length; i++) { const a = G.ents[i]; if (a.dead || a.kind === 'dummy' || a.kind === 'boss') continue; if (Math.abs(a.x - p.x) > 300) continue; for (let j = i + 1; j < G.ents.length; j++) { const b = G.ents[j]; if (b.dead || b.kind === 'dummy' || b.kind === 'boss' || a.team !== b.team) continue; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), md = a.r + b.r - 1; if (d < md && d > 0.01) { const push = (md - d) * 0.5; moveBy(a, -dx / d * push, -dy / d * push); moveBy(b, dx / d * push, dy / d * push); } } }
  C.updateProj(dt); C.updateTele(dt); if (C.updateSk) C.updateSk(dt);
  for (let i = G.delayed.length - 1; i >= 0; i--) { const d = G.delayed[i]; d.t -= dt; if (d.t <= 0) { G.delayed.splice(i, 1); try { d.fn(); } catch (e) { } } }
  for (let i = G.texts.length - 1; i >= 0; i--) { const t = G.texts[i]; t.t -= dt; t.y -= 18 * dt; if (t.t <= 0) G.texts.splice(i, 1); }
  SB.FX.updateParts(dt); SB.FX.update(dt); G.dtv = dt;
  for (let i = G.fx.length - 1; i >= 0; i--) { G.fx[i].t -= dt; if (G.fx[i].t <= 0) G.fx.splice(i, 1); }
  // loot
  let fullMsg = false;
  for (let i = G.loot.length - 1; i >= 0; i--) {
    const l = G.loot[i]; l.age += dt;
    if (l.age < 0.5) { l.x += l.vx * dt; l.y += l.vy * dt; l.vx *= 0.9; l.vy *= 0.9; if (SB.solidAt(G.map, l.x, l.y)) { l.x -= l.vx * dt; l.y -= l.vy * dt; } }
    const d = Math.hypot(p.x - l.x, p.y - l.y);
    const auto = l.it.kind !== 'gear';
    if (auto && d < 46 && l.age > 0.4) { l.x += (p.x - l.x) * Math.min(1, dt * 9); l.y += (p.y - l.y) * Math.min(1, dt * 9); }
    if (!p.dead && l.age > 0.45 && d < 11) {
      if (C.pickup(l)) { G.loot.splice(i, 1); if (SB.tut) SB.tut('loot'); continue; } else if (!l.warned || G.time - l.warned > 3) { l.warned = G.time; if (!fullMsg) { toast(SB.t('inv_full'), '#f88'); fullMsg = true; } }
    }
    if (l.age > 240) G.loot.splice(i, 1);
  }
  // respawn
  for (let i = G.respawn.length - 1; i >= 0; i--) { const r = G.respawn[i]; r.t -= dt; if (r.t <= 0) { const s = G.map.spawns[r.idx]; if (Math.hypot(s.x - p.x, s.y - p.y) > 170) { const e = spawnAt(D.ZONES[G.map.id], s, r.idx, 0); if (e) G.ents.push(e); G.respawn.splice(i, 1); } else r.t = 3; } }
  // food buffs
  if (c.buffs.length) { let ch = false; for (let i = c.buffs.length - 1; i >= 0; i--) { c.buffs[i].left -= dt; if (c.buffs[i].left <= 0) { c.buffs.splice(i, 1); ch = true; } } if (ch) Game.recalc(); }
  // dungeon doors
  if (G.run && G.run.zone === 'dungeon' && G.map.doors.length && !G.map.doors[0].open && cleared) openDoors();
  G.autosave = (G.autosave || 0) + dt; if (G.autosave > 20) { G.autosave = 0; Game.persist(); }
  G.achT = (G.achT || 0) + dt; if (G.achT > 2) { G.achT = 0; SB.UI.checkAch(); }
  // camera
  // rigid, whole-pixel follow: the hero stays on one exact screen pixel while the world scrolls in whole pixels (no jitter)
  const ct = G.run && G.run.spec && !G.run.spec.dead ? G.run.spec : p;
  G.cam.x = Math.round(ct.x) - Math.floor(G.W / 2); G.cam.y = Math.round(ct.y) - Math.floor(G.H / 2);
  G.cam.x = U.clamp(G.cam.x, 0, Math.max(0, G.map.pw - G.W)); G.cam.y = U.clamp(G.cam.y, 0, Math.max(0, G.map.ph - G.H));
  if (G.map.pw < G.W) G.cam.x = (G.map.pw - G.W) / 2; if (G.map.ph < G.H) G.cam.y = (G.map.ph - G.H) / 2;
}

/* ---------- render ---------- */

function flash_wcol(e) { return e.kind === 'player' ? (e.wcol || '#cfd8dc') : '#ddd'; }
SB.drawLegacy = function (ctx, e, T, fl) {
  if (e.kind === 'player') SB.drawPlayer(ctx, e, e.x, e.y, T, fl);
  else if (e.kind === 'bot') SB.drawPlayer(ctx, { cls: e.cls, vx: 0, vy: 0, face: e.face, st: e.st, act: e.act, wcol: '#ddd' }, e.x, e.y, T, fl);
  else if (e.kind === 'merc') SB.drawMerc(ctx, e, e.x, e.y, T, fl);
  else if (e.kind === 'dummy') SB.drawNpc(ctx, { dummy: 1, x: 0 }, e.x, e.y, T);
  else SB.drawCreature(ctx, e, e.x, e.y, T, fl);
};
const rar = ['', '#bbb', '#5ec26a', '#4aa3ff', '#b05cff', '#ff9d2e', '#ff4d6d', '#ffe066'];
function render() {
  const p = G.p, m = G.map; if (!p || !m) return;
  const W = G.W, H = G.H;
  const sx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 2 : 0, sy = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 2 : 0;
  const cx = Math.round(G.cam.x + sx), cy = Math.round(G.cam.y + sy);
  ctx.fillStyle = '#0b0908'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(-cx, -cy);
  ctx.drawImage(m.cache, 0, 0);
  const T = G.time;
  if (SB.drawMapAnim) SB.drawMapAnim(ctx, m, cx, cy, W, H, T);
  const FX = SB.FX, SP = SB.Sprites;
  // portals / chests / loot
  for (const pt of m.portals) { if (pt.hidden || (pt.kind && pt.kind !== 'exit')) continue; FX.drawPortal(ctx, pt, T); }
  for (const ch of m.chests) { const TT = SB.Tiles; if (TT && TT.obj('treasure_gold_chest_closed')) { if (!ch.open) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + 0.1 * Math.sin(T * 4); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(Math.round(ch.x), Math.round(ch.y), 13, 0, 6.283); ctx.fill(); ctx.restore(); } TT.drawObj(ctx, ch.open ? 'treasure_gold_chest_open' : 'treasure_gold_chest_closed', Math.round(ch.x), Math.round(ch.y) + 8, T); } else FX.drawChest(ctx, ch, T); }
  for (const l of G.loot) FX.drawLoot(ctx, l, T);
  if (SB.worldDraw) for (let i = 0; i < SB.worldDraw.length; i++) { try { SB.worldDraw[i](ctx, T); } catch (er) { console.error('[draw hook]', er); } }
  // telegraphs
  for (const tl of G.tele) { if (tl.silent) continue; FX.drawTele(ctx, tl, T); }
  FX.drawSkill(ctx, 'floor'); FX.drawSheets(ctx, 'back'); FX.drawGhosts(ctx, G.dtv || 0.016);
  // entities sorted by y
  const list = G.ents.slice();
  for (const n of m.npcs) if (!n.dummy) list.push({ kind: 'npc', n, y: (n.y + 0.5) * TS, x: (n.x + 0.5) * TS });
  if (G.sk && G.sk.map === m) for (const mn of G.sk.mins) list.push({ kind: 'skmin', mn, x: mn.x, y: mn.y });
  if (m.decor && SB.Tiles) for (const d of m.decor) if (d.cv ? (d.dx + d.cv.width > cx && d.dx < cx + W && d.dy + d.cv.height > cy && d.dy < cy + H) : (d.x > cx - 40 && d.x < cx + W + 40 && d.y > cy - 8 && d.y < cy + H + 64)) list.push({ kind: 'deco', d, x: d.x, y: d.y });
  list.sort((a, b) => a.y - b.y);
  for (const e of list) {
    if (e.kind === 'deco') { if (e.d.cv) ctx.drawImage(e.d.cv, e.d.dx, e.d.dy); else SB.Tiles.drawObj(ctx, e.d.key, e.d.x, e.d.y, T + e.d.ph); continue; }
    if (e.kind === 'skmin') { if (FX.drawMin) FX.drawMin(ctx, e.mn, T); continue; }
    if (e.x < cx - 48 || e.x > cx + W + 48 || e.y < cy - 48 || e.y > cy + H + 48) continue;
    if (e.kind === 'npc') { if (SP) SP.draw(ctx, 'npc_' + e.n.id, 'idle', T + e.n.x, e.x, e.y + 6, false, false); else SB.drawNpc(ctx, e.n, e.x, e.y, T); continue; }
    ctx.globalAlpha = 1;
    const fl = e.flash > 0, dead = e.dead;
    if (!SP) { SB.drawLegacy(ctx, e, T, fl); ctx.globalAlpha = 1; continue; }
    // sprite key / state / time
    let key, st = 'idle', st_t = T, flip = Math.cos(e.face || 0) < 0, foot = e.r + 1, dur;
    if (e.kind === 'player' || e.kind === 'bot') { key = 'player_' + e.cls; foot = 5; }
    else if (e.kind === 'merc') { key = 'merc_' + e.type; foot = 5; }
    else if (e.kind === 'dummy') { key = 'dummy'; foot = 5; flip = false; }
    else if (e.kind === 'boss') { key = e.bid; foot = e.r * 1.05; }
    else key = e.id0;
    if (!SP.info(key)) { SB.drawLegacy(ctx, e, T, fl); ctx.globalAlpha = 1; continue; }
    const spd2 = (e.vx || 0) * (e.vx || 0) + (e.vy || 0) * (e.vy || 0);
    if (dead) { st = 'death'; st_t = Math.max(0, (e.fadeMax || 0.5) - e.fade); }
    else if (e.act && e.act.type === 'dodge') { st = 'dodge'; st_t = e.act.t; dur = e.act.dur; flip = Math.cos(e.act.ang) < 0; }
    else if (e.act && e.act.type === 'skill') { st = 'cast'; st_t = e.act.t; dur = e.act.dur; flip = Math.cos(e.act.ang) < 0; }
    else if (e.act && e.act.type === 'attack') { st = 'attack'; st_t = e.act.t; dur = e.act.dur; flip = Math.cos(e.act.ang) < 0; }
    else if (e.act && e.act.dur) { st = e.act.cast ? 'cast' : 'attack'; st_t = e.act.t; dur = e.act.dur; }
    else if ((e.stagger > 0 || e.stun > 0 || e.broken > 0) && e.kind !== 'dummy') { st = 'hurt'; st_t = e.stagger > 0 ? 0.3 - e.stagger : 0; }
    else if (spd2 > 4 || (e.kind === 'enemy' || e.kind === 'boss') && spd2 > 1) { st = 'walk'; st_t = T + (e.ph || 0); }
    else st_t = T + (e.ph || 0);
    if (e.kind === 'dummy') { st = e.flash > 0 ? 'hurt' : 'idle'; st_t = e.flash > 0 ? 0 : T; }
    if (e.iframes > 0 && e.kind === 'player') ctx.globalAlpha = 0.55 + 0.2 * Math.sin(T * 40);
    if (e.ghost) ctx.globalAlpha = 0.25;
    if (e.sk && e.sk.stealth && !dead) ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.38);
    if (dead && e.fade < 0.3) ctx.globalAlpha = Math.max(0, e.fade / 0.3);
    if (e.kind === 'player' && st === 'dodge' && Math.floor(T * 60) % 3 === 0) FX.addGhost(key, st, st_t, e.x, e.y + foot, flip, null);
    const sy = Math.round(e.y + foot);
    const weaponUnder = e.kind === 'player' || e.kind === 'bot';
    if (weaponUnder && !dead) {
      // back-facing weapons behind body, otherwise in front
    }
    // 4-direction sprites: pick right/left/front/back from the facing angle (falls back to right+flip for older sheets)
    const inf = SP.info(key), four = inf && inf.dirs && inf.dirs.length === 4; let dir = null;
    if (four) { const fa = (e.act && e.act.ang != null && (e.act.type === 'attack' || e.act.type === 'skill' || e.act.type === 'dodge')) ? e.act.ang : (e.face || 0), cs = Math.cos(fa), sn = Math.sin(fa); dir = Math.abs(cs) >= Math.abs(sn) * 1.1 ? (cs >= 0 ? 'r' : 'l') : (sn > 0 ? 'd' : 'u'); if (e.kind === 'dummy') dir = 'd'; flip = false; }
    const sopts = dur || dir ? { dur, dir } : undefined;
    const wdraw = () => { const wst = e.kind === 'player' ? e.st : (e.st || {}); const wt = (wst && wst.wprof) || (({ archer: 'bow', mage: 'staff', priest: 'mace', assassin: 'katar', monk: 'fist' })[e.cls] || 'sword');
      const swing = e.act && e.act.type === 'attack' ? Math.min(1, e.act.t / Math.max(0.05, e.act.dur)) : 0;
      const ang = e.act && e.act.type === 'attack' ? e.act.ang + Math.sin(swing * Math.PI) * (e.act.idx % 2 ? -0.9 : 0.9) : (e.face || 0);
      SP.drawWeapon(ctx, wt, flash_wcol(e), ang, Math.round(e.x), Math.round(e.y - 2), swing, fl, undefined, dir); };
    if (weaponUnder && !dead && dir === 'u') wdraw();
    SP.draw(ctx, key, st, st_t, e.x, sy, flip, fl, sopts);
    if (weaponUnder && !dead && dir !== 'u') wdraw();
    if (!dead) {
      FX.aura(ctx, e, T);
      if (e.kind === 'enemy' || e.kind === 'boss') {
        if (e.guardOn) { ctx.strokeStyle = '#9ab'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 2, e.face - 1.0, e.face + 1.0); ctx.stroke(); ctx.lineWidth = 1; }
        if (e.elite) { ctx.globalAlpha = 0.9; ctx.strokeStyle = D.ELITE_MODS[e.elite[0]].color; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 0.8, e.r + 3, 3, 0, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; }
        if (e.barrier > 0) { ctx.strokeStyle = 'rgba(120,170,255,.8)'; ctx.beginPath(); ctx.arc(e.x, e.y - 2, e.r + 3, 0, 6.28); ctx.stroke(); }
        if (e.kind === 'enemy' && (e.hp < e.maxHp || e.elite)) { const w = Math.max(14, e.r * 2.4), by = Math.round(e.y - e.r * 2.3 - 5); ctx.fillStyle = '#000'; ctx.fillRect(Math.round(e.x - w / 2) - 1, by, w + 2, 4); ctx.fillStyle = '#3a0c0c'; ctx.fillRect(Math.round(e.x - w / 2), by + 1, w, 2); ctx.fillStyle = e.elite ? '#ffb030' : '#d83a3a'; ctx.fillRect(Math.round(e.x - w / 2), by + 1, Math.round(w * Math.max(0, e.hp / e.maxHp)), 2); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(Math.round(e.x - w / 2), by + 1, Math.round(w * Math.max(0, e.hp / e.maxHp)), 1); }
        if (e.broken > 0) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y - e.r * 2.3 - 10), 12, 2); }
      }
      if (e.kind === 'merc' || (e.kind === 'bot' && !e.pb)) { const w = 16, by = Math.round(e.y - 21); ctx.fillStyle = '#000'; ctx.fillRect(Math.round(e.x - w / 2) - 1, by, w + 2, 4); ctx.fillStyle = e.kind === 'bot' ? '#d83a3a' : '#4fbf5a'; ctx.fillRect(Math.round(e.x - w / 2), by + 1, Math.round(w * Math.max(0, e.hp / e.maxHp)), 2); }
    }
    ctx.globalAlpha = 1;
  }
  // projectiles
  for (const q of G.proj) FX.drawProj(ctx, q, T);
  // slash arcs / rings / lines
  for (const f of G.fx) {
    const a = f.t / f.max;
    if (f.k === 'arc') FX.drawArc(ctx, f);
    else if (f.k === 'ring') { ctx.globalAlpha = Math.max(0, a); ctx.strokeStyle = f.col; ctx.lineWidth = 2; ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.arc(Math.round(f.x), Math.round(f.y), f.r * (1 - a * 0.85), 0, 6.28); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; ctx.globalAlpha = 1; }
    else if (f.k === 'line') { if (!f.bolted) { f.bolted = true; if (FX.q() > 0) FX.bolt(f.x, f.y, f.x2, f.y2, f.col, f.max); else { ctx.strokeStyle = f.col; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke(); } } }
  }
  FX.drawBolts(ctx, G.dtv || 0.016);
  FX.drawSkill(ctx, 'top');
  FX.drawSheets(ctx, 'top');
  FX.drawParts(ctx);
  FX.drawTexts(ctx);
  FX.drawPillar(ctx, G.dtv || 0.016);
  if (SB.GM) SB.GM.draw(ctx, { x: cx, y: cy }); // GM god-view overlay
  ctx.restore();
  if (SB.postDraw) for (let i = 0; i < SB.postDraw.length; i++) { try { SB.postDraw[i](ctx, W, H, cx, cy, T); } catch (er) { console.error('[post]', er); SB.postDraw.splice(i--, 1); } }
  // vignette & low hp
  const hpf = p.hp / p.maxHp;
  if (hpf < 0.3 && !p.dead) { ctx.fillStyle = 'rgba(180,0,0,' + (0.15 + 0.1 * Math.sin(T * 8)) * (1 - hpf / 0.3) + ')'; ctx.fillRect(0, 0, W, H); }
  if (G.flashT > 0 && SB.settings.flash) { ctx.fillStyle = 'rgba(255,0,0,' + G.flashT * 0.5 + ')'; ctx.fillRect(0, 0, W, H); }
  if (G.slow > 0) { ctx.fillStyle = 'rgba(120,200,255,.12)'; ctx.fillRect(0, 0, W, H); }
  if (!G._vig || G._vig.width !== W || G._vig.height !== H) { const vc = document.createElement('canvas'); vc.width = W; vc.height = H; const vx = vc.getContext('2d'); const g = vx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); vx.fillStyle = g; vx.fillRect(0, 0, W, H); G._vig = vc; }
  ctx.drawImage(G._vig, 0, 0);
  if (G.run && G.run.zone === 'arena' && G.run.cd > 0) { ctx.fillStyle = '#fff'; ctx.font = 'bold 24px monospace'; ctx.textAlign = 'center'; ctx.fillText(String(Math.ceil(G.run.cd)), W / 2, H / 2 - 30); }
}

/* ---------- loop ---------- */
let last = performance.now(), fpsAcc = 0, fpsN = 0;
// frame-time smoothing: rAF timestamps jitter by +-1-2 ms; feeding that raw into movement makes the picture judder.
// When a frame is within 35% of the recent average, use the average (steady steps); real hitches pass through unchanged.
const uiHasFocus = () => { const a = document.activeElement; return !!(a && a !== document.body && a.closest && a.closest('#modal,#gmmenu') && a.tagName !== 'BODY'); };
const dtH = []; function smoothDt(dt) { dtH.push(dt); if (dtH.length > 8) dtH.shift(); if (dtH.length < 4) return dt; let m = 0; for (const x of dtH) m += x; m /= dtH.length; return Math.abs(dt - m) < m * 0.35 ? m : dt; }
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  dt = smoothDt(dt); Game.zoomTick(dt);
  fpsAcc += dt; fpsN++; if (fpsAcc >= 0.5) { G.fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
  if (G.state === 'play' && G.p) {
    try {
      SB.pollPad(); if (SB.UI) SB.UI.hotkeys();
      const paused = (SB.UI && SB.UI.modal === 'death') || (SB.GM && SB.GM.isPaused()); // opening windows never pauses the world
      if (!paused) {
        if (G.hitstop > 0) { G.hitstop -= dt; }
        else { if (G.slow > 0) { G.slow -= dt; dt *= 0.35; } if (SB.GM) SB.GM.step(update, dt); else update(dt); }
      }
      render();
      if (SB.UI) SB.UI.frame(dt);
    } catch (err) { console.error(err); G.errs = (G.errs || 0) + 1; if (G.errs > 50) G.state = 'error'; }
  }
  SB.endFrameInput();
}
Game.start = function (c) {
  SB.migrate(c); G.c = c; G.state = 'play'; G.time = 0; G.run = null; G.hitstop = 0; G.slow = 0;
  if (c.rng) SB.rng.st.s = c.rng >>> 0; else SB.rng.st.s = c.seed >>> 0 || 1;
  SB.Game.recalcAfterLoad = true;
  makePlayer(c); Game.enterZone('town');
  if (c.hp != null && c.hp <= 0) G.p.hp = G.p.maxHp;
  // merc state rule
  if (c.merc) c.merc.down = false;
  SB.UI.onStart();
};
Game.quit = async function () { await Game.persist(); G.state = 'title'; G.p = null; G.c = null; };
Game.makeBoss = makeBoss; Game.makeEnemy = makeEnemy;
SB.initInput(cv);
cv.addEventListener('mousedown', () => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); });
requestAnimationFrame(loop);
})();
