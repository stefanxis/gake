/* SINBOUND combat: damage, statuses, projectiles, telegraphs, skills, loot, quests */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, TS = SB.TS;
const G = SB.G = SB.G || { state: 'title', c: null, p: null, map: null, ents: [], proj: [], tele: [], fx: [], parts: [], texts: [], loot: [], delayed: [], respawn: [], time: 0, hitstop: 0, slow: 0, shake: 0, cam: { x: 0, y: 0 }, W: 480, H: 270, run: null };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const toast = (m, c) => SB.UI && SB.UI.toast(m, c);
const logm = (m, c) => SB.UI && SB.UI.log(m, c);
SB.cap = cap;
const C = SB.Combat = {};
const stat = (k, n) => { if (G.c) G.c.stats[k] = (G.c.stats[k] || 0) + (n || 1); };
SB.stat = stat;

/* ---------- queries ---------- */
C.foes = function (a) { // living opposing actors
  const out = [];
  for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit) continue; out.push(e); }
  return out;
};
C.nearestFoe = function (a, rng) {
  let best = null, bd = rng || 1e9;
  for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || e.kind === 'dummy' && a.kind !== 'player') continue; const d = Math.hypot(e.x - a.x, e.y - a.y); if (d < bd) { bd = d; best = e; } }
  return best;
};
const inCone = (o, e, ang, arc, reach) => {
  const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy);
  if (d > reach + e.r) return false;
  if (arc >= 359 || d < e.r) return true;
  return Math.abs(U.angDiff(ang, Math.atan2(dy, dx))) <= (arc * Math.PI / 360) + Math.atan2(e.r, Math.max(d, 1));
};
C.inCone = inCone;

/* ---------- effects ---------- */
C.text = function (x, y, txt, col, big) { if (!SB.settings.dmgNums && !big) return; if (G.texts.length > 60) G.texts.shift(); G.texts.push({ x: x + SB.rnd(-5, 5), y: y - 8, txt, col: col || '#fff', t: 0.9, max: 0.9, big: !!big }); };
C.burst = function (x, y, col, n, spd, life, kind) { SB.FX.spawn(x, y, col, n, spd, life, kind); };
C.fxArc = (x, y, ang, r, arc, col, t) => G.fx.push({ k: 'arc', x, y, ang, r, arc, col, t: t || 0.18, max: t || 0.18 });
C.fxRing = (x, y, r, col, t) => G.fx.push({ k: 'ring', x, y, r, col, t: t || 0.3, max: t || 0.3 });
C.fxLine = (x1, y1, x2, y2, col, t) => G.fx.push({ k: 'line', x: x1, y: y1, x2, y2, col, t: t || 0.15, max: t || 0.15 });
C.shake = n => { if (SB.settings.shake) G.shake = Math.max(G.shake, n); };
C.stop = n => { if (SB.settings.hitstop) G.hitstop = Math.max(G.hitstop, n); };
C.delay = (t, fn) => G.delayed.push({ t, fn });

/* ---------- statuses ---------- */
C.applyStatus = function (t, type, src, dmg) {
  if (t.dead || t.nostatus) return;
  const boss = t.kind === 'boss', pl = t.kind === 'player', s = t.status;
  if (type === 'burn') s.burn = { t: 3, dps: Math.max(1, dmg * 0.22), src, acc: 0 };
  else if (type === 'freeze') {
    if (t.frzImm > 0) { s.slow = { t: 2, p: 0.4 }; return; }
    if (boss || pl) s.slow = { t: pl ? 1.5 : 2.5, p: 0.5 }; else { s.freeze = { t: 1.4 }; t.frzImm = 5; }
  } else if (type === 'shock') { s.shock = { t: 2.5 }; if (!boss && !(t.stun > 0)) t.stun = pl ? 0.25 : 0.55; }
  else if (type === 'poison') { const p = s.poison || { t: 0, dps: 0, src, acc: 0, n: 0 }; p.n = Math.min(5, p.n + 1); p.t = 5; p.dps = Math.max(p.dps, dmg * 0.1) ; s.poison = p; }
  else if (type === 'curse') s.curse = { t: 8 };
  else if (type === 'slow') s.slow = { t: 2.5, p: 0.45 };
  else if (type === 'bleed') s.bleed = { t: 4, dps: Math.max(1, dmg * 0.28), src, acc: 0 };
  else if (type === 'root') { if (t.kind === 'boss') s.slow = { t: 1.6, p: 0.6 }; else s.slow = { t: 2.2, p: 0.97, root: true }; }
  else if (type === 'mark') s.mark = { t: 8, amp: 0.3 };
};
C.updateStatus = function (e, dt) {
  const s = e.status; if (e.frzImm > 0) e.frzImm -= dt; if (e.stun > 0) e.stun -= dt;
  for (const k of ['burn', 'poison', 'bleed']) {
    const x = s[k]; if (!x) continue; x.t -= dt; x.acc += dt * x.dps * (k === 'poison' ? x.n : 1);
    if (x.acc >= 1 && !e.dead) { const d = Math.floor(x.acc); x.acc -= d; if (e.kind === 'dummy') { C.dummyLog(e, d); } else { e.hp -= d; if (e.kind !== 'enemy' && e.kind !== 'boss') e.flash = 0.05; C.text(e.x, e.y - e.r - 2, String(d), k === 'burn' ? D.ELE_COLOR.fire : k === 'bleed' ? '#d8334a' : D.ELE_COLOR.poison); if (e.hp <= 0) C.die(e, x.src || null, {}); } }
    if (x.t <= 0) delete s[k];
  }
  for (const k of ['freeze', 'shock', 'curse', 'slow', 'mark']) if (s[k]) { s[k].t -= dt; if (s[k].t <= 0) delete s[k]; }
};
C.speedMul = e => { let m = 1; const s = e.status; if (s.slow) m *= 1 - s.slow.p; if (e.broken > 0) m *= 0; return m; };
C.canAct = e => !(e.status.freeze || e.stun > 0 || e.stagger > 0 || e.dead);

C.dummyLog = function (e, d) { e.log.push({ t: G.time, d }); e.total += d; };

/* ---------- damage ---------- */
function sinMult(att, tgt) {
  const sin = G.c.sin; let m = 1;
  if (sin === 'pride' && (tgt.elite || tgt.kind === 'boss')) m *= 1.22;
  if (sin === 'wrath') m *= 1 + (1 - att.hp / att.st.maxHp) * 0.45;
  if (sin === 'envy' && att.envy && att.envy.id === tgt.id0) m *= 1 + Math.min(0.3, att.envy.n * 0.02);
  return m;
}
C.heal = function (e, n) { if (e.dead) return; n = Math.min(n, e.maxHp - e.hp); if (n <= 0) return; e.hp += n; if (e.kind === 'player' || e.kind === 'merc') C.text(e.x, e.y - 8, '+' + Math.round(n), '#6f6'); };

C.hit = function (att, tgt, o) {
  if (tgt.dead || tgt.nohit) return 0;
  if (C.skPre && C.skPre(att, tgt, o)) return 0;
  if (tgt.iframes > 0) {
    if (tgt.kind === 'player' && !o.dot && tgt.dodgeAge < 0.14 && !tgt.perfDone) {
      tgt.perfDone = true; tgt.perf = 3; G.slow = 0.7; tgt.dodgeCd = 0; tgt.mp = Math.min(tgt.st.maxMp, tgt.mp + 8);
      C.text(tgt.x, tgt.y - 14, SB.t('perfect'), '#9ff', true); stat('perfects'); SB.FX.perfectDodge(tgt.x, tgt.y);
    }
    return 0;
  }
  const ast = att.st, tst = tgt.st;
  if (tgt.kind === 'player' && !o.noEva && Math.random() * 100 < (tst.dodge || 0)) { C.text(tgt.x, tgt.y - 10, SB.t('miss'), '#aaa'); return 0; }
  let pow = o.mag ? ast.M : ast.P; if (o.hyb) pow = Math.max(ast.P, ast.M) * 0.9;
  let d = pow * o.mul * (0.93 + Math.random() * 0.14) * (o.bm || 1);
  d *= 1 + (ast.allDmg || 0) / 100;
  const ele = o.ele || 'phys';
  if (ele !== 'phys' && ele !== 'poison') d *= 1 + (ast['dmg' + cap(ele)] || 0) / 100;
  if (att.perf > 0) d *= 1.25;
  if (att.kind === 'player') d *= sinMult(att, tgt);
  if (att.status && att.status.curse) d *= 0.75;
  if (tgt.status.curse) d *= 1.15;
  if (tgt.status.shock && ele !== 'phys') d *= 1.1;
  let crit = false;
  if (!o.noCrit && (o.forceCrit || Math.random() * 100 < (ast.crit || 0))) { crit = true; d *= (ast.critDmg || 150) / 100; }
  const def = (o.mag ? tst.mdef : tst.def) || 0;
  d *= 1 - def / (def + 80 + (ast.lv || 1) * 10);
  let rs = (ele === 'phys' || ele === 'poison') ? 0 : Math.min(75, tst['res' + cap(ele)] || 0); d *= 1 - rs / 100;
  if (tgt.weak && tgt.weak.includes(ele)) d *= 1.25;
  let reaction = null;
  const ts = tgt.status;
  if (ele === 'ice' && ts.burn) { d *= 1.4; delete ts.burn; reaction = 'melt'; }
  else if (ele === 'phys' && ts.freeze) { d *= 1.5; delete ts.freeze; reaction = 'shatter'; }
  else if (ele === 'fire' && ts.poison) { d *= 1.3; delete ts.poison; reaction = 'toxic'; }
  else if (ele === 'lightning' && ts.burn) { delete ts.burn; reaction = 'overload'; }
  if (tgt.guardOn && !tgt.act && !o.dot) { const a = Math.atan2(att.y - tgt.y, att.x - tgt.x); if (Math.abs(U.angDiff(tgt.face, a)) < 1.1) { d *= 0.4; C.text(tgt.x, tgt.y - tgt.r - 6, SB.t('guard'), '#aaa'); C.burst(tgt.x, tgt.y, '#ccc', 4, 40); } }
  if (tgt.broken > 0) d *= 1.25;
  if (C.skMul) d *= C.skMul(att, tgt, o);
  if (tgt.kind === 'player' && tst.fx && tst.fx.has('warding')) d *= 0.92;
  if (tgt.kind === 'player' && tst.fx && tst.fx.has('bulwark')) d *= 0.88;
  d = Math.max(1, Math.round(d));
  if (SB.GM) SB.GM.onHit(att, tgt, d, o, crit, ele); // GM hit log
  if (tgt.barrier > 0) { const ab = Math.min(tgt.barrier, d); tgt.barrier -= ab; d -= ab; C.burst(tgt.x, tgt.y, '#7af', 3, 40); if (d <= 0) return 0; }
  const isPl = att.kind === 'player';
  if (tgt.kind === 'dummy') C.dummyLog(tgt, d); else tgt.hp -= d;
  if (tgt.kind !== 'enemy' && tgt.kind !== 'boss') tgt.flash = 0.1; // no white hit-flash on monsters/bosses
  tgt.lastHit = G.time;
  if (tgt.kind === 'player') { G.recall = 0; tgt.lastHurt = G.time; C.shake(2.5); if (SB.settings.flash) G.flashT = 0.18; if (o.stag) { tgt.stagger = 0.35; tgt.act = null; } }
  const tc = tgt.kind === 'player' || tgt.kind === 'merc' ? '#ff6b6b' : crit ? '#ffd23f' : (D.ELE_COLOR[ele] || '#fff');
  C.text(tgt.x, tgt.y - tgt.r - 2, (crit ? '' : '') + String(d), tc, crit);
  if (C.skPost) C.skPost(att, tgt, o, d);
  if (reaction) { C.text(tgt.x, tgt.y - tgt.r - 12, SB.t('re_' + reaction), '#ffb86b', true); if (isPl) stat('reactions'); C.burst(tgt.x, tgt.y, '#ffb86b', 10, 70);
    if (reaction === 'overload') C.aoe(att, tgt.x, tgt.y, 30, { mul: o.mul * 0.6, ele: 'lightning', mag: true, noReact: true }, tgt); }
  if (!o.quiet) SB.FX.onHit(att, tgt, ele, crit, reaction, d, o && o.sk);
  if (isPl && !o.tick) { C.stop(crit ? 0.06 : 0.03); C.shake(crit ? 2 : 1); }
  if (o.stun && tgt.kind !== 'player') { if (tgt.kind === 'boss') { tgt.poise -= 40 * o.stun; } else { tgt.stun = Math.max(tgt.stun || 0, o.stun); tgt.act = null; } }
  if (o.kb && !tgt.noKb && tgt.kind !== 'boss') { const f = tgt.kind === 'boss' ? 0.08 : (tgt.poiseMax ? Math.max(0.3, 1 - tgt.poiseMax / 400) : 1); const src = o.from || att; const a = Math.atan2(tgt.y - src.y, tgt.x - src.x); tgt.kx += Math.cos(a) * o.kb * 6 * f; tgt.ky += Math.sin(a) * o.kb * 6 * f; }
  if (tgt.poiseMax && tgt.kind !== 'player') {
    tgt.poise -= (d * 0.6 + 8) * (o.poise || 1) * (o.stag ? 3 : 1);
    if (tgt.poise <= 0) {
      tgt.poise = tgt.poiseMax;
      if (tgt.kind === 'boss') { if (SB.bossBreak) SB.bossBreak(tgt); /* never interrupted, but a Break opens a short damage window (boss_mech.js) */ }
      else { tgt.stagger = 0.55; tgt.act = null; }
    } else if (o.stag && tgt.kind !== 'boss') { tgt.stagger = Math.max(tgt.stagger, 0.4); tgt.act = null; }
  }
  if (att.st.leech > 0 && att.hp) C.heal(att, d * att.st.leech / 100);
  if (o.heal && att.hp) C.heal(att, d * o.heal);
  if (att.kind === 'enemy' && att.elite && att.elite.includes('vampiric')) C.heal(att, d * 0.5);
  if (isPl && att.st.fx.has('burnHit') && o.basic && Math.random() < 0.1) C.applyStatus(tgt, 'burn', att, d);
  if (isPl && o.basic) { const F = att.st.fx; for (const x of C.FX_STATUS) if (F.has(x[0]) && Math.random() < 0.1) C.applyStatus(tgt, x[1], att, d); if (F.has('vampiric')) C.heal(att, d * 0.03); }
  let stn = o.status, sc = o.sc;
  if (!stn && att.kind !== 'player' && att.def) { const m = { fire: ['burn', 0.3], ice: ['slow', 0.4], lightning: ['shock', 0.2], poison: ['poison', 0.55] }[att.def.ele]; if (m && !o.dot) { stn = m[0]; sc = m[1]; } }
  if (stn && (sc === undefined || Math.random() < sc)) C.applyStatus(tgt, stn, att, d);
  if (tgt.kind === 'merc' && tgt.hp > 0 && tgt.type === 'tank') tgt.taunt = 3;
  if (tgt.hp <= 0 && tgt.kind !== 'dummy') C.die(tgt, att, o);
  if (att.kind === 'player' && o.basic && att.st.fx.has('echo') && !o.echo && Math.random() < 0.08) C.delay(0.15, () => { if (!tgt.dead) C.hit(att, tgt, Object.assign({}, o, { echo: true })); });
  return d;
};

