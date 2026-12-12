/* SINBOUND world events (roadmap A1): random events while roaming field maps (surge, village raid, dimensional rift, warlord ambush)
   and monster invasions of the town. Rewards by star rating + Event Marks (exchange for gear / unique rolls). Local simulation: nothing online.
   Hooks: SB.tickHooks (game update), SB.worldDraw (world render), wrap of Combat.killEnemy / Game.enterZone, UI panel 'wevents', key V, menu button.
   API: SB.Events = { cur(), start(kind), cancel(), stats(), open() } */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.Game || !SB.UI || !SB.Combat) return;
const D = SB.DATA, G = SB.G, C = SB.Combat, U = SB.U, UI = SB.UI, TS = SB.TS || 16, Game = SB.Game, Bots = SB.Bots;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc, clamp = U.clamp;
const Ev = SB.Events = { ev: null };
const rnd = (a, b) => a + Math.random() * (b - a), rint = (a, b) => Math.floor(rnd(a, b + 1)), rpick = a => a[Math.floor(Math.random() * a.length)];
const KINDS = {
  surge: { w: 3, field: 1, limit: 190, marks: 2, col: '#ff9a4a' },
  raid: { w: 3, field: 1, limit: 170, marks: 3, col: '#ff6a6a' },
  rift: { w: 3, field: 1, limit: 160, marks: 3, col: '#b58cff' },
  champ: { w: 2, field: 1, limit: 210, marks: 3, col: '#ffd23f' },
  invade: { w: 0, town: 1, limit: 150, marks: 2, col: '#7fd8ff' },
};
/* rift crystal: a stationary tank built on the Crystal Golem */
if (D.ENEMIES.crystal_golem && !D.ENEMIES.ev_rift) D.ENEMIES.ev_rift = Object.assign({}, D.ENEMIES.crystal_golem, { name: { en: 'Rift Crystal', th: 'ผลึกมิติ' }, pal: ['#b58cff', '#3a1a6a', '#ffe8ff'], hp: Math.round(D.ENEMIES.crystal_golem.hp * 3.2), spd: 0, size: 9, mats: {}, gold: [0, 0], xp: 0, atk: Math.round(D.ENEMIES.crystal_golem.atk * 0.6 * 10) / 10 });

/* ---------- persistent stats ---------- */
function W() { const c = G.c; if (!c) return null; if (!c.wev) c.wev = { done: 0, fail: 0, s3: 0, pts: 0, hist: [], next: rint(50, 100), tn: rint(200, 360), byKind: {} }; return c.wev; }
Ev.stats = () => W();
Ev.cur = () => Ev.ev;

/* ---------- helpers ---------- */
const free = (x, y) => !(SB.solidAt(G.map, x - 5, y - 5) || SB.solidAt(G.map, x + 5, y - 5) || SB.solidAt(G.map, x - 5, y + 5) || SB.solidAt(G.map, x + 5, y + 5));
function spot(cx, cy, d0, d1, tries) {
  for (let i = 0; i < (tries || 40); i++) { const a = Math.random() * 6.283, d = rnd(d0, d1), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (x > 24 && y > 24 && x < G.map.pw - 24 && y < G.map.ph - 24 && free(x, y)) return { x, y }; }
  return { x: G.p.x, y: G.p.y };
}
function poolZone() { // the zone whose monsters/levels the event uses (current field map, or the field map nearest to the player's level while in town)
  const cur = D.ZONES[G.map.id]; if (cur && cur.kind === 'field') return G.map.id;
  let best = null, bd = 1e9; const lv = G.c.lv; for (const k in D.ZONES) { const Z = D.ZONES[k]; if (Z.kind !== 'field' || !Z.lv) continue; const d = lv < Z.lv[0] ? Z.lv[0] - lv : lv > Z.lv[1] ? lv - Z.lv[1] : 0; if (d < bd || (d === bd && Math.random() < 0.3)) { bd = d; best = k; } }
  return best || 'meadow';
}
function monLv(ev, x, y) { const z = ev.pz; const base = G.map.id === z ? Game.levelAt(z, x, y) : clamp(G.c.lv, D.ZONES[z].lv[0], D.ZONES[z].lv[1]); return Math.max(1, base); }
function mk(ev, id, x, y, o) {
  o = o || {}; const e = Game.makeEnemy(id, o.lv || monLv(ev, x, y), x, y, { diff: 0, elite: o.elite || null, hpMul: o.hpMul || 1 });
  e.evId = ev.id; e.ai.state = 'chase'; e.ai.alert = true; if (o.tag) e[o.tag] = true; G.ents.push(e); return e;
}
const alive = ev => G.ents.filter(e => e.evId === ev.id && !e.dead && e.kind !== 'player');
function spawnWave(ev, n, cx, cy, d0, d1) { const pool = D.ZONES[ev.pz].mons; for (let i = 0; i < n; i++) { const s = spot(cx, cy, d0, d1); const el = Math.random() < 0.07 ? [rpick(Object.keys(D.ELITE_MODS))] : null; mk(ev, rpick(pool), s.x, s.y, { elite: el }); } }
const botSay = key => { try { if (!Bots || !Bots.roster || !G.c) return; const on = Bots.online ? Bots.online() : []; if (!on.length) return; const r = Bots.get(rpick(on)); if (r && UI.log) UI.log('[' + T('bw_world') + '] ' + (r.guildTag ? '[' + r.guildTag + '] ' : '') + r.name + ' (BOT): ' + T(key, { z: N(D.ZONES[G.map.id].name) }), '#8fb4e8'); } catch (e) { } };

