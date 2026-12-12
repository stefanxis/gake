/* SINBOUND guild: player guilds on top of the 500 simulated bots. Everything is LOCAL (no server); every other member is a BOT.
   - ~28 bot guilds (name, tag, code-drawn emblem, level, war points) that grow, recruit, fight each other and rank
   - the player can find/join one or create their own (gold + level), manage members, donate, chat, view the ranking
   - guild level gives perks to the player (EXP / gold / drop / damage via a calcStats wrapper)
   - guild war = a PvP team match (SB.PVP) against another guild's members; result moves war points
   API: SB.Guilds = { list, get, mine(), tickMinutes(), open(tab), create, join, leave, startWar, perkStats } */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.Bots || !SB.UI || !SB.PVP) return;
const D = SB.DATA, G = SB.G, U = SB.U, Bots = SB.Bots, UI = SB.UI, PVP = SB.PVP;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc, clamp = U.clamp;
const Gd = SB.Guilds = { list: [], feed: [], ready: false };
const KEY = 'sb_guilds', MIN_LV = 8, COST = 3000, WARS_DAY = 5, TH = () => SB.settings && SB.settings.lang === 'th';
const rnd = (a, b) => a + Math.random() * (b - a), rint = (a, b) => Math.floor(rnd(a, b + 1)), rpick = a => a[Math.floor(Math.random() * a.length)];
const mkRng = seed => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

/* ---------- names ---------- */
const ADJ = ['Crimson', 'Midnight', 'Iron', 'Silver', 'Ashen', 'Storm', 'Hollow', 'Golden', 'Frost', 'Ember', 'Shadow', 'Verdant', 'Thorn', 'Dawn', 'Obsidian', 'Wild', 'Sacred', 'Broken', 'Silent', 'Radiant', 'Grim', 'Azure', 'Pale', 'Savage'];
const NOUN = ['Vanguard', 'Owls', 'Wolves', 'Legion', 'Order', 'Covenant', 'Blades', 'Hunters', 'Company', 'Ravens', 'Guard', 'Pact', 'Reapers', 'Watch', 'Fangs', 'Brigade', 'Dragons', 'Wardens', 'Pilgrims', 'Syndicate', 'Crusade', 'Lions', 'Foxes', 'Rangers'];
const THN = ['กองทัพมังกรเพลิง', 'เหยี่ยวราตรี', 'สิงห์ทมิฬ', 'ผู้พิทักษ์ขุนเขา', 'หมาป่าพายุ', 'ชมรมนักล่าบอส', 'พรรคเพื่อนซี้', 'ดาบสายลม', 'ทัพหน้ากล้าตาย', 'อัศวินจันทร์เสี้ยว', 'เหล่านักเดินทาง', 'ราชันย์เงา'];
function genName(rng, used) { for (let i = 0; i < 60; i++) { const nm = rng() < 0.28 ? THN[Math.floor(rng() * THN.length)] : ADJ[Math.floor(rng() * ADJ.length)] + ' ' + NOUN[Math.floor(rng() * NOUN.length)]; if (!used.has(nm.toLowerCase())) return nm; } return 'Guild ' + Math.floor(rng() * 9999); }
function genTag(name, rng, used) {
  const letters = name.replace(/[^A-Za-z]/g, '').toUpperCase(), cap = s => s.slice(0, 4);
  const cands = []; if (letters.length >= 3) { cands.push(cap(letters.slice(0, 3))); const w = name.split(' ').map(x => x[0] || '').join('').toUpperCase().replace(/[^A-Z]/g, ''); if (w.length >= 2) cands.push(w); }
  for (const c of cands) if (c.length >= 2 && !used.has(c)) return c;
  const A = 'ABCDEFGHJKLMNPRSTVWXZ'; for (let i = 0; i < 60; i++) { const t = A[Math.floor(rng() * A.length)] + A[Math.floor(rng() * A.length)] + A[Math.floor(rng() * A.length)]; if (!used.has(t)) return t; } return 'G' + Math.floor(rng() * 999);
}

/* ---------- emblems (drawn by code) ---------- */
const SYM = [
  ['....#....', '....#....', '....#....', '....#....', '....#....', '..#####..', '....#....', '....#....', '...###...'], // sword
  ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..##.##..', '.##...##.', '.#.....#.'], // star
  ['..####...', '.##..##..', '##.......', '##.......', '##.......', '##.......', '.##..##..', '..####...', '.........'], // moon
  ['....#....', '...##....', '...###...', '..#####..', '.#######.', '.###.###.', '.##...##.', '..#####..', '...###...'], // flame
  ['..#####..', '.#######.', '##.###.##', '##.###.##', '.#######.', '..#.#.#..', '..#####..', '..#.#.#..', '.........'], // skull
  ['#...#...#', '##.###.##', '#########', '#########', '#########', '.#######.', '.#######.', '.........', '.........'], // crown
  ['##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.##.#.##.', '.#..#..#.', '....#....'], // wing
  ['....#....', '...###...', '..#####..', '.#######.', '..#####..', '.#######.', '....#....', '....#....', '...###...'], // tree
  ['.........', '.##...##.', '#..#.#..#', '....#....', '.##...##.', '#..#.#..#', '....#....', '.........', '.........'], // wave
  ['....#....', '..#.#.#..', '...###...', '#########', '...###...', '..#.#.#..', '....#....', '.........', '.........'], // sun/bolt
  ['.........', '..#####..', '.#######.', '##.###.##', '##.###.##', '.#######.', '..#####..', '.........', '.........'], // eye
  ['....#....', '...###...', '..#####..', '.#######.', '..#####..', '...###...', '....#....', '.........', '.........']  // diamond
];
const COLS = [['#8a1c1c', '#f2d27a'], ['#1c3f7a', '#d8e8ff'], ['#2c5a2c', '#f0e6a0'], ['#4a2a6a', '#e8d0ff'], ['#222222', '#e8c040'], ['#7a4a1c', '#ffe9b8'], ['#1c5a5a', '#d0fff0'], ['#6a1c4a', '#ffd0e8'], ['#44485a', '#ffffff'], ['#7a6a1c', '#2a1a00']];
const eCache = {};
Gd.emblem = function (em, px) {
  em = em || { s: 0, c: 0 }; const key = em.s + ':' + em.c + ':' + (px || 2); if (eCache[key]) return eCache[key];
  const cv = document.createElement('canvas'); cv.width = 20; cv.height = 23; const x = cv.getContext('2d'); const col = COLS[em.c % COLS.length];
  const half = y => y < 14 ? 9.6 : 9.6 * (1 - (y - 13) / 10.5), ins = (xx, y) => Math.abs(xx - 9.5) <= half(y) && y < 23;
  for (let y = 0; y < 23; y++) for (let xx = 0; xx < 20; xx++) { if (!ins(xx, y)) continue; const edge = !ins(xx - 1, y) || !ins(xx + 1, y) || !ins(xx, y - 1) || !ins(xx, y + 1); x.fillStyle = edge ? col[1] : col[0]; x.fillRect(xx, y, 1, 1); }
  const g = SYM[em.s % SYM.length]; x.fillStyle = col[1]; for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) if (g[r][q] === '#') x.fillRect(5 + q, 4 + r, 1, 1);
  const c2 = document.createElement('canvas'); c2.width = 20 * (px || 2); c2.height = 23 * (px || 2); const y2 = c2.getContext('2d'); y2.imageSmoothingEnabled = false; y2.drawImage(cv, 0, 0, c2.width, c2.height);
  return (eCache[key] = c2.toDataURL());
};
const embImg = (em, px, h) => `<img src="${Gd.emblem(em, px || 2)}" style="height:${h || 2.2}em;image-rendering:pixelated;vertical-align:middle" alt="">`;