C.aoe = function (att, x, y, r, o, skip) {
  let n = 0;
  for (const e of G.ents) { if (e.dead || e.team === att.team || e.nohit || e === skip) continue; if (Math.hypot(e.x - x, e.y - y) <= r + e.r) { C.hit(att, e, o); n++; } }
  return n;
};

/* ---------- death & rewards ---------- */
C.die = function (e, att, o) {
  if (e.dead) return; e.dead = true; e.hp = 0; e.fadeMax = e.fade = e.kind === 'boss' ? 2.4 : e.kind === 'enemy' ? 0.9 : 0.5; e.act = null;
  if (e.kind === 'enemy' || e.kind === 'boss') C.killEnemy(e, att, o || {});
  else if (e.kind === 'merc') { G.c.merc.down = true; toast(SB.t('merc_down'), '#f88'); }
  else if (e.kind === 'player') SB.Game.playerDied(att);
  else if (e.kind === 'bot') SB.Game.arenaEnd(true);
};
C.gold = function (n, x, y) {
  const c = G.c, st = G.p.st; let g = Math.round(n * (1 + (st.gold || 0) / 100));
  if (st.fx.has('greedy')) g = Math.round(g * 1.2);
  c.gold += g; stat('goldEarned', g);
  if (x != null) { C.text(x, y - 6, '+' + g + 'g', '#ffd23f'); }
  return g;
};
C.xp = function (n) {
  const c = G.c; n = Math.round(n * (1 + (G.p.st.xp || 0) / 100));
  const ups = SB.addXp(c, n);
  if (ups) { SB.Game.recalc(); G.p.hp = G.p.maxHp; G.p.mp = G.p.st.maxMp; C.text(G.p.x, G.p.y - 16, SB.t('levelup'), '#ffd23f', true); toast(SB.t('levelup') + ' ' + c.lv, '#ffd23f'); SB.FX.levelUp(G.p.x, G.p.y); SB.Game.persist(); if (SB.UI) SB.UI.refresh(); }
};
C.killEnemy = function (e, att, o) {
  const c = G.c, p = G.p, d = e.def, boss = e.kind === 'boss';
  const diff = D.DIFFS[(G.run && G.run.diff) || 0];
  stat('kills'); if (G.run && G.run.zone === 'dungeon') G.run.kills++;
  const id = boss ? e.bid : e.id0;
  c.codex.mon[id] = (c.codex.mon[id] || 0) + 1;
  const wt = p.st.wprof; if (wt) { c.stats['wk_' + wt] = (c.stats['wk_' + wt] || 0) + 1; c.mastery[wt] = Math.min(10, Math.floor(Math.sqrt((c.stats['wk_' + wt]) / 8))); }
  let xp = (d.xp || 0) * (1 + 0.3 * (e.lv - 1)) * (e.elite ? 4 : 1) * D.xpMul(e.lv); /* xpMul = 1 up to Lv30 */
  xp *= D.lvXpMul(p.st.lv, e.lv); /* level-difference bonus / penalty (original 0.5x rule kept verbatim when both levels <= 30) */
  if (G.c.lv >= D.MAX_LV) xp *= 0.6;
  C.xp(xp);
  SB.FX.onKill(e, boss);
  // sin / item effects
  const sin = c.sin;
  if (sin === 'gluttony') { C.heal(p, p.maxHp * 0.03); p.mp = Math.min(p.st.maxMp, p.mp + p.st.maxMp * 0.05); }
  if (sin === 'envy') { p.envy = p.envy && p.envy.id === id ? { id, n: p.envy.n + 1 } : { id, n: 1 }; }
  if (p.st.fx.has('lifeKill')) C.heal(p, p.maxHp * 0.03);
  if (p.st.fx.has('manaKill')) p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.03);
  if (o && o.healKill && att === p) C.heal(p, p.maxHp * o.healKill);
  if (e.elite && e.elite.includes('explosive')) { C.fxRing(e.x, e.y, 30, '#fa3', 0.35); if (Math.hypot(p.x - e.x, p.y - e.y) < 32 + p.r) C.hit(e, p, { mul: 1.5, ele: 'fire', mag: true }); }
  // gold & loot
  let g = R.i(d.gold ? d.gold[0] : 5, d.gold ? d.gold[1] : 9) * (1 + 0.15 * (e.lv - 1)) * (e.elite ? 3 : 1);
  if (boss) g = 200 + e.lv * 30;
  if (o && o.goldKill) g *= 3;
  C.gold(g, e.x, e.y);
  C.dropLoot(e, boss, diff);
  SB.Q.onKill(e, boss);
  if (boss) SB.Game.bossDown(e);
  if (e.spawnIdx != null && G.map.id !== 'dungeon' && G.map.id !== 'world') G.respawn.push({ t: 30, idx: e.spawnIdx });
  if (SB.UI) SB.UI.dirty = true;
};

/* ---------- loot ---------- */
function groundItem(x, y, it) {
  const a = Math.random() * 6.28, s = SB.rnd(20, 50);
  G.loot.push({ x, y, it, age: 0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, z: 0 });
}
C.dropItem = (x, y, it) => groundItem(x, y, it);
C.FX_STATUS = [['freezeHit', 'freeze'], ['shockHit', 'shock'], ['poisonHit', 'poison'], ['bleedHit', 'bleed']];
C.dropLoot = function (e, boss, diff) {
  const p = G.p, st = p.st, c = G.c;
  const dropB = 1 + (st.drop || 0) / 100;
  const ilvl = Math.max(1, e.lv + (boss ? 2 : 0) + (e.lv > 30 ? R.i(-2, 1) : 0)); /* drop level window: monster level +-2 beyond Lv30 */
  const rb = { bonus: diff.rar + (e.elite ? 0.6 : 0) + (boss ? 1 : 0), min: boss ? 4 : e.elite ? 2 : 1, drop: st.drop };
  let n = 0;
  if (boss) n = 3; else if (e.elite) n = R.i(1, 2) + (R.chance(0.5) ? 1 : 0); else if (R.chance(0.2 * dropB)) n = 1;
  for (let i = 0; i < n; i++) {
    const it = SB.genItem(ilvl, rb);
    if (it.rar < SB.settings.lootMin) { C.gold(SB.itemValue(it) * 0.5); continue; }
    groundItem(e.x, e.y, it);
  }
  if (R.chance(0.045 * dropB)) groundItem(e.x, e.y, SB.cons(e.lv > 30 ? R.pick([D.potionFor(e.lv, 'hp'), D.potionFor(e.lv, 'hp'), D.potionFor(e.lv, 'mp'), D.potionFor(Math.max(1, e.lv - 40), 'hp')]) : R.pick(['hp_s', 'hp_s', 'mp_s', 'hp_m']), 1));
  if (!boss && R.chance(0.004 * dropB)) groundItem(e.x, e.y, SB.cons('scroll', 1));
  const mats = e.def.mats || {};
  for (const m in mats) if (R.chance(mats[m] * dropB * (e.elite ? 2 : 1))) groundItem(e.x, e.y, SB.mat(m, 1 + (e.elite ? 1 : 0)));
  { const dm = SB.monsterMats ? SB.monsterMats(boss ? e.bid : e.id0, e.lv) : []; for (const m of dm) if (R.chance(m.p * dropB * (boss ? 5 : e.elite ? 2 : 1))) groundItem(e.x, e.y, SB.mat(m.id, 1 + (boss ? R.i(1, 3) : e.elite ? 1 : 0))); }
  if (SB.rollUnique && R.chance((boss ? 0.3 : e.elite ? 0.015 : 0.0012) * dropB)) { const u = SB.rollUnique(e.lv + (boss ? 3 : 0)); if (u) groundItem(e.x, e.y, u); }
  if (boss) {
    const b = D.BOSSES[e.bid];
    for (const m in b.mats) groundItem(e.x, e.y, SB.mat(m, R.i(b.mats[m][0], b.mats[m][1])));
    c.pity.boss++;
    if (R.chance(0.35) || c.pity.boss >= 3) { c.pity.boss = 0; groundItem(e.x, e.y, (b.uniques.length && SB.bossUnique ? SB.bossUnique(b, ilvl) : b.uniques.length ? SB.genUnique(R.pick(b.uniques), ilvl) : SB.genItem(ilvl, { min: 6, bonus: 2 }))); }
    if (e.lv >= 20 || diff.rar > 0) { if (R.chance(0.5 + diff.rar * 0.2)) groundItem(e.x, e.y, SB.cons('steak', 1)); }
  }
};
C.pickup = function (l) {
  const c = G.c, it = l.it;
  if (!SB.addItem(c, it)) return false;
  if (it.kind === 'gear') {
    const key = it.uniq || it.base; c.codex.item[key] = Math.max(c.codex.item[key] || 0, it.rar);
    if (it.rar >= 5) stat('legendary'); if (it.rar >= 7) stat('divine');
    toast(SB.itemName(it), SB.rarCol(it));
  } else toast('+' + (it.qty || 1) + ' ' + SB.itemName(it), '#ddd');
  SB.Q.check(); if (SB.UI) SB.UI.dirty = true;
  return true;
};

