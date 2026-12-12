/* SINBOUND lang_pvp: strings for the PvP arena (team battles with simulated bots). EN + TH. */
(function () {
'use strict';
const SB = window.SB; if (!SB) return;
const S = SB.STR = SB.STR || {};
Object.assign(S, {
  pv_title: ['PvP Arena', 'สนามประลอง PvP'],
  pv_note: ['Opponents and allies are simulated adventurers (BOT). No server, no real players.', 'คู่ต่อสู้และเพื่อนร่วมทีมเป็นนักผจญภัยจำลอง (BOT) ไม่มีเซิร์ฟเวอร์และไม่มีผู้เล่นจริง'],
  pv_tab_battle: ['Battle', 'ต่อสู้'], pv_tab_ladder: ['Ladder', 'อันดับ'], pv_tab_hist: ['History', 'ประวัติ'],
  pv_rating: ['Rating', 'เรตติ้ง'], pv_record: ['W-L-D', 'ชนะ-แพ้-เสมอ'], pv_streak: ['Streak', 'ชนะติด'], pv_best: ['Best', 'สูงสุด'], pv_rank: ['Rank', 'อันดับ'],
  pv_size: ['Team size', 'ขนาดทีม'], pv_skill: ['Opponent skill', 'ความเก่งของคู่ต่อสู้'], pv_mode: ['Mode', 'โหมด'], pv_map: ['Map', 'แมพ'], pv_random: ['Random', 'สุ่ม'],
  pv_m_elim: ['Elimination', 'ล้างทีม'], pv_m_tdm: ['Team Deathmatch', 'ทีมเดธแมตช์'],
  pv_m_elim_d: ['No respawn. The last team standing wins.', 'ไม่เกิดใหม่ ทีมที่รอดคนสุดท้ายชนะ'], pv_m_tdm_d: ['Respawn after a few seconds. First to the kill target wins.', 'เกิดใหม่ได้ ทีมที่ถึงเป้าหมายการสังหารก่อนชนะ'],
  pv_ranked: ['Ranked (changes your rating)', 'จัดอันดับ (เปลี่ยนเรตติ้ง)'], pv_unranked: ['Practice (no rating change)', 'ฝึกซ้อม (ไม่เปลี่ยนเรตติ้ง)'],
  pv_sk0: ['Rookie', 'มือใหม่'], pv_sk1: ['Skilled', 'ชำนาญ'], pv_sk2: ['Elite', 'ชั้นยอด'], pv_sk3: ['Legend', 'ตำนาน'],
  pv_vs: ['{n} v {n}', '{n} ปะทะ {n}'], pv_vs_d: ['You + {a} allied BOTs vs {n} enemy BOTs', 'คุณ + บอทพันธมิตร {a} ตัว สู้กับบอทศัตรู {n} ตัว'], pv_vs_solo: ['You vs 1 enemy BOT', 'คุณสู้กับบอทศัตรู 1 ตัว'],
  pv_start: ['Start battle', 'เริ่มการต่อสู้'], pv_classic: ['Classic duel vs training bot', 'ดวลแบบเดิมกับบอทฝึก'],
  pv_you: ['You', 'คุณ'], pv_ally: ['Allies', 'พันธมิตร'], pv_enemy: ['Enemies', 'ศัตรู'], pv_time: ['Time', 'เวลา'], pv_target: ['Target', 'เป้าหมาย'],
  pv_win: ['VICTORY', 'ชนะ!'], pv_lose: ['DEFEAT', 'พ่ายแพ้'], pv_draw: ['DRAW', 'เสมอ'],
  pv_rewards: ['Rewards', 'รางวัล'], pv_rate_chg: ['Rating', 'เรตติ้ง'], pv_leave: ['Leave arena', 'ออกจากสนาม'], pv_rematch: ['Rematch', 'แมตช์ใหม่'],
  pv_k: ['K', 'ฆ่า'], pv_d: ['D', 'ตาย'], pv_lv: ['Lv', 'เลเวล'], pv_elim_you: ['You are out — spectating', 'คุณตกรอบ — กำลังดู'], pv_respawn_in: ['Respawn in {n}s', 'เกิดใหม่ใน {n} วิ'],
  pv_fight: ['FIGHT!', 'สู้!'], pv_empty: ['No matches yet.', 'ยังไม่มีประวัติ'], pv_ladder_note: ['All ladder names except yours are simulated BOTs.', 'ชื่อทั้งหมดในอันดับ ยกเว้นของคุณ เป็นบอทจำลอง'],
  pv_t0: ['Bronze', 'บรอนซ์'], pv_t1: ['Silver', 'เงิน'], pv_t2: ['Gold', 'ทอง'], pv_t3: ['Platinum', 'แพลตินัม'], pv_t4: ['Diamond', 'เพชร'], pv_t5: ['Master', 'มาสเตอร์'], pv_t6: ['Legend', 'ตำนาน'],
  pv_timeout: ['Time is up', 'หมดเวลา'], pv_note_ai: ['Bot difficulty is tuned against the auto-battle AI, not against skilled human players.', 'ความยากของบอทปรับเทียบกับระบบออโต้ ไม่ใช่ผู้เล่นฝีมือสูงจริง']
});
})();
