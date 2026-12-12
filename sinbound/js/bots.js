/* PUBLIC API (SB.Bots): roster[], get(id), online(), isOnline(rec), makeFighter(rec,{team,x,y,lv,lvMap,hpMul,dmgMul,onDeath,ai,aggro,push}) -> live entity (kind 'bot', pb:true) pushed to G.ents,
   spawn(rec,x,y,opts), clearLive(), liveEnts(), setGuild(id,guildId,tag), addXp(id,n), addGold(id,n), setLevel(id,lv), on/off(evt,fn) with evts kill|death|levelup|bossdown|pvp|guild|chat|spawn,
   power(rec), label(rec), markHtml() (the BOT badge), top(key,n), duel(a,b) (simulated Elo duel), feed[] + feedText(f), openRoster(), simulate(ms), catchUp(), say(ent,topic|text), BOT.
   A run can opt out of the default bot presence with G.run.noBots = true. */
/* SINBOUND bots: simulated adventurers that behave like players. LOCAL SIMULATION ONLY (no server, no real people).
   Everything visible about a bot is marked BOT (nameplate, rosters). Public API: SB.Bots (see bottom of part A).
   Kill rule: a monster that only bots damaged gives YOU nothing; if you damaged it within 8s (30s for bosses) you are paid as usual. */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.DATA) return;
const D = SB.DATA, U = SB.U, G = SB.G, TS = SB.TS || 16;
const Bots = SB.Bots = { roster: [], feed: [], live: [], ready: false, MAX_LIVE: 18, BOT: 'BOT', allOnline: false, timeScale: 1, VERSION: 2 };
const KEY = 'sb_bots', ROSTER_N = 500, CAP_DAYS = 7, HOUR = 3600000;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const num = (v, d) => (typeof v === 'number' && isFinite(v)) ? v : (d || 0);
const clamp = U.clamp;
const maxLv = () => Math.max(2, num(D.MAX_LV, 30));
const hyp = Math.hypot, PI = Math.PI;
const guard = (fn, tag) => function () { try { return fn.apply(this, arguments); } catch (e) { if (!Bots._warned) Bots._warned = {}; if (!Bots._warned[tag]) { Bots._warned[tag] = 1; console.error('[bots:' + tag + ']', e); } } };

