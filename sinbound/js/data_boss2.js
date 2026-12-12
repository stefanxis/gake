/* SINBOUND data_boss2: ten new bosses (round 5).
   World Bosses (5): fought in their own arena, entered from a stone gate on a field map, three difficulties.
   Trial Bosses (5): dungeon-style Sin Trials entered from a gate / the Portal Master.
   All of them reuse the generic boss AI (phases + attack list) and the generic level scaling D.bossMul(lv), so they are
   balanced against the player level the same way as the first seven; the per-boss knobs below only shape stats at equal level. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, Z = D.ZONES, B = D.BOSSES;
if (!D || !B || !Z) return;
const L = (en, th) => ({ en, th });
const mz = (zone, n) => { const a = D.MON2_ZONE && D.MON2_ZONE[zone]; return a ? a[n % a.length] : 'bone_archer'; };
const ph = (...a) => a.map(x => ({ at: x[0], atk: x[1], spd: x[2], dmg: x[3] || undefined, name: x[4] }));
const ADD = {
  /* ------------------------------ WORLD BOSSES ------------------------------ */
  wb_warden: { name: L('World-Tree Warden', 'ผู้พิทักษ์ต้นไม้โลก'), sin: 'sloth', world: true, arena: 'jungle', hp: 4840, atk: 15.6, def: 15, spd: 28, xp: 1500, ele: 'poison', size: 19, poise: 700, weak: ['fire'], res: { poison: 80 },
    pal: ['#3e6b2a', '#4a3220', '#9cff6a'], spawn: mz('jungle', 1), sp: { plan: 'plant', k: 4.4, fx: 'drip' },
    phases: ph([1, ['slam', 'rain', 'cone'], 0.95, 0, L('Rooted', 'หยั่งราก')], [0.66, ['rain', 'summon', 'slam', 'ring'], 1.05, 0, L('Blooming', 'ผลิบาน')], [0.33, ['rain', 'hazard', 'fan', 'summon'], 1.2, 1.2, L('Withering Bloom', 'บานสะพรั่งพิษ')]),
    mats: { sinshard: [3, 5], venom: [6, 10] }, lv: [18, 70, 140], hpMul: [1, 1.35, 1.8] },
  wb_leviathan: { name: L('Abyssal Leviathan', 'เลวีอาธานห้วงลึก'), sin: 'gluttony', world: true, arena: 'sunken', hp: 5070, atk: 16.7, def: 16, spd: 30, xp: 1700, ele: 'ice', size: 21, poise: 760, weak: ['fire'], res: { ice: 80 },
    pal: ['#1a5a7a', '#0a2030', '#7ae8ff'], spawn: mz('sunken', 2), sp: { plan: 'crawler', k: 4.6, sub: 'snake' },
    phases: ph([1, ['slam', 'beam', 'cone'], 0.95, 0, L('Surfacing', 'ผุดขึ้นผิวน้ำ')], [0.66, ['beam', 'rain', 'ring', 'charge'], 1.1, 0, L('Maelstrom', 'วังวนมหาสมุทร')], [0.33, ['nova', 'beam', 'hazard', 'charge'], 1.25, 1.2, L('Abyssal Fury', 'พิโรธห้วงลึก')]),
    mats: { sinshard: [3, 6], frost: [6, 10] }, lv: [30, 95, 170], hpMul: [1, 1.35, 1.8] },
  wb_roc: { name: L('Thunder Roc', 'ร็อคอัสนี'), sin: 'greed', world: true, arena: 'sky', hp: 5530, atk: 14.6, def: 12, spd: 40, xp: 1800, ele: 'lightning', size: 18, poise: 560, weak: ['ice'], res: { lightning: 80 },
    pal: ['#e8d34a', '#4a3a10', '#8ae0ff'], spawn: mz('canyon2', 3), sp: { plan: 'flyer', k: 4.4, sub: 'bird' },
    phases: ph([1, ['fan', 'charge', 'cone'], 1.05, 0, L('Gliding', 'ร่อนลม')], [0.66, ['fan', 'rain', 'charge', 'ring'], 1.2, 0, L('Stormcall', 'เรียกพายุ')], [0.33, ['fan', 'beam', 'nova', 'charge'], 1.4, 1.2, L('Thunderstrike', 'อัสนีบาต')]),
    mats: { sinshard: [4, 6], spark: [7, 12], goldleaf: [1, 2] }, lv: [42, 120, 200], hpMul: [1, 1.3, 1.75] },
  wb_ignarok: { name: L('Ignarok, Cinder Drake', 'อิกนาร็อก มังกรเถ้าถ่าน'), sin: 'wrath', world: true, arena: 'volcano', hp: 4230, atk: 13.6, def: 18, spd: 32, xp: 2000, ele: 'fire', size: 20, poise: 800, weak: ['ice'], res: { fire: 80 },
    pal: ['#a02a10', '#2a0a06', '#ffb030'], spawn: mz('volcano3', 4), sp: { plan: 'quad', k: 4.5, wings: 1, horns: 1, plates: 1, tail: 1.5, neck: 1, high: 1, fx: 'flame' },
    phases: ph([1, ['cone', 'slam', 'fan'], 1, 0, L('Smoldering Wings', 'ปีกคุกรุ่น')], [0.66, ['beam', 'nova', 'charge', 'hazard'], 1.15, 0, L('Cinder Storm', 'พายุเถ้า')], [0.33, ['nova', 'beam', 'ring', 'hazard', 'charge'], 1.3, 1.25, L('Inferno Reborn', 'อัคคีเกิดใหม่')]),
    mats: { sinshard: [4, 7], ember: [8, 14], whet: [1, 2] }, lv: [55, 140, 225], hpMul: [1, 1.35, 1.85] },
  wb_colossus: { name: L('Voidforged Colossus', 'โคโลสซัสแห่งความว่าง'), sin: 'pride', world: true, arena: 'void', hp: 4470, atk: 15.8, def: 22, spd: 26, xp: 2400, ele: 'dark', size: 22, poise: 950, weak: ['light'], res: { dark: 80 },
    pal: ['#3a2a5a', '#120a22', '#c070ff'], spawn: mz('voidend', 5), sp: { plan: 'biped', k: 4.6, core: 1, wide: 1.5, tall: 1.1, arm: 1.1, legs: .8, fist: 1.4 },
    phases: ph([1, ['slam', 'nova', 'beam'], 0.9, 0, L('Dormant Stone', 'ศิลาหลับใหล')], [0.66, ['nova', 'summon', 'rain', 'slam'], 1.05, 0, L('Core Awakened', 'แกนตื่นขึ้น')], [0.33, ['nova', 'beam', 'hazard', 'ring', 'rain'], 1.25, 1.3, L('Void Collapse', 'ความว่างถล่ม')]),
    mats: { sinshard: [5, 8], essence: [8, 14], voidthread: [1, 2] }, lv: [70, 170, 250], hpMul: [1, 1.4, 1.9] },
  /* ------------------------------ TRIAL BOSSES ------------------------------ */
  tr_overseer: { name: L('Brass Overseer', 'ผู้คุมงานทองเหลือง'), sin: 'greed', trial: true, hp: 4700, atk: 16.2, def: 19, spd: 32, xp: 1000, ele: 'lightning', size: 16, poise: 460, weak: ['ice'], res: { lightning: 80 },
    pal: ['#b08a3a', '#3a2a10', '#7ae8ff'], spawn: mz('clockwork', 2), sp: { plan: 'biped', k: 3.7, core: 1, armor: '#7a5a3a', hd: 'helm', helm: '#b08a3a', wpn: 'axe', shoulder: '#b08a3a', wide: 1.2 },
    phases: ph([1, ['charge', 'beam', 'fan'], 1, 0, L('Calibrating', 'ปรับเทียบ')], [0.6, ['summon', 'beam', 'ring', 'charge'], 1.15, 0, L('Overclocked', 'โอเวอร์คล็อก')], [0.3, ['fan', 'beam', 'hazard', 'nova'], 1.3, 1.2, L('Meltdown', 'หลอมละลาย')]),
    mats: { sinshard: [2, 4], spark: [5, 9], goldleaf: [1, 1] }, lv: [22, 75, 165], hpMul: [1, 1.3, 1.75] },
  tr_pharaoh: { name: L('Sandbound Pharaoh', 'ฟาโรห์ทราย'), sin: 'pride', trial: true, hp: 5200, atk: 15.1, def: 17, spd: 30, xp: 1050, ele: 'dark', size: 16, poise: 460, weak: ['light'], res: { dark: 80 },
    pal: ['#c9a24a', '#3a2a10', '#40e0d0'], spawn: mz('desert', 3), sp: { plan: 'biped', k: 3.6, hunch: .3, arm: 1.1, hd: 'hood', hood: '#c9b88a', torso: '#c9b88a', fx: 'mist', wpn: 'staff', cape: '#2a8a80' },
    phases: ph([1, ['cone', 'fan', 'slam'], 1, 0, L('Entombed', 'ถูกฝัง')], [0.6, ['summon', 'rain', 'cone', 'charge'], 1.15, 0, L('Sandstorm', 'พายุทราย')], [0.3, ['nova', 'rain', 'summon', 'beam'], 1.3, 1.2, L("Pharaoh's Curse", 'คำสาปฟาโรห์')]),
    mats: { sinshard: [2, 5], essence: [5, 9], blessed: [1, 1] }, lv: [26, 88, 178], hpMul: [1, 1.3, 1.75] },
  tr_forge: { name: L('Forge Tyrant', 'จอมทรราชเตาหลอม'), sin: 'wrath', trial: true, hp: 5100, atk: 17.9, def: 18, spd: 30, xp: 1100, ele: 'fire', size: 17, poise: 500, weak: ['ice'], res: { fire: 80 },
    pal: ['#c24a1a', '#2a0a06', '#ffd060'], spawn: mz('volcano2', 4), sp: { plan: 'biped', k: 3.9, wings: .6, hd: 'ram', tail: 2, wide: 1.4, wpn: 'axe', fx: 'flame' },
    phases: ph([1, ['slam', 'cone', 'charge'], 1, 0, L('Hammering', 'ทุบตี')], [0.6, ['nova', 'slam', 'hazard', 'fan'], 1.15, 0, L('White-Hot', 'ร้อนขาว')], [0.3, ['nova', 'hazard', 'charge', 'beam'], 1.3, 1.25, L('Slag Flood', 'ธารตะกรัน')]),
    mats: { sinshard: [3, 5], ember: [6, 10], whet: [1, 1] }, lv: [30, 100, 192], hpMul: [1, 1.3, 1.75] },
  tr_brood: { name: L('Brood Queen', 'ราชินีฝูงแมงมุม'), sin: 'envy', trial: true, hp: 5400, atk: 15.8, def: 15, spd: 36, xp: 1100, ele: 'poison', size: 16, poise: 440, weak: ['fire'], res: { poison: 80 },
    pal: ['#4a2a5a', '#150a20', '#a8ff50'], spawn: mz('void2', 1), sp: { plan: 'crawler', k: 4.2, sub: 'spider' },
    phases: ph([1, ['fan', 'charge', 'rain'], 1.1, 0, L('Weaving', 'ถักทอ')], [0.6, ['summon', 'fan', 'charge', 'cone'], 1.25, 0, L('Hatching', 'ฟักไข่')], [0.3, ['summon', 'rain', 'hazard', 'charge'], 1.4, 1.2, L('Swarm Mother', 'มารดาฝูง')]),
    mats: { sinshard: [3, 5], venom: [6, 10], rerollink: [1, 1] }, lv: [34, 115, 208], hpMul: [1, 1.3, 1.75] },
  tr_matriarch: { name: L('Rime Matriarch', 'มารดาน้ำแข็ง'), sin: 'lust', trial: true, hp: 5350, atk: 15.7, def: 16, spd: 28, xp: 1150, ele: 'ice', size: 16, poise: 480, weak: ['fire'], res: { ice: 80 },
    pal: ['#8ad0ff', '#1a2a4a', '#ffffff'], spawn: mz('sky2', 2), sp: { plan: 'floater', k: 3.9, sub: 'ghost', cloak: 1 },
    phases: ph([1, ['beam', 'fan', 'ring'], 1, 0, L('Frostveil', 'ม่านน้ำค้างแข็ง')], [0.6, ['rain', 'ring', 'summon', 'beam'], 1.15, 0, L('Whiteout', 'พายุขาว')], [0.3, ['nova', 'rain', 'beam', 'hazard'], 1.3, 1.2, L('Absolute Zero', 'ศูนย์สัมบูรณ์')]),
    mats: { sinshard: [3, 6], frost: [6, 10], blessed: [1, 1] }, lv: [38, 130, 225], hpMul: [1, 1.3, 1.75] }
};
/* the Archon is the original world boss: it joins the same list */
B.pride_archon.world = true; B.pride_archon.arena = 'lair';
D.WORLD_BOSSES = ['pride_archon']; D.TRIAL_BOSSES = [];
for (const id in ADD) {
  const b = ADD[id]; b.hp = Math.round(b.hp * D.BOSS_HP_MUL); b.atk = Math.round(b.atk * D.BOSS_ATK_MUL); b.uniques = b.uniques || []; b.new2 = true; B[id] = b;
  (b.world ? D.WORLD_BOSSES : D.TRIAL_BOSSES).push(id);
}
/* gates: one world gate / trial gate per map; the Sky keeps the Archon only */
const GATE = { sky: { k: 'world', boss: 'pride_archon' }, jungle: { k: 'world', boss: 'wb_warden' }, sunken: { k: 'world', boss: 'wb_leviathan' }, canyon2: { k: 'world', boss: 'wb_roc' }, volcano3: { k: 'world', boss: 'wb_ignarok' }, voidend: { k: 'world', boss: 'wb_colossus' },
  clockwork: { k: 'trial', boss: 'tr_overseer' }, desert: { k: 'trial', boss: 'tr_pharaoh' }, volcano2: { k: 'trial', boss: 'tr_forge' }, void2: { k: 'trial', boss: 'tr_brood' }, sky2: { k: 'trial', boss: 'tr_matriarch' } };
for (const zid in GATE) { const z = Z[zid]; if (!z) continue; z.inst = (z.inst || []).filter(g => !(g.k === 'world' && zid === 'sky')).concat([GATE[zid]]); }
})();
