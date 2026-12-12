/* SINBOUND pets: strings (EN / TH) */
(function () {
'use strict';
const S = window.SB.STR;
Object.assign(S, {
  pt_title: ['Pets & Companions', 'สัตว์เลี้ยงและผู้ติดตาม'], pt_btn: ['Pets ({k})', 'สัตว์เลี้ยง ({k})'], k_pets: ['Pets panel', 'หน้าสัตว์เลี้ยง'],
  pt_active: ['Active (max 2)', 'ที่พาไปด้วย (สูงสุด 2)'], pt_empty_slot: ['empty slot', 'ช่องว่าง'], pt_coll: ['Collection', 'สะสม'], pt_eggs: ['Eggs', 'ไข่'], pt_noeggs: ['No eggs. Bosses and elites may drop them; the keeper sells some in town.', 'ไม่มีไข่ บอสและมอนสเตอร์อีลิทอาจดรอป และพ่อค้าในเมืองขายบางส่วน'],
  pt_egg1: ['Common egg', 'ไข่ธรรมดา'], pt_egg2: ['Rare egg', 'ไข่หายาก'], pt_egg3: ['Legendary egg', 'ไข่ในตำนาน'], pt_inc: ['incubating', 'กำลังฟัก'], pt_kills: ['{a}/{b} kills', '{a}/{b} ครั้งที่ฆ่า'],
  pt_shop: ['Pet keeper (town only)', 'ผู้ดูแลสัตว์เลี้ยง (เฉพาะในเมือง)'], pt_buy: ['Buy {n} — {g}g', 'ซื้อ {n} — {g}g'], pt_town: ['Visit the keeper in town to buy eggs.', 'ไปที่เมืองเพื่อซื้อไข่'], pt_eggfull: ['Egg bag is full (5).', 'กระเป๋าไข่เต็ม (5)'],
  pt_shards: ['Pet shards', 'เศษสัตว์เลี้ยง'], pt_lv: ['Lv {n}', 'เลเวล {n}'], pt_stage: ['Form {n}/3', 'ร่าง {n}/3'], pt_role: ['Role', 'บทบาท'], pt_aura: ['Aura (always on)', 'ออร่า (ติดตลอด)'], pt_skill: ['Skill', 'สกิล'], pt_cd: ['every {n}s', 'ทุก {n} วินาที'],
  pt_equip: ['Take along', 'พาไปด้วย'], pt_unequip: ['Leave at home', 'ให้พักที่บ้าน'], pt_evo: ['Evolve (Lv {l}, {s} shards, {g}g)', 'วิวัฒนาการ (เลเวล {l}, เศษ {s}, {g}g)'], pt_maxevo: ['Final form', 'ร่างสุดท้าย'], pt_locked: ['Not found yet', 'ยังไม่พบ'],
  pt_needlv: ['Needs pet level {n}.', 'ต้องเลเวลสัตว์เลี้ยง {n}'], pt_need: ['Not enough shards or gold.', 'เศษหรือเงินไม่พอ'], pt_evodone: ['{n} evolved!', '{n} วิวัฒนาการแล้ว!'], pt_hatch: ['An egg hatched: {n}!', 'ไข่ฟักแล้ว: {n}!'], pt_dup: ['Duplicate {n} — turned into {s} pet shards.', 'ซ้ำ {n} — แปลงเป็นเศษสัตว์เลี้ยง {s}'],
  pt_gotegg: ['Found a {n}!', 'พบ {n}!'], pt_lvup: ['{n} reached Lv {l}', '{n} เลเวล {l}'], pt_slots: ['Two pets at a time: their auras stack and both fight.', 'พาไปได้ 2 ตัว ออร่ารวมกันและสู้ทั้งคู่'], pt_note: ['Pets are drawn by code. Their damage uses your own stats, so gear still matters most.', 'สัตว์เลี้ยงวาดด้วยโค้ด ดาเมจคิดจากสเตตัสของคุณ อุปกรณ์ยังสำคัญที่สุด'],
  pt_r1: ['Common', 'ธรรมดา'], pt_r2: ['Rare', 'หายาก'], pt_r3: ['Legendary', 'ตำนาน'], pt_att: ['Attacker', 'สายโจมตี'], pt_heal: ['Healer', 'สายฮีล'], pt_tank: ['Guardian', 'สายป้องกัน'], pt_sup: ['Support', 'สายสนับสนุน'], pt_col: ['Collector', 'สายเก็บสะสม'],
  pt_s_bite: ['Flame Bite: lunges at the nearest foe', 'กัดไฟ: พุ่งใส่ศัตรูใกล้สุด'], pt_s_dive: ['Gale Dive: dives on a foe and shocks it', 'ดิ่งลม: ดิ่งใส่ศัตรูและช็อต'], pt_s_hex: ['Hex Bolt: dark bolt that slows', 'ลูกศรสาป: ดาเมจมืดและทำให้ช้า'],
  pt_s_bloom: ['Bloom: heals you when hurt', 'เบ่งบาน: ฮีลเมื่อเจ็บ'], pt_s_dew: ['Dew Mist: heals and cleanses burn/poison/bleed', 'หมอกน้ำค้าง: ฮีลและล้างไฟ/พิษ/เลือดออก'], pt_s_shell: ['Shell Guard: raises a barrier when foes are near', 'เกราะกระดอง: สร้างบาเรียเมื่อศัตรูอยู่ใกล้'],
  pt_s_stomp: ['Ram Stomp: shockwave that stuns foes briefly', 'กระทืบ: คลื่นกระแทกทำให้มึนชั่วครู่'], pt_s_mana: ['Mana Light: restores your MP when low', 'แสงมานา: คืน MP เมื่อต่ำ'], pt_s_sight: ['Echo Sight: crit chance and crit damage for a while', 'สายตาก้อง: คริ/คริดาเมจเพิ่มชั่วครู่'],
  pt_s_dig: ['Treasure Dig: digs up gold and the odd shard', 'ขุดสมบัติ: ขุดเจอเงินและเศษแร่'], pt_s_phoenix: ['Rekindle: heals you and bursts into flame at low HP', 'จุดไฟใหม่: ฮีลและระเบิดไฟเมื่อเลือดต่ำ'], pt_s_pounce: ['Shadow Pounce: three rapid strikes on the toughest foe', 'กระโจนเงา: โจมตีสามครั้งใส่ตัวอึดสุด'], pt_s_breath: ['Dragon Breath: fire blast on a pack of foes', 'ลมหายใจมังกร: ลำไฟใส่ฝูงศัตรู'],
  pt_a_att: ['+{a}% damage, +{b}% crit', '+{a}% ดาเมจ, +{b}% คริ'], pt_aura_gen: ['{k} +{v}', '{k} +{v}']
});
})();
