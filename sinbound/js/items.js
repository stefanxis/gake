/* SINBOUND items, loot generation, stat calculation, progression helpers */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R;
const ARMOR = ['head', 'chest', 'hands', 'legs', 'feet'];
SB.SLOTS = ['weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory', 'accessory2'];
let uidc = 1;
SB.uid = () => 'i' + Date.now().toString(36) + (uidc++).toString(36) + Math.floor(Math.random() * 1e4).toString(36);

/* ---- item generation ---- */
const FLAT_STATS = { atk: 1, matk: 1, def: 1, mdef: 1, maxHp: 1, maxMp: 1, str: 1, dex: 1, int: 1, vit: 1, wis: 1, luk: 1 };
function affixValue(a, ilvl) {
  const t = U.clamp((ilvl - 1) / 29, 0, 1);
  const lo = U.lerp(a.lo1, a.lo30, t), hi = U.lerp(a.hi1, a.hi30, t);
  let v = lo + (hi - lo) * R.f();
  if (ilvl > 30) v *= FLAT_STATS[a.stat] ? ilvl / 30 : 1 + 0.5 * (ilvl - 30) / 220; /* Lv30+: flat stats grow linearly with ilvl, percentage stats only up to x1.5 at ilvl 250 (caps are in calcStats) */
  return (a.stat === 'leech') ? Math.round(v * 10) / 10 : Math.round(v);
}
SB.rollAffix = function (slot, ilvl, exclude, type) {
  const pool = D.affixes.filter(a => (a.slots === 'any' || a.slots.includes(slot)) && !exclude.includes(a.stat) && (!type || a.type === type));
  if (!pool.length) return null;
  const a = R.wpick(pool, x => x.weight);
  return { id: a.id, stat: a.stat, val: affixValue(a, ilvl), type: a.type };
};
SB.genRarity = function (opts) {
  opts = opts || {};
  const bonus = (opts.bonus || 0), min = opts.min || 1;
  const luck = 1 + (opts.drop || 0) / 100;
  let tot = 0; const ws = [];
  for (let r = 1; r <= 7; r++) {
    let w = D.RARITY[r].w; if (r >= 3) w *= luck * (1 + bonus * (r - 2) * 0.55); if (r >= 5 && opts.il > 30) w *= 1 + (opts.il - 30) / 55; if (r < min) w = 0; ws.push(w); tot += w;
  }
  let x = R.f() * tot;
  for (let r = 1; r <= 7; r++) { x -= ws[r - 1]; if (x <= 0) return r; }
  return min;
};
SB.genItem = function (ilvl, opts) {
  opts = opts || {};
  ilvl = Math.max(1, Math.round(ilvl));
  const rar = opts.rar || SB.genRarity(ilvl > 30 ? Object.assign({}, opts, { il: ilvl }) : opts);
  let pool = D.baseItems.filter(b => b.ilvl <= ilvl + 2 && b.ilvl >= ilvl - 12 && (!b.tier || ilvl > 30)); /* tier-30+ bases never appear at ilvl<=30 (keeps Lv<=30 drops identical) */
  if (opts.slot) pool = pool.filter(b => b.slot === opts.slot);
  if (opts.wtype) pool = pool.filter(b => b.wtype === opts.wtype);
  if (!pool.length) pool = D.baseItems.filter(b => (!opts.slot || b.slot === opts.slot) && (!opts.wtype || b.wtype === opts.wtype) && (!b.tier || ilvl > 30));
  const base = R.pick(pool);
  const it = { uid: SB.uid(), kind: 'gear', base: base.id, slot: base.slot, wtype: base.wtype || null, ilvl, rar, aff: [], up: 0, lock: false };
  const nAff = D.RARITY[rar].aff;
  const used = [];
  for (let i = 0; i < nAff; i++) {
    const type = i === 0 ? 'prefix' : i === 1 ? 'suffix' : null;
    const a = SB.rollAffix(base.slot, ilvl, used, type) || SB.rollAffix(base.slot, ilvl, used);
    if (a) { it.aff.push(a); used.push(a.stat); }
  }
  if (rar >= 5) it.fx = R.pick(Object.keys(D.EFFECTS));
  return it;
};
SB.genUnique = function (id, ilvl) {
  const u = D.UNIQUES[id]; ilvl = Math.max(1, Math.round(ilvl));
  const it = { uid: SB.uid(), kind: 'gear', uniq: id, base: null, slot: u.slot, wtype: u.wtype || null, ilvl, rar: u.rar, aff: [], up: 0, lock: false, fx: u.effect || null, set: u.set || null };
  for (const k in u.stats) it.aff.push({ id: 'u_' + k, stat: k, val: Math.round((u.stats[k][0] + u.stats[k][1] * ilvl) * 10) / 10, type: 'uniq' });
  return it;
};
SB.baseOf = it => it.base ? D.baseItems.find(b => b.id === it.base) : null;
SB.itemName = function (it) {
  if (it.kind === 'mat') return SB.n(D.MATS[it.id]);
  if (it.kind === 'cons') return SB.n(D.CONS[it.id].name);
  if (it.uniq) return SB.n(D.UNIQUES[it.uniq].name) + (it.up ? ' +' + it.up : '');
  const b = SB.baseOf(it); let nm = SB.n(b.name);
  const pre = it.aff.find(a => a.type === 'prefix'), suf = it.aff.find(a => a.type === 'suffix');
  const en = SB.settings.lang === 'en';
  const pa = pre && D.affixes.find(x => x.id === pre.id), sa = suf && D.affixes.find(x => x.id === suf.id);
  if (en) nm = (pa ? SB.n(pa.name) + ' ' : '') + nm + (sa ? ' ' + SB.n(sa.name) : '');
  else nm = nm + (pa ? ' ' + SB.n(pa.name) : '') + (sa ? ' ' + SB.n(sa.name) : '');
  return nm + (it.up ? ' +' + it.up : '');
};
SB.itemBase = function (it) { // returns base numbers with upgrade scaling
  const m = 1 + (it.up || 0) * 0.07;
  if (it.uniq) return {};
  const b = SB.baseOf(it).base, o = {};
  for (const k in b) { if (k === 'aspd') o[k] = b[k]; else o[k] = Math.round(b[k] * m * (1 + (it.ilvl - SB.baseOf(it).ilvl) * 0.012)); }
  return o;
};
SB.itemStats = function (it) { // flat stat contributions of an item
  const s = {};
  const add = (k, v) => { s[k] = (s[k] || 0) + v; };
  const mu = 1 + (it.up || 0) * 0.07;
  if (!it.uniq) { const b = SB.itemBase(it); for (const k in b) { if (k !== 'aspd') add(k, b[k]); } }
  for (const a of it.aff) add(a.stat, a.type === 'uniq' ? a.val * mu : a.val);
  return s;
};
SB.itemValue = function (it) {
  if (it.kind === 'mat') return 3; if (it.kind === 'cons') return Math.floor((D.CONS[it.id].price || 5) / 3);
  return Math.round((6 + it.ilvl * 3.5) * D.RARITY[it.rar].gold * (1 + it.up * 0.4));
};
SB.salvageOf = it => Math.max(1, Math.round(D.RARITY[it.rar].gold / 2 + it.ilvl / 6)) + (it.up || 0);
SB.rarCol = it => D.RARITY[it.rar || 1].color;