/* ---------- levels / perks ---------- */
const xpFor = n => Math.round(250 * n * n); // total exp to reach level n+1 start: level n needs xpFor(n-1)
const lvOf = xp => { let l = 1; while (l < 20 && xp >= xpFor(l)) l++; return l; };
const capOf = g => Math.min(60, 20 + 2 * g.lv);
Gd.perkStats = function (g) { const L = g ? g.lv : 0; return { xp: L * 0.5, gold: L * 0.5, drop: L * 0.3, allDmg: L * 0.25 }; };
{ const _cs = SB.calcStats; SB.calcStats = function (c, extra) { let g = null; try { g = c && c.clan && Gd.get(c.clan.gid); } catch (e) { } if (!g) return _cs.apply(this, arguments); const p = Gd.perkStats(g), x = Object.assign({}, extra || {}); for (const k in p) x[k] = (x[k] || 0) + p[k]; return _cs.call(this, c, x); }; }

/* ---------- persistence / generation ---------- */
let dirty = false, saveT = 0, state = { t: Date.now(), seed: 1 };
const pidOf = c => 'p:' + c.id;
Gd.get = id => Gd.list.find(g => g.id === id) || null;
Gd.byTag = tag => Gd.list.find(g => g.tag.toLowerCase() === String(tag).toLowerCase()) || null;
function save(force) { const t = Date.now(); if (!force && (!dirty || t - saveT < 2000)) return; saveT = t; dirty = false; try { SB.ls.set(KEY, { v: 1, t: state.t, seed: state.seed, list: Gd.list, feed: Gd.feed.slice(-40), n: state.n || 0 }); } catch (e) { } }
Gd.save = save;
function newGuild(o) { return Object.assign({ id: 'g' + ((state.n = (state.n || 0) + 1)), name: '', tag: '', em: { s: 0, c: 0 }, master: null, officers: [], members: [], pinfo: {}, contrib: {}, xp: 0, lv: 1, pts: 0, w: 0, l: 0, motto: '', minLv: 1, open: true, born: Date.now(), feed: [], chat: [], bot: true }, o); }
function applyTags(g) { for (const id of g.members) { const r = Bots.get(id); if (r) { r.guildId = g.id; r.guildTag = g.tag; } } }
function build(seed) {
  const rng = mkRng(seed), used = new Set(), tags = new Set(), out = []; state.n = 0;
  const pool = Bots.roster.filter(r => !r.extra).map(r => r.id).sort(() => rng() - 0.5); let pi = 0;
  const n = 28;
  for (let i = 0; i < n; i++) {
    const name = genName(rng, used); used.add(name.toLowerCase()); const tag = genTag(name, rng, tags); tags.add(tag);
    const g = newGuild({ name, tag, em: { s: Math.floor(rng() * SYM.length), c: Math.floor(rng() * COLS.length) }, motto: '', minLv: rng() < 0.5 ? 1 : Math.floor(rng() * 80), open: rng() < 0.85 });
    const size = 6 + Math.floor(rng() * rng() * 34); for (let k = 0; k < size && pi < pool.length - 1; k++) g.members.push(pool[pi++]);
    const recs = g.members.map(id => Bots.get(id)).filter(Boolean).sort((a, b) => b.lv - a.lv); g.master = recs[0] && recs[0].id; g.officers = recs.slice(1, 1 + Math.min(3, Math.floor(recs.length / 6) + 1)).map(r => r.id);
    g.xp = Math.round(xpFor(2 + Math.floor(rng() * 12)) * (0.6 + rng() * 0.8)); g.lv = lvOf(g.xp); g.pts = Math.round(rng() * 900); g.w = Math.round(g.pts / 25 + rng() * 8); g.l = Math.round(g.w * (0.5 + rng())); out.push(g);
  }
  Gd.list = out; for (const g of out) applyTags(g);
}
function sane() { // drop members that no longer exist (roster was rebuilt) and fix tags
  for (const g of Gd.list) { g.members = g.members.filter(id => id.startsWith('p:') || Bots.get(id)); g.officers = (g.officers || []).filter(id => g.members.includes(id)); if (!g.master || !g.members.includes(g.master)) g.master = g.members[0] || null; g.feed = g.feed || []; g.chat = g.chat || []; g.pinfo = g.pinfo || {}; g.contrib = g.contrib || {}; }
  Gd.list = Gd.list.filter(g => g.members.length > 0);
  for (const r of Bots.roster) { if (r.guildId && !Gd.get(r.guildId)) { r.guildId = null; r.guildTag = ''; } }
  for (const g of Gd.list) applyTags(g);
}
function load() {
  const raw = SB.ls.get(KEY, null);
  if (raw && raw.v === 1 && Array.isArray(raw.list) && raw.list.length) { Gd.list = raw.list; Gd.feed = Array.isArray(raw.feed) ? raw.feed : []; state.t = raw.t || Date.now(); state.seed = raw.seed || 1; state.n = raw.n || Gd.list.length; sane(); const live = Gd.list.filter(g => !g.mine).reduce((a, g) => a + g.members.length, 0); if (live < 40) { build(state.seed = (Math.random() * 4294967295) >>> 0); } }
  else { state.seed = ((Math.random() * 4294967295) >>> 0) || 1; build(state.seed); state.t = Date.now(); }
  dirty = true;
}
const feed = (g, k, a) => { const e = { t: Date.now(), k, a: a || null }; g.feed.push(e); if (g.feed.length > 40) g.feed.shift(); dirty = true; };
const nameOf = (g, id) => { if (id.startsWith('p:')) { const p = g.pinfo[id.slice(2)]; return p ? p.name : '?'; } const r = Bots.get(id); return r ? r.name : '?'; };
const lvOfM = (g, id) => { if (id.startsWith('p:')) { const p = g.pinfo[id.slice(2)]; return p ? p.lv : 1; } const r = Bots.get(id); return r ? r.lv : 1; };
const powOf = (g, id) => { if (id.startsWith('p:')) { const p = g.pinfo[id.slice(2)]; return p ? p.pow || p.lv * 30 : 30; } const r = Bots.get(id); return r ? Bots.power(r) : 0; };
Gd.power = g => g.members.reduce((a, id) => a + powOf(g, id), 0);
const onlineM = (g, id) => id.startsWith('p:') ? (id === 'p:' + (G.c && G.c.id)) : (() => { const r = Bots.get(id); return r ? Bots.isOnline(r) : false; })();
Gd.online = g => g.members.filter(id => onlineM(g, id)).length;
Gd.mine = () => { const c = G.c; if (!c || !c.clan) return null; const g = Gd.get(c.clan.gid); if (!g || !g.members.includes(pidOf(c))) { c.clan = null; return null; } return g; };
const rankOf = (g, id) => g.master === id ? 'M' : g.officers.includes(id) ? 'O' : 'm';
function syncMe() { const c = G.c, g = Gd.mine(); if (!g) return; const p = g.pinfo[c.id] = g.pinfo[c.id] || {}; p.name = c.name; p.lv = c.lv; p.cls = c.cls; try { p.pow = Math.round((G.p && G.p.st ? G.p.st.P + G.p.st.M : 100) * 5); } catch (e) { } }