/* ---------- rng (own streams; never touches the character's seeded SB.rng) ---------- */
function mk(seed) { let s = (seed >>> 0) || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rr(rec) { rec.rs = (rec.rs + 0x6D2B79F5) >>> 0; let t = rec.rs; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const hstr = s => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
const rnd = (a, b) => a + Math.random() * (b - a);
const rpick = a => a[Math.floor(Math.random() * a.length)];

/* ---------- static data ---------- */
const NAMES = ['Kaelith', 'Brannoch', 'Ysolde', 'Thorvald', 'Mirabel', 'Dax Ironhide', 'Seraphine', 'Orrin', 'Lyra Dawnveil', 'Garrick', 'Nyx', 'Falkor', 'Isolde', 'Rowan Ashe', 'Tamsin', 'Varek', 'Elowen', 'Hobb', 'Zephyra', 'Corvin', 'Marrow', 'Sable', 'Quillon', 'Briar', 'Lazuli', 'Ember', 'Torvik', 'Wren', 'Ashgrove', 'Pip', 'Valdris', 'Morrigan', 'Cinder', 'Fenwick',
  'ชาดา', 'พายุทมิฬ', 'ราตรี', 'ขุนศึกเงา', 'จันทร์เสี้ยว', 'เสือเหล็ก', 'กระบี่เพลิง', 'หมาป่าเดียวดาย', 'ฟ้าคราม', 'นางพญาหิมะ', 'อัคนี', 'วายุภักษ์', 'พิรุณ', 'ภูผา'];
const PERS = {
  grinder: { xp: 1.0, kill: 1.0, boss: 0.2, dun: 0.3, pvp: 0.1, death: 0.5, win: [6, 13], say: 0.6 },
  boss: { xp: 0.8, kill: 0.6, boss: 1.0, dun: 0.4, pvp: 0.1, death: 0.9, win: [4, 10], say: 0.8 },
  dungeon: { xp: 0.9, kill: 0.7, boss: 0.4, dun: 1.0, pvp: 0.1, death: 0.7, win: [4, 10], say: 0.8 },
  social: { xp: 0.4, kill: 0.35, boss: 0.1, dun: 0.15, pvp: 0.2, death: 0.3, win: [8, 16], say: 1.5 },
  pvper: { xp: 0.7, kill: 0.6, boss: 0.15, dun: 0.2, pvp: 1.0, death: 0.8, win: [4, 10], say: 0.9 }
};
const PERS_KEYS = Object.keys(PERS);
Bots.PERS = PERS;
const CLS = Object.keys(D.CLASSES || { swordsman: 1, archer: 1, mage: 1 }); /* all six classes */

/* ---------- time / schedule ---------- */
const hourOf = ts => { const d = new Date(ts); return d.getHours() + d.getMinutes() / 60; };
Bots.isOnline = function (rec, t) {
  t = t || Date.now();
  if (Bots.allOnline || rec.live || num(rec.wake) > t) return true;
  const s = rec.sched; if (!s) return false;
  const h = hourOf(t); return ((h - s.s + 24) % 24) < s.l;
};
Bots.online = function (t) { const out = []; for (const r of Bots.roster) if (Bots.isOnline(r, t)) out.push(r.id); return out; };
Bots.get = id => Bots.roster.find(r => r.id === id) || null;
Bots.onlineCount = function (t) { t = t || Date.now(); let n = 0; for (const r of Bots.roster) if (Bots.isOnline(r, t)) n++; return n; };
Bots.zoneOnline = function (zid, t) { t = t || Date.now(); let n = 0; for (const r of Bots.roster) if (r.zone === zid && Bots.isOnline(r, t)) n++; return n; };

/* ---------- zones helpers (levels come from the zone bands at runtime; nothing hardcodes the level cap) ---------- */
function fieldZones() { const z = D.ZONES || {}; return Object.keys(z).filter(id => z[id] && z[id].kind === 'field' && z[id].lv && id !== 'town'); }
function zonesFor(lv, slack) {
  slack = slack || 0; const z = D.ZONES, f = fieldZones();
  let out = f.filter(id => lv >= z[id].lv[0] - slack && lv <= z[id].lv[1] + slack);
  if (!out.length && f.length) { let bd = 1e9, b = null; for (const id of f) { const mid = (z[id].lv[0] + z[id].lv[1]) / 2, d = Math.abs(mid - lv); if (d < bd) { bd = d; b = id; } } out = [b]; }
  return out;
}
Bots.zonesFor = zonesFor;
/* level distribution: spread over the real zone bands (sorted band mid-points), a handful at the cap with paragon levels */
function levelPlan(n, rnd) {
  const z = D.ZONES, f = fieldZones().sort((a, b) => z[a].lv[0] - z[b].lv[0]); const top = maxLv(); const out = [];
  const nCap = Math.max(2, Math.round(n * 0.1));
  for (let i = 0; i < n - nCap; i++) {
    const q = (i + rnd() * 0.9) / (n - nCap);
    let lv;
    if (f.length) { const zz = z[f[Math.min(f.length - 1, Math.floor(q * f.length))]]; lv = Math.round(zz.lv[0] + rnd() * (zz.lv[1] - zz.lv[0])); } else lv = Math.round(1 + q * (top - 1));
    out.push(clamp(lv, 1, top));
  }
  let ctop = 0; for (const id of f) ctop = Math.max(ctop, z[id].lv[1]); ctop = Math.min(top, ctop || top);
  for (let i = 0; i < nCap; i++) out.push(clamp(ctop - Math.floor(rnd() * rnd() * Math.max(4, top * 0.2)), 1, top)); // the veterans: top of the current content (paragon only at the real level cap)
  return out;
}

/* ---------- roster ---------- */
function newRec(i, nm, lv, rnd) {
  const id = 'b' + String(i + 1).padStart(3, '0');
  const pers = PERS_KEYS[Math.floor(rnd() * PERS_KEYS.length)], P = PERS[pers];
  const len = P.win[0] + rnd() * (P.win[1] - P.win[0]);
  const top = maxLv();
  const rec = {
    id, name: nm, cls: CLS[Math.floor(rnd() * CLS.length)], sin: Object.keys(D.SINS || { pride: 1 })[Math.floor(rnd() * Object.keys(D.SINS || { pride: 1 }).length)],
    lv, para: lv >= top ? Math.floor(rnd() * 14) + 1 : 0, xp: 0, pxp: 0, gold: 0, gear: 0, pers, guildId: null, guildTag: '', rating: 1000,
    home: null, zone: null, sched: { s: Math.round(rnd() * 240) / 10, l: Math.round(len * 10) / 10 }, rs: Math.floor(rnd() * 4294967295) + 1,
    stats: { kills: 0, boss: 0, dun: 0, deaths: 0, gold: 0, pvpW: 0, pvpL: 0, mins: 0 }, born: Date.now(), wake: 0
  };
  rec.gear = clamp(lv / top * 70 + rnd() * 14 - 4 + rec.para * 1.2, 0, 100);
  rec.gold = Math.round(lv * lv * 6 * (0.3 + rnd()));
  rec.rating = Math.round(1000 + (lv / top) * 200 + (rnd() - 0.5) * 220 + (pers === 'pvper' ? 60 : 0));
  rec.xp = Math.floor(rnd() * (SB.expNeed ? SB.expNeed(Math.min(lv, top - 1)) * 0.8 : 0));
  rec.stats.kills = Math.round(lv * lv * (2 + rnd() * 3)); rec.stats.boss = Math.round(lv * rnd() * 0.5); rec.stats.dun = Math.round(lv * rnd() * 0.4);
  rec.home = rec.zone = pickZone(rec);
  return rec;
}
function pickZone(rec) { const zs = zonesFor(rec.lv, 0); return zs.length ? zs[Math.floor(rr(rec) * zs.length)] : null; }
function buildRoster(seed) {
  const rnd = mk(seed), names = SB.botNames ? SB.botNames(ROSTER_N, seed) : NAMES.slice(0, ROSTER_N); const lvs = levelPlan(ROSTER_N, rnd);
  for (let i = names.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = names[i]; names[i] = names[j]; names[j] = t; }
  const out = []; for (let i = 0; i < ROSTER_N; i++) out.push(newRec(i, names[i % names.length], lvs[i], rnd));
  return out;
}
function sane(r, i) { // defensive migration of one saved record
  if (!r || typeof r !== 'object') return null;
  const top = maxLv(); const id = typeof r.id === 'string' ? r.id.slice(0, 14) : 'b' + String(i + 1).padStart(3, '0');
  const o = Object.assign({}, r); o.id = id; o.name = String(r.name || NAMES[i % NAMES.length]).slice(0, 24);
  o.cls = CLS.includes(r.cls) ? r.cls : CLS[i % CLS.length]; o.sin = (D.SINS && D.SINS[r.sin]) ? r.sin : Object.keys(D.SINS || { pride: 1 })[0];
  o.lv = clamp(Math.floor(num(r.lv, 1)), 1, top); o.para = clamp(Math.floor(num(r.para, 0)), 0, 200); if (o.lv < top) o.para = 0;
  o.xp = Math.max(0, num(r.xp)); o.pxp = Math.max(0, num(r.pxp)); o.gold = Math.max(0, Math.floor(num(r.gold))); o.gear = clamp(num(r.gear, 5), 0, 100);
  o.pers = PERS[r.pers] ? r.pers : PERS_KEYS[i % PERS_KEYS.length]; o.guildId = r.guildId == null ? null : r.guildId; o.guildTag = String(r.guildTag || '').slice(0, 6);
  o.rating = clamp(Math.round(num(r.rating, 1000)), 100, 4000); o.rs = (num(r.rs, hstr(id)) >>> 0) || 1; o.wake = num(r.wake); o.born = num(r.born, Date.now());
  const s = r.sched || {}; o.sched = { s: clamp(num(s.s, 12), 0, 24), l: clamp(num(s.l, 6), 1, 24) };
  const st = r.stats || {}; o.stats = { kills: 0, boss: 0, dun: 0, deaths: 0, gold: 0, pvpW: 0, pvpL: 0, mins: 0 }; for (const k in o.stats) o.stats[k] = Math.max(0, num(st[k]));
  o.home = D.ZONES && D.ZONES[r.home] ? r.home : (zonesFor(o.lv)[0] || null); o.zone = D.ZONES && D.ZONES[r.zone] ? r.zone : o.home;
  delete o.live; delete o.ent; return o;
}
let state = { t: Date.now(), seed: 0 }, saveT = 0, dirty = false;
function load() {
  const raw = SB.ls.get(KEY, null); let ok = false;
  if (raw && typeof raw === 'object' && raw.v >= 2 && Array.isArray(raw.bots) && raw.bots.length) { /* v1 saves (48 bots) are rebuilt as the new 500-bot world */
    const list = raw.bots.map(sane).filter(Boolean);
    const seen = new Set(); Bots.roster = list.filter(r => !seen.has(r.id) && seen.add(r.id)).slice(0, 3000);
    state.seed = num(raw.seed, 1) >>> 0 || 1; state.t = num(raw.t, Date.now()); ok = Bots.roster.length >= 8;
    if (ok && Bots.roster.filter(r => !r.extra).length < ROSTER_N) { const extra = buildRoster(state.seed ^ 0x9e37); for (let i = 0; i < ROSTER_N; i++) { const r = extra[i]; if (r && !seen.has(r.id)) Bots.roster.push(r); } }
  }
  if (!ok) { state.seed = (Math.floor(Math.random() * 4294967295) + 1) >>> 0; Bots.roster = buildRoster(state.seed); state.t = Date.now(); dirty = true; }
  if (Array.isArray(raw && raw.feed)) Bots.feed = raw.feed.filter(f => f && f.k && f.id).slice(-40);
}
Bots.save = function (force) {
  const t = Date.now(); if (!force && !dirty) return; if (!force && t - saveT < 2000) return; saveT = t; dirty = false;
  try { const bots = Bots.roster.map(r => { const o = Object.assign({}, r); delete o.ent; delete o.live; return o; }); SB.ls.set(KEY, { v: 2, t: state.t, seed: state.seed, bots, feed: Bots.feed.slice(-40) }); } catch (e) { if (!Bots._ws) { Bots._ws = 1; console.error('[bots:save]', e); } }
};
Bots.reset = function () { state.seed = (Math.floor(Math.random() * 4294967295) + 1) >>> 0; Bots.clearLive(); Bots.roster = buildRoster(state.seed); state.t = Date.now(); dirty = true; Bots.save(true); };

/* ---------- events ---------- */
const subs = {};
Bots.on = function (evt, fn) { (subs[evt] = subs[evt] || []).push(fn); return fn; };
Bots.off = function (evt, fn) { const a = subs[evt]; if (a) { const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); } };
Bots.emit = function (evt) { const a = subs[evt]; if (!a) return; const args = Array.prototype.slice.call(arguments, 1); for (const f of a.slice()) { try { f.apply(null, args); } catch (e) { console.error('[bots:evt ' + evt + ']', e); } } };
function pushFeed(rec, k, a, t) { Bots.feed.push({ t: t || Date.now(), id: rec.id, k, a: a || null }); if (Bots.feed.length > 60) Bots.feed.shift(); }
Bots.feedText = function (f) {
  const r = Bots.get(f.id); if (!r) return ''; const a = f.a || {};
  const z = a.z && D.ZONES[a.z] ? N(D.ZONES[a.z].name) : ''; const m = a.m && Bots.get(a.m) ? Bots.get(a.m).name : '';
  return T('bot_feed_' + f.k, { n: r.name, lv: a.lv, z, m });
};

/* ---------- progression (shared by the offline sim and by live fights) ---------- */
const expNeed = lv => SB.expNeed ? SB.expNeed(lv) : Math.round(40 * Math.pow(lv, 1.6));
const minsPerLevel = lv => { const x = lv / maxLv(); return 15 + 200 * x * x; }; // online minutes per level: ~40 h to 30 on a 30 cap, ~340 h to 250 on a 250 cap
function levelUp(rec, quiet, t) {
  rec.lv++; rec.gear = Math.min(100, rec.gear + 0.9 + rr(rec) * 0.9 * (100 / maxLv() * 0.5 + 0.5)); Bots.emit('levelup', rec);
  if (!quiet) pushFeed(rec, 'lv', { lv: rec.lv }, t); const z = zonesFor(rec.lv); if (z.length && !z.includes(rec.home)) { rec.home = z[Math.floor(rr(rec) * z.length)]; if (!rec.live) rec.zone = rec.home; if (!quiet) pushFeed(rec, 'zone', { z: rec.home }, t); }
  if (rec.ent && !rec.ent.dead) applyStats(rec.ent, true);
}
function grantXp(rec, n, quiet, t) { // returns level-ups
  const top = maxLv(); let ups = 0; n = Math.max(0, n);
  if (rec.lv >= top) { rec.pxp += n; const need = () => Math.round(expNeed(top) * 0.35 * (1 + rec.para * 0.05)); while (rec.para < 50 && rec.pxp >= need()) { rec.pxp -= need(); rec.para++; ups++; } return ups; }
  rec.xp += n; while (rec.lv < top && rec.xp >= expNeed(rec.lv)) { rec.xp -= expNeed(rec.lv); levelUp(rec, quiet, t); ups++; } if (rec.lv >= top) rec.xp = 0; return ups;
}
Bots.addXp = function (id, n) { const r = typeof id === 'object' ? id : Bots.get(id); if (!r) return 0; dirty = true; return grantXp(r, n); };
Bots.addGold = function (id, n) { const r = typeof id === 'object' ? id : Bots.get(id); if (!r) return; r.gold = Math.max(0, Math.floor(r.gold + n)); if (n > 0) r.stats.gold += n; dirty = true; };
Bots.setLevel = function (id, lv) { const r = typeof id === 'object' ? id : Bots.get(id); if (!r) return; r.lv = clamp(Math.floor(lv), 1, maxLv()); r.xp = 0; if (r.lv < maxLv()) r.para = 0; r.home = zonesFor(r.lv)[0] || r.home; dirty = true; if (r.ent && !r.ent.dead) applyStats(r.ent, true); Bots.save(true); };
Bots.setGuild = function (id, guildId, tag) { const r = typeof id === 'object' ? id : Bots.get(id); if (!r) return; r.guildId = guildId == null ? null : guildId; r.guildTag = guildId == null ? '' : String(tag || r.guildTag || '').slice(0, 6); dirty = true; Bots.emit('guild', r); Bots.save(); };
Bots.power = rec => Math.round((rec.lv + rec.para * 0.8) * (28 + rec.gear * 0.7) + rec.stats.boss * 3 + rec.stats.dun * 2);
Bots.label = rec => (rec.guildTag ? '[' + rec.guildTag + '] ' : '') + rec.name;
Bots.markHtml = () => '<span class="botmk" title="' + E(T('bot_note')) + '">' + E(T('bot_tag')) + '</span>';
Bots.top = function (key, n) {
  const f = { lv: r => r.lv * 1000 + r.para * 10 + r.xp / 1e9, power: Bots.power, boss: r => r.stats.boss, dun: r => r.stats.dun, gold: r => r.stats.gold, rating: r => r.rating, kills: r => r.stats.kills }[key || 'lv'] || Bots.power;
  return Bots.roster.slice().sort((a, b) => f(b) - f(a)).slice(0, n || 10);
};
Bots.duel = function (aId, bId, powerMul) { // quick simulated duel between two roster bots (used by pvp/arena logic); Elo update
  const a = typeof aId === 'object' ? aId : Bots.get(aId), b = typeof bId === 'object' ? bId : Bots.get(bId); if (!a || !b) return null;
  const pa = Bots.power(a) * (powerMul || 1), pb = Bots.power(b), p = pa / (pa + pb);
  const win = Math.random() < clamp(0.5 + (p - 0.5) * 1.6, 0.08, 0.92) ? a : b, lose = win === a ? b : a;
  const ex = 1 / (1 + Math.pow(10, (lose.rating - win.rating) / 400)), k = 24; win.rating = Math.round(win.rating + k * (1 - ex)); lose.rating = Math.max(100, Math.round(lose.rating - k * (1 - ex)));
  win.stats.pvpW++; lose.stats.pvpL++; dirty = true; Bots.emit('pvp', win, lose); return { win, lose };
};

/* ---------- offline simulation ---------- */
function simStep(rec, t, mins, quiet) { // one coarse step for one bot (not for bots that are live in the player's map)
  if (rec.live || !Bots.isOnline(rec, t)) return;
  const P = PERS[rec.pers], top = maxLv(); mins = mins * Bots.timeScale; rec.stats.mins += mins;
  const ups0 = rec.lv;
  if (rec.lv < top) grantXp(rec, expNeed(rec.lv) / minsPerLevel(rec.lv) * mins * P.xp * (0.8 + rr(rec) * 0.4), quiet, t);
  else grantXp(rec, expNeed(top) * 0.35 / (300 * (1 + rec.para * 0.06)) * mins * P.xp, quiet, t);
  const kills = Math.max(0, Math.round(mins * (3 + rec.lv * 0.12 / (top / 30)) * P.kill * (0.7 + rr(rec) * 0.6)));
  rec.stats.kills += kills; const g = Math.round(kills * (6 + rec.lv * 3.2 / (top / 30)) * (0.8 + rr(rec) * 0.4)); rec.gold += g; rec.stats.gold += g;
  const hrs = mins / 60;
  if (rec.lv >= 3 && rr(rec) < P.boss * 0.35 * hrs) { rec.stats.boss++; rec.gear = Math.min(100, rec.gear + 0.3); Bots.emit('bossdown', rec, null); if (!quiet) pushFeed(rec, 'boss', null, t); }
  if (rec.lv >= 4 && rr(rec) < P.dun * 0.5 * hrs) { rec.stats.dun++; rec.gear = Math.min(100, rec.gear + 0.2); if (!quiet) pushFeed(rec, 'dun', null, t); }
  if (rr(rec) < P.death * 0.9 * hrs) { rec.stats.deaths++; rec.gold = Math.floor(rec.gold * 0.97); if (!quiet && rr(rec) < 0.3) pushFeed(rec, 'death', null, t); }
  if (rr(rec) < 0.25 * hrs) { const z = zonesFor(rec.lv, 1); if (z.length) rec.zone = rec.home = z[Math.floor(rr(rec) * z.length)]; }
  if (rr(rec) < P.pvp * 0.6 * hrs) { const cand = Bots.roster.filter(o => o !== rec && !o.live && Math.abs(o.rating - rec.rating) < 260 && Bots.isOnline(o, t)); if (cand.length) { const o = cand[Math.floor(rr(rec) * cand.length)]; const r = Bots.duel(rec, o); if (r && !quiet && rr(rec) < 0.4) pushFeed(r.win, 'pvp', { m: r.lose.id }, t); } }
  dirty = true;
}
Bots.simulate = function (ms, quiet) { // advance the whole roster by `ms` of device time (steps of 10..30 min)
  const t1 = Date.now(), t0 = t1 - ms, step = ms > 24 * HOUR ? 30 : 10; let t = t0;
  while (t < t1) { const dt = Math.min(step * 60000, t1 - t); const mid = t + dt / 2; for (const r of Bots.roster) simStep(r, mid, dt / 60000, quiet); t += dt; }
  state.t = t1; dirty = true;
};
Bots.catchUp = function () {
  const t = Date.now(); let el = t - state.t; if (el < 0) { state.t = t; return 0; } // device clock went back: just resync
  if (el < 90000) return 0; el = Math.min(el, CAP_DAYS * 24 * HOUR);
  const prevAll = Bots.allOnline; Bots.allOnline = false; Bots.simulate(el, true); Bots.allOnline = prevAll; Bots.save(true);
  // a few highlights for the feed
  for (const r of Bots.top('lv', 3)) pushFeed(r, 'lv', { lv: r.lv }, t);
  return el;
};
let lastTick = Date.now();
function coarseTick() { // runs while the page is open: advances the roster in near-real time
  const t = Date.now(); let el = t - lastTick; lastTick = t; if (el <= 0) { state.t = t; return; }
  if (el > 10 * 60000) { state.t = t - el; Bots.catchUp(); return; } // tab slept / timers throttled: use the capped catch-up
  if (el < 20000) { lastTick -= el; return; }
  for (const r of Bots.roster) simStep(r, t - el / 2, el / 60000, false);
  state.t = t; Bots.save();
}

/* ================= PART B: stats, fighter entity, brain, combat hooks, presence ================= */
const C = SB.Combat;
const inG = () => G.state === 'play' && G.p && G.map;
const tileBad = (m, x, y) => { const v = SB.tileAt(m, x, y); return v === 1 || v === 3 || v === 2; };
const blk = (m, x, y, r) => tileBad(m, x - r, y - r) || tileBad(m, x + r, y - r) || tileBad(m, x - r, y + r) || tileBad(m, x + r, y + r);
const freeAt = (x, y, r) => !!G.map && x > 8 && y > 8 && x < G.map.pw - 8 && y < G.map.ph - 8 && !blk(G.map, x, y, r || 4);

/* ---- stats: through SB.botChar + SB.calcStats (the same helpers the arena uses), cached per class/level/tier ---- */
const statCache = {}; let statN = 0;
function baseStats(rec, lv) {
  const tier = rec.gear < 30 ? 0 : rec.gear < 65 ? 1 : 2, key = rec.cls + '|' + lv + '|' + tier + '|' + rec.sin;
  let c = statCache[key];
  if (!c) {
    const s0 = SB.rng && SB.rng.st ? SB.rng.st.s : null;
    try {
      const botc = SB.botChar(lv, rec.cls, tier);
      if (D.SINS[rec.sin]) { botc.sin = rec.sin; botc.skillLv[D.SINS[rec.sin].skill] = 1 + tier; }
      c = { botc, st: SB.calcStats(botc) };
    } catch (e) {
      const k = lv; c = { botc: { skillLv: {} }, st: { lv, P: 8 + k * 4, M: 8 + k * 4, def: 2 + k * 2, mdef: 2 + k * 1.5, crit: 5, critDmg: 150, allDmg: 0, maxHp: 90 + k * 22, maxMp: 40 + k * 4, leech: 0, aspd: 1, move: 1, cdr: 0, wprof: rec.cls === 'archer' ? 'bow' : rec.cls === 'mage' ? 'staff' : 'sword' } };
    } finally { if (s0 != null) SB.rng.st.s = s0; }
    if (++statN > 400) { for (const k in statCache) delete statCache[k]; statN = 0; }
    statCache[key] = c;
  }
  return c;
}
function applyStats(e, keepFrac) {
  const rec = e.rec, o = e.opts || {}; const lv = Math.max(1, Math.round(o.lv || (o.lvMap ? clamp(rec.lv, o.lvMap[0], o.lvMap[1]) : rec.lv)));
  const c = baseStats(rec, lv), st = Object.assign({}, c.st); st.fx = new Set(); st.res = undefined;
  const f = 0.85 + (hstr(rec.id) % 30) / 100 * 0.6; // personal variance 0.85..1.03
  const pm = (o.dmgMul || 1) * f * (o.pw != null ? o.pw : 0.65); st.P *= pm; st.M *= pm; st.def *= (o.df != null ? o.df : 0.5); st.mdef *= (o.df != null ? o.df : 0.5); st.lv = lv;
  if (o.mirror) { /* pvp: the fighter is built from the player's own power (main stat, defence, HP) so fights stay fair at any gear level */ const m = o.mirror, main = Math.max(m.P || 0, m.M || 0), k = (o.pw != null ? o.pw : 1) * f; st.P = main * k; st.M = main * k; st.def = (m.def || 0) * (o.df != null ? o.df : 1); st.mdef = (m.mdef || 0) * (o.df != null ? o.df : 1); st.maxHp = m.maxHp; }
  const frac = keepFrac && e.maxHp ? e.hp / e.maxHp : 1;
  st.maxHp = Math.round(st.maxHp * (o.hpMul || 0.7)); e.st = st; e.lv = lv; e.maxHp = st.maxHp; e.hp = Math.max(1, e.maxHp * frac); if (e.mp == null) e.mp = st.maxMp; e.mp = Math.min(e.mp, st.maxMp);
  e.spd = 78 * (st.move || 1); e.poiseMax = e.maxHp * 0.3; e.poise = e.poiseMax;
  e.sklv = c.botc.skillLv || {}; const D2 = D.SKILLS;
  e.skills = Object.keys(e.sklv).filter(id => D2[id] && C.botOk(D2[id])).sort((a, b) => (e.sklv[b] - e.sklv[a]) || (a < b ? -1 : 1)).slice(0, 6);
  if (!st.wprof) st.wprof = ({ archer: 'bow', mage: 'staff', priest: 'mace', assassin: 'katar', monk: 'fist' })[rec.cls] || 'sword';
}

/* ---- the fighter entity (public) ---- */
Bots.makeFighter = function (rec, o) {
  if (typeof rec === 'string') rec = Bots.get(rec); if (!rec) return null; o = o || {};
  const e = { kind: 'bot', pb: true, rec, id0: 'bot', team: o.team != null ? o.team : 0, r: 4.5, cls: rec.cls, x: num(o.x), y: num(o.y), vx: 0, vy: 0, kx: 0, ky: 0, face: Math.random() * 6.28, hp: 1, maxHp: 1, status: {}, flash: 0, stagger: 0, iframes: 0, dead: false, ph: Math.random() * 6, cd: {}, act: null, stun: 0, broken: 0,
    def: { ele: 'phys', pal: [(D.CLASSES[rec.cls] || {}).color || '#ccc'] }, dodgeCd: 0, dodgeAge: 9, cdA: 0.4 + Math.random() * 0.6, wcol: '#ddd', opts: o, onDeath: o.onDeath || null, mp: null };
  applyStats(e, false); e.hp = e.maxHp; e.mp = e.st.maxMp;
  e.bb = { mode: o.ai === 'town' ? 'tidle' : 'roam', t: Math.random() * 2, goal: null, path: null, pi: 0, pt: 0, tgt: null, tt: 0, pots: 3 + Math.floor(Math.random() * 3), potT: 60, potCd: 0, flee: 0, combo: 0, comboT: 0, sayT: rnd(8, 40), stuckT: 0, stuck: 0, lx: e.x, ly: e.y, aggro: o.aggro || 0, ai: o.ai || 'field', rest: 0, strafe: Math.random() < 0.5 ? 1 : -1, st: 0 };
  e.bubble = null; rec.ent = e; rec.live = true;
  if (o.push !== false) G.ents.push(e);
  Bots.emit('spawn', rec, e);
  return e;
};
Bots.clearLive = function () {
  for (let i = G.ents.length - 1; i >= 0; i--) if (G.ents[i].pb) G.ents.splice(i, 1);
  for (const r of Bots.roster) { r.live = false; r.ent = null; }
  pres.slots = [];
};

/* ---- movement / path finding ---- */
function step(e, dx, dy) {
  const m = G.map, r = Math.min(e.r, 6) * 0.85, inBad = blk(m, e.x, e.y, r);
  if (dx) { const nx = e.x + dx; if (inBad || !blk(m, nx, e.y, r)) e.x = nx; }
  if (dy) { const ny = e.y + dy; if (inBad || !blk(m, e.x, ny, r)) e.y = ny; }
}
function lineClear(x0, y0, x1, y1) {
  const m = G.map, d = hyp(x1 - x0, y1 - y0); if (d < 4) return true; const n = Math.ceil(d / 6);
  for (let i = 1; i <= n; i++) { const t = i / n; if (blk(m, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 3.2)) return false; }
  return true;
}
let vis = null, prv = null, que = null, vgen = 0, vmap = null;
function findPath(x0, y0, x1, y1) {
  const m = G.map, w = m.w, h = m.h;
  if (vmap !== m || !vis || vis.length !== w * h) { vis = new Int32Array(w * h); prv = new Int32Array(w * h); que = new Int32Array(w * h); vmap = m; vgen = 0; }
  vgen++; const pass = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (m.t[y * w + x] === 0 || m.t[y * w + x] === 4);
  const sx = clamp(Math.floor(x0 / TS), 0, w - 1), sy = clamp(Math.floor(y0 / TS), 0, h - 1); let gx = clamp(Math.floor(x1 / TS), 0, w - 1), gy = clamp(Math.floor(y1 / TS), 0, h - 1);
  if (!pass(gx, gy)) { let f = false; for (let rad = 1; rad <= 4 && !f; rad++) for (let dy = -rad; dy <= rad && !f; dy++) for (let dx = -rad; dx <= rad; dx++) if (pass(gx + dx, gy + dy)) { gx += dx; gy += dy; f = true; break; } if (!f) return null; }
  let qh = 0, qt = 0, best = sy * w + sx, bd = 1e9, found = false; const si = sy * w + sx, gi = gy * w + gx;
  que[qt++] = si; vis[si] = vgen; prv[si] = -1; let ex = 0;
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DY = [0, 0, 1, -1, 1, -1, 1, -1];
  while (qh < qt && ex < 2600) {
    const ci = que[qh++]; ex++; if (ci === gi) { found = true; best = ci; break; }
    const cx = ci % w, cy = (ci / w) | 0, dd = Math.abs(cx - gx) + Math.abs(cy - gy); if (dd < bd) { bd = dd; best = ci; }
    for (let k = 0; k < 8; k++) {
      const nx = cx + DX[k], ny = cy + DY[k]; if (!pass(nx, ny)) continue; const ni = ny * w + nx; if (vis[ni] === vgen) continue;
      if (k >= 4 && (!pass(cx + DX[k], cy) || !pass(cx, cy + DY[k]))) continue;
      vis[ni] = vgen; prv[ni] = ci; que[qt++] = ni;
    }
  }
  const out = []; for (let i = best; i >= 0 && i !== si; i = prv[i]) out.push({ x: (i % w + 0.5) * TS, y: (((i / w) | 0) + 0.5) * TS }); out.reverse();
  return out.length ? out : null;
}
function moveToward(e, tx, ty, dt, mul) {
  const b = e.bb; let gx = tx, gy = ty;
  if (!lineClear(e.x, e.y, tx, ty)) {
    b.pt -= dt;
    if (!b.path || b.pt <= 0 || hyp(b.pgx - tx, b.pgy - ty) > 26) { b.path = findPath(e.x, e.y, tx, ty); b.pi = 0; b.pt = 1.1; b.pgx = tx; b.pgy = ty; }
    const P = b.path;
    if (P && P.length) {
      while (b.pi < P.length - 1 && hyp(P[b.pi].x - e.x, P[b.pi].y - e.y) < 6) b.pi++;
      let j = Math.min(P.length - 1, b.pi + 3); while (j > b.pi && !lineClear(e.x, e.y, P[j].x, P[j].y)) j--;
      gx = P[j].x; gy = P[j].y;
    }
  } else b.path = null;
  const a = Math.atan2(gy - e.y, gx - e.x), sp = e.spd * C.speedMul(e) * (mul || 1);
  step(e, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt); e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; return a;
}
function moveAway(e, fx, fy, dt, mul) {
  const base = Math.atan2(e.y - fy, e.x - fx), sp = e.spd * C.speedMul(e) * (mul || 1);
  for (const off of [0, 0.7, -0.7, 1.4, -1.4]) { const a = base + off, nx = e.x + Math.cos(a) * 7, ny = e.y + Math.sin(a) * 7; if (!blk(G.map, nx, ny, 3.5)) { step(e, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt); e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp; return; } }
}

/* ---- chat bubbles ---- */
let lastSay = -99;
function lineOf(topic) { const L = SB.BOTLINES && SB.BOTLINES[topic]; if (!L) return null; const l = rpick(L); return l[SB.settings && SB.settings.lang === 'th' ? 1 : 0] || l[0]; }
Bots.say = function (e, topicOrText, force) {
  if (!e || e.dead) return; if (!force && (G.time - lastSay < Math.max(3.2, 1.6 * pres.slots.length) || (e.bubble && e.bubble.until > G.time))) return;
  const txt = (SB.BOTLINES && SB.BOTLINES[topicOrText]) ? lineOf(topicOrText) : String(topicOrText); if (!txt) return;
  lastSay = G.time; e.bubble = { txt, until: G.time + 3.6 };
  if (e.team === 0 && G.p && hyp(G.p.x - e.x, G.p.y - e.y) < 260 && SB.UI && SB.UI.log) SB.UI.log((e.rec.guildTag ? '[' + e.rec.guildTag + '] ' : '') + e.rec.name + ' (BOT): ' + txt, '#9fc4ff');
  Bots.emit('chat', e.rec, txt);
};

/* ---- targeting / actions ---- */
function foeOf(e, rng, cur) {
  let best = null, bs = rng;
  for (const f of G.ents) {
    if (f.dead || f.team === e.team || f.nohit || f.kind === 'dummy' || f.kind === 'npc') continue;
    if (e.team === 0 && f.kind === 'boss' && f.hp < f.maxHp * 0.12) continue;
    if (f === e.bb.ign && G.time < e.bb.ignT) continue;
    const d0 = hyp(f.x - e.x, f.y - e.y); if (d0 >= bs + 30) continue;
    const d = d0 - (f === cur ? 24 : 0) - (f.kind === 'boss' && e.rec.pers === 'boss' ? 30 : 0); if (d >= bs) continue;
    if (d0 > 48 && !lineClear(e.x, e.y, f.x, f.y)) continue; // no fighting through walls
    bs = d; best = f;
  }
  return best;
}
function actTick(e, dt) {
  const a = e.act; a.t += dt;
  if (!a.done && a.t >= a.at) { a.done = true; if (a.fn) { try { a.fn(); } catch (er) { if (SB.dbgFx) console.error(er); } } }
  if (a.t >= a.dur) e.act = null;
}
function drink(e) {
  const b = e.bb; b.pots--; b.potCd = 7; C.heal(e, e.maxHp * (0.35 + Math.random() * 0.2)); C.fxRing(e.x, e.y, 10, '#f66', 0.3); C.text(e.x, e.y - 14, '+', '#6f6', false);
}
function tryDodge(e) {
  if (e.dodgeCd > 0 || e.rec.pers === 'social' && Math.random() < 0.5) return false;
  for (const tl of G.tele) {
    if (tl.team === e.team || tl.t > 0.5 || tl['_d' + e.rec.id]) continue; let hit = false;
    const d = hyp(tl.x - e.x, tl.y - e.y);
    if (tl.shape === 'circle') hit = d <= tl.r + e.r + 6; else if (tl.shape === 'cone') hit = d <= tl.r + 8 && Math.abs(U.angDiff(tl.ang, Math.atan2(e.y - tl.y, e.x - tl.x))) < tl.arc * PI / 360 + 0.3; else hit = d <= tl.r + 8;
    if (!hit) continue; tl['_d' + e.rec.id] = true; if (Math.random() > (e.opts && e.opts.skill != null ? 0.15 + 0.65 * e.opts.skill : 0.55)) continue;
    const away = Math.atan2(e.y - tl.y, e.x - tl.x), da = tl.shape === 'circle' ? away : tl.ang + (Math.random() < 0.5 ? 1.57 : -1.57);
    e.dash = { t: 0.22, vx: Math.cos(da) * 220, vy: Math.sin(da) * 220, o: null, hit: new Set(), r: 0 }; e.iframes = 0.24; e.dodgeAge = 0; e.dodgeCd = 1.5 + Math.random() * 1.5;
    e.act = { type: 'dodge', t: 0, dur: 0.24, at: 99, ang: da }; C.burst(e.x, e.y + 3, '#aaa', 4, 30); return true;
  }
  return false;
}
function doAttack(e, tgt, d, ang) {
  const b = e.bb, wt = D.WTYPE[e.st.wprof] || D.WTYPE.sword;
  if (Math.random() < (e.opts && e.opts.skill != null ? 0.35 + 0.6 * e.opts.skill : 0.6)) for (const id of e.skills) {
    const def = D.SKILLS[id], lv = e.sklv[id] || 1; if ((e.cd[id] || 0) > 0 || e.mp < def.mp) continue;
    const q = C.skillParams(def, lv), reach = q.r || q.dist || q.len || (q.kind === 'proj' ? 140 : 100);
    if (d <= reach + (q.kind === 'ground' ? 40 : 0) && (q.kind !== 'dash' || d > 40)) {
      e.mp -= def.mp; e.cd[id] = C.skillCd(e, def, lv); e.face = ang;
      e.act = { type: 'skill', t: 0, dur: def.cast + 0.15, at: def.cast, ang, id, lv, fn: () => { const a2 = tgt && !tgt.dead ? Math.atan2(tgt.y - e.y, tgt.x - e.x) : ang; C.execSkill(e, id, lv, a2, tgt ? tgt.x : e.x + Math.cos(a2) * 40, tgt ? tgt.y : e.y + Math.sin(a2) * 40); } };
      try { if (SB.FX && SB.FX.V && SB.FX.V.start) SB.FX.V.start(e, id, def, lv, e.act); } catch (er) { }
      e.cdA = 0.7 + Math.random() * 0.5; return true;
    }
  }
  const reach = wt.proj ? 150 : wt.reach + (tgt.r || 5) + 2;
  if (d <= reach) {
    const n = wt.mul.length, idx = b.comboT > 0 ? b.combo % n : 0; b.combo = idx + 1; b.comboT = 0.9; const dur = wt.dur / (e.st.aspd || 1); e.face = ang;
    e.act = { type: 'attack', t: 0, dur, at: dur * 0.4, ang, idx, fn: () => {
      const a2 = tgt && !tgt.dead ? Math.atan2(tgt.y - e.y, tgt.x - e.x) : ang, o = { mul: wt.mul[idx], ele: 'phys', mag: wt.mag, kb: idx === n - 1 ? 40 : 15, basic: true };
      if (wt.proj) C.shoot(e, e.x + Math.cos(a2) * 6, e.y - 2 + Math.sin(a2) * 6, a2, o, { speed: wt.speed, life: wt.range / wt.speed, col: wt.mag ? '#ff9be8' : '#e8e0c0', kind: wt.proj });
      else { C.fxArc(e.x, e.y, a2, wt.reach, wt.arc, idx === n - 1 ? '#ffe9a8' : '#fff', 0.15); for (const f of G.ents) if (!f.dead && f.team !== e.team && !f.nohit && f.kind !== 'dummy' && C.inCone(e, f, a2, wt.arc, wt.reach)) C.hit(e, f, o); }
    } };
    e.cdA = dur + 0.12 + Math.random() * 0.3; return true;
  }
  return false;
}

/* ---- goals ---- */
function pickGoal(e) {
  const m = G.map, b = e.bb, p = G.p; const r = Math.random();
  if (e.opts && e.opts.pvp) { let best = null, bd = 1e9; for (const f of G.ents) { if (f.dead || f.team === e.team || f.nohit || !(f.kind === 'bot' || f.kind === 'player')) continue; const d = hyp(f.x - e.x, f.y - e.y); if (d < bd) { bd = d; best = f; } } if (best) return { x: best.x, y: best.y }; return { x: m.pw / 2, y: m.ph / 2 }; }
  const P = e.rec.pers;
  if (P === 'social' && p && !p.dead && r < 0.35 && hyp(p.x - e.x, p.y - e.y) < 500) { const a = Math.random() * 6.28; return { x: p.x + Math.cos(a) * 46, y: p.y + Math.sin(a) * 46 }; }
  if (G.boss && !G.boss.dead && (P === 'boss' || P === 'dungeon' || r < 0.5)) return { x: G.boss.x, y: G.boss.y };
  if (r < 0.7) { let pick = null, n = 0; for (const f of G.ents) if (!f.dead && f.team !== e.team && (f.kind === 'enemy') && hyp(f.x - e.x, f.y - e.y) < 420) { if (Math.random() < 1 / (++n)) pick = f; } if (pick) return { x: pick.x, y: pick.y }; }
  if (m.spawns && m.spawns.length) { const s = rpick(m.spawns); if (s) return { x: s.x + rnd(-24, 24), y: s.y + rnd(-24, 24) }; }
  return { x: e.x + rnd(-120, 120), y: e.y + rnd(-90, 90) };
}

/* ---- the brain ---- */
function think(e, dt) {
  if (e.dead || !e.bb) return; const b = e.bb, p = G.p;
  e.vx = e.vy = 0;
  if (G.run && G.run.pvp && G.run.cd > 0) return; /* pvp countdown: everybody waits at the spawn */
  if (p && !(e.opts && e.opts.pvp)) { const dpl = hyp(p.x - e.x, p.y - e.y); if (dpl > 520 && e.team === 0) { b.acc = (b.acc || 0) + dt; if (b.acc < 0.35) return; dt = b.acc; b.acc = 0; } }
  e.cdA -= dt; e.dodgeCd -= dt; e.dodgeAge += dt; b.potCd -= dt; b.comboT -= dt; b.flee -= dt; b.potT -= dt; b.sayT -= dt;
  if (e.iframes > 0) e.iframes = Math.max(0, e.iframes - dt);
  for (const k in e.cd) if (e.cd[k] > 0) e.cd[k] -= dt;
  e.mp = Math.min(e.st.maxMp, e.mp + 3 * dt);
  if (b.potT <= 0) { b.potT = 70; if (b.pots < 5) b.pots++; }
  if (G.time - (e.lastHit || -99) > 5) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.006 * dt);
  if (!C.canAct(e)) return; if (e.dash) return;
  if (e.act) { actTick(e, dt); return; }
  if (b.ai === 'town') return townThink(e, dt);
  const hpf = e.hp / e.maxHp, ranged = !!(D.WTYPE[e.st.wprof] || {}).proj;
  // retarget
  b.tt -= dt;
  if (b.tt <= 0 || (b.tgt && b.tgt.dead)) { b.tt = e.opts && e.opts.skill != null ? 0.5 - 0.3 * e.opts.skill : 0.3; const rng = b.aggro || (ranged ? 175 : 150); b.tgt = foeOf(e, b.mode === 'rest' ? rng * 0.6 : rng, b.tgt); }
  const tgt = b.tgt;
  if (tgt && !tgt.dead) {
    const d = hyp(tgt.x - e.x, tgt.y - e.y), ang = Math.atan2(tgt.y - e.y, tgt.x - e.x); e.face = ang; b.mode = 'fight';
    if (b.lastT !== tgt) { b.lastT = tgt; b.tgtT = 0; b.tgtHp = tgt.hp; } b.tgtT += dt;
    if (b.tgtT > 6) { if (tgt.hp >= b.tgtHp - 1) { b.ign = tgt; b.ignT = G.time + 10; b.tgt = null; b.path = null; b.goal = null; b.stuck = 0; } b.tgtT = 0; b.tgtHp = tgt.hp; }
    if (hpf < 0.42 && b.pots > 0 && b.potCd <= 0) { drink(e); return; }
    if (hpf < 0.25 && b.flee <= 0 && e.team === 0 && Math.random() < 0.4) { b.flee = 2.2; if (Math.random() < 0.5) Bots.say(e, 'heal'); }
    if (tryDodge(e)) return;
    if (b.flee > 0) { moveAway(e, tgt.x, tgt.y, dt, 1.1); return; }
    if (e.cdA <= 0 && doAttack(e, tgt, d, ang)) return;
    if (ranged) {
      if (d < 52) moveAway(e, tgt.x, tgt.y, dt, 1);
      else if (d > 125) moveToward(e, tgt.x, tgt.y, dt, 1);
      else { const sa = ang + 1.57 * b.strafe; step(e, Math.cos(sa) * e.spd * 0.4 * dt, Math.sin(sa) * e.spd * 0.4 * dt); e.vx = Math.cos(sa) * 20; e.vy = Math.sin(sa) * 20; if (Math.random() < dt * 0.4) b.strafe = -b.strafe; }
    } else {
      if (d > 20) moveToward(e, tgt.x, tgt.y, dt, 1);
      else { const sa = ang + 1.57 * b.strafe; step(e, Math.cos(sa) * e.spd * 0.3 * dt, Math.sin(sa) * e.spd * 0.3 * dt); if (Math.random() < dt * 0.5) b.strafe = -b.strafe; }
    }
    return;
  }
  // no target: out of combat behaviour
  if (b.mode === 'fight') { b.mode = 'roam'; b.goal = null; b.t = 0.4; if (Math.random() < 0.25) Bots.say(e, 'gg'); }
  if (e.opts && e.opts.pvp) { if (b.mode === 'rest' || b.mode === 'idle') b.mode = 'roam'; }
  else if (hpf < 0.7 && b.mode !== 'rest' && Math.random() < dt * 0.5) { b.mode = 'rest'; b.rest = rnd(4, 8); if (Math.random() < 0.5) Bots.say(e, 'rest'); }
  if (b.mode === 'rest') { b.rest -= dt; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * 0.05 * dt); e.mp = Math.min(e.st.maxMp, e.mp + e.st.maxMp * 0.08 * dt); if (b.rest <= 0 || e.hp >= e.maxHp * 0.95) { b.mode = 'roam'; b.goal = null; } }
  else if (b.mode === 'idle') { b.t -= dt; if (b.t <= 0) { b.mode = 'roam'; b.goal = null; } }
  else {
    if (!b.goal || b.t <= 0) { b.goal = pickGoal(e); b.t = e.opts && e.opts.pvp ? 0.7 : rnd(5, 10); b.stuck = 0; }
    b.t -= dt; const gd = hyp(b.goal.x - e.x, b.goal.y - e.y);
    if (gd < 12) { b.goal = null; if (Math.random() < 0.5) { b.mode = 'idle'; b.t = rnd(1.5, 5); } }
    else { e.face = moveToward(e, b.goal.x, b.goal.y, dt, 0.85); }
    // anti-stuck
    b.stuckT += dt; if (b.stuckT > 1.4) { b.stuckT = 0; if (hyp(e.x - b.lx, e.y - b.ly) < 5 && b.goal) { b.stuck++; b.goal = pickGoal(e); b.path = null; if (b.stuck >= 4) { warpSafe(e); b.stuck = 0; } } else b.stuck = 0; b.lx = e.x; b.ly = e.y; }
  }
  if (b.sayT <= 0) { b.sayT = rnd(35, 80) / PERS[e.rec.pers].say; if (Math.random() < 0.55) Bots.say(e, e.rec.pers === 'boss' ? 'lfg_boss' : e.rec.pers === 'dungeon' ? 'lfg_dun' : rpick(['greet', 'warn', 'laugh', 'loot'])); }
}
function warpSafe(e) { // last-resort unstick: hop to a free spot near a spawn
  const m = G.map, tries = []; if (m.spawns) for (const s of m.spawns) tries.push(s); for (let i = 0; i < 12; i++) { const s = tries.length ? rpick(tries) : { x: e.x, y: e.y }; const x = s.x + rnd(-20, 20), y = s.y + rnd(-20, 20); if (freeAt(x, y, 4)) { e.x = x; e.y = y; return; } }
}

