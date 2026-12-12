/* SINBOUND pets & companions (system 11, roadmap B4).
   13 pets (5 common, 5 rare, 3 legendary) in 5 roles, drawn entirely by code. Two can follow you; both fight and both give an aura.
   Eggs come from elites / bosses / the town keeper and hatch after a number of kills; pets level to 30 and evolve twice (Lv10, Lv20).
   Pet damage is dealt through the player's own stats (Combat.hit with the player as attacker). Everything is local; no server. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, G = SB.G, C = SB.Combat, UI = SB.UI, Game = SB.Game, T = (k, v) => SB.t(k, v), N = SB.n;
if (!UI || !C || !Game) return;
const L = (en, th) => ({ en, th }), E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const Pt = SB.Pets = {};
const MAXLV = 30, MAXACT = 2, EGGCAP = 5;
const RARC = ['#cfd6e4', '#5fb0ff', '#ff9d2e'], ROLEC = { att: '#ff7a5a', heal: '#7fe08a', tank: '#9aa7c8', sup: '#b58cff', col: '#ffd23f' };
/* id: [names x3, role, rarity, palette(main, accent, eye), shape, aura{stat:base}, skill{id, cd, ...}] */
const P = {
  fox:   { n: [L('Ember Fox Cub', 'ลูกจิ้งจอกถ่าน'), L('Cinder Fox', 'จิ้งจอกเถ้าถ่าน'), L('Nine-Ember Kitsune', 'คิทสึเนะเก้าถ่าน')], role: 'att', r: 1, pal: ['#e8742a', '#ffd9a0', '#2a1408'], shape: 'quad', aura: { allDmg: 1.6, crit: 0.8 }, sk: { id: 'bite', cd: 5.5, ele: 'fire', mul: 1.1 } },
  hawk:  { n: [L('Gale Hawk', 'เหยี่ยวลมกรด'), L('Storm Falcon', 'เหยี่ยวพายุ'), L('Tempest Roc', 'ร็อคพายุหมุน')], role: 'att', r: 1, pal: ['#9a8a6a', '#f4e6b8', '#2a1a08'], shape: 'bird', aura: { crit: 1.2, aspd: 1.5 }, sk: { id: 'dive', cd: 6.5, ele: 'lightning', mul: 1.2 } },
  imp:   { n: [L('Hex Imp', 'อิมป์สาปแช่ง'), L('Hex Fiend', 'ปีศาจสาป'), L('Hex Archdevil', 'อาร์ชเดวิลสาป')], role: 'att', r: 2, pal: ['#7a3aa8', '#d99bff', '#ffe066'], shape: 'float', aura: { allDmg: 2.2, dmgDark: 3 }, sk: { id: 'hex', cd: 6, ele: 'dark', mul: 1.35 } },
  sprite:{ n: [L('Moss Sprite', 'สไปรต์มอส'), L('Grove Sprite', 'สไปรต์ดงไม้'), L('Verdant Dryad', 'ดรายแอดเขียวขจี')], role: 'heal', r: 1, pal: ['#4fae5a', '#d6ffb0', '#103a1c'], shape: 'float', aura: { maxHp: 30, leech: 0.15 }, sk: { id: 'bloom', cd: 9, frac: 0.07 } },
  fairy: { n: [L('Dew Fairy', 'นางฟ้าน้ำค้าง'), L('Moon Fairy', 'นางฟ้าจันทรา'), L('Dawn Seraphine', 'เซราฟินรุ่งอรุณ')], role: 'heal', r: 2, pal: ['#8ad0ff', '#ffffff', '#2a3a8a'], shape: 'float', aura: { maxHp: 45, wis: 2 }, sk: { id: 'dew', cd: 10, frac: 0.1 } },
  turtle:{ n: [L('Stone Turtle', 'เต่าศิลา'), L('Bastion Turtle', 'เต่าปราการ'), L('Mountain Tortoise', 'เต่าขุนเขา')], role: 'tank', r: 1, pal: ['#7a8a6a', '#c9d2b0', '#1a2210'], shape: 'shell', aura: { def: 6, maxHp: 25 }, sk: { id: 'shell', cd: 14, frac: 0.09 } },
  boar:  { n: [L('Iron Boar', 'หมูป่าเหล็ก'), L('Warboar', 'หมูป่าสงคราม'), L('Ironhide Juggernaut', 'จักรพรรดิหมูป่าเกราะเหล็ก')], role: 'tank', r: 2, pal: ['#6a5a52', '#e8d8b8', '#ff6a4a'], shape: 'quad', aura: { def: 8, mdef: 5, maxHp: 35 }, sk: { id: 'stomp', cd: 11, ele: 'phys', mul: 0.9, stun: 0.8 } },
  wisp:  { n: [L('Lantern Wisp', 'วิสป์โคมไฟ'), L('Beacon Wisp', 'วิสป์ประภาคาร'), L('Starlit Beacon', 'ประภาคารดารา')], role: 'sup', r: 2, pal: ['#ffe27a', '#ffffff', '#ff9d2e'], shape: 'float', aura: { maxMp: 25, cdr: 0.8 }, sk: { id: 'mana', cd: 10, frac: 0.14 } },
  bat:   { n: [L('Glimmer Bat', 'ค้างคาวระยิบ'), L('Prism Bat', 'ค้างคาวปริซึม'), L('Eclipse Bat', 'ค้างคาวสุริยุปราคา')], role: 'sup', r: 2, pal: ['#4a3a7a', '#b8a8ff', '#ff5a7a'], shape: 'float', aura: { crit: 1.2, dodge: 1 }, sk: { id: 'sight', cd: 16, dur: 7, crit: 10, critDmg: 18 } },
  mole:  { n: [L('Loot Mole', 'ตัวตุ่นขุดทรัพย์'), L('Treasure Mole', 'ตัวตุ่นสมบัติ'), L('Golden Digger', 'ตัวตุ่นทองคำ')], role: 'col', r: 1, pal: ['#8a6a4a', '#f2c9a0', '#2a1a10'], shape: 'quad', aura: { gold: 4, drop: 2 }, sk: { id: 'dig', cd: 28 } },
  phoenix:{ n: [L('Phoenix Chick', 'ลูกนกฟีนิกซ์'), L('Phoenix', 'ฟีนิกซ์'), L('Eternal Phoenix', 'ฟีนิกซ์อมตะ')], role: 'heal', r: 3, pal: ['#ff6a2a', '#ffd23f', '#fff3b0'], shape: 'bird', aura: { maxHp: 60, dmgFire: 4, leech: 0.2 }, sk: { id: 'phoenix', cd: 32, frac: 0.22, ele: 'fire', mul: 1.6 } },
  voidcat:{ n: [L('Void Kitten', 'ลูกแมวว่างเปล่า'), L('Void Cat', 'แมวว่างเปล่า'), L('Nightmare Panther', 'เสือดำฝันร้าย')], role: 'att', r: 3, pal: ['#2a2040', '#9a6aff', '#7affd8'], shape: 'quad', aura: { allDmg: 2.6, critDmg: 5, dodge: 1 }, sk: { id: 'pounce', cd: 7, ele: 'dark', mul: 0.95 } },
  dragon:{ n: [L('Gilded Dragonling', 'มังกรน้อยทองคำ'), L('Gilded Drake', 'มังกรทองคำ'), L('Aurelian Wyrm', 'ไวรมออเรเลียน')], role: 'col', r: 3, pal: ['#d6a82a', '#fff0a0', '#ff4a2a'], shape: 'quad', aura: { gold: 8, drop: 4, allDmg: 1.5 }, sk: { id: 'breath', cd: 9, ele: 'fire', mul: 1.35 } }
};
D.PETS = P; const IDS = Object.keys(P);
const SKKEY = { bite: 'bite', dive: 'dive', hex: 'hex', bloom: 'bloom', dew: 'dew', shell: 'shell', stomp: 'stomp', mana: 'mana', sight: 'sight', dig: 'dig', phoenix: 'phoenix', pounce: 'pounce', breath: 'breath' };
const STGM = [1, 1.25, 1.6], RARM = [1, 1.2, 1.5];
const need = lv => 8 + lv * 4;
const EGGNEED = [40, 90, 180], EGGPRICE = [1200, 15000, 120000], DUPSH = [5, 12, 30];
const EVO = [null, { lv: 10, sh: 10, g: 3000 }, { lv: 20, sh: 30, g: 15000 }];

