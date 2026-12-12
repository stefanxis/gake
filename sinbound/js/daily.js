/* SINBOUND daily: (a) daily login calendar, (b) daily quests, (c) LOCAL ranking / hall of fame.
   Everything is per device. Dates use the device clock; a "latest time ever seen" guard (localStorage sb_daily_seen)
   refuses rewards when the clock goes backwards or jumps far forward. No server, no fake players. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const G = SB.G;
const Dly = SB.Daily = {};
const DAY = 86400000, JUMP_DAYS = 7, BACK_TOL = 5 * 60000;
const cur = () => SB.G && SB.G.c;
const IC = (k, c) => SB.UI && SB.UI.IC ? SB.UI.IC(k, c) : '';
const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : (d || 0);

/* ---------- time ---------- */
Dly.fakeDays = 0;                                    // GM test offset, memory only (cleared by reload)
Dly.realNow = () => Date.now();
Dly.now = () => Date.now() + Dly.fakeDays * DAY;
Dly.dayOf = ts => { const d = new Date(ts); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
Dly.today = () => Dly.dayOf(Dly.now());
Dly.msToMidnight = () => { const d = new Date(Dly.now()); const n = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1); return Math.max(0, n.getTime() - d.getTime()); };
const fmtDur = ms => { const m = Math.ceil(ms / 60000), h = Math.floor(m / 60); return h > 0 ? h + 'h ' + U.pad(m % 60) + 'm' : m + 'm'; };
const fmtStamp = ts => { try { return new Date(ts).toLocaleString(SB.settings.lang === 'en' ? 'en-GB' : 'th-TH'); } catch (e) { return String(ts); } };

/* ---------- device-clock guard ---------- */
const seenGet = () => { const s = SB.ls.get('sb_daily_seen', 0); return num(s && typeof s === 'object' ? s.t : s, 0); };
const seenSet = t => SB.ls.set('sb_daily_seen', { t });
/* returns { ok, why:'back'|'jump', seen, n } */
Dly.guard = function () {
  if (Dly.fakeDays) return { ok: true, fake: true };
  const r = Dly.realNow(), s = seenGet();
  if (s && r < s - BACK_TOL) return { ok: false, why: 'back', seen: s };
  if (s && r - s > JUMP_DAYS * DAY) return { ok: false, why: 'jump', seen: s, n: Math.floor((r - s) / DAY) };
  return { ok: true };
};
Dly.tick = function () { const g = Dly.guard(); if (g.ok && !g.fake) { const r = Dly.realNow(); if (r > seenGet()) seenSet(r); } return g; };
Dly.confirmClock = function () { seenSet(Dly.realNow()); };

/* ---------- per-character state ---------- */
function ensure(c) {
  if (!c) return null;
  const d = c.daily = (c.daily && typeof c.daily === 'object') ? c.daily : {};
  const l = d.login = (d.login && typeof d.login === 'object') ? d.login : {};
  l.last = num(l.last, 0); l.streak = num(l.streak, 0); l.cycles = num(l.cycles, 0); l.total = num(l.total, 0);
  const q = d.q = (d.q && typeof d.q === 'object') ? d.q : {};
  q.day = num(q.day, 0); if (!Array.isArray(q.list)) q.list = []; q.chest = !!q.chest;
  d.deep = num(d.deep, 0); d.deepCh = num(d.deepCh, 0); d.peak = num(d.peak, 0);
  return d;
}
Dly.ensure = ensure;
{ const _mig = SB.migrate; SB.migrate = function (c) { const r = _mig ? (_mig.call(this, c) || c) : c; try { ensure(r); } catch (e) { console.error('daily migrate', e); } return r; }; }