/* ---- town life: idle / walk / shop / spar ---- */
function townThink(e, dt) {
  const b = e.bb, m = G.map; b.t -= dt;
  if (b.mode === 'tidle') {
    e.vx = e.vy = 0; if (b.t > 0) { if (b.sayT <= 0) { b.sayT = rnd(30, 70); Bots.say(e, rpick(['trade', 'greet', 'lfg_boss', 'lfg_dun', 'laugh'])); } return; }
    const r = Math.random();
    if (r < 0.5) { b.mode = 'twalk'; b.goal = townPoint(e); }
    else if (r < 0.75 && m.npcs && m.npcs.length) { const n = rpick(m.npcs.filter(x => !x.dummy)) || m.npcs[0]; b.mode = 'twalk'; b.goal = { x: (n.x + 0.5) * TS + rnd(-14, 14), y: (n.y + 0.5) * TS + rnd(14, 22) }; b.shop = true; }
    else { const o = G.ents.find(x => x !== e && x.pb && x.bb && x.bb.ai === 'town' && x.bb.mode === 'tidle' && !x.dead); if (o && hyp(o.x - e.x, o.y - e.y) < 220) { b.mode = 'spar'; b.partner = o; b.t = rnd(6, 10); o.bb.mode = 'spar'; o.bb.partner = e; o.bb.t = b.t; Bots.say(e, 'spar'); } else { b.t = rnd(2, 5); } }
  } else if (b.mode === 'twalk') {
    const g = b.goal || (b.goal = townPoint(e)); if (hyp(g.x - e.x, g.y - e.y) < 10) { b.mode = 'tidle'; b.t = rnd(3, 9); b.goal = null; b.shop = false; return; }
    e.face = moveToward(e, g.x, g.y, dt, 0.6); b.stuckT += dt; if (b.stuckT > 1.6) { b.stuckT = 0; if (hyp(e.x - b.lx, e.y - b.ly) < 4) { b.mode = 'tidle'; b.t = 1; b.goal = null; } b.lx = e.x; b.ly = e.y; }
  } else if (b.mode === 'spar') {
    const o = b.partner; if (!o || o.dead || b.t <= 0 || !o.bb || o.bb.mode !== 'spar') { b.mode = 'tidle'; b.t = rnd(2, 6); b.partner = null; return; }
    const d = hyp(o.x - e.x, o.y - e.y), ang = Math.atan2(o.y - e.y, o.x - e.x); e.face = ang;
    if (d > 30) { moveToward(e, o.x, o.y, dt, 0.7); return; }
    b.st -= dt; if (b.st <= 0) { b.st = rnd(1.1, 1.8); const wt = D.WTYPE[e.st.wprof] || D.WTYPE.sword; e.act = { type: 'attack', t: 0, dur: wt.dur, at: wt.dur * 0.4, ang, idx: Math.random() < 0.3 ? 2 : 0, fn: () => { C.fxArc(e.x, e.y, ang, wt.reach, wt.arc, '#fff', 0.15); if (Math.random() < 0.5) C.burst((e.x + o.x) / 2, (e.y + o.y) / 2, '#ddd', 3, 40); } }; }
  }
}
function townPoint(e) { const m = G.map; const sp = m.spawn || { x: m.pw / 2, y: m.ph / 2 }; for (let i = 0; i < 10; i++) { const x = sp.x + rnd(-260, 260), y = sp.y + rnd(-180, 220); if (freeAt(x, y, 4)) return { x, y }; } return { x: e.x, y: e.y }; }
Bots.think = guard(think, 'think');