/* ---------- projectiles & telegraphs ---------- */
C.shoot = function (att, x, y, ang, o, pr) {
  pr = pr || {};
  G.proj.push({ x, y, vx: Math.cos(ang) * (pr.speed || 150), vy: Math.sin(ang) * (pr.speed || 150), r: pr.r || 3, life: pr.life || 1.2, team: att.team, own: att, o, pierce: pr.pierce || 0, hit: new Set(), explode: pr.explode || 0, col: pr.col || '#fff', kind: pr.kind || 'orb', ang }); if (pr.ext) Object.assign(G.proj[G.proj.length - 1], pr.ext); return G.proj[G.proj.length - 1];
};
C.tele = function (own, shape, x, y, r, t, o, extra) {
  G.tele.push(Object.assign({ shape, x, y, r, t, dur: t, own, team: own.team, o, arc: 90, ang: 0, ticks: 1, gap: 0.3, ok: true }, extra || {}));
};
function resolveTele(tl) {
  const hurt = tl.own.team === 0 ? 1 : 0;
  const own = tl.own;
  if (tl.shape === 'circle') C.fxRing(tl.x, tl.y, tl.r, tl.own.team === 0 ? '#fff' : '#f84', 0.25);
  else if (tl.shape === 'cone') C.fxArc(tl.x, tl.y, tl.ang, tl.r, tl.arc, '#f84', 0.2);
  else C.fxLine(tl.x, tl.y, tl.x + Math.cos(tl.ang) * tl.r, tl.y + Math.sin(tl.ang) * tl.r, '#f84', 0.2);
  for (const e of G.ents) {
    if (e.dead || e.team === own.team || e.nohit) continue;
    let ok = false;
    if (tl.shape === 'circle') ok = Math.hypot(e.x - tl.x, e.y - tl.y) <= tl.r + e.r;
    else if (tl.shape === 'cone') ok = inCone({ x: tl.x, y: tl.y }, e, tl.ang, tl.arc, tl.r);
    else { const ax = Math.cos(tl.ang), ay = Math.sin(tl.ang); const px = e.x - tl.x, py = e.y - tl.y; const along = U.clamp(px * ax + py * ay, 0, tl.r); ok = Math.hypot(px - ax * along, py - ay * along) <= (tl.w || 8) + e.r; }
    if (ok && !tl.noHit) C.hit(own, e, tl.o);
  }
  C.shake(tl.own.team === 1 && tl.r > 30 ? 3 : 1);
  if (tl.onDone) tl.onDone();
}
C.updateProj = function (dt) {
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const p = G.proj[i]; p.life -= dt;
    const steps = 2;
    let dead = p.life <= 0;
    if (p.upd && !dead) p.upd(p, dt);
    for (let s = 0; s < steps && !dead; s++) {
      p.x += p.vx * dt / steps; p.y += p.vy * dt / steps;
      if (SB.solidAt(G.map, p.x, p.y)) { if (p.bounce > 0 && C.projBounce(p, dt / steps)) { p.bounce--; p.hit.clear(); } else { dead = true; break; } }
      for (const e of G.ents) {
        if (e.dead || e.team === p.team || e.nohit || p.hit.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= e.r + p.r) {
          p.hit.add(e);
          if (p.explode) { dead = true; break; }
          C.hit(p.own, e, p.o);
          if (p.after && p.after(p, e)) { dead = true; break; }
          if (p.pierce-- <= 0) { dead = true; break; }
        }
      }
    }
    if (dead) {
      if (p.onEnd) { try { p.onEnd(p); } catch (er) { console.error(er); } }
      if (p.explode) { C.fxRing(p.x, p.y, p.explode, D.ELE_COLOR[p.o.ele] || '#fa5', 0.3); SB.FX.explode(p); C.aoe(p.own, p.x, p.y, p.explode, p.o); C.shake(1.5); }
      G.proj.splice(i, 1);
    }
  }
};
C.projBounce = function (p, dt) { // reflect off the wall that was hit (axis test), returns false when stuck in a corner
  const ox = p.x - p.vx * dt, oy = p.y - p.vy * dt; let hx = SB.solidAt(G.map, p.x, oy), hy = SB.solidAt(G.map, ox, p.y);
  if (!hx && !hy) { p.vx = -p.vx; p.vy = -p.vy; } else { if (hx) p.vx = -p.vx; if (hy) p.vy = -p.vy; }
  p.x = ox; p.y = oy; p.ang = Math.atan2(p.vy, p.vx); return !SB.solidAt(G.map, p.x + p.vx * dt, p.y + p.vy * dt) || (p.vx = -p.vx, p.vy = -p.vy, p.ang = Math.atan2(p.vy, p.vx), true);
};
C.updateTele = function (dt) {
  for (let i = G.tele.length - 1; i >= 0; i--) {
    const tl = G.tele[i];
    if (tl.follow && tl.own.dead) { G.tele.splice(i, 1); continue; }
    if (tl.own.dead && tl.own.team === 1) { G.tele.splice(i, 1); continue; }
    if (tl.cancelOnStagger && !(tl.own.act)) { G.tele.splice(i, 1); continue; }
    tl.t -= dt;
    if (tl.t <= 0) { resolveTele(tl); if (--tl.ticks > 0) { tl.t = tl.gap; tl.silent = true; } else G.tele.splice(i, 1); }
  }
};

/* ---------- skills ---------- */
C.ADDK = new Set(['n', 'pierce', 'hits', 'bounce', 'ticks', 'cnt']);
C.skillParams = function (def, lv) {
  const q = Object.assign({}, def);
  if (lv >= 3 && def.mod) for (const k in def.mod) { if (C.ADDK.has(k)) q[k] = (q[k] || 0) + def.mod[k]; else if (typeof q[k] === 'number') q[k] *= def.mod[k]; }
  q.rank = lv; q.pw = 1 + 0.1 * (lv - 1);
  q.mulL = q.mul ? q.mul * (1 + 0.15 * (lv - 1)) : 0;
  return q;
};
C.skillCd = function (a, def, lv) { return def.cd * (1 - 0.04 * (lv - 1)) * (1 - (a.st.cdr || 0) / 100); };
C.execSkill = function (a, id, lv, ang, tx, ty) {
  const def = D.SKILLS[id], q = C.skillParams(def, lv);
  const mag = !!def.mag, bm = a.kind === 'player' ? SB.Game.consumeBonus(a) : 1;
  const o = { mul: q.mulL, ele: def.ele || 'phys', mag, hyb: !def.cls && !def.mag, status: def.status, sc: def.sc, stun: def.stun, kb: def.kb || 0, stag: def.stag, heal: def.heal, healKill: def.healKill, goldKill: def.goldKill, bm, sk: id };
  if (def.status === 'curse') o.mul = q.mulL;
  const col = D.ELE_COLOR[o.ele] || '#fff';
  switch (q.kind) {
    case 'arc': {
      C.fxArc(a.x, a.y, ang, q.r, q.arc, col, 0.22); SB.FX.cast(a, id, q, ang);
      for (const e of G.ents) if (!e.dead && e.team !== a.team && !e.nohit && inCone(a, e, ang, q.arc, q.r)) C.hit(a, e, o);
      a.kx += Math.cos(ang) * 40; a.ky += Math.sin(ang) * 40; break;
    }
    case 'nova': {
      C.fxRing(a.x, a.y, q.r, col, 0.35); SB.FX.cast(a, id, q, ang);
      C.aoe(a, a.x, a.y, q.r, o); C.shake(2); break;
    }
    case 'proj': {
      const n = q.n || 1, sp = (q.spread || 0) * Math.PI / 180, ext = C.projExt ? C.projExt(a, q, o, id) : null;
      for (let i = 0; i < n; i++) {
        const an = n === 1 ? ang : ang - sp / 2 + sp * i / (n - 1);
        C.shoot(a, a.x + Math.cos(an) * 6, a.y + Math.sin(an) * 6, an, o, { speed: q.speed, pierce: q.pierce || 0, explode: q.explode || 0, col, kind: a.cls === 'archer' || def.cls === 'archer' ? 'arrow' : 'orb', life: 1.1, ext });
      }
      SB.FX.cast(a, id, q, ang);
      break;
    }
    case 'dash': {
      a.dash = { t: 0.2, vx: Math.cos(ang) * q.dist / 0.2, vy: Math.sin(ang) * q.dist / 0.2, o, hit: new Set(), r: 14 };
      if (q.inv) a.iframes = Math.max(a.iframes, 0.22); SB.FX.cast(a, id, q, ang); break;
    }
    case 'ground': {
      let gx, gy;
      if (def.self) { gx = a.x; gy = a.y; } else { const dd = Math.min(Math.hypot(tx - a.x, ty - a.y), q.rng || 100); gx = a.x + Math.cos(ang) * dd; gy = a.y + Math.sin(ang) * dd; }
      C.tele(a, 'circle', gx, gy, q.r, q.delay, o, { ticks: q.ticks || 1, gap: q.gap || 0.3, trap: def.trap, col }); SB.FX.cast(a, id, q, ang, { gx, gy });
      break;
    }
    case 'chain': {
      let cur = null, bd = 1e9; const used = new Set();
      for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit) continue; const dd = Math.hypot(e.x - tx, e.y - ty); const dd2 = Math.hypot(e.x - a.x, e.y - a.y); if (dd < 70 && dd2 < 150 && dd < bd) { bd = dd; cur = e; } }
      if (!cur) { C.fxLine(a.x, a.y, a.x + Math.cos(ang) * 60, a.y + Math.sin(ang) * 60, col, 0.15); break; }
      let from = a, n = q.n; const pts = [{ x: a.x, y: a.y }];
      while (cur && n-- > 0) {
        used.add(cur); pts.push({ x: cur.x, y: cur.y }); C.hit(a, cur, o);
        from = cur; let nx = null, nd = q.range;
        for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || used.has(e)) continue; const dd = Math.hypot(e.x - from.x, e.y - from.y); if (dd < nd) { nd = dd; nx = e; } }
        cur = nx;
      }
      SB.FX.cast(a, id, q, ang, { pts });
      break;
    }
    case 'buff': {
      if (a.kind === 'player') { const bf = {}; for (const k in q.buff) bf[k] = q.buff[k] * q.pw; SB.Game.addTBuff(id, bf, q.dur); } C.fxRing(a.x, a.y, 22, '#ffd23f', 0.5); SB.FX.cast(a, id, q, ang); break;
    }
    default: { const f = C.SKX && C.SKX[q.kind]; if (f) f(a, id, q, o, ang, tx, ty, def); }
  }
};