/* ---------- reward descriptors: {t:'gold',n} {t:'cons',id,n} {t:'mat',id,n} {t:'gear',rar} ---------- */
const have = (tab, id) => !!(tab && tab[id]);
const cons = (id, n) => have(D.CONS, id) ? { t: 'cons', id, n } : null;
const mat = (id, n) => have(D.MATS, id) ? { t: 'mat', id, n } : null;
const clean = a => a.filter(Boolean);
/* gems (js/gems.js, loaded earlier) are materials; skipped silently when the gem system is absent */
const gem = (seed, tier, n) => { const Gm = SB.Gems; if (!Gm || !Gm.TYPES || !Gm.id) return null; return mat(Gm.id(Gm.TYPES[Math.abs(seed) % Gm.TYPES.length], U.clamp(tier, 1, Math.min(4, Gm.NT || 4))), n || 1); };
Dly.loginRewards = function (idx, lv, cycles) {
  const gm = 1 + Math.min(0.5, 0.1 * (cycles || 0)); lv = lv || 1;
  const g = n => ({ t: 'gold', n: Math.round(n * gm / 5) * 5 });
  switch (idx) {
    case 0: return clean([g(80 + lv * 15), cons('hp_m', 2)]);
    case 1: return clean([cons('mp_m', 2), mat('essence', 2), cons('hp_s', 3)]);
    case 2: return clean([g(150 + lv * 25), cons('roast', 2), gem((cycles || 0) * 3 + 0, 1 + Math.floor((lv - 1) / 10))]);
    case 3: return clean([cons('hp_l', 2), mat('sinshard', 1), mat('bone', 5)]);
    case 4: return clean([g(250 + lv * 40), mat('essence', 4), cons('scroll', 1)]);
    case 5: return clean([cons('steak', 1), mat('sinshard', 2), cons('hp_l', 2), gem((cycles || 0) * 3 + 1, 1 + Math.floor((lv - 1) / 10))]);
    default: return clean([g(500 + lv * 70), { t: 'gear', rar: 4 }, mat('sinshard', 4), mat('essence', 8), gem((cycles || 0) * 3 + 2, 2 + Math.floor((lv - 1) / 10))]);
  }
};
/* can the inventory take these (stack-aware)? returns number of slots missing (0 = fits) */
function slotsMissing(c, rew) {
  let free = 0; for (let i = 0; i < SB.invSize(c); i++) if (!c.inv[i]) free++;
  const stacks = new Set(); for (const x of c.inv) if (x && (x.kind === 'mat' || x.kind === 'cons')) stacks.add(x.kind + ':' + x.id);
  let need = 0;
  for (const r of rew) {
    if (r.t === 'gold') continue;
    if (r.t === 'gear') { need++; continue; }
    const k = r.t + ':' + r.id; if (stacks.has(k)) continue; stacks.add(k); need++;
  }
  return Math.max(0, need - free);
}
function giveRewards(c, rew) {
  let paid = 0;
  for (const r of rew) {
    if (r.t === 'gold') paid += SB.Combat.gold(r.n) || 0;
    else if (r.t === 'cons') SB.addItem(c, SB.cons(r.id, r.n));
    else if (r.t === 'mat') SB.addItem(c, SB.mat(r.id, r.n));
    else if (r.t === 'gear') { const it = SB.genItem(c.lv, { rar: r.rar }); if (it) SB.addItem(c, it); }
  }
  /* reward gold must not count towards 'earn gold' daily quests */
  if (paid && c.daily && c.daily.q) for (const q of c.daily.q.list) if (q.t === 'gold' && !q.claimed) q.base = num(q.base, 0) + paid;
}
Dly.rewardHtml = function (rew) {
  return rew.map(r => {
    if (r.t === 'gold') return `<span class="dr">${IC('ui:gold', 's')} ${U.fmt(r.n)}</span>`;
    if (r.t === 'cons') return `<span class="dr">${IC('con:' + r.id, 's')} ${E(N(D.CONS[r.id].name))} x${r.n}</span>`;
    if (r.t === 'mat') return `<span class="dr">${IC('mat:' + r.id, 's')} ${E(N(D.MATS[r.id]))} x${r.n}</span>`;
    const rr = D.RARITY[r.rar] || {};
    return `<span class="dr" style="color:${rr.color || '#fff'}">${IC('ui:star', 's')} ${E(T('d_r_gear', { r: N(rr) }))}</span>`;
  }).join('');
};

