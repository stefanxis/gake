/* SINBOUND Endgame after Lv250 (system 15, roadmap L3): Paragon Skill tree, the Abyss Ladder (tiered high-level boss trials),
   Abyss Marks shop (Mythic caches etc.), endgame achievements and a simulated BOT ranking. Key Y. Text is bilingual. State: c.eg. Everything local. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, C = SB.Combat, UI = SB.UI, Game = SB.Game, T = (k, v) => SB.t(k, v), N = SB.n;
if (!C || !UI || !Game) return;
const L = (en, th) => ({ en, th }), E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), Eg = SB.Endgame = {};
const MAXT = 30, ORDER = ['wrath', 'pride', 'lust', 'envy', 'gluttony', 'greed', 'sloth'];
/* ---- Paragon Skills: 10 nodes x 5 ranks, 1 point per rank ---- */
const NODES = {
  might:   { n: L('Titan\'s Might', 'พลังไททัน'), d: L('+1.5% damage per rank', 'ดาเมจ +1.5% ต่อแรงค์'), s: { allDmg: 1.5 }, ic: '#e0553a' },
  fort:    { n: L('Fortress', 'ป้อมปราการ'), d: L('+400 max HP, +8 DEF/MDEF per rank', 'HP +400 DEF/MDEF +8 ต่อแรงค์'), s: { maxHp: 400, def: 8, mdef: 8 }, ic: '#5b8fd9' },
  keen:    { n: L('Keen Edge', 'คมสุดขีด'), d: L('+0.8% crit, +4% crit damage per rank', 'คริ +0.8% ดาเมจคริ +4% ต่อแรงค์'), s: { crit: 0.8, critDmg: 4 }, ic: '#f1c40f' },
  haste:   { n: L('Overclock', 'เร่งจังหวะ'), d: L('+2% attack speed, +1% cooldown reduction per rank', 'ความเร็วโจมตี +2% คูลดาวน์ -1% ต่อแรงค์'), s: { aspd: 2, cdr: 1 }, ic: '#2ecc71' },
  vamp:    { n: L('Blood Pact', 'พันธะโลหิต'), d: L('+0.3% life leech per rank', 'ดูดเลือด +0.3% ต่อแรงค์'), s: { leech: 0.3 }, ic: '#c0392b' },
  fortune: { n: L('Fortune\'s Edge', 'โชคนำทาง'), d: L('+4% gold, +3% item drops per rank', 'ทอง +4% ไอเทมดรอป +3% ต่อแรงค์'), s: { gold: 4, drop: 3 }, ic: '#e6b422' },
  scholar: { n: L('Scholar', 'นักวิชา'), d: L('+3% experience per rank', 'EXP +3% ต่อแรงค์'), s: { xp: 3 }, ic: '#9b59b6' },
  wind:    { n: L('Windwalker', 'ย่ำลม'), d: L('+1.5% move speed, +0.5% dodge per rank', 'ความเร็วเดิน +1.5% หลบ +0.5% ต่อแรงค์'), s: { move: 1.5, dodge: 0.5 }, ic: '#7fd1ce' },
  elem:    { n: L('Elemental Mastery', 'เชี่ยวชาญธาตุ'), d: L('+2% damage of every element per rank', 'ดาเมจทุกธาตุ +2% ต่อแรงค์'), s: { dmgFire: 2, dmgIce: 2, dmgLightning: 2, dmgDark: 2, dmgLight: 2 }, ic: '#e67e22' },
  sanct:   { n: L('Sanctuary', 'ที่หลบภัย'), d: L('+3% resistance to every element per rank', 'ต้านทานทุกธาตุ +3% ต่อแรงค์'), s: { resFire: 3, resIce: 3, resLightning: 3, resDark: 3, resLight: 3 }, ic: '#ecf0f1' }
};
const NK = Object.keys(NODES), RMAX = 5;
const S = () => { const c = SB.G && SB.G.c; if (!c) return null; const s = c.eg = c.eg || {}; s.rk = s.rk || {}; s.best = s.best || 0; s.marks = s.marks || 0; s.spent = s.spent || 0; s.clears = s.clears || 0; s.mythic = s.mythic || 0; s.ach = s.ach || {}; s.bestT = s.bestT || {}; s.titles = s.titles || []; return s; };
Eg.NODES = NODES;
const unlocked = () => { const c = SB.G && SB.G.c; return !!c && c.lv >= D.MAX_LV; };
Eg.points = () => { const c = SB.G.c, s = S(); return (c.para ? c.para.lv : 0) + Math.floor(s.best / 2); };
Eg.used = () => { const s = S(); let n = 0; for (const k in s.rk) n += s.rk[k]; return n; };
Eg.free = () => Eg.points() - Eg.used();
Eg.rank = id => (S().rk[id] || 0);
Eg.buy = function (id) { const s = S(); if (!NODES[id] || !s || Eg.free() <= 0 || (s.rk[id] || 0) >= RMAX) return false; s.rk[id] = (s.rk[id] || 0) + 1; Game.recalc(); return true; };
Eg.respec = function () { const s = S(), c = SB.G.c, cost = 50000; if (!Eg.used() || c.gold < cost) return false; c.gold -= cost; s.rk = {}; Game.recalc(); return true; };
const ACH = [
  { id: 'e_t1', n: L('Into the Abyss', 'ก้าวสู่หุบเหว'), f: s => s.best >= 1, m: 3 }, { id: 'e_t5', n: L('Abyss Walker', 'ผู้ย่ำหุบเหว'), f: s => s.best >= 5, m: 8 },
  { id: 'e_t10', n: L('Abyss Delver', 'ผู้ดำดิ่ง'), f: s => s.best >= 10, m: 15 }, { id: 'e_t20', n: L('Abyss Warden', 'ผู้พิทักษ์หุบเหว'), f: s => s.best >= 20, m: 25 },
  { id: 'e_t30', n: L('Master of the Abyss', 'เจ้าแห่งหุบเหว'), f: s => s.best >= MAXT, m: 50 },
  { id: 'e_p10', n: L('Paragon 10', 'พารากอน 10'), f: (s, c) => c.para.lv >= 10, m: 5 }, { id: 'e_p30', n: L('Paragon 30', 'พารากอน 30'), f: (s, c) => c.para.lv >= 30, m: 12 },
  { id: 'e_p50', n: L('Paragon Complete', 'พารากอนครบ'), f: (s, c) => c.para.lv >= 50, m: 25 },
  { id: 'e_m1', n: L('Mythic Find', 'พบไอเทมมิธิก'), f: s => s.mythic >= 1, m: 5 }, { id: 'e_m5', n: L('Mythic Collector', 'นักสะสมมิธิก'), f: s => s.mythic >= 5, m: 15 },
  { id: 'e_r1', n: L('A Perfected Node', 'โหนดสมบูรณ์'), f: s => NK.some(k => (s.rk[k] || 0) >= RMAX), m: 5 }, { id: 'e_r5', n: L('Five Perfected Nodes', 'โหนดสมบูรณ์ห้าอัน'), f: s => NK.filter(k => (s.rk[k] || 0) >= RMAX).length >= 5, m: 20 },
  { id: 'e_c25', n: L('Veteran of 25 Trials', 'ผ่านการทดสอบ 25 ครั้ง'), f: s => s.clears >= 25, m: 10 }
];
Eg.ACH = ACH;
/* ---- Abyss ---- */
const BOSSOF = { wrath: 'wrath_titan', pride: 'pride_archon', lust: 'lust_siren', envy: 'envy_mirage', gluttony: 'gluttony_maw', greed: 'greed_hoarder', sloth: 'sloth_wyrm' };
Eg.tierInfo = function (t) { const sin = ORDER[(t - 1) % 7], bid = BOSSOF[sin], b = D.BOSSES[bid]; return { bid, sin, lv: Math.max(D.MAX_LV - 10, b.lv[2]) + 3 * t, hpX: 1 + 0.22 * (t - 1), atkX: 1 + 0.05 * (t - 1) }; };
Eg.canEnter = t => { const s = S(); return unlocked() && t >= 1 && t <= MAXT && t <= s.best + 1; };
Eg.enter = function (t) { if (!Eg.canEnter(t) || (SB.G.run && SB.G.run.pvp)) return false; const ti = Eg.tierInfo(t); ti.tier = t; UI.close(); try { Game.enterZone('dungeon', { diff: 0, boss: ti.bid, abyss: ti }); } catch (e) { console.error(e); return false; } return true; };
Eg.clear = function (ab) {
  const s = S(), c = SB.G.c, t = ab.tier, first = t > s.best; const secs = Math.round(SB.G.time - ((SB.G.run && SB.G.run.t0) || SB.G.time));
  if (first) s.best = t; if (!s.bestT[t] || secs < s.bestT[t]) s.bestT[t] = secs; s.clears++;
  const marks = 2 + Math.floor(t * 0.8) + (first ? 3 : 0); s.marks += marks; C.gold(Math.round((20000 + t * 6000) * (first ? 2 : 1))); C.xp(Math.round(SB.expNeed(D.MAX_LV) * 0.05 * (1 + t * 0.1)));
  if ((first && t % 3 === 0) || (!first && Math.random() < 0.08)) Eg.giveMythic(t);
  UI.toast('Abyss ' + t + ' ✓ +' + marks + ' ' + T('eg_marks'), '#b36bff'); Game.recalc(); Eg.checkAch();
};
Eg.giveMythic = function (t) { const c = SB.G.c, s = S(), it = SB.genItem(D.MAX_LV + 2 + (t || 0), { rar: 6, min: 6, bonus: 2 }); if (!it) return null; if (it.rar < 6) { it.rar = 6; } s.mythic++; SB.addItem(c, it); UI.toast(T('eg_mythic') + ': ' + SB.itemName(it), SB.rarCol(it)); return it; };
{ const k0 = C.killEnemy; C.killEnemy = function (e) { const r = k0.apply(this, arguments); try {
  const ab = SB.G.run && SB.G.run.abyss; if (ab && e && e.kind === 'boss' && e.bid === ab.bid && !ab.done) { ab.done = 1; Eg.clear(ab); }
} catch (er) { console.error('[endgame]', er); } return r; }; }
Eg.checkAch = function () { const s = S(), c = SB.G && SB.G.c; if (!s || !c || !unlocked()) return; for (const a of ACH) { if (s.ach[a.id] || !a.f(s, c)) continue; s.ach[a.id] = 1; s.marks += a.m; UI.toast('🏆 ' + N(a.n) + ' +' + a.m + ' ' + T('eg_marks'), '#b36bff'); } };
const _tk = SB.tickHooks = SB.tickHooks || []; let _t = 0; _tk.push(function (dt) { _t += dt; if (_t > 3) { _t = 0; try { Eg.checkAch(); } catch (e) { console.error(e); } } });
const _cs = SB.calcStats;
SB.calcStats = function (c, extra) { const r = c && c.eg && c.eg.rk; if (r) { const ex = Object.assign({}, extra || {}); for (const k in r) { const n = NODES[k]; if (n) for (const st in n.s) ex[st] = (ex[st] || 0) + n.s[st] * r[k]; } extra = ex; } return _cs.call(this, c, extra); };
/* ---- marks shop ---- */
const SHOP = [
  { id: 'mythic', n: L('Mythic Cache', 'หีบมิธิก'), d: L('One Mythic item (iLv 252+).', 'ไอเทมมิธิก 1 ชิ้น (iLv 252+)'), cost: 30 },
  { id: 'void', n: L('Void Thread x2', 'เส้นด้ายว่างเปล่า x2'), d: L('For Voidweave in the Workshop (O).', 'ใช้ Voidweave ในโรงงาน (O)'), cost: 12 },
  { id: 'blessed', n: L('Blessed Stone x3', 'หินพร x3'), d: L('Protects upgrades.', 'กันของตกเลเวลตอนตีบวก'), cost: 6 },
  { id: 'ink', n: L('Rune Ink x3', 'หมึกรูน x3'), d: L('Polish affixes at the Workshop.', 'ขัดออฟฟิกซ์ที่โรงงาน'), cost: 6 },
  { id: 'para', n: L('Paragon Tome', 'ตำราพารากอน'), d: L('Grants half of the current paragon level\'s EXP.', 'ให้ EXP พารากอนครึ่งเลเวลปัจจุบัน'), cost: 10 }
];
Eg.SHOP = SHOP;
Eg.buyShop = function (id) { const s = S(), c = SB.G.c, it = SHOP.find(x => x.id === id); if (!it || s.marks < it.cost) return false; s.marks -= it.cost;
  if (id === 'mythic') Eg.giveMythic(s.best); else if (id === 'void') SB.addItem(c, SB.mat('voidthread', 2)); else if (id === 'blessed') SB.addItem(c, SB.mat('blessed', 3)); else if (id === 'ink') SB.addItem(c, SB.mat('rerollink', 3));
  else if (id === 'para') { if (c.para.lv >= 50) { s.marks += it.cost; return false; } c.para.xp += Math.round(SB.paraNeed(c.para.lv) * 0.5); }
  return true; };