/* ---- inventory helpers ---- */
SB.INV_BASE = 500; SB.INV_STEP = 100; SB.INV_MAXUP = 10; SB.INV_SIZE = SB.INV_BASE; SB.STASH_SIZE = 200;
SB.invSize = c => SB.INV_BASE + SB.INV_STEP * Math.min(SB.INV_MAXUP, (c && c.bagUp) || 0);
SB.bagCost = c => { const n = (c && c.bagUp) || 0; return n >= SB.INV_MAXUP ? 0 : 2000 * (n + 1) * (n + 1); };
SB.stackKey = it => it.kind + ':' + it.id;
SB.addToList = function (list, size, it) { // returns true if added
  if (it.kind === 'mat' || it.kind === 'cons') {
    const ex = list.find(x => x && x.kind === it.kind && x.id === it.id);
    if (ex) { ex.qty += it.qty || 1; return true; }
  }
  for (let i = 0; i < size; i++) if (!list[i]) { list[i] = it; return true; }
  if (list.length < size) { list.push(it); return true; }
  return false;
};
SB.addItem = function (c, it) { if (it.kind !== 'gear' && !it.qty) it.qty = 1; return SB.addToList(c.inv, SB.invSize(c), it); };
SB.countOf = function (c, kind, id) { let n = 0; for (const x of c.inv) if (x && x.kind === kind && x.id === id) n += x.qty; return n; };
SB.takeOf = function (c, kind, id, n) {
  for (let i = 0; i < c.inv.length && n > 0; i++) {
    const x = c.inv[i]; if (x && x.kind === kind && x.id === id) { const t = Math.min(n, x.qty); x.qty -= t; n -= t; if (x.qty <= 0) c.inv[i] = null; }
  }
};
SB.mat = (id, qty) => ({ kind: 'mat', id, qty: qty || 1 });
SB.cons = (id, qty) => ({ kind: 'cons', id, qty: qty || 1 });

/* ---- progression ---- */
SB.expNeed = lv => D.expNeed(lv);
SB.paraNeed = lv => Math.round(SB.expNeed(D.MAX_LV) * 0.35 * (1 + lv * 0.05));