/* ---------- login state machine ---------- */
/* returns { claimable, alive, idx (reward index for today's claim), claimedToday, why } */
Dly.loginState = function (c) {
  const d = ensure(c), l = d.login, today = Dly.today(), g = Dly.guard();
  const alive = l.last > 0 && l.last === today - 1;
  const idx = alive ? l.streak % 7 : 0;
  const st = { alive, idx, today, guard: g, claimedToday: l.last === today, claimable: false, why: null };
  if (!g.ok) st.why = g.why;
  else if (l.last > today && !Dly.fakeDays) st.why = 'claimbk';
  else if (l.last >= today) st.why = 'claimed';
  else st.claimable = true;
  return st;
};
Dly.claimLogin = function () {
  const c = cur(); if (!c) return false; const d = ensure(c), l = d.login, st = Dly.loginState(c);
  if (!st.claimable) return false;
  const rew = Dly.loginRewards(st.idx, c.lv, l.cycles), miss = slotsMissing(c, rew);
  if (miss > 0) { SB.UI.toast(T('d_inv_full', { n: miss }), '#f88'); return false; }
  const broke = !st.alive && l.streak > 0;
  giveRewards(c, rew);
  l.streak = st.alive ? l.streak + 1 : 1; l.last = st.today; l.total++;
  if (st.idx === 6) l.cycles++;
  SB.UI.toast(T('d_claim_ok', { n: st.idx + 1 }), '#7f7'); if (broke) SB.UI.toast(T('d_streak_reset'), '#fd8');
  Dly.tick(); SB.Game.persist(); SB.UI.dirty = true; return true;
};
/* ---------- daily quests ---------- */
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const MUL = { kill_type: 1, kill_any: 1, kill_elite: 1.3, kill_zone: 1.1, skill: 0.9, boss: 2, visit: 0.8, gold: 0.9, potion: 0.7 };
function bossMinLv() { const z = D.ZONES && D.ZONES.dungeon; return (z && z.req) || 10; }
function genQuests(c, day) {
  const rng = SB.makeRng(hashStr(String(c.id) + ':' + day) ^ 0x9e3779b9), lv = c.lv;
  const ri = (a, b) => a + Math.floor(rng() * (b - a + 1)), pick = a => a[Math.floor(rng() * a.length)];
  let mons = Object.keys(D.ENEMIES || {}).filter(k => { const r = D.ENEMY_LV && D.ENEMY_LV[k]; return r && r[0] <= lv + 2 && r[1] >= lv - 4; });
  if (!mons.length) mons = Object.keys(D.ENEMIES || {});
  let zones = (D.ZONE_ORDER || []).filter(z => { const Z = D.ZONES[z]; return Z && Z.kind === 'field' && Z.lv && Z.lv[0] <= lv + 2 && Z.lv[1] >= lv - 3 && (!Z.req || Z.req <= lv); });
  if (!zones.length) zones = ['plains'];
  const defs = [
    { k: 'kill_type', w: 3, ok: mons.length > 0, mk: () => ({ a: pick(mons), n: ri(12, 20) }) },
    { k: 'kill_any', w: 2, ok: true, mk: () => ({ n: ri(30, 50) }) },
    { k: 'kill_elite', w: 1, ok: lv >= 3, mk: () => ({ n: ri(2, 3) }) },
    { k: 'kill_zone', w: 3, ok: true, mk: () => ({ a: pick(zones), n: ri(20, 30) }) },
    { k: 'skill', w: 2, ok: true, mk: () => ({ n: ri(40, 70) }) },
    { k: 'boss', w: 1.5, ok: lv >= bossMinLv(), mk: () => ({ n: 1 }) },
    { k: 'visit', w: 1.5, ok: true, mk: () => ({ n: 3 }) },
    { k: 'gold', w: 1.5, ok: true, mk: () => ({ n: Math.round((100 + lv * 40) / 10) * 10 }) },
    { k: 'potion', w: 1, ok: true, mk: () => ({ n: ri(5, 8) }) }
  ].filter(x => x.ok);
  const out = [];
  while (out.length < 3 && defs.length) {
    let tot = 0; for (const x of defs) tot += x.w; let r = rng() * tot, i = 0;
    for (; i < defs.length - 1; i++) { r -= defs[i].w; if (r <= 0) break; }
    const d = defs.splice(i, 1)[0], q = Object.assign({ t: d.k, p: 0, done: false, claimed: false, notified: false }, d.mk());
    const m = MUL[q.t] || 1;
    const rew = [{ t: 'gold', n: Math.round((50 + lv * 10) * m / 5) * 5 }];
    const extras = clean([cons('hp_m', 2), cons('mp_m', 2), cons('roast', 1), mat('essence', 2), mat('bone', 4)]);
    if (q.t === 'boss' || q.t === 'kill_elite') { const s = mat('sinshard', 1); if (s) rew.push(s); }
    else if (extras.length) { const x = Object.assign({}, pick(extras)); rew.push(x); }
    q.rew = rew; q.xp = Math.round((40 + lv * 15) * m);
    if (q.t === 'gold') q.base = num(c.stats && c.stats.goldEarned, 0);
    if (q.t === 'visit') q.vis = [];
    out.push(q);
  }
  return out;
}
Dly.chestRewards = function (lv) { return clean([{ t: 'gold', n: Math.round((150 + lv * 30) / 5) * 5 }, mat('sinshard', 2), mat('essence', 3), { t: 'gear', rar: 3 }, gem(Dly.today(), 1 + Math.floor((lv - 1) / 8))]); };
/* make sure c.daily.q is today's set (regenerates on a new day; deterministic per character+day) */
Dly.quests = function (c) {
  c = c || cur(); if (!c) return null; const d = ensure(c), today = Dly.today();
  if (d.q.day !== today && (Dly.guard().ok)) { if (d.q.day && d.q.day > today && !Dly.fakeDays) return d.q; d.q = { day: today, list: genQuests(c, today), chest: false }; d._newq = true; }
  return d.q;
};
const qProg = (c, q) => q.t === 'gold' ? Math.min(q.n, Math.max(0, num(c.stats && c.stats.goldEarned, 0) - num(q.base, 0))) : Math.min(q.n, q.p || 0);
Dly.qProg = qProg;
function qText(q) {
  switch (q.t) {
    case 'kill_type': return T('d_q_kill_type', { n: q.n, m: D.ENEMIES[q.a] ? N(D.ENEMIES[q.a].name) : q.a });
    case 'kill_zone': return T('d_q_kill_zone', { n: q.n, z: D.ZONES[q.a] ? N(D.ZONES[q.a].name) : q.a });
    case 'kill_any': return T('d_q_kill_any', { n: q.n }); case 'kill_elite': return T('d_q_kill_elite', { n: q.n });
    case 'skill': return T('d_q_skill', { n: q.n }); case 'boss': return T('d_q_boss', { n: q.n });
    case 'visit': return T('d_q_visit', { n: q.n }); case 'gold': return T('d_q_gold', { n: U.fmt(q.n) });
    default: return T('d_q_potion', { n: q.n });
  }
}
Dly.qText = qText;
function qNotify(c, q) { if (!q.done && qProg(c, q) >= q.n) { q.done = true; if (!q.notified) { q.notified = true; if (SB.UI) SB.UI.toast(T('d_q_ready', { q: qText(q) }), '#7f7'); } if (SB.UI) SB.UI.dirty = true; } }
function qEvent(fn) { const c = cur(); if (!c || !G.p) return; try { const qs = Dly.quests(c); if (!qs || qs.day !== Dly.today()) return; for (const q of qs.list) { if (q.claimed || q.done) continue; fn(q, c); qNotify(c, q); } } catch (e) { console.error('daily quest hook', e); } }
Dly.claimQuest = function (i) {
  const c = cur(); if (!c) return false; const qs = Dly.quests(c), q = qs && qs.day === Dly.today() && qs.list[i]; if (!q || q.claimed) return false;
  qNotify(c, q); if (!q.done) return false;
  const miss = slotsMissing(c, q.rew); if (miss > 0) { SB.UI.toast(T('d_inv_full', { n: miss }), '#f88'); return false; }
  giveRewards(c, q.rew); SB.Combat.xp(q.xp); q.claimed = true;
  SB.UI.toast(T('d_q_claimed', { q: qText(q) }), '#ffd23f'); SB.Game.persist(); SB.UI.dirty = true; return true;
};
Dly.claimChest = function () {
  const c = cur(); if (!c) return false; const qs = Dly.quests(c); if (!qs || qs.chest || !qs.list.length || !qs.list.every(q => q.claimed)) return false;
  const rew = Dly.chestRewards(c.lv), miss = slotsMissing(c, rew); if (miss > 0) { SB.UI.toast(T('d_inv_full', { n: miss }), '#f88'); return false; }
  giveRewards(c, rew); qs.chest = true; SB.UI.toast(T('d_chest_got'), '#ffd23f'); SB.Game.persist(); SB.UI.dirty = true; return true;
};
/* event hooks */
{ const Q = SB.Q; if (Q && Q.onKill) { const _k = Q.onKill; Q.onKill = function (e, boss) {
    const r = _k.apply(this, arguments);
    qEvent(q => {
      if (q.t === 'kill_any') q.p++;
      else if (q.t === 'kill_type') { if (!boss && e.id0 === q.a) q.p++; }
      else if (q.t === 'kill_elite') { if (e.elite && !boss) q.p++; }
      else if (q.t === 'kill_zone') { if (G.map && G.map.id === q.a) q.p++; }
      else if (q.t === 'boss') { if (boss) q.p++; }
    });
    return r; }; } }
{ const Gm = SB.Game;
  if (Gm.castSkill) { const _c = Gm.castSkill; Gm.castSkill = function () { const r = _c.apply(this, arguments); if (r) qEvent(q => { if (q.t === 'skill') q.p++; }); return r; }; }
  if (Gm.useItem) { const _u = Gm.useItem; Gm.useItem = function () { const r = _u.apply(this, arguments); if (r) qEvent(q => { if (q.t === 'potion') q.p++; }); return r; }; }
  if (Gm.enterZone) { const _e = Gm.enterZone; Gm.enterZone = function (zid) {
      const r = _e.apply(this, arguments);
      try { const Z = D.ZONES[G.map && G.map.id]; if (Z && G.map.id !== 'town') qEvent(q => { if (q.t === 'visit' && q.vis.indexOf(G.map.id) < 0) { q.vis.push(G.map.id); q.p = q.vis.length; } }); } catch (e) { console.error(e); }
      return r; }; }
  if (Gm.bossDown) { const _b = Gm.bossDown; Gm.bossDown = function (e) {
      const r = _b.apply(this, arguments);
      try { const run = G.run, c = cur(); if (c && run && (run.zone === 'dungeon' || run.zone === 'world')) { const d = ensure(c); d.deep = Math.max(d.deep, (run.diff || 0) + 1); if (run.challenge) d.deepCh = Math.max(d.deepCh, (run.diff || 0) + 1); } } catch (er) { console.error(er); }
      return r; }; }
}
/* ---------- local ranking (all character slots on this device) ---------- */
const MAXLV = () => D.MAX_LV || 30;
const rk = Dly.rk = { chars: null, loading: false };
Dly.loadChars = async function () {
  if (rk.loading) return; rk.loading = true;
  try {
    let list = []; try { list = await SB.Save.list(); } catch (e) { list = []; }
    const live = cur(); if (live) { const i = list.findIndex(x => x.id === live.id); if (i >= 0) list[i] = live; else list.push(live); }
    rk.chars = list;
  } finally { rk.loading = false; }
  if (SB.UI && SB.UI.modal === 'daily') SB.UI.render();
};
const deepOf = c => { const d = c.daily || {}; const un = num(c.unlock && c.unlock.diff && c.unlock.diff.dungeon, 0); return Math.max(num(d.deep, 0), un > 0 ? un : 0, (c.stats && c.stats.dungeons) ? 1 : 0); };
const peakOf = c => Math.max(num(c.gold, 0), num(c.daily && c.daily.peak, 0));
Dly.board = function (kind) {
  const all = rk.chars || [], liveId = cur() && cur().id;
  const ok = all.filter(c => c && !c.gm && !c.imported), excl = all.length - ok.length;
  let rows = ok.map(c => ({ c, id: c.id, name: c.name, cls: c.cls, you: c.id === liveId }));
  const st = c => c.stats || {};
  if (kind === 'level') { for (const r of rows) { r.k = r.c.lv * 1e6 + num(r.c.para && r.c.para.lv, 0) * 1e3 + Math.min(999, num(r.c.xp, 0) / 1e3); r.v = 'Lv ' + r.c.lv + (r.c.lv >= MAXLV() ? ' ✦' + num(r.c.para && r.c.para.lv, 0) : ''); } }
  else if (kind === 'boss') { for (const r of rows) { r.k = num(st(r.c).bosses, 0); r.v = String(r.k); r.s = T('d_rk_bosskills', { n: r.k }); } }
  else if (kind === 'gold') { for (const r of rows) { r.k = peakOf(r.c); r.v = U.fmt(r.k) + 'g'; r.s = num(st(r.c).goldEarned, 0) ? 'Σ ' + U.fmt(num(st(r.c).goldEarned, 0)) + 'g' : ''; } }
  else if (kind === 'deep') {
    for (const r of rows) { const d = deepOf(r.c), ch = num(r.c.daily && r.c.daily.deepCh, 0); r.k = d * 1e6 + ch * 1e3 + num(st(r.c).dungeons, 0); r.v = d ? N(D.DIFFS[d - 1] || D.DIFFS[2]) : T('d_rk_none'); r.s = (ch ? T('d_rk_challenge') + ' · ' : '') + T('d_rk_dungeons', { n: num(st(r.c).dungeons, 0) }); }
  }
  rows.sort((a, b) => b.k - a.k || (a.name < b.name ? -1 : 1));
  return { rows, excl };
};
Dly.fastBoard = function (bid) {
  const b = SB.ls.get('sb_rank', {})['boss_' + bid] || [], c = cur();
  return b.map(e => ({ name: e.name, cls: e.cls, v: Math.round(e.v) + 's', s: (e.diff != null ? N(D.DIFFS[e.diff] || D.DIFFS[0]) : '') + (e.date ? ' · ' + String(e.date).replace(/^(\d{4})(\d\d)(\d\d)$/, '$1-$2-$3') : ''), you: !!(c && c.name === e.name && c.cls === e.cls) }));
};