/* ---------- state ---------- */
const S = () => { const c = SB.G && SB.G.c; if (!c) return null; const s = c.pet = c.pet || {}; s.own = s.own || {}; s.act = (s.act || []).filter(id => s.own[id]); s.eggs = s.eggs || []; s.shards = s.shards || 0; s.sel = s.sel && P[s.sel] ? s.sel : null; return s; };
Pt.S = S;
const pw = (p, lv, st) => (1 + 0.04 * (lv - 1)) * STGM[st] * RARM[p.r - 1];       /* power multiplier of an owned pet */
Pt.power = pw;
Pt.add = function (id, o) {
  const s = S(), p = P[id]; if (!s || !p) return false;
  if (s.own[id]) { const n = DUPSH[p.r - 1]; s.shards += n; if (!(o && o.quiet)) UI.toast(T('pt_dup', { n: N(p.n[s.own[id].st]), s: n }), '#c8a'); return false; }
  s.own[id] = { lv: 1, xp: 0, st: 0 }; if (s.act.length < MAXACT) s.act.push(id); if (!s.sel) s.sel = id;
  if (!(o && o.quiet)) UI.toast(T('pt_hatch', { n: N(p.n[0]) }), RARC[p.r - 1]); Game.recalc && Game.recalc(); return true;
};
Pt.giveEgg = function (r, o) {
  const s = S(); if (!s) return false; if (s.eggs.length >= EGGCAP) { if (!(o && o.quiet)) UI.toast(T('pt_eggfull'), '#f88'); return false; }
  s.eggs.push({ r, prog: 0 }); if (!(o && o.quiet)) UI.toast(T('pt_gotegg', { n: T('pt_egg' + r) }), RARC[r - 1]); return true;
};
function hatch(s, egg) {
  const pool = IDS.filter(i => P[i].r === egg.r), id = pool[Math.floor(Math.random() * pool.length)];
  s.eggs.splice(s.eggs.indexOf(egg), 1); const was = !!s.own[id]; Pt.add(id); if (was) { /* duplicate: toast already shown by add */ }
  if (UI.modal === 'pets') UI.render();
}
Pt.addXp = function (s, id, n) {
  const o = s.own[id]; if (!o || o.lv >= MAXLV) return; o.xp += n; let up = false;
  while (o.lv < MAXLV && o.xp >= need(o.lv)) { o.xp -= need(o.lv); o.lv++; up = true; }
  if (o.lv >= MAXLV) o.xp = 0;
  if (up) { UI.toast(T('pt_lvup', { n: N(P[id].n[o.st]), l: o.lv }), '#9fe'); Game.recalc && Game.recalc(); }
};