SB.newChar = function (name, cls, sin) {
  const C = D.CLASSES[cls];
  const c = {
    id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e5).toString(36), name, cls, sin, lv: 1, xp: 0, ap: 0, sp: 0, v: SB.SAVE_VERSION,
    attr: Object.assign({}, C.base), gold: 100, inv: new Array(SB.INV_SIZE).fill(null), stash: new Array(SB.STASH_SIZE).fill(null), equip: {},
    hotbar: new Array(10).fill(null), skillLv: {}, passives: {}, buffs: [], hp: null, mp: null, zone: 'town', created: Date.now(), seed: Math.floor(Math.random() * 4e9), imported: false
  };
  const w = SB.genItem(1, { rar: 1, slot: 'weapon', wtype: D.baseItems.find(b => b.id === D.STARTER[cls]).wtype });
  w.base = D.STARTER[cls]; c.equip.weapon = w;
  SB.addItem(c, SB.cons('hp_s', 5)); SB.addItem(c, SB.cons('mp_s', 3)); SB.addItem(c, SB.cons('scroll', 1));
  for (const s of C.skills) if (D.SKILLS[s].lv <= 1) c.skillLv[s] = 1;
  c.skillLv[D.SINS[sin].skill] = 1;
  SB.migrate(c);
  c.hotbar[0] = { t: 'skill', id: C.skills[0] }; c.hotbar[1] = { t: 'skill', id: D.SINS[sin].skill };
  c.hotbar[8] = { t: 'item', kind: 'cons', id: 'hp_s' }; c.hotbar[9] = { t: 'item', kind: 'cons', id: 'mp_s' };
  c.q.active.m1 = { n: 0 };
  return c;
};

SB.addXp = function (c, amount) { // returns number of level-ups
  let ups = 0;
  if (c.lv >= D.MAX_LV) { // paragon
    c.para.xp += amount;
    while (c.para.lv < 50 && c.para.xp >= SB.paraNeed(c.para.lv)) { c.para.xp -= SB.paraNeed(c.para.lv); c.para.lv++; c.para.pts.free = (c.para.pts.free || 0) + 1; ups++; }
    return ups;
  }
  c.xp += amount;
  while (c.lv < D.MAX_LV && c.xp >= SB.expNeed(c.lv)) {
    c.xp -= SB.expNeed(c.lv); c.lv++; c.ap += 4; c.sp += D.spGain(c.lv); ups++;
    const g = D.CLASSES[c.cls].grow; for (const k in g) c.attr[k] += g[k]; // auto growth
    for (const k in c.attr) c.attr[k] = Math.round(c.attr[k] * 10) / 10;
    c.stats.maxLv = Math.max(c.stats.maxLv || 1, c.lv);
  }
  if (c.lv >= D.MAX_LV) c.xp = 0;
  return ups;
};