/* ---------- panel ---------- */
const UI = SB.UI, panels = UI.panels, acts = UI.acts;
const st = () => (UI.st.dly = UI.st.dly || { tab: 'login', board: 'level', boss: null });
const bar = (p, n) => `<div class="dly-bar"><i style="width:${Math.round(100 * Math.min(1, p / n))}%"></i><span>${U.fmt(p)} / ${U.fmt(n)}</span></div>`;
function tabLogin(c) {
  const d = ensure(c), l = d.login, s = Dly.loginState(c), g = s.guard;
  let h = `<div class="dly-note">${E(T('d_clock_note'))}<br><b>${E(T('d_now'))}:</b> ${E(fmtStamp(Dly.now()))}</div>`;
  if (Dly.fakeDays) h += `<div class="warn">${E(T('d_fake'))} (${E(T('d_gm_off', { n: Dly.fakeDays }))})</div>`;
  if (!g.ok && g.why === 'back') h += `<div class="warn">${E(T('d_back', { t: fmtStamp(g.seen) }))}</div>`;
  if (!g.ok && g.why === 'jump') h += `<div class="warn">${E(T('d_jump', { n: g.n, t: fmtStamp(g.seen) }))}<br><button class="b sm" data-a="dconfirm">${E(T('d_confirm'))}</button></div>`;
  if (s.why === 'claimbk') h += `<div class="warn">${E(T('d_claimbk'))}</div>`;
  const shown = s.claimedToday ? ((l.streak - 1) % 7) + 1 : (s.alive ? l.streak % 7 : 0);
  const liveStreak = (s.claimedToday || s.alive) ? l.streak : 0;
  h += `<div class="dly-streak">${IC('ui:star', 's')} <b>${E(T('d_streak'))}: ${liveStreak} ${E(T('d_days'))}</b> <span class="dim">· ${E(T('d_cycle'))}: ${l.cycles}${l.cycles ? ' · ' + E(T('d_bonus', { p: Math.min(50, l.cycles * 10) })) : ''}</span></div>`;
  h += '<div class="dly-cal">';
  for (let i = 0; i < 7; i++) {
    const got = i < shown, today = !s.claimedToday && i === s.idx;
    h += `<div class="dly-day ${got ? 'got' : ''} ${today ? 'today' : ''} ${i === 6 ? 'big' : ''}"><div class="dn">${E(T('d_day', { n: i + 1 }))}${today ? ` <em>${E(T('d_today'))}</em>` : ''}</div><div class="dr-l">${Dly.rewardHtml(Dly.loginRewards(i, c.lv, l.cycles))}</div>${got ? `<div class="ck">${IC('ui:check', 'm')}<small>${E(T('d_got'))}</small></div>` : ''}</div>`;
  }
  h += '</div>';
  if (s.claimable) h += `<div class="btns" style="justify-content:center"><button class="b dly-claim" data-a="dclaim">${E(T('d_claim', { n: s.idx + 1 }))}</button></div>`;
  else if (s.claimedToday) h += `<div class="center dim">${E(T('d_claimed_today', { t: fmtDur(Dly.msToMidnight()) }))}</div>`;
  if (l.last) h += `<div class="center dim sm" style="margin-top:.4em">${E(T('d_last_claim'))}: ${E(new Date(l.last * DAY + 12 * 3600000).toLocaleDateString(SB.settings.lang === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' }))}</div>`;
  else h += `<div class="center dim sm" style="margin-top:.4em">${E(T('d_never'))}</div>`;
  return h;
}
function tabQuests(c) {
  const qs = Dly.quests(c), today = Dly.today(); let h = `<div class="dly-note">${E(T('d_q_head'))}</div>`;
  if (!qs || qs.day !== today) { const g = Dly.guard(); return h + `<div class="warn">${E(g.ok ? T('d_claimbk') : T(g.why === 'back' ? 'd_back' : 'd_jump', { t: fmtStamp(g.seen), n: g.n }))}</div>`; }
  qs.list.forEach((q, i) => {
    const p = qProg(c, q), rdy = p >= q.n;
    h += `<div class="quest dly-q ${q.claimed ? 'cl' : ''}"><div class="dly-qh"><b>${E(qText(q))}</b>${q.claimed ? `<span class="good">${IC('ui:check', 's')} ${E(T('d_q_done'))}</span>` : rdy ? `<button class="b sm" data-a="dqclaim" data-i="${i}">${E(T('d_q_claim'))}</button>` : ''}</div>${bar(p, q.n)}<div class="dly-rw dim sm">${E(T('d_q_reward'))}: ${Dly.rewardHtml(q.rew)} <span class="dr">${IC('ui:xp', 's')} ${U.fmt(q.xp)} XP</span></div></div>`;
  });
  const all = qs.list.length && qs.list.every(q => q.claimed);
  h += `<div class="quest dly-q chest ${qs.chest ? 'cl' : ''}"><div class="dly-qh"><b>${IC('ui:star', 's')} ${E(T('d_q_all'))}</b>${qs.chest ? `<span class="good">${IC('ui:check', 's')} ${E(T('d_q_done'))}</span>` : all ? `<button class="b sm" data-a="dchest">${E(T('d_q_allclaim'))}</button>` : `<span class="dim sm">${qs.list.filter(q => q.claimed).length} / ${qs.list.length}</span>`}</div><div class="dly-rw dim sm">${E(T('d_q_reward'))}: ${Dly.rewardHtml(Dly.chestRewards(c.lv))}</div></div>`;
  return h + `<div class="center dim sm" style="margin-top:.5em">${E(T('d_q_left', { t: fmtDur(Dly.msToMidnight()) }))}</div>`;
}
function tabRank(c) {
  const s = st(); if (!rk.chars && !rk.loading) Dly.loadChars();
  let h = `<div class="warn">${E(T('d_rank_note'))}</div><div class="bar">`;
  for (const k of ['level', 'boss', 'fast', 'gold', 'deep']) h += `<button class="b sm ${s.board === k ? 'act' : ''}" data-a="dboard" data-k="${k}">${E(T('d_rk_' + k))}</button>`;
  h += '</div>';
  let rows, excl = 0;
  if (s.board === 'fast') {
    const ids = Object.keys(D.BOSSES); if (!s.boss || !D.BOSSES[s.boss]) { s.boss = ids.find(b => Dly.fastBoard(b).length) || ids[0]; }
    h += `<div class="bar"><span class="dim">${E(T('d_rk_pick'))}:</span> <select data-c="dbossel">${ids.map(b => `<option value="${b}" ${b === s.boss ? 'selected' : ''}>${E(N(D.BOSSES[b].name))} (${Dly.fastBoard(b).length})</option>`).join('')}</select></div>`;
    rows = Dly.fastBoard(s.boss);
  } else {
    if (!rk.chars) return h + `<div class="dim">${E(T('d_rk_loading'))}</div>`;
    const b = Dly.board(s.board); rows = b.rows; excl = b.excl;
  }
  if (!rows.length) h += `<div class="dim">${E(T('d_rk_empty'))}</div>`;
  else {
    h += `<table class="dly-rank"><tr><th>#</th><th>${E(T('d_rk_name'))}</th><th>${E(T('d_rk_val'))}</th><th></th></tr>`;
    rows.forEach((r, i) => {
      const cl = D.CLASSES[r.cls], col = cl ? cl.color : '#ccc';
      h += `<tr class="${r.you ? 'you' : ''} ${i < 3 ? 'top' + (i + 1) : ''}"><td class="rn">${i < 3 ? IC('ui:trophy', 's') : ''}${i + 1}</td><td>${IC('class:' + r.cls, 's')} <b style="color:${col}">${E(r.name)}</b>${r.you ? ` <em>(${E(T('d_rk_you'))})</em>` : ''}</td><td class="rv">${E(r.v)}</td><td class="dim sm">${E(r.s || '')}</td></tr>`;
    });
    h += '</table>';
  }
  if (excl) h += `<div class="dim sm">${E(T('d_rk_excl', { n: excl }))}</div>`;
  return h;
}
panels.daily = function () {
  const c = cur(), s = st(); ensure(c);
  const tabs = [['login', 'd_tab_login'], ['quests', 'd_tab_quests'], ['rank', 'd_tab_rank']];
  const body = s.tab === 'quests' ? tabQuests(c) : s.tab === 'rank' ? tabRank(c) : tabLogin(c);
  return { title: T('daily_title'), html: `<div class="dly"><div class="bar">${tabs.map(t => `<button class="b sm ${s.tab === t[0] ? 'act' : ''}" data-a="dtab" data-t="${t[0]}">${E(T(t[1]))}${t[0] === 'quests' ? Dly.questBadge(c) : ''}</button>`).join('')}</div>${body}</div>` };
};
Dly.questBadge = function (c) { const qs = Dly.quests(c); if (!qs || qs.day !== Dly.today()) return ''; const n = qs.list.filter(q => q.claimed).length; return ` <span class="dim">${n}/${qs.list.length}</span>`; };
acts.dtab = d => { st().tab = d.t; if (d.t === 'rank') { rk.chars = null; } UI.render(); };
acts.dclaim = () => { Dly.claimLogin(); UI.render(); };
acts.dconfirm = () => { Dly.confirmClock(); UI.toast(T('d_confirmed'), '#7f7'); UI.render(); };
acts.dqclaim = d => { Dly.claimQuest(+d.i); UI.render(); };
acts.dchest = () => { Dly.claimChest(); UI.render(); };
acts.dboard = d => { st().board = d.k; UI.render(); };
acts.dbossel = (d, e, v) => { st().boss = v; UI.render(); };
acts.dopen = () => { st().tab = 'login'; UI.open('daily'); };
Dly.open = function (tab) { if (tab) st().tab = tab; UI.open('daily'); };
/* unclaimed things -> HUD dot */
Dly.pending = function () {
  const c = cur(); if (!c) return false;
  try { if (Dly.loginState(c).claimable) return true; const qs = Dly.quests(c); if (qs && qs.day === Dly.today()) { if (qs.list.some(q => !q.claimed && qProg(c, q) >= q.n)) return true; if (!qs.chest && qs.list.length && qs.list.every(q => q.claimed)) return true; } } catch (e) { }
  return false;
};

