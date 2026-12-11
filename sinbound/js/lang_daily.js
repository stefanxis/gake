/* lang_daily: strings for the Daily panel (login calendar, daily quests, local ranking) [EN, TH] */
(function () {
'use strict';
const S = window.SB.STR = window.SB.STR || {};
const L = {
  daily_title: ['Daily', 'รายวัน'], daily_btn: ['Daily rewards, quests & ranking', 'รางวัลรายวัน เควสต์ และอันดับ'],
  k_daily: ['Daily panel', 'แผงรายวัน'],
  d_tab_login: ['Login rewards', 'รางวัลล็อกอิน'], d_tab_quests: ['Daily quests', 'เควสต์รายวัน'], d_tab_rank: ['Local ranking', 'อันดับในเครื่อง'],
  d_clock_note: ['Uses your device clock (local midnight resets). It cannot be verified by a server, so rewards are only granted while the clock looks sane.', 'ใช้นาฬิกาของเครื่องคุณ (รีเซ็ตเที่ยงคืนตามเวลาท้องถิ่น) ไม่มีเซิร์ฟเวอร์ตรวจสอบ จึงให้รางวัลเฉพาะเมื่อนาฬิกาดูปกติ'],
  d_now: ['Device time', 'เวลาเครื่อง'], d_streak: ['Streak', 'ล็อกอินต่อเนื่อง'], d_days: ['days', 'วัน'], d_cycle: ['Cycles done', 'จบรอบแล้ว'],
  d_day: ['Day {n}', 'วันที่ {n}'], d_today: ['TODAY', 'วันนี้'], d_got: ['Claimed', 'รับแล้ว'],
  d_claim: ['Claim day {n}', 'รับรางวัลวันที่ {n}'], d_claimed_today: ['Already claimed today. Next reward in {t}.', 'รับวันนี้แล้ว รางวัลถัดไปในอีก {t}'],
  d_claim_ok: ['Daily reward claimed: day {n}', 'รับรางวัลรายวัน: วันที่ {n}'], d_streak_reset: ['Streak was broken, starting again at day 1.', 'ล็อกอินขาดช่วง เริ่มวันที่ 1 ใหม่'],
  d_inv_full: ['Inventory too full to claim: free {n} slot(s) first.', 'กระเป๋าเต็มเกินไป: เว้นที่ว่าง {n} ช่องก่อน'],
  d_never: ['Not claimed yet', 'ยังไม่เคยรับ'], d_last_claim: ['Last claim', 'รับล่าสุด'], d_bonus: ['Streak bonus +{p}% gold', 'โบนัสต่อเนื่อง ทองเพิ่ม +{p}%'],
  d_back: ['Your device clock is behind the latest time this game has seen ({t}). Rewards are paused until the clock catches up.', 'นาฬิกาเครื่องย้อนหลังกว่าเวลาล่าสุดที่เกมเคยเห็น ({t}) จึงหยุดแจกรางวัลจนกว่าเวลาจะตามทัน'],
  d_jump: ['Your clock jumped forward by {n} days since the game last saw it ({t}). Rewards are paused until you confirm the date is correct.', 'นาฬิกาเดินหน้าข้ามไป {n} วันจากที่เกมเคยเห็น ({t}) จึงหยุดแจกรางวัลจนกว่าคุณจะยืนยันว่าวันที่ถูกต้อง'],
  d_confirm: ['My device date is correct', 'วันที่ของเครื่องถูกต้อง'], d_confirmed: ['Clock accepted.', 'ยอมรับนาฬิกาแล้ว'],
  d_claimbk: ['The last claim date is in the future: clock was moved back. Wait until that date.', 'วันที่รับล่าสุดอยู่ในอนาคต: นาฬิกาถูกย้อนกลับ รอจนถึงวันนั้น'],
  d_fake: ['TEST DATE ACTIVE (GM): clock safety is bypassed', 'วันที่ทดสอบ (GM): ข้ามการตรวจนาฬิกา'],
  d_r_gold: ['{n} gold', 'ทอง {n}'], d_r_big: ['Rare gear', 'อุปกรณ์หายาก'], d_r_gear: ['{r} gear', 'อุปกรณ์ {r}'],
  d_q_head: ['3 new quests every day. Progress counts only while this character plays.', 'เควสต์ใหม่ 3 อันทุกวัน นับความคืบหน้าเฉพาะตัวละครนี้'],
  d_q_left: ['New quests in {t}', 'เควสต์ใหม่ในอีก {t}'], d_q_claim: ['Claim', 'รับ'], d_q_done: ['Done', 'เสร็จแล้ว'],
  d_q_all: ['All three done: bonus chest', 'ครบทั้งสาม: หีบโบนัส'], d_q_allclaim: ['Open bonus chest', 'เปิดหีบโบนัส'], d_q_reward: ['Reward', 'รางวัล'],
  d_q_kill_type: ['Slay {n} {m}', 'สังหาร {m} {n} ตัว'], d_q_kill_any: ['Defeat {n} monsters anywhere', 'สังหารมอนสเตอร์ {n} ตัว'],
  d_q_kill_elite: ['Defeat {n} elite monsters', 'สังหารมอนสเตอร์อีลีท {n} ตัว'], d_q_kill_zone: ['Clear out {z}: defeat {n} monsters there', 'กวาดล้าง {z}: สังหารมอนสเตอร์ที่นั่น {n} ตัว'],
  d_q_skill: ['Use skills {n} times', 'ใช้สกิล {n} ครั้ง'], d_q_boss: ['Defeat a boss', 'ปราบบอส 1 ตัว'], d_q_visit: ['Visit {n} different maps', 'ไปเยือน {n} แผนที่ที่ต่างกัน'],
  d_q_gold: ['Earn {n} gold', 'หาทอง {n}'], d_q_potion: ['Use {n} consumables', 'ใช้ไอเทมสิ้นเปลือง {n} ชิ้น'],
  d_chest_got: ['Bonus chest opened!', 'เปิดหีบโบนัสแล้ว!'], d_q_claimed: ['Daily quest complete: {q}', 'เควสต์รายวันสำเร็จ: {q}'],
  d_q_ready: ['Daily quest ready: {q}', 'เควสต์รายวันพร้อมรับ: {q}'], d_q_new: ['New daily quests are available (Y)', 'มีเควสต์รายวันใหม่ (Y)'],
  d_rank_note: ['LOCAL ranking: only characters saved in this browser/device are listed. There is no server: nothing here is shared or verified, and GM or imported characters are excluded.', 'อันดับในเครื่อง: แสดงเฉพาะตัวละครที่บันทึกในเบราว์เซอร์/เครื่องนี้ ไม่มีเซิร์ฟเวอร์ ข้อมูลไม่ถูกแชร์หรือตรวจสอบ และตัวละคร GM/นำเข้าไม่นับ'],
  d_rk_level: ['Highest level', 'เลเวลสูงสุด'], d_rk_boss: ['Boss kills', 'ปราบบอส'], d_rk_fast: ['Fastest boss clear', 'ปราบบอสเร็วสุด'],
  d_rk_gold: ['Most gold', 'ทองมากสุด'], d_rk_deep: ['Deepest dungeon clear', 'ดันเจี้ยนลึกสุด'],
  d_rk_empty: ['No entries yet.', 'ยังไม่มีข้อมูล'], d_rk_you: ['you', 'คุณ'], d_rk_excl: ['{n} GM/imported character(s) not counted.', 'ไม่นับตัวละคร GM/นำเข้า {n} ตัว'],
  d_rk_name: ['Character', 'ตัวละคร'], d_rk_val: ['Record', 'สถิติ'], d_rk_pick: ['Boss', 'บอส'],
  d_rk_dungeons: ['{n} clears', 'ผ่าน {n} ครั้ง'], d_rk_none: ['none', 'ยังไม่ผ่าน'], d_rk_peak: ['peak {n}', 'สูงสุด {n}'], d_rk_challenge: ['challenge', 'ท้าทาย'],
  d_rk_bosskills: ['{n} boss kills', 'ปราบบอส {n}'], d_rk_loading: ['Loading characters...', 'กำลังโหลดตัวละคร...'],
  d_rw_open: ['Open the daily login calendar (Y)', 'เปิดปฏิทินล็อกอินรายวัน (Y)'],
  d_gm_hdr: ['Daily / ranking (test)', 'รายวัน / อันดับ (ทดสอบ)'], d_gm_reset: ['Reset daily (login + quests)', 'รีเซ็ตรายวัน (ล็อกอิน+เควสต์)'], d_gm_date: ['Fake date offset (days)', 'เลื่อนวันที่ปลอม (วัน)'],
  d_gm_plus: ['+1 day', '+1 วัน'], d_gm_minus: ['-1 day', '-1 วัน'], d_gm_real: ['Real clock', 'เวลาจริง'], d_gm_done: ['Daily state reset', 'รีเซ็ตรายวันแล้ว'], d_gm_open: ['Open panel', 'เปิดแผง'],
  d_gm_complete: ['Complete all daily quests', 'ทำเควสต์รายวันทั้งหมดสำเร็จ'], d_gm_off: ['offset {n}d', 'เลื่อน {n} วัน']
};
for (const k in L) S[k] = L[k];
})();