/* ---- derived stats ---- */
SB.calcStats = function (c, extra) {
  const S = {}; const add = (k, v) => { S[k] = (S[k] || 0) + v; };
  const A = c.attr; const fx = new Set(); const sets = {};
  let wp = null, aspdW = 1;
  for (const slot of SB.SLOTS) {
    const it = c.equip[slot]; if (!it) continue;
    const st = SB.itemStats(it); for (const k in st) add(k, st[k]);
    if (slot === 'weapon') { wp = it.wtype; aspdW = it.uniq ? 1 : (SB.baseOf(it).base.aspd || 1); }
    if (it.fx) fx.add(it.fx); if (it.set) sets[it.set] = (sets[it.set] || 0) + 1;
  }
  for (const sid in sets) { const bonus = D.SETS[sid]; for (const n of [2, 3, 4]) if (sets[sid] >= n && bonus[n]) for (const k in bonus[n]) add(k, bonus[n][k]); }
  for (const p in c.passives) { const d = D.PASSIVES[p]; if (d) for (const k in d.stats) add(k, d.stats[k] * c.passives[p]); }
  for (const g in c.guild.perks) { const d = D.GUILD_PERKS[g]; if (d) for (const k in d.stats) add(k, d.stats[k] * c.guild.perks[g]); }
  if (c.awaken) { const aw = D.AWAKENINGS[c.awaken]; if (aw) for (const k in aw.stats) add(k, aw.stats[k]); }
  for (const k in c.para.pts) { const d = D.PARA[k]; if (d) for (const s in d.stats) add(s, d.stats[s] * c.para.pts[k]); }
  for (const b of c.buffs) for (const k in b.stats) add(k, b.stats[k]);
  if (extra) for (const k in extra) add(k, extra[k]);
  const sin = c.sin;
  const m = c.mastery[wp] || 0; // mastery level 0..10 → +2% dmg each
  add('allDmg', m * 2);
  const pref = D.CLASSES[c.cls].pref.includes(wp) ? 10 : 0; add('allDmg', pref);
  if (sin === 'pride') add('crit', 5); if (sin === 'greed') { add('gold', 30); add('drop', 12); } if (sin === 'lust') { add('aspd', 10); add('leech', 4); }
  if (sin === 'sloth') { S.def = (S.def || 0) * 1.15; }
  const str = A.str + (S.str || 0), dex = A.dex + (S.dex || 0), int = A.int + (S.int || 0), vit = A.vit + (S.vit || 0), wis = A.wis + (S.wis || 0), luk = A.luk + (S.luk || 0);
  const o = { lv: c.lv, str, dex, int, vit, wis, luk, wtype: wp, fx, sets };
  o.maxHp = Math.round((60 + vit * 8 + c.lv * 10 + (S.maxHp || 0)) * (c.cls === 'swordsman' ? D.SWORD_HP_MUL : 1)); /* melee must absorb boss telegraph mistakes: see D.SWORD_HP_MUL */
  o.maxMp = Math.round(30 + wis * 5 + int * 2 + c.lv * 3 + (S.maxMp || 0));
  o.P = (S.atk || 0) + str * 1.0 + dex * 0.5;
  o.M = (S.matk || 0) + int * 1.3 + wis * 0.3;
  if (wp === 'staff') o.P *= 0.6;
  o.def = (S.def || 0) + vit * 0.6; o.mdef = (S.mdef || 0) + wis * 0.6 + int * 0.2;
  if (sin === 'sloth') { o.def *= 1; o.def += 0; }
  o.crit = U.clamp(5 + luk * 0.3 + dex * 0.1 + (S.crit || 0), 0, 80);
  o.critDmg = 150 + luk * 0.5 + (S.critDmg || 0); if (c.lv > 30 && o.critDmg > 400) o.critDmg = 400 + (o.critDmg - 400) * 0.25; /* soft cap (never reached by Lv<=30 builds) */
  let asp = dex * 0.4 + (S.aspd || 0); if (c.lv > 30 && asp > 150) asp = 150 + (asp - 150) * 0.3; /* soft cap beyond +150% */
  o.aspd = aspdW * (1 + asp / 100);
  o.cdr = U.clamp((S.cdr || 0) + wis * 0.15, 0, 50);
  o.move = 1 + (c.lv > 30 ? Math.min(100, S.move || 0) : (S.move || 0)) / 100;
  o.dodge = U.clamp((S.dodge || 0) + dex * 0.12, 0, 40);
  o.leech = c.lv > 30 ? Math.min(20, S.leech || 0) : (S.leech || 0);
  o.allDmg = S.allDmg || 0;
  for (const e of ['Fire', 'Ice', 'Lightning', 'Dark', 'Light']) { o['dmg' + e] = S['dmg' + e] || 0; o['res' + e] = U.clamp(S['res' + e] || 0, -100, 75); }
  o.gold = S.gold || 0; o.drop = (S.drop || 0) + luk * 0.4; o.xp = S.xp || 0;
  o.mag = wp === 'staff';
  o.wprof = wp;
  return o;
};

/* build a synthetic character for arena bots */
SB.botChar = function (lv, cls, tier) {
  const sin = R.pick(Object.keys(D.SINS));
  const c = SB.newChar('Bot', cls, sin); c.lv = lv; c.attr = Object.assign({}, D.CLASSES[cls].base);
  const g = D.CLASSES[cls].grow; for (const k in g) c.attr[k] += g[k] * (lv - 1);
  const free = (lv - 1) * 4; const main = D.CLASSES[cls].grow; const keys = Object.keys(main);
  for (let i = 0; i < free; i++) c.attr[i % 3 === 2 ? 'vit' : keys[i % keys.length]] += 1;
  const wt = D.baseItems.find(b => b.id === D.STARTER[cls]).wtype;
  const rar = Math.min(7, 1 + tier + (lv > 60 ? 1 : 0) + (lv > 150 ? 1 : 0)); lv = Math.max(1, lv - 2); /* arena opponents of Lv60+/150+ wear better rarities */
  c.equip = {}; c.equip.weapon = SB.genItem(lv, { rar, slot: 'weapon', wtype: wt });
  for (const s of ARMOR) c.equip[s] = SB.genItem(lv, { rar: Math.max(1, rar - 1), slot: s });
  c.skillLv = {}; c.hotbar = [];
  for (const s of (D.CLASSES[cls].botSkills || D.CLASSES[cls].skills)) if (D.SKILLS[s].lv <= lv) c.skillLv[s] = Math.min(D.SKILLS[s].max || 5, 1 + (tier));
  c.skillLv[D.SINS[sin].skill] = 1 + tier;
  return c;
};
})();