/* ---- simulated BOT ranking ---- */
const hash = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return (h >>> 0) % 1000 / 1000; };
Eg.board = function () { const s = S(), c = SB.G.c, Bots = SB.Bots, list = [];
  if (Bots && Bots.roster) for (const r of Bots.roster) { if (r.lv < 150) continue; const j = hash(r.id + 'abyss'); const t = Math.max(0, Math.min(MAXT, Math.round((r.lv - 150) / 100 * 14 + (r.gear || 0) * 0.08 + j * 9))); list.push({ n: Bots.label(r), t, p: Math.min(50, Math.max(0, Math.round((r.lv - 200) * 0.5 + j * 12))), bot: 1 }); }
  list.push({ n: c.name, t: s.best, p: c.para.lv, bot: 0 }); list.sort((a, b) => b.t - a.t || b.p - a.p); return list; };
/* ---- panel ---- */
const A = UI.acts;
UI.panels.endgame = function () {
  const c = SB.G.c, s = S(); if (!s) return { title: T('eg_title'), html: '' }; const tab = UI.st.egTab || 'para';
  if (!unlocked()) return { title: T('eg_title'), html: '<div class="dim" style="padding:1em">' + E(T('eg_locked', { n: D.MAX_LV })) + '</div>' };
  let h = '<div class="bar" style="gap:.3em">' + ['para', 'abyss', 'shop', 'ach', 'rank'].map(k => '<button class="b sm ' + (tab === k ? 'act' : '') + '" data-a="eg_tab" data-k="' + k + '">' + E(T('eg_t_' + k)) + '</button>').join('') + '<span class="dim" style="margin-left:auto">' + E(T('eg_marks')) + ': <b>' + s.marks + '</b></span></div>';
  if (tab === 'para') {
    h += '<div class="dim" style="margin:.3em 0">' + E(T('eg_pts', { f: Eg.free(), t: Eg.points() })) + '</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(15em,1fr));gap:.4em">';
    for (const k of NK) { const n = NODES[k], r = Eg.rank(k); h += '<div class="card" style="padding:.4em .6em;border:1px solid ' + n.ic + '66;border-left:4px solid ' + n.ic + ';border-radius:6px"><b style="color:' + n.ic + '">' + E(N(n.n)) + '</b> <span class="dim">' + r + '/' + RMAX + '</span><div class="dim" style="font-size:.85em">' + E(N(n.d)) + '</div><div style="margin:.15em 0">' + '■'.repeat(r) + '<span class="dim">' + '□'.repeat(RMAX - r) + '</span></div>' + (r < RMAX ? '<button class="b sm" data-a="eg_buy" data-id="' + k + '"' + (Eg.free() <= 0 ? ' disabled' : '') + '>+1</button>' : '<span class="good">MAX</span>') + '</div>'; }
    h += '</div><div style="margin-top:.5em"><button class="b sm" data-a="eg_respec">' + E(T('eg_respec')) + ' (50,000g)</button></div>';
  } else if (tab === 'abyss') {
    h += '<div class="dim" style="margin:.3em 0">' + E(T('eg_abyss_note', { b: s.best, m: MAXT })) + '</div>';
    const from = Math.max(1, Math.min(MAXT - 5, (UI.st.egFrom || Math.max(1, s.best - 1)))); h += '<div class="bar"><button class="b sm" data-a="eg_pg" data-d="-6">◀</button><button class="b sm" data-a="eg_pg" data-d="6">▶</button></div>';
    for (let t = from; t < from + 6 && t <= MAXT; t++) { const ti = Eg.tierInfo(t), d = D.SINS[ti.sin], ok = Eg.canEnter(t), done = t <= s.best; h += '<div class="card" style="display:flex;gap:.5em;align-items:center;padding:.3em .6em;margin:.2em 0;border:1px solid ' + d.color + '55;border-left:4px solid ' + d.color + ';border-radius:6px"><b style="min-width:4em">' + E(T('eg_tier', { n: t })) + '</b><span style="flex:1">' + E(N(D.BOSSES[ti.bid].name)) + ' <span class="dim">Lv ' + ti.lv + ' · HP ×' + ti.hpX.toFixed(2) + ' · ATK ×' + ti.atkX.toFixed(2) + (s.bestT[t] ? ' · ⏱ ' + s.bestT[t] + 's' : '') + '</span></span>' + (done ? '<span class="good">✓</span>' : '') + '<button class="b sm ' + (ok ? 'act' : '') + '" data-a="eg_go" data-t="' + t + '"' + (ok ? '' : ' disabled') + '>' + E(T('eg_go')) + '</button></div>'; }
  } else if (tab === 'shop') {
    h += '<div style="margin-top:.4em">' + SHOP.map(x => '<div class="card" style="display:flex;gap:.5em;align-items:center;padding:.3em .6em;margin:.2em 0;border:1px solid #b36bff55;border-radius:6px"><span style="flex:1"><b>' + E(N(x.n)) + '</b><div class="dim" style="font-size:.85em">' + E(N(x.d)) + '</div></span><button class="b sm" data-a="eg_shop" data-id="' + x.id + '"' + (s.marks < x.cost ? ' disabled' : '') + '>' + x.cost + ' ' + E(T('eg_marks')) + '</button></div>').join('') + '</div>';
  } else if (tab === 'ach') {
    h += '<div style="margin-top:.4em">' + ACH.map(a => '<div style="padding:.2em .4em;' + (s.ach[a.id] ? '' : 'opacity:.55') + '">' + (s.ach[a.id] ? '🏆 ' : '🔒 ') + '<b>' + E(N(a.n)) + '</b> <span class="dim">+' + a.m + ' ' + E(T('eg_marks')) + '</span></div>').join('') + '</div>';
  } else {
    const b = Eg.board(); h += '<div class="dim" style="margin:.3em 0">' + E(T('eg_rank_note')) + '</div><table style="width:100%;border-collapse:collapse">' + b.slice(0, 12).map((r, i) => '<tr style="' + (r.bot ? '' : 'color:#ffd23f;font-weight:bold') + '"><td style="width:2em">' + (i + 1) + '</td><td>' + E(r.n) + (r.bot ? ' <span class="dim">BOT</span>' : '') + '</td><td>' + E(T('eg_tier', { n: r.t })) + '</td><td class="dim">✦' + r.p + '</td></tr>').join('') + '</table>';
    const me = b.findIndex(r => !r.bot) + 1; h += '<div style="margin-top:.4em">' + E(T('eg_myrank', { n: me, t: b.length })) + '</div>';
  }
  return { title: T('eg_title'), html: '<div style="padding:.2em .1em">' + h + '<div class="dim" style="margin-top:.5em;font-size:.85em">' + E(T('eg_note')) + '</div></div>' };
};
A.eg_tab = d => { UI.st.egTab = d.k; UI.render(); }; A.eg_buy = d => { Eg.buy(d.id); UI.render(); }; A.eg_respec = () => { Eg.respec(); UI.render(); };
A.eg_go = d => { Eg.enter(+d.t); }; A.eg_shop = d => { Eg.buyShop(d.id); UI.render(); }; A.eg_pg = d => { UI.st.egFrom = Math.max(1, Math.min(MAXT - 5, (UI.st.egFrom || Math.max(1, S().best - 1)) + (+d.d))); UI.render(); };
Object.assign(SB.STR, {
  eg_title: ['Endgame (Lv 250+)', 'เอนด์เกม (เลเวล 250+)'], eg_btn: ['Endgame ({k})', 'เอนด์เกม ({k})'], k_endgame: ['Endgame panel', 'หน้าเอนด์เกม'], eg_locked: ['Reach Lv {n} to unlock Paragon Skills, the Abyss Ladder and Mythic rewards.', 'ถึงเลเวล {n} เพื่อปลดล็อกสกิลพารากอน บันไดหุบเหว และรางวัลมิธิก'],
  eg_t_para: ['Paragon Skills', 'สกิลพารากอน'], eg_t_abyss: ['Abyss Ladder', 'บันไดหุบเหว'], eg_t_shop: ['Marks Shop', 'ร้านมาร์ก'], eg_t_ach: ['Achievements', 'ความสำเร็จ'], eg_t_rank: ['Ranking', 'อันดับ'],
  eg_marks: ['Abyss Marks', 'มาร์กหุบเหว'], eg_mythic: ['Mythic', 'มิธิก'], eg_pts: ['Free points: {f} / {t} (1 per Paragon level + 1 per 2 Abyss tiers cleared)', 'แต้มว่าง: {f} / {t} (1 ต่อเลเวลพารากอน + 1 ต่อ 2 ชั้นหุบเหวที่ผ่าน)'], eg_respec: ['Reset ranks', 'รีเซ็ตแรงค์'],
  eg_abyss_note: ['Each tier is a sin boss at a higher level, with more HP and attack. Clear tier N to unlock N+1. Best: {b}/{m}. First clears give Marks, gold, and a Mythic cache every third tier.', 'แต่ละชั้นคือบอสบาปที่เลเวลสูงขึ้น เลือดและพลังโจมตีมากขึ้น ผ่านชั้น N เพื่อปลดล็อกชั้น N+1 ดีที่สุด: {b}/{m} ผ่านครั้งแรกได้มาร์ก ทอง และหีบมิธิกทุก 3 ชั้น'],
  eg_tier: ['Tier {n}', 'ชั้น {n}'], eg_go: ['Enter', 'เข้า'], eg_myrank: ['Your rank: {n} / {t}', 'อันดับของคุณ: {n} / {t}'],
  eg_rank_note: ['Simulated ranking: BOT rows are estimated from their level and gear, not real players.', 'อันดับจำลอง: แถว BOT ประมาณจากเลเวลและอุปกรณ์ ไม่ใช่ผู้เล่นจริง'],
  eg_note: ['Balance is checked against auto-battle bots only. Tier 30 is meant to be very hard.', 'บาลานซ์ทดสอบกับบอทออโต้เท่านั้น ชั้น 30 ตั้งใจให้ยากมาก']
});
Eg.open = () => UI.open('endgame');
SB.DEFAULT_KEYS.endgame = 'KeyY'; if (SB.settings && SB.settings.keys && !SB.settings.keys.endgame) SB.settings.keys.endgame = 'KeyY';
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
  try { const G = SB.G; if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && SB.keyPressed('endgame') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'endgame') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead) && !(G.run && G.run.pvp)) { Eg.open(); return; } } } catch (e) { console.error(e); }
  return _hk.apply(this, arguments); }; }
function btnIcon() { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.fillStyle = '#1b1030'; x.fillRect(2, 2, 12, 12); x.fillStyle = '#6a2fb5'; x.fillRect(3, 6, 10, 7); x.fillStyle = '#b36bff'; x.fillRect(4, 3, 8, 3); x.fillStyle = '#0b0618'; x.fillRect(6, 7, 4, 5); x.fillStyle = '#ffd23f'; x.fillRect(7, 8, 2, 2); return cv.toDataURL(); }
{ const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=endgame]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'endgame'; b.title = T('eg_btn', { k: SB.keyLabel(SB.key('endgame')) }); b.innerHTML = '<img class="ico" src="' + btnIcon() + '" style="image-rendering:pixelated;height:1.7em;width:auto" alt=""><i>' + SB.keyLabel(SB.key('endgame')) + '</i>'; const q = mb.querySelector('[data-open=quest]'); if (q) mb.insertBefore(b, q); else mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error(e); } return r; }; }
})();