/* ---------- start / progress ---------- */
Ev.start = function (kind, o) {
  o = o || {}; const w = W(); if (!w || !G.p || !G.map || Ev.ev || (G.run && G.run.pvp)) return false;
  const K = KINDS[kind]; if (!K) return false; const zk = D.ZONES[G.map.id]; if (!zk) return false;
  if (K.field && zk.kind !== 'field') return false; if (K.town && G.map.id !== 'town') return false;
  const ev = { id: Date.now() + Math.random(), kind, zone: G.map.id, pz: poolZone(), t: 0, limit: K.limit, wave: 0, waves: 0, kills: 0, state: 'run', done: 0 };
  const p = G.p;
  if (kind === 'surge') { ev.waves = 3; ev.n = 6; ev.ax = p.x; ev.ay = p.y; ev.nextWave = 0; }
  else if (kind === 'raid') { const s = spot(p.x, p.y, 200, 300); ev.ax = s.x; ev.ay = s.y; ev.waves = 4; ev.n = 5; ev.vhp = 100; ev.nextWave = 0; }
  else if (kind === 'rift') { const s = spot(p.x, p.y, 220, 320); ev.ax = s.x; ev.ay = s.y; ev.pulse = 3; const cr = mk(ev, 'ev_rift', s.x, s.y, { tag: 'evRift' }); cr.ai.state = 'idle'; ev.crystal = cr; ev.spawned = 0; }
  else if (kind === 'champ') { const s = spot(p.x, p.y, 180, 260); ev.ax = s.x; ev.ay = s.y; const pool = D.ZONES[ev.pz].mons; const id = rpick(pool); const mods = Object.keys(D.ELITE_MODS); const wl = mk(ev, id, s.x, s.y, { elite: [rpick(mods), rpick(mods)], hpMul: 2.2, tag: 'evBoss', lv: monLv(ev, s.x, s.y) + 3 }); wl.r *= 1.25; ev.boss = wl; spawnWave(ev, 4, s.x, s.y, 30, 80); }
  else if (kind === 'invade') { ev.waves = 3; ev.n = 5; ev.ax = p.x; ev.ay = p.y; ev.nextWave = 0; }
  Ev.ev = ev; showBar(true);
  UI.toast(T('ev_start', { n: T('ev_' + (kind === 'champ' ? 'champ' : kind)) }), K.col); C.text(p.x, p.y - 24, '!', K.col, true);
  if (Bots && Bots.react) Bots.react(kind, { zone: D.ZONES[G.map.id] ? [D.ZONES[G.map.id].name.en, D.ZONES[G.map.id].name.th] : null }); else if (kind === 'rift') botSay('ev_bot1'); else if (kind === 'raid') botSay('ev_bot2'); else if (kind === 'invade') botSay('ev_bot4');
  return true;
};
Ev.cancel = function (silent) { const ev = Ev.ev; if (!ev) return; for (let i = G.ents.length - 1; i >= 0; i--) if (G.ents[i].evId === ev.id) G.ents.splice(i, 1); Ev.ev = null; showBar(false); if (!silent) UI.toast(T('ev_gone'), '#aaa'); };
function finish(ev, win) {
  const K = KINDS[ev.kind], w = W(), c = G.c, p = G.p; ev.state = win ? 'win' : 'fail'; ev.endT = 7;
  let stars = 0;
  if (win) { const f = ev.kind === 'raid' ? ev.vhp / 100 : 1 - ev.t / ev.limit; stars = f >= 0.5 ? 3 : f >= 0.2 ? 2 : 1; }
  ev.stars = stars;
  const nm = T('ev_' + ev.kind);
  if (win) {
    const lv = Math.max(1, c.lv), g = Math.round((20 + lv * 12) * (1 + stars) * 1.6), xp = Math.round(D.expNeed(lv) * (0.008 + 0.006 * stars) * (K.marks / 2)), mk2 = K.marks * stars;
    C.gold(g, p.x, p.y); C.xp(xp); w.pts += mk2; w.done++; if (stars === 3) w.s3++; w.byKind[ev.kind] = (w.byKind[ev.kind] || 0) + 1;
    if (stars >= 2) C.dropItem(p.x, p.y, SB.genItem(lv, { bonus: 0.5 * stars, min: stars >= 3 ? 3 : 2 }));
    if (stars >= 3 && SB.monsterMats) { const dm = SB.monsterMats(rpick(D.ZONES[ev.pz].mons), lv); if (dm.length) C.dropItem(p.x, p.y, SB.mat(rpick(dm).id, rint(2, 4))); }
    ev.rew = { g, xp, m: mk2 };
    UI.toast(T('ev_win', { n: nm, s: stars }), '#7fe08a'); C.text(p.x, p.y - 26, '+' + mk2 + ' ' + T('ev_marks'), '#b58cff', true);
    if (Bots && Bots.react) Bots.react('win'); else botSay('ev_bot3');
  } else { w.fail++; UI.toast(T('ev_fail', { n: nm }), '#ff8080'); if (Bots && Bots.react) Bots.react('fail'); }
  w.hist.unshift({ k: ev.kind, z: ev.zone, ok: win ? 1 : 0, s: stars, t: Math.round(ev.t), at: Date.now(), lv: c.lv }); if (w.hist.length > 12) w.hist.length = 12;
  for (let i = G.ents.length - 1; i >= 0; i--) { const e = G.ents[i]; if (e.evId === ev.id && !e.dead && e.kind !== 'player') { if (win) e.dead = true, e.hp = 0, e.fade = 0.4; else G.ents.splice(i, 1); } }
  try { Game.persist(); } catch (e) { }
  if (UI.modal === 'wevents') UI.render();
}
function step(ev, dt) {
  const K = KINDS[ev.kind], p = G.p, a = alive(ev); ev.t += dt;
  if (ev.kind === 'surge' || ev.kind === 'invade' || ev.kind === 'raid') {
    if (ev.wave < ev.waves && (ev.wave === 0 || a.length <= 1) && ev.t >= ev.nextWave) {
      ev.wave++; ev.nextWave = ev.t + 3;
      if (ev.kind === 'raid') spawnWave(ev, ev.n, ev.ax, ev.ay, 30, 110); else if (ev.kind === 'invade') spawnWave(ev, ev.n + ev.wave, p.x, p.y, 150, 230); else spawnWave(ev, ev.n + ev.wave, p.x, p.y, 130, 220);
      C.text(p.x, p.y - 22, T('ev_wave', { a: ev.wave, b: ev.waves }), K.col, true);
    }
    if (ev.kind === 'raid' && a.length) { ev.vhp = Math.max(0, ev.vhp - dt * Math.min(6, a.length) * 0.55); if (ev.vhp <= 0) return finish(ev, false); }
    if (ev.wave >= ev.waves && !a.length) return finish(ev, true);
  } else if (ev.kind === 'rift') {
    ev.pulse -= dt; if (ev.pulse <= 0 && ev.crystal && !ev.crystal.dead) { ev.pulse = rnd(6, 8); if (a.length < 10) spawnWave(ev, 3, ev.ax, ev.ay, 20, 70); }
    if (ev.crystal && ev.crystal.dead) return finish(ev, true);
  } else if (ev.kind === 'champ') { if (ev.boss && ev.boss.dead) return finish(ev, true); }
  if (ev.t >= ev.limit) return finish(ev, false);
}
Ev.step = step;

