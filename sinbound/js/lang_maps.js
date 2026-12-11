/* lang_maps: strings for the world / zone / gate / world-map UI (owned by the MAPS agent) */
(function () {
  'use strict';
  const S = SB.STR = SB.STR || {};
  const add = o => { for (const k in o) if (!S[k]) S[k] = o[k]; };
  add({
    worldmap: ['World Map', 'แผนที่โลก'],
    gate: ['Stone Gate', 'ประตูหิน'],
    lv_req: ['Requires Lv {n}', 'ต้องเลเวล {n}'],
    k_map: ['World map', 'แผนที่โลก'],
    wm_here: ['You are here', 'คุณอยู่ที่นี่'],
    wm_theme: ['Terrain', 'ภูมิประเทศ'],
    wm_hazard: ['Hazard', 'อันตราย'],
    wm_mons: ['Monsters', 'มอนสเตอร์'],
    wm_elite: ['Elite', 'อีลีท'],
    wm_links: ['Roads', 'เส้นทาง'],
    wm_gates: ['Gates', 'ประตู'],
    wm_unknown: ['Not yet explored. Walk the roads to discover it.', 'ยังไม่เคยไป เดินตามถนนเพื่อค้นพบ'],
    wm_legend: ['Click an explored map for details. Travel by walking through the gates at the ends of the roads (orange diamond = dungeon gate). Town Portal scroll returns to town.', 'คลิกแผนที่ที่เคยไปเพื่อดูรายละเอียด เดินผ่านประตูปลายถนนเพื่อเดินทาง (สี่เหลี่ยมสีส้ม = ประตูดันเจี้ยน) ม้วนวาร์ปกลับเมืองได้'],
    sign_west: ['West Gate', 'ประตูตะวันตก'], sign_east: ['East Gate', 'ประตูตะวันออก'], sign_south: ['South Road', 'ถนนใต้'],
    sign_castle: ['Castle', 'ปราสาท']
  });
})();