/* ---------- skill runtime: executors for the 60 class skills + 6 ultimates (kinds registered in C.SKX) ----------
   Persistent things (zones, channels, summons, traps, waves, orbs) live in G.sk, which is dropped when the map changes or the player dies.
   Every list entry has an owner `a`; entries whose owner is dead are removed. All damage goes through C.hit / C.aoe so sin modifiers, crits,
   leech, resistances, reactions and kill credit apply. Visuals are requested through V(name, ...) (skillfx2.js), never required. */
const X = C.SKX = {};
const PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, hyp = Math.hypot;
const V = (n, ...a) => { const F = SB.FX && SB.FX.V; if (!F || !F[n]) return; try { F[n](...a); } catch (er) { if (SB.dbgFx) console.error('V.' + n, er); } };
const SKS = () => { let s = G.sk; if (!s || s.map !== G.map) { if (s) C.skReset(); s = G.sk = { map: G.map, tl: [], zones: [], chans: [], mins: [], traps: [], waves: [], orbs: [], balls: [], booms: [], fuses: [], taunted: [], flagged: new Set() }; } return s; };
C.skReset = function () { const s = G.sk; if (s) for (const a of s.flagged) { if (a.sk && a.sk.bar) a.barrier = 0; a.sk = null; } G.sk = null; };
C.botOk = def => !!def && D.BOT_KINDS.includes(def.kind) && def.bot !== false;
const flag = a => { const s = SKS(); if (!a.sk) a.sk = {}; s.flagged.add(a); return a.sk; };
const at = (t, own, fn) => { SKS().tl.push({ t, own, fn }); };
const free = (x, y) => !(SB.solidAt(G.map, x - 4, y - 4) || SB.solidAt(G.map, x + 4, y - 4) || SB.solidAt(G.map, x - 4, y + 4) || SB.solidAt(G.map, x + 4, y + 4));
const freeDest = (a, ang, dist) => { let x = a.x, y = a.y; for (let d = 4; d <= dist; d += 4) { const nx = a.x + cos(ang) * d, ny = a.y + sin(ang) * d; if (!free(nx, ny)) break; x = nx; y = ny; } return { x, y }; };
const foesNear = (a, x, y, r) => { const out = []; for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit) continue; if (hyp(e.x - x, e.y - y) <= r + e.r) out.push(e); } return out; };
const nearestFoe = (a, x, y, rng, excl) => { let best = null, bd = rng; for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || (excl && excl.has && excl.has(e))) continue; const d = hyp(e.x - x, e.y - y) - e.r; if (d < bd) { bd = d; best = e; } } return best; };
const lockAct = (a, d) => { if (a.act) a.act.dur = Math.max(a.act.dur, a.act.t + d); };
const chanOk = (a, id) => !a.dead && C.canAct(a) && !!a.act && (a.kind !== 'player' || (a.act.type === 'skill' && a.act.id === id));
const O = (o, x) => Object.assign({}, o, x);
const ground = (a, ang, tx, ty, rng) => { const dd = Math.min(hyp(tx - a.x, ty - a.y), rng), x = a.x + cos(ang) * dd, y = a.y + sin(ang) * dd; return free(x, y) ? { x, y } : freeDest(a, ang, dd); };
const segDist = (px, py, x1, y1, x2, y2) => { const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l2)); return hyp(px - x1 - dx * t, py - y1 - dy * t); };
const scaleBuff = (b, k) => { const o = {}; for (const x in b) o[x] = b[x] * k; return o; };
const taunt = (e, by, t) => { if (e.kind === 'boss') return; const s = SKS(); if (!e.taunted) { s.taunted.push(e); } e.taunted = { by, t }; };

/* ----- hit pipeline hooks (called from C.hit) ----- */
C.skPre = function (att, tgt, o) { // returns true to negate the hit (riposte)
  const f = tgt.sk; if (!f || !f.counter || o.dot || o.thorn || !att || att.team === tgt.team) return false;
  const c = f.counter; f.counter = null; tgt.iframes = Math.max(tgt.iframes || 0, 0.35); tgt.stagger = 0; tgt.act = tgt.act && tgt.act.type === 'skill' ? tgt.act : null;
  const ang = Math.atan2(att.y - tgt.y, att.x - tgt.x); tgt.face = ang;
  C.text(tgt.x, tgt.y - tgt.r - 6, SB.t('parry') === 'parry' ? 'PARRY' : SB.t('parry'), '#ffe9a8', true);
  V('counter', tgt, att, c.q, ang);
  const oo = O(c.o, { from: tgt, tick: false, noCounter: true });
  at(0.08, tgt, () => { for (const e of C.foes(tgt)) if (inCone(tgt, e, ang, c.q.arc, c.q.r)) C.hit(tgt, e, oo); if (att.hp && !att.dead && hyp(att.x - tgt.x, att.y - tgt.y) > c.q.r + att.r) C.hit(tgt, att, oo); C.shake(3); });
  return true;
};
C.skMul = function (att, tgt, o) {
  let m = 1;
  const f = tgt.sk;
  if (f && f.guard && att) { const a = Math.atan2(att.y - tgt.y, att.x - tgt.x); const front = Math.abs(U.angDiff(tgt.face || 0, a)) < 1.25; m *= 1 - f.guard.red * (front ? 1 : 0.3); }
  if (tgt.status && tgt.status.mark) m *= 1 + tgt.status.mark.amp;
  if (att && att.sk && att.sk.stealth && !o.dot) m *= 1 + att.sk.stealth.bonus;
  return m;
};
C.skPost = function (att, tgt, o, d) {
  const f = tgt.sk;
  if (f && f.guard && tgt.kind === 'player') tgt.stagger = 0;
  if (f && f.thorns && att && att.team !== tgt.team && !o.thorn && !o.dot && att.hp && !att.dead) { const n = d * f.thorns.refl; C.raw(tgt, att, n, '#9be07a'); V('thornHit', tgt, att); }
  if (att && att.sk && att.sk.stealth && !o.dot && !o.tick) { att.sk.stealth = null; V('unstealth', att); }
};
C.raw = function (src, tgt, n, col) {
  n = Math.max(1, Math.round(n)); if (tgt.dead || tgt.nohit) return;
  if (tgt.kind === 'dummy') C.dummyLog(tgt, n); else tgt.hp -= n; if (tgt.kind !== 'enemy' && tgt.kind !== 'boss') tgt.flash = 0.1; C.text(tgt.x, tgt.y - tgt.r - 2, String(n), col || '#fff');
  if (tgt.hp <= 0 && tgt.kind !== 'dummy') C.die(tgt, src, {});
};

/* ----- projectile extras: homing, ricochet, bomb-arrow fuse, poison cloud ----- */
C.projExt = function (a, q, o, id) {
  const e = {}; const s = SKS();
  if (q.homing) { e.life = 1.7; e.upd = (p, dt) => { const t = nearestFoe({ team: p.team }, p.x, p.y, 110, p.hit); if (!t) return; const sp = hyp(p.vx, p.vy), want = Math.atan2(t.y - p.y, t.x - p.x), cur = Math.atan2(p.vy, p.vx), da = U.angDiff(cur, want), step = Math.max(-q.homing * dt, Math.min(q.homing * dt, da)); p.ang = cur + step; p.vx = cos(p.ang) * sp; p.vy = sin(p.ang) * sp; }; }
  if (q.bounce) { e.life = 1.9; e.bounce = q.bounce; e.after = (p, t) => { if (p.bounce <= 0) return false; const nx = nearestFoe({ team: p.team }, t.x, t.y, 130, p.hit); if (!nx || nx === t) return false; p.bounce--; const sp = hyp(p.vx, p.vy), an = Math.atan2(nx.y - p.y, nx.x - p.x); p.ang = an; p.vx = cos(an) * sp; p.vy = sin(an) * sp; V('ricochetJump', p, nx); return false; }; }
  if (q.stick) {
    e.explode = 0; e.o = O(o, { mul: o.mul * 0.2 });
    e.after = (p, t) => { s.fuses.push({ a, tgt: t, x: t.x, y: t.y, t: q.stick, dur: q.stick, r: q.explode, o: O(o, { from: null, stag: 1, kb: 40 }), id }); V('fuse', t, q.stick); return true; };
  }
  if (q.cloud) e.onEnd = p => { s.zones.push({ k: 'cloud', a, x: p.x, y: p.y, r: q.cloud, t: 0, dur: q.clouddur, tick: 0.5, acc: 0, o: O(o, { mul: o.mul * 0.35, quiet: true, tick: true, status: 'poison', sc: 0.7, sk: null }), id }); V('cloud', p.x, p.y, q.cloud); };
  return e;
};