/* ---------- hooks ---------- */
SB.tickHooks = SB.tickHooks || [];
SB.tickHooks.push(function (dt) {
  const w = W(); if (!w || !G.p || G.state !== 'play') return;
  const ev = Ev.ev;
  if (ev) { if (ev.state === 'run') { if (G.map.id !== ev.zone) { Ev.cancel(); return; } if (G.p.dead) return; step(ev, dt); } else { ev.endT -= dt; if (ev.endT <= 0) { Ev.ev = null; showBar(false); } } updateBar(); return; }
  if (G.p.dead || UI.modal === 'death') return;
  const Z = D.ZONES[G.map.id]; if (!Z) return;
  if (Z.kind === 'field') { w.next -= dt; if (w.next <= 0) { w.next = rint(240, 420); const ks = []; for (const k in KINDS) if (KINDS[k].field) for (let i = 0; i < KINDS[k].w; i++) ks.push(k); Ev.start(rpick(ks)); } }
  else if (G.map.id === 'town') { w.tn -= dt; if (w.tn <= 0) { w.tn = rint(540, 900); Ev.start('invade'); } }
});
{ const _k = C.killEnemy; C.killEnemy = function (e) { const r = _k.apply(this, arguments); try { const ev = Ev.ev; if (ev && e && e.evId === ev.id) ev.kills++; } catch (er) { } return r; }; }
{ const _ez = Game.enterZone; Game.enterZone = function () { if (Ev.ev) Ev.cancel(true); const r = _ez.apply(this, arguments); return r; }; }

