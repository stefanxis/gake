/* SINBOUND workshop: strings */
(function () {
'use strict';
Object.assign(window.SB.STR, {
  ws_title: ['Master Workshop', 'เวิร์กช็อปช่างฝีมือ'], ws_btn: ['Workshop ({k})', 'เวิร์กช็อป ({k})'], k_workshop: ['Workshop panel', 'หน้าเวิร์กช็อป'],
  ws_t_craft: ['Forge gear', 'ตีอุปกรณ์'], ws_t_brew: ['Brew & charms', 'ปรุงยา/เครื่องราง'], ws_t_tune: ['Tune item', 'ปรับแต่งไอเทม'], ws_t_rebase: ['Rebase', 'ยกระดับของเก่า'],
  ws_craft_h: ['Pick the slot you need. The result is rare (Lv {n}+) and always the slot you chose.', 'เลือกช่องที่ต้องการ ผลลัพธ์เป็นของหายาก (เลเวล {n}+) ตรงช่องที่เลือกเสมอ'],
  ws_catal: ['Add Gold Leaf: guarantee Epic or better', 'เติมแผ่นทองคำเปลว: การันตีระดับ Epic ขึ้นไป'], ws_make: ['Forge: {m} + {g}g', 'ตี: {m} + {g}g'], ws_made: ['Forged: {n}', 'ตีได้: {n}'], ws_need: ['Missing materials or gold.', 'วัสดุหรือเงินไม่พอ'],
  ws_s_weapon_sword: ['Sword', 'ดาบ'], ws_s_weapon_axe: ['Axe', 'ขวาน'], ws_s_weapon_spear: ['Spear', 'หอก'], ws_s_weapon_bow: ['Bow', 'ธนู'], ws_s_weapon_staff: ['Staff', 'คทา'], ws_s_weapon_mace: ['Mace', 'กระบอง'], ws_s_weapon_katar: ['Katars', 'กาตาร์'], ws_s_weapon_dagger: ['Dagger', 'มีดสั้น'], ws_s_weapon_fist: ['Fist', 'นวม'],
  ws_s_head: ['Head', 'หมวก'], ws_s_chest: ['Chest', 'เกราะอก'], ws_s_hands: ['Hands', 'ถุงมือ'], ws_s_legs: ['Legs', 'เกราะขา'], ws_s_feet: ['Feet', 'รองเท้า'], ws_s_accessory: ['Accessory', 'เครื่องประดับ'],
  ws_brew_h: ['Special materials finally have a use. Charms are temporary buffs; the scroll is stored.', 'วัสดุพิเศษมีประโยชน์แล้ว เครื่องรางเป็นบัฟชั่วคราว ส่วนม้วนคัมภีร์เก็บไว้ใช้'],
  ws_oil: ['Sharpening Oil — +12% damage for 15 min', 'น้ำมันลับคม — ดาเมจ +12% นาน 15 นาที'], ws_charm: ['Gilded Charm — +30% gold, +12% drops for 20 min', 'เครื่องรางทอง — ทอง +30% ดรอป +12% นาน 20 นาที'], ws_ward: ['Ward Scroll — the next failed +7..+10 upgrade will not lose a level (held: {n}/5)', 'ม้วนคุ้มกัน — อัปเกรดพลาด +7..+10 ครั้งถัดไปจะไม่ลดเลเวล (ถืออยู่ {n}/5)'],
  ws_cost: ['{m}', '{m}'], ws_brewed: ['Brewed: {n}', 'ปรุงสำเร็จ: {n}'], ws_wardfull: ['You already hold 5 scrolls.', 'ถือม้วนครบ 5 แล้ว'],
  ws_pick: ['Pick a piece of gear', 'เลือกอุปกรณ์'], ws_none: ['No gear.', 'ไม่มีอุปกรณ์'], ws_eq: ['equipped', 'สวมอยู่'],
  ws_sock: ['Drill a socket (Socket Punch + {g}g) — sockets {a}/{b}', 'เจาะช่อง (สว่านเจาะเบ้า + {g}g) — ช่อง {a}/{b}'], ws_sockdone: ['Socket added.', 'เจาะช่องแล้ว'], ws_sockmax: ['Socket limit reached.', 'ช่องเต็มแล้ว'],
  ws_pol: ['Polish {s} {v} (Rune Ink + {g}g) — {a}/3', 'ขัด {s} {v} (หมึกรูน + {g}g) — {a}/3'], ws_poldone: ['Polished: {s} {v}', 'ขัดแล้ว: {s} {v}'], ws_polmax: ['max polished', 'ขัดครบแล้ว'],
  ws_void: ['Voidweave (3 Void Thread + 3 relics + {g}g): a guaranteed unique', 'ทอความว่าง (ด้ายความว่าง 3 + พลังงาน 3 + {g}g): ได้ยูนีคแน่นอน'], ws_voiddone: ['The void gave you {n}', 'ความว่างมอบ {n}'],
  ws_rb_h: ['Rebase raises an old piece to your level so it does not become useless. Affixes scale up, upgrades and sockets stay.', 'ยกระดับของเก่าให้เท่าเลเวลคุณ ค่าสเตตัสปรับตาม +อัปเกรดและช่องเจาะคงเดิม'],
  ws_rb: ['Rebase iLv {a} → {b} ({m} + {g}g)', 'ยกระดับ iLv {a} → {b} ({m} + {g}g)'], ws_rbdone: ['{n} is now iLv {l}', '{n} เป็น iLv {l} แล้ว'], ws_rbno: ['Already at your level.', 'ระดับเท่ากับคุณแล้ว'],
  ws_note: ['Tier materials are the ore / rune / pelt / dust / relic lines your level drops. Costs are untested against a full economy.', 'วัสดุตามเทียร์คือสาย ore/rune/pelt/dust/relic ที่ดรอปตามเลเวล ต้นทุนยังไม่ได้ทดสอบกับระบบเศรษฐกิจเต็มรูปแบบ']
});
})();
