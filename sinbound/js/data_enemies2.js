/* SINBOUND data_enemies2: 50+ extra monsters for the expanded world. Each is a recolour of an existing sprite rig (`base`),
   with its own name, element, palette, drops, resistances. Stats are archetype values (makeEnemy scales them per level) with a mild tier bonus. */
(function () {
'use strict';
const D = window.SB.DATA = window.SB.DATA || {};
const L = (en, th) => ({ en, th });
const SHAPE = { ash_imp: 'imp', bone_archer: 'skel', cinder_hound: 'hound', mire_ogre: 'brute', frost_wraith: 'ghost', bone_knight: 'knight', spark_bat: 'bat', dark_cultist: 'cultist', venom_spider: 'spider', flame_brute: 'brute' };
/* extra materials (icons are registered in world.js through SB.Icons) */
Object.assign(D.MATS, {
  scale: L('Serpent Scale', 'เกล็ดงู'), ore: L('Iron Ore', 'แร่เหล็ก'), prism: L('Prism Shard', 'เศษปริซึม'), cog: L('Brass Cog', 'เฟืองทองเหลือง'),
  feather: L('Gale Feather', 'ขนพายุ'), shroud: L('Grave Shroud', 'ผ้าห่อศพ'), voidcore: L('Void Core', 'แกนว่างเปล่า'), sap: L('Amber Sap', 'ยางอำพัน')
});
const T = [[1, 5], [5, 9], [9, 13], [13, 18], [18, 24], [24, 30]]; // tier -> level band (documentation)
D.ENEMY_TIERS = T;
/* [id, base, en, th, ele, ar|null, pal, tier, mats, res, weak, {hpm,atkm,spdm,size,defm}] */
const E = [
  /* tier 1 : Lv 1-6 */
  ['meadow_boar', 'cinder_hound', 'Wild Boar', 'หมูป่า', 'phys', 'assassin', ['#8a6a4a', '#4a3524', '#e8d8b0'], 1, { hide: 0.4, meat: 0.45 }, {}, [], { hpm: 1.2, spdm: 0.9 }],
  ['thorn_sprite', 'ash_imp', 'Thorn Sprite', 'ภูตหนาม', 'poison', 'melee', ['#5aa04a', '#2a5a2a', '#e8f08a'], 1, { venom: 0.15, meat: 0.2 }, { poison: 40 }, ['fire']],
  ['giant_hornet', 'spark_bat', 'Giant Hornet', 'ต่อยักษ์', 'poison', 'assassin', ['#e8c030', '#3a2a08', '#ffffff'], 1, { venom: 0.3, sap: 0.15 }, {}, ['fire'], { hpm: 0.8 }],
  ['scarecrow', 'bone_archer', 'Scarecrow Archer', 'หุ่นไล่กาธนู', 'phys', 'ranged', ['#c8a85a', '#6a4a24', '#d33a2a'], 1, { sap: 0.2, bone: 0.2 }, {}, ['fire']],
  ['forest_wolf', 'cinder_hound', 'Timber Wolf', 'หมาป่าไพร', 'phys', 'assassin', ['#7a7a80', '#3a3a44', '#ffe07a'], 1, { hide: 0.45, meat: 0.3 }, {}, [], { spdm: 1.05 }],
  ['goblin_scout', 'ash_imp', 'Goblin Scout', 'ก็อบลินสอดแนม', 'phys', 'melee', ['#6ea04a', '#355a22', '#f0d060'], 1, { hide: 0.25, ore: 0.15 }, {}, []],
  ['bark_treant', 'mire_ogre', 'Barkhide Treant', 'ทรีเอนต์เปลือกไม้', 'phys', 'tank', ['#7a5a36', '#3e2c18', '#8ee05a'], 1, { sap: 0.4, hide: 0.2 }, { ice: 20, fire: -40 }, ['fire'], { hpm: 1.15 }],
  ['rock_crab', 'venom_spider', 'Rock Crab', 'ปูหิน', 'phys', 'melee', ['#d4663a', '#7a2e14', '#ffe0b0'], 1, { meat: 0.45, bone: 0.15 }, { phys: 15 }, ['lightning'], { defm: 1.4, spdm: 0.8 }],
  ['drowned_sailor', 'bone_knight', 'Drowned Mariner', 'กะลาสีจมน้ำ', 'ice', 'tank', ['#6a9a9a', '#2a4a58', '#d8f0e0'], 1, { bone: 0.35, frost: 0.15 }, { ice: 30, lightning: -30 }, ['lightning'], { hpm: 0.85 }],
  ['gale_gull', 'spark_bat', 'Gale Gull', 'นกนางนวลพายุ', 'lightning', 'assassin', ['#e8f0f4', '#7a8a9a', '#ffe04a'], 1, { feather: 0.35 }, { lightning: 40 }, ['ice']],
  ['tide_wisp', 'frost_wraith', 'Tide Wisp', 'วิญญาณคลื่น', 'ice', 'caster', ['#4ab0c0', '#1a5a7a', '#e0ffff'], 1, { frost: 0.3, essence: 0.15 }, { ice: 50, lightning: -30 }, ['lightning']],
  /* tier 2 : Lv 5-9 */
  ['grave_ghoul', 'cinder_hound', 'Grave Ghoul', 'กูลสุสาน', 'dark', 'assassin', ['#8aa08a', '#3a4a3a', '#e8e060'], 2, { bone: 0.3, shroud: 0.25 }, { dark: 40, light: -30 }, ['light']],
  ['rotting_zombie', 'mire_ogre', 'Rotting Zombie', 'ซอมบี้เน่า', 'dark', 'tank', ['#7a9a6a', '#3a4a30', '#c04040'], 2, { meat: 0.3, shroud: 0.3 }, { dark: 30, fire: -30 }, ['fire', 'light'], { hpm: 1.2, spdm: 0.8 }],
  ['grave_wisp', 'frost_wraith', 'Cemetery Wisp', 'วิญญาณสุสาน', 'dark', 'caster', ['#9ad8a8', '#3a6a58', '#f0fff0'], 2, { essence: 0.3, shroud: 0.2 }, { dark: 60, light: -40 }, ['light']],
  ['frost_wolf', 'cinder_hound', 'Frost Wolf', 'หมาป่าน้ำแข็ง', 'ice', 'assassin', ['#b8d8f0', '#5a7a9a', '#40a0ff'], 2, { hide: 0.35, frost: 0.3 }, { ice: 60, fire: -30 }, ['fire']],
  ['frost_imp', 'ash_imp', 'Frost Imp', 'อิมป์น้ำแข็ง', 'ice', 'melee', ['#7ac8e8', '#2a6a9a', '#ffffff'], 2, { frost: 0.35 }, { ice: 60, fire: -40 }, ['fire']],
  ['yeti', 'mire_ogre', 'Yeti', 'เยติ', 'ice', 'tank', ['#e8f0f8', '#8aa0b8', '#4a78c8'], 2, { hide: 0.3, frost: 0.3, meat: 0.2 }, { ice: 70, fire: -40 }, ['fire'], { hpm: 1.25 }],
  ['mud_toad', 'cinder_hound', 'Mud Toad', 'คางคกโคลน', 'poison', 'melee', ['#6a8a3a', '#34481a', '#e8d870'], 2, { venom: 0.3, meat: 0.35 }, { poison: 50 }, ['fire'], { hpm: 1.1, spdm: 0.75 }],
  ['bog_hag', 'dark_cultist', 'Bog Hag', 'แม่มดบึง', 'poison', 'support', ['#4a7a4a', '#223a22', '#d0ff60'], 2, { venom: 0.3, essence: 0.2 }, { poison: 70, light: -20 }, ['fire']],
  ['leech_bat', 'spark_bat', 'Leech Bat', 'ค้างคาวปลิง', 'dark', 'assassin', ['#6a4a5a', '#2a1a2a', '#e04060'], 2, { venom: 0.2, hide: 0.2 }, { dark: 30 }, ['light']],
  ['kobold_miner', 'ash_imp', 'Kobold Miner', 'โคโบลด์ขุดแร่', 'phys', 'melee', ['#a87a4a', '#5a3a1a', '#f0d040'], 2, { ore: 0.35, hide: 0.15 }, {}, ['lightning']],
  ['rock_golem', 'flame_brute', 'Rock Golem', 'โกเลมหิน', 'phys', 'tank', ['#8a8a92', '#44444c', '#f0b030'], 2, { ore: 0.4, ember: 0.1 }, { phys: 25, ice: 20, lightning: -20 }, ['lightning'], { hpm: 1.2, spdm: 0.8, defm: 1.3 }],
  ['ore_spider', 'venom_spider', 'Ore Spider', 'แมงมุมแร่', 'phys', 'ranged', ['#7a7a8a', '#3a3a48', '#ffd060'], 2, { ore: 0.3, venom: 0.15 }, {}, ['lightning']],
  ['goblin_bowman', 'bone_archer', 'Goblin Bowman', 'ก็อบลินนักธนู', 'phys', 'ranged', ['#5a9a3a', '#2a4a1a', '#e8c050'], 2, { hide: 0.25, ore: 0.2 }, {}, []],
  ['thorn_witch', 'dark_cultist', 'Thorn Witch', 'แม่มดหนาม', 'poison', 'support', ['#3a8a5a', '#1a4a2a', '#ff7ad0'], 2, { sap: 0.3, essence: 0.25 }, { poison: 50 }, ['fire']],
  /* tier 3 : Lv 9-13 */
  ['ice_golem', 'flame_brute', 'Ice Golem', 'โกเลมน้ำแข็ง', 'ice', 'tank', ['#a8d8f0', '#4a7aa8', '#ffffff'], 3, { frost: 0.45, essence: 0.15 }, { ice: 80, fire: -40 }, ['fire'], { hpm: 1.1, spdm: 0.8, defm: 1.2 }],
  ['rime_bat', 'spark_bat', 'Rime Bat', 'ค้างคาวน้ำค้างแข็ง', 'ice', 'assassin', ['#9ad0f0', '#3a6a9a', '#ffffff'], 3, { frost: 0.3, feather: 0.2 }, { ice: 60, fire: -30 }, ['fire']],
  ['dune_jackal', 'cinder_hound', 'Dune Jackal', 'หมาจิ้งจอกทราย', 'phys', 'assassin', ['#d8b070', '#7a5a2a', '#ff6a30'], 3, { hide: 0.4, meat: 0.2 }, { fire: 20 }, ['ice'], { spdm: 1.1 }],
  ['sand_scorpion', 'venom_spider', 'Sand Scorpion', 'แมงป่องทราย', 'poison', 'melee', ['#d8a850', '#7a4a1a', '#ff5030'], 3, { venom: 0.4, bone: 0.15 }, { poison: 40 }, ['ice']],
  ['cactus_golem', 'mire_ogre', 'Cactus Golem', 'โกเลมกระบองเพชร', 'phys', 'tank', ['#5a9a4a', '#2a5a22', '#ff90c0'], 3, { sap: 0.35, meat: 0.2 }, { poison: 40, fire: -30 }, ['fire'], { hpm: 1.2, spdm: 0.8 }],
  ['mummy_guard', 'bone_knight', 'Mummy Guard', 'มัมมี่ยาม', 'dark', 'tank', ['#d8c8a0', '#8a7a58', '#40e0a0'], 3, { shroud: 0.4, bone: 0.2 }, { dark: 40, fire: -50 }, ['fire', 'light']],
  ['canyon_raider', 'dark_cultist', 'Canyon Raider', 'โจรผาแดง', 'phys', 'support', ['#b8503a', '#5a2418', '#f0d890'], 3, { hide: 0.3, ore: 0.25 }, {}, []],
  ['vine_serpent', 'venom_spider', 'Vine Serpent', 'งูเถาวัลย์', 'poison', 'ranged', ['#3aa04a', '#14522a', '#f0f050'], 3, { scale: 0.4, venom: 0.3 }, { poison: 60 }, ['fire'], { spdm: 1.1 }],
  ['jungle_panther', 'cinder_hound', 'Shadow Panther', 'เสือดำเงา', 'dark', 'assassin', ['#3a3448', '#14101c', '#80ff60'], 3, { hide: 0.5, scale: 0.15 }, { dark: 40 }, ['light'], { spdm: 1.2, hpm: 0.9 }],
  ['howler_ape', 'flame_brute', 'Howler Ape', 'ลิงหอน', 'phys', 'tank', ['#6a4a3a', '#2e1e16', '#e8c8a0'], 3, { hide: 0.3, meat: 0.35 }, {}, [], { hpm: 1.1 }],
  ['tribal_shaman', 'dark_cultist', 'Tribal Shaman', 'หมอผีเผ่า', 'poison', 'support', ['#d89a3a', '#6a3a14', '#60f0a0'], 3, { scale: 0.25, essence: 0.25, venom: 0.15 }, { poison: 50 }, []],
  ['haunted_armor', 'bone_knight', 'Haunted Armor', 'เกราะหลอน', 'dark', 'tank', ['#6a6078', '#2a2438', '#c060ff'], 3, { essence: 0.3, ore: 0.25 }, { dark: 50, light: -30 }, ['light'], { defm: 1.3 }],
  ['poltergeist', 'frost_wraith', 'Poltergeist', 'โพลเตอร์ไกสต์', 'dark', 'caster', ['#b898d8', '#5a3a8a', '#fff0ff'], 3, { essence: 0.35, shroud: 0.2 }, { dark: 70, light: -40, phys: 30 }, ['light']],
  ['crimson_bat', 'spark_bat', 'Crimson Bat', 'ค้างคาวเลือด', 'dark', 'assassin', ['#a02a3a', '#4a0a14', '#ffd0d0'], 3, { venom: 0.2, essence: 0.15 }, { dark: 40 }, ['light']],
  ['dust_wisp', 'frost_wraith', 'Dust Devil', 'ปีศาจพายุทราย', 'phys', 'caster', ['#d8c090', '#8a7040', '#fff4d0'], 3, { feather: 0.25, essence: 0.2 }, { phys: 40, ice: -30 }, ['ice']],
  /* tier 4 : Lv 13-18 */
  ['clockwork_soldier', 'bone_knight', 'Clockwork Soldier', 'ทหารกลไก', 'lightning', 'tank', ['#c8963a', '#5a3a14', '#80e0ff'], 4, { cog: 0.4, ore: 0.2 }, { lightning: 30, phys: 15 }, ['lightning']],
  ['gear_spider', 'venom_spider', 'Gear Spider', 'แมงมุมเฟือง', 'lightning', 'ranged', ['#b88a4a', '#4a3418', '#80e0ff'], 4, { cog: 0.4, spark: 0.2 }, { lightning: 30 }, ['ice']],
  ['steam_golem', 'flame_brute', 'Steam Golem', 'โกเลมไอน้ำ', 'fire', 'tank', ['#9a8a78', '#4a3e34', '#ffa040'], 4, { cog: 0.3, ember: 0.3 }, { fire: 40, ice: -20 }, ['ice'], { hpm: 1.15 }],
  ['tesla_drone', 'spark_bat', 'Tesla Drone', 'โดรนเทสลา', 'lightning', 'assassin', ['#7aa0c0', '#2a4058', '#ffee60'], 4, { cog: 0.2, spark: 0.4 }, { lightning: 80, ice: -20 }, ['ice']],
  ['crystal_golem', 'flame_brute', 'Crystal Golem', 'โกเลมคริสตัล', 'light', 'tank', ['#9a7ae8', '#4a2a9a', '#ffe0ff'], 4, { prism: 0.4, essence: 0.2 }, { light: 50, phys: 20, dark: -30 }, ['dark'], { hpm: 1.15, spdm: 0.85, defm: 1.2 }],
  ['prism_wraith', 'frost_wraith', 'Prism Wraith', 'วิญญาณปริซึม', 'light', 'caster', ['#e898f0', '#7a3a9a', '#ffffff'], 4, { prism: 0.35, essence: 0.25 }, { light: 60, dark: -40 }, ['dark']],
  ['gem_weaver', 'venom_spider', 'Gem Weaver', 'แมงมุมอัญมณี', 'ice', 'ranged', ['#5ae0d0', '#1a6a6a', '#ffffff'], 4, { prism: 0.3, frost: 0.2 }, { ice: 50 }, ['fire']],
  ['crystal_archer', 'bone_archer', 'Shard Archer', 'พลธนูผลึก', 'light', 'ranged', ['#a0b8ff', '#3a4a9a', '#ffffff'], 4, { prism: 0.3, bone: 0.15 }, { light: 40, dark: -20 }, ['dark']],
  ['magma_golem', 'flame_brute', 'Magma Golem', 'โกเลมแมกมา', 'fire', 'tank', ['#6a2a1a', '#2a0a06', '#ff8a20'], 4, { ember: 0.5, ore: 0.2 }, { fire: 90, ice: -40 }, ['ice'], { hpm: 1.3, spdm: 0.8, defm: 1.2 }],
  ['salamander', 'cinder_hound', 'Fire Salamander', 'ซาลาแมนเดอร์เพลิง', 'fire', 'assassin', ['#e86a20', '#8a2a08', '#ffe060'], 4, { ember: 0.3, scale: 0.25 }, { fire: 70, ice: -30 }, ['ice']],
  ['lava_phantom', 'frost_wraith', 'Lava Phantom', 'ผีลาวา', 'fire', 'caster', ['#ff6a30', '#8a2208', '#fff0a0'], 4, { ember: 0.35, essence: 0.2 }, { fire: 80, ice: -40 }, ['ice']],
  ['ember_archer', 'bone_archer', 'Cinder Archer', 'พลธนูเถ้าไฟ', 'fire', 'ranged', ['#8a4a3a', '#3a1a14', '#ff9030'], 4, { ember: 0.3, bone: 0.25 }, { fire: 60 }, ['ice']],
  ['sunken_knight', 'bone_knight', 'Sunken Knight', 'อัศวินจมน้ำ', 'ice', 'tank', ['#4a7a8a', '#1a3a4a', '#a0f0e0'], 4, { bone: 0.3, frost: 0.25, scale: 0.15 }, { ice: 50, lightning: -30 }, ['lightning']],
  ['coral_brute', 'mire_ogre', 'Coral Brute', 'เดรัจฉานปะการัง', 'phys', 'tank', ['#e0707a', '#7a2a3a', '#ffe0c0'], 4, { scale: 0.35, meat: 0.3 }, { phys: 20 }, ['lightning'], { hpm: 1.2 }],
  ['abyss_siren', 'frost_wraith', 'Abyss Siren', 'ไซเรนก้นบึ้ง', 'ice', 'caster', ['#5a7ae0', '#1a2a7a', '#e0f0ff'], 4, { frost: 0.3, essence: 0.3, scale: 0.15 }, { ice: 60, lightning: -40 }, ['lightning']],
  ['crypt_priest', 'dark_cultist', 'Crypt Priest', 'นักบวชสุสาน', 'dark', 'support', ['#6a4a8a', '#2a1a3a', '#e0c0ff'], 4, { shroud: 0.3, essence: 0.3 }, { dark: 70, light: -40 }, ['light']],
  /* tier 5 : Lv 18-24 */
  ['sky_harpy', 'spark_bat', 'Sky Harpy', 'ฮาร์ปี้ท้องฟ้า', 'lightning', 'assassin', ['#e0d0f0', '#6a5a9a', '#ffe860'], 5, { feather: 0.4, spark: 0.2 }, { lightning: 60 }, ['ice']],
  ['cloud_sentinel', 'bone_knight', 'Cloud Sentinel', 'ผู้พิทักษ์เมฆ', 'light', 'tank', ['#f0f0ff', '#8a9ac0', '#ffd860'], 5, { feather: 0.25, essence: 0.3 }, { light: 60, dark: -30 }, ['dark']],
  ['storm_spirit', 'frost_wraith', 'Storm Spirit', 'วิญญาณพายุ', 'lightning', 'caster', ['#6a8af0', '#24307a', '#fff060'], 5, { spark: 0.4, feather: 0.2 }, { lightning: 80, ice: -30 }, ['ice']],
  ['aether_archer', 'bone_archer', 'Aether Archer', 'พลธนูอีเธอร์', 'light', 'ranged', ['#d8e8ff', '#5a7aa8', '#ffd860'], 5, { feather: 0.3, essence: 0.2 }, { light: 50 }, ['dark']],
  ['sky_colossus', 'flame_brute', 'Sky Colossus', 'ยักษ์เมฆา', 'light', 'tank', ['#c0d0f0', '#5a6a98', '#fff0a0'], 5, { feather: 0.25, essence: 0.3, sinshard: 0.04 }, { light: 40, lightning: 40 }, ['dark'], { hpm: 1.3, spdm: 0.8 }],
  ['frost_revenant', 'bone_knight', 'Frost Revenant', 'ผู้กลับจากน้ำแข็ง', 'ice', 'tank', ['#a0c0e8', '#3a5a88', '#e0ffff'], 5, { frost: 0.4, bone: 0.2, sinshard: 0.04 }, { ice: 80, fire: -40 }, ['fire']],
  ['obsidian_knight', 'bone_knight', 'Obsidian Knight', 'อัศวินออบซิเดียน', 'fire', 'tank', ['#2a2432', '#0a0610', '#ff5a20'], 5, { ember: 0.4, ore: 0.3, sinshard: 0.04 }, { fire: 60, phys: 20 }, ['ice'], { defm: 1.3 }],
  ['forge_automaton', 'flame_brute', 'Forge Automaton', 'หุ่นเตาหลอม', 'fire', 'tank', ['#7a5a4a', '#3a2a22', '#ffb040'], 5, { cog: 0.4, ember: 0.3 }, { fire: 60, lightning: -20 }, ['lightning'], { hpm: 1.2 }],
  /* tier 6 : Lv 24-30 */
  ['void_wraith', 'frost_wraith', 'Void Wraith', 'วิญญาณว่างเปล่า', 'dark', 'caster', ['#5a2a8a', '#1a0a2a', '#e060ff'], 6, { voidcore: 0.3, essence: 0.3 }, { dark: 80, light: -50 }, ['light'], { hpm: 1.1 }],
  ['void_stalker', 'cinder_hound', 'Void Stalker', 'ผู้ล่าแห่งความว่าง', 'dark', 'assassin', ['#3a2a5a', '#0e0818', '#c040ff'], 6, { voidcore: 0.3, hide: 0.2 }, { dark: 60 }, ['light'], { spdm: 1.15 }],
  ['rift_knight', 'bone_knight', 'Rift Knight', 'อัศวินรอยแยก', 'dark', 'tank', ['#4a3a6a', '#160e28', '#ff60e0'], 6, { voidcore: 0.35, ore: 0.2, sinshard: 0.05 }, { dark: 60, light: -30 }, ['light'], { defm: 1.3 }],
  ['abyss_prophet', 'dark_cultist', 'Abyssal Prophet', 'ศาสดาห้วงลึก', 'dark', 'support', ['#2a1a4a', '#0a0618', '#ff4080'], 6, { voidcore: 0.3, essence: 0.3 }, { dark: 80, light: -50 }, ['light']],
  ['void_spawn', 'venom_spider', 'Void Spawn', 'ลูกหลานแห่งความว่าง', 'dark', 'ranged', ['#4a2a6a', '#14081e', '#ff60ff'], 6, { voidcore: 0.35 }, { dark: 60 }, ['light']],
  ['chaos_colossus', 'flame_brute', 'Chaos Colossus', 'ยักษ์แห่งความโกลาหล', 'dark', 'tank', ['#3a2a52', '#120a1e', '#ff40a0'], 6, { voidcore: 0.4, sinshard: 0.06 }, { dark: 70, light: -40 }, ['light'], { hpm: 1.35, spdm: 0.8 }]
];
for (const [id, base, en, th, ele, ar, pal, tier, mats, res, weak, x0] of E) {
  const b = D.ENEMIES[base], x = x0 || {};
  const k = 1 + 0.07 * (tier - 1), size = x.size || b.size;
  D.ENEMIES[id] = { name: L(en, th), ar: ar || b.ar, hp: Math.round(b.hp * k * (x.hpm || 1)), atk: Math.round(b.atk * k * (x.atkm || 1) * 10) / 10, def: Math.round(b.def * k * (x.defm || 1) * 10) / 10, spd: Math.round(b.spd * (x.spdm || 1)),
    xp: Math.round(b.xp * (1 + 0.1 * (tier - 1))), gold: b.gold.slice(), ele, shape: SHAPE[base], base, pal, size, mats, res: res || {}, weak: weak && weak.length ? weak : undefined, tier };
}
D.ENEMIES2_LIST = E.map(e => e[0]);
})();