/* ---------- world drawing (rift swirl, village flag) ---------- */
SB.worldDraw = SB.worldDraw || [];
SB.worldDraw.push(function (ctx, T0) {
  const ev = Ev.ev; if (!ev || ev.state !== 'run') return;
  if (ev.kind === 'rift' && ev.crystal && !ev.crystal.dead) {
    const x = Math.round(ev.crystal.x), y = Math.round(ev.crystal.y);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const r = 34 - i * 5 + Math.sin(T0 * 3 + i) * 2; ctx.fillStyle = 'rgba(' + (120 + i * 18) + ',' + (80 + i * 8) + ',255,' + (0.07 + i * 0.03) + ')'; ctx.beginPath(); ctx.ellipse(x, y + 2, r, r * 0.55, 0, 0, 6.283); ctx.fill(); }
    for (let i = 0; i < 14; i++) { const a = T0 * (1.4 + (i % 3) * 0.4) + i * 0.9, rr = 14 + (i % 5) * 5; ctx.fillStyle = i % 2 ? '#e8dcff' : '#9a7bff'; ctx.fillRect(Math.round(x + Math.cos(a) * rr), Math.round(y + 2 + Math.sin(a) * rr * 0.55), 2, 2); }
    ctx.restore();
  }
  if (ev.kind === 'raid') {
    const x = Math.round(ev.ax), y = Math.round(ev.ay);
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.ellipse(x, y + 4, 12, 4, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 1, y - 28, 2, 32); /* pole */
    const wv = Math.sin(T0 * 5) * 2; ctx.fillStyle = ev.vhp > 50 ? '#3a9a4a' : ev.vhp > 25 ? '#d0a030' : '#c04040'; ctx.beginPath(); ctx.moveTo(x + 1, y - 28); ctx.lineTo(x + 16 + wv, y - 24); ctx.lineTo(x + 1, y - 18); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(x - 14, y + 7, 28, 4); ctx.fillStyle = '#7fe08a'; ctx.fillRect(x - 13, y + 8, Math.round(26 * ev.vhp / 100), 2);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18 + 0.08 * Math.sin(T0 * 4); ctx.fillStyle = '#ffcf6a'; ctx.beginPath(); ctx.arc(x, y - 6, 20, 0, 6.283); ctx.fill();
    ctx.restore();
  }
});

