/* SINBOUND gems & sockets: strings ([en, th]) + gem names */
(function () {
'use strict';
const SB = window.SB = window.SB || {};
const S = SB.STR = SB.STR || {};
const A = {
  gem_cutter: ['Gem Cutter', 'ช่างเจียระไนอัญมณี'],
  gem_tab_socket: ['Sockets', 'ช่องเจาะ'], gem_tab_combine: ['Combine', 'หลอมรวม'], gem_tab_buy: ['Buy gems', 'ซื้ออัญมณี'],
  gem_btn_sockets: ['Sockets / Gems', 'ช่องเจาะ / อัญมณี'], gem_open_cutter: ['Gem Cutter', 'ช่างเจียระไน'],
  gem_sockets: ['Sockets', 'ช่องเจาะ'], gem_empty: ['empty socket', 'ช่องว่าง'],
  gem_socket_btn: ['Socket', 'ฝัง'], gem_unsocket: ['Remove', 'ถอด'], gem_add_socket: ['Drill new socket', 'เจาะช่องเพิ่ม'],
  gem_no_sockets: ['This item has no sockets.', 'ไอเทมนี้ไม่มีช่องเจาะ'], gem_max_sockets: ['Socket limit reached', 'เจาะช่องเต็มแล้ว'],
  gem_pick_gear: ['Pick an item to socket.', 'เลือกไอเทมที่จะฝังอัญมณี'], gem_pick_gem: ['Pick a gem below, then press Socket.', 'เลือกอัญมณีด้านล่าง แล้วกดฝัง'],
  gem_your_gems: ['Your gems', 'อัญมณีของคุณ'], gem_none: ['You carry no gems. Monsters, bosses and chests drop them; the Buy tab sells low tiers.', 'ยังไม่มีอัญมณี มอนสเตอร์ บอส และหีบจะดรอป หรือซื้อขั้นต่ำได้ที่แท็บซื้อ'],
  gem_combine: ['Combine 3 → 1', 'หลอม 3 → 1'], gem_combine_all: ['Combine everything possible', 'หลอมทั้งหมดที่ทำได้'],
  gem_combine_note: ['3 identical gems of one tier fuse into 1 gem of the next tier. Perfect is the highest tier.', 'อัญมณีชนิดและขั้นเดียวกัน 3 เม็ดหลอมเป็น 1 เม็ดขั้นถัดไป ขั้นสมบูรณ์แบบคือขั้นสูงสุด'],
  gem_max_tier: ['MAX', 'สูงสุด'], gem_need3: ['need 3', 'ต้องมี 3'],
  gem_buy: ['Buy', 'ซื้อ'], gem_buy_note: ['The cutter only sells low-tier gems. Higher tiers drop in the field or are combined.', 'ช่างขายเฉพาะอัญมณีขั้นต่ำ ขั้นสูงต้องหาจากดรอปหรือหลอมรวม'],
  gem_done_socket: ['Gem socketed', 'ฝังอัญมณีแล้ว'], gem_done_unsocket: ['Gem removed', 'ถอดอัญมณีแล้ว'], gem_done_combine: ['Gems combined', 'หลอมอัญมณีสำเร็จ'], gem_done_add: ['New socket drilled', 'เจาะช่องใหม่สำเร็จ'],
  gem_in_weapon: ['In weapon', 'ในอาวุธ'], gem_in_armor: ['In armor', 'ในเกราะ'], gem_in_acc: ['In accessory', 'ในเครื่องประดับ'],
  gem_tier: ['Tier', 'ขั้น'], gem_type_gem: ['Gem', 'อัญมณี'], gm_gem: ['Gem', 'อัญมณี'],
  gem_slot_weapon: ['weapon', 'อาวุธ'], gem_slot_armor: ['armor', 'เกราะ'], gem_slot_acc: ['accessory', 'เครื่องประดับ'],
  gem_note: ['Gem bonuses depend on the slot type they are set into. Removing a gem returns it intact for a fee.', 'โบนัสของอัญมณีขึ้นกับประเภทช่องที่ฝัง ถอดออกได้ครบเม็ดโดยเสียค่าธรรมเนียม'],
  gem_found: ['Gem found', 'พบอัญมณี'], gem_n_sock: ['{n} sockets', '{n} ช่อง'], gem_cost_fee: ['Fee', 'ค่าธรรมเนียม'], gem_no_gear: ['No equipment.', 'ไม่มีอุปกรณ์'],
  gem_sock_tag: ['Sockets', 'ช่องเจาะ']
};
for (const k in A) S[k] = A[k];

/* gem names: en/th per type and tier (index 0..4) */
SB.GEMLANG = {
  types: { ruby: ['Ruby', 'ทับทิม'], sapphire: ['Sapphire', 'ไพลิน'], emerald: ['Emerald', 'มรกต'], topaz: ['Topaz', 'บุษราคัม'], amethyst: ['Amethyst', 'อเมทิสต์'], onyx: ['Onyx', 'โอนิกซ์'], diamond: ['Diamond', 'เพชร'] },
  tiers: [['Chipped', 'บิ่น'], ['Flawed', 'มีตำหนิ'], ['Polished', 'เจียระไน'], ['Flawless', 'ไร้ตำหนิ'], ['Perfect', 'สมบูรณ์แบบ']]
};
})();