/* ----- executors ----- */
X.thrust = (a, id, q, o, ang) => {
  const len = q.len, w = q.w, ax = cos(ang), ay = sin(ang);
  for (const e of C.foes(a)) { const px = e.x - a.x, py = e.y - a.y, al = px * ax + py * ay; if (al < -4 || al > len + e.r) continue; if (Math.abs(-px * ay + py * ax) <= w + e.r) C.hit(a, e, o); }
  a.kx += ax * 70; a.ky += ay * 70; SB.FX.cast(a, id, q, ang, { len });
};
X.spin = (a, id, q, o, ang) => {
  const n = q.hits, s = SKS(); const ch = { k: 'spin', id, a, t: 0, dur: n * q.gap, r: q.r, n }; s.chans.push(ch); lockAct(a, n * q.gap + 0.05);
  for (let i = 0; i < n; i++) at(i * q.gap, a, () => { for (const e of foesNear(a, a.x, a.y, q.r)) C.hit(a, e, O(o, { from: a, tick: i < n - 1, quiet: false })); V('spinTick', a, q, i); C.shake(1); });
  SB.FX.cast(a, id, q, ang);
};
X.xslash = (a, id, q, o, ang) => {
  for (let i = 0; i < 2; i++) at(i * 0.12, a, () => { const an = ang + (i ? 0.5 : -0.5); for (const e of C.foes(a)) if (inCone(a, e, an, q.arc, q.r)) C.hit(a, e, O(o, { from: a })); a.kx += cos(an) * 25; a.ky += sin(an) * 25; });
  SB.FX.cast(a, id, q, ang);
};
X.leap = (a, id, q, o, ang, tx, ty) => {
  let dd = Math.min(hyp(tx - a.x, ty - a.y), q.dist); if (!(dd > 24)) dd = Math.min(q.dist, 36); const dst = freeDest(a, ang, dd), T = 0.3;
  a.dash = { t: T, vx: (dst.x - a.x) / T, vy: (dst.y - a.y) / T, o: null, hit: new Set(), r: 0 }; a.iframes = Math.max(a.iframes || 0, T + 0.05); a.leapT = T;
  SB.FX.cast(a, id, q, ang, { dx: dst.x - a.x, dy: dst.y - a.y, T });
  at(T, a, () => { C.aoe(a, a.x, a.y, q.r, O(o, { from: a })); C.shake(3); V('land', a, q); });
};
X.boomerang = (a, id, q, o, ang) => {
  SKS().booms.push({ a, x: a.x + cos(ang) * 6, y: a.y + sin(ang) * 6, ang, speed: q.speed, range: q.range, d: 0, back: false, r: q.pr, hit: new Set(), o: O(o, { from: a, tick: true }), t: 0, id });
  SB.FX.cast(a, id, q, ang);
};
X.counter = (a, id, q, o, ang) => { flag(a).counter = { t: q.dur, q, o: O(o, { mul: q.mulL, kb: q.kb, stag: 1 }), id }; SB.FX.cast(a, id, q, ang); };
X.flurry = (a, id, q, o, ang, tx, ty) => {
  const n = q.hits; let t = nearestFoe(a, tx, ty, 70) ; if (!t || hyp(t.x - a.x, t.y - a.y) > q.rng) t = nearestFoe(a, a.x, a.y, q.rng);
  const T = n * q.gap + 0.1; a.iframes = Math.max(a.iframes || 0, T + 0.1); lockAct(a, T);
  if (!t) { const d = freeDest(a, ang, 40); a.dash = { t: 0.15, vx: (d.x - a.x) / 0.15, vy: (d.y - a.y) / 0.15, o: null, hit: new Set(), r: 0 }; SB.FX.cast(a, id, q, ang, { none: true }); return; }
  SB.FX.cast(a, id, q, ang, { tgt: t });
  for (let i = 0; i < n; i++) at(i * q.gap + 0.04, a, () => {
    if (!t || t.dead) t = nearestFoe(a, a.x, a.y, 90); if (!t) return;
    const an = i % 2 ? PI * 0.75 : -PI * 0.25, bx = t.x + cos(an + i) * (t.r + 8), by = t.y + sin(an + i) * (t.r + 8);
    V('flurryStep', a, bx, by, i); if (free(bx, by)) { a.x = bx; a.y = by; } a.face = Math.atan2(t.y - a.y, t.x - a.x);
    C.hit(a, t, O(o, { kb: i === n - 1 ? 50 : 0, from: a, tick: i < n - 1, quiet: i < n - 1 && i % 2 === 1 })); V('flurryHit', a, t, i);
  });
};
X.bladedance = (a, id, q, o, ang) => {
  const n = q.hits, T = n * q.gap + 0.5; a.iframes = Math.max(a.iframes || 0, T + 0.4); lockAct(a, T + 0.2); const ox = a.x, oy = a.y;
  V('ult', a, id, q); SB.FX.cast(a, id, q, ang);
  for (let i = 0; i < n; i++) at(0.35 + i * q.gap, a, () => {
    const list = foesNear(a, ox, oy, q.rng).sort((x, y) => hyp(x.x - ox, x.y - oy) - hyp(y.x - ox, y.y - oy)).slice(0, 8); if (!list.length) return;
    const t = list[i % list.length], an = i * 2.4, bx = t.x + cos(an) * (t.r + 9), by = t.y + sin(an) * (t.r + 9);
    V('flurryStep', a, bx, by, i, true); if (free(bx, by)) { a.x = bx; a.y = by; } a.face = Math.atan2(t.y - a.y, t.x - a.x);
    C.hit(a, t, O(o, { from: a, tick: true, quiet: i % 2 === 1 })); V('flurryHit', a, t, i, true);
  });
  at(0.35 + n * q.gap + 0.1, a, () => { C.aoe(a, a.x, a.y, q.fr, O(o, { mul: q.fmul * q.mulL / q.mul, stag: 1, kb: 70, from: a })); C.shake(7); C.stop(0.12); V('cutsFinale', a, q); });
};
X.guard = (a, id, q, o, ang) => { flag(a).guard = { t: q.dur, red: Math.min(0.85, q.red + 0.03 * (q.rank - 1)) }; SB.FX.cast(a, id, q, ang); };
X.taunt = (a, id, q, o, ang) => {
  for (const e of foesNear(a, a.x, a.y, q.r)) { C.hit(a, e, O(o, { from: a })); taunt(e, a, q.dur); }
  if (a.kind === 'player') SB.Game.addTBuff(id, { def: q.defb * q.pw }, q.dur); SB.FX.cast(a, id, q, ang);
};
X.heal = (a, id, q, o, ang) => { SKS().chans.push({ k: 'hot', id, a, t: 0, dur: q.dur, acc: 0, pct: Math.min(0.9, q.pct * q.pw) }); SB.FX.cast(a, id, q, ang); };
X.wave = (a, id, q, o, ang) => { SKS().waves.push({ k: 'wave', id, a, x: a.x + cos(ang) * 8, y: a.y + sin(ang) * 8, ang, speed: q.speed, len: q.len, d: 0, w: q.w, hit: new Set(), o: O(o, { from: a }), t: 0 }); SB.FX.cast(a, id, q, ang); };
X.thorns = (a, id, q, o, ang) => { flag(a).thorns = { t: q.dur, refl: Math.min(1.2, q.refl * q.pw) }; SB.FX.cast(a, id, q, ang); };
X.banner = (a, id, q, o, ang) => { const s = SKS(), z = { k: 'banner', a, x: a.x, y: a.y, r: q.r, t: 0, dur: q.dur, tick: 0.4, acc: 0, buff: scaleBuff(q.buff, q.pw), id }; s.zones.push(z); SB.FX.cast(a, id, q, ang); };
X.rings = (a, id, q, o, ang) => {
  const rs = q.radii.map(r => r * q.rs);
  rs.forEach((r, i) => at(i * q.gap, a, () => { for (const e of foesNear(a, a.x, a.y, r)) C.hit(a, e, O(o, { from: a })); C.shake(2 + i); V('ringPulse', a, r, i, q); }));
  SB.FX.cast(a, id, q, ang, { radii: rs });
};
X.avatar = (a, id, q, o, ang) => {
  V('ult', a, id, q); SB.FX.cast(a, id, q, ang);
  flag(a).avatar = { t: q.dur }; if (a.kind === 'player') SB.Game.addTBuff(id, scaleBuff(q.buff, q.pw), q.dur);
  at(0.15, a, () => { C.aoe(a, a.x, a.y, q.nr, O(o, { mul: q.nmul * q.mulL / q.mul, stag: 1, kb: 90, from: a })); C.shake(7); C.stop(0.1); });
  for (let t = q.pulse; t < q.dur; t += q.pulse) at(t, a, () => { if (!(a.sk && a.sk.avatar)) return; C.aoe(a, a.x, a.y, q.r, O(o, { stag: 1, kb: 50, from: a })); C.shake(3); V('ringPulse', a, q.r, 0, q, true); });
};
X.volley = (a, id, q, o, ang) => {
  const n = q.n; lockAct(a, n * q.gap + 0.12); SB.FX.cast(a, id, q, ang);
  for (let i = 0; i < n; i++) at(0.06 + i * q.gap, a, () => { if (!chanOk(a, id)) return; const base = a.kind === 'player' ? a.aim : ang, an = base + (Math.random() - 0.5) * q.spread * PI / 180; C.shoot(a, a.x + cos(an) * 6, a.y + sin(an) * 6, an, O(o, { tick: true }), { speed: q.speed, pierce: 0, col: '#ffe9a0', kind: 'arrow', life: 0.85 }); V('shot', a, an, id); });
};
X.mark = (a, id, q, o, ang, tx, ty) => {
  let t = nearestFoe(a, tx, ty, 60); if (!t || hyp(t.x - a.x, t.y - a.y) > q.rng) t = nearestFoe(a, a.x, a.y, q.rng);
  if (t) { t.status.mark = { t: q.dur, amp: Math.min(0.9, q.amp * q.pw) }; C.text(t.x, t.y - t.r - 8, '◎', '#ff4d4d', true); }
  SB.FX.cast(a, id, q, ang, { tgt: t });
};
X.snipe = (a, id, q, o, ang) => {
  const ax = cos(ang), ay = sin(ang); let reach = q.len; for (let d = 6; d <= q.len; d += 4) if (SB.solidAt(G.map, a.x + ax * d, a.y + ay * d)) { reach = d; break; }
  const hits = []; for (const e of C.foes(a)) { const px = e.x - a.x, py = e.y - a.y, al = px * ax + py * ay; if (al < 0 || al > reach + e.r) continue; if (Math.abs(-px * ay + py * ax) <= q.w + e.r) hits.push({ e, al }); }
  hits.sort((m, n) => m.al - n.al); const cnt = Math.min(hits.length, (q.pierce | 0) + 1);
  for (let i = 0; i < cnt; i++) C.hit(a, hits[i].e, O(o, { forceCrit: true, from: a }));
  const end = cnt && cnt >= (q.pierce | 0) + 1 ? hits[cnt - 1].al : reach; a.kx -= ax * 30; a.ky -= ay * 30; C.shake(2);
  SB.FX.cast(a, id, q, ang, { len: end, hits: hits.slice(0, cnt).map(h => h.e) });
};
X.sunpiercer = (a, id, q, o, ang) => {
  const ax = cos(ang), ay = sin(ang); let reach = q.len; for (let d = 6; d <= q.len; d += 4) if (SB.solidAt(G.map, a.x + ax * d, a.y + ay * d)) { reach = d; break; }
  for (const e of C.foes(a)) { const px = e.x - a.x, py = e.y - a.y, al = px * ax + py * ay; if (al < -4 || al > reach + e.r) continue; if (Math.abs(-px * ay + py * ax) <= q.w + e.r) C.hit(a, e, O(o, { from: a, stag: 1, kb: 40 })); }
  const ex = a.x + ax * reach, ey = a.y + ay * reach;
  at(0.12, a, () => { C.aoe(a, ex, ey, q.er, O(o, { mul: q.emul * q.mulL / q.mul, stag: 1, kb: 60, from: { x: ex, y: ey } })); C.shake(8); C.stop(0.1); });
  V('ult', a, id, q); SB.FX.cast(a, id, q, ang, { len: reach, ex, ey });
};
X.trap = (a, id, q, o, ang, tx, ty) => {
  const g = ground(a, ang, tx, ty, q.rng), s = SKS(); const mine = s.traps.filter(t => t.a === a); if (mine.length >= 3) { const old = mine[0]; s.traps.splice(s.traps.indexOf(old), 1); }
  s.traps.push({ a, id, fx: q.fx, x: g.x, y: g.y, tr: q.tr, t: 0, arm: 0.6, life: q.life, q, o: O(o, { from: null }) }); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y });
};
X.summon = (a, id, q, o, ang, tx, ty) => {
  const s = SKS(), ty_ = q.type, mine = s.mins.filter(m => m.a === a && m.type === ty_);
  const add = (m) => { const base = { a, id, type: ty_, t: 0, dur: q.dur, cd: 0.3, r: 5, face: ang, o: O(o, { from: null, tick: false }), q, dead: false, hp: 1 }; s.mins.push(Object.assign(base, m)); return base; };
  if (ty_ === 'wolf') { const cnt = Math.min(3, Math.max(1, q.n | 0)); for (const m of mine.slice(0, Math.max(0, mine.length + cnt - 3))) { m.dead = true; s.mins.splice(s.mins.indexOf(m), 1); } for (let i = 0; i < cnt; i++) { const an = ang + (i - (cnt - 1) / 2) * 1.1, p = freeDest(a, an, 14); add({ x: p.x, y: p.y, o: O(o, { kb: 12, tick: false }) }); } }
  else if (ty_ === 'turret') { for (const m of mine.slice(0, Math.max(0, mine.length + 1 - 2))) { m.dead = true; s.mins.splice(s.mins.indexOf(m), 1); } const p = ground(a, ang, tx, ty, 40); add({ x: p.x, y: p.y, r: 6 }); }
  else if (ty_ === 'decoy') { for (const m of mine) { m.dead = true; s.mins.splice(s.mins.indexOf(m), 1); } const p = ground(a, ang, tx, ty, 90); add({ x: p.x, y: p.y, r: 6 }); }
  else if (ty_ === 'clone') { for (const m of mine) { m.dead = true; s.mins.splice(s.mins.indexOf(m), 1); } const cnt = Math.min(4, Math.max(1, q.n | 0)); for (let i = 0; i < cnt; i++) { const sd = i % 2 ? 1 : -1, off = (18 + 6 * (i >> 1)) * sd; add({ x: a.x, y: a.y, offx: off, offy: 6 - (i >> 1) * 8, o: O(o, { mag: true, tick: false }) }); } for (const e of foesNear(a, a.x, a.y, 110)) taunt(e, s.mins[s.mins.length - 1], 1.2); }
  SB.FX.cast(a, id, q, ang, { gx: a.x, gy: a.y });
};
X.vanish = (a, id, q, o, ang) => {
  const ox = a.x, oy = a.y, dst = freeDest(a, ang + PI, q.dist), T = 0.2;
  a.dash = { t: T, vx: (dst.x - ox) / T, vy: (dst.y - oy) / T, o: null, hit: new Set(), r: 0 }; a.iframes = Math.max(a.iframes || 0, 0.35);
  flag(a).stealth = { t: q.dur, bonus: Math.min(1.2, q.bonus * q.pw) };
  SKS().zones.push({ k: 'smoke', a, x: ox, y: oy, r: 30, t: 0, dur: 2.2, tick: 0.4, acc: 0, o: O(o, { mul: 0, status: 'slow', quiet: true, tick: true, sk: null }), id });
  SB.FX.cast(a, id, q, ang, { ox, oy });
};
X.wall = (a, id, q, o, ang, tx, ty) => {
  const g = ground(a, ang, tx, ty, q.rng), px = -sin(ang), py = cos(ang), h = q.len / 2;
  SKS().zones.push({ k: 'wall', a, x: g.x, y: g.y, x1: g.x - px * h, y1: g.y - py * h, x2: g.x + px * h, y2: g.y + py * h, hw: q.hw, r: h, t: 0, dur: q.dur, tick: q.tick, acc: 0, o: O(o, { quiet: true, tick: true, sk: null }), id });
  SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y, len: q.len, nx: px, ny: py });
};
X.orbit = (a, id, q, o, ang) => {
  const s = SKS(); for (let i = s.orbs.length - 1; i >= 0; i--) if (s.orbs[i].a === a) s.orbs.splice(i, 1);
  s.orbs.push({ a, id, n: Math.min(7, q.n | 0), t: 0, dur: q.dur, orr: q.orr, ang: 0, o: O(o, { tick: true, from: a }), cds: new Map() }); SB.FX.cast(a, id, q, ang);
};
X.cone = (a, id, q, o, ang) => { SKS().chans.push({ k: 'cone', id, a, t: 0, dur: q.dur, tick: q.tick, acc: q.tick, r: q.r, arc: q.arc, ang, o: O(o, { tick: true, quiet: true, sk: null, kb: 0 }) }); lockAct(a, q.dur + 0.05); SB.FX.cast(a, id, q, ang); };
X.beam = (a, id, q, o, ang) => { SKS().chans.push({ k: 'beam', id, a, t: 0, dur: q.dur, tick: q.tick, acc: q.tick, len: q.len, ang, ex: a.x, ey: a.y, o: O(o, { tick: true, quiet: true, sk: null }) }); lockAct(a, q.dur + 0.05); SB.FX.cast(a, id, q, ang); };
X.ball = (a, id, q, o, ang) => { SKS().balls.push({ a, id, x: a.x + cos(ang) * 8, y: a.y + sin(ang) * 8, vx: cos(ang) * q.speed, vy: sin(ang) * q.speed, t: 0, life: q.life, tick: q.tick, acc: 0.1, r: q.r, jumps: q.jumps, o: O(o, { tick: true, quiet: true, sk: null }) }); SB.FX.cast(a, id, q, ang); };
X.storm = (a, id, q, o, ang, tx, ty) => { const g = ground(a, ang, tx, ty, q.rng); SKS().zones.push({ k: 'storm', a, x: g.x, y: g.y, r: q.r, t: 0, dur: q.dur, tick: q.tick, acc: 0.2, o: O(o, { sk: null }), id }); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y }); };
X.detonate = (a, id, q, o, ang, tx, ty) => {
  const g = ground(a, ang, tx, ty, q.rng), pts = [], KS = ['burn', 'shock', 'poison', 'bleed', 'freeze', 'curse', 'mark'];
  for (const e of foesNear(a, g.x, g.y, q.r)) { let c = 0; for (const k of KS) if (e.status[k]) c++; const oo = O(o, { mul: o.mul * (1 + q.per * c), noReact: true, from: { x: g.x, y: g.y }, kb: 20 }); for (const k of ['burn', 'shock', 'poison', 'bleed', 'freeze']) delete e.status[k]; pts.push({ x: e.x, y: e.y, c }); C.hit(a, e, oo); if (c) C.aoe(a, e.x, e.y, 24, O(oo, { mul: oo.mul * 0.35 }), e); }
  C.shake(3); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y, pts });
};
X.swarm = (a, id, q, o, ang, tx, ty) => {
  const g = ground(a, ang, tx, ty, q.rng), n = q.n; V('ult', a, id, q); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y });
  for (let i = 0; i < n; i++) at(0.5 + i * q.span / n, a, () => { const an = Math.random() * TAU, d = Math.sqrt(Math.random()) * q.area; let px = g.x + cos(an) * d, py = g.y + sin(an) * d; const near = G.ents.filter(e => !e.dead && e.team !== a.team && !e.nohit && Math.hypot(e.x - g.x, e.y - g.y) < q.area + 20); if (near.length && Math.random() < 0.65) { const e = near[(Math.random() * near.length) | 0]; px = e.x + (Math.random() - 0.5) * 12; py = e.y + (Math.random() - 0.5) * 12; } if (!free(px, py)) { px = g.x; py = g.y; } C.tele(a, 'circle', px, py, q.r, q.delay, O(o, { sk: 'meteor_swarm_hit' }), { col: '#ff8a3d' }); V('meteorFall', a, px, py, q.r, q.delay); });
};
X.spikes = (a, id, q, o, ang) => {
  const n = q.n; for (let i = 0; i < n; i++) { const d = 14 + i * q.sp, x = a.x + cos(ang) * d, y = a.y + sin(ang) * d; at(0.05 + i * q.gap, a, () => { if (!free(x, y)) return; for (const e of foesNear(a, x, y, 13)) C.hit(a, e, O(o, { from: a, kb: q.kb })); V('spike', x, y, i, ang); }); }
  SB.FX.cast(a, id, q, ang, { n, sp: q.sp });
};
X.blink = (a, id, q, o, ang, tx, ty) => {
  const dd = Math.min(hyp(tx - a.x, ty - a.y), q.dist), dst = freeDest(a, ang, dd), ox = a.x, oy = a.y;
  C.aoe(a, ox, oy, q.r, O(o, { from: a })); a.x = dst.x; a.y = dst.y; a.kx = a.ky = 0; a.iframes = Math.max(a.iframes || 0, 0.25);
  SKS().zones.push({ k: 'frostpatch', a, x: ox, y: oy, r: q.r * 0.8, t: 0, dur: 2.5, tick: 0.5, acc: 0, o: O(o, { mul: 0, status: 'slow', quiet: true, tick: true, sk: null }), id });
  SB.FX.cast(a, id, q, ang, { ox, oy, nx: dst.x, ny: dst.y });
};
X.barrier = (a, id, q, o, ang) => {
  const amt = a.maxHp * Math.min(0.9, q.pct * q.pw); a.barrier = (a.barrier || 0) + amt; const f = flag(a); f.bar = { t: q.dur, max: amt, r: q.r, o: O(o, { stag: 1, kb: 60, from: a }) }; SB.FX.cast(a, id, q, ang);
};
X.gravity = (a, id, q, o, ang, tx, ty) => { const g = ground(a, ang, tx, ty, q.rng); SKS().zones.push({ k: 'grav', a, x: g.x, y: g.y, r: q.r, t: 0, dur: q.dur, pull: q.pull, tick: q.tick, acc: 0.05, o: O(o, { quiet: true, tick: true, sk: null }), end: O(o, { mul: q.emul * q.mulL / q.mul, stag: 1, kb: 30, from: { x: g.x, y: g.y } }), id }); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y }); };
X.siphon = (a, id, q, o, ang, tx, ty) => {
  let t = nearestFoe(a, tx, ty, 70); if (!t || hyp(t.x - a.x, t.y - a.y) > q.rng) t = nearestFoe(a, a.x, a.y, q.rng); if (!t) { SB.FX.cast(a, id, q, ang, {}); return; }
  SKS().chans.push({ k: 'siphon', id, a, tgt: t, t: 0, dur: q.dur, tick: q.tick, acc: 0, rng: q.rng * 1.35, mpt: q.mpt * q.pw, o: O(o, { tick: true, quiet: true, sk: null }) }); lockAct(a, q.dur + 0.05); SB.FX.cast(a, id, q, ang, { tgt: t });
};
X.prison = (a, id, q, o, ang, tx, ty) => {
  const g = ground(a, ang, tx, ty, q.rng), list = foesNear(a, g.x, g.y, q.area).sort((m, n) => hyp(m.x - g.x, m.y - g.y) - hyp(n.x - g.x, n.y - g.y)).slice(0, q.n | 0);
  for (const e of list) { if (e.kind === 'boss') e.status.slow = { t: q.dur, p: 0.6 }; else { e.status.freeze = { t: q.dur }; e.frzImm = Math.max(e.frzImm || 0, q.dur + 3); e.act = null; } }
  SKS().chans.push({ k: 'prison', id, a, list, t: 0, dur: q.dur, o: O(o, { ele: 'phys', from: a, sk: 'ice_prison_end' }) }); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y, list });
};
X.field = (a, id, q, o, ang, tx, ty) => { const g = ground(a, ang, tx, ty, q.rng); SKS().zones.push({ k: 'chrono', a, x: g.x, y: g.y, r: q.r, t: 0, dur: q.dur, tick: q.tick, acc: 0, slow: Math.min(0.85, q.slow), o: O(o, { quiet: true, tick: true, sk: null }), id }); SB.FX.cast(a, id, q, ang, { gx: g.x, gy: g.y }); };
X.aura = (a, id, q, o, ang) => { const s = SKS(); for (let i = s.zones.length - 1; i >= 0; i--) if (s.zones[i].k === 'aura' && s.zones[i].a === a) s.zones.splice(i, 1); s.zones.push({ k: 'aura', a, follow: a, x: a.x, y: a.y, r: q.r, t: 0, dur: q.dur, tick: q.tick, acc: 0, slow: q.slow, o: O(o, { quiet: true, tick: true, sk: null }), id }); SB.FX.cast(a, id, q, ang); };
X.abszero = (a, id, q, o, ang) => {
  V('ult', a, id, q); lockAct(a, 1.2); SB.FX.cast(a, id, q, ang); a.iframes = Math.max(a.iframes || 0, 0.6);
  at(0.05, a, () => { for (const e of foesNear(a, a.x, a.y, q.r)) { if (e.kind === 'boss') e.status.slow = { t: 3, p: 0.6 }; else { e.status.freeze = { t: 2.3 }; e.frzImm = 6; e.act = null; } } });
  for (let i = 0; i < q.pulses; i++) at(0.1 + i * q.gap, a, () => { C.aoe(a, a.x, a.y, q.r, O(o, { status: null, from: a, stag: 1 })); C.shake(3 + i); V('ringPulse', a, q.r, i, q); });
  at(0.1 + q.pulses * q.gap, a, () => { C.aoe(a, a.x, a.y, q.r, O(o, { ele: 'phys', mul: q.fmul * q.mulL / q.mul, status: null, from: a, stag: 1, kb: 40 })); C.shake(8); C.stop(0.1); V('shatterAll', a, q); });
};
X.stampede = (a, id, q, o, ang) => {
  const n = Math.min(9, q.n | 0); V('ult', a, id, q); SB.FX.cast(a, id, q, ang);
  for (let i = 0; i < n; i++) at(0.1 + i * 0.1, a, () => { const an = ang + (i - (n - 1) / 2) * 0.17; SKS().waves.push({ k: 'spirit', id, a, x: a.x + cos(an) * 8, y: a.y + sin(an) * 8, ang: an, speed: q.speed * (0.9 + 0.2 * Math.random()), len: q.len, d: 0, w: q.w, hit: new Set(), o: O(o, { from: a, stag: 1 }), t: 0, idx: i }); });
};

