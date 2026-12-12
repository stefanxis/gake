/* SINBOUND boss uniques (system 10, R6): every boss that had no loot of its own now drops two themed four-piece sets
   (two classes per boss, 15 bosses x 2 sets x 4 pieces = 120 uniques, each with a code-drawn icon in the boss's colours).
   The Titan and the Archon keep their original sets. Generated deterministically at load. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, G = SB.ItemGen;
if (!D || !D.BOSSES || !G) return;
const L = (en, th) => ({ en, th });
const { addUnique, specFor, stat, CSEC, KIT, WNAME, PIECE, DEFF, secs, CLS } = G;
const ELMAP = { fire: 'Fire', ice: 'Ice', lightning: 'Lightning', dark: 'Dark', poison: 'Dark', light: 'Light' };
const EFMAP = { fire: 'burnHit', ice: 'freezeHit', lightning: 'shockHit', dark: 'vampiric', poison: 'poisonHit', light: 'lifeKill' };
const SINB = { wrath: { critDmg: 12 }, pride: { cdr: 5 }, lust: { leech: 1.2 }, envy: { dodge: 6 }, gluttony: { maxHp: 160 }, greed: { luk: 14 }, sloth: { mdef: 40 } };
/* boss -> [[class, set name en, set name th], [class, ...]] */
const PLAN = {
  lust_siren: [['priest', "Siren's Lament", 'แห่งเพลงคร่ำครวญ'], ['mage', 'Velvet Undertow', 'แห่งกระแสกำมะหยี่']],
  envy_mirage: [['assassin', 'Mirage Veil', 'แห่งม่านมายา'], ['archer', 'Jade Reflection', 'แห่งเงาหยก']],
  gluttony_maw: [['monk', 'Maw-Forged', 'แห่งปากกลืน'], ['swordsman', 'Bottomless', 'แห่งความไม่รู้จักอิ่ม']],
  greed_hoarder: [['archer', "Hoarder's Tithe", 'แห่งส่วยกองทอง'], ['assassin', 'Gilded Lock', 'แห่งกุญแจทองคำ']],
  sloth_wyrm: [['mage', 'Wyrm Slumber', 'แห่งนิทราพญามังกร'], ['priest', 'Drifted Snow', 'แห่งหิมะพัด']],
  wb_warden: [['priest', 'Rootbound', 'แห่งรากพันธะ'], ['archer', 'Heartwood', 'แห่งแก่นไม้']],
  wb_leviathan: [['swordsman', 'Abyssal Tide', 'แห่งกระแสเหวลึก'], ['monk', 'Brinecrown', 'แห่งมงกุฎน้ำเค็ม']],
  wb_roc: [['archer', 'Stormwing', 'แห่งปีกพายุ'], ['mage', 'Skyrender', 'แห่งผู้ฉีกฟ้า']],
  wb_ignarok: [['swordsman', 'Cinderdrake', 'แห่งมังกรเถ้า'], ['mage', 'Magma Heart', 'แห่งหัวใจลาวา']],
  wb_colossus: [['monk', 'Voidforged', 'แห่งสิ่งหลอมความว่าง'], ['swordsman', 'Hollow Bastion', 'แห่งปราการกลวง']],
  tr_overseer: [['assassin', 'Clockwork Edict', 'แห่งกฎกลไก'], ['swordsman', 'Brass Panopticon', 'แห่งหอตาทองเหลือง']],
  tr_pharaoh: [['mage', 'Sandbound Crown', 'แห่งมงกุฎทราย'], ['priest', 'Tomb Sovereign', 'แห่งจ้าวสุสาน']],
  tr_forge: [['swordsman', "Tyrant's Anvil", 'แห่งทั่งทรราช'], ['monk', 'Slagguard', 'แห่งเกราะกากเหล็ก']],
  tr_brood: [['assassin', 'Brood Chitin', 'แห่งเปลือกฝูง'], ['archer', 'Hive Whisper', 'แห่งเสียงกระซิบรัง']],
  tr_matriarch: [['mage', 'Rime Veil', 'แห่งม่านน้ำค้างแข็ง'], ['priest', 'White Lullaby', 'แห่งเพลงกล่อมขาว']]
};
const lum = h => { const n = parseInt(h.slice(1), 16); return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255; };
const pick = pal => { const c = (pal || []).filter(x => /^#[0-9a-f]{6}$/i.test(x) && lum(x) < 0.93 && lum(x) > 0.12).sort((a, b) => lum(b) - lum(a)); return c[0] || '#d4a64a'; };
D.BOSS_SETS = {};
let seed = 0;
for (const bid in PLAN) {
  const b = D.BOSSES[bid]; if (!b) continue;
  const il = b.lv[1], col = pick(b.pal), el = ELMAP[b.ele] || 'Dark', ec = 'dmg' + el, efx = EFMAP[b.ele] || 'burnHit', sinB = SINB[b.sin] || {};
  const rar = il < 70 ? 5 : il >= 170 ? 7 : 6;
  b.uniques = b.uniques || [];
  PLAN[bid].forEach((pl, si) => {
    const cls = pl[0], kit = KIT[cls], sec = CSEC[cls], sid = 'bset_' + bid + '_' + 'ab'[si], mag = cls === 'mage' || cls === 'priest', k = seed++;
    const wt = kit.wt[(k) % kit.wt.length];
    D.SETS[sid] = { name: L(pl[1], 'ชุด' + pl[2].replace(/^แห่ง/, '')), cls, boss: bid,
      2: { allDmg: Math.round(4 + il / 16) },
      3: { [sec[0]]: Math.round(10 + il / 7), [ec]: Math.round(10 + il / 7) },
      4: Object.assign({ allDmg: Math.round(7 + il / 11), maxHp: Math.round(120 + il * 5), [sec[1]]: Math.round(12 + il / 7), cdr: Math.round(5 + il / 22) }, sinB) };
    D.BOSS_SETS[sid] = bid;
    const pcs = [['w', 'weapon', wt, null, WNAME[wt]], ['h', kit.head[0], null, kit.head[1], PIECE.head[kit.head[1]]], ['c', kit.chest[0], null, kit.chest[1], PIECE.chest[kit.chest[1]]], ['p', kit.p4[0], null, kit.p4[1], PIECE[kit.p4[0]][kit.p4[1]]]];
    pcs.forEach((p, j) => {
      const slot = p[1], id = sid + '_' + p[0], st = {}, s2 = secs(cls, j + si, 3), F = 1.15;
      if (slot === 'weapon') { st[mag ? 'matk' : 'atk'] = stat(mag ? 'matk' : 'atk', 1.1 * F); st[ec] = stat(ec, F); st[s2[0]] = stat(s2[0], F); st[s2[1]] = stat(s2[1], F); }
      else if (slot === 'accessory') { st.maxHp = stat('maxHp', 1.2 * F); st.maxMp = stat('maxMp', 1.1 * F); st[s2[0]] = stat(s2[0], F); st['res' + el] = stat('res' + el, F); }
      else { st.def = stat('def', DEFF[slot] * F); st.mdef = stat('mdef', DEFF[slot] * 1.1 * F); st.maxHp = stat('maxHp', 0.7 * F); st[s2[0]] = stat(s2[0], F); if (j === 2) st['res' + el] = stat('res' + el, F); }
      const u = { slot, name: L(pl[1] + ' ' + p[4][0], p[4][1] + pl[2]), rar, set: sid, stats: st, ilvl: il, cls, src: bid };
      if (slot === 'weapon') u.wtype = wt;
      if (j === 0 || j === 2) u.effect = efx;
      addUnique(id, u, specFor(slot === 'weapon' ? wt : slot, slot === 'weapon' ? null : p[3], il, k * 3 + j, col));
      b.uniques.push(id);
    });
  });
}
/* boss kill drop: two thirds of the time pick a piece of the player's own class when the boss has one */
SB.bossUnique = function (b, ilvl) {
  const ids = b.uniques || []; if (!ids.length) return null;
  const mc = SB.G && SB.G.c && SB.G.c.cls, mine = mc ? ids.filter(k => D.UNIQUES[k] && D.UNIQUES[k].cls === mc) : [];
  const pool = mine.length && Math.random() < 0.7 ? mine : ids;
  return SB.genUnique(pool[Math.floor(Math.random() * pool.length)], ilvl);
};
/* codex line: the sets a boss drops, with the class each is made for */
SB.bossDropText = function (b) {
  const seen = [], out = [], cn = c => (D.CLASSES && D.CLASSES[c] && D.CLASSES[c].name) ? SB.n(D.CLASSES[c].name) : c;
  for (const u of b.uniques || []) { const U = D.UNIQUES[u], sid = U && U.set; if (sid && D.BOSS_SETS[sid]) { if (!seen.includes(sid)) { seen.push(sid); out.push(SB.n(D.SETS[sid].name) + ' (' + cn(D.SETS[sid].cls) + ')'); } } else if (U) out.push(SB.n(U.name)); }
  return out.join(', ');
};
})();