/* ---------- simulation (bots recruit, grow, fight each other) ---------- */
Gd.tickMinutes = function (mins) {
  const now = Date.now(), freeBots = () => Bots.roster.filter(r => !r.guildId && !r.extra);
  for (const g of Gd.list) {
    const on = g.members.filter(id => !id.startsWith('p:') && onlineM(g, id)).length;
    const before = g.lv; g.xp += Math.round(on * 0.25 * mins + 0.15 * mins); g.lv = lvOf(g.xp); if (g.lv > before && g.mine !== false && (Gd.mine() === g)) feed(g, 'lv', { n: g.lv });
    for (const id of g.members) if (!id.startsWith('p:')) g.contrib[id] = (g.contrib[id] || 0) + Math.round(rnd(0, 1.2) * mins * 0.3);
    const botCount = g.members.filter(id => !id.startsWith('p:')).length;
    // recruiting
    const mine = Gd.mine() === g, rate = (mine ? 0.06 : 0.012) * mins * (g.open ? 1 : 0.2);
    if (g.members.length < capOf(g) && Math.random() < rate) { const f = freeBots().filter(r => r.lv >= g.minLv); if (f.length) { const avg = g.members.reduce((a, id) => a + lvOfM(g, id), 0) / g.members.length; f.sort((a, b) => Math.abs(a.lv - avg) - Math.abs(b.lv - avg)); const r = f[Math.floor(Math.random() * Math.min(f.length, 12))]; g.members.push(r.id); r.guildId = g.id; r.guildTag = g.tag; if (mine) feed(g, 'join', { a: r.name }); } }
    // leaving (never the master / officers)
    if (botCount > 5 && Math.random() < 0.004 * mins) { const cand = g.members.filter(id => !id.startsWith('p:') && id !== g.master && !g.officers.includes(id)); if (cand.length) { const id = rpick(cand), r = Bots.get(id); g.members = g.members.filter(x => x !== id); delete g.contrib[id]; if (r) { r.guildId = null; r.guildTag = ''; if (mine) feed(g, 'leave', { a: r.name }); } } }
    // guild vs guild wars among bots
    if (!mine && Math.random() < 0.01 * mins) { const o = Gd.list.filter(x => x !== g && x.members.length >= 4); if (o.length) { const b = rpick(o); const pg = Gd.power(g) + 1, pb = Gd.power(b) + 1, win = Math.random() < pg / (pg + pb); warApply(win ? g : b, win ? b : g, 1 + Math.floor(Math.random() * 3)); } }
  }
  state.t = now; dirty = true;
};
function warApply(w, l, size) { const pts = Math.round(18 + 4 * size); w.pts += pts; w.w++; w.xp += 60 + size * 10; w.lv = lvOf(w.xp); l.pts = Math.max(0, l.pts - Math.round(8 + 2 * size)); l.l++; if (Gd.mine() === w) feed(w, 'win', { b: l.tag }); if (Gd.mine() === l) feed(l, 'lose', { b: w.tag }); dirty = true; return pts; }
Gd.catchUp = function () { let el = Date.now() - state.t; if (el < 120000) return; el = Math.min(el, 3 * 24 * 3600000); const steps = Math.min(200, Math.ceil(el / 900000)); const per = el / steps / 60000; for (let i = 0; i < steps; i++) Gd.tickMinutes(per); };