/* ---------- aura -> player stats ---------- */
const _cs = SB.calcStats;
SB.calcStats = function (c, extra) {
  const s = c && c.pet; if (s && s.act && s.act.length) {
    const ex = Object.assign({}, extra || {});
    for (const id of s.act) { const o = s.own && s.own[id], p = P[id]; if (!o || !p) continue; const m = pw(p, o.lv, o.st); for (const k in p.aura) ex[k] = (ex[k] || 0) + p.aura[k] * m; }
    extra = ex;
  }
  return _cs.call(this, c, extra);
};
Pt.auraOf = (id, o) => { const p = P[id], m = pw(p, o.lv, o.st), out = {}; for (const k in p.aura) out[k] = Math.round(p.aura[k] * m * 10) / 10; return out; };

/* ---------- kills: xp, egg progress, egg drops ---------- */
{ const _k = C.killEnemy; C.killEnemy = function (e, att) {
  const r = _k.apply(this, arguments);
  try {
    const s = S(); if (!s || !e || e.pb || e.kind === 'bot' || e.kind === 'dummy' || (SB.G.run && SB.G.run.pvp)) return r;
    const boss = e.kind === 'boss', elite = !!e.elite, w = boss ? 15 : elite ? 3 : 1;
    for (const id in s.own) Pt.addXp(s, id, s.act.includes(id) ? w : Math.max(0, Math.round(w * 0.25)));
    const egg = s.eggs[0]; if (egg) { egg.prog += w; if (egg.prog >= EGGNEED[egg.r - 1]) hatch(s, egg); }
    if (boss) {
      s.shards += SB.R ? SB.R.i(1, 3) : 2;
      const b = D.BOSSES[e.bid] || {}, di = e.diff || 0, base = 0.06 + 0.03 * di;
      if (Math.random() < base * (b.world ? 2 : 1)) Pt.giveEgg(b.world ? (Math.random() < 0.1 ? 3 : 2) : b.trial ? (Math.random() < 0.4 ? 2 : 1) : (Math.random() < 0.3 ? 2 : 1));
    } else if (elite && Math.random() < 0.012) Pt.giveEgg(e.lv >= 60 && Math.random() < 0.3 ? 2 : 1);
    else if (!elite && Math.random() < 0.0008) Pt.giveEgg(1);
  } catch (er) { console.error('[pets kill]', er); }
  return r;
}; }

