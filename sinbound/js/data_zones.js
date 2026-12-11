/* SINBOUND data_zones: the world graph. Loaded after data.js / data_enemies2.js.
   Every explorable map sits on an (gx,gy) grid cell around the town (0,0); links are derived from ZONE_EDGES so they are always
   bidirectional (A.east <-> B.west etc.). Instances (dungeon / world / arena) are entered through walk-in stone gates (`inst`). */
(function () {
'use strict';
const D = window.SB.DATA = window.SB.DATA || {};
const L = (en, th) => ({ en, th });
const Z = D.ZONES;

/* existing ids stay as they are; give them the new fields */
Object.assign(Z.town, { w: 104, h: 84, gen: 'town', grid: [0, 0], lv: [1, 30], desc: L('A fortress town: castle to the north, plaza in the middle, roads out to every corner of the world.', 'เมืองปราการ: ปราสาทอยู่ทางเหนือ ลานกลางเมือง และถนนสู่ทุกมุมของโลก') });

const SIZE = { open: [112, 80], blobs: [100, 76], forest: [104, 84], river: [112, 76], islands: [104, 80], rooms: [96, 72], cavern: [96, 76], canyon: [120, 72], dunes: [112, 80], graves: [100, 76], mansion: [96, 80], factory: [100, 76], lava: [108, 80], sky: [104, 80], temple: [96, 76], ridge: [112, 90] };
/* id, grid, gen, theme, lv, en, th, mons, hazard, mini [mon,mod], extra */
const F = [
  ['meadow', [-1, 0], 'open', 'meadow', [1, 3], 'Greenfold Meadow', 'ทุ่งหญ้าเขียวขจี', ['meadow_boar', 'thorn_sprite', 'giant_hornet', 'scarecrow'], 'pond', ['meadow_boar', 'armored']],
  ['plains', [1, 0], 'blobs', 'ash', [1, 5], 'Ashen Plains', 'ทุ่งเถ้าถ่าน', ['ash_imp', 'bone_archer', 'cinder_hound', 'mire_ogre'], 'lava', ['ash_imp', 'explosive']],
  ['forest', [0, 1], 'forest', 'forest', [2, 5], 'Whisperwood', 'ป่ากระซิบ', ['forest_wolf', 'goblin_scout', 'bark_treant', 'giant_hornet', 'thorn_sprite'], 'pond', ['bark_treant', 'armored']],
  ['coast', [-2, 0], 'river', 'coast', [3, 6], 'Saltwind Coast', 'ชายฝั่งลมเค็ม', ['rock_crab', 'drowned_sailor', 'gale_gull', 'tide_wisp'], 'water', ['rock_crab', 'armored']],
  ['farm', [-1, 1], 'open', 'meadow', [4, 7], 'Harvest Fields', 'ทุ่งเก็บเกี่ยว', ['scarecrow', 'meadow_boar', 'goblin_scout', 'giant_hornet', 'forest_wolf'], 'pond', ['forest_wolf', 'swift'], { farm: 1 }],
  ['graveyard', [1, 1], 'graves', 'graveyard', [5, 8], 'Gravewind Cemetery', 'สุสานลมหอน', ['grave_ghoul', 'rotting_zombie', 'grave_wisp', 'bone_archer'], 'swamp', ['rotting_zombie', 'vampiric']],
  ['snowpass', [0, -1], 'ridge', 'snow', [5, 8], 'Frostfang Pass', 'ช่องเขาเขี้ยวน้ำแข็ง', ['frost_wolf', 'frost_imp', 'yeti', 'frost_wraith'], 'ice', ['yeti', 'shielded']],
  ['swamp', [-3, 0], 'islands', 'swamp', [6, 9], 'Murkmire Bog', 'บึงมืดมัว', ['mud_toad', 'bog_hag', 'leech_bat', 'venom_spider', 'mire_ogre'], 'swamp', ['bog_hag', 'vampiric']],
  ['mine', [0, 2], 'rooms', 'mine', [6, 9], 'Ironvein Mines', 'เหมืองเส้นเหล็ก', ['kobold_miner', 'rock_golem', 'ore_spider', 'goblin_bowman', 'leech_bat'], 'water', ['rock_golem', 'armored']],
  ['elderwood', [-1, -1], 'forest', 'autumn', [6, 9], 'Elderwood', 'ป่าเอลเดอร์', ['forest_wolf', 'bark_treant', 'thorn_witch', 'goblin_bowman', 'venom_spider'], 'swamp', ['thorn_witch', 'shielded']],
  ['ruins', [2, 0], 'blobs', 'ruin', [7, 10], 'Shattered Ruins', 'ซากปรักหักพัง', ['frost_wraith', 'bone_knight', 'spark_bat', 'dark_cultist', 'venom_spider'], 'swamp', ['bone_knight', 'armored'], { req: 5, ruin: 1 }],
  ['icecave', [0, -2], 'cavern', 'icecave', [8, 11], 'Glacier Hollow', 'ถ้ำธารน้ำแข็ง', ['frost_imp', 'ice_golem', 'rime_bat', 'frost_wraith', 'yeti'], 'ice', ['ice_golem', 'shielded']],
  ['marsh', [-2, 1], 'islands', 'bog', [8, 11], 'Blackwater Marsh', 'หนองน้ำดำ', ['mud_toad', 'bog_hag', 'leech_bat', 'mire_ogre', 'venom_spider'], 'swamp', ['mud_toad', 'explosive'], { dense: 1 }],
  ['jungle', [-4, 0], 'forest', 'jungle', [9, 12], 'Vinecrown Jungle', 'ป่าดิบเถาวัลย์', ['vine_serpent', 'jungle_panther', 'howler_ape', 'tribal_shaman'], 'water', ['jungle_panther', 'swift'], { river: 1 }],
  ['canyon', [2, 1], 'canyon', 'canyon', [9, 12], 'Redrock Canyon', 'หุบผาแดง', ['canyon_raider', 'dune_jackal', 'rock_golem', 'sand_scorpion', 'bone_archer'], 'lava', ['canyon_raider', 'explosive']],
  ['mine2', [0, 3], 'rooms', 'mine', [9, 12], 'Deepdelve', 'เหมืองลึกล้ำ', ['rock_golem', 'kobold_miner', 'ore_spider', 'crimson_bat', 'dark_cultist'], 'lava', ['ore_spider', 'armored'], { deep: 1 }],
  ['mansion', [-1, 2], 'mansion', 'mansion', [10, 13], 'Hollow Manor', 'คฤหาสน์กลวง', ['haunted_armor', 'poltergeist', 'crimson_bat', 'dark_cultist', 'rotting_zombie'], 'swamp', ['haunted_armor', 'vampiric']],
  ['clockwork', [1, 2], 'factory', 'clockwork', [10, 13], 'Cogwork Foundry', 'โรงหล่อเฟืองกล', ['clockwork_soldier', 'gear_spider', 'tesla_drone', 'kobold_miner', 'spark_bat'], 'lava', ['clockwork_soldier', 'shielded']],
  ['desert', [3, 0], 'dunes', 'desert', [10, 13], 'Scorched Dunes', 'ทะเลทรายแผดเผา', ['dune_jackal', 'sand_scorpion', 'cactus_golem', 'mummy_guard', 'dust_wisp'], 'sand', ['mummy_guard', 'armored']],
  ['snow2', [0, -3], 'blobs', 'snow', [11, 14], 'Whiteveil Highlands', 'ที่ราบสูงม่านขาว', ['yeti', 'frost_wolf', 'ice_golem', 'rime_bat', 'frost_wraith'], 'ice', ['yeti', 'vampiric'], { snowy: 1 }],
  ['sunken', [-3, 1], 'temple', 'sunken', [13, 16], 'Drowned Cathedral', 'มหาวิหารจมน้ำ', ['sunken_knight', 'abyss_siren', 'coral_brute', 'drowned_sailor', 'tide_wisp'], 'water', ['sunken_knight', 'shielded']],
  ['graveyard2', [-1, 3], 'graves', 'graveyard', [13, 16], 'Black Chapel Crypts', 'สุสานโบสถ์ดำ', ['crypt_priest', 'grave_ghoul', 'poltergeist', 'haunted_armor', 'rotting_zombie'], 'swamp', ['crypt_priest', 'vampiric'], { crypt: 1 }],
  ['clock2', [1, 3], 'factory', 'clockwork', [13, 16], 'Gearworks Depths', 'ห้วงลึกโรงเฟือง', ['clockwork_soldier', 'gear_spider', 'steam_golem', 'tesla_drone', 'forge_automaton'], 'lava', ['steam_golem', 'explosive'], { deep: 1 }],
  ['crystal', [1, -3], 'rooms', 'crystal', [14, 17], 'Prism Caverns', 'ถ้ำปริซึม', ['crystal_golem', 'prism_wraith', 'gem_weaver', 'crystal_archer', 'tesla_drone'], 'ice', ['crystal_golem', 'armored'], { cave: 1 }],
  ['volcano', [3, 1], 'lava', 'volcano', [14, 17], 'Emberfall Caldera', 'ปล่องไฟร่วงหล่น', ['flame_brute', 'ash_imp', 'magma_golem', 'salamander', 'lava_phantom', 'ember_archer'], 'lava', ['magma_golem', 'explosive']],
  ['jungle2', [-4, 1], 'forest', 'jungle', [14, 17], 'Temple of Vines', 'วิหารเถาวัลย์', ['vine_serpent', 'jungle_panther', 'howler_ape', 'tribal_shaman', 'thorn_witch'], 'swamp', ['tribal_shaman', 'shielded'], { ruin: 1 }],
  ['volcano2', [3, 2], 'lava', 'volcano', [17, 20], 'Magma Heart', 'หัวใจแมกมา', ['magma_golem', 'salamander', 'lava_phantom', 'ember_archer', 'obsidian_knight'], 'lava', ['obsidian_knight', 'armored'], { deep: 1 }],
  ['icecave2', [2, -3], 'cavern', 'icecave', [17, 20], 'Frozen Abyss', 'ห้วงน้ำแข็งเยือก', ['frost_revenant', 'ice_golem', 'rime_bat', 'gem_weaver', 'abyss_siren'], 'ice', ['frost_revenant', 'shielded'], { deep: 1 }],
  ['canyon2', [4, 1], 'canyon', 'canyon', [19, 22], 'Dragonbone Gorge', 'หุบผากระดูกมังกร', ['canyon_raider', 'sand_scorpion', 'obsidian_knight', 'sky_harpy', 'salamander'], 'lava', ['obsidian_knight', 'vampiric'], { bone: 1 }],
  ['sky', [3, -3], 'sky', 'sky', [20, 23], 'Cloudspire Terrace', 'ลานหอคอยเมฆา', ['sky_harpy', 'cloud_sentinel', 'storm_spirit', 'aether_archer', 'sky_colossus'], 'void', ['sky_colossus', 'armored']],
  ['void2', [4, 2], 'cavern', 'void', [21, 24], 'Shattered Rift', 'รอยแยกแตกสลาย', ['void_wraith', 'void_stalker', 'void_spawn', 'rift_knight', 'storm_spirit'], 'void', ['rift_knight', 'shielded']],
  ['volcano3', [3, 3], 'lava', 'volcano', [22, 25], 'Hellmouth', 'ปากนรก', ['forge_automaton', 'obsidian_knight', 'magma_golem', 'lava_phantom', 'salamander'], 'lava', ['forge_automaton', 'explosive'], { deep: 1 }],
  ['sky2', [4, -3], 'sky', 'sky', [23, 26], 'Aether Isles', 'เกาะอีเธอร์', ['sky_harpy', 'cloud_sentinel', 'storm_spirit', 'aether_archer', 'sky_colossus', 'void_wraith'], 'void', ['cloud_sentinel', 'vampiric']],
  ['void3', [4, 3], 'cavern', 'void', [26, 30], 'Abyssal Rift', 'รอยแยกห้วงลึก', ['void_wraith', 'void_stalker', 'rift_knight', 'abyss_prophet', 'void_spawn', 'chaos_colossus'], 'void', ['chaos_colossus', 'armored'], { deep: 1 }],
  ['void', [4, -2], 'cavern', 'void', [26, 29], 'Rift of Nothing', 'รอยแยกแห่งความว่างเปล่า', ['void_wraith', 'void_stalker', 'rift_knight', 'abyss_prophet', 'void_spawn'], 'void', ['abyss_prophet', 'vampiric']],
  ['voidend', [4, -1], 'cavern', 'void', [28, 30], 'Edge of Oblivion', 'ขอบแห่งการลืมเลือน', ['void_wraith', 'void_stalker', 'rift_knight', 'abyss_prophet', 'chaos_colossus', 'void_spawn'], 'void', ['chaos_colossus', 'explosive'], { deep: 1 }]
];
D.ZONE_ORDER = [];
for (const [id, grid, gen, theme, lv, en, th, mons, hazard, mini, x0] of F) {
  const x = x0 || {}; const sz = x.size || SIZE[gen] || [100, 76];
  const old = Z[id] || {};
  Z[id] = Object.assign(old, { name: L(en, th), kind: 'field', gen, grid, w: sz[0], h: sz[1], theme, lv, mons, count: Math.round(sz[0] * sz[1] / 190), hazard, mini: { mon: mini[0], mod: mini[1] }, req: x.req != null ? x.req : (lv[0] >= 8 ? lv[0] - 3 : lv[0] >= 5 ? lv[0] - 3 : 1), opt: x });
}
/* walk-in graph (undirected). sides are derived from grid positions, so every link has a matching opposite gate. */
const EDGES = [
  ['town', 'meadow'], ['town', 'plains'], ['town', 'forest'], ['town', 'snowpass'],
  ['meadow', 'coast'], ['meadow', 'farm'], ['plains', 'ruins'], ['plains', 'graveyard'],
  ['forest', 'farm'], ['forest', 'graveyard'], ['forest', 'mine'], ['coast', 'swamp'], ['coast', 'marsh'], ['farm', 'marsh'], ['farm', 'mansion'],
  ['graveyard', 'canyon'], ['ruins', 'desert'], ['ruins', 'canyon'], ['swamp', 'jungle'], ['marsh', 'sunken'], ['jungle', 'jungle2'], ['sunken', 'jungle2'],
  ['mine', 'clockwork'], ['mine', 'mansion'], ['mine', 'mine2'], ['mansion', 'graveyard2'], ['mine2', 'graveyard2'], ['mine2', 'clock2'], ['clockwork', 'clock2'],
  ['desert', 'volcano'], ['canyon', 'volcano'], ['volcano', 'canyon2'], ['volcano', 'volcano2'], ['volcano2', 'void2'], ['volcano2', 'volcano3'],
  ['canyon2', 'void2'], ['void2', 'void3'], ['volcano3', 'void3'],
  ['snowpass', 'elderwood'], ['snowpass', 'icecave'], ['icecave', 'snow2'], ['snow2', 'crystal'], ['crystal', 'icecave2'], ['icecave2', 'sky'], ['sky', 'sky2'], ['sky2', 'void'], ['void', 'voidend']
];
D.ZONE_EDGES = EDGES;
const SIDE = { '-1,0': ['w', 'e'], '1,0': ['e', 'w'], '0,-1': ['n', 's'], '0,1': ['s', 'n'] };
for (const id in Z) if (Z[id].grid) Z[id].links = [];
for (const [a, b] of EDGES) {
  const A = Z[a], B = Z[b], dx = B.grid[0] - A.grid[0], dy = B.grid[1] - A.grid[1], s = SIDE[dx + ',' + dy];
  if (!s) throw new Error('zone edge not grid-adjacent: ' + a + '-' + b);
  A.links.push({ to: b, side: s[0] }); B.links.push({ to: a, side: s[1] });
}
/* instance gates: stone gates standing on specific maps. k: dungeon | world | arena | trial */
const G = {
  town: [{ k: 'arena' }],
  canyon: [{ k: 'dungeon' }], volcano: [{ k: 'dungeon' }],
  graveyard2: [{ k: 'trial', boss: 'lust_siren' }], jungle2: [{ k: 'trial', boss: 'envy_mirage' }], sunken: [{ k: 'trial', boss: 'gluttony_maw' }],
  crystal: [{ k: 'trial', boss: 'greed_hoarder' }], icecave2: [{ k: 'trial', boss: 'sloth_wyrm' }], sky: [{ k: 'world' }]
};
for (const id in G) Z[id].inst = G[id];
D.ZONE_ORDER = Object.keys(Z).filter(id => Z[id].kind === 'field').sort((a, b) => Z[a].lv[0] - Z[b].lv[0] || Z[a].lv[1] - Z[b].lv[1] || (a < b ? -1 : 1));
D.ZONE_ORDER.unshift('town');
/* instance maps know where they were entered from (set at runtime); give them a nominal level band for UIs */
Z.dungeon.lv = Z.dungeon.lv || [10, 30]; Z.world.lv = Z.world.lv || [18, 30];
/* roomier boss arenas so 60-95px bosses with 24-36px telegraphs can be dodged */
Z.world.w = 52; Z.world.h = 34; Z.arena.w = 36; Z.arena.h = 24;
/* graceful fallback while a theme has no tileset: nearest of the original six */
D.THEME_FALLBACK = { forest: 'ruin', snow: 'ruin', desert: 'town', swamp: 'ruin', coast: 'town', volcano: 'ash', crystal: 'lair', graveyard: 'ruin', meadow: 'town', canyon: 'ash', jungle: 'ruin', icecave: 'ruin', mine: 'keep', mansion: 'keep', sunken: 'ruin', void: 'keep', sky: 'lair', clockwork: 'keep', mushroom: 'ruin', autumn: 'town', sandruin: 'town', bog: 'ruin' };
/* accent colours for minimap / world map (per theme) */
D.THEME_INFO = {
  town: { f: '#6a5a44', w: '#2a241f', hz: '#4a8ac0', ac: '#e0b050' }, ash: { f: '#4a3a32', w: '#1d1614', hz: '#e0501a', ac: '#e06030' }, ruin: { f: '#3a4254', w: '#14171f', hz: '#4a9a4a', ac: '#8a9ac0' },
  keep: { f: '#4a2a2a', w: '#150a0a', hz: '#e0501a', ac: '#c04040' }, lair: { f: '#4a4632', w: '#1b1a12', hz: '#e8c030', ac: '#e0c050' }, arena: { f: '#4a4034', w: '#201b16', hz: '#cc3333', ac: '#c04060' },
  forest: { f: '#2f5a2c', w: '#14301a', hz: '#3a78a8', ac: '#5ab04a' }, snow: { f: '#cfd8e4', w: '#6a7a92', hz: '#7ac0e8', ac: '#bfe0ff' }, desert: { f: '#d0b070', w: '#8a6a3a', hz: '#a07a40', ac: '#e8c060' },
  swamp: { f: '#3a4a2a', w: '#1a2412', hz: '#5a7a2a', ac: '#8aa840' }, coast: { f: '#d8c898', w: '#6a7a6a', hz: '#3a8ac8', ac: '#6ac0e8' }, volcano: { f: '#3a2a28', w: '#180e0c', hz: '#ff5a10', ac: '#ff7a30' },
  crystal: { f: '#3a2a5a', w: '#160e2a', hz: '#8a5ae0', ac: '#c090ff' }, graveyard: { f: '#3a3a44', w: '#16161c', hz: '#4a6a4a', ac: '#9ab09a' }, meadow: { f: '#5a8a3a', w: '#2a4a20', hz: '#3a8ac8', ac: '#9ad04a' },
  canyon: { f: '#a05a3a', w: '#5a2e1c', hz: '#e0501a', ac: '#e08050' }, jungle: { f: '#2a6a34', w: '#0e3018', hz: '#3a8aa0', ac: '#4ad060' }, icecave: { f: '#a8c8e8', w: '#3a5a80', hz: '#5aa0e0', ac: '#9ad8ff' },
  mine: { f: '#5a5048', w: '#221e1a', hz: '#3a6a98', ac: '#c0a060' }, mansion: { f: '#4a3a4a', w: '#1a1018', hz: '#7a3a5a', ac: '#c06090' }, sunken: { f: '#2a5a6a', w: '#0e2a34', hz: '#2a7ab0', ac: '#40c0c0' },
  void: { f: '#2a1a3a', w: '#0a0612', hz: '#a030e0', ac: '#c060ff' }, sky: { f: '#c8d8f0', w: '#7a8ab0', hz: '#8a9ad0', ac: '#fff0a0' }, clockwork: { f: '#6a5a40', w: '#2a2216', hz: '#a05a20', ac: '#d0a050' }
};
/* extra quests for the new maps (old ids untouched) */
const Q = D.QUESTS;
const kq = (id, en, th, zone, n, gold, xp, extra) => { Q[id] = Object.assign({ name: L(en, th), desc: L('Hunt ' + n + ' monsters in ' + Z[zone].name.en + '.', 'ล่ามอนสเตอร์ ' + n + ' ตัวที่' + Z[zone].name.th), obj: { type: 'kill', zone, n }, rew: { gold, xp } }, extra || {}); };
kq('k_meadow', 'Meadow Patrol', 'ลาดตระเวนทุ่งหญ้า', 'meadow', 12, 60, 50);
kq('k_forest', 'Whisperwood Wolves', 'หมาป่าแห่งป่ากระซิบ', 'forest', 15, 90, 110);
kq('k_coast', 'Salt and Scales', 'เกลือและเกล็ด', 'coast', 15, 120, 170, { rew: { gold: 120, xp: 170, cons: { hp_m: 2 } } });
kq('k_snow', 'Frostfang Hunt', 'ล่าเขี้ยวน้ำแข็ง', 'snowpass', 18, 160, 260);
kq('k_swamp', 'Bog Cleanup', 'กวาดล้างบึง', 'swamp', 18, 200, 330, { rew: { gold: 200, xp: 330, mats: { venom: 3 } } });
kq('k_mine', 'Mine Safety', 'ความปลอดภัยในเหมือง', 'mine', 18, 220, 380);
kq('k_desert', 'Dune Dwellers', 'ผู้อาศัยในเนินทราย', 'desert', 20, 320, 620);
kq('k_volcano', 'Caldera Cull', 'กวาดล้างปล่องไฟ', 'volcano', 22, 480, 1100, { rew: { gold: 480, xp: 1100, mats: { ember: 4 } } });
kq('k_sky', 'Storm Above', 'พายุเหนือฟ้า', 'sky', 25, 800, 2200, { rew: { gold: 800, xp: 2200, mats: { sinshard: 2 } } });
kq('k_void', 'Into Nothing', 'สู่ความว่างเปล่า', 'void', 25, 1200, 3500, { rew: { gold: 1200, xp: 3500, mats: { sinshard: 3 } } });
/* which levels a monster appears at (guild bounties, codex) */
D.ENEMY_LV = {};
for (const id of D.ZONE_ORDER) { const z = Z[id]; if (z.mons) for (const m of z.mons) { const r = D.ENEMY_LV[m] = D.ENEMY_LV[m] || [99, 0]; r[0] = Math.min(r[0], z.lv[0]); r[1] = Math.max(r[1], z.lv[1]); } }
})();
