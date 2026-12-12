/* SINBOUND bots v2: strings. LOCAL SIMULATION, every bot is labelled BOT. */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.STR) return;
Object.assign(SB.STR, {
  b2_routine: ['Routine', 'กิจวัตร'], b2_goal: ['Goal', 'เป้าหมาย'], b2_tone: ['Style', 'นิสัยการพูด'], b2_where: ['Location', 'อยู่ที่'], b2_next: ['Next hours', 'ชั่วโมงถัดไป'], b2_sync: ['guild activity', 'กิจกรรมกิลด์'],
  b2_t_polite: ['polite', 'สุภาพ'], b2_t_casual: ['casual', 'สบายๆ'], b2_t_hype: ['hyper', 'ตื่นเต้นง่าย'], b2_t_dry: ['dry humour', 'ขำแห้ง'], b2_t_shy: ['shy', 'ขี้อาย'],
  b2_g_grind1: ['farming monsters in {zone}', 'ฟาร์มมอนสเตอร์ที่ {zone}'], b2_g_grind2: ['levelling up: Lv {lv} → {lv1}', 'เก็บเลเวล {lv} → {lv1}'], b2_g_grind3: ['farming {item} in {zone}', 'หา {item} ที่ {zone}'],
  b2_g_boss1: ['hunting {boss}', 'ล่า {boss}'], b2_g_boss2: ['preparing to fight {boss}', 'เตรียมสู้ {boss}'],
  b2_g_dungeon1: ['dungeon run ({boss})', 'ลงดันเจี้ยน ({boss})'], b2_g_dungeon2: ['clearing the dungeon for gear', 'เคลียร์ดันเจี้ยนหาของ'],
  b2_g_pvp1: ['climbing the PvP ladder (rating {r})', 'ไต่แรงค์ PvP (เรตติ้ง {r})'], b2_g_pvp2: ['practicing duels', 'ซ้อมดวล'],
  b2_g_social1: ['shopping in town', 'ช้อปปิ้งในเมือง'], b2_g_social2: ['chatting in town', 'คุยในเมือง'], b2_g_social3: ['waiting for a party', 'รอปาร์ตี้'],
});
})();
