/* SINBOUND game data (design numbers are starting points that still need balance testing) */
(function () {
'use strict';
const D = window.SB.DATA = window.SB.DATA || {};
const L = (en, th) => ({ en, th });

D.MAX_LV = 250; D.OLD_CAP = 30; D.BUILD_LV = 30; /* round 4b: cap raised to 250. Every formula below is the ORIGINAL one up to Lv30 and continues piecewise beyond. BUILD_LV = the level build.js plans for. */
/* ---- experience: 40*lv^1.6 up to Lv30 (unchanged); beyond Lv30 the local exponent p(l) climbs smoothly 1.3 -> 2.2:
   need(lv) = need(30) * exp( integral_30^lv p(l)/l dl ).  Doubles every ~16 levels at Lv31, every ~40 around Lv120, ~x56 from Lv30 to Lv250. ---- */
D.expBase = lv => Math.round(40 * Math.pow(Math.max(1, lv), 1.6));
const EXPT = [0, 0]; { let acc = Math.log(D.expBase(30)); for (let l = 1; l <= 30; l++) EXPT[l] = Math.log(D.expBase(l)); for (let l = 31; l <= 260; l++) { const m = l - 0.5, p = 1.3 + 0.9 * (1 - Math.exp(-(m - 30) / 70)); acc += p / m; EXPT[l] = acc; } }
D.expNeed = lv => { lv = Math.max(1, Math.floor(+lv || 1)); if (lv <= 30) return D.expBase(lv); return Math.round(Math.exp(EXPT[Math.min(lv, 260)])); };
/* monster xp multiplier beyond Lv30 (1 up to Lv30): keeps kills-per-level growing slowly (~32 at Lv30 -> ~60 at Lv250) instead of exploding */
D.xpMul = lv => lv <= 30 ? 1 : Math.max(1, D.expNeed(lv) / D.expBase(lv)) * Math.pow(lv / 30, 0.3);
/* skill points: 4 per level up to Lv30 (unchanged), then 1 per level up to Lv60 (the trees hold ~145 points), then none (attribute points keep coming: +4/level) */
D.spGain = lv => lv <= 30 ? (D.SP_PER_LV || 4) : lv <= 60 ? 1 : 0;
/* level-difference helpers (nameplate colour + xp factor). tol grows with the player's level so the bands stay meaningful at Lv250 */
D.lvTol = plv => Math.max(3, Math.round(plv * 0.05));
D.lvGap = (plv, elv) => (elv - plv) / D.lvTol(plv);
D.lvColor = (plv, elv) => { const g = D.lvGap(plv, elv); return g <= -3 ? '#8a8a8a' : g <= -1 ? '#5ec26a' : g < 1 ? '#f3e46a' : g < 2 ? '#ff9d2e' : g < 3.5 ? '#ff5a4a' : '#ff2a8a'; };
D.lvSkull = (plv, elv) => D.lvGap(plv, elv) >= 3.5;
D.lvXpMul = (plv, elv) => {
  if (plv <= 30 && elv <= 30) return plv > elv + 5 ? 0.5 : 1; /* the original rule, untouched */
  const g = D.lvGap(plv, elv);
  if (g >= 3.5) return 1.6; if (g > 0) return 1 + 0.17 * g; if (g >= -1.7) return 1;
  return Math.max(0.05, 0.5 - (-1.7 - g) * 0.105);
};
D.RARITY = [null,
  { en: 'Common', th: 'ธรรมดา', color: '#c4c4c4', aff: 0, w: 60, gold: 1 },
  { en: 'Uncommon', th: 'ไม่ธรรมดา', color: '#5ec26a', aff: 1, w: 26, gold: 2 },
  { en: 'Rare', th: 'หายาก', color: '#4aa3ff', aff: 2, w: 10, gold: 4 },
  { en: 'Epic', th: 'มหากาพย์', color: '#b05cff', aff: 3, w: 3.2, gold: 8 },
  { en: 'Legendary', th: 'ตำนาน', color: '#ff9d2e', aff: 4, w: 0.7, gold: 16 },
  { en: 'Mythic', th: 'เทพนิยาย', color: '#ff4d6d', aff: 5, w: 0.08, gold: 40 },
  { en: 'Divine', th: 'เทวะ', color: '#ffe066', aff: 6, w: 0.008, gold: 100 }
];
D.ELE = ['phys', 'fire', 'ice', 'lightning', 'dark', 'light'];
D.ELE_COLOR = { phys: '#ddd', fire: '#ff7a3d', ice: '#7fd8ff', lightning: '#ffe94d', dark: '#b06cff', light: '#fff4b0', poison: '#7bd64a' };
D.STATLBL = {
  str: L('STR', 'STR'), dex: L('DEX', 'DEX'), int: L('INT', 'INT'), vit: L('VIT', 'VIT'), wis: L('WIS', 'WIS'), luk: L('LUK', 'LUK'),
  maxHp: L('Max HP', 'HP สูงสุด'), maxMp: L('Max MP', 'MP สูงสุด'), atk: L('Attack', 'พลังโจมตี'), matk: L('Magic Atk', 'พลังเวท'),
  def: L('Defense', 'ป้องกัน'), mdef: L('Magic Def', 'ต้านเวท'), crit: L('Crit %', 'คริ %'), critDmg: L('Crit Dmg %', 'คริดาเมจ %'),
  aspd: L('Atk Speed %', 'ความเร็วโจมตี %'), cdr: L('Cooldown Red. %', 'ลดคูลดาวน์ %'), move: L('Move Speed %', 'ความเร็วเดิน %'),
  leech: L('Life Leech %', 'ดูดเลือด %'), dodge: L('Evasion %', 'หลบหลีก %'), allDmg: L('All Damage %', 'ดาเมจทั้งหมด %'),
  dmgFire: L('Fire Dmg %', 'ดาเมจไฟ %'), dmgIce: L('Ice Dmg %', 'ดาเมจน้ำแข็ง %'), dmgLightning: L('Lightning Dmg %', 'ดาเมจสายฟ้า %'),
  dmgDark: L('Dark Dmg %', 'ดาเมจมืด %'), dmgLight: L('Light Dmg %', 'ดาเมจแสง %'),
  resFire: L('Fire Res %', 'ต้านไฟ %'), resIce: L('Ice Res %', 'ต้านน้ำแข็ง %'), resLightning: L('Lightning Res %', 'ต้านสายฟ้า %'),
  resDark: L('Dark Res %', 'ต้านมืด %'), resLight: L('Light Res %', 'ต้านแสง %'), gold: L('Gold %', 'ทอง %'), drop: L('Drop %', 'ดรอป %'), xp: L('EXP %', 'EXP %')
};
D.EFFECTS = {
  burnHit: L('10% chance to burn on hit', '10% ติดไฟเมื่อโจมตี'),
  lifeKill: L('Heal 3% max HP on kill', 'ฟื้น 3% HP เมื่อสังหาร'),
  thunderStep: L('Dodging releases a shock burst', 'การหลบปล่อยสายฟ้ากระแทก'),
  warding: L('Take 8% less damage', 'ได้รับดาเมจน้อยลง 8%'),
  greedy: L('+20% gold found', 'ทองที่ได้ +20%'),
  echo: L('8% chance attacks repeat', '8% โอกาสโจมตีซ้ำอีกครั้ง')
};
D.SETS = {
  titan: { name: L('Wrath Titan Regalia', 'ชุดไททันโทสะ'), 2: { dmgFire: 15 }, 3: { allDmg: 12, maxHp: 150 } },
  archon: { name: L('Pride Archon Vestments', 'ชุดอาร์คอนหยิ่งยโส'), 2: { cdr: 10 }, 3: { allDmg: 15, matk: 40 } }
};
D.UNIQUES = {
  titan_blade: { slot: 'weapon', wtype: 'sword', name: L("Titan's Wrath Blade", 'ดาบโทสะไททัน'), rar: 5, stats: { atk: [22, 3.2], aspd: [4, 0.1], dmgFire: [12, 0.8], crit: [4, 0.2] }, effect: 'burnHit', src: 'wrath_titan' },
  titan_helm: { slot: 'head', name: L("Titan's Helm", 'หมวกไททัน'), rar: 5, set: 'titan', stats: { def: [6, 0.9], maxHp: [40, 5], resFire: [20, 0.5] }, src: 'wrath_titan' },
  titan_plate: { slot: 'chest', name: L("Titan's Plate", 'เกราะไททัน'), rar: 5, set: 'titan', stats: { def: [10, 1.4], maxHp: [60, 7], vit: [2, 0.2] }, src: 'wrath_titan' },
  titan_greaves: { slot: 'legs', name: L("Titan's Greaves", 'เกราะขาไททัน'), rar: 5, set: 'titan', stats: { def: [8, 1.1], vit: [3, 0.3], move: [3, 0.1] }, src: 'wrath_titan' },
  archon_staff: { slot: 'weapon', wtype: 'staff', name: L("Archon's Radiant Staff", 'ไม้เท้าเรืองรองของอาร์คอน'), rar: 5, stats: { matk: [26, 3.6], dmgLight: [12, 0.8], cdr: [6, 0.2] }, effect: 'echo', src: 'pride_archon' },
  archon_crown: { slot: 'head', name: L("Archon's Crown", 'มงกุฎอาร์คอน'), rar: 5, set: 'archon', stats: { def: [4, 0.7], int: [4, 0.3], maxMp: [40, 3] }, src: 'pride_archon' },
  archon_robe: { slot: 'chest', name: L("Archon's Raiment", 'อาภรณ์อาร์คอน'), rar: 5, set: 'archon', stats: { mdef: [10, 1.3], wis: [3, 0.3], maxHp: [40, 5] }, src: 'pride_archon' },
  archon_ring: { slot: 'accessory', name: L("Archon's Signet", 'แหวนตราอาร์คอน'), rar: 6, set: 'archon', stats: { luk: [4, 0.3], crit: [4, 0.2], maxHp: [60, 6] }, effect: 'greedy', src: 'pride_archon' }
};
D.STARTER = { swordsman: 'sword_1', archer: 'bow_1', mage: 'staff_1' };

D.WTYPE = {
  sword: { reach: 30, arc: 110, mul: [1, 1, 1.5], dur: 0.36, mag: false, name: L('Sword', 'ดาบ') },
  axe: { reach: 32, arc: 140, mul: [1.2, 1.2, 1.9], dur: 0.52, mag: false, name: L('Axe', 'ขวาน'), poise: 2 },
  dagger: { reach: 22, arc: 90, mul: [0.75, 0.75, 1.15], dur: 0.24, mag: false, name: L('Dagger', 'มีดสั้น') },
  spear: { reach: 50, arc: 40, mul: [1, 1, 1.4], dur: 0.42, mag: false, name: L('Spear', 'หอก') },
  bow: { proj: 'arrow', speed: 230, range: 160, mul: [1, 1, 1.3], dur: 0.38, mag: false, name: L('Bow', 'ธนู') },
  staff: { proj: 'orb', speed: 150, range: 140, mul: [1, 1, 1.4], dur: 0.46, mag: true, name: L('Staff', 'คทา') }
};

D.CLASSES = {
  swordsman: { name: L('Swordsman', 'นักดาบ'), desc: L('Close-range fighter: balanced offence, defence and combos.', 'นักสู้ระยะประชิด สมดุลระหว่างโจมตี ป้องกัน และคอมโบ'),
    color: '#d9534f', base: { str: 8, dex: 5, int: 2, vit: 7, wis: 3, luk: 4 }, grow: { str: 1, vit: 1 }, pref: ['sword', 'axe', 'spear'], skills: ['cleave', 'blade_dash', 'earthsplit', 'warcry'], passives: ['iron_body', 'combo_master'] },
  archer: { name: L('Archer', 'นักธนู'), desc: L('Ranged and agile: sustained fire, traps and mobility.', 'โจมตีระยะไกล คล่องตัว ยิงต่อเนื่องและวางกับดัก'),
    color: '#5cb85c', base: { str: 4, dex: 9, int: 3, vit: 5, wis: 3, luk: 6 }, grow: { dex: 1, luk: 0.5, vit: 0.5 }, pref: ['bow', 'dagger'], skills: ['power_shot', 'multishot', 'trap', 'arrow_rain'], passives: ['eagle_eye', 'fleet_foot'] },
  mage: { name: L('Mage', 'นักเวท'), desc: L('Elemental spells with area damage and battlefield control.', 'ใช้เวทมนตร์และธาตุ ความเสียหายพื้นที่และควบคุมสนาม'),
    color: '#5b8def', base: { str: 2, dex: 4, int: 9, vit: 4, wis: 6, luk: 3 }, grow: { int: 1, wis: 0.5, vit: 0.5 }, pref: ['staff'], skills: ['fireball', 'frost_nova', 'chain_light', 'meteor'], passives: ['arcane_mind', 'spell_power'] }
};
D.PASSIVES = {
  iron_body: { name: L('Iron Body', 'กายเหล็ก'), desc: L('+6 Defense per level', 'ป้องกัน +6 ต่อเลเวล'), stats: { def: 6 }, max: 3 },
  combo_master: { name: L('Combo Master', 'จอมคอมโบ'), desc: L('+3% all damage per level', 'ดาเมจ +3% ต่อเลเวล'), stats: { allDmg: 3 }, max: 3 },
  eagle_eye: { name: L('Eagle Eye', 'สายตาเหยี่ยว'), desc: L('+3% crit per level', 'คริ +3% ต่อเลเวล'), stats: { crit: 3 }, max: 3 },
  fleet_foot: { name: L('Fleet Foot', 'เท้าลม'), desc: L('+4% move speed per level', 'ความเร็วเดิน +4% ต่อเลเวล'), stats: { move: 4 }, max: 3 },
  arcane_mind: { name: L('Arcane Mind', 'จิตอาคม'), desc: L('+20 Max MP per level', 'MP สูงสุด +20 ต่อเลเวล'), stats: { maxMp: 20 }, max: 3 },
  spell_power: { name: L('Spell Power', 'พลังคาถา'), desc: L('+6 Magic Attack per level', 'พลังเวท +6 ต่อเลเวล'), stats: { matk: 6 }, max: 3 }
};

D.SINS = {
  pride: { name: L('Pride', 'หยิ่งยโส'), color: '#f1c40f', skill: 'sin_pride', desc: L('+22% damage vs elites & bosses, +5% crit.', 'ดาเมจ +22% ต่อศัตรูแข็งแกร่ง/บอส คริ +5%') },
  greed: { name: L('Greed', 'โลภะ'), color: '#27ae60', skill: 'sin_greed', desc: L('+30% gold, +12% drop rate.', 'ทอง +30% ดรอป +12%') },
  lust: { name: L('Lust', 'ราคะ'), color: '#e84393', skill: 'sin_lust', desc: L('+10% attack speed, +4% life leech.', 'ความเร็วโจมตี +10% ดูดเลือด +4%') },
  envy: { name: L('Envy', 'ริษยา'), color: '#16a085', skill: 'sin_envy', desc: L('Killing the same monster type stacks up to +30% damage against it.', 'สังหารมอนเดิมต่อเนื่องสะสมดาเมจสูงสุด +30%') },
  gluttony: { name: L('Gluttony', 'ตะกละ'), color: '#d35400', skill: 'sin_gluttony', desc: L('Heal 3% HP and restore 5% MP on kill.', 'ฟื้น 3% HP และ 5% MP เมื่อสังหาร') },
  wrath: { name: L('Wrath', 'โทสะ'), color: '#c0392b', skill: 'sin_wrath', desc: L('Up to +45% damage as your HP drops.', 'ดาเมจสูงสุด +45% เมื่อ HP ลดลง') },
  sloth: { name: L('Sloth', 'เกียจคร้าน'), color: '#7f8c8d', skill: 'sin_sloth', desc: L('+15% defence, -15% MP cost; standing still 1s charges +60% next hit.', 'ป้องกัน +15% ลดค่า MP 15% ยืนนิ่ง 1 วิ ชาร์จโจมตีถัดไป +60%') }
};

/* skills: kinds arc | proj | nova | dash | ground | chain | buff */
D.SKILLS = {
  cleave: { cls: 'swordsman', lv: 1, name: L('Cleave', 'ฟันกวาด'), desc: L('Wide sweeping slash that knocks enemies back.', 'ฟันกวาดกว้าง ผลักศัตรูถอย'), kind: 'arc', r: 40, arc: 170, mul: 1.9, cd: 3, mp: 6, kb: 60, cast: 0.22, mod: { r: 1.3 }, ic: '⚔' },
  blade_dash: { cls: 'swordsman', lv: 3, name: L('Blade Dash', 'พุ่งฟัน'), desc: L('Dash forward through enemies with brief invulnerability.', 'พุ่งทะลุศัตรู อมตะชั่วครู่'), kind: 'dash', dist: 84, mul: 1.6, cd: 5, mp: 8, inv: true, cast: 0.05, mod: { mul: 1.3 }, ic: '➤' },
  earthsplit: { cls: 'swordsman', lv: 6, name: L('Earthsplit', 'ผ่าพสุธา'), desc: L('Smash the ground at the target, heavy stagger.', 'ฟาดพื้นที่เป้าหมาย สตันหนัก'), kind: 'ground', rng: 90, r: 32, delay: 0.45, mul: 3.1, cd: 8, mp: 16, stag: 1, cast: 0.3, mod: { r: 1.3 }, ic: '▼' },
  warcry: { cls: 'swordsman', lv: 10, name: L('War Cry', 'เสียงสงคราม'), desc: L('+30% attack speed and +20% damage for 8s.', 'ความเร็วโจมตี +30% ดาเมจ +20% 8 วิ'), kind: 'buff', buff: { aspd: 30, allDmg: 20 }, dur: 8, cd: 22, mp: 18, cast: 0.2, mod: { dur: 1.4 }, ic: '!' },
  power_shot: { cls: 'archer', lv: 1, name: L('Power Shot', 'ธนูทะลวง'), desc: L('Piercing arrow.', 'ลูกธนูพลังสูง ทะลุเป้าหมาย'), kind: 'proj', speed: 260, n: 1, pierce: 3, mul: 2.4, cd: 3.5, mp: 8, cast: 0.2, mod: { pierce: 3 }, ic: '→' },
  multishot: { cls: 'archer', lv: 3, name: L('Multishot', 'ยิงกระจาย'), desc: L('Fan of five arrows.', 'ยิงห้าดอกเป็นแฉก'), kind: 'proj', speed: 240, n: 5, spread: 40, pierce: 1, mul: 0.95, cd: 6, mp: 14, cast: 0.25, mod: { n: 2 }, ic: '⇶' },
  trap: { cls: 'archer', lv: 6, name: L('Spike Trap', 'กับดักหนาม'), desc: L('Place a trap that detonates after a moment and slows.', 'วางกับดักระเบิดหน่วงเวลา และทำให้ช้า'), kind: 'ground', rng: 100, r: 28, delay: 1.0, mul: 3.6, cd: 7, mp: 10, status: 'slow', trap: true, cast: 0.2, mod: { r: 1.3 }, ic: '✖' },
  arrow_rain: { cls: 'archer', lv: 10, name: L('Arrow Rain', 'ห่าธนู'), desc: L('Rain of arrows over an area for 2 seconds.', 'ห่าลูกธนูกระหน่ำพื้นที่ 2 วินาที'), kind: 'ground', rng: 110, r: 52, delay: 0.3, ticks: 6, gap: 0.35, mul: 0.9, cd: 16, mp: 28, cast: 0.3, mod: { r: 1.25 }, ic: '☔' },
  fireball: { cls: 'mage', lv: 1, name: L('Fireball', 'ลูกไฟ'), desc: L('Exploding fire orb that ignites.', 'ลูกไฟระเบิด ทำให้ติดไฟ'), kind: 'proj', speed: 150, n: 1, pierce: 0, explode: 26, mul: 2.4, ele: 'fire', mag: true, status: 'burn', cd: 2.5, mp: 10, cast: 0.25, mod: { explode: 1.4 }, ic: '●' },
  frost_nova: { cls: 'mage', lv: 3, name: L('Frost Nova', 'โนวาน้ำแข็ง'), desc: L('Freezing burst around you.', 'คลื่นน้ำแข็งรอบตัว ทำให้แข็ง'), kind: 'nova', r: 60, mul: 1.8, ele: 'ice', mag: true, status: 'freeze', cd: 8, mp: 18, cast: 0.25, mod: { r: 1.3 }, ic: '❄' },
  chain_light: { cls: 'mage', lv: 6, name: L('Chain Lightning', 'สายฟ้าลูกโซ่'), desc: L('Lightning that leaps between enemies, shocking them.', 'สายฟ้ากระโดดระหว่างศัตรู ทำให้ช็อต'), kind: 'chain', n: 4, range: 72, mul: 2.1, ele: 'lightning', mag: true, status: 'shock', cd: 6, mp: 16, cast: 0.2, mod: { n: 3 }, ic: 'ϟ' },
  meteor: { cls: 'mage', lv: 10, name: L('Meteor', 'อุกกาบาต'), desc: L('Call down a meteor after a short delay.', 'เรียกอุกกาบาตตกหลังหน่วงเวลา'), kind: 'ground', rng: 120, r: 44, delay: 0.9, mul: 5.5, ele: 'fire', mag: true, status: 'burn', cd: 18, mp: 38, cast: 0.35, mod: { r: 1.3 }, ic: '☄' },
  sin_pride: { sin: 'pride', lv: 1, name: L('Hubris Nova', 'โนวาแห่งความหยิ่ง'), desc: L('Radiant burst, staggers foes.', 'คลื่นแสงรอบตัว ทำให้ศัตรูเซ'), kind: 'nova', r: 54, mul: 2.4, ele: 'light', stag: 1, cd: 7, mp: 14, cast: 0.25, mod: { r: 1.3 }, ic: '♛' },
  sin_greed: { sin: 'greed', lv: 1, name: L('Midas Bolt', 'ลูกศรมิดาส'), desc: L('Bolt; kills with it yield triple gold.', 'กระสุนทอง สังหารด้วยสกิลนี้ได้ทอง x3'), kind: 'proj', speed: 200, n: 1, pierce: 1, mul: 2.2, goldKill: true, cd: 5, mp: 10, cast: 0.2, mod: { pierce: 2 }, ic: '$' },
  sin_lust: { sin: 'lust', lv: 1, name: L('Crimson Kiss', 'จุมพิตสีเลือด'), desc: L('Close slash that heals 40% of damage dealt.', 'ฟันระยะใกล้ ฟื้น HP 40% ของดาเมจ'), kind: 'arc', r: 32, arc: 130, mul: 2.0, ele: 'dark', heal: 0.4, cd: 5, mp: 10, cast: 0.2, mod: { r: 1.25 }, ic: '♥' },
  sin_envy: { sin: 'envy', lv: 1, name: L('Covetous Gaze', 'สายตาริษยา'), desc: L('Curse enemies in front: they deal 25% less and take 15% more.', 'สาปศัตรูด้านหน้า ลดดาเมจ 25% รับดาเมจ +15%'), kind: 'arc', r: 64, arc: 210, mul: 1.0, ele: 'dark', status: 'curse', cd: 9, mp: 14, cast: 0.25, mod: { r: 1.3 }, ic: '◉' },
  sin_gluttony: { sin: 'gluttony', lv: 1, name: L('Devour', 'กลืนกิน'), desc: L('Bite; kills heal 10% max HP.', 'กัดฉีก สังหารแล้วฟื้น 10% HP'), kind: 'arc', r: 30, arc: 140, mul: 2.8, ele: 'dark', healKill: 0.1, cd: 8, mp: 12, cast: 0.25, mod: { r: 1.3 }, ic: '☗' },
  sin_wrath: { sin: 'wrath', lv: 1, name: L('Infernal Wrath', 'โทสะนรก'), desc: L('Fire eruption; costs 8% of your max HP.', 'ระเบิดเพลิง ใช้ HP 8%'), kind: 'nova', r: 48, mul: 3.4, ele: 'fire', status: 'burn', hpCost: 0.08, cd: 8, mp: 6, cast: 0.25, mod: { r: 1.3 }, ic: '♨' },
  sin_sloth: { sin: 'sloth', lv: 1, name: L('Languid Slam', 'ฟาดเชื่องช้า'), desc: L('Delayed crushing slam around you.', 'ฟาดทำลายล้างรอบตัวแบบหน่วงเวลา'), kind: 'ground', self: true, r: 46, delay: 0.7, mul: 4.2, stag: 1, cd: 10, mp: 14, cast: 0.3, mod: { r: 1.3 }, ic: '☁' }
};

D.ENEMIES = {
  ash_imp: { name: L('Ash Imp', 'อิมป์เถ้าถ่าน'), ar: 'melee', hp: 30, atk: 6, def: 2, spd: 44, xp: 9, gold: [2, 5], ele: 'fire', shape: 'imp', pal: ['#c0392b', '#7b241c', '#f5b041'], size: 5, mats: { ember: 0.22, bone: 0.2 }, res: { fire: 50, ice: -25 }, weak: ['ice'] },
  bone_archer: { name: L('Bone Archer', 'โครงกระดูกนักธนู'), ar: 'ranged', hp: 24, atk: 7, def: 1, spd: 34, xp: 10, gold: [3, 6], ele: 'phys', shape: 'skel', pal: ['#d5d0c0', '#8a8574', '#222'], size: 5, mats: { bone: 0.4 }, res: { dark: 30, light: -30 }, weak: ['light'] },
  cinder_hound: { name: L('Cinder Hound', 'หมาป่าเถ้าไฟ'), ar: 'assassin', hp: 26, atk: 7, def: 1, spd: 72, xp: 10, gold: [3, 6], ele: 'fire', shape: 'hound', pal: ['#8e5a2b', '#4a2d12', '#ff8c42'], size: 5, mats: { hide: 0.4, ember: 0.12 }, res: { fire: 40 } },
  mire_ogre: { name: L('Mire Ogre', 'โอเกอร์หนองบึง'), ar: 'tank', hp: 80, atk: 10, def: 6, spd: 26, xp: 20, gold: [6, 12], ele: 'phys', shape: 'brute', pal: ['#6b8e4e', '#3d5429', '#c9b458'], size: 8, mats: { meat: 0.5, hide: 0.25 }, res: { lightning: -20 } },
  frost_wraith: { name: L('Frost Wraith', 'วิญญาณน้ำแข็ง'), ar: 'caster', hp: 46, atk: 12, def: 2, spd: 36, xp: 24, gold: [8, 14], ele: 'ice', shape: 'ghost', pal: ['#85c1e9', '#2e86c1', '#ffffff'], size: 6, mats: { frost: 0.35, essence: 0.2 }, res: { ice: 60, fire: -40 }, weak: ['fire'] },
  bone_knight: { name: L('Bone Knight', 'อัศวินกระดูก'), ar: 'tank', hp: 110, atk: 14, def: 10, spd: 32, xp: 30, gold: [10, 18], ele: 'phys', shape: 'knight', pal: ['#c9c4b0', '#6e6a5a', '#9a2a2a'], size: 7, mats: { bone: 0.45, essence: 0.15 }, res: { dark: 30, light: -30 }, weak: ['light'] },
  spark_bat: { name: L('Spark Bat', 'ค้างคาวสายฟ้า'), ar: 'assassin', hp: 34, atk: 13, def: 2, spd: 82, xp: 26, gold: [8, 14], ele: 'lightning', shape: 'bat', pal: ['#f4d03f', '#7d6608', '#fff'], size: 5, mats: { spark: 0.35 }, res: { lightning: 70, ice: -20 } },
  dark_cultist: { name: L('Dark Cultist', 'สาวกมืด'), ar: 'support', hp: 50, atk: 11, def: 3, spd: 34, xp: 28, gold: [10, 18], ele: 'dark', shape: 'cultist', pal: ['#8e44ad', '#4a235a', '#e8daef'], size: 6, mats: { essence: 0.3, venom: 0.1 }, res: { dark: 60, light: -40 }, weak: ['light'] },
  venom_spider: { name: L('Venom Spider', 'แมงมุมพิษ'), ar: 'ranged', hp: 40, atk: 12, def: 3, spd: 46, xp: 26, gold: [8, 14], ele: 'poison', shape: 'spider', pal: ['#4e7d2a', '#243d10', '#c6ff6b'], size: 6, mats: { venom: 0.4, meat: 0.2 }, res: {} },
  flame_brute: { name: L('Flame Brute', 'เดรัจฉานเพลิง'), ar: 'tank', hp: 130, atk: 16, def: 8, spd: 30, xp: 36, gold: [12, 22], ele: 'fire', shape: 'brute', pal: ['#d35400', '#6e2c00', '#f9e79f'], size: 8, mats: { ember: 0.4, meat: 0.2 }, res: { fire: 80, ice: -30 }, weak: ['ice'] }
};
D.ELITE_MODS = {
  swift: { name: L('Swift', 'ว่องไว'), color: '#7df' }, vampiric: { name: L('Vampiric', 'ดูดเลือด'), color: '#f66' },
  explosive: { name: L('Explosive', 'ระเบิด'), color: '#fa3' }, armored: { name: L('Armored', 'เกราะหนา'), color: '#bbb' }, shielded: { name: L('Shielded', 'มีโล่'), color: '#6af' }
};

/* bosses: attacks drawn from slam, charge, cone, ring, summon, hazard */
D.BOSSES = {
  wrath_titan: { name: L('Wrath Titan', 'ไททันแห่งโทสะ'), sin: 'wrath', hp: 3300, atk: 16, def: 14, spd: 30, xp: 700, ele: 'fire', size: 14, poise: 360, weak: ['ice'], res: { fire: 80 },
    pal: ['#8b1a1a', '#3b0a0a', '#ff9d2e'], spawn: 'ash_imp',
    phases: [{ at: 1, atk: ['slam', 'charge', 'cone'], spd: 1, name: L('Smoldering', 'คุกรุ่น') }, { at: 0.66, atk: ['slam', 'ring', 'summon', 'charge'], spd: 1.15, name: L('Blazing', 'ลุกโชน') }, { at: 0.33, atk: ['slam', 'ring', 'cone', 'hazard', 'charge'], spd: 1.3, dmg: 1.2, name: L('Enraged', 'คลั่ง') }],
    uniques: ['titan_blade', 'titan_helm', 'titan_plate', 'titan_greaves'], mats: { sinshard: [2, 4], ember: [4, 7] }, lv: [14, 45, 90], hpMul: [1, 1.35, 1.8] },
  pride_archon: { name: L('Pride Archon', 'อาร์คอนผู้หยิ่งยโส'), sin: 'pride', hp: 4600, atk: 19, def: 16, spd: 34, xp: 1100, ele: 'light', size: 14, poise: 480, weak: ['dark'], res: { light: 80 },
    pal: ['#d4af37', '#7a5c00', '#ffffff'], spawn: 'bone_archer',
    phases: [{ at: 1, atk: ['ring', 'cone', 'slam'], spd: 1, name: L('Radiant', 'เรืองรอง') }, { at: 0.6, atk: ['ring', 'summon', 'charge', 'slam'], spd: 1.15, name: L('Ascendant', 'สูงส่ง') }, { at: 0.3, atk: ['ring', 'hazard', 'cone', 'charge'], spd: 1.3, dmg: 1.25, name: L('Fallen', 'ตกสวรรค์') }],
    uniques: ['archon_staff', 'archon_crown', 'archon_robe', 'archon_ring'], mats: { sinshard: [3, 5], essence: [5, 9] }, lv: [20, 120, 250], hpMul: [1, 1.3, 1.7] },
  /* Sin Trials: the other five sins, entered from the Portal Master (dungeon run, boss at the end). They drop high-rarity gear instead of a fixed unique set. */
  lust_siren: { name: L('Siren of Lust', 'ไซเรนแห่งราคะ'), sin: 'lust', trial: true, hp: 3900, atk: 17, def: 12, spd: 36, xp: 900, ele: 'dark', size: 12, poise: 320, weak: ['light'], res: { dark: 80 },
    pal: ['#c2185b', '#4a0a2a', '#ff8fb8'], spawn: 'dark_cultist',
    phases: [{ at: 1, atk: ['cone', 'charge', 'ring'], spd: 1.1, name: L('Enchanting', 'ล่อลวง') }, { at: 0.6, atk: ['ring', 'summon', 'charge', 'cone'], spd: 1.25, name: L('Ensnaring', 'ตรึงใจ') }, { at: 0.3, atk: ['charge', 'ring', 'hazard', 'cone'], spd: 1.4, dmg: 1.2, name: L('Ravenous', 'หิวกระหาย') }],
    uniques: [], mats: { sinshard: [2, 4], essence: [4, 8] }, lv: [16, 55, 130], hpMul: [1, 1.3, 1.75] },
  envy_mirage: { name: L('Envy Mirage', 'มายาแห่งริษยา'), sin: 'envy', trial: true, hp: 3600, atk: 18, def: 15, spd: 34, xp: 850, ele: 'poison', size: 12, poise: 330, weak: ['fire'], res: { poison: 80 },
    pal: ['#2e7d32', '#0b2a10', '#9cff9c'], spawn: 'venom_spider',
    phases: [{ at: 1, atk: ['charge', 'cone', 'slam'], spd: 1.1, name: L('Watching', 'จับจ้อง') }, { at: 0.6, atk: ['summon', 'charge', 'ring', 'cone'], spd: 1.25, name: L('Mirroring', 'เลียนแบบ') }, { at: 0.3, atk: ['summon', 'hazard', 'charge', 'slam'], spd: 1.4, dmg: 1.2, name: L('Covetous', 'โลภมาก') }],
    uniques: [], mats: { sinshard: [2, 4], venom: [5, 9] }, lv: [18, 70, 150], hpMul: [1, 1.3, 1.75] },
  gluttony_maw: { name: L('Maw of Gluttony', 'ปากแห่งตะกละ'), sin: 'gluttony', trial: true, hp: 5600, atk: 17, def: 18, spd: 26, xp: 1000, ele: 'poison', size: 16, poise: 520, weak: ['fire'], res: { poison: 80 },
    pal: ['#6d4c1b', '#2a1a08', '#a0d95a'], spawn: 'mire_ogre',
    phases: [{ at: 1, atk: ['slam', 'cone', 'hazard'], spd: 0.95, name: L('Famished', 'อดอยาก') }, { at: 0.6, atk: ['slam', 'summon', 'hazard', 'cone'], spd: 1.05, name: L('Devouring', 'กลืนกิน') }, { at: 0.3, atk: ['slam', 'ring', 'hazard', 'charge'], spd: 1.2, dmg: 1.25, name: L('Bloated', 'พองโต') }],
    uniques: [], mats: { sinshard: [3, 5], meat: [6, 10] }, lv: [19, 50, 120], hpMul: [1, 1.3, 1.8] },
  greed_hoarder: { name: L('Golden Hoarder', 'ผู้สะสมทองคำ'), sin: 'greed', trial: true, hp: 4200, atk: 18, def: 20, spd: 32, xp: 950, ele: 'lightning', size: 13, poise: 400, weak: ['ice'], res: { lightning: 80 },
    pal: ['#c9a227', '#4a3a0a', '#fff0a0'], spawn: 'spark_bat',
    phases: [{ at: 1, atk: ['ring', 'slam', 'charge'], spd: 1, name: L('Guarding', 'เฝ้าทรัพย์') }, { at: 0.6, atk: ['summon', 'ring', 'cone', 'charge'], spd: 1.15, name: L('Hoarding', 'กักตุน') }, { at: 0.3, atk: ['ring', 'hazard', 'slam', 'charge'], spd: 1.3, dmg: 1.2, name: L('Overflowing', 'ล้นคลัง') }],
    uniques: [], mats: { sinshard: [3, 5], spark: [5, 9] }, lv: [20, 65, 140], hpMul: [1, 1.3, 1.7] },
  sloth_wyrm: { name: L('Slumbering Wyrm', 'มังกรผู้หลับใหล'), sin: 'sloth', trial: true, hp: 6200, atk: 15, def: 17, spd: 22, xp: 1050, ele: 'ice', size: 18, poise: 560, weak: ['fire'], res: { ice: 80 },
    pal: ['#4a6a8a', '#1a2a3a', '#c0e0ff'], spawn: 'frost_wraith',
    phases: [{ at: 1, atk: ['slam', 'cone', 'hazard'], spd: 0.85, name: L('Drowsing', 'งีบหลับ') }, { at: 0.6, atk: ['slam', 'ring', 'hazard', 'cone'], spd: 0.95, name: L('Stirring', 'ตื่นตัว') }, { at: 0.3, atk: ['slam', 'ring', 'charge', 'hazard'], spd: 1.2, dmg: 1.35, name: L('Awakened', 'ตื่นเต็มตา') }],
    uniques: [], mats: { sinshard: [3, 6], frost: [6, 10] }, lv: [21, 90, 190], hpMul: [1, 1.35, 1.85] }
};
D.DIFFS = [
  { en: 'Normal', th: 'ปกติ', dmg: 1, rar: 0, elite: 0.06 },
  { en: 'Hard', th: 'ยาก', dmg: 1.25, rar: 0.5, elite: 0.1 },
  { en: 'Nightmare', th: 'ฝันร้าย', dmg: 1.55, rar: 1.1, elite: 0.16 }
];
/* boss tuning knobs (measured with the auto-battle duel harness; tier-1 gear bots at the recommended level used to kill bosses in ~40-60s) */
/* enemy / boss scaling by level: the original linear formulas (kept verbatim up to Lv30) times a calibration curve beyond Lv30.
   D.LVCORR rows: [level, hp, atk, def] multipliers on the linear formula (geometric interpolation; 1 up to Lv30). Calibrated with the duel harness (see report). */
D.LVCORR = [[30, 1, 1, 1], [60, 1.1, 1.1, 1], [100, 1.15, 1.15, 1], [150, 1.3, 1.3, 1], [200, 1.4, 1.4, 1], [250, 1.5, 1.5, 1]];
D.BCORR = [[30, 1, 1, 1], [60, 1.27, 1.27, 1], [100, 1.45, 1.45, 1], [150, 1.65, 1.65, 1], [200, 1.9, 1.9, 1], [250, 2.25, 2.25, 1]]; /* same shape, for bosses */
D.lvCorr = (lv, k, T) => { T = T || D.LVCORR; if (lv <= T[0][0]) return 1; for (let i = 1; i < T.length; i++) if (lv <= T[i][0]) { const a = T[i - 1], b = T[i], t = (lv - a[0]) / (b[0] - a[0]); return a[k] * Math.pow(b[k] / a[k], t); } return T[T.length - 1][k]; };
D.enemyMul = lv => ({ hp: (1 + 0.45 * (lv - 1)) * D.lvCorr(lv, 1), atk: (1 + 0.35 * (lv - 1)) * D.lvCorr(lv, 2), def: (1 + 0.22 * (lv - 1)) * D.lvCorr(lv, 3) });
D.bossMul = lv => ({ hp: (1 + 0.3 * (lv - 1)) * D.lvCorr(lv, 1, D.BCORR), atk: (1 + 0.35 * (lv - 1)) * D.lvCorr(lv, 2, D.BCORR), def: (1 + 0.22 * (lv - 1)) * D.lvCorr(lv, 3, D.BCORR) });
D.SWORD_HP_MUL = 1.3; D.BOSS_HP_MUL = 2.0; D.BOSS_ATK_MUL = 1.25;
D.LEGACY_BOSS_LV = {wrath_titan: [14, 22, 30], pride_archon: [20, 26, 32], lust_siren: [16, 24, 31], envy_mirage: [18, 25, 32], gluttony_maw: [19, 25, 32], greed_hoarder: [20, 26, 32], sloth_wyrm: [21, 27, 33]}; /* pre-round-4b boss levels (Normal tiers are unchanged; Hard/Nightmare were stretched up the 1..250 range) */
D.BOSS_TUNE = { pride_archon: { atk: 0.6 } }; /* per-boss multipliers on top of the global knobs (Archon's 16-orb rings crush melee classes: swordsman won 1/6 at the recommended level) */
for (const k in D.BOSSES) { const b = D.BOSSES[k], t = D.BOSS_TUNE[k] || {}; b.hp = Math.round(b.hp * D.BOSS_HP_MUL * (t.hp || 1)); b.atk = Math.round(b.atk * D.BOSS_ATK_MUL * (t.atk || 1)); }
D.ZONES = {
  town: { name: L('Haven of the Fallen', 'ที่พักผู้ตกต่ำ'), kind: 'town', w: 44, h: 30, theme: 'town' },
  plains: { name: L('Ashen Plains', 'ทุ่งเถ้าถ่าน'), kind: 'field', w: 70, h: 52, theme: 'ash', lv: [1, 8], mons: ['ash_imp', 'bone_archer', 'cinder_hound', 'mire_ogre'], count: 30, hazard: 'lava' },
  ruins: { name: L('Shattered Ruins', 'ซากปรักหักพัง'), kind: 'field', w: 70, h: 52, theme: 'ruin', lv: [8, 16], mons: ['frost_wraith', 'bone_knight', 'spark_bat', 'dark_cultist', 'venom_spider'], count: 30, hazard: 'swamp', req: 5 },
  dungeon: { name: L("Wrath Keep", 'ปราสาทโทสะ'), kind: 'dungeon', theme: 'keep', boss: 'wrath_titan', mons: ['ash_imp', 'flame_brute', 'cinder_hound', 'bone_archer'], req: 10 },
  world: { name: L("Archon's Lair", 'ถ้ำอาร์คอน'), kind: 'worldboss', w: 36, h: 28, theme: 'lair', boss: 'pride_archon', req: 18 },
  arena: { name: L('Sinner Arena', 'สังเวียนคนบาป'), kind: 'arena', w: 28, h: 20, theme: 'arena' }
};
D.MATS = {
  bone: L('Bone', 'กระดูก'), hide: L('Hide', 'หนัง'), meat: L('Meat', 'เนื้อ'), ember: L('Ember Core', 'แกนเพลิง'), frost: L('Frost Shard', 'เศษน้ำแข็ง'),
  spark: L('Spark Crystal', 'ผลึกประกาย'), venom: L('Venom Sac', 'ถุงพิษ'), essence: L('Arcane Essence', 'แก่นอาคม'), sinshard: L('Sin Shard', 'เศษบาป')
};
D.CONS = {
  hp_s: { name: L('Minor Health Potion', 'ยาฟื้นพลังเล็ก'), heal: 0.3, cd: 8, price: 15, ic: '♥', col: '#e74c3c' },
  hp_m: { name: L('Health Potion', 'ยาฟื้นพลัง'), heal: 0.55, cd: 8, price: 55, ic: '♥', col: '#ff5a5a' },
  hp_l: { name: L('Greater Health Potion', 'ยาฟื้นพลังใหญ่'), heal: 0.85, cd: 8, price: 160, ic: '♥', col: '#ff8a8a' },
  mp_s: { name: L('Minor Mana Potion', 'ยามานาเล็ก'), mana: 0.4, cd: 8, price: 15, ic: '◆', col: '#3498db' },
  mp_m: { name: L('Mana Potion', 'ยามานา'), mana: 0.7, cd: 8, price: 55, ic: '◆', col: '#5dade2' },
  scroll: { name: L('Return Scroll', 'ม้วนกลับเมือง'), town: true, cd: 3, price: 30, ic: '✉', col: '#f0e68c' },
  roast: { name: L('Roast Meat', 'เนื้อย่าง'), buff: { allDmg: 10 }, dur: 300, ic: '♨', col: '#e67e22', food: true },
  broth: { name: L('Bone Broth', 'ซุปกระดูก'), buff: { def: 15, mdef: 15 }, dur: 300, ic: '♨', col: '#bdc3c7', food: true },
  tea: { name: L('Venom Tea', 'ชาพิษ'), buff: { crit: 8, critDmg: 20 }, dur: 300, ic: '♨', col: '#7bd64a', food: true },
  pie: { name: L('Ember Pie', 'พายเพลิง'), buff: { dmgFire: 25, aspd: 8 }, dur: 300, ic: '♨', col: '#ff7a3d', food: true },
  stew: { name: L('Ghost Stew', 'สตูว์วิญญาณ'), buff: { maxMp: 60, cdr: 10 }, dur: 300, ic: '♨', col: '#85c1e9', food: true },
  steak: { name: L('Titan Steak', 'สเต็กไททัน'), buff: { allDmg: 20, maxHp: 150 }, dur: 600, ic: '♨', col: '#ffd24d', food: true }
};
D.RECIPES = [
  { id: 'r_hp_m', out: 'hp_m', mats: { meat: 2 }, gold: 20 }, { id: 'r_hp_l', out: 'hp_l', mats: { meat: 4, essence: 1 }, gold: 60 },
  { id: 'r_mp_m', out: 'mp_m', mats: { frost: 1, essence: 1 }, gold: 20 },
  { id: 'r_roast', out: 'roast', mats: { meat: 2 }, gold: 10 }, { id: 'r_broth', out: 'broth', mats: { bone: 3 }, gold: 10 },
  { id: 'r_tea', out: 'tea', mats: { venom: 2 }, gold: 15 }, { id: 'r_pie', out: 'pie', mats: { ember: 2, meat: 1 }, gold: 20 },
  { id: 'r_stew', out: 'stew', mats: { frost: 2, essence: 1 }, gold: 20 }, { id: 'r_steak', out: 'steak', mats: { sinshard: 2, meat: 4 }, gold: 100, secret: true },
  { id: 'r_blade', forge: 'sword', mats: { sinshard: 3, essence: 15, bone: 10 }, gold: 500 },
  { id: 'r_bow', forge: 'bow', mats: { sinshard: 3, essence: 15, hide: 10 }, gold: 500 },
  { id: 'r_staff', forge: 'staff', mats: { sinshard: 3, essence: 15, frost: 10 }, gold: 500 }
];
D.UPG_CHANCE = [1, 0.95, 0.9, 0.8, 0.7, 0.55, 0.4, 0.3, 0.2, 0.1];
D.MERCS = {
  tank: { name: L('Shield Warden', 'ผู้พิทักษ์โล่'), role: L('Tank — draws attention, tough', 'แทงค์ — ดึงความสนใจ ทนทาน'), hp: 1.8, atk: 0.5, color: '#7f8fa6', range: 22 },
  damage: { name: L('Blade Sellsword', 'ทหารรับจ้างดาบ'), role: L('Damage — strong melee strikes', 'ดาเมจ — โจมตีประชิดแรง'), hp: 1.0, atk: 1.0, color: '#e17055', range: 24 },
  healer: { name: L('Hedge Priest', 'นักบวชพเนจร'), role: L('Healer — mends you when hurt', 'ฮีลเลอร์ — รักษาเมื่อบาดเจ็บ'), hp: 0.8, atk: 0.35, color: '#fdcb6e', range: 80, heal: true }
};
D.AWAKENINGS = {
  fury: { name: L('Awakening of Fury', 'ตื่นรู้แห่งโทสะ'), stats: { allDmg: 12, crit: 4 } },
  swift: { name: L('Awakening of Swiftness', 'ตื่นรู้แห่งความเร็ว'), stats: { cdr: 10, aspd: 10, move: 6 } },
  bulwark: { name: L('Awakening of the Bulwark', 'ตื่นรู้แห่งปราการ'), stats: { def: 30, mdef: 30, maxHp: 200 } }
};
D.PARA = {
  dmg: { name: L('Power', 'พลัง'), stats: { allDmg: 1 } }, hp: { name: L('Vitality', 'พลังชีวิต'), stats: { maxHp: 14 } },
  crit: { name: L('Precision', 'ความแม่นยำ'), stats: { crit: 0.4 } }, def: { name: L('Resolve', 'ความแน่วแน่'), stats: { def: 2, mdef: 2 } }
};
D.GUILD_RANKS = [0, 60, 200, 500, 1100, 2200];
D.GUILD_PERKS = {
  gold: { name: L('Treasure Network', 'เครือข่ายขุมทรัพย์'), desc: L('+5% gold per level', 'ทอง +5% ต่อเลเวล'), stats: { gold: 5 }, max: 5 },
  xp: { name: L('Veteran Tutors', 'ครูผู้ผ่านศึก'), desc: L('+4% EXP per level', 'EXP +4% ต่อเลเวล'), stats: { xp: 4 }, max: 5 },
  drop: { name: L("Scavenger's Eye", 'สายตานักเก็บของ'), desc: L('+3% drop rate per level', 'ดรอป +3% ต่อเลเวล'), stats: { drop: 3 }, max: 5 }
};

D.QUESTS = {
  m1: { main: true, name: L('First Blood', 'โลหิตแรก'), desc: L('Hunt 10 monsters in the Ashen Plains.', 'ล่ามอนสเตอร์ 10 ตัวที่ทุ่งเถ้าถ่าน'), obj: { type: 'kill', zone: 'plains', n: 10 }, rew: { gold: 80, xp: 60, cons: { hp_m: 3 } }, next: 'm2' },
  m2: { main: true, name: L('Into the Ruins', 'สู่ซากปรักหัก'), desc: L('Slay 15 monsters in the Shattered Ruins (Lv 5+ to enter).', 'สังหาร 15 ตัวในซากปรักหัก (เข้าได้เมื่อเลเวล 5)'), obj: { type: 'kill', zone: 'ruins', n: 15 }, rew: { gold: 200, xp: 250, cons: { mp_m: 3 } }, next: 'm3' },
  m3: { main: true, name: L("Wrath's Domain", 'อาณาจักรแห่งโทสะ'), desc: L('Conquer Wrath Keep and slay the Wrath Titan.', 'พิชิตปราสาทโทสะ สังหารไททันแห่งโทสะ'), obj: { type: 'boss', id: 'wrath_titan', n: 1 }, rew: { gold: 600, xp: 900, mats: { sinshard: 3 } }, next: 'm4' },
  m4: { main: true, name: L('Topple the Archon', 'โค่นอาร์คอน'), desc: L("Defeat the Pride Archon in its lair. The heavens begin to tremble…", 'พิชิตอาร์คอนผู้หยิ่งยโสในถ้ำ ฟ้าสวรรค์เริ่มสั่นสะเทือน…'), obj: { type: 'boss', id: 'pride_archon', n: 1 }, rew: { gold: 1500, xp: 2500, mats: { sinshard: 5 } } },
  s1: { name: L('Bone Collector', 'นักสะสมกระดูก'), desc: L('Bring back 10 bones.', 'นำกระดูกกลับมา 10 ชิ้น'), obj: { type: 'have', mat: 'bone', n: 10 }, rew: { gold: 60, xp: 50 } },
  s2: { name: L('Forge Apprentice', 'ลูกมือช่างตี'), desc: L('Upgrade any item once.', 'อัปเกรดไอเทมสักชิ้น'), obj: { type: 'stat', stat: 'upgrades', n: 1 }, rew: { gold: 100, xp: 100 } },
  s3: { name: L('Sparring Partner', 'คู่ซ้อม'), desc: L('Win an arena duel.', 'ชนะการดวลในสังเวียน'), obj: { type: 'stat', stat: 'arenaWins', n: 1 }, rew: { gold: 150, xp: 150 } },
  d1: { daily: true, name: L('Daily Hunt', 'ล่าประจำวัน'), desc: L('Slay 30 monsters.', 'สังหารมอนสเตอร์ 30 ตัว'), obj: { type: 'stat', stat: 'kills', n: 30, rel: true }, rew: { gold: 120, xp: 120, cons: { hp_m: 2 } } },
  w1: { weekly: true, name: L('Weekly Delve', 'ลงดันเจี้ยนประจำสัปดาห์'), desc: L('Clear a dungeon.', 'ผ่านดันเจี้ยน 1 ครั้ง'), obj: { type: 'stat', stat: 'dungeons', n: 1, rel: true }, rew: { gold: 500, xp: 500, mats: { sinshard: 1 } } }
};
D.ACH = [
  { id: 'a_kill1', stat: 'kills', goal: 50, name: L('Novice Hunter', 'นักล่ามือใหม่'), gold: 50 },
  { id: 'a_kill2', stat: 'kills', goal: 500, name: L('Slaughterer', 'ผู้สังหาร'), gold: 300 },
  { id: 'a_boss1', stat: 'bosses', goal: 1, name: L('Giant Slayer', 'ผู้ล้มยักษ์'), gold: 400 },
  { id: 'a_dun1', stat: 'dungeons', goal: 1, name: L('Keep Conqueror', 'ผู้พิชิตปราสาท'), gold: 300 },
  { id: 'a_craft', stat: 'crafts', goal: 5, name: L('Artisan', 'ช่างฝีมือ'), gold: 100 },
  { id: 'a_upg', stat: 'upgrades', goal: 5, name: L('Enhancer', 'นักเสริมพลัง'), gold: 100 },
  { id: 'a_gold', stat: 'goldEarned', goal: 10000, name: L('Wealthy Sinner', 'คนบาปผู้มั่งคั่ง'), gold: 500 },
  { id: 'a_leg', stat: 'legendary', goal: 1, name: L('Legend Found', 'พบตำนาน'), gold: 400 },
  { id: 'a_arena', stat: 'arenaWins', goal: 3, name: L('Arena Victor', 'ผู้ชนะสังเวียน'), gold: 250 },
  { id: 'a_perfect', stat: 'perfects', goal: 20, name: L('Perfect Timing', 'จังหวะสมบูรณ์'), gold: 200 },
  { id: 'a_react', stat: 'reactions', goal: 10, name: L('Elemental Alchemist', 'นักเล่นแร่ธาตุ'), gold: 200 },
  { id: 'a_lv', stat: 'maxLv', goal: 30, name: L('Level Cap', 'เลเวลสูงสุด'), gold: 1000 }, { id: 'a_lv100', stat: 'maxLv', goal: 100, name: L('Centurion of Sin', 'ร้อยเลเวลแห่งบาป'), gold: 6000 },
  { id: 'a_lv250', stat: 'maxLv', goal: 250, name: L('True Level Cap', 'เลเวลสูงสุดที่แท้จริง'), gold: 30000 },
  { id: 'a_secret1', stat: 'deaths', goal: 10, name: L('Sinner Never Dies?', 'คนบาปไม่เคยตาย?'), gold: 200, secret: true },
  { id: 'a_secret2', stat: 'divine', goal: 1, name: L('Touched by Divinity', 'สัมผัสแห่งเทวะ'), gold: 5000, secret: true }
];

/* ===== round 4b: base-item tiers beyond Lv30 (generated; reuse the ilvl-20 art of each family, tinted per tier) and higher potion tiers ===== */
D.ITEM_TIERS = [
  [30, 'Sunsteel', 'เหล็กสุริยะ', '#e8c050'], [45, 'Mithril', 'มิธริล', '#7ad0e0'], [60, 'Obsidian', 'ออบซิเดียน', '#7a5a9a'], [75, 'Stormforged', 'หลอมพายุ', '#6aa0ff'], [90, 'Wyrmscale', 'เกล็ดมังกร', '#6aa04a'],
  [105, 'Bloodmoon', 'จันทร์โลหิต', '#c0304a'], [120, 'Frostsoul', 'วิญญาณเหมันต์', '#a0e0ff'], [135, 'Emberheart', 'หัวใจถ่านเพลิง', '#ff7a30'], [150, 'Voidtouched', 'สัมผัสแห่งความว่าง', '#8a50d0'], [165, 'Sanctified', 'ศักดิ์สิทธิ์', '#fff0a0'],
  [180, 'Abyssal', 'ห้วงลึก', '#3a7a9a'], [195, 'Celestial', 'สวรรค์', '#f0f0ff'], [210, 'Chaosborn', 'กำเนิดโกลาหล', '#e040a0'], [225, 'Eternal', 'นิรันดร', '#ffd060'], [240, 'Sinbound', 'พันธนาการบาป', '#ff4040']
];
try {
  const fams = { sword: ['sword_20', 'Greatsword', 'ดาบใหญ่'], axe: ['axe_15', 'War Axe', 'ขวานศึก'], dagger: ['dagger_15', 'Dagger', 'มีดสั้น'], spear: ['spear_15', 'Halberd', 'หอกยาว'], bow: ['bow_20', 'Warbow', 'ธนูศึก'], staff: ['staff_20', 'Archstaff', 'คทาจอมเวท'],
    head: ['head_20', 'Helm', 'หมวก'], chest: ['chest_20', 'Cuirass', 'เกราะอก'], hands: ['hands_20', 'Gauntlets', 'ถุงมือเกราะ'], legs: ['legs_20', 'Greaves', 'ขาเกราะ'], feet: ['feet_20', 'Sabatons', 'รองเท้าเกราะ'], ring: ['ring_20', 'Signet', 'แหวนตรา'], amulet: ['amulet_20', 'Talisman', 'เครื่องราง'] };
  const byId = {}; for (const b of D.baseItems) byId[b.id] = b;
  const add = [];
  for (const T of D.ITEM_TIERS) for (const f in fams) {
    const ref = byId[fams[f][0]]; if (!ref) continue; const k = Math.pow(T[0] / ref.ilvl, 1.05), base = {};
    for (const s in ref.base) base[s] = s === 'aspd' ? ref.base[s] : Math.round(ref.base[s] * k);
    add.push({ id: f + '_' + T[0], slot: ref.slot, wtype: ref.wtype, ilvl: T[0], tier: true, fam: ref.id, tint: T[3], name: { en: T[1] + ' ' + fams[f][1], th: fams[f][2] + T[2] }, base });
  }
  for (const b of add) if (!byId[b.id]) { D.baseItems.push(b); byId[b.id] = b; }
} catch (e) { console.error('item tiers', e); }
Object.assign(D.CONS, {
  hp_g: { name: L('Grand Health Potion', 'ยาฟื้นพลังยอดเยี่ยม'), heal: 1.0, cd: 7, price: 600, ic: '♥', col: '#ff9a9a', tier: 30 },
  hp_x: { name: L('Elixir of Vigor', 'อมฤตแห่งพลัง'), heal: 1.0, cd: 5, price: 6000, ic: '♥', col: '#ffc0c0', tier: 100 },
  mp_l: { name: L('Greater Mana Potion', 'ยามานาใหญ่'), mana: 1.0, cd: 7, price: 400, ic: '◆', col: '#7ab8f0', tier: 30 },
  mp_g: { name: L('Elixir of Insight', 'อมฤตแห่งปัญญา'), mana: 1.0, cd: 5, price: 4000, ic: '◆', col: '#a0d0ff', tier: 100 }
});
D.RECIPES.push({ id: 'r_hp_g', out: 'hp_g', mats: { meat: 6, essence: 3 }, gold: 300, minLv: 31 }, { id: 'r_mp_l', out: 'mp_l', mats: { frost: 3, essence: 3 }, gold: 200, minLv: 31 }, { id: 'r_hp_x', out: 'hp_x', mats: { meat: 10, essence: 6, sinshard: 2 }, gold: 3000, minLv: 100 });
/* which potions a level tends to find / buy */
D.potionFor = (lv, kind) => { const t = kind === 'mp' ? ['mp_s', 'mp_m', 'mp_l', 'mp_g'] : ['hp_s', 'hp_m', 'hp_l', 'hp_g', 'hp_x']; if (kind === 'mp') return lv >= 100 ? 'mp_g' : lv >= 30 ? 'mp_l' : lv >= 12 ? 'mp_m' : 'mp_s'; return lv >= 150 ? 'hp_x' : lv >= 60 ? 'hp_g' : lv >= 30 ? 'hp_l' : lv >= 12 ? 'hp_m' : 'hp_s'; };
})();
