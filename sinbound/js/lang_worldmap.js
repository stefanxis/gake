/* SINBOUND lang_worldmap: strings for the illustrated world map + level-tinted minimap */
(function () {
'use strict';
const S = window.SB.STR = window.SB.STR || {};
const A = {
  wm_title: ['World of Sinbound', 'โลกแห่งซินบาวด์'],
  wm_levels: ['Monster levels', 'เลเวลมอนสเตอร์'],
  wm_hint: ['Drag to pan · wheel to zoom · click a region for details. Travel is on foot: walk through the gates at the ends of the roads.', 'ลากเพื่อเลื่อน · ล้อเมาส์เพื่อซูม · คลิกที่ภูมิภาคเพื่อดูข้อมูล การเดินทางต้องเดินเท้าผ่านประตูปลายถนน'],
  wm_route: ['Route', 'เส้นทาง'],
  wm_route_none: ['No road leads there.', 'ไม่มีเส้นทางไปที่นั้น'],
  wm_route_steps: ['{n} maps to cross', 'ต้องผ่าน {n} แผนที่'],
  wm_track: ['Track this route', 'ติดตามเส้นทางนี้'],
  wm_untrack: ['Stop tracking', 'เลิกติดตาม'],
  wm_tracking: ['Tracking: {z}', 'กำลังติดตาม: {z}'],
  wm_next: ['Next gate: {z}', 'ประตูถัดไป: {z}'],
  wm_arrived: ['You have arrived: {z}', 'ถึงที่หมายแล้ว: {z}'],
  wm_zoom_in: ['Zoom in', 'ซูมเข้า'],
  wm_zoom_out: ['Zoom out', 'ซูมออก'],
  wm_zoom_fit: ['Fit', 'พอดีจอ'],
  wm_focus: ['Centre on me', 'มาที่ตัวเรา'],
  wm_zones: ['Regions', 'ภูมิภาค'],
  wm_visited: ['visited', 'เคยไป'],
  wm_unvisited: ['unexplored', 'ยังไม่สำรวจ'],
  wm_boss: ['Boss gate', 'ประตูบอส'],
  wm_dungeon: ['Dungeon gate', 'ประตูดันเจี้ยน'],
  wm_arena: ['Arena', 'สนามประลอง'],
  wm_levelspan: ['Lv {a}-{b}', 'เลเวล {a}-{b}'],
  wm_levelspan_short: ['Lv {a}-{b}', 'Lv {a}-{b}'],
  wm_yourlv: ['Your level', 'เลเวลของคุณ'],
  wm_here2: ['You are here', 'คุณอยู่ที่นี่'],
  wm_lock: ['Needs level {n}', 'ต้องการเลเวล {n}'],
  wm_centre_low: ['weakest at the centre, strongest at the edge', 'อ่อนสุดตรงกลาง แรงสุดที่ขอบแผนที่'],
  wm_compass: ['N', 'เหนือ'],
  mm_mode: ['Level map', 'แผนที่เลเวล'],
  mm_mode_tip: ['Tint the minimap by monster level (L)', 'ย้อมสีมินิแมพตามเลเวลมอนสเตอร์ (L)'],
  mm_safe: ['Safe zone', 'เขตปลอดภัย'],
  mm_lv: ['Lv {a}-{b}', 'Lv {a}-{b}'],
  mm_center: ['centre', 'กลาง'],
  mm_edge: ['edge', 'ขอบ'],
  mm_track: ['Tracked route', 'เส้นทางที่ติดตาม'],
  mm_bot: ['BOT', 'บอท']
};
for (const k in A) if (!S[k]) S[k] = A[k];
})();
