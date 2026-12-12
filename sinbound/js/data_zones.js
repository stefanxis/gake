/* SINBOUND data_zones: the world graph. Loaded after data.js / data_enemies2.js.
   Every explorable map sits on an (gx,gy) grid cell around the town (0,0); links are derived from ZONE_EDGES so they are always
   bidirectional (A.east <-> B.west etc.). Instances (dungeon / world / arena) are entered through walk-in stone gates (`inst`). */
(function () {
'use strict';
const D = window.SB.DATA = window.SB.DATA || {};
const L = (en, th) => ({ en, th });
const Z = D.ZONES;

/* existing ids stay as they are; give them the new fields */
Object.assign(Z.town, { w: 104, h: 84, gen: 'town', grid: [0, 0], lv: [1, 250], desc: L('A fortress town: castle to the north, plaza in the middle, roads out to every corner of the world.', 'เมืองปราการ: ปราสาทอยู่ทางเหนือ ลานกลางเมือง และถนนสู่ทุกมุมของโลก') });

const SIZE = { open: [112, 80], blobs: [100, 76], forest: [104, 84], river: [112, 76], islands: [104, 80], rooms: [96, 72], cavern: [96, 76], canyon: [120, 72], dunes: [112, 80], graves: [100, 76], mansion: [96, 80], factory: [100, 76], lava: [108, 80], sky: [104, 80], temple: [96, 76], ridge: [112, 90], rift: [100, 78], maw: [100, 80], colonnade: [104, 76], ledge: [100, 78], caldera: [108, 80], lattice: [108, 80] };
/* id, grid, gen, theme, lv, en, th, mons, hazard, mini [mon,mod], extra */
const F = [
  ['meadow', [-1, 0], 'open', 'meadow', [1, 5], 'Greenfold Meadow', 'ทุ่งหญ้าเขียวขจี', ['meadow_boar', 'thorn_sprite', 'giant_hornet', 'scarecrow'], 'pond', ['meadow_boar', 'armored']],
  ['plains', [1, 0], 'blobs', 'ash', [1, 7], 'Ashen Plains', 'ทุ่งเถ้าถ่าน', ['ash_imp', 'bone_archer', 'cinder_hound', 'mire_ogre'], 'lava', ['ash_imp', 'explosive']],
  ['forest', [0, 1], 'forest', 'forest', [2, 9], 'Whisperwood', 'ป่ากระซิบ', ['forest_wolf', 'goblin_scout', 'bark_treant', 'giant_hornet', 'thorn_sprite'], 'pond', ['bark_treant', 'armored']],
  ['coast', [-2, 0], 'river', 'coast', [3, 11], 'Saltwind Coast', 'ชายฝั่งลมเค็ม', ['rock_crab', 'drowned_sailor', 'gale_gull', 'tide_wisp'], 'water', ['rock_crab', 'armored']],
  ['farm', [-1, 1], 'open', 'meadow', [4, 12], 'Harvest Fields', 'ทุ่งเก็บเกี่ยว', ['scarecrow', 'meadow_boar', 'goblin_scout', 'giant_hornet', 'forest_wolf'], 'pond', ['forest_wolf', 'swift'], { farm: 1 }],
  ['graveyard', [1, 1], 'graves', 'graveyard', [5, 13], 'Gravewind Cemetery', 'สุสานลมหอน', ['grave_ghoul', 'rotting_zombie', 'grave_wisp', 'bone_archer'], 'swamp', ['rotting_zombie', 'vampiric']],
  ['snowpass', [0, -1], 'ridge', 'snow', [5, 13], 'Frostfang Pass', 'ช่องเขาเขี้ยวน้ำแข็ง', ['frost_wolf', 'frost_imp', 'yeti', 'frost_wraith'], 'ice', ['yeti', 'shielded']],
  ['swamp', [-3, 0], 'islands', 'swamp', [6, 15], 'Murkmire Bog', 'บึงมืดมัว', ['mud_toad', 'bog_hag', 'leech_bat', 'venom_spider', 'mire_ogre'], 'swamp', ['bog_hag', 'vampiric']],
  ['mine', [0, 2], 'rooms', 'mine', [6, 15], 'Ironvein Mines', 'เหมืองเส้นเหล็ก', ['kobold_miner', 'rock_golem', 'ore_spider', 'goblin_bowman', 'leech_bat'], 'water', ['rock_golem', 'armored']],
  ['elderwood', [-1, -1], 'forest', 'autumn', [6, 15], 'Elderwood', 'ป่าเอลเดอร์', ['forest_wolf', 'bark_treant', 'thorn_witch', 'goblin_bowman', 'venom_spider'], 'swamp', ['thorn_witch', 'shielded']],
  ['ruins', [2, 0], 'blobs', 'ruin', [8, 18], 'Shattered Ruins', 'ซากปรักหักพัง', ['frost_wraith', 'bone_knight', 'spark_bat', 'dark_cultist', 'venom_spider'], 'swamp', ['bone_knight', 'armored'], { req: 5, ruin: 1 }],
  ['icecave', [0, -2], 'cavern', 'icecave', [10, 26], 'Glacier Hollow', 'ถ้ำธารน้ำแข็ง', ['frost_imp', 'ice_golem', 'rime_bat', 'frost_wraith', 'yeti'], 'ice', ['ice_golem', 'shielded']],
  ['marsh', [-2, 1], 'islands', 'bog', [10, 26], 'Blackwater Marsh', 'หนองน้ำดำ', ['mud_toad', 'bog_hag', 'leech_bat', 'mire_ogre', 'venom_spider'], 'swamp', ['mud_toad', 'explosive'], { dense: 1 }],
  ['jungle', [-4, 0], 'forest', 'jungle', [12, 30], 'Vinecrown Jungle', 'ป่าดิบเถาวัลย์', ['vine_serpent', 'jungle_panther', 'howler_ape', 'tribal_shaman'], 'water', ['jungle_panther', 'swift'], { river: 1 }],
  ['canyon', [2, 1], 'canyon', 'canyon', [12, 30], 'Redrock Canyon', 'หุบผาแดง', ['canyon_raider', 'dune_jackal', 'rock_golem', 'sand_scorpion', 'bone_archer'], 'lava', ['canyon_raider', 'explosive']],
  ['mine2', [0, 3], 'rooms', 'mine', [14, 32], 'Deepdelve', 'เหมืองลึกล้ำ', ['rock_golem', 'kobold_miner', 'ore_spider', 'crimson_bat', 'dark_cultist'], 'lava', ['ore_spider', 'armored'], { deep: 1 }],
  ['mansion', [-1, 2], 'mansion', 'mansion', [16, 36], 'Hollow Manor', 'คฤหาสน์กลวง', ['haunted_armor', 'poltergeist', 'crimson_bat', 'dark_cultist', 'rotting_zombie'], 'swamp', ['haunted_armor', 'vampiric']],
  ['clockwork', [1, 2], 'factory', 'clockwork', [16, 36], 'Cogwork Foundry', 'โรงหล่อเฟืองกล', ['clockwork_soldier', 'gear_spider', 'tesla_drone', 'kobold_miner', 'spark_bat'], 'lava', ['clockwork_soldier', 'shielded']],
  ['desert', [3, 0], 'dunes', 'desert', [18, 38], 'Scorched Dunes', 'ทะเลทรายแผดเผา', ['dune_jackal', 'sand_scorpion', 'cactus_golem', 'mummy_guard', 'dust_wisp'], 'sand', ['mummy_guard', 'armored']],
  ['snow2', [0, -3], 'blobs', 'snow', [20, 40], 'Whiteveil Highlands', 'ที่ราบสูงม่านขาว', ['yeti', 'frost_wolf', 'ice_golem', 'rime_bat', 'frost_wraith'], 'ice', ['yeti', 'vampiric'], { snowy: 1 }],
  ['sunken', [-3, 1], 'temple', 'sunken', [30, 56], 'Drowned Cathedral', 'มหาวิหารจมน้ำ', ['sunken_knight', 'abyss_siren', 'coral_brute', 'drowned_sailor', 'tide_wisp'], 'water', ['sunken_knight', 'shielded']],
  ['graveyard2', [-1, 3], 'graves', 'graveyard', [32, 58], 'Black Chapel Crypts', 'สุสานโบสถ์ดำ', ['crypt_priest', 'grave_ghoul', 'poltergeist', 'haunted_armor', 'rotting_zombie'], 'swamp', ['crypt_priest', 'vampiric'], { crypt: 1 }],
  ['clock2', [1, 3], 'factory', 'clockwork', [34, 60], 'Gearworks Depths', 'ห้วงลึกโรงเฟือง', ['clockwork_soldier', 'gear_spider', 'steam_golem', 'tesla_drone', 'forge_automaton'], 'lava', ['steam_golem', 'explosive'], { deep: 1 }],
  ['crystal', [1, -3], 'rooms', 'crystal', [38, 66], 'Prism Caverns', 'ถ้ำปริซึม', ['crystal_golem', 'prism_wraith', 'gem_weaver', 'crystal_archer', 'tesla_drone'], 'ice', ['crystal_golem', 'armored'], { cave: 1 }],
  ['volcano', [3, 1], 'caldera', 'volcano', [40, 70], 'Emberfall Caldera', 'ปล่องไฟร่วงหล่น', ['flame_brute', 'ash_imp', 'magma_golem', 'salamander', 'lava_phantom', 'ember_archer'], 'lava', ['magma_golem', 'explosive']],
  ['jungle2', [-4, 1], 'forest', 'jungle', [44, 74], 'Temple of Vines', 'วิหารเถาวัลย์', ['vine_serpent', 'jungle_panther', 'howler_ape', 'tribal_shaman', 'thorn_witch'], 'swamp', ['tribal_shaman', 'shielded'], { ruin: 1 }],
  ['volcano2', [3, 2], 'lattice', 'volcano', [60, 92], 'Magma Heart', 'หัวใจแมกมา', ['magma_golem', 'salamander', 'lava_phantom', 'ember_archer', 'obsidian_knight'], 'lava', ['obsidian_knight', 'armored'], { deep: 1 }],
  ['icecave2', [2, -3], 'cavern', 'icecave', [66, 98], 'Frozen Abyss', 'ห้วงน้ำแข็งเยือก', ['frost_revenant', 'ice_golem', 'rime_bat', 'gem_weaver', 'abyss_siren'], 'ice', ['frost_revenant', 'shielded'], { deep: 1 }],
  ['canyon2', [4, 1], 'canyon', 'canyon', [74, 108], 'Dragonbone Gorge', 'หุบผากระดูกมังกร', ['canyon_raider', 'sand_scorpion', 'obsidian_knight', 'sky_harpy', 'salamander'], 'lava', ['obsidian_knight', 'vampiric'], { bone: 1 }],
  ['sky', [3, -3], 'sky', 'sky', [82, 116], 'Cloudspire Terrace', 'ลานหอคอยเมฆา', ['sky_harpy', 'cloud_sentinel', 'storm_spirit', 'aether_archer', 'sky_colossus'], 'void', ['sky_colossus', 'armored']],
  ['void2', [4, 2], 'rift', 'void', [90, 126], 'Shattered Rift', 'รอยแยกแตกสลาย', ['void_wraith', 'void_stalker', 'void_spawn', 'rift_knight', 'storm_spirit'], 'void', ['rift_knight', 'shielded']],
  ['volcano3', [3, 3], 'islands', 'volcano', [100, 138], 'Hellmouth', 'ปากนรก', ['forge_automaton', 'obsidian_knight', 'magma_golem', 'lava_phantom', 'salamander'], 'lava', ['forge_automaton', 'explosive'], { deep: 1 }],
  ['sky2', [4, -3], 'sky', 'sky', [110, 150], 'Aether Isles', 'เกาะอีเธอร์', ['sky_harpy', 'cloud_sentinel', 'storm_spirit', 'aether_archer', 'sky_colossus', 'void_wraith'], 'void', ['cloud_sentinel', 'vampiric']],
  ['void3', [4, 3], 'maw', 'void', [150, 205], 'Abyssal Rift', 'รอยแยกห้วงลึก', ['void_wraith', 'void_stalker', 'rift_knight', 'abyss_prophet', 'void_spawn', 'chaos_colossus'], 'void', ['chaos_colossus', 'armored'], { deep: 1 }],
  ['void', [4, -2], 'colonnade', 'void', [165, 220], 'Rift of Nothing', 'รอยแยกแห่งความว่างเปล่า', ['void_wraith', 'void_stalker', 'rift_knight', 'abyss_prophet', 'void_spawn'], 'void', ['abyss_prophet', 'vampiric']],
  ['voidend', [4, -1], 'ledge', 'void', [200, 250], 'Edge of Oblivion', 'ขอบแห่งการลืมเลือน', ['void_wraith', 'void_stalker', 'rift_knight', 'abyss_prophet', 'chaos_colossus', 'void_spawn'], 'void', ['chaos_colossus', 'explosive'], { deep: 1 }]
];
D.ZONE_ORDER = [];
for (const [id, grid, gen, theme, lv, en, th, mons, hazard, mini, x0] of F) {
  const x = x0 || {}; const sz = x.size || SIZE[gen] || [100, 76];
  const old = Z[id] || {};
  Z[id] = Object.assign(old, { name: L(en, th), kind: 'field', gen, grid, w: sz[0], h: sz[1], theme, lv, mons, count: Math.round(sz[0] * sz[1] / 190), hazard, mini: { mon: mini[0], mod: mini[1] }, req: x.req != null ? x.req : (lv[0] >= 8 ? lv[0] - 3 : lv[0] >= 5 ? lv[0] - 3 : 1), opt: x });
}
/* MAPQA: per-map look. tset = recoloured tileset id (tiles2.js T.variant); pal/deco/lm are read by world.js */
D.ZONE_LOOK = {
  void2: { tset: 'void_a', road: '#4a6ab0', bridge: ['#14264e', '#4a80d0'] }, void3: { tset: 'void_b', road: '#8a3458', bridge: ['#3a0c20', '#b03a5c'] },
  void: { tset: 'void_c', road: '#9a9aaa', bridge: ['#26262e', '#a8a8b8'] }, voidend: { tset: 'void_d', road: '#3a9078', bridge: ['#0a2a22', '#3aa888'] },
  mansion: { gardenTint: { sat: 0.5, lum: 0.62, tint: [28, 40, 52, 0.22] }, medK: 0.45, smallK: 0.5, rich: 1.8, decoSet: { small: ['mansion_book_stack'] } },
  sky2: { tset: 'sky_a', road: '#e0b878', bridge: ['#5a3a28', '#c8a068'] }, mine2: { tset: 'mine_a' }, icecave2: { tset: 'icecave_a' }, clock2: { tset: 'clockwork_a' }, canyon2: { tset: 'canyon_a' }, graveyard2: { tset: 'graveyard_a' }, jungle2: { tset: 'jungle_a' },
  volcano: {}, volcano2: { tset: 'volcano_a', road: '#4e526c', bridge: ['#22243a', '#70749a'] }, volcano3: { tset: 'volcano_b', dense: 1, road: '#7a3238', bridge: ['#5a5240', '#cfc6a6'] }
};
for (const id in D.ZONE_LOOK) Object.assign(Z[id].opt, D.ZONE_LOOK[id]);
/* landmarks: [key, dx, dy, bw, bh] (tile offsets from the vignette centre; bw>0 = blocking footprint bw x bh tiles) -- world.js stamps them off the roads */
const dp = (k, x, y) => [k, x, y], bp = (k, x, y, w, h) => [k, x, y, w || 1, h || 1];
const ring = (k, n, r, a0, ry) => { const o = []; for (let i = 0; i < n; i++) { const t = (a0 || 0) + i * Math.PI * 2 / n; o.push(bp(k, Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * (ry || r)))); } return o; };
const LM = {
  camp: (fire, tent, extra) => ({ r: 3, props: [bp(fire, 0, 0), bp(tent || 'tent', -3, -1, 2), dp('log_fallen', -2, 2), dp('log_fallen', 2, 1), bp('crate_stack', 2, -2), dp('sack_pile', 3, 1), dp('bones_pile', 0, 2)].concat(extra || []) }),
  ruin: (pil, mid, extra) => ({ r: 4, props: ring(pil, 4, 3, 0.785).concat([bp(mid || 'altar', 0, 0, 2), dp('rubble', -2, 2), dp('rubble', 2, -2), dp('bones_pile', 1, 3)], extra || []) }),
  stones: (st, mid) => ({ r: 4, props: ring(st, 7, 3.4, 0.3).concat([dp(mid || 'rune_circle', 0, 1), bp('obelisk', 0, -1)]) }),
  wreck: (hull, extra) => ({ r: 3, props: [bp(hull, -2, 0, 3), dp('bones_pile', 1, 2), bp('barrel_pair', 2, -1, 2), dp('rubble', -3, 2), bp('crate_stack', 3, 1)].concat(extra || []) })
};
const LOOK2 = {
  plains: { rich: 1.3, lm: [LM.camp('campfire', 'tent', [dp('scorch_decal', 3, -2)]), LM.ruin('pillar_broken', 'altar'), LM.stones('boulder'), { r: 3, props: [bp('canyon_wagon_broken', -1, 0, 3), dp('ribcage', 2, 2), dp('skull_pile', -3, 2), dp('scorch_decal', 0, 2), dp('bush_dry', 3, -1)] }] },
  meadow: { rich: 1.1, lm: [
    { r: 4, props: [bp('meadow_windmill', 0, 0, 3), bp('meadow_haystack', -4, 1, 2), bp('meadow_haystack', 4, 2, 2), dp('meadow_fence_wood', -2, 3), dp('meadow_fence_wood', 0, 3), dp('meadow_fence_wood', 2, 3), bp('town_well', -3, -2, 2), dp('meadow_flowerbed', 3, -2)] },
    { r: 3, props: ring('meadow_apple_tree', 5, 3, 0.2).concat([dp('meadow_flowerbed', 0, 0), bp('town_bench', 0, 1, 2), dp('meadow_beehive', 2, -1)]) },
    { r: 3, props: [bp('meadow_scarecrow', 0, 0), dp('meadow_wheat', -2, 1), dp('meadow_wheat', -1, 2), dp('meadow_wheat', 1, 2), dp('meadow_wheat', 2, 1), dp('meadow_sunflower', -3, 0), dp('meadow_sunflower', 3, 0), bp('meadow_haystack', 3, -2, 2)] }] },
  farm: { rich: 1.0, lm: [
    { r: 4, props: [bp('meadow_windmill', 0, 0, 3), bp('meadow_haystack', 4, 1, 2), bp('meadow_haystack', -4, 1, 2), bp('town_well', -3, 3, 2), bp('meadow_scarecrow', 3, 3), dp('meadow_fence_wood', -2, 3), dp('meadow_fence_wood', 0, 4)] },
    { r: 3, props: [bp('meadow_scarecrow', 0, 0), bp('meadow_scarecrow', 3, 1), dp('meadow_wheat', -2, 2), dp('meadow_wheat', 0, 2), dp('meadow_wheat', 2, 3), bp('wheelbarrow', -3, 0, 2), bp('hay_bale', -2, -2, 2)] }] },
  coast: { rich: 1.6, lm: [
    { r: 3, props: [bp('coast_lighthouse', 0, 0, 2), bp('coast_rock_sea', -3, 1, 2), bp('coast_rock_sea', 3, 1, 2), dp('coast_anchor', -2, 3), dp('coast_shell', 2, 3), dp('coast_starfish', 0, 3)] },
    LM.wreck('coast_boat', [bp('campfire', 0, 3), dp('coast_net_hang', 4, -1)]),
    { r: 3, props: ring('coast_palm', 5, 3, 0.4).concat([dp('coast_shell', 0, 0), dp('coast_starfish', 1, 1), bp('coast_crab_pot', 0, -1)]) },
    { r: 3, props: [bp('coast_boat', -2, 0, 3), bp('coast_crab_pot', 2, -1), bp('coast_crab_pot', 3, 1), dp('coast_crate_net', 0, 2), dp('coast_anchor', -3, 2)] }] },
  snowpass: { rich: 1.7, lm: [LM.camp('snow_campfire_snow', 'tent', [bp('snow_sled', 3, 3, 2)]), { r: 3, props: ring('snow_icespire', 5, 3, 0.3).concat([bp('snow_snowman', 0, 0), dp('snow_footprints', 1, 2), dp('snow_frostbush', -1, 2)]) }, { r: 3, props: [bp('snow_pine_big', -2, 0), bp('snow_pine_big', 2, 0), bp('snow_pine', 0, -2), dp('snow_drift', 0, 2), dp('snow_frostbush', -3, 2), dp('snow_boulder', 3, 2)] }] },
  snow2: { rich: 1.0, lm: [LM.camp('snow_campfire_snow', 'tent'), { r: 3, props: ring('snow_icespire', 5, 3, 0.1).concat([bp('snow_snowman', 0, 0), bp('snow_snowman', 1, 1)]) }] },
  desert: { rich: 1.3, lm: [
    { r: 4, props: ring('desert_palm', 5, 3.2, 0.5).concat([bp('desert_well_sand', 0, 0, 2), dp('desert_pots', 2, 1), dp('desert_dryshrub', -2, 2)]) },
    { r: 4, props: [bp('desert_tent_nomad', -3, 0, 3), bp('desert_tent_nomad', 3, 0, 3), bp('campfire', 0, 1), dp('desert_pots', -1, 3), dp('desert_skull_ox', 2, 3), dp('desert_tumbleweed', 4, 3)] },
    { r: 4, props: [bp('sandruin_sphinx', 0, 0, 3), bp('sandruin_pillar', -4, 0), bp('sandruin_pillar', 4, 0), dp('sandruin_glyph_slab', 0, 3), dp('sandruin_sand_pile', -3, 2)] }] },
  canyon: { rich: 1.4, lm: [
    { r: 3, props: [bp('canyon_teepee', -3, 0, 2), bp('canyon_teepee', 2, 0, 2), bp('canyon_campfire_dry', 0, 2), dp('canyon_bones_big', -2, 3), dp('canyon_cactus_small', 4, 2)] },
    { r: 3, props: [bp('canyon_wagon_broken', -1, 0, 3), dp('canyon_bones_big', 2, 2), dp('canyon_boulder_red', -3, 2), bp('barrel_pair', 3, 0, 2)] },
    { r: 3, props: ring('canyon_totem', 4, 3, 0.8).concat([dp('rune_circle', 0, 0), dp('canyon_cactus_small', 0, 3)]) }] },
  canyon2: { rich: 1.4, lm: [
    { r: 4, props: [bp('ribcage', -3, 0, 2), bp('ribcage', 0, 1, 2), bp('ribcage', 3, 0, 2), bp('skull_pile', -1, -2, 2), dp('canyon_bones_big', 2, 3), dp('canyon_bones_big', -3, 3), bp('canyon_totem', 0, -3)] },
    { r: 3, props: [bp('canyon_teepee', -2, 0, 2), bp('canyon_campfire_dry', 1, 2), bp('canyon_wagon_broken', 2, -1, 3), dp('canyon_bones_big', -2, 3)] },
    LM.stones('canyon_boulder_red', 'rune_circle')] },
  mine: { rich: 1.7, lm: [
    { r: 3, props: [bp('mine_minecart', -2, 0, 2), bp('mine_ore_pile', 1, 0, 2), bp('mine_tnt_crate', 3, 1), bp('mine_support', -3, -2), bp('mine_support', 3, -2), bp('mine_lantern', 0, 2), dp('mine_pickaxe', -1, 2), dp('mine_bucket', 2, 3)] },
    { r: 3, props: ring('mine_rock_ore_gold', 3, 2.6, 0.5).concat(ring('mine_rock_ore_blue', 3, 2.6, 2.6), [dp('mine_ore_pile', 0, 0)]) }] },
  mine2: { rich: 1.7, lm: [
    { r: 3, props: [bp('mine_minecart', -2, 0, 2), bp('mine_minecart', 2, 1, 2), bp('mine_tnt_crate', 0, -2), bp('mine_tnt_crate', 1, -2), bp('mine_support', -3, -2), bp('mine_support', 3, -2), dp('mine_rail_end', 0, 2), dp('mine_pickaxe', -3, 2)] },
    { r: 3, props: ring('mine_rock_ore_blue', 4, 2.6, 0.3).concat([bp('mine_lantern', 0, 0), dp('mine_ore_pile', 1, 2)]) }] },
  icecave: { rich: 1.5, lm: [{ r: 3, props: [bp('icecave_frozen_knight', -2, 0), bp('icecave_frozen_knight', 2, 1), bp('icecave_frozen_chest', 0, 1), bp('icecave_spire', 0, -2), dp('icecave_ice_shards', -2, 3), dp('icecave_frost_flower', 3, 2)] }, { r: 3, props: ring('icecave_crystal_glow', 4, 2.6, 0.7).concat([bp('icecave_ice_boulder', 0, 0, 2), dp('icecave_snow_pile', 0, 2)]) }] },
  icecave2: { rich: 1.5, lm: [{ r: 3, props: [bp('icecave_frozen_pillar', -3, 0), bp('icecave_frozen_pillar', 3, 0), bp('icecave_frozen_knight', 0, 0), bp('icecave_frost_brazier', -2, 2), bp('icecave_frost_brazier', 2, 2), dp('icecave_ice_shards', 0, 3)] }, { r: 3, props: ring('icecave_spire', 5, 3, 0.2).concat([bp('icecave_frozen_chest', 0, 0), dp('icecave_snow_pile', 1, 2)]) }] },
  clockwork: { rich: 1.5, lm: [{ r: 3, props: [bp('clockwork_cog_big', 0, 0, 2), bp('clockwork_boiler', -3, 0, 2), bp('clockwork_tesla', 3, 0), bp('clockwork_crate_brass', -1, 3), dp('clockwork_bolts', 2, 2), dp('clockwork_scrap', 0, 3)] }, { r: 3, props: [bp('clockwork_automaton', -2, 0), bp('clockwork_automaton', 2, 0), bp('clockwork_piston', 0, -2), bp('clockwork_pipe_steam', -3, 2), dp('clockwork_gear_small', 1, 2)] }] },
  clock2: { rich: 1.5, lm: [{ r: 3, props: [bp('clockwork_boiler', -3, 0, 2), bp('clockwork_boiler', 1, 0, 2), bp('clockwork_tesla', 0, 2), bp('clockwork_piston', 4, 0), dp('clockwork_scrap', -2, 3), dp('clockwork_bolts', 3, 3)] }, { r: 3, props: [bp('clockwork_cog_big', 0, 0, 2), bp('clockwork_automaton', -3, 1), bp('clockwork_automaton', 3, 1), bp('clockwork_pipe_steam', 0, -2), dp('clockwork_gear_small', 0, 3)] }] },
  crystal: { rich: 1.4, lm: [{ r: 3, props: ring('crystal_spire_violet', 4, 3, 0.8).concat([bp('crystal_orb_stand', 0, 0), dp('crystal_shards', 1, 2), dp('crystal_dust', -2, 2)]) }, { r: 3, props: [bp('crystal_crystal_tree', 0, 0, 2), bp('crystal_geode', -3, 1), bp('crystal_geode', 3, 1), dp('crystal_shards', 0, 3), bp('crystal_pillar_crystal', 0, -3)] }] },
  sunken: { rich: 1.6, lm: [{ r: 3, props: ring('sunken_column', 4, 3, 0.785).concat([bp('sunken_chest_sunken', 0, 0), dp('sunken_shell_big', 1, 2), dp('sunken_fish_bones', -2, 2)]) }, { r: 3, props: [bp('sunken_wreck_hull', -2, 0, 3), bp('sunken_coral_tree', 3, 0, 2), bp('sunken_anchor_rust', 0, 2), dp('sunken_shell_big', -3, 2)] }] },
  sky: { rich: 1.8, lm: [{ r: 3, props: ring('sky_column', 4, 3, 0.785).concat([bp('sky_orb_pedestal', 0, 0), dp('sky_puff', -2, 2), dp('sky_feather', 2, 2)]) }, { r: 3, props: [bp('sky_winged_statue', 0, 0, 2), bp('sky_fountain_small', -3, 1, 2), bp('sky_harp', 3, 1), dp('sky_feather', 0, 3), dp('sky_puff', 2, 3)] }] },
  sky2: { rich: 1.8, lm: [{ r: 3, props: ring('sky_column', 6, 3.2, 0.2).concat([bp('sky_halo_ring', 0, 0), dp('sky_feather', 1, 2)]) }, { r: 3, props: [bp('sky_winged_statue', 0, 0, 2), bp('sky_harp', -3, 1), bp('sky_cloud_bench', 3, 1, 2), dp('sky_puff', -2, 3), dp('sky_puff', 2, 3)] }] },
  swamp: { rich: 2.0, tight: 1, lm: [{ r: 2, props: [bp('swamp_hut_stilt', 0, 0, 2), dp('swamp_reeds', -2, 2), dp('swamp_skull_mud', 2, 2), dp('swamp_lilies', 0, 3)] }] },
  marsh: { rich: 2.0, tight: 1, lm: [{ r: 2, props: [bp('bog_cauldron', 0, 0), dp('bog_skeleton', -2, 2), dp('bog_mushrooms_bog', 2, 1), bp('bog_brambles', -3, -1, 2)] }] },
  jungle: { rich: 1.0, lm: [{ r: 3, props: ring('jungle_ruin_pillar', 4, 3, 0.785).concat([bp('jungle_idol', 0, 0), dp('jungle_leaf_big', 2, 2), dp('jungle_mushroom_jungle', -2, 2)]) }] },
  desert_: {},
  ruins: { rich: 1.1, lm: [LM.ruin('pillar_broken', 'altar')] },
  graveyard: { rich: 0.6 }, graveyard2: { rich: 0.6 },
  void2: { rich: 1.4, decoAdd: { med: ['void_a:void_floating_rock'] }, lm: [{ r: 3, props: ring('void_a:void_obelisk', 5, 3, 0.3).concat([dp('void_a:void_rune_void', 0, 0), dp('void_a:void_orb', 1, 2)]) }, { r: 3, props: [bp('void_a:void_floating_rock', -2, 0), bp('void_a:void_floating_rock', 2, 1), bp('void_a:void_eye', 0, -1), dp('void_a:void_stars', 0, 2), dp('void_a:void_stars', 3, 2)] }] },
  void3: { rich: 1.4, decoAdd: { med: ['void_b:void_eye'], open: ['void_b:void_eye'] }, lm: [{ r: 3, props: ring('void_b:void_totem', 6, 3.2, 0.2).concat([bp('void_b:void_eye', 0, 0), dp('blood_decal_a', 1, 2), dp('blood_decal_b', -2, 2)]) }, { r: 3, props: [bp('void_b:void_tendril', -3, 0), bp('void_b:void_tendril', 3, 0), bp('void_b:void_crystal_black', 0, -1), dp('skull_pile', 0, 2), dp('bones_pile', 2, 3)] }] },
  void: { rich: 1.1, decoAdd: { solid: ['void_c:void_obelisk'] }, lm: [{ r: 3, props: ring('void_c:void_obelisk', 4, 3, 0.785).concat([dp('void_c:void_rune_void', 0, 0), dp('void_c:void_stars', 0, 2)]) }, { r: 3, props: [bp('void_c:void_totem', -2, 0), bp('void_c:void_totem', 2, 0), bp('void_c:void_eye', 0, -2), dp('void_c:void_orb', 0, 2)] }] },
  voidend: { rich: 1.2, decoAdd: { open: ['void_d:void_floating_rock'], med: ['void_d:void_tendril'] }, lm: [{ r: 3, props: [bp('void_d:void_crystal_black', -2, 0), bp('void_d:void_crystal_black', 2, 0), bp('void_d:void_obelisk', 0, -1), dp('void_d:void_rune_void', 0, 2), dp('void_d:void_orb', 3, 2)] }, { r: 3, props: ring('void_d:void_tendril', 4, 3, 0.4).concat([bp('void_d:void_eye', 0, 0)]) }] },
  volcano: { rich: 1.0, lm: [{ r: 4, props: ring('volcano_basalt_spire', 6, 3.4, 0.2).concat([bp('volcano_fire_pit', 0, 0, 2), dp('volcano_bones_lava', 1, 3), dp('volcano_ember_ash', -2, 2)]) }, LM.camp('volcano_fire_pit', 'tent', [])] },
  volcano2: { rich: 1.0, decoAdd: { open: ['volcano_a:volcano_vent'], med: ['volcano_a:volcano_obsidian'] }, lm: [{ r: 3, props: [bp('volcano_a:volcano_obsidian', -2, 0), bp('volcano_a:volcano_obsidian', 2, 0), bp('volcano_a:volcano_vent', 0, 0), bp('volcano_a:volcano_chain_post', 0, -2), dp('volcano_a:volcano_glow_crack', 0, 2)] }, { r: 3, props: ring('volcano_a:volcano_basalt_spire', 5, 3, 0.4).concat([bp('volcano_a:volcano_fire_pit', 0, 0, 2)]) }] },
  volcano3: { rich: 2.0, tight: 1, decoAdd: { med: ['chains_hanging', 'cage', 'skull_pile', 'ribcage'], small: ['skull_pile', 'bones_pile', 'blood_decal_a'] }, lm: [{ r: 2, props: [bp('brazier', -2, 0), bp('brazier', 2, 0), bp('cage', 0, 0, 2), dp('skull_pile', 0, 2), dp('chains_hanging', -3, 1)] }, { r: 2, props: [bp('ribcage', -1, 0, 2), bp('volcano_b:volcano_chain_post', 2, 0), dp('skull_pile', -2, 2), dp('bones_pile', 1, 2)] }] }
};
delete LOOK2.desert_;
for (const id in LOOK2) if (Z[id]) Object.assign(Z[id].opt, LOOK2[id]);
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
/* pre-round-4b field bands, for the build bench / regression scripts: D.useLegacyLevels() restores them (and the old boss levels + requirements) */
D.LEGACY_ZONE_LV = { meadow: [1, 3], plains: [1, 5], forest: [2, 5], coast: [3, 6], farm: [4, 7], graveyard: [5, 8], snowpass: [5, 8], swamp: [6, 9], mine: [6, 9], elderwood: [6, 9], ruins: [7, 10], icecave: [8, 11], marsh: [8, 11], jungle: [9, 12], canyon: [9, 12], mine2: [9, 12], mansion: [10, 13], clockwork: [10, 13], desert: [10, 13], snow2: [11, 14], sunken: [13, 16], graveyard2: [13, 16], clock2: [13, 16], crystal: [14, 17], volcano: [14, 17], jungle2: [14, 17], volcano2: [17, 20], icecave2: [17, 20], canyon2: [19, 22], sky: [20, 23], void2: [21, 24], volcano3: [22, 25], sky2: [23, 26], void3: [26, 30], void: [26, 29], voidend: [28, 30] };
D.useLegacyLevels = () => { for (const id in D.LEGACY_ZONE_LV) { const z = Z[id]; if (!z) continue; if (!z._newLv) { z._newLv = z.lv; z._newReq = z.req; } z.lv = D.LEGACY_ZONE_LV[id].slice(); z.req = z.opt && z.opt.req != null ? z.opt.req : (z.lv[0] >= 5 ? z.lv[0] - 3 : 1); } for (const k in D.LEGACY_BOSS_LV) D.BOSSES[k].lv = D.LEGACY_BOSS_LV[k].slice(); };
D.ZONE_ORDER = Object.keys(Z).filter(id => Z[id].kind === 'field').sort((a, b) => Z[a].lv[0] - Z[b].lv[0] || Z[a].lv[1] - Z[b].lv[1] || (a < b ? -1 : 1));
D.ZONE_ORDER.unshift('town');
/* instance maps know where they were entered from (set at runtime); give them a nominal level band for UIs */
Z.dungeon.lv = [14, 90]; Z.world.lv = [20, 250]; /* instance bands = their boss levels over the three difficulties (round 4b); Normal tiers keep their old levels/requirements */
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
/* minimap colours of recoloured tilesets (ui.js miniPalette prefers these for maps with opt.tset) */
Object.assign(D.THEME_INFO, {
  void_a: { f: '#2a4a80', w: '#0a1226', hz: '#2a90e0', ac: '#60b0ff' }, void_b: { f: '#6a2a48', w: '#1a0610', hz: '#e03a60', ac: '#ff6a90' }, void_c: { f: '#6a6a78', w: '#16161c', hz: '#9a9aaa', ac: '#e0e0f0' }, void_d: { f: '#2a7a64', w: '#06201a', hz: '#30e0a0', ac: '#60ffc0' },
  volcano_a: { f: '#2a2c40', w: '#10111c', hz: '#ffc830', ac: '#ffe060' }, volcano_b: { f: '#4a2028', w: '#1a0a0e', hz: '#c01838', ac: '#ff3a58' },
  sky_a: { f: '#f0e0f0', w: '#a05a98', hz: '#c07ac0', ac: '#ffd0f0' }, mine_a: { f: '#3a4050', w: '#10131c', hz: '#2a8a6a', ac: '#80b0e0' }, icecave_a: { f: '#a8a8e8', w: '#4a3a98', hz: '#7a60e0', ac: '#c0b0ff' },
  clockwork_a: { f: '#5a5a30', w: '#22220e', hz: '#e0c020', ac: '#c8c040' }, canyon_a: { f: '#c8b898', w: '#6a5a48', hz: '#a08868', ac: '#e8d8b8' }, graveyard_a: { f: '#3a3a52', w: '#14141e', hz: '#6a5a8a', ac: '#a898c8' }, jungle_a: { f: '#5a6a30', w: '#1e2a10', hz: '#a8a030', ac: '#d0c040' }
});
/* trial bosses fight in rooms of their own theme (dungeon rooms use the crimson palace otherwise) */
D.TRIAL_THEME = { sloth_wyrm: 'icecave', tr_overseer: 'clockwork', tr_pharaoh: 'desert', tr_forge: 'volcano', tr_brood: 'void', tr_matriarch: 'icecave_a' };
/* extra quests for the new maps (old ids untouched) */
const Q = D.QUESTS;
const OLDLO = { meadow: 1, forest: 2, coast: 3, snowpass: 5, swamp: 6, mine: 6, desert: 10, volcano: 14, sky: 20, void: 26 }; /* band minimums before round 4b: quest rewards scale with how far the band moved */
const kq = (id, en, th, zone, n, gold, xp, extra) => { Q[id] = Object.assign({ name: L(en, th), desc: L('Hunt ' + n + ' monsters in ' + Z[zone].name.en + '.', 'ล่ามอนสเตอร์ ' + n + ' ตัวที่' + Z[zone].name.th), obj: { type: 'kill', zone, n }, rew: { gold, xp } }, extra || {});
  const k = Z[zone].lv[0], o = OLDLO[zone] || k; if (k > o) { const r = Q[id].rew; r.xp = Math.round(r.xp * D.expNeed(k) / D.expNeed(o)); r.gold = Math.round(r.gold * (1 + 0.15 * (k - 1)) / (1 + 0.15 * (o - 1))); } };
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
for (const id of D.ZONE_ORDER) { const z = Z[id]; if (z.mons) for (const m of z.mons) { const r = D.ENEMY_LV[m] = D.ENEMY_LV[m] || [1e9, 0]; r[0] = Math.min(r[0], z.lv[0]); r[1] = Math.max(r[1], z.lv[1]); } }
})();