/* ---------- runtime: following + skills ---------- */
const rt = { pets: [], t: 0 };
Pt.rt = rt;
const foes = (x, y, r) => { const out = []; for (const f of SB.G.ents) { if (f.dead || f.team !== 1 || f.nohit || f.kind === 'dummy' || f.kind === 'bot') continue; const d = Math.hypot(f.x - x, f.y - y); if (d < r) out.push([d, f]); } out.sort((a, b) => a[0] - b[0]); return out; };
function sync(s) {
  const want = s.act.slice(0, MAXACT), have = rt.pets;
  for (let i = have.length - 1; i >= 0; i--) if (!want.includes(have[i].id)) have.splice(i, 1);
  for (const id of want) if (!have.find(q => q.id === id)) { const p = SB.G.p; have.push({ id, x: p ? p.x - 12 : 0, y: p ? p.y + 6 : 0, cd: 2 + Math.random() * 2, fl: 1, lx: 0, ly: 0, lt: 0, q: [] }); }
  have.sort((a, b) => want.indexOf(a.id) - want.indexOf(b.id));
}
function cast(s, pet, o, p) {
  const def = P[pet.id], sk = def.sk, m = pw(def, o.lv, o.st), c = SB.G.c;
  const near = foes(p.x, p.y, 150), hurt = p.hp / p.maxHp;
  const lunge = (f) => { pet.lx = f.x; pet.ly = f.y; pet.lt = 0.35; };
  const fire = () => { pet.cd = sk.cd; };
  switch (sk.id) {
    case 'bite': case 'dive': case 'hex': {
      if (!near.length) return; const f = near[0][1]; lunge(f); fire();
      C.hit(p, f, { mul: sk.mul * m, ele: sk.ele, mag: false, noCrit: true, pet: 1, quiet: false });
      if (sk.id === 'hex' && f.status && C.applyStatus) { try { C.applyStatus(f, 'slow', p, 1); } catch (e) { } }
      C.burst(f.x, f.y, def.pal[1], 8, 60); break; }
    case 'pounce': {
      if (!near.length) return; let f = near[0][1]; for (const q of near) if (q[1].maxHp > f.maxHp) f = q[1]; fire(); lunge(f);
      for (let i = 0; i < 3; i++) pet.q.push({ t: 0.12 + i * 0.16, fn: () => { if (!f.dead) { C.hit(p, f, { mul: sk.mul * m, ele: sk.ele, mag: false, noCrit: true, pet: 1 }); C.burst(f.x, f.y, '#9a6aff', 6, 70); } } }); break; }
    case 'breath': {
      if (!near.length) return; const f = near[0][1]; fire(); lunge(f);
      pet.q.push({ t: 0.3, fn: () => { C.fxLine(pet.x, pet.y, f.x, f.y, '#ffd23f', 0.3); C.fxRing(f.x, f.y, 38, '#ff8a2a', 0.4); C.aoe(p, f.x, f.y, 38, { mul: sk.mul * m, ele: sk.ele, mag: true, noCrit: true, pet: 1 }); } }); break; }
    case 'stomp': {
      const nn = foes(pet.x, pet.y, 42); if (!nn.length) return; fire(); C.fxRing(pet.x, pet.y, 42, '#cbb', 0.35); C.shake && C.shake(2);
      C.aoe(p, pet.x, pet.y, 42, { mul: sk.mul * m, ele: sk.ele, noCrit: true, stun: sk.stun, pet: 1 }); break; }
    case 'bloom': case 'dew': {
      if (hurt > 0.75) return; fire(); C.heal(p, p.maxHp * sk.frac * m); C.fxRing(p.x, p.y, 14, '#6f6', 0.5); C.fxLine(pet.x, pet.y, p.x, p.y, '#9f9', 0.3);
      if (sk.id === 'dew' && p.status) for (const k of ['burn', 'poison', 'bleed', 'curse', 'shock']) delete p.status[k]; break; }
    case 'shell': {
      if (!near.length || (p.barrier || 0) > p.maxHp * 0.05) return; fire(); p.barrier = (p.barrier || 0) + p.maxHp * sk.frac * m; C.fxRing(p.x, p.y, 16, '#8fd', 0.5); C.text(p.x, p.y - 14, '+' + Math.round(p.maxHp * sk.frac * m) + ' ◈', '#8fd'); break; }
    case 'mana': {
      if (p.mp / p.st.maxMp > 0.65) return; fire(); p.mp = Math.min(p.st.maxMp, p.mp + p.st.maxMp * sk.frac * m); C.fxRing(p.x, p.y, 14, '#6af', 0.5); C.fxLine(pet.x, pet.y, p.x, p.y, '#8cf', 0.3); break; }
    case 'sight': {
      if (!near.length) return; fire(); c.buffs = c.buffs.filter(b => b.id !== 'pet_sight'); c.buffs.push({ id: 'pet_sight', stats: { crit: sk.crit * m, critDmg: sk.critDmg * m }, left: sk.dur }); Game.recalc(); C.fxRing(p.x, p.y, 16, '#f7a', 0.5); break; }
    case 'dig': {
      fire(); const g = Math.round((6 + c.lv * 1.2) * m); c.gold += g; C.text(pet.x, pet.y - 10, '+' + g + 'g', '#ffd23f'); C.burst(pet.x, pet.y + 3, '#a87', 8, 40);
      if (Math.random() < 0.25 && C.dropItem) C.dropItem(pet.x + 6, pet.y, SB.mat('sinshard', 1)); break; }
    case 'phoenix': {
      if (hurt > 0.55 && near.length < 4) return; if (!near.length && hurt > 0.55) return; fire(); C.heal(p, p.maxHp * sk.frac * m); C.fxRing(p.x, p.y, 46, '#ff8a2a', 0.5); C.burst(p.x, p.y, '#ffd23f', 18, 110);
      C.aoe(p, p.x, p.y, 46, { mul: sk.mul * m, ele: sk.ele, mag: true, noCrit: true, pet: 1 }); break; }
  }
}
SB.tickHooks = SB.tickHooks || [];
SB.tickHooks.push(function (dt) {
  const G = SB.G, p = G.p, s = S(); if (!p || !s || G.state !== 'play') { rt.pets.length = 0; return; }
  rt.t += dt; const Z = D.ZONES[G.map && G.map.id]; if (!Z || (G.run && G.run.pvp) || G.map.id === 'arena') { rt.pets.length = 0; return; }
  sync(s);
  rt.pets.forEach((pet, i) => {
    const o = s.own[pet.id]; if (!o) return;
    const tx = p.x + (i ? 15 : -15) + Math.cos(rt.t * 1.3 + i * 2) * 3, ty = p.y + 7 + Math.sin(rt.t * 1.7 + i) * 2, d = Math.hypot(tx - pet.x, ty - pet.y);
    if (d > 240) { pet.x = tx; pet.y = ty; }
    if (pet.lt > 0) { pet.lt -= dt; const k = Math.min(1, dt * 14); pet.x += (pet.lx - pet.x) * k * 0.5; pet.y += (pet.ly - pet.y) * k * 0.5; }
    else { const k = Math.min(1, dt * 5.5); pet.x += (tx - pet.x) * k; pet.y += (ty - pet.y) * k; }
    if (Math.abs(tx - pet.x) > 1) pet.fl = tx > pet.x ? 1 : -1;
    for (let q = pet.q.length - 1; q >= 0; q--) { pet.q[q].t -= dt; if (pet.q[q].t <= 0) { const f = pet.q[q].fn; pet.q.splice(q, 1); try { f(); } catch (er) { console.error(er); } } }
    pet.cd -= dt; if (pet.cd <= 0 && !p.dead) { pet.cd = 0.5; try { cast(s, pet, o, p); } catch (er) { console.error('[pet cast]', er); pet.cd = 5; } }
  });
});
Game.enterZone && (() => { const _ez = Game.enterZone; Game.enterZone = function () { rt.pets.length = 0; return _ez.apply(this, arguments); }; })();