/* ----- per-frame update of everything above ----- */
const tickAcc = (z, dt, fn) => { z.acc += dt; let n = 0; while (z.acc >= z.tick && n++ < 4) { z.acc -= z.tick; fn(); } };
C.updateSk = function (dt) {
  const s = G.sk; if (!s) return; if (s.map !== G.map) { C.skReset(); return; }
  for (let i = s.tl.length - 1; i >= 0; i--) { const e = s.tl[i]; e.t -= dt; if (e.own && e.own.dead) { s.tl.splice(i, 1); continue; } if (e.t <= 0) { s.tl.splice(i, 1); try { e.fn(); } catch (er) { console.error(er); } } }
  for (let i = s.taunted.length - 1; i >= 0; i--) { const e = s.taunted[i]; if (!e.taunted || e.dead) { s.taunted.splice(i, 1); continue; } e.taunted.t -= dt; if (e.taunted.t <= 0 || e.taunted.by.dead) { e.taunted = null; s.taunted.splice(i, 1); } }
  for (const a of s.flagged) {
    const f = a.sk; if (!f || a.dead) { if (a.barrier && f && f.bar) a.barrier = 0; a.sk = null; s.flagged.delete(a); continue; }
    for (const k of ['guard', 'counter', 'thorns', 'stealth', 'avatar']) if (f[k]) { f[k].t -= dt; if (f[k].t <= 0) { f[k] = null; if (k === 'stealth') V('unstealth', a); } }
    if (f.bar) { f.bar.t -= dt; if (f.bar.t <= 0 || !(a.barrier > 0)) { const b = f.bar; f.bar = null; a.barrier = 0; C.aoe(a, a.x, a.y, b.r, b.o); C.shake(3); V('barrierBurst', a, b); } }
  }
  // channels
  for (let i = s.chans.length - 1; i >= 0; i--) {
    const c = s.chans[i], a = c.a; c.t += dt; if (a.dead || c.t >= c.dur) { if (c.k === 'prison' && !a.dead) prisonEnd(c); s.chans.splice(i, 1); continue; }
    if (c.k === 'hot') { c.acc += dt; while (c.acc >= 0.4) { c.acc -= 0.4; C.heal(a, a.maxHp * c.pct * 0.4 / c.dur); } }
    else if (c.k === 'cone') {
      if (!chanOk(a, c.id)) { s.chans.splice(i, 1); continue; } const an = a.kind === 'player' ? a.aim : c.ang; c.curAng = an; a.face = an;
      tickAcc(c, dt, () => { for (const e of C.foes(a)) if (inCone(a, e, an, c.arc, c.r)) { C.hit(a, e, c.o); if (Math.random() < 0.4) SB.FX.spawn(e.x, e.y, '#ff8a3d', 1, 40, 0.3, 'ember'); } });
    } else if (c.k === 'beam') {
      if (!chanOk(a, c.id)) { s.chans.splice(i, 1); continue; } const an = a.kind === 'player' ? a.aim : c.ang; c.curAng = an; a.face = an; const ax = cos(an), ay = sin(an);
      let reach = c.len; for (let d = 6; d <= c.len; d += 4) if (SB.solidAt(G.map, a.x + ax * d, a.y + ay * d)) { reach = d; break; }
      let best = null, bd = reach; for (const e of C.foes(a)) { const px = e.x - a.x, py = e.y - a.y, al = px * ax + py * ay; if (al < 0 || al > reach + e.r) continue; if (Math.abs(-px * ay + py * ax) <= 4 + e.r && al - e.r < bd) { bd = al - e.r; best = e; } }
      const end = best ? Math.max(4, bd + best.r * 0.5) : reach; c.ex = a.x + ax * end; c.ey = a.y + ay * end; c.hitT = best;
      tickAcc(c, dt, () => { if (best && !best.dead) C.hit(a, best, c.o); });
    } else if (c.k === 'siphon') {
      const t = c.tgt; if (!chanOk(a, c.id) || t.dead || hyp(t.x - a.x, t.y - a.y) > c.rng) { s.chans.splice(i, 1); continue; }
      tickAcc(c, dt, () => { C.hit(a, t, c.o); if (a.mp != null && a.st) a.mp = Math.min(a.st.maxMp, a.mp + c.mpt); V('siphonTick', a, t); });
    }
  }
  // zones
  for (let i = s.zones.length - 1; i >= 0; i--) {
    const z = s.zones[i], a = z.a; z.t += dt; if (a.dead || z.t >= z.dur) { if (z.k === 'grav' && !a.dead) { C.aoe(a, z.x, z.y, z.r * 0.7, z.end); C.shake(5); V('implode', z); } s.zones.splice(i, 1); continue; }
    if (z.follow) { z.x = z.follow.x; z.y = z.follow.y; }
    if (z.k === 'banner') { tickAcc(z, dt, () => { if (hyp(a.x - z.x, a.y - z.y) <= z.r && a.kind === 'player') SB.Game.addTBuff(z.id, z.buff, 0.9); }); }
    else if (z.k === 'wall') { tickAcc(z, dt, () => { for (const e of C.foes(a)) if (segDist(e.x, e.y, z.x1, z.y1, z.x2, z.y2) <= z.hw + e.r) C.hit(a, e, z.o); }); }
    else if (z.k === 'cloud' || z.k === 'firepool' || z.k === 'smoke' || z.k === 'frostpatch') { tickAcc(z, dt, () => { for (const e of foesNear(a, z.x, z.y, z.r)) { if (z.o.mul > 0) C.hit(a, e, z.o); else C.applyStatus(e, z.o.status, a, 1); } }); }
    else if (z.k === 'storm') { tickAcc(z, dt, () => { const list = foesNear(a, z.x, z.y, z.r); let px, py; if (list.length && Math.random() < 0.8) { const e = list[(Math.random() * list.length) | 0]; px = e.x; py = e.y; } else { const an = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r; px = z.x + cos(an) * d; py = z.y + sin(an) * d; } C.aoe(a, px, py, 15, z.o); V('strike', a, px, py, z); }); }
    else if (z.k === 'grav') {
      for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || e.kind === 'dummy') continue; const dx = z.x - e.x, dy = z.y - e.y, d = hyp(dx, dy); if (d > z.r * 1.25 || d < 3) continue; const f = e.kind === 'boss' ? 0 : 1, k = z.pull * 10 * f * dt / Math.max(8, d) * Math.min(1, d / 18 + 0.2); e.kx += dx * k; e.ky += dy * k; }
      tickAcc(z, dt, () => { for (const e of foesNear(a, z.x, z.y, z.r)) C.hit(a, e, z.o); });
    } else if (z.k === 'chrono') {
      for (const p of G.proj) if (p.team !== a.team && !p.chrono && hyp(p.x - z.x, p.y - z.y) <= z.r) { p.chrono = true; p.vx *= 0.3; p.vy *= 0.3; }
      tickAcc(z, dt, () => { for (const e of foesNear(a, z.x, z.y, z.r)) { if (e.kind !== 'dummy') e.status.slow = { t: 0.8, p: z.slow }; if (z.o.mul > 0) C.hit(a, e, z.o); } });
    } else if (z.k === 'aura') { tickAcc(z, dt, () => { for (const e of foesNear(a, z.x, z.y, z.r)) { if (e.kind !== 'dummy') e.status.slow = { t: 0.9, p: z.slow }; C.hit(a, e, z.o); } }); }
  }
  // orbs
  for (let i = s.orbs.length - 1; i >= 0; i--) {
    const b = s.orbs[i], a = b.a; b.t += dt; if (a.dead || b.t >= b.dur) { s.orbs.splice(i, 1); continue; } b.ang += dt * 3.4;
    b.pos = []; for (let k = 0; k < b.n; k++) { const an = b.ang + k * TAU / b.n, x = a.x + cos(an) * b.orr, y = a.y + sin(an) * b.orr * 0.85 - 2; b.pos.push({ x, y }); }
    for (const [e, t] of b.cds) { if (e.dead || t - dt <= 0) b.cds.delete(e); else b.cds.set(e, t - dt); }
    for (const p of b.pos) for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || b.cds.has(e)) continue; if (hyp(e.x - p.x, e.y - p.y) <= e.r + 6) { b.cds.set(e, 0.6); C.hit(a, e, b.o); } }
    for (const p of G.proj) if (p.team !== a.team && b.pos.some(q => hyp(p.x - q.x, p.y - q.y) < 8)) p.life = 0;
  }
  // balls
  for (let i = s.balls.length - 1; i >= 0; i--) {
    const b = s.balls[i], a = b.a; b.t += dt; if (a.dead || b.t >= b.life) { s.balls.splice(i, 1); V('ballEnd', b); continue; }
    const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; if (SB.solidAt(G.map, nx, ny)) { b.vx = -b.vx * 0.5; b.vy = -b.vy * 0.5; } else { b.x = nx; b.y = ny; }
    tickAcc(b, dt, () => { const used = new Set(); for (let k = 0; k < b.jumps; k++) { const e = nearestFoe(a, b.x, b.y, b.r, used); if (!e) break; used.add(e); C.hit(a, e, b.o); SB.FX.bolt(b.x, b.y, e.x, e.y, '#ffe94d', 0.15); } });
  }
  // boomerangs
  for (let i = s.booms.length - 1; i >= 0; i--) {
    const b = s.booms[i], a = b.a; b.t += dt; if (a.dead || b.t > 5) { s.booms.splice(i, 1); continue; }
    if (!b.back) { const st = b.speed * dt; const nx = b.x + cos(b.ang) * st, ny = b.y + sin(b.ang) * st; if (SB.solidAt(G.map, nx, ny)) { b.back = true; b.hit.clear(); } else { b.x = nx; b.y = ny; b.d += st; if (b.d >= b.range) { b.back = true; b.hit.clear(); } } }
    else { const dx = a.x - b.x, dy = a.y - b.y, d = hyp(dx, dy); if (d < 9) { s.booms.splice(i, 1); V('boomCatch', a); continue; } b.ang = Math.atan2(dy, dx); b.x += cos(b.ang) * b.speed * 1.15 * dt; b.y += sin(b.ang) * b.speed * 1.15 * dt; }
    for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || b.hit.has(e)) continue; if (hyp(e.x - b.x, e.y - b.y) <= e.r + b.r) { b.hit.add(e); C.hit(a, e, b.o); } }
  }
  // waves
  for (let i = s.waves.length - 1; i >= 0; i--) {
    const w = s.waves[i], a = w.a; w.t += dt; if (a.dead || w.d >= w.len) { s.waves.splice(i, 1); continue; }
    const st = w.speed * dt, nx = w.x + cos(w.ang) * st, ny = w.y + sin(w.ang) * st; if (SB.solidAt(G.map, nx, ny)) { s.waves.splice(i, 1); V('waveEnd', w); continue; } w.x = nx; w.y = ny; w.d += st;
    for (const e of G.ents) { if (e.dead || e.team === a.team || e.nohit || w.hit.has(e)) continue; if (hyp(e.x - w.x, e.y - w.y) <= e.r + w.w) { w.hit.add(e); C.hit(a, e, w.o); } }
  }
  // fuses (bomb arrows)
  for (let i = s.fuses.length - 1; i >= 0; i--) {
    const f = s.fuses[i]; f.t -= dt; if (f.a.dead) { s.fuses.splice(i, 1); continue; } if (f.tgt && !f.tgt.dead) { f.x = f.tgt.x; f.y = f.tgt.y; }
    if (f.t <= 0) { s.fuses.splice(i, 1); C.aoe(f.a, f.x, f.y, f.r, O(f.o, { from: { x: f.x, y: f.y } })); C.shake(3); V('bomb', f); }
  }
  // traps
  for (let i = s.traps.length - 1; i >= 0; i--) {
    const t = s.traps[i], a = t.a; t.t += dt; if (a.dead || t.t > t.life) { s.traps.splice(i, 1); continue; } if (t.t < t.arm) continue;
    let trig = null; for (const e of C.foes(a)) if (e.kind !== 'boss' || true) { if (hyp(e.x - t.x, e.y - t.y) <= t.tr + e.r) { trig = e; break; } }
    if (!trig) continue; s.traps.splice(i, 1); const q = t.q, o = t.o;
    if (t.fx === 'bear') { C.hit(a, trig, O(o, { stag: 1 })); C.applyStatus(trig, 'root', a, 1); if (trig.kind !== 'boss' && trig.status.slow) trig.status.slow.t = q.root; C.shake(2); }
    else if (t.fx === 'fire') { C.aoe(a, t.x, t.y, q.r * 0.8, O(o, { mul: o.mul * 1.4, from: { x: t.x, y: t.y }, kb: 20 })); s.zones.push({ k: 'firepool', a, x: t.x, y: t.y, r: q.r, t: 0, dur: q.dur, tick: q.tick, acc: 0, o: O(o, { quiet: true, tick: true, sk: null }), id: t.id }); C.shake(2); }
    else if (t.fx === 'freeze') { C.aoe(a, t.x, t.y, q.r, O(o, { from: { x: t.x, y: t.y } })); s.zones.push({ k: 'frostpatch', a, x: t.x, y: t.y, r: q.r, t: 0, dur: 3, tick: 0.5, acc: 0, o: O(o, { mul: 0, status: 'slow', quiet: true, tick: true, sk: null }), id: t.id }); C.shake(2); }
    V('trapTrigger', t);
  }
  // minions
  for (let i = s.mins.length - 1; i >= 0; i--) {
    const m = s.mins[i], a = m.a; m.t += dt; m.cd -= dt; if (m.bite > 0) m.bite -= dt;
    if (a.dead || m.t >= m.dur) { m.dead = true; s.mins.splice(i, 1); if (m.type === 'decoy' && !a.dead) { C.aoe(a, m.x, m.y, m.q.er, O(m.o, { mul: m.q.mulL, stag: 1, kb: 60, from: m })); C.shake(3); V('decoyBlast', m); } V('minGone', m); continue; }
    const mv = (tx, ty, sp) => { const dx = tx - m.x, dy = ty - m.y, d = hyp(dx, dy); if (d < 1) return; const k = Math.min(d, sp * dt) / d, nx = m.x + dx * k, ny = m.y + dy * k; if (free(nx, m.y)) m.x = nx; if (free(m.x, ny)) m.y = ny; m.face = Math.atan2(dy, dx); m.moving = 0.15; };
    if (m.moving > 0) m.moving -= dt;
    if (m.type === 'wolf') {
      let t = nearestFoe(a, m.x, m.y, 150); if (t && hyp(t.x - a.x, t.y - a.y) > 210) t = null;
      if (t) { const d = hyp(t.x - m.x, t.y - m.y); if (d > t.r + 8) mv(t.x, t.y, 112); else { m.face = Math.atan2(t.y - m.y, t.x - m.x); if (m.cd <= 0) { m.cd = m.q.rate; m.bite = 0.22; C.hit(a, t, m.o); V('bite', m, t); } } }
      else if (hyp(a.x - m.x, a.y - m.y) > 26) mv(a.x + (i % 2 ? 12 : -12), a.y + 6, 95);
    } else if (m.type === 'turret') {
      const t = nearestFoe(a, m.x, m.y, m.q.range); if (t) { m.face = Math.atan2(t.y - m.y, t.x - m.x); if (m.cd <= 0) { m.cd = m.q.rate; m.fire = 0.12; C.shoot(a, m.x + cos(m.face) * 7, m.y - 3 + sin(m.face) * 7, m.face, O(m.o, { tick: false }), { speed: 260, pierce: 0, col: '#d8c890', kind: 'arrow', life: 0.75 }); V('turretShot', m); } }
      if (m.fire > 0) m.fire -= dt;
    } else if (m.type === 'decoy') {
      if (m.cd <= 0) { m.cd = 0.5; for (const e of foesNear(a, m.x, m.y, m.q.taunt)) taunt(e, m, 0.9); }
    } else if (m.type === 'clone') {
      mv(a.x + m.offx, a.y + m.offy, 140); const t = nearestFoe(a, m.x, m.y, 150);
      if (t) { m.face = Math.atan2(t.y - m.y, t.x - m.x); if (m.cd <= 0) { m.cd = m.q.rate * (0.85 + Math.random() * 0.3); m.fire = 0.2; C.shoot(a, m.x, m.y - 2, m.face, m.o, { speed: 170, pierce: 0, col: '#ffe9a0', kind: 'orb', life: 0.9 }); } } else m.face = a.face || 0;
      if (m.fire > 0) m.fire -= dt;
    }
  }
};
function prisonEnd(c) {
  const a = c.a; V('prisonEnd', c);
  for (const e of c.list) { if (e.dead) continue; if (e.status.freeze) { C.hit(a, e, c.o); C.aoe(a, e.x, e.y, 22, O(c.o, { mul: c.o.mul * 0.4, noReact: true }), e); } else if (e.kind === 'boss') C.hit(a, e, O(c.o, { mul: c.o.mul * 0.6 })); else C.hit(a, e, O(c.o, { mul: c.o.mul * 0.5 })); }
}


