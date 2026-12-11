/* SINBOUND lang_bots: strings for the simulated adventurers ("bots"). EN + TH.
   These are LOCAL SIMULATED characters (no server, no real people) and are always marked BOT in the UI. */
(function () {
'use strict';
const SB = window.SB; if (!SB) return;
const S = SB.STR = SB.STR || {};
const A = {
  bot_tag: ['BOT', 'BOT'],
  bot_note: ['BOT = simulated adventurer living on this device. Not a real player; there is no server.', 'BOT = นักผจญภัยจำลองที่อยู่ในเครื่องนี้ ไม่ใช่ผู้เล่นจริง และไม่มีเซิร์ฟเวอร์'],
  bot_title: ['Adventurers (simulated bots)', 'นักผจญภัย (บอทจำลอง)'],
  bot_online: ['online', 'ออนไลน์'], bot_offline: ['offline', 'ออฟไลน์'],
  bot_lv: ['Lv', 'เลเวล'], bot_power: ['Power', 'พลัง'], bot_gear: ['Gear', 'อุปกรณ์'], bot_rating: ['PvP rating', 'เรตติ้ง PvP'],
  bot_kills: ['Kills', 'สังหาร'], bot_bosses: ['Bosses', 'บอส'], bot_dungeons: ['Dungeons', 'ดันเจี้ยน'], bot_deaths: ['Deaths', 'ตาย'], bot_gold: ['Gold', 'ทอง'],
  bot_zone: ['Zone', 'แผนที่'], bot_guild: ['Guild', 'กิลด์'], bot_none: ['—', '—'],
  bot_filter_all: ['All', 'ทั้งหมด'], bot_filter_on: ['Online', 'ออนไลน์'], bot_sort: ['Sort', 'เรียง'],
  bot_s_lv: ['Level', 'เลเวล'], bot_s_power: ['Power', 'พลัง'], bot_s_boss: ['Bosses', 'บอส'], bot_s_rating: ['Rating', 'เรตติ้ง'],
  bot_pers_grinder: ['Grinder', 'สายฟาร์ม'], bot_pers_boss: ['Boss hunter', 'นักล่าบอส'], bot_pers_dungeon: ['Dungeon runner', 'นักบุกดันเจี้ยน'], bot_pers_social: ['Social', 'สายสังคม'], bot_pers_pvper: ['Duelist', 'นักดวล'],
  bot_feed_lv: ['{n} reached Lv {lv}', '{n} เลเวลอัปเป็น {lv}'],
  bot_feed_boss: ['{n} defeated a boss', '{n} ล้มบอสได้'],
  bot_feed_dun: ['{n} cleared a dungeon', '{n} เคลียร์ดันเจี้ยนได้'],
  bot_feed_pvp: ['{n} beat {m} in a duel', '{n} ชนะ {m} ในการดวล'],
  bot_feed_zone: ['{n} moved on to {z}', '{n} ย้ายไป {z}'],
  bot_feed_death: ['{n} was defeated', '{n} พ่ายแพ้'],
  bot_feed_in: ['{n} (BOT) logged in', '{n} (BOT) เข้าสู่ระบบ'],
  bot_say_prefix: ['[BOT] ', '[BOT] '],
  bot_panel_hint: ['Click a row for details. Bots level up and travel while you play and while the game is closed (capped catch-up).', 'คลิกแถวเพื่อดูรายละเอียด บอทเลเวลอัปและเดินทางทั้งตอนที่คุณเล่นและตอนปิดเกม (จำกัดการไล่ตาม)'],
  bot_catch: ['Adventurers carried on while you were away ({h}h simulated).', 'นักผจญภัยใช้ชีวิตต่อระหว่างที่คุณไม่อยู่ (จำลอง {h} ชม.)'],
  bot_rule: ['Kills made by bots alone give you no XP or loot; kills you damaged within 8s still pay you.', 'มอนสเตอร์ที่บอทล้มเอง คุณไม่ได้ XP/ของดรอป ส่วนที่คุณตีไว้ภายใน 8 วิ ยังได้รางวัลตามปกติ'],
  /* GM tab */
  gm_t_bots: ['Bots', 'บอท'], gm_tip_bots: ['Simulated adventurers: list, teleport to, spawn, set level', 'นักผจญภัยจำลอง: รายชื่อ วาร์ป เสก ตั้งเลเวล'],
  gm_b_spawn: ['Spawn', 'เสก'], gm_b_tp: ['Go to', 'ไปหา'], gm_b_lv: ['Set Lv', 'ตั้งเลเวล'], gm_b_all: ['Spawn 6 here', 'เสก 6 ตัวที่นี่'], gm_b_clear: ['Remove live bots', 'ลบบอทที่อยู่ในแมพ'],
  gm_b_wake: ['All online', 'ออนไลน์ทั้งหมด'], gm_b_sim: ['Simulate +1 day', 'จำลองไป +1 วัน'], gm_b_reset: ['Reset roster', 'รีเซ็ตรายชื่อ'], gm_b_live: ['Live here', 'อยู่ในแมพนี้'],
  gm_b_help: ['Bots are simulated adventurers (marked BOT). Spawn/teleport work in any map.', 'บอทคือนักผจญภัยจำลอง (มีป้าย BOT) เสก/วาร์ปได้ทุกแมพ']
};
for (const k in A) if (!S[k]) S[k] = A[k];

/* chat / emote templates, [en, th]. Topics are picked by situation in bots.js */
SB.BOTLINES = {
  greet: [['hey all', 'หวัดดีทุกคน'], ['o/', 'o/'], ['hi!', 'สวัสดี!'], ['anyone around?', 'มีใครอยู่ไหม'], ['good hunting', 'ล่าให้สนุกนะ'], ['yo', 'โย่ว']],
  lfg_boss: [['LFG boss, need 1 more', 'หาปาร์ตี้ล้มบอส ขาดอีก 1'], ['boss run soon, anyone?', 'จะไปล้มบอสแล้ว ใครไปบ้าง'], ['hunting the boss in a bit', 'เดี๋ยวไปล่าบอสนะ']],
  lfg_dun: [['dungeon run? need a tank', 'ไปดันเจี้ยนไหม ขาดสายถึก'], ['LFM dungeon', 'หาคนไปดันเจี้ยน'], ['clearing a dungeon, join?', 'จะไปเคลียร์ดันเจี้ยน มาไหม']],
  heal: [['need heal!', 'ขอฮีลหน่อย!'], ['low hp, careful', 'เลือดน้อยแล้ว ระวัง'], ['potion time', 'ถึงเวลากินยา']],
  gg: [['gg', 'gg'], ['gg wp', 'gg เก่งมาก'], ['nice one', 'สุดยอด'], ['well played', 'เล่นดีมาก']],
  loot: [['nice drop!', 'ของดรอปสวย!'], ['finally, a good one', 'ในที่สุดก็ได้ของดี'], ['loot goblin mode', 'โหมดเก็บของมาแล้ว']],
  ouch: [['ouch', 'โอ๊ย'], ['that hurt', 'เจ็บจัง'], ['oops', 'อุ๊บส์'], ['not again...', 'อีกแล้วเหรอ...']],
  lv: [['ding!', 'เลเวลอัป!'], ['level up!', 'เลเวลอัปแล้ว!'], ['finally leveled', 'ขึ้นเลเวลสักที']],
  rest: [['brb, snack', 'ขอพักกินข้าวแป๊บ'], ['resting a bit', 'พักแป๊บนะ'], ['catching my breath', 'ขอหายใจหน่อย']],
  trade: [['selling spare gems', 'ขายเจมส่วนเกิน'], ['wts potions, cheap', 'ขายยาถูกๆ'], ['smith is busy today', 'วันนี้ช่างตีเหล็กคนเยอะ']],
  spar: [['spar? first to 3', 'ซ้อมกันไหม ใครถึง 3 ก่อน'], ['come on, one round', 'มาสิ สักยก'], ['nice dodge', 'หลบเก่งนี่']],
  warn: [['watch out, elites here', 'ระวัง มีตัวแข็งแรงแถวนี้'], ['careful, big one', 'ระวัง ตัวใหญ่มา'], ['lots of them!', 'เยอะเลย!']],
  laugh: [['555', '555'], ['lol', 'ฮ่าๆ'], ['haha', 'ฮ่าๆๆ']]
};
})();