/* ---------- drawing ---------- */
const mixc = (a, b, t) => { const f = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], x = f(a), y = f(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function drawPet(ctx, id, x, y, st, t, fl, sc, mode) {
  const p = P[id], [A, B, Ey] = p.pal, dk = mixc(A, '#000000', 0.35), R = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(a), Math.round(b), w, h); };
  const bob = Math.round(Math.sin(t * 5 + id.length) * 1), sh = p.shape, sz = sc * [1, 1.2, 1.4][st];
  ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.scale(fl * sz, sz);
  if (mode !== 'icon') { ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 3, 5, 1.6, 0, 0, 6.283); ctx.fill(); }
  if (st >= 1 && mode !== 'icon') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.16 + 0.05 * Math.sin(t * 4); ctx.fillStyle = B; ctx.beginPath(); ctx.arc(0, -4, 8 + st * 2, 0, 6.283); ctx.fill(); ctx.restore(); }
  const wing = Math.sin(t * 14) * 2;
  if (sh === 'quad') {
    const lg = Math.sin(t * 10) > 0 ? 1 : 0;
    R(-5, -4 + bob, 9, 5, A); R(-5, -1 + bob, 9, 2, dk); R(-4, 0 + bob + lg, 2, 3 - lg, dk); R(1, 0 + bob + (1 - lg), 2, 3 - (1 - lg), dk);
    R(2, -7 + bob, 5, 5, A); R(5, -5 + bob, 3, 2, B); R(5, -6 + bob, 1, 1, Ey);
    if (id === 'fox') { R(2, -9 + bob, 2, 2, A); R(5, -9 + bob, 2, 2, A); R(-9, -5 + bob, 5, 3, A); R(-10, -6 + bob, 2, 2, B); if (st >= 2) R(-9, -8 + bob, 4, 2, '#ff9d2e'); }
    else if (id === 'boar') { R(6, -3 + bob, 2, 1, B); R(7, -4 + bob, 1, 1, B); R(-3, -5 + bob, 6, 1, dk); R(2, -9 + bob, 2, 2, dk); }
    else if (id === 'mole') { R(6, -5 + bob, 2, 2, '#f2a0a0'); R(-1, 1 + bob, 3, 2, B); R(6, 0 + bob, 2, 3, B); }
    else if (id === 'voidcat') { R(2, -9 + bob, 2, 3, A); R(5, -9 + bob, 2, 3, A); R(-9, -6 + bob, 4, 2, A); R(-10, -8 + bob, 2, 3, B); R(-2, -3 + bob, 2, 1, B); }
    else if (id === 'dragon') { R(2, -9 + bob, 1, 3, B); R(5, -9 + bob, 1, 3, B); R(-9, -4 + bob, 4, 2, A); R(-10, -3 + bob, 2, 1, B); R(-4, -8 + bob + Math.round(wing / 2), 4, 3, B); R(0, -8 + bob + Math.round(wing / 2), 3, 3, B); }
  } else if (sh === 'bird') {
    R(-3, -6 + bob, 7, 5, A); R(-1, -3 + bob, 4, 3, B); R(3, -9 + bob, 4, 4, A); R(7, -8 + bob, 2, 2, '#ffd23f'); R(5, -8 + bob, 1, 1, Ey); R(-7, -5 + bob, 4, 2, dk); R(-8, -4 + bob, 3, 1, B);
    R(-3, -9 + bob + Math.round(wing), 6, 3, dk); R(-5, -8 + bob + Math.round(wing * 1.4), 3, 2, A); R(-1, -1 + bob, 1, 2, '#ffd23f'); R(2, -1 + bob, 1, 2, '#ffd23f');
    if (id === 'phoenix') { R(3, -12 + bob, 1, 3, B); R(5, -11 + bob, 1, 2, '#ff6a2a'); R(-9, -3 + bob, 3, 2, '#ff6a2a'); R(-11, -2 + bob, 3, 1, B); }
  } else if (sh === 'shell') {
    R(-5, -6 + bob, 10, 2, dk); R(-6, -4 + bob, 12, 4, A); R(-4, -7 + bob, 8, 2, A); R(-2, -8 + bob, 4, 1, B); R(-3, -5 + bob, 2, 2, B); R(1, -5 + bob, 2, 2, B);
    R(5, -3 + bob, 4, 3, B); R(7, -3 + bob, 1, 1, Ey); R(-5, 0 + bob, 2, 2, B); R(2, 0 + bob, 2, 2, B);
  } else { /* float */
    const fb = Math.round(Math.sin(t * 3 + id.length * 2) * 2) - 4;
    if (id === 'wisp') { R(-3, fb - 3, 6, 7, A); R(-2, fb - 5, 4, 2, A); R(-1, fb - 8, 2, 3, '#ff9d2e'); R(-2, fb - 1, 4, 3, B); R(-1, fb - 1, 1, 1, Ey); R(1, fb - 1, 1, 1, Ey); }
    else if (id === 'bat') { R(-2, fb - 3, 5, 5, A); R(-2, fb - 5, 1, 2, A); R(1, fb - 5, 1, 2, A); R(-1, fb - 2, 1, 1, Ey); R(1, fb - 2, 1, 1, Ey); R(-8, fb - 3 + Math.round(wing / 2), 6, 3, dk); R(3, fb - 3 + Math.round(wing / 2), 6, 3, dk); R(-8, fb - 1 + Math.round(wing / 2), 2, 2, B); R(7, fb - 1 + Math.round(wing / 2), 2, 2, B); }
    else if (id === 'imp') { R(-3, fb - 4, 6, 6, A); R(-3, fb - 6, 1, 2, B); R(2, fb - 6, 1, 2, B); R(-2, fb - 3, 1, 1, Ey); R(1, fb - 3, 1, 1, Ey); R(-1, fb - 1, 2, 1, B); R(-2, fb + 2, 1, 2, dk); R(1, fb + 2, 1, 2, dk); R(3, fb, 4, 1, dk); R(6, fb - 1, 2, 3, B); R(-7, fb - 4 + Math.round(wing / 2), 4, 3, dk); }
    else if (id === 'sprite') { R(-2, fb - 3, 5, 5, A); R(-2, fb - 5, 5, 2, B); R(-1, fb - 2, 1, 1, Ey); R(1, fb - 2, 1, 1, Ey); R(-1, fb + 2, 1, 2, dk); R(1, fb + 2, 1, 2, dk); R(-6, fb - 4 + Math.round(wing / 2), 4, 3, B); R(3, fb - 4 + Math.round(wing / 2), 4, 3, B); R(-1, fb - 8, 3, 3, '#7fe08a'); }
    else { R(-2, fb - 3, 5, 6, '#ffe8f4'); R(-2, fb - 5, 5, 3, A); R(-1, fb - 2, 1, 1, Ey); R(1, fb - 2, 1, 1, Ey); R(-8, fb - 5 + Math.round(wing), 6, 5, 'rgba(180,230,255,.75)'); R(3, fb - 5 + Math.round(wing), 6, 5, 'rgba(180,230,255,.75)'); R(-1, fb - 7, 3, 1, '#ffe27a'); R(-1, fb + 3, 1, 2, dk); R(1, fb + 3, 1, 2, dk); }
  }
  if (st >= 2 && mode !== 'icon') { for (let i = 0; i < 4; i++) { const a = t * 2.2 + i * 1.57; R(Math.cos(a) * 9, -6 + Math.sin(a) * 4, 1, 1, i % 2 ? '#fff' : B); } R(-2, -14, 4, 1, '#ffe27a'); R(-1, -15, 2, 1, '#ffe27a'); }
  ctx.restore();
}
Pt.draw = drawPet;
const icoCache = {};
Pt.icon = function (id, st) { const k = id + st; if (icoCache[k]) return icoCache[k]; const cv = document.createElement('canvas'); cv.width = cv.height = 56; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; const g = x.createRadialGradient(28, 30, 4, 28, 30, 28); g.addColorStop(0, mixc(P[id].pal[0], '#000000', 0.55)); g.addColorStop(1, '#0c0a10'); x.fillStyle = g; x.fillRect(0, 0, 56, 56); drawPet(x, id, 28, 44, st, 0.25, 1, 2.6, 'icon'); return icoCache[k] = cv.toDataURL(); };
SB.worldDraw = SB.worldDraw || [];
SB.worldDraw.push(function (ctx, T0) { for (const pet of rt.pets) { const s = S(), o = s && s.own[pet.id]; if (!o) continue; drawPet(ctx, pet.id, pet.x, pet.y, o.st, T0, pet.fl, 1, 'world'); } });