/* ---------- integration: key, HUD button, rewards NPC, migrate, GM ---------- */
SB.DEFAULT_KEYS.daily = 'KeyY'; if (!SB.settings.keys.daily) SB.settings.keys.daily = 'KeyY';
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
    try { if (SB.input && !SB.input._rebind && cur() && SB.keyPressed('daily') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'daily') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead)) { UI.open('daily'); return; } } } catch (e) { console.error(e); }
    return _hk.apply(this, arguments); }; }
{ const _bh = UI.buildHud; UI.buildHud = function () {
    const r = _bh.apply(this, arguments);
    try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=daily]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'daily'; b.title = T('daily_btn') + ' [' + SB.keyLabel(SB.key('daily')) + ']'; b.innerHTML = IC('ui:star') + '<i>' + SB.keyLabel(SB.key('daily')) + '</i>'; mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error(e); }
    return r; }; }
if (panels.npc_rewards) { const _nr = panels.npc_rewards; panels.npc_rewards = function () { const o = _nr.apply(this, arguments); o.html = `<div class="btns"><button class="b" data-a="dopen">${IC('ui:star', 's')} ${E(T('daily_btn'))} [${E(SB.keyLabel(SB.key('daily')))}]</button></div><div class="dim sm">${E(T('d_rw_open'))}</div>` + o.html; return o; }; }
const sig = { v: null };
setInterval(function () {
  try {
    if (!G || G.state !== 'play' || !cur()) return; const c = cur(); ensure(c);
    Dly.tick(); const gd = Dly.guard(); if (!gd.ok) { const b0 = document.querySelector('#menubtns [data-open=daily]'); if (b0) b0.classList.remove('dnew'); return; }
    c.daily.peak = Math.max(c.daily.peak, num(c.gold, 0));
    const qs = Dly.quests(c); if (qs && c.daily._newq) { c.daily._newq = false; if (qs.list.length && SB.UI) SB.UI.toast(T('d_q_new'), '#ffd23f'); }
    const p = Dly.pending(), key = p + ':' + Dly.today(); const b = document.querySelector('#menubtns [data-open=daily]'); if (b) b.classList.toggle('dnew', p);
    if (UI.modal === 'daily' && sig.v !== null && sig.v !== key) UI.render(); sig.v = key;
  } catch (e) { console.error('daily tick', e); }
}, 1000);