/* ---- combat hooks (wrap, never edit combat.js) ---- */
const pres = { zone: null, kind: null, slots: [], churnT: 30, chkT: 1, band: null };
const _hit = C.hit, _die = C.die, _ke = C.killEnemy, _txt = C.text;
C.hit = function (att, tgt, o) {
  if (att && tgt) {
    if (tgt.kind === 'enemy' || tgt.kind === 'boss') {
      if (att.kind === 'player' || att.kind === 'merc') tgt._pdmg = G.time;
      else if (att.pb && att.team === 0 && tgt.kind === 'boss' && tgt.hp < tgt.maxHp * 0.12) return 0; // bots never land the last 12% of a boss
    }
    if ((att.pb || tgt.pb) && G.p) { const q = hyp(G.p.x - tgt.x, G.p.y - tgt.y) > 120; if (q) { Bots._q = true; try { return _hit.apply(this, arguments); } finally { Bots._q = false; } } }
  }
  return _hit.apply(this, arguments);
};
C.text = function (x, y, t, c, big) { if (Bots._q && !big) return; return _txt.apply(this, arguments); };
C.die = function (e, att, o) { if (e && e.pb && e.kind === 'bot') return onBotDeath(e, att, o); return _die.apply(this, arguments); };
C.killEnemy = function (e, att, o) {
  if (att && att.pb && att.kind === 'bot') {
    const boss = e.kind === 'boss'; try { creditBot(att, e, boss); } catch (er) { console.error(er); }
    const pdmg = G.time - (e._pdmg == null ? -99 : e._pdmg) <= (boss ? 30 : 8);
    if (!pdmg && !boss) { e._botOnly = true; // bot-only kill: no XP / gold / loot for the player (documented rule), the spawn still recycles
      try { SB.FX.onKill(e, false); } catch (er) { }
      if (e.spawnIdx != null && G.map.id !== 'dungeon' && G.map.id !== 'world') G.respawn.push({ t: 30, idx: e.spawnIdx });
      return;
    }
  }
  return _ke.apply(this, arguments);
};
function creditBot(att, e, boss) {
  const rec = att.rec; if (!rec || att.team !== 0) return; const d = e.def || {};
  let xp = boss ? expNeed(Math.min(rec.lv, maxLv() - 1)) * 0.12 : (d.xp || 4) * (1 + 0.3 * (e.lv - 1)) * (e.elite ? 4 : 1);
  if (rec.lv > e.lv + 5) xp *= 0.5; rec.stats.kills++; grantXp(rec, xp, false);
  const g = boss ? 200 + e.lv * 30 : rnd(d.gold ? d.gold[0] : 5, d.gold ? d.gold[1] : 9) * (1 + 0.15 * (e.lv - 1)) * (e.elite ? 3 : 1); Bots.addGold(rec, g);
  if (boss) { rec.stats.boss++; rec.gear = Math.min(100, rec.gear + 0.3); pushFeed(rec, 'boss'); Bots.emit('bossdown', rec, e); }
  Bots.emit('kill', rec, e, att); dirty = true;
}
function onBotDeath(e, att, o) {
  if (e.dead) return; e.dead = true; e.hp = 0; e.fadeMax = e.fade = 0.6; e.act = null; e.dash = null;
  const rec = e.rec; if (rec && e.team === 0) { rec.stats.deaths++; rec.gold = Math.floor(rec.gold * 0.97); dirty = true; }
  C.burst(e.x, e.y, '#9bf', 8, 60); if (inG() && hyp(G.p.x - e.x, G.p.y - e.y) < 200 && e.team === 0 && Math.random() < 0.6) { e.bubble = { txt: lineOf('ouch'), until: G.time + 1.6 }; }
  if (att && att.pb && att.rec && att.team !== e.team) { try { creditBot(att, e, false); } catch (er) { } }
  Bots.emit('death', rec, e, att);
  if (e.onDeath) { try { e.onDeath(e, att); } catch (er) { console.error(er); } }
}
Bots.on('levelup', rec => { const e = rec.ent; if (e && !e.dead && inG() && hyp(G.p.x - e.x, G.p.y - e.y) < 300) { C.fxRing(e.x, e.y, 14, '#ffd23f', 0.5); C.text(e.x, e.y - 18, T('bot_lv') + ' ' + rec.lv, '#ffd23f', true); Bots.say(e, 'lv'); } });