/* ---------- panel ---------- */
const stLbl = k => N((D.STATLBL && D.STATLBL[k]) || { en: k, th: k });
const inTown = () => { const Z = D.ZONES[SB.G.map && SB.G.map.id]; return Z && Z.kind === 'town'; };
UI.panels.pets = function () {
  const s = S(); if (!s) return { title: T('pt_title'), html: '' };
  const sel = s.sel, c = SB.G.c;
  let h = '<div style="padding:.2em .1em">';
  h += '<div class="bar" style="gap:1em;flex-wrap:wrap"><span style="color:#ffd23f">' + E(T('pt_shards')) + ': <b>' + s.shards + '</b></span><span class="dim">' + E(T('pt_slots')) + '</span></div>';
  h += '<h4>' + E(T('pt_active')) + '</h4><div style="display:flex;gap:.6em">';
  for (let i = 0; i < MAXACT; i++) { const id = s.act[i]; if (!id) { h += '<div class="card dim" style="flex:1;padding:.5em;border:1px dashed #5a4a30;border-radius:6px;text-align:center">' + E(T('pt_empty_slot')) + '</div>'; continue; } const o = s.own[id], p = P[id]; h += '<div class="card" data-a="pt_sel" data-id="' + id + '" style="flex:1;padding:.4em .5em;border:1px solid ' + RARC[p.r - 1] + '88;border-radius:6px;display:flex;gap:.5em;align-items:center;cursor:pointer"><img src="' + Pt.icon(id, o.st) + '" width="40" height="40" style="image-rendering:pixelated;border-radius:4px"><div><b style="color:' + RARC[p.r - 1] + '">' + E(N(p.n[o.st])) + '</b><br><span class="dim">' + E(T('pt_lv', { n: o.lv })) + ' · ' + E(T('pt_' + p.role)) + '</span></div></div>'; }
  h += '</div>';
  h += '<h4>' + E(T('pt_coll')) + ' <span class="dim">' + Object.keys(s.own).length + '/' + IDS.length + '</span></h4><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:.4em">';
  for (const id of IDS) { const o = s.own[id], p = P[id]; h += '<div data-a="pt_sel" data-id="' + id + '" title="' + E(o ? N(p.n[o.st]) : T('pt_locked')) + '" style="cursor:pointer;text-align:center;padding:.2em;border-radius:6px;border:1px solid ' + (sel === id ? '#ffd23f' : RARC[p.r - 1] + '55') + ';' + (o ? '' : 'opacity:.35;filter:grayscale(1)') + '"><img src="' + Pt.icon(id, o ? o.st : 0) + '" width="40" height="40" style="image-rendering:pixelated"><div style="font-size:.7em">' + (o ? E(T('pt_lv', { n: o.lv })) : '???') + (s.act.includes(id) ? ' ★' : '') + '</div></div>'; }
  h += '</div>';
  if (sel && s.own[sel]) {
    const o = s.own[sel], p = P[sel], au = Pt.auraOf(sel, o), sk = p.sk, m = pw(p, o.lv, o.st), ev = EVO[o.st + 1];
    h += '<div class="card" style="margin-top:.6em;padding:.5em .7em;border:1px solid ' + RARC[p.r - 1] + '66;border-radius:6px;display:flex;gap:.8em"><img src="' + Pt.icon(sel, o.st) + '" width="72" height="72" style="image-rendering:pixelated;border-radius:6px;flex:none"><div style="flex:1">';
    h += '<b style="color:' + RARC[p.r - 1] + ';font-size:1.1em">' + E(N(p.n[o.st])) + '</b> <span class="dim">' + E(T('pt_r' + p.r)) + ' · <span style="color:' + ROLEC[p.role] + '">' + E(T('pt_' + p.role)) + '</span> · ' + E(T('pt_stage', { n: o.st + 1 })) + '</span><br>';
    h += E(T('pt_lv', { n: o.lv })) + ' <span style="display:inline-block;width:8em;height:6px;background:#000a;border-radius:3px;vertical-align:middle"><span style="display:block;height:100%;width:' + (o.lv >= MAXLV ? 100 : Math.round(o.xp / need(o.lv) * 100)) + '%;background:#7fe08a;border-radius:3px"></span></span><br>';
    h += '<span class="dim">' + E(T('pt_aura')) + ':</span> ' + Object.keys(au).map(k => E(stLbl(k)) + ' <b>+' + au[k] + '</b>').join(', ') + '<br>';
    h += '<span class="dim">' + E(T('pt_skill')) + ':</span> ' + E(T('pt_s_' + SKKEY[sk.id])) + ' <span class="dim">(' + E(T('pt_cd', { n: sk.cd })) + ')</span><br>';
    h += '<div class="bar" style="margin-top:.4em;gap:.4em;flex-wrap:wrap"><button class="b sm act" data-a="pt_eq" data-id="' + sel + '">' + E(T(s.act.includes(sel) ? 'pt_unequip' : 'pt_equip')) + '</button>';
    h += ev ? '<button class="b sm" data-a="pt_evo" data-id="' + sel + '"' + (o.lv < ev.lv ? ' style="opacity:.6"' : '') + '>' + E(T('pt_evo', { l: ev.lv, s: ev.sh, g: ev.g })) + '</button>' : '<span class="dim">' + E(T('pt_maxevo')) + '</span>';
    h += '</div></div></div>';
  } else if (sel) h += '<div class="dim" style="margin-top:.5em">' + E(T('pt_locked')) + '</div>';
  h += '<h4>' + E(T('pt_eggs')) + ' <span class="dim">' + s.eggs.length + '/' + EGGCAP + '</span></h4>';
  if (!s.eggs.length) h += '<div class="dim">' + E(T('pt_noeggs')) + '</div>';
  else s.eggs.forEach((e, i) => { h += '<div style="display:flex;gap:.6em;padding:.1em 0"><span style="width:9em;color:' + RARC[e.r - 1] + '">🥚 ' + E(T('pt_egg' + e.r)) + '</span><span class="dim" style="flex:1">' + (i === 0 ? E(T('pt_inc')) + ' · ' + E(T('pt_kills', { a: e.prog, b: EGGNEED[e.r - 1] })) : '—') + '</span></div>'; });
  h += '<h4>' + E(T('pt_shop')) + '</h4>';
  if (!inTown()) h += '<div class="dim">' + E(T('pt_town')) + '</div>';
  else h += '<div class="bar" style="flex-wrap:wrap;gap:.4em">' + [1, 2, 3].map(r => '<button class="b sm" data-a="pt_buy" data-r="' + r + '" style="border-color:' + RARC[r - 1] + '">' + E(T('pt_buy', { n: T('pt_egg' + r), g: EGGPRICE[r - 1] })) + '</button>').join('') + '</div>';
  h += '<div class="dim" style="margin-top:.6em;font-size:.85em">' + E(T('pt_note')) + '</div>';
  return { title: T('pt_title'), html: h + '</div>' };
};
const A = UI.acts;
A.pt_sel = d => { const s = S(); if (s) { s.sel = d.id; UI.render(); } };
A.pt_eq = d => { const s = S(); if (!s || !s.own[d.id]) return; const i = s.act.indexOf(d.id); if (i >= 0) s.act.splice(i, 1); else { if (s.act.length >= MAXACT) s.act.shift(); s.act.push(d.id); } Game.recalc && Game.recalc(); UI.render(); };
A.pt_evo = d => {
  const s = S(), o = s && s.own[d.id], c = SB.G.c; if (!o) return; const ev = EVO[o.st + 1]; if (!ev) return;
  if (o.lv < ev.lv) { UI.toast(T('pt_needlv', { n: ev.lv }), '#f88'); return; }
  if (s.shards < ev.sh || c.gold < ev.g) { UI.toast(T('pt_need'), '#f88'); return; }
  s.shards -= ev.sh; c.gold -= ev.g; o.st++; UI.toast(T('pt_evodone', { n: N(P[d.id].n[o.st]) }), '#ffd23f'); Game.recalc && Game.recalc(); UI.render();
};
A.pt_buy = d => {
  const s = S(), c = SB.G.c, r = +d.r; if (!s || !inTown()) { UI.toast(T('pt_town'), '#f88'); return; }
  if (c.gold < EGGPRICE[r - 1]) { UI.toast(T('no_gold') || 'Not enough gold', '#f88'); return; }
  if (s.eggs.length >= EGGCAP) { UI.toast(T('pt_eggfull'), '#f88'); return; }
  c.gold -= EGGPRICE[r - 1]; Pt.giveEgg(r); UI.render();
};
Pt.open = () => UI.open('pets');

/* ---------- key + menu button ---------- */
SB.DEFAULT_KEYS.pets = 'KeyP'; if (SB.settings && SB.settings.keys && !SB.settings.keys.pets) SB.settings.keys.pets = 'KeyP';
SB.STR.k_pets = SB.STR.k_pets || ['Pets panel', 'หน้าสัตว์เลี้ยง'];
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
  try { const G = SB.G; if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && SB.keyPressed('pets') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'pets') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead) && !(G.run && G.run.pvp)) { Pt.open(); return; } } } catch (e) { console.error(e); }
  return _hk.apply(this, arguments); }; }
function btnIcon() { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; drawPet(x, 'fox', 8, 14, 0, 0.25, 1, 1.15, 'icon'); return cv.toDataURL(); }
{ const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=pets]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'pets'; b.title = T('pt_btn', { k: SB.keyLabel(SB.key('pets')) }); b.innerHTML = '<img class="ico" src="' + btnIcon() + '" style="image-rendering:pixelated;height:1.7em;width:auto" alt=""><i>' + SB.keyLabel(SB.key('pets')) + '</i>'; const q = mb.querySelector('[data-open=quest]'); if (q) mb.insertBefore(b, q); else mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error(e); } return r; }; }
})();