/* GM test controls (appended to the World tab of the GM menu) */
if (SB.GM && SB.GM.TAB && SB.GM.TAB.world) {
  const _w = SB.GM.TAB.world;
  SB.GM.TAB.world = function () {
    const h = _w.apply(this, arguments), i = h.lastIndexOf('</div>'); if (i < 0) return h;
    const mine = `<h4>${E(T('d_gm_hdr'))}</h4><div class="gmrow"><button class="b sm" data-dg="dm1">${E(T('d_gm_minus'))}</button><button class="b sm" data-dg="dp1">${E(T('d_gm_plus'))}</button><button class="b sm" data-dg="dreal">${E(T('d_gm_real'))}</button><span class="dim sm">${E(T('d_gm_date'))}: ${Dly.fakeDays} (${E(new Date(Dly.now()).toISOString().slice(0, 10))})</span></div><div class="gmrow"><button class="b sm bad" data-dg="dreset">${E(T('d_gm_reset'))}</button><button class="b sm" data-dg="dcomp">${E(T('d_gm_complete'))}</button><button class="b sm" data-dg="dopen">${E(T('d_gm_open'))}</button></div>`;
    return h.slice(0, i) + mine + h.slice(i);
  };
}
Dly.reset = function () { const c = cur(); if (!c) return; const d = ensure(c); d.login = { last: 0, streak: 0, cycles: 0, total: 0 }; d.q = { day: 0, list: [], chest: false }; Dly.quests(c); if (SB.UI) SB.UI.dirty = true; };
Dly.completeAll = function () { const c = cur(); if (!c) return; const qs = Dly.quests(c); if (!qs) return; for (const q of qs.list) { q.p = q.n; if (q.t === 'visit') q.vis = ['plains', 'ruins', 'dungeon']; if (q.t === 'gold') q.base = Math.min(q.base, num(c.stats.goldEarned, 0) - q.n); qNotify(c, q); } };
document.addEventListener('click', function (e) {
  const el = e.target.closest && e.target.closest('[data-dg]'); if (!el || !cur()) return; const a = el.dataset.dg;
  if (a === 'dm1') Dly.fakeDays--; else if (a === 'dp1') Dly.fakeDays++; else if (a === 'dreal') Dly.fakeDays = 0;
  else if (a === 'dreset') { Dly.reset(); UI.toast(T('d_gm_done'), '#7f7'); } else if (a === 'dcomp') Dly.completeAll(); else if (a === 'dopen') { Dly.open('login'); return; }
  if (SB.GM && SB.GM.refreshTab) SB.GM.refreshTab();
}, true);