/* ---------- HUD bar ---------- */
let bar = null;
function showBar(on) { if (!bar) { bar = document.createElement('div'); bar.id = 'evbar'; bar.style.cssText = 'position:fixed;left:8px;top:96px;width:236px;z-index:30;pointer-events:none;font:12px/1.35 sans-serif;color:#fff;background:linear-gradient(#2a1c3acc,#150d22cc);border:1px solid #7a5ab0;border-radius:6px;padding:6px 8px;box-shadow:0 2px 8px #000a;display:none'; document.body.appendChild(bar); } bar.style.display = on ? 'block' : 'none'; if (on) bar._h = ''; }
const ARR = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
function updateBar() {
  const ev = Ev.ev; if (!ev || !bar) return; const K = KINDS[ev.kind]; let h = '';
  const title = '<b style="color:' + K.col + '">' + E(T('ev_' + ev.kind)) + '</b>';
  const a = ev.state === 'run' ? alive(ev) : [];
  let line = '', pct = 0;
  if (ev.state === 'win') { line = '<span style="color:#7fe08a">' + E(T('ev_win', { n: T('ev_' + ev.kind), s: ev.stars })) + '</span>' + (ev.rew ? '<br><span style="color:#ccd">' + E(T('ev_rew', { g: ev.rew.g, x: ev.rew.xp, m: ev.rew.m })) + '</span>' : ''); pct = 100; }
  else if (ev.state === 'fail') { line = '<span style="color:#ff8080">' + E(T('ev_fail', { n: T('ev_' + ev.kind) })) + '</span>'; }
  else {
    if (ev.kind === 'rift') { const cr = ev.crystal; line = E(T('ev_rcry_hp')) + ' · ' + E(T('ev_left', { n: a.length - (cr && !cr.dead ? 1 : 0) })); pct = cr ? Math.max(0, cr.hp / cr.maxHp * 100) : 0; }
    else if (ev.kind === 'champ') { const b = ev.boss; line = E(T('ev_warlord')) + ' · ' + E(T('ev_left', { n: a.length })); pct = b ? Math.max(0, b.hp / b.maxHp * 100) : 0; }
    else if (ev.kind === 'raid') { line = E(T('ev_wave', { a: Math.min(ev.wave, ev.waves), b: ev.waves })) + ' · ' + E(T('ev_vil')) + ' ' + Math.round(ev.vhp) + '% · ' + E(T('ev_left', { n: a.length })); pct = ev.vhp; }
    else { line = E(T('ev_wave', { a: Math.min(ev.wave, ev.waves), b: ev.waves })) + ' · ' + E(T('ev_left', { n: a.length })); pct = ev.waves ? (1 - (ev.waves - ev.wave + (a.length ? a.length / (ev.n + ev.wave) : 0)) / ev.waves) * 100 : 0; }
    if (ev.kind !== 'surge' && ev.kind !== 'invade') { const dx = ev.ax - G.p.x, dy = ev.ay - G.p.y, d = Math.hypot(dx, dy); if (d > 90) line += ' · ' + ARR[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8] + ' ' + Math.round(d / TS) + 'm'; }
    line += '<br><span style="color:#aab">' + E(T('ev_time')) + ' ' + Math.max(0, Math.ceil(ev.limit - ev.t)) + 's</span>';
  }
  h = title + '<br>' + line + '<div style="height:5px;background:#000a;border-radius:3px;margin-top:3px;overflow:hidden"><div style="height:100%;width:' + clamp(pct, 0, 100).toFixed(0) + '%;background:' + K.col + '"></div></div>';
  if (bar._h !== h) { bar._h = h; bar.innerHTML = h; }
}

