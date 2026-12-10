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
    if (x.acc >= 1 && !e.dead) { const d = Math.floor(x.acc); x.acc -= d; if (e.kind === 'dummy') { C.dummyLog(e, d); } else { e.hp -= d; e.flash = 0.05; C.text(e.x, e.y - e.r - 2, String(d), k === 'burn' ? D.ELE_COLOR.fire : k === 'bleed' ? '#d8334a' : D.ELE_COLOR.poison); if (e.hp <= 0) C.die(e, x.src || null, {}); } }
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
  d = Math.max(1, Math.round(d));
  if (SB.GM) SB.GM.onHit(att, tgt, d, o, crit, ele); // GM hit log
  if (tgt.barrier > 0) { const ab = Math.min(tgt.barrier, d); tgt.barrier -= ab; d -= ab; C.burst(tgt.x, tgt.y, '#7af', 3, 40); if (d <= 0) return 0; }
  const isPl = att.kind === 'player';
  if (tgt.kind === 'dummy') C.dummyLog(tgt, d); else tgt.hp -= d;
  tgt.flash = 0.1; tgt.lastHit = G.time;
  if (tgt.kind === 'player') { G.recall = 0; tgt.lastHurt = G.time; C.shake(2.5); if (SB.settings.flash) G.flashT = 0.18; if (o.stag) { tgt.stagger = 0.35; tgt.act = null; } }
  const tc = tgt.kind === 'player' || tgt.kind === 'merc' ? '#ff6b6b' : crit ? '#ffd23f' : (D.ELE_COLOR[ele] || '#fff');
  C.text(tgt.x, tgt.y - tgt.r - 2, (crit ? '' : '') + String(d), tc, crit);
  if (C.skPost) C.skPost(att, tgt, o, d);
  if (reaction) { C.text(tgt.x, tgt.y - tgt.r - 12, SB.t('re_' + reaction), '#ffb86b', true); if (isPl) stat('reactions'); C.burst(tgt.x, tgt.y, '#ffb86b', 10, 70);
    if (reaction === 'overload') C.aoe(att, tgt.x, tgt.y, 30, { mul: o.mul * 0.6, ele: 'lightning', mag: true, noReact: true }, tgt); }
  SB.FX.onHit(att, tgt, ele, crit, reaction, d, o && o.sk);
  if (isPl) { C.stop(crit ? 0.06 : 0.03); C.shake(crit ? 2 : 1); }
  if (o.stun && tgt.kind !== 'player') { if (tgt.kind === 'boss') { tgt.poise -= 40 * o.stun; } else { tgt.stun = Math.max(tgt.stun || 0, o.stun); tgt.act = null; } }
  if (o.kb && !tgt.noKb) { const f = tgt.kind === 'boss' ? 0.08 : (tgt.poiseMax ? Math.max(0.3, 1 - tgt.poiseMax / 400) : 1); const src = o.from || att; const a = Math.atan2(tgt.y - src.y, tgt.x - src.x); tgt.kx += Math.cos(a) * o.kb * 6 * f; tgt.ky += Math.sin(a) * o.kb * 6 * f; }
  if (tgt.poiseMax && tgt.kind !== 'player') {
    tgt.poise -= (d * 0.6 + 8) * (o.poise || 1) * (o.stag ? 3 : 1);
    if (tgt.poise <= 0) {
      tgt.poise = tgt.poiseMax;
      if (tgt.kind === 'boss') { tgt.broken = 2.2; tgt.act = null; C.text(tgt.x, tgt.y - tgt.r - 16, SB.t('broken'), '#ffd23f', true); C.shake(4); }
      else { tgt.stagger = 0.55; tgt.act = null; }
    } else if (o.stag && tgt.kind !== 'boss') { tgt.stagger = Math.max(tgt.stagger, 0.4); tgt.act = null; }
  }
  if (att.st.leech > 0 && att.hp) C.heal(att, d * att.st.leech / 100);
  if (o.heal && att.hp) C.heal(att, d * o.heal);
  if (att.kind === 'enemy' && att.elite && att.elite.includes('vampiric')) C.heal(att, d * 0.5);
  if (isPl && att.st.fx.has('burnHit') && o.basic && Math.random() < 0.1) C.applyStatus(tgt, 'burn', att, d);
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
  else if (e.kind === 'player') SB.Game.playerDied();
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
  let xp = (d.xp || 0) * (1 + 0.3 * (e.lv - 1)) * (e.elite ? 4 : 1);
  if (p.st.lv > e.lv + 5) xp *= 0.5; if (G.c.lv >= D.MAX_LV) xp *= 0.6;
  C.xp(xp);
  SB.FX.onKill(e, boss);
  // sin / item effects
  const sin = c.sin;
  if (sin === 'gluttony') { C.heal(p, p.maxHp * 0.03); p.mp = Math.min(p.st.maxMp, p.mp + p.st.maxMp * 0.05); }
  if (sin === 'envy') { p.envy = p.envy && p.envy.id === id ? { id, n: p.envy.n + 1 } : { id, n: 1 }; }
  if (p.st.fx.has('lifeKill')) C.heal(p, p.maxHp * 0.03);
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
C.dropLoot = function (e, boss, diff) {
  const p = G.p, st = p.st, c = G.c;
  const dropB = 1 + (st.drop || 0) / 100;
  const ilvl = e.lv + (boss ? 2 : 0);
  const rb = { bonus: diff.rar + (e.elite ? 0.6 : 0) + (boss ? 1 : 0), min: boss ? 4 : e.elite ? 2 : 1, drop: st.drop };
  let n = 0;
  if (boss) n = 3; else if (e.elite) n = R.i(1, 2) + (R.chance(0.5) ? 1 : 0); else if (R.chance(0.2 * dropB)) n = 1;
  for (let i = 0; i < n; i++) {
    const it = SB.genItem(ilvl, rb);
    if (it.rar < SB.settings.lootMin) { C.gold(SB.itemValue(it) * 0.5); continue; }
    groundItem(e.x, e.y, it);
  }
  if (R.chance(0.045 * dropB)) groundItem(e.x, e.y, SB.cons(R.pick(['hp_s', 'hp_s', 'mp_s', 'hp_m']), 1));
  if (!boss && R.chance(0.004 * dropB)) groundItem(e.x, e.y, SB.cons('scroll', 1));
  const mats = e.def.mats || {};
  for (const m in mats) if (R.chance(mats[m] * dropB * (e.elite ? 2 : 1))) groundItem(e.x, e.y, SB.mat(m, 1 + (e.elite ? 1 : 0)));
  if (boss) {
    const b = D.BOSSES[e.bid];
    for (const m in b.mats) groundItem(e.x, e.y, SB.mat(m, R.i(b.mats[m][0], b.mats[m][1])));
    c.pity.boss++;
    if (R.chance(0.35) || c.pity.boss >= 3) { c.pity.boss = 0; groundItem(e.x, e.y, b.uniques.length ? SB.genUnique(R.pick(b.uniques), ilvl) : SB.genItem(ilvl, { min: 6, bonus: 2 })); }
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
      const n = q.n || 1, sp = (q.spread || 0) * Math.PI / 180;
      for (let i = 0; i < n; i++) {
        const an = n === 1 ? ang : ang - sp / 2 + sp * i / (n - 1);
        C.shoot(a, a.x + Math.cos(an) * 6, a.y + Math.sin(an) * 6, an, o, { speed: q.speed, pierce: q.pierce || 0, explode: q.explode || 0, col, kind: a.cls === 'archer' || def.cls === 'archer' ? 'arrow' : 'orb', life: 1.1 });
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
    const ids = Object.keys(D.ENEMIES).filter(k => true);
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