/* ---------- player actions ---------- */
const msg = (k, v, bad) => { try { UI.toast(T(k, v), bad ? '#f88' : '#8f8'); } catch (e) { } };
const validName = nm => /^[\w฀-๿][\w฀-๿ \-']{1,14}[\w฀-๿]$/.test(nm) && !Gd.list.some(g => g.name.toLowerCase() === nm.toLowerCase());
Gd.create = function (name, tag, em) {
  const c = G.c; name = String(name || '').trim(); tag = String(tag || '').trim().toUpperCase();
  if (Gd.mine()) return msg('gd_e_in', 0, 1), false; if (c.lv < MIN_LV) return msg('gd_e_lv', 0, 1), false; if (c.gold < COST) return msg('gd_e_gold', 0, 1), false;
  if (!validName(name)) return msg('gd_e_name', 0, 1), false; if (!/^[A-Z0-9]{2,4}$/.test(tag) || Gd.byTag(tag)) return msg('gd_e_tag', 0, 1), false;
  c.gold -= COST; const pid = pidOf(c); const g = newGuild({ name, tag, em: em || { s: 0, c: 0 }, master: pid, members: [pid], minLv: 1, open: true, bot: false, mine: true });
  g.pinfo[c.id] = { name: c.name, lv: c.lv, cls: c.cls }; feed(g, 'made'); Gd.list.push(g); c.clan = { gid: g.id, contrib: 0, joined: Date.now(), war: { d: '', n: 0 } }; syncMe(); save(true); try { SB.Game.persist(); } catch (e) { } SB.Game.recalc && SB.Game.recalc(); msg('gd_ok_made', { t: tag, n: name }); return true;
};
Gd.join = function (gid) {
  const c = G.c, g = Gd.get(gid); if (!g) return false; if (Gd.mine()) return msg('gd_e_in', 0, 1), false;
  if (!g.open) return msg('gd_e_closed', 0, 1), false; if (g.members.length >= capOf(g)) return msg('gd_e_full', 0, 1), false; if (c.lv < g.minLv) return msg('gd_e_lv', 0, 1), false;
  const pid = pidOf(c); g.members.push(pid); g.pinfo[c.id] = { name: c.name, lv: c.lv, cls: c.cls }; c.clan = { gid, contrib: 0, joined: Date.now(), war: { d: '', n: 0 } }; syncMe(); feed(g, 'join', { a: c.name }); save(true); SB.Game.recalc && SB.Game.recalc(); msg('gd_ok_join', { t: g.tag, n: g.name }); return true;
};
Gd.leave = function () {
  const c = G.c, g = Gd.mine(); if (!g) return; const pid = pidOf(c); g.members = g.members.filter(x => x !== pid); g.officers = g.officers.filter(x => x !== pid); delete g.pinfo[c.id];
  if (g.master === pid) { const next = g.officers[0] || g.members.filter(x => !x.startsWith('p:')).sort((a, b) => powOf(g, b) - powOf(g, a))[0] || g.members[0]; g.master = next || null; if (next) { g.officers = g.officers.filter(x => x !== next); feed(g, 'master', { a: nameOf(g, next) }); } }
  const botsLeft = g.members.filter(x => !x.startsWith('p:'));
  if (!g.members.length || (!botsLeft.length && !g.members.length)) { Gd.list = Gd.list.filter(x => x !== g); } else feed(g, 'leave', { a: c.name });
  c.clan = null; save(true); SB.Game.recalc && SB.Game.recalc(); msg('gd_ok_left');
};
Gd.disband = function () { const g = Gd.mine(); if (!g || g.master !== pidOf(G.c)) return; for (const id of g.members) { const r = Bots.get(id); if (r) { r.guildId = null; r.guildTag = ''; } } Gd.list = Gd.list.filter(x => x !== g); G.c.clan = null; save(true); SB.Game.recalc && SB.Game.recalc(); msg('gd_ok_left'); };
Gd.donate = function (gold) { const c = G.c, g = Gd.mine(); if (!g || gold <= 0) return; if (c.gold < gold) return msg('gd_e_gold', 0, 1); c.gold -= gold; const x = Math.floor(gold / 20); g.xp += x; g.lv = lvOf(g.xp); c.clan.contrib = (c.clan.contrib || 0) + x; g.contrib['p:' + c.id] = c.clan.contrib; feed(g, 'don', { a: c.name, n: U.fmt(gold) }); SB.Game.recalc && SB.Game.recalc(); dirty = true; save(true); };
const myRank = g => g ? rankOf(g, pidOf(G.c)) : null;

/* ---------- guild war (PvP team match) ---------- */
const today = () => U.today ? U.today() : new Date().toISOString().slice(0, 10);
Gd.warsLeft = function () { const c = G.c; if (!c.clan) return 0; if (c.clan.war.d !== today()) { c.clan.war.d = today(); c.clan.war.n = 0; } return Math.max(0, WARS_DAY - c.clan.war.n); };
Gd.startWar = function (foeId, size, skill, mode) {
  const c = G.c, g = Gd.mine(), f = Gd.get(foeId); if (!g || !f || f === g) return false; if (myRank(g) === 'm') return false; if (!Gd.warsLeft()) return false;
  const pid = pidOf(c), allyIds = g.members.filter(id => id !== pid && !id.startsWith('p:')), foeIds = f.members.filter(id => !id.startsWith('p:'));
  size = clamp(size | 0, 2, 10); size = Math.min(size, allyIds.length + 1, foeIds.length); if (size < 2) return false;
  const best = ids => ids.map(id => Bots.get(id)).filter(Boolean).sort((a, b) => Bots.power(b) - Bots.power(a)).slice(0, size);
  const allies = best(allyIds).slice(0, size - 1), foes = best(foeIds); if (allies.length < size - 1 || !foes.length) return false;
  c.clan.war.n++; save(true);
  PVP.start({ size, skill: clamp(skill | 0, 0, 3), mode: mode === 'tdm' ? 'tdm' : 'elim', map: 'random', ranked: false, war: { gid: g.id, fid: f.id, allies: allies.map(r => r.id), foes: foes.map(r => r.id) } }, true);
  return true;
};
Gd.onWarEnd = function (run, res) { // called by PVP.endMatch
  const war = run.cfg && run.cfg.war; if (!war) return null; const g = Gd.get(war.gid), f = Gd.get(war.fid); if (!g || !f) return null; const size = run.size; let pts = 0, gxp = 0;
  if (res === 1) { pts = warApply(g, f, size); gxp = 0; } else if (res === -1) { warApply(f, g, size); pts = -Math.round(8 + 2 * size); g.pts = Math.max(0, g.pts); } else { pts = 0; }
  if (res === 1) gxp = 60 + size * 10; syncMe(); save(true); return { pts, gxp, name: g.name, tag: g.tag, foe: f.tag };
};
Gd.startRecs = function (ids) { return ids.map(id => Bots.get(id)).filter(Boolean); };

/* ---------- chat ---------- */
const CHAT = [['gg all', 'gg ทุกคน'], ['who is up for a guild war?', 'ใครว่างลงสงครามกิลด์บ้าง'], ['farming {z}, need a hand?', 'ฟาร์มอยู่ {z} ใครมาช่วยไหม'], ['thanks for the donation!', 'ขอบคุณที่บริจาคนะ'], ['good morning guild', 'อรุณสวัสดิ์ชาวกิลด์'], ['boss run in 10 min', 'อีก 10 นาทีลงบอท'], ['lol I died again', 'ตายอีกแล้วว 555'], ['anyone selling potions?', 'มีใครขายยาไหม'], ['guild level up soon!', 'กิลด์ใกล้เลเวลอัปแล้ว!'], ['nice, welcome!', 'ยินดีต้อนรับ!']];
const REPLY = [['haha yes', 'ฮ่าๆ ใช่เลย'], ['count me in', 'นับเราด้วย'], ['agreed', 'เห็นด้วย'], ['gg', 'gg'], ['on my way', 'กำลังไป'], ['nice one', 'เยี่ยมเลย']];
Gd.say = function (g, id, line) { g.chat.push({ t: Date.now(), id, l: line }); if (g.chat.length > 60) g.chat.shift(); if (UI.modal === 'guild' && UI.st.gd && UI.st.gd.tab === 'chat') UI.render(); };
const lineTxt = (arr, z) => { const l = rpick(arr); return (TH() ? l[1] : l[0]).replace('{z}', z || ''); };
function chatTick() { const g = Gd.mine(); if (!g || document.hidden) return; const on = g.members.filter(id => !id.startsWith('p:') && onlineM(g, id)); if (on.length && Math.random() < 0.5) { const id = rpick(on), r = Bots.get(id); Gd.say(g, id, { a: CHAT.indexOf(rpick(CHAT)), z: r && r.zone ? (D.ZONES[r.zone] ? N(D.ZONES[r.zone].name) : '') : '' }); } }
const chatText = m => { const g = Gd.mine(); if (typeof m.l === 'string') return m.l; if (m.l && m.l.r != null) return (TH() ? REPLY[m.l.r][1] : REPLY[m.l.r][0]); const l = CHAT[(m.l && m.l.a) || 0] || CHAT[0]; return (TH() ? l[1] : l[0]).replace('{z}', (m.l && m.l.z) || ''); };

/* ---------- UI ---------- */
const st = () => (UI.st.gd = Object.assign({ tab: null, pg: 0, q: '', onlyOpen: true, sort: 'pts', form: { name: '', tag: '', s: 0, c: 0 }, chat: '', confirm: '', wsize: 5, wskill: 1, wmode: 'elim', wfoe: null, sel: null }, UI.st.gd || {}));
const rankName = r => T(r === 'M' ? 'gd_master' : r === 'O' ? 'gd_officer' : 'gd_member');
const feedText = f => T('gd_f_' + ({ join: 'join', leave: 'leave', kick: 'kick', promo: 'promo', demo: 'demo', master: 'master', lv: 'lv', win: 'win', lose: 'lose', made: 'made', don: 'don' }[f.k] || 'join'), f.a || {});
{ const css = document.createElement('style'); css.textContent = '.gdx .botrow,.gdx .botdet{color:#efe2c4}.gdx .botrow b,.gdx .botdet b{color:#fff3d4}.gdx .botrow .dim,.gdx .botdet .dim{color:#c2b293!important}.gdx .botrow.sel{background:#2b2012}.gdx .gbar{height:.6em;background:#2a2018;border:1px solid #000}.gdx .gbar i{display:block;height:100%;background:#c9a24a}.gdx input.gin{background:#14100c;color:#efe2c4;border:1px solid #6a5238;padding:.2em .4em}.gdx .sym{display:inline-block;margin:1px;padding:2px;border:1px solid #6a5238;cursor:pointer;background:#14100c}.gdx .sym.on{border-color:#ffd45a;background:#3a2a14}'; document.head.appendChild(css); }
function tabsFor(s, g) { const L = g ? [['home', 'gd_t_home'], ['members', 'gd_t_members'], ['chat', 'gd_t_chat'], ['war', 'gd_t_war'], ['rank', 'gd_t_rank'], ['find', 'gd_t_find']] : [['find', 'gd_t_find'], ['create', 'gd_t_create'], ['rank', 'gd_t_rank']]; return `<div class="bar">${L.map(([k, l]) => `<button class="b sm ${s.tab === k ? 'act' : ''}" data-a="gdtab" data-k="${k}">${E(T(l))}</button>`).join('')}</div>`; }
function homeHtml(g) {
  syncMe(); const c = G.c, rk = myRank(g), nxt = xpFor(g.lv), prev = g.lv > 1 ? xpFor(g.lv - 1) : 0, f = g.lv >= 20 ? 100 : Math.round((g.xp - prev) / (nxt - prev) * 100), pk = Gd.perkStats(g), pw = Gd.power(g);
  let h = `<div style="display:flex;gap:.8em;align-items:center">${embImg(g.em, 3, 4.2)}<div><div style="font-size:1.3em;font-weight:800">[${E(g.tag)}] ${E(g.name)}</div><div class="dim">${E(T('gd_master'))}: ${E(nameOf(g, g.master || ''))} · ${E(rankName(rk))}</div></div></div>`;
  h += `<div class="botdet" style="margin:.5em 0"><div><span class="dim">${E(T('gd_lv'))}</span> <b>${g.lv}</b></div><div><span class="dim">${E(T('gd_members'))}</span> <b>${g.members.length}/${capOf(g)}</b> (${Gd.online(g)} ${E(T('gd_online'))})</div><div><span class="dim">${E(T('gd_power'))}</span> <b>${U.fmt(pw)}</b></div><div><span class="dim">${E(T('gd_points'))}</span> <b>${g.pts}</b></div><div><span class="dim">${E(T('gd_wl'))}</span> <b>${g.w}-${g.l}</b></div><div><span class="dim">${E(T('gd_contrib'))}</span> <b>${U.fmt(c.clan.contrib || 0)}</b></div></div>`;
  h += `<div class="dim sm">${E(T('gd_exp'))} ${U.fmt(g.xp)}${g.lv < 20 ? ' / ' + U.fmt(nxt) : ''}</div><div class="gbar"><i style="width:${f}%"></i></div>`;
  h += `<h4>${E(T('gd_perks'))}</h4><div>${E(T('gd_perk_line', { x: pk.xp.toFixed(1), g: pk.gold.toFixed(1), d: pk.drop.toFixed(1), a: pk.allDmg.toFixed(2) }))}</div>`;
  h += `<h4>${E(T('gd_motto'))}</h4>`; if (rk !== 'm') h += `<input class="gin" data-i="gdmotto" value="${E(g.motto)}" maxlength="60" style="width:70%"> `; else h += `<div>${E(g.motto || '—')}</div>`;
  if (rk === 'M') h += `<div style="margin-top:.4em"><button class="b sm" data-a="gdopen">${E(T(g.open ? 'gd_open' : 'gd_closed'))}</button> <span class="dim">${E(T('gd_minlv'))}</span> <input class="gin" type="number" min="1" max="250" value="${g.minLv}" data-c="gdminlv" style="width:4.5em"></div>`;
  h += `<h4>${E(T('gd_donate'))}</h4><div class="dim sm">${E(T('gd_donate_note'))}</div><div>${[1000, 10000, 100000].map(n => `<button class="b sm" data-a="gddon" data-n="${n}">${U.fmt(n)}</button>`).join(' ')}</div>`;
  h += `<h4>${E(T('gd_feed'))}</h4><div class="botlist">${g.feed.slice(-8).reverse().map(f => `<div class="botrow" style="grid-template-columns:3.4em 1fr;cursor:default"><span class="dim">${new Date(f.t).getHours()}:${String(new Date(f.t).getMinutes()).padStart(2, '0')}</span><span>${E(feedText(f))}</span></div>`).join('')}</div>`;
  const cf = st().confirm; h += `<div class="btns" style="margin-top:.6em">${rk === 'M' && g.members.length > 1 ? '' : ''}<button class="b sm" data-a="gdleave">${E(cf === 'leave' ? T('gd_confirm') : T('gd_leave'))}</button>${rk === 'M' ? ` <button class="b sm" data-a="gddisband">${E(cf === 'dis' ? T('gd_confirm') : T('gd_disband'))}</button>` : ''}</div>`;
  return h;
}
function membersHtml(g) {
  const s = st(), rk = myRank(g), me = pidOf(G.c), t = Date.now();
  const list = g.members.slice().sort((a, b) => ({ M: 0, O: 1, m: 2 })[rankOf(g, a)] - ({ M: 0, O: 1, m: 2 })[rankOf(g, b)] || lvOfM(g, b) - lvOfM(g, a));
  const pages = Math.max(1, Math.ceil(list.length / 15)); s.pg = clamp(s.pg, 0, pages - 1);
  let h = `<div class="botlist">`;
  for (const id of list.slice(s.pg * 15, s.pg * 15 + 15)) {
    const bot = !id.startsWith('p:'), r = bot ? Bots.get(id) : null, on = onlineM(g, id), r2 = rankOf(g, id), you = id === me;
    h += `<div class="botrow ${s.sel === id ? 'sel' : ''}" style="grid-template-columns:.7em 3.2em minmax(7em,1.5fr) 5em 6.5em 5em auto" data-a="gdsel" data-id="${id}"><span class="od ${on ? 'on' : ''}"></span>${bot ? Bots.markHtml() : '<span></span>'}<b>${E(nameOf(g, id))}${you ? ' (' + E(T('pv_you')) + ')' : ''}</b><span class="dim">${E(N((D.CLASSES[bot ? r.cls : (g.pinfo[id.slice(2)] || {}).cls] || {}).name || '?'))}</span><span>${E(T('bot_lv'))} ${lvOfM(g, id)}</span><span class="dim">${E(rankName(r2))}</span><span class="dim">${U.fmt(g.contrib[id] || 0)}</span></div>`;
    if (s.sel === id && bot && rk !== 'm' && id !== g.master) { h += `<div style="padding:.2em .5em">${rk === 'M' ? (r2 === 'O' ? `<button class="b sm" data-a="gddemo" data-id="${id}">${E(T('gd_demote'))}</button> ` : `<button class="b sm" data-a="gdpromo" data-id="${id}">${E(T('gd_promote'))}</button> `) + `<button class="b sm" data-a="gdmaster" data-id="${id}">${E(T('gd_transfer'))}</button> ` : ''}<button class="b sm" data-a="gdkick" data-id="${id}">${E(T('gd_kick'))}</button></div>`; }
  }
  h += `</div><div class="bar" style="justify-content:center;margin-top:.4em"><button class="b sm" data-a="gdpg" data-d="-1" ${s.pg <= 0 ? 'disabled' : ''}>${E(T('bw_prev'))}</button><span class="dim">${s.pg + 1}/${pages}</span><button class="b sm" data-a="gdpg" data-d="1" ${s.pg >= pages - 1 ? 'disabled' : ''}>${E(T('bw_next'))}</button></div>`;
  return h;
}
function chatHtml(g) {
  const s = st(); let h = `<div class="botlist" style="max-height:15em;overflow:auto;font-size:.9em">`;
  for (const m of g.chat.slice(-30).reverse()) { const you = m.id === pidOf(G.c); h += `<div class="botrow" style="grid-template-columns:3em 3.2em minmax(6em,1.2fr) 4fr;cursor:default"><span class="dim">${new Date(m.t).getHours()}:${String(new Date(m.t).getMinutes()).padStart(2, '0')}</span>${you ? '<span></span>' : Bots.markHtml()}<b>${E(you ? G.c.name : nameOf(g, m.id))}</b><span>${E(chatText(m))}</span></div>`; }
  return h + `</div><div class="bar" style="margin-top:.5em"><input class="gin" data-i="gdchat" id="gdchat" placeholder="${E(T('gd_chat_ph'))}" value="${E(s.chat)}" maxlength="80" style="width:70%"> <button class="b sm" data-a="gdsend">${E(T('gd_send'))}</button></div>`;
}
function guildRow(g, mine, act) {
  const full = g.members.length >= capOf(g), you = mine === g;
  return `<div class="botrow ${you ? 'sel' : ''}" style="grid-template-columns:2.6em minmax(8em,1.6fr) 3.6em 4.8em 4.6em 5.5em;cursor:default">${embImg(g.em, 2, 1.7)}<b>[${E(g.tag)}] ${E(g.name)}</b><span>${E(T('gd_lv'))} ${g.lv}</span><span>${g.members.length}/${capOf(g)}</span><span class="dim">${g.pts} · ${g.w}-${g.l}</span>${act || ''}</div>`;
}
function findHtml() {
  const s = st(), mine = Gd.mine(); let list = Gd.list.slice(); if (s.onlyOpen) list = list.filter(g => g.open); if (s.q) { const q = s.q.toLowerCase(); list = list.filter(g => g.name.toLowerCase().includes(q) || g.tag.toLowerCase().includes(q)); }
  list.sort((a, b) => b.pts - a.pts); const pages = Math.max(1, Math.ceil(list.length / 10)); s.pg = clamp(s.pg, 0, pages - 1);
  let h = `<div class="bar"><input class="gin" data-i="gdq" placeholder="${E(T('gd_search'))}" value="${E(s.q)}" style="width:10em"> <button class="b sm ${s.onlyOpen ? 'act' : ''}" data-a="gdonly">${E(T('gd_only_open'))}</button></div><div class="botlist">`;
  for (const g of list.slice(s.pg * 10, s.pg * 10 + 10)) { const c = G.c; const ok = !mine && g.open && g.members.length < capOf(g) && c.lv >= g.minLv; h += guildRow(g, mine, mine ? `<span class="dim">${g.minLv > 1 ? E(T('gd_lvreq', { n: g.minLv })) : ''}</span>` : g.members.length >= capOf(g) ? `<span class="dim">${E(T('gd_full'))}</span>` : !g.open ? `<span class="dim">${E(T('gd_closed'))}</span>` : c.lv < g.minLv ? `<span class="dim">${E(T('gd_lvreq', { n: g.minLv }))}</span>` : `<button class="b sm" data-a="gdjoin" data-id="${g.id}">${E(T('gd_join'))}</button>`); }
  return h + `</div><div class="bar" style="justify-content:center;margin-top:.4em"><button class="b sm" data-a="gdpg" data-d="-1" ${s.pg <= 0 ? 'disabled' : ''}>${E(T('bw_prev'))}</button><span class="dim">${s.pg + 1}/${pages}</span><button class="b sm" data-a="gdpg" data-d="1" ${s.pg >= pages - 1 ? 'disabled' : ''}>${E(T('bw_next'))}</button></div>`;
}
function createHtml() {
  const s = st(), f = s.form, c = G.c;
  let h = `<div class="dim">${E(T('gd_cost', { g: U.fmt(COST), l: MIN_LV }))}</div><div style="margin:.4em 0"><input class="gin" data-i="gdname" placeholder="${E(T('gd_name'))}" value="${E(f.name)}" maxlength="16" style="width:14em"> <input class="gin" data-i="gdtag" placeholder="${E(T('gd_tag'))}" value="${E(f.tag)}" maxlength="4" style="width:6em;text-transform:uppercase"></div><h4>${E(T('gd_emblem'))}</h4><div>`;
  for (let i = 0; i < SYM.length; i++) h += `<span class="sym ${f.s === i ? 'on' : ''}" data-a="gdsym" data-k="${i}">${embImg({ s: i, c: f.c }, 2, 1.8)}</span>`;
  h += `</div><div style="margin:.3em 0">`; for (let i = 0; i < COLS.length; i++) h += `<span class="sym ${f.c === i ? 'on' : ''}" data-a="gdcol" data-k="${i}"><i style="display:inline-block;width:1.3em;height:1.1em;background:${COLS[i][0]};border:2px solid ${COLS[i][1]}"></i></span>`;
  return h + `</div><div class="btns"><button class="b" data-a="gdmake">${E(T('gd_create_go'))}</button></div>`;
}
function rankHtml() {
  const s = st(), mine = Gd.mine(), key = { pts: g => g.pts, lv: g => g.lv * 1e7 + g.xp, pow: g => Gd.power(g) }[s.sort] || (g => g.pts);
  const list = Gd.list.slice().sort((a, b) => key(b) - key(a));
  let h = `<div class="bar"><span class="dim">${E(T('gd_rank_by'))}:</span> ${[['pts', 'gd_by_pts'], ['lv', 'gd_by_lv'], ['pow', 'gd_by_pow']].map(([k, l]) => `<button class="b sm ${s.sort === k ? 'act' : ''}" data-a="gdsort" data-k="${k}">${E(T(l))}</button>`).join('')}</div><div class="botlist">`;
  list.slice(0, 30).forEach((g, i) => { h += guildRow(g, mine, `<span class="dim">#${i + 1}${s.sort === 'pow' ? ' · ' + U.fmt(Gd.power(g)) : ''}</span>`); });
  return h + '</div>';
}
function warHtml(g) {
  const s = st(), rk = myRank(g), left = Gd.warsLeft(); let h = `<div class="dim sm">${E(T('gd_war_note'))}</div><div class="dim">${E(T('gd_war_left', { n: WARS_DAY - left, m: WARS_DAY }))}</div>`;
  if (rk === 'm') return h + `<div class="warn">${E(T('gd_war_need'))}</div>`; if (g.members.filter(x => !x.startsWith('p:')).length < 1) return h + `<div class="warn">${E(T('gd_war_few'))}</div>`;
  const foes = Gd.list.filter(x => x !== g && x.members.length >= 3).sort((a, b) => Math.abs(Gd.power(a) - Gd.power(g)) - Math.abs(Gd.power(b) - Gd.power(g))).slice(0, 8);
  if (!s.wfoe || !foes.some(f => f.id === s.wfoe)) s.wfoe = foes[0] && foes[0].id;
  h += `<h4>${E(T('pv_size'))}</h4><div>${[2, 3, 4, 5, 6, 8, 10].map(n => `<button class="b sm ${s.wsize === n ? 'act' : ''}" data-a="gdwset" data-k="wsize" data-v="${n}">${n}v${n}</button>`).join('')}</div><h4>${E(T('pv_skill'))}</h4><div>${[0, 1, 2, 3].map(i => `<button class="b sm ${s.wskill === i ? 'act' : ''}" data-a="gdwset" data-k="wskill" data-v="${i}">${E(T('pv_sk' + i))}</button>`).join('')} ${['elim', 'tdm'].map(m => `<button class="b sm ${s.wmode === m ? 'act' : ''}" data-a="gdwset" data-k="wmode" data-v="${m}">${E(T('pv_m_' + m))}</button>`).join('')}</div><h4>${E(T('gd_war_title'))}</h4><div class="botlist">`;
  for (const f of foes) h += `<div class="botrow ${s.wfoe === f.id ? 'sel' : ''}" style="grid-template-columns:2.6em minmax(8em,1.6fr) 3.6em 5.5em 6em;cursor:pointer" data-a="gdwfoe" data-id="${f.id}">${embImg(f.em, 2, 1.7)}<b>[${E(f.tag)}] ${E(f.name)}</b><span>${E(T('gd_lv'))} ${f.lv}</span><span class="dim">${f.members.length}/${capOf(f)}</span><span class="dim">${E(T('gd_power'))} ${U.fmt(Gd.power(f))}</span></div>`;
  return h + `</div><div class="btns" style="margin-top:.5em"><button class="b" data-a="gdwar" ${left ? '' : 'disabled'}>${E(T('gd_war_start'))}</button></div>`;
}
UI.panels.guild = function () {
  const s = st(), g = Gd.mine(); if (!s.tab || (g && !['home', 'members', 'chat', 'war', 'rank', 'find'].includes(s.tab)) || (!g && !['find', 'create', 'rank'].includes(s.tab))) s.tab = g ? 'home' : 'find';
  let h = `<div class="gdx"><div class="warn">${Bots.markHtml()} ${E(T('gd_note'))}</div>` + (g ? '' : `<div class="dim" style="margin:.3em 0">${E(T('gd_none'))}</div>`) + tabsFor(s, g);
  h += s.tab === 'home' && g ? homeHtml(g) : s.tab === 'members' && g ? membersHtml(g) : s.tab === 'chat' && g ? chatHtml(g) : s.tab === 'war' && g ? warHtml(g) : s.tab === 'rank' ? rankHtml() : s.tab === 'create' ? createHtml() : findHtml();
  return { title: T('gd_title') + (g ? ' · [' + g.tag + '] ' + g.name : ''), html: h + '</div>' };
};
const A = UI.acts;
const R = () => UI.render();
const keepFocus = (sel, e) => { const pos = e && e.target ? e.target.selectionStart : 0; R(); const i = document.querySelector(sel); if (i) { i.focus(); try { i.setSelectionRange(pos, pos); } catch (er) { } } };
A.gdtab = d => { const s = st(); s.tab = d.k; s.pg = 0; s.confirm = ''; R(); };
A.gdpg = d => { st().pg += +d.d; R(); };
A.gdq = (d, e, v) => { const s = st(); s.q = v; s.pg = 0; keepFocus('#win input[data-i="gdq"]', e); };
A.gdonly = () => { const s = st(); s.onlyOpen = !s.onlyOpen; s.pg = 0; R(); };
A.gdjoin = d => { if (Gd.join(d.id)) { st().tab = 'home'; } R(); };
A.gdname = (d, e, v) => { st().form.name = v; }; A.gdtag = (d, e, v) => { st().form.tag = v.toUpperCase(); };
A.gdsym = d => { st().form.s = +d.k; R(); }; A.gdcol = d => { st().form.c = +d.k; R(); };
A.gdmake = () => { const f = st().form; if (Gd.create(f.name, f.tag, { s: f.s, c: f.c })) st().tab = 'home'; R(); };
A.gdmotto = (d, e, v) => { const g = Gd.mine(); if (g && myRank(g) !== 'm') { g.motto = v.slice(0, 60); dirty = true; } };
A.gdminlv = (d, e, v) => { const g = Gd.mine(); if (g && myRank(g) === 'M') { g.minLv = clamp(parseInt(v, 10) || 1, 1, 250); dirty = true; save(true); } };
A.gdopen = () => { const g = Gd.mine(); if (g && myRank(g) === 'M') { g.open = !g.open; save(true); } R(); };
A.gddon = d => { Gd.donate(+d.n); R(); };
A.gdleave = () => { const s = st(); if (s.confirm !== 'leave') { s.confirm = 'leave'; R(); return; } s.confirm = ''; Gd.leave(); s.tab = null; R(); };
A.gddisband = () => { const s = st(); if (s.confirm !== 'dis') { s.confirm = 'dis'; R(); return; } s.confirm = ''; Gd.disband(); s.tab = null; R(); };
A.gdsel = d => { const s = st(); s.sel = s.sel === d.id ? null : d.id; R(); };
A.gdpromo = d => { const g = Gd.mine(); if (g && myRank(g) === 'M' && !g.officers.includes(d.id)) { g.officers.push(d.id); feed(g, 'promo', { a: nameOf(g, d.id) }); save(true); } R(); };
A.gddemo = d => { const g = Gd.mine(); if (g && myRank(g) === 'M') { g.officers = g.officers.filter(x => x !== d.id); feed(g, 'demo', { a: nameOf(g, d.id) }); save(true); } R(); };
A.gdmaster = d => { const g = Gd.mine(); if (g && myRank(g) === 'M') { const me = pidOf(G.c); g.officers = g.officers.filter(x => x !== d.id); if (!g.officers.includes(me)) g.officers.push(me); g.master = d.id; feed(g, 'master', { a: nameOf(g, d.id) }); save(true); } R(); };
A.gdkick = d => { const g = Gd.mine(), rk = g && myRank(g); if (!g || rk === 'm' || d.id === g.master || (rk === 'O' && g.officers.includes(d.id))) return; const r = Bots.get(d.id); g.members = g.members.filter(x => x !== d.id); g.officers = g.officers.filter(x => x !== d.id); delete g.contrib[d.id]; if (r) { r.guildId = null; r.guildTag = ''; } feed(g, 'kick', { a: nameOf(g, d.id) || (r && r.name) }); st().sel = null; save(true); R(); };
A.gdchat = (d, e, v) => { st().chat = v; };
A.gdsend = () => { const g = Gd.mine(), s = st(), inp = document.getElementById('gdchat'), v = ((inp && inp.value) || s.chat || '').trim(); if (!g || !v) return; Gd.say(g, pidOf(G.c), v.slice(0, 80)); s.chat = ''; const on = g.members.filter(id => !id.startsWith('p:') && onlineM(g, id)); if (on.length && Math.random() < 0.7) { const id = rpick(on); setTimeout(() => { const gg = Gd.mine(); if (gg === g) Gd.say(g, id, { r: Math.floor(Math.random() * REPLY.length) }); }, 1200 + Math.random() * 2500); } R(); };
A.gdsort = d => { st().sort = d.k; R(); };
A.gdwset = d => { const s = st(); s[d.k] = d.k === 'wmode' ? d.v : +d.v; R(); };
A.gdwfoe = d => { st().wfoe = d.id; R(); };
A.gdwar = () => { const s = st(); if (Gd.startWar(s.wfoe, s.wsize, s.wskill, s.wmode)) UI.close(); else R(); };
Gd.open = function (tab) { if (tab) st().tab = tab; UI.open('guild'); };
// Guild Hall (NPC) gets a button into the guild panel
{ const _ng = UI.panels.npc_guild; UI.panels.npc_guild = function () { const r = _ng.apply(this, arguments); const g = Gd.mine(); r.html = `<div class="bar" style="margin-bottom:.4em"><button class="b sm act" data-a="gdhall">${E(T('gd_hall') + (g ? ' · [' + g.tag + ']' : ''))}</button></div>` + r.html; return r; }; }
A.gdhall = () => Gd.open();

/* ---------- HUD button + key ---------- */
SB.DEFAULT_KEYS.guild = 'KeyH'; if (!SB.settings.keys.guild || SB.settings.keys.guild === 'KeyG') SB.settings.keys.guild = 'KeyH'; /* G is already 'unlock target' */
Object.assign(SB.STR, { k_guild: ['Guild panel', 'หน้ากิลด์'] });
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
  try { if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && SB.keyPressed('guild') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'guild') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead) && !(G.run && G.run.pvp)) { Gd.open(); return; } } } catch (e) { console.error(e); }
  return _hk.apply(this, arguments); }; }
{ const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=guild]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'guild'; b.title = T('gd_btn', { k: SB.keyLabel(SB.key('guild')) }); b.innerHTML = `<img class="ico" src="${Gd.emblem((Gd.mine() || {}).em || { s: 1, c: 4 }, 1)}" style="image-rendering:pixelated;height:1.7em;width:auto" alt="">` + '<i>' + SB.keyLabel(SB.key('guild')) + '</i>'; const q = mb.querySelector('[data-open=quest]'); if (q) mb.insertBefore(b, q); else mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error('guild hud', e); } return r; }; }

/* ---------- boot ---------- */
Gd.init = function () {
  if (Gd.ready) return; Gd.ready = true;
  try { load(); Gd.catchUp(); } catch (e) { console.error('[guild:init]', e); Gd.list = []; build(1234); }
  save(true);
  setInterval(() => { try { Gd.tickMinutes(0.5); chatTick(); save(); const g = Gd.mine(); if (g && G.c) syncMe(); } catch (e) { console.error('[guild:tick]', e); } }, 30000);
  setInterval(() => { try { chatTick(); } catch (e) { } }, 19000);
  window.addEventListener('beforeunload', () => { try { state.t = Date.now(); save(true); } catch (e) { } });
};
{ const _r = Bots.reset; Bots.reset = function () { const r = _r.apply(this, arguments); try { build(state.seed = ((Math.random() * 4294967295) >>> 0) || 1); if (G.c) G.c.clan = null; save(true); } catch (e) { } return r; }; }
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'gdchat') { e.preventDefault(); UI.acts.gdsend(); } }, true);
Gd.init();
})();