/* ---------- panel ---------- */
const A = UI.acts;
UI.panels.wevents = function () {
  const w = W(), ev = Ev.ev; if (!w) return { title: T('ev_title'), html: '' };
  let h = '<div style="padding:.2em .1em">';
  h += '<div class="bar" style="gap:1em;flex-wrap:wrap"><span>' + E(T('ev_done')) + ': <b>' + w.done + '</b></span><span>' + E(T('ev_failed')) + ': <b>' + w.fail + '</b></span><span>' + E(T('ev_best')) + ': <b>' + w.s3 + '</b></span><span style="color:#b58cff">' + E(T('ev_marks')) + ': <b>' + w.pts + '</b></span></div>';
  h += '<h4>' + E(T('ev_cur')) + '</h4>';
  if (ev && ev.state === 'run') h += '<div class="card" style="padding:.4em .6em;border:1px solid ' + KINDS[ev.kind].col + '66;border-radius:6px"><b style="color:' + KINDS[ev.kind].col + '">' + E(T('ev_' + ev.kind)) + '</b><br>' + E(T('ev_d_' + ev.kind)) + '<br><span class="dim">' + E(T('ev_time')) + ' ' + Math.max(0, Math.ceil(ev.limit - ev.t)) + 's</span></div>';
  else h += '<div class="dim">' + E(T('ev_idle')) + '</div>';
  h += '<h4>' + E(T('ev_shop')) + '</h4><div class="bar" style="flex-wrap:wrap;gap:.4em"><button class="b sm act" data-a="evshop" data-k="cache">' + E(T('ev_cache', { n: 30 })) + '</button><button class="b sm act" data-a="evshop" data-k="relic">' + E(T('ev_relic', { n: 80 })) + '</button></div>';
  h += '<h4>' + E(T('ev_hist')) + '</h4>';
  if (!w.hist.length) h += '<div class="dim">' + E(T('ev_none')) + '</div>';
  else for (const r of w.hist) { const Zn = D.ZONES[r.z]; h += '<div style="display:flex;gap:.6em;padding:.1em 0"><span style="width:10em;color:' + KINDS[r.k].col + '">' + E(T('ev_' + r.k)) + '</span><span style="flex:1" class="dim">' + E(Zn ? N(Zn.name) : r.z) + ' · Lv ' + r.lv + '</span><span style="color:' + (r.ok ? '#7fe08a' : '#ff8080') + '">' + (r.ok ? '★'.repeat(r.s) : E(T('ev_failed'))) + '</span></div>'; }
  h += '<div class="dim" style="margin-top:.6em;font-size:.85em">' + E(T('ev_note')) + '</div>';
  if (SB.GM && SB.GM.open !== undefined) { h += '<div class="bar" style="margin-top:.5em;gap:.3em;flex-wrap:wrap">' + Object.keys(KINDS).map(k => '<button class="b sm" data-a="evtest" data-k="' + k + '">' + E(T('ev_test')) + ' ' + E(T('ev_' + k)) + '</button>').join('') + '</div>'; }
  return { title: T('ev_title'), html: h + '</div>' };
};
A.evshop = function (d) {
  const w = W(), c = G.c, cost = d.k === 'cache' ? 30 : 80; if (!w) return; if (w.pts < cost) { UI.toast(T('ev_nomarks'), '#f88'); return; }
  let it = d.k === 'cache' ? SB.genItem(c.lv, { min: 4, bonus: 1 }) : (SB.rollUnique ? SB.rollUnique(c.lv, 1) : null); if (!it) it = SB.genItem(c.lv, { min: 5, bonus: 1.5 });
  if (!SB.addItem(c, it)) { UI.toast(T('inv_full'), '#f88'); return; }
  w.pts -= cost; UI.toast(T('ev_got', { n: SB.itemName(it) }), SB.rarCol(it)); UI.render();
};
A.evtest = function (d) { UI.close(); if (!Ev.ev) Ev.start(d.k, { force: true }); };
Ev.open = function () { UI.open('wevents'); };

/* ---------- key + menu button ---------- */
SB.DEFAULT_KEYS.events = 'KeyV'; if (SB.settings && SB.settings.keys && !SB.settings.keys.events) SB.settings.keys.events = 'KeyV';
Object.assign(SB.STR, { k_events: SB.STR.k_events || ['World Events panel', 'หน้าเหตุการณ์โลก'] });
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
  try { if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && SB.keyPressed('events') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'wevents') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead) && !(G.run && G.run.pvp)) { Ev.open(); return; } } } catch (e) { console.error(e); }
  return _hk.apply(this, arguments); }; }
function icon() { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.fillStyle = '#3a1a6a'; x.fillRect(5, 1, 6, 14); x.fillRect(3, 4, 10, 8); x.fillStyle = '#b58cff'; x.fillRect(6, 2, 4, 12); x.fillRect(4, 5, 8, 6); x.fillStyle = '#ffe8ff'; x.fillRect(7, 4, 2, 8); x.fillRect(5, 7, 6, 2); x.fillStyle = '#ffd23f'; x.fillRect(7, 0, 2, 2); return cv.toDataURL(); }
{ const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=wevents]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'wevents'; b.title = T('ev_btn', { k: SB.keyLabel(SB.key('events')) }); b.innerHTML = '<img class="ico" src="' + icon() + '" style="image-rendering:pixelated;height:1.7em;width:auto" alt=""><i>' + SB.keyLabel(SB.key('events')) + '</i>'; const q = mb.querySelector('[data-open=quest]'); if (q) mb.insertBefore(b, q); else mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error('events hud', e); } return r; }; }
})();