/* ---------- quests ---------- */
const Q = SB.Q = {
  prog(qid) {
    const q = D.QUESTS[qid], a = G.c.q.active[qid]; if (!a) return 0; const o = q.obj;
    if (o.type === 'have') return SB.countOf(G.c, 'mat', o.mat);
    if (o.type === 'stat') return (G.c.stats[o.stat] || 0) - (o.rel ? (a.base || 0) : 0);
    return a.n || 0;
  },
  ready(qid) { const q = D.QUESTS[qid]; return G.c.q.active[qid] && Q.prog(qid) >= q.obj.n; },
  accept(qid) { const q = D.QUESTS[qid]; if (G.c.q.active[qid]) return; G.c.q.active[qid] = { n: 0, base: q.obj.stat ? (G.c.stats[q.obj.stat] || 0) : 0 }; toast(SB.t('quest_new') + ': ' + SB.n(q.name), '#ffd23f'); },
  onKill(e, boss) {
    for (const qid in G.c.q.active) {
      const q = D.QUESTS[qid]; if (!q) continue; const o = q.obj;
      if (o.type === 'kill' && (!o.zone || G.map.id === o.zone)) G.c.q.active[qid].n++;
      if (o.type === 'boss' && boss && e.bid === o.id) G.c.q.active[qid].n++;
    }
    const b = G.c.guild.bounties; if (b) for (const x of b) if (!x.done && x.mon === e.id0) x.n++;
    Q.check();
  },
  check() { for (const qid in G.c.q.active) { if (Q.ready(qid) && !G.c.q.active[qid].notified) { G.c.q.active[qid].notified = true; toast(SB.t('quest_ready') + ': ' + SB.n(D.QUESTS[qid].name), '#7f7'); } } },
  claim(qid) {
    const q = D.QUESTS[qid]; if (!Q.ready(qid)) return false; const c = G.c;
    if (q.obj.type === 'have') SB.takeOf(c, 'mat', q.obj.mat, q.obj.n);
    const r = q.rew; if (r.gold) C.gold(r.gold); if (r.xp) C.xp(r.xp);
    if (r.cons) for (const k in r.cons) SB.addItem(c, SB.cons(k, r.cons[k]));
    if (r.mats) for (const k in r.mats) SB.addItem(c, SB.mat(k, r.mats[k]));
    delete c.q.active[qid]; c.q.done[qid] = 1;
    if (q.daily) c.q.dailyKey = U.today(); if (q.weekly) c.q.weeklyKey = U.weekKey();
    if (q.next) Q.accept(q.next);
    toast(SB.t('quest_done') + ': ' + SB.n(q.name), '#7f7'); SB.Game.persist(); return true;
  },
  genBounties() {
    const g = G.c.guild; const today = U.today();
    if (g.bday === today && g.bounties) return;
    g.bday = today; g.bounties = [];
    let ids = Object.keys(D.ENEMIES).filter(k => D.ENEMY_LV && D.ENEMY_LV[k] && D.ENEMY_LV[k][0] <= G.c.lv + 3 && D.ENEMY_LV[k][1] >= G.c.lv - 6); if (ids.length < 3) ids = Object.keys(D.ENEMIES);
    for (let i = 0; i < 3; i++) { const mon = R.pick(ids), n = R.i(8, 16); g.bounties.push({ mon, n: 0, goal: n, gold: n * (10 + G.c.lv * 3), gx: n * 2, done: false }); }
  }
};

/* ---------- local ranking (cannot be verified; imported chars are excluded) ---------- */
SB.rankAdd = function (board, entry, asc) {
  if (G.c.imported || G.c.gm) return;
  const r = SB.ls.get('sb_rank', {}); r[board] = r[board] || [];
  entry.name = G.c.name; entry.cls = G.c.cls; entry.date = U.today();
  r[board].push(entry); r[board].sort((a, b) => asc ? a.v - b.v : b.v - a.v); r[board] = r[board].slice(0, 8);
  SB.ls.set('sb_rank', r);
};
})();