/* ---------- styles ---------- */
{ const css = `
#menubtns button.dnew:after{content:"";position:absolute;right:2px;top:2px;width:.65em;height:.65em;border-radius:50%;background:#e33;box-shadow:0 0 0 1px #000,0 0 6px #f55}
.dly .dly-note{font-size:.82em;color:#b8a47e;background:#14100c;border:1px solid #3a2d20;padding:.35em .6em;margin-bottom:.5em}
.dly-streak{margin:.3em 0 .5em}.dly-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}
.dly-day{position:relative;min-height:10.5em;background:linear-gradient(#17110d,#0f0b08);border:2px solid #3a2d20;padding:.3em .3em;display:flex;flex-direction:column;gap:.25em;font-size:.78em}
.dly-day .dn{font-weight:700;color:#d9b36a;border-bottom:1px solid #2a2018;padding-bottom:.15em}.dly-day .dn em{font-style:normal;color:#ffd23f;font-size:.8em;margin-left:.3em}
.dly-day.today{border-color:#ffd23f;box-shadow:0 0 10px #ffd23f66;background:linear-gradient(#2a2010,#150f08)}
.dly-day.big{border-color:#b05cff}.dly-day.big.today{border-color:#ffd23f}
.dly-day.got{opacity:.55}.dly-day .ck{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#000c;color:#7ddc7d}
.dr-l{display:flex;flex-direction:column;gap:2px}.dr{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.2}.dr-l .dr img.ico{margin-right:1px}.dly-rw .dr{display:inline-block;margin-right:.7em}
.dly-claim{font-size:1.1em;padding:.45em 1.6em;box-shadow:0 0 0 1px #ffd23f,0 0 12px #ffd23f88}
.dly-q{margin:5px 0}.dly-q.cl{opacity:.6}.dly-q.chest{border-color:#7a5c1a}.dly-qh{display:flex;justify-content:space-between;gap:.6em;align-items:center;margin-bottom:.25em}
.dly-bar{height:1.05em;background:#120d09;border:1px solid #000;box-shadow:inset 0 0 0 1px #3a2d20;position:relative}.dly-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#5ec26a,#2d7a38)}.dly-bar span{position:absolute;inset:0;text-align:center;font-size:.72em;line-height:1.45;text-shadow:0 1px 0 #000}
.dly-rank{width:100%;border-collapse:collapse}.dly-rank th{text-align:left;color:#d9b36a;border-bottom:1px solid #3a2d20;font-size:.85em;padding:.2em .4em}.dly-rank td{padding:.3em .4em;border-bottom:1px solid #2a2018}
.dly-rank .rn{width:3.2em;color:#cdb98e}.dly-rank .rv{font-weight:700;color:#f1e6cf}.dly-rank tr.you td{background:#2f2511;box-shadow:inset 0 1px 0 #ffd23f66,inset 0 -1px 0 #ffd23f66}.dly-rank tr.you em{color:#ffd23f;font-style:normal}
.dly-rank tr.top1 .rv{color:#ffd23f}.dly-rank tr.top2 .rv{color:#d0d0d8}.dly-rank tr.top3 .rv{color:#d79a5a}
@media(max-width:700px){.dly-cal{grid-template-columns:repeat(4,1fr)}}`;
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
/*__END__*/
})();