/* ---- presence: who stands in the map you are in ---- */
const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
function place(minD, kind) {
  const m = G.map, p = G.p; kind = kind || pres.kind;
  for (let i = 0; i < 40; i++) {
    let x, y;
    if (kind === 'town') { const sp = m.spawn || { x: m.pw / 2, y: m.ph / 2 }; x = sp.x + rnd(-300, 300); y = sp.y + rnd(-200, 230); }
    else if (kind === 'inst' && m.spawn) { x = m.spawn.x + rnd(-40, 40); y = m.spawn.y + rnd(-40, 40); }
    else if (m.spawns && m.spawns.length && Math.random() < 0.8) { const s = rpick(m.spawns); x = s.x + rnd(-28, 28); y = s.y + rnd(-28, 28); }
    else { x = p.x + rnd(-300, 300); y = p.y + rnd(-220, 220); }
    if (freeAt(x, y, 4.5) && hyp(p.x - x, p.y - y) >= minD) return { x, y };
  }
  for (let r = 40; r < 200; r += 20) for (let a = 0; a < 6.28; a += 0.8) { const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (freeAt(x, y, 4.5)) return { x, y }; }
  return { x: p.x + 30, y: p.y };
}
function choose(n, zid, band, exclude) {
  const now = Date.now(); const mid = band ? (band[0] + band[1]) / 2 : 0;
  const cand = Bots.roster.filter(r => !r.live && !(exclude && exclude.includes(r))).map(r => {
    let s = Math.random() * 2; if (band) s += (r.lv < band[0] ? band[0] - r.lv : r.lv > band[1] ? r.lv - band[1] : 0) * 3 + Math.abs(r.lv - mid) * 0.05;
    if (Bots.isOnline(r, now)) s -= 4; if (r.zone === zid) s -= 2; return { r, s };
  }).sort((a, b) => a.s - b.s);
  return cand.slice(0, n).map(c => c.r);
}
function addSlot(rec, zid, quiet) {
  const p = G.p, kind = pres.kind; const o = { team: 0, ai: kind === 'town' ? 'town' : 'field', managed: true }; if (pres.band && kind !== 'town') o.lvMap = pres.band.slice();
  const pos = place(kind === 'field' ? (quiet ? 120 : 220) : 0); o.x = pos.x; o.y = pos.y;
  if (!Bots.isOnline(rec)) { rec.wake = Date.now() + rnd(30, 90) * 60000; if (!quiet) { if (SB.UI && SB.UI.log && p && hyp(p.x - pos.x, p.y - pos.y) < 400) SB.UI.log(T('bot_feed_in', { n: rec.name }), '#8fb4e8'); } }
  rec.zone = zid; const e = Bots.makeFighter(rec, o); if (!e) return null; e.managed = true; const s = { rec, ent: e, opts: o, resp: 0 }; pres.slots.push(s); return s;
}
function onEnter(zid) {
  if (G.run && G.run.pvp) { pres.slots = []; pres.kind = null; pres.zone = zid; return; } /* pvp matches manage their own fighters */
  Bots.clearLive(); pres.zone = zid; pres.kind = null; pres.band = null; pres.churnT = rnd(25, 60);
  if (!inG()) return; const Z = D.ZONES[zid]; if (!Z) return; const run = G.run || {};
  if (run.noBots || run.zone === 'arena' || zid === 'arena') return;
  let n = 0;
  if (zid === 'town') { pres.kind = 'town'; n = clamp(Math.round(Math.max(Bots.onlineCount() / 28, Bots.zoneOnline('town') / 5)) + rint(0, 2), 4, 12); }
  else if (zid === 'dungeon' || zid === 'world') { const b = D.BOSSES[run.boss || Z.boss]; const bl = b && b.lv ? b.lv[run.diff || 0] : (Z.lv ? Z.lv[1] : 10); pres.kind = 'inst'; pres.band = [Math.max(1, bl - 3), bl + 1]; n = zid === 'world' ? 3 : rint(2, 3); }
  else if (Z.kind === 'field' && Z.lv) { pres.kind = 'field'; pres.band = [Z.lv[0], Z.lv[1]]; n = clamp(Math.round(Bots.zoneOnline(zid) / 3) + rint(0, 1), 2, 7) + ((Z.w || 0) * (Z.h || 0) > 9000 ? 1 : 0); }
  else return;
  for (const r of choose(n, zid, pres.band)) addSlot(r, zid, true);
}
function rePop() { // dungeon next room: the room was rebuilt, bring the runners along
  if (pres.kind !== 'inst') return; for (const s of pres.slots) { if (s.ent && s.ent.dead) continue; const pos = place(0); const o = Object.assign({}, s.opts, { x: pos.x, y: pos.y }); s.opts = o; s.ent = Bots.makeFighter(s.rec, o); if (s.ent) s.ent.managed = true; }
}
function mgr(dt) {
  if (!inG()) return;
  pres.chkT -= dt; if (pres.chkT <= 0) { pres.chkT = 1; for (const r of Bots.roster) if (r.live && !pres.slots.some(s => s.rec === r) && (!r.ent || !G.ents.includes(r.ent))) { r.live = false; r.ent = null; } }
  if (!pres.kind) return;
  for (const s of pres.slots) {
    if (s.ent && s.ent.dead && !s.resp) s.resp = G.time + rnd(9, 15);
    if (s.resp && G.time >= s.resp) { s.resp = 0; const pos = place(pres.kind === 'field' ? 160 : 0, pres.kind); const o = Object.assign({}, s.opts, { x: pos.x, y: pos.y }); s.opts = o; s.ent = Bots.makeFighter(s.rec, o); if (s.ent) s.ent.managed = true; }
  }
  pres.churnT -= dt;
  if (pres.churnT <= 0 && pres.slots.length) { // somebody leaves, somebody else shows up (always far from you)
    pres.churnT = rnd(40, 95); const p = G.p;
    const out = pres.slots.filter(s => s.ent && !s.ent.dead && hyp(p.x - s.ent.x, p.y - s.ent.y) > 240);
    if (out.length && pres.kind !== 'inst') { const s = rpick(out); s.ent.dead = true; s.ent.fade = 0; s.rec.live = false; s.rec.ent = null; pres.slots.splice(pres.slots.indexOf(s), 1); const nr = choose(1, pres.zone, pres.band, pres.slots.map(x => x.rec))[0]; if (nr) addSlot(nr, pres.zone, false); }
  }
}
{ const _fu = SB.FX.update; SB.FX.update = function () { const r = _fu.apply(this, arguments); try { mgr(arguments[0]); } catch (e) { if (!Bots._w2) { Bots._w2 = 1; console.error('[bots:mgr]', e); } } return r; }; }
{ const Game = SB.Game, _ez = Game.enterZone, _nr = Game.nextRoom;
  Game.enterZone = function () { const r = _ez.apply(this, arguments); try { onEnter(G.zone); } catch (e) { console.error('[bots:enter]', e); } return r; };
  if (_nr) Game.nextRoom = function () { const r = _nr.apply(this, arguments); try { rePop(); } catch (e) { console.error('[bots:room]', e); } return r; };
}
Object.defineProperty(Bots, 'live', { get: () => pres.slots, configurable: true });
Bots.liveEnts = () => G.ents.filter(e => e.pb && !e.dead);
Bots.spawn = function (rec, x, y, o) { if (typeof rec === 'string') rec = Bots.get(rec); if (!rec || !inG()) return null; if (rec.live && rec.ent) { rec.ent.dead = true; rec.ent.fade = 0; rec.live = false; } const e = Bots.makeFighter(rec, Object.assign({ team: 0, x, y, ai: G.map.id === 'town' ? 'town' : 'field' }, o || {})); return e; };
/* ================= PART C: nameplates, roster panel, GM tab, styles ================= */
{ const css = `
.botmk{display:inline-block;background:#24477a;color:#cfe6ff;border:1px solid #0b1a30;border-radius:3px;padding:0 .3em;margin-right:.3em;font-size:.72em;font-weight:700;letter-spacing:.05em;vertical-align:middle;line-height:1.35}
#botlab{position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;will-change:transform}
#botlab .bpl{position:absolute;transform:translate(-50%,-100%);text-align:center;white-space:nowrap;font-size:.68em;line-height:1.15;display:flex;flex-direction:column;align-items:center;pointer-events:none}
#botlab .bpl .nm{text-shadow:0 0 3px #000,0 0 3px #000,0 0 2px #000;color:#e6eeff}
#botlab .bpl .nm em{font-style:normal;color:#ffe08a;margin-left:.3em}#botlab .bpl .nm .gt{color:#9fd3ff;margin-right:.2em}
#botlab .bpl.foe .nm{color:#ffb4b4}#botlab .bpl.foe .botmk{background:#7a2424;color:#ffd6d6}
#botlab .bpl .hp{width:2.8em;height:3px;background:#2a0a0a;box-shadow:0 0 0 1px #000;margin-top:1px}#botlab .bpl .hp u{display:block;height:100%;background:#4fbf5a;text-decoration:none}
#botlab .bpl .bub{background:#f2ecd8;color:#221c12;border-radius:4px;padding:.05em .4em;margin-bottom:2px;box-shadow:0 0 0 1px #000;max-width:13em;white-space:normal;font-size:1.05em;display:none}
.botlist{display:flex;flex-direction:column;gap:2px;margin-top:.4em}
.botrow{display:grid;grid-template-columns:.7em 3.2em minmax(7em,1.6fr) 1.2fr 7.4em 4.6em 1.2fr;gap:.5em;align-items:center;padding:.22em .4em;background:#14100c;border:1px solid #2a2018;cursor:pointer;font-size:.86em}
.botrow:hover{border-color:#6a5238}.botrow.sel{border-color:#d9b36a;background:#1c150e}.botrow .od{width:.55em;height:.55em;border-radius:50%;background:#444}.botrow .od.on{background:#5c5;box-shadow:0 0 4px #5c5}
.botdet{background:#14100c;border:1px solid #3a2d20;padding:.5em .7em;margin-top:.5em;display:grid;grid-template-columns:repeat(auto-fill,minmax(11em,1fr));gap:.2em .8em;font-size:.88em}
.gmbotrow{display:flex;gap:.4em;align-items:center;padding:.15em .3em;border-bottom:1px solid #2a2018;font-size:.9em}.gmbotrow b{flex:1;min-width:8em}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); }

/* ---- DOM overlay (crisp text, Thai-safe): one plate per live bot, positioned from world coords once per frame ---- */
let cont = null; const plates = new Map(); let pgen = 0;
function ensureCont() { if (cont) return cont; cont = document.createElement('div'); cont.id = 'botlab'; const lab = document.getElementById('labels'); if (lab && lab.after) lab.after(cont); else document.body.appendChild(cont); return cont; }
function mkPlate() {
  const d = document.createElement('div'); d.className = 'bpl'; d.innerHTML = '<div class="bub"></div><div class="nm"><i class="botmk">BOT</i><span class="gt"></span><b></b><em></em></div><div class="hp"><u></u></div>';
  return { d, bub: d.children[0], gt: d.querySelector('.gt'), nm: d.querySelector('b'), lv: d.querySelector('em'), hp: d.querySelector('u'), hpw: d.querySelector('.hp'), k: '', bt: '', hv: -1 };
}
function overlay() {
  if (!inG()) { if (cont) cont.style.display = 'none'; return; }
  const c = ensureCont(); c.style.display = '';
  const r = G.rect || SB.cv.getBoundingClientRect(), sx = r.width / G.W, sy = r.height / G.H, ccx = Math.round(G.cam.x), ccy = Math.round(G.cam.y);
  const tr = 'translate(' + Math.round(r.left - ccx * sx) + 'px,' + Math.round(r.top - ccy * sy) + 'px)'; if (c._tr !== tr) { c._tr = tr; c.style.transform = tr; }
  pgen++;
  for (const e of G.ents) {
    if (!e.pb || e.dead || !e.rec) continue; const px = (e.x - ccx), py = (e.y - ccy); if (px < -60 || py < -60 || px > G.W + 60 || py > G.H + 60) continue;
    let pl = plates.get(e); if (!pl) { pl = mkPlate(); plates.set(e, pl); c.appendChild(pl.d); }
    pl.g = pgen; const rec = e.rec;
    const k = rec.name + '|' + rec.guildTag + '|' + e.lv + '|' + e.team; if (pl.k !== k) { pl.k = k; pl.gt.textContent = rec.guildTag ? '[' + rec.guildTag + ']' : ''; pl.nm.textContent = rec.name; pl.lv.textContent = 'Lv ' + e.lv; pl.d.classList.toggle('foe', e.team === 1); }
    const hv = Math.round(e.hp / e.maxHp * 100); if (pl.hv !== hv) { pl.hv = hv; pl.hp.style.width = hv + '%'; pl.hpw.style.display = (hv >= 100 && e.team === 0) ? 'none' : ''; }
    const bt = e.bubble && e.bubble.until > G.time ? e.bubble.txt : ''; if (pl.bt !== bt) { pl.bt = bt; pl.bub.textContent = bt; pl.bub.style.display = bt ? 'block' : 'none'; }
    pl.d.style.left = Math.round(e.x * sx) + 'px'; pl.d.style.top = Math.round((e.y - 24) * sy) + 'px';
  }
  if (plates.size) for (const [e, pl] of plates) if (pl.g !== pgen) { pl.d.remove(); plates.delete(e); }
}
{ const UI = SB.UI; if (UI && UI.labels) { const _l = UI.labels; UI.labels = function () { const r = _l.apply(this, arguments); try { overlay(); } catch (e) { if (!Bots._w3) { Bots._w3 = 1; console.error('[bots:overlay]', e); } } return r; }; } }

/* ---- roster panel (UI.open('bots')) ---- */
const UI = SB.UI;
const pst = () => (UI.st.bots = UI.st.bots || { f: 'all', s: 'lv', sel: null });
const clsName = c => N((D.CLASSES[c] || {}).name || c);
const zoneName = z => z && D.ZONES[z] ? N(D.ZONES[z].name) : '—';
function botDetail(r) {
  const on = Bots.isOnline(r), s = r.stats, row = (k, v) => `<div><span class="dim">${E(k)}</span> <b>${v}</b></div>`;
  return `<div class="botdet">${row(T('bot_lv'), r.lv + (r.para ? ' +' + r.para : ''))}${row(T('bot_power'), U.fmt(Bots.power(r)))}${row(T('bot_gear'), Math.round(r.gear))}${row(T('bot_rating'), r.rating)}${row(T('bot_kills'), U.fmt(s.kills))}${row(T('bot_bosses'), s.boss)}${row(T('bot_dungeons'), s.dun)}${row(T('bot_deaths'), s.deaths)}${row(T('bot_gold'), U.fmt(r.gold))}${row(T('bot_zone'), E(zoneName(r.zone)))}${row(T('bot_guild'), r.guildTag ? E('[' + r.guildTag + ']') : E(T('bot_none')))}${row('PvP', s.pvpW + '-' + s.pvpL)}<div style="grid-column:1/-1" class="dim">${E(T('bot_pers_' + r.pers))} · ${on ? E(T('bot_online')) : E(T('bot_offline'))}</div></div>`;
}
UI.panels.bots = function () {
  const s = pst(); let list = Bots.roster.slice(); if (s.f === 'on') list = list.filter(r => Bots.isOnline(r));
  const key = { lv: r => r.lv * 1e3 + r.para, power: Bots.power, boss: r => r.stats.boss, rating: r => r.rating }[s.s] || Bots.power; list.sort((a, b) => key(b) - key(a));
  let h = `<div class="warn">${Bots.markHtml()} ${E(T('bot_note'))}</div><div class="dim sm" style="margin:.3em 0">${E(T('bot_rule'))}</div><div class="bar">`;
  for (const [k, l] of [['all', 'bot_filter_all'], ['on', 'bot_filter_on']]) h += `<button class="b sm ${s.f === k ? 'act' : ''}" data-a="botf" data-k="${k}">${E(T(l))}</button>`;
  h += ` <span class="dim">${E(T('bot_sort'))}:</span> `; for (const [k, l] of [['lv', 'bot_s_lv'], ['power', 'bot_s_power'], ['boss', 'bot_s_boss'], ['rating', 'bot_s_rating']]) h += `<button class="b sm ${s.s === k ? 'act' : ''}" data-a="bots_" data-k="${k}">${E(T(l))}</button>`;
  h += `</div><div class="botlist">`;
  for (const r of list) { const on = Bots.isOnline(r); h += `<div class="botrow ${s.sel === r.id ? 'sel' : ''}" data-a="botsel" data-id="${r.id}"><span class="od ${on ? 'on' : ''}"></span>${Bots.markHtml()}<b>${E(Bots.label(r))}</b><span class="dim">${E(clsName(r.cls))}</span><span>${E(T('bot_lv'))} ${r.lv}${r.para ? '+' + r.para : ''}</span><span>${U.fmt(Bots.power(r))}</span><span class="dim">${E(zoneName(r.zone))}</span></div>${s.sel === r.id ? botDetail(r) : ''}`; }
  h += `</div><div class="dim sm" style="margin-top:.5em">${E(T('bot_panel_hint'))}</div>`;
  return { title: T('bot_title'), html: h };
};
UI.acts.botf = d => { pst().f = d.k; UI.render(); }; UI.acts.bots_ = d => { pst().s = d.k; UI.render(); }; UI.acts.botsel = d => { const s = pst(); s.sel = s.sel === d.id ? null : d.id; UI.render(); };
Bots.openRoster = function () { UI.open('bots'); };
Bots.detailHtml = botDetail;
/* GM-only extra bots: more realistic bots on top of the 500 (flagged extra, always labelled BOT) */
Bots.addExtra = function (n, lo, hi) {
  n = clamp(Math.floor(n) || 0, 0, 200); const top = maxLv(); const names = SB.botNames ? SB.botNames(n + 40, (Math.random() * 4294967295) >>> 0) : [];
  const taken = new Set(Bots.roster.map(r => r.name)); let made = 0, ni = 0; const rr0 = mk((Math.random() * 4294967295) >>> 0);
  lo = clamp(Math.floor(lo) || 1, 1, top); hi = clamp(Math.floor(hi) || top, lo, top);
  while (made < n && ni < names.length) { const nm = names[ni++]; if (taken.has(nm)) continue; const lv = clamp(Math.round(lo + rr0() * (hi - lo)), 1, top); const r = newRec(Bots.roster.length, nm, lv, rr0); r.id = 'x' + Date.now().toString(36) + (made + 1); r.extra = true; Bots.roster.push(r); taken.add(nm); made++; }
  dirty = true; Bots.save(true); return made;
};
Bots.removeExtras = function () { Bots.clearLive(); const n = Bots.roster.length; Bots.roster = Bots.roster.filter(r => !r.extra); dirty = true; Bots.save(true); return n - Bots.roster.length; };

/* ---- GM tab: roster, teleport to a bot, spawn, set level ---- */
function gmRows() {
  let h = ''; const q = (Bots._gmq || '').toLowerCase(); let list = Bots.roster.slice().sort((a, b) => b.lv - a.lv); if (q) list = list.filter(r => r.name.toLowerCase().includes(q) || r.id === q); const total = list.length; list = list.slice(0, 60);
  h += `<div class="dim sm" style="padding:.2em .3em">${total} / ${Bots.roster.length}${total > 60 ? ' · 60' : ''}</div>`;
  for (const r of list) { const on = Bots.isOnline(r); h += `<div class="gmbotrow"><span style="color:${on ? '#6c6' : '#666'}">&#9679;</span>${Bots.markHtml()}<b>${E(Bots.label(r))} <span class="dim">${E(clsName(r.cls))} · Lv ${r.lv}${r.para ? '+' + r.para : ''} · ${E(zoneName(r.zone))}${r.live ? ' · ' + E(T('gm_b_live')) : ''}</span></b><button class="b sm" data-bg="tp" data-id="${r.id}">${E(T('gm_b_tp'))}</button><button class="b sm" data-bg="sp" data-id="${r.id}">${E(T('gm_b_spawn'))}</button><button class="b sm" data-bg="lv" data-id="${r.id}">${E(T('gm_b_lv'))}</button></div>`; }
  return h;
}
const xrow = () => `<span class="gmx">${'<button class="b sm" data-bg="xadd">' + E(T('gm_b_xadd')) + '</button>'}<input type="number" id="gmb_xn" value="20" min="1" max="200" style="width:4em"><button class="b sm bad" data-bg="xdel">${E(T('gm_b_xdel'))} (${Bots.roster.filter(r => r.extra).length})</button></span>`;
if (SB.GM && SB.GM.TABS && SB.GM.TAB) {
  if (!SB.GM.TABS.some(t => t.id === 'bots')) SB.GM.TABS.push({ id: 'bots', ic: 'ui:char', k: 'gm_t_bots', tip: 'gm_tip_bots' });
  SB.GM.TAB.bots = function () {
    const b = (k, a, cls) => `<button class="b sm ${cls || ''}" data-bg="${a}">${E(T(k))}</button>`;
    return `<div class="gminfo">${E(T('gm_b_help'))}</div><div class="gmrow">${b('gm_b_all', 'all')}${b('gm_b_clear', 'clear')}${b('gm_b_wake', 'wake', Bots.allOnline ? 'act' : '')}${b('gm_b_sim', 'sim')}${b('gm_b_reset', 'reset', 'bad')}<button class="b sm" data-bg="open">${E(T('bot_title'))}</button><label>${E(T('gm_b_find'))} <input id="gmb_q" value="${E(Bots._gmq || '')}" style="width:8em"></label>${xrow()}<label>Lv <input type="number" id="gmb_lv" value="${(SB.G.c && SB.G.c.lv) || 10}" min="1" max="${maxLv()}" style="width:4.5em"></label></div><div class="gmscroll" style="margin-top:.3em">${gmRows()}</div>`;
  };
  document.addEventListener('change', e => { if (e.target && e.target.id === 'gmb_q') { Bots._gmq = e.target.value.trim(); if (SB.GM.refreshTab) SB.GM.refreshTab(); } }, true);
  document.addEventListener('click', function (e) {
    const el = e.target.closest && e.target.closest('[data-bg]'); if (!el || !inG()) return; const a = el.dataset.bg, id = el.dataset.id, rec = id && Bots.get(id), p = G.p;
    try {
      if (a === 'sp' && rec) Bots.spawn(rec, p.x + 40, p.y + 6);
      else if (a === 'all') { const n = choose(6, G.map.id, pres.band || null); n.forEach((r, i) => Bots.spawn(r, p.x + 40 + (i % 3) * 18, p.y - 20 + Math.floor(i / 3) * 24)); }
      else if (a === 'clear') Bots.clearLive();
      else if (a === 'wake') Bots.allOnline = !Bots.allOnline;
      else if (a === 'sim') { Bots.simulate(24 * HOUR, true); Bots.save(true); }
      else if (a === 'reset') { Bots.reset(); }
      else if (a === 'open') { SB.UI.open('bots'); return; }
      else if (a === 'xadd') { const n = parseInt((document.getElementById('gmb_xn') || {}).value, 10) || 20; const lv = parseInt((document.getElementById('gmb_lv') || {}).value, 10) || 1; Bots.addExtra(n, Math.max(1, lv - 6), lv + 6); }
      else if (a === 'xdel') Bots.removeExtras();
      else if (a === 'lv' && rec) { const v = parseInt((document.getElementById('gmb_lv') || {}).value, 10); if (v >= 1) Bots.setLevel(rec, v); }
      else if (a === 'tp' && rec) {
        const go = () => { if (rec.live && rec.ent && !rec.ent.dead && G.ents.includes(rec.ent)) { G.p.x = rec.ent.x - 18; G.p.y = rec.ent.y; } else Bots.spawn(rec, G.p.x + 30, G.p.y); };
        if (rec.live && rec.ent && G.ents.includes(rec.ent)) go(); else if (rec.zone && rec.zone !== G.map.id && D.ZONES[rec.zone]) { if (SB.GM.teleport) SB.GM.teleport(rec.zone); else SB.Game.enterZone(rec.zone); go(); } else go();
      }
    } catch (er) { console.error('[bots:gm]', er); }
    if (SB.GM.refreshTab) SB.GM.refreshTab();
  }, true);
}



/* ---------- boot ---------- */
Bots.init = function () {
  if (Bots.ready) return; Bots.ready = true;
  try { load(); } catch (e) { console.error('[bots:load]', e); Bots.roster = buildRoster(1234567); }
  try { const el = Bots.catchUp(); Bots.catchMs = el || 0; } catch (e) { console.error('[bots:catch]', e); }
  state.t = Date.now(); lastTick = state.t; Bots.save(true);
  setInterval(guard(coarseTick, 'tick'), 15000);
  window.addEventListener('beforeunload', () => { try { state.t = Date.now(); Bots.save(true); } catch (e) { } });
  document.addEventListener('visibilitychange', () => { try { if (document.hidden) { state.t = Date.now(); Bots.save(true); } else coarseTick(); } catch (e) { } });
};
try { Bots.init(); } catch (e) { console.error('[bots:init]', e); }
})();
