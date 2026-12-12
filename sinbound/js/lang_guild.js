/* SINBOUND lang_guild: strings for the player-guild system (guilds are simulated: members are BOTs). EN + TH. */
(function () {
'use strict';
const SB = window.SB; if (!SB) return;
const S = SB.STR = SB.STR || {};
Object.assign(S, {
  gd_title: ['Guild', 'กิลด์'], gd_btn: ['Guild [{k}]', 'กิลด์ [{k}]'], k_guild: ['Guild panel', 'หน้ากิลด์'],
  gd_note: ['Guilds are simulated: every other member is a BOT. No server, no real players.', 'กิลด์เป็นระบบจำลอง สมาชิกอื่นทั้งหมดเป็นบอท ไม่มีเซิร์ฟเวอร์และไม่มีผู้เล่นจริง'],
  gd_hall: ['Open Guild panel', 'เปิดหน้ากิลด์'], gd_hall_tab: ['Guild Hall (bounties)', 'สมาคม (ล่าค่าหัว)'],
  gd_t_home: ['My guild', 'กิลด์ของฉัน'], gd_t_members: ['Members', 'สมาชิก'], gd_t_chat: ['Chat', 'แชท'], gd_t_war: ['War', 'สงคราม'], gd_t_rank: ['Ranking', 'อันดับ'], gd_t_find: ['Find a guild', 'หากิลด์'], gd_t_create: ['Create', 'สร้างกิลด์'],
  gd_none: ['You are not in a guild yet. Join one or create your own.', 'คุณยังไม่มีกิลด์ เข้าร่วมกิลด์หรือสร้างของตัวเอง'],
  gd_lv: ['Guild Lv', 'เลเวลกิลด์'], gd_exp: ['EXP', 'EXP'], gd_members: ['Members', 'สมาชิก'], gd_power: ['Power', 'พลัง'], gd_points: ['War points', 'แต้มสงคราม'], gd_wl: ['War W-L', 'สงคราม ชนะ-แพ้'],
  gd_master: ['Master', 'หัวหน้า'], gd_officer: ['Officer', 'รองหัวหน้า'], gd_member: ['Member', 'สมาชิก'], gd_motto: ['Motto', 'คำขวัญ'], gd_minlv: ['Min level', 'เลเวลขั้นต่ำ'], gd_open: ['Open to join', 'เปิดรับสมาชิก'], gd_closed: ['Closed', 'ปิดรับ'],
  gd_perks: ['Guild perks (applied to you)', 'สิทธิพิเศษกิลด์ (ใช้กับคุณ)'], gd_perk_line: ['+{x}% EXP · +{g}% gold · +{d}% drop · +{a}% damage', 'EXP +{x}% · ทอง +{g}% · ดรอป +{d}% · ดาเมจ +{a}%'],
  gd_donate: ['Donate gold', 'บริจาคทอง'], gd_donate_note: ['20 gold = 1 guild EXP and 1 contribution point.', 'ทอง 20 = EXP กิลด์ 1 และแต้มสะสม 1'], gd_contrib: ['Contribution', 'แต้มสะสม'],
  gd_leave: ['Leave guild', 'ออกจากกิลด์'], gd_disband: ['Disband guild', 'ยุบกิลด์'], gd_confirm: ['Click again to confirm', 'กดอีกครั้งเพื่อยืนยัน'],
  gd_cost: ['Cost {g} gold · needs Lv {l}', 'ราคา {g} ทอง · ต้องเลเวล {l}'], gd_name: ['Guild name (3-16)', 'ชื่อกิลด์ (3-16 ตัว)'], gd_tag: ['Tag (2-4)', 'แท็ก (2-4 ตัว)'], gd_emblem: ['Emblem', 'ตราสัญลักษณ์'], gd_create_go: ['Create guild', 'สร้างกิลด์'],
  gd_join: ['Join', 'เข้าร่วม'], gd_full: ['Full', 'เต็ม'], gd_lvreq: ['Lv {n}+', 'เลเวล {n}+'], gd_search: ['Search guild…', 'ค้นหากิลด์…'], gd_only_open: ['Open only', 'เฉพาะที่เปิดรับ'],
  gd_promote: ['Promote', 'เลื่อนขั้น'], gd_demote: ['Demote', 'ลดขั้น'], gd_kick: ['Kick', 'ไล่ออก'], gd_transfer: ['Make master', 'ให้เป็นหัวหน้า'], gd_online: ['online', 'ออนไลน์'],
  gd_chat_ph: ['Say something to the guild…', 'พิมพ์คุยกับกิลด์…'], gd_send: ['Send', 'ส่ง'],
  gd_war_title: ['Guild war', 'สงครามกิลด์'], gd_war_note: ['Pick an enemy guild and a team size. Your side is you + your guild\'s BOT members; the enemy side is their members.', 'เลือกกิลด์ศัตรูและขนาดทีม ฝั่งคุณคือคุณ + บอทสมาชิกกิลด์ ฝั่งศัตรูคือสมาชิกของกิลด์นั้น'],
  gd_war_left: ['Wars today: {n}/{m}', 'สงครามวันนี้: {n}/{m}'], gd_war_start: ['Declare war', 'ประกาศสงคราม'], gd_war_need: ['Officers and the master can declare war.', 'หัวหน้าและรองหัวหน้าเท่านั้นที่ประกาศสงครามได้'], gd_war_few: ['Your guild needs at least 2 members for a war.', 'กิลด์ต้องมีสมาชิกอย่างน้อย 2 คนจึงจะทำสงครามได้'],
  gd_war_res: ['War points', 'แต้มสงคราม'], gd_war_pts: ['{p} points · guild EXP {x}', '{p} แต้ม · EXP กิลด์ {x}'],
  gd_rank_by: ['Sort', 'เรียง'], gd_by_pts: ['War points', 'แต้มสงคราม'], gd_by_lv: ['Guild Lv', 'เลเวลกิลด์'], gd_by_pow: ['Power', 'พลัง'],
  gd_feed: ['Guild news', 'ข่าวกิลด์'],
  gd_f_join: ['{a} joined the guild.', '{a} เข้าร่วมกิลด์'], gd_f_leave: ['{a} left the guild.', '{a} ออกจากกิลด์'], gd_f_kick: ['{a} was removed.', '{a} ถูกไล่ออก'], gd_f_promo: ['{a} was promoted to officer.', '{a} ได้เลื่อนเป็นรองหัวหน้า'], gd_f_demo: ['{a} is a regular member again.', '{a} กลับเป็นสมาชิกทั่วไป'], gd_f_master: ['{a} is the new guild master.', '{a} เป็นหัวหน้ากิลด์คนใหม่'],
  gd_f_lv: ['The guild reached level {n}!', 'กิลด์เลเวลอัปเป็น {n}!'], gd_f_win: ['Guild war: victory over [{b}]!', 'สงครามกิลด์: ชนะ [{b}]!'], gd_f_lose: ['Guild war: defeated by [{b}].', 'สงครามกิลด์: พ่ายแพ้ต่อ [{b}]'], gd_f_made: ['The guild was founded.', 'ก่อตั้งกิลด์'], gd_f_don: ['{a} donated {n} gold.', '{a} บริจาค {n} ทอง'],
  gd_e_gold: ['Not enough gold.', 'ทองไม่พอ'], gd_e_lv: ['Level too low.', 'เลเวลไม่ถึง'], gd_e_name: ['Invalid or taken guild name.', 'ชื่อกิลด์ไม่ถูกต้องหรือซ้ำ'], gd_e_tag: ['Invalid or taken tag.', 'แท็กไม่ถูกต้องหรือซ้ำ'], gd_e_full: ['That guild is full.', 'กิลด์นั้นเต็มแล้ว'], gd_e_closed: ['That guild is not recruiting.', 'กิลด์นั้นปิดรับสมาชิก'], gd_e_in: ['You are already in a guild.', 'คุณอยู่ในกิลด์แล้ว'],
  gd_ok_join: ['You joined [{t}] {n}.', 'คุณเข้าร่วม [{t}] {n}'], gd_ok_made: ['Guild [{t}] {n} created!', 'สร้างกิลด์ [{t}] {n} แล้ว!'], gd_ok_left: ['You left the guild.', 'คุณออกจากกิลด์แล้ว'],
  gd_war_win: ['Guild war won: {p} points', 'ชนะสงครามกิลด์: {p} แต้ม'], gd_war_loss: ['Guild war lost: {p} points', 'แพ้สงครามกิลด์: {p} แต้ม'], gd_war_dr: ['Guild war drawn', 'สงครามกิลด์เสมอ'],
  gd_chat_you: ['You', 'คุณ']
});
})();
