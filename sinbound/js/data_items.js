window.SB = window.SB || {};
SB.DATA = SB.DATA || {};

SB.DATA.baseItems = [
  // ---------- Weapons: sword (atk, aspd 1.0) ----------
  {id:"sword_1", slot:"weapon", wtype:"sword", ilvl:1, name:{en:"Rusted Shortsword", th:"ดาบสั้นขึ้นสนิม"}, base:{atk:10, matk:0, aspd:1.0}},
  {id:"sword_10", slot:"weapon", wtype:"sword", ilvl:10, name:{en:"Steel Longsword", th:"ดาบยาวเหล็กกล้า"}, base:{atk:30, matk:0, aspd:1.0}},
  {id:"sword_20", slot:"weapon", wtype:"sword", ilvl:20, name:{en:"Dragonfang Blade", th:"ดาบเขี้ยวมังกร"}, base:{atk:62, matk:0, aspd:1.0}},

  // ---------- Weapons: axe (atk, aspd 0.75) ----------
  {id:"axe_5", slot:"weapon", wtype:"axe", ilvl:5, name:{en:"Hand Axe", th:"ขวานมือ"}, base:{atk:18, matk:0, aspd:0.75}},
  {id:"axe_15", slot:"weapon", wtype:"axe", ilvl:15, name:{en:"Battle Axe", th:"ขวานศึก"}, base:{atk:44, matk:0, aspd:0.75}},

  // ---------- Weapons: dagger (atk, aspd 1.5) ----------
  {id:"dagger_5", slot:"weapon", wtype:"dagger", ilvl:5, name:{en:"Rogue Dagger", th:"มีดสั้นโจร"}, base:{atk:17, matk:0, aspd:1.5}},
  {id:"dagger_15", slot:"weapon", wtype:"dagger", ilvl:15, name:{en:"Shadow Stiletto", th:"มีดสั้นเงา"}, base:{atk:42, matk:0, aspd:1.5}},

  // ---------- Weapons: spear (atk, aspd 0.95) ----------
  {id:"spear_5", slot:"weapon", wtype:"spear", ilvl:5, name:{en:"Ash Spear", th:"หอกไม้เถ้า"}, base:{atk:19, matk:0, aspd:0.95}},
  {id:"spear_15", slot:"weapon", wtype:"spear", ilvl:15, name:{en:"War Pike", th:"หอกสงคราม"}, base:{atk:46, matk:0, aspd:0.95}},

  // ---------- Weapons: bow (atk, aspd 0.9) ----------
  {id:"bow_1", slot:"weapon", wtype:"bow", ilvl:1, name:{en:"Hunter's Bow", th:"ธนูนายพราน"}, base:{atk:9, matk:0, aspd:0.9}},
  {id:"bow_10", slot:"weapon", wtype:"bow", ilvl:10, name:{en:"Yew Longbow", th:"ธนูยิวยาว"}, base:{atk:28, matk:0, aspd:0.9}},
  {id:"bow_20", slot:"weapon", wtype:"bow", ilvl:20, name:{en:"Wraith Recurve", th:"ธนูวิญญาณ"}, base:{atk:66, matk:0, aspd:0.9}},

  // ---------- Weapons: staff (matk, aspd 0.85) ----------
  {id:"staff_1", slot:"weapon", wtype:"staff", ilvl:1, name:{en:"Oak Staff", th:"คทาไม้โอ๊ก"}, base:{atk:0, matk:10, aspd:0.85}},
  {id:"staff_10", slot:"weapon", wtype:"staff", ilvl:10, name:{en:"Runed Staff", th:"คทาจารึกรูน"}, base:{atk:0, matk:30, aspd:0.85}},
  {id:"staff_20", slot:"weapon", wtype:"staff", ilvl:20, name:{en:"Obsidian Staff", th:"คทาหินออบซิเดียน"}, base:{atk:0, matk:64, aspd:0.85}},

  // ---------- Armor: head ----------
  {id:"head_1", slot:"head", ilvl:1, name:{en:"Leather Cap", th:"หมวกหนัง"}, base:{def:5, mdef:2}},
  {id:"head_10", slot:"head", ilvl:10, name:{en:"Iron Helm", th:"หมวกเหล็ก"}, base:{def:13, mdef:6}},
  {id:"head_20", slot:"head", ilvl:20, name:{en:"Dread Crown", th:"มงกุฎอัปมงคล"}, base:{def:27, mdef:13}},

  // ---------- Armor: chest ----------
  {id:"chest_1", slot:"chest", ilvl:1, name:{en:"Padded Vest", th:"เสื้อเกราะนวม"}, base:{def:6, mdef:3}},
  {id:"chest_10", slot:"chest", ilvl:10, name:{en:"Chain Hauberk", th:"เกราะโซ่ตาข่าย"}, base:{def:16, mdef:8}},
  {id:"chest_20", slot:"chest", ilvl:20, name:{en:"Plate Cuirass", th:"เกราะอกเหล็กหนา"}, base:{def:32, mdef:16}},

  // ---------- Armor: hands ----------
  {id:"hands_1", slot:"hands", ilvl:1, name:{en:"Cloth Gloves", th:"ถุงมือผ้า"}, base:{def:3, mdef:2}},
  {id:"hands_10", slot:"hands", ilvl:10, name:{en:"Mail Gauntlets", th:"ถุงมือเกราะโซ่"}, base:{def:10, mdef:5}},
  {id:"hands_20", slot:"hands", ilvl:20, name:{en:"Ironclad Gauntlets", th:"ถุงมือเหล็กหล่อ"}, base:{def:22, mdef:11}},

  // ---------- Armor: legs ----------
  {id:"legs_1", slot:"legs", ilvl:1, name:{en:"Linen Trousers", th:"กางเกงผ้าลินิน"}, base:{def:5, mdef:2}},
  {id:"legs_10", slot:"legs", ilvl:10, name:{en:"Scale Greaves", th:"ขาเกราะเกล็ด"}, base:{def:14, mdef:7}},
  {id:"legs_20", slot:"legs", ilvl:20, name:{en:"Warlord Tassets", th:"ขาเกราะจอมศึก"}, base:{def:29, mdef:14}},

  // ---------- Armor: feet ----------
  {id:"feet_1", slot:"feet", ilvl:1, name:{en:"Worn Boots", th:"รองเท้าบู๊ตเก่า"}, base:{def:3, mdef:1}},
  {id:"feet_10", slot:"feet", ilvl:10, name:{en:"Hunter Boots", th:"รองเท้าบู๊ตนักล่า"}, base:{def:11, mdef:5}},
  {id:"feet_20", slot:"feet", ilvl:20, name:{en:"Wraithstep Sabatons", th:"รองเท้าเกราะย่างเงา"}, base:{def:23, mdef:11}},

  // ---------- Accessories: rings (maxHp) ----------
  {id:"ring_1", slot:"accessory", ilvl:1, name:{en:"Copper Ring", th:"แหวนทองแดง"}, base:{maxHp:20}},
  {id:"ring_10", slot:"accessory", ilvl:10, name:{en:"Silver Band", th:"แหวนเงิน"}, base:{maxHp:60}},
  {id:"ring_20", slot:"accessory", ilvl:20, name:{en:"Blood Ruby Ring", th:"แหวนทับทิมโลหิต"}, base:{maxHp:130}},

  // ---------- Accessories: amulets (maxMp) ----------
  {id:"amulet_1", slot:"accessory", ilvl:1, name:{en:"Bone Amulet", th:"จี้กระดูก"}, base:{maxMp:10}},
  {id:"amulet_10", slot:"accessory", ilvl:10, name:{en:"Sapphire Pendant", th:"จี้ไพลินมืด"}, base:{maxMp:30}},
  {id:"amulet_20", slot:"accessory", ilvl:20, name:{en:"Void Talisman", th:"เครื่องรางความว่างเปล่า"}, base:{maxMp:65}}
];

SB.DATA.affixes = [
  // ---------- Prefixes ----------
  {id:"brutal", type:"prefix", name:{en:"Brutal", th:"โหดเหี้ยม"}, stat:"atk", lo1:2, hi1:5, lo30:25, hi30:45, slots:["weapon"], weight:8},
  {id:"arcane", type:"prefix", name:{en:"Arcane", th:"อาคม"}, stat:"matk", lo1:2, hi1:5, lo30:25, hi30:45, slots:["weapon"], weight:8},
  {id:"hardened", type:"prefix", name:{en:"Hardened", th:"ชุบแข็ง"}, stat:"def", lo1:2, hi1:4, lo30:20, hi30:35, slots:["head","chest","hands","legs","feet"], weight:8},
  {id:"warded", type:"prefix", name:{en:"Warded", th:"คุ้มกัน"}, stat:"mdef", lo1:2, hi1:4, lo30:20, hi30:35, slots:["head","chest","hands","legs","feet"], weight:6},
  {id:"swift", type:"prefix", name:{en:"Swift", th:"รวดเร็ว"}, stat:"aspd", lo1:2, hi1:4, lo30:12, hi30:20, slots:["weapon"], weight:5},
  {id:"keen", type:"prefix", name:{en:"Keen", th:"คมกริบ"}, stat:"crit", lo1:1, hi1:2, lo30:6, hi30:10, slots:["weapon"], weight:5},
  {id:"frigid", type:"prefix", name:{en:"Frigid", th:"เยือกเย็น"}, stat:"dmgIce", lo1:3, hi1:6, lo30:20, hi30:35, slots:["weapon"], weight:3},
  {id:"flaming", type:"prefix", name:{en:"Flaming", th:"ลุกโชน"}, stat:"dmgFire", lo1:3, hi1:6, lo30:20, hi30:35, slots:["weapon"], weight:3},
  {id:"thundering", type:"prefix", name:{en:"Thundering", th:"คำรามฟ้า"}, stat:"dmgLightning", lo1:3, hi1:6, lo30:20, hi30:35, slots:["weapon"], weight:3},
  {id:"shadowed", type:"prefix", name:{en:"Shadowed", th:"เงาทมิฬ"}, stat:"dmgDark", lo1:3, hi1:6, lo30:20, hi30:35, slots:["weapon"], weight:3},
  {id:"radiant", type:"prefix", name:{en:"Radiant", th:"เรืองแสง"}, stat:"dmgLight", lo1:3, hi1:6, lo30:20, hi30:35, slots:["weapon"], weight:3},
  {id:"stalwart", type:"prefix", name:{en:"Stalwart", th:"ทนทาน"}, stat:"maxHp", lo1:10, hi1:16, lo30:80, hi30:110, slots:["head","chest","hands","legs","feet"], weight:5},
  {id:"mystic", type:"prefix", name:{en:"Mystic", th:"มนตรา"}, stat:"maxMp", lo1:5, hi1:10, lo30:40, hi30:70, slots:"any", weight:6},
  {id:"mighty", type:"prefix", name:{en:"Mighty", th:"ทรงพลัง"}, stat:"str", lo1:2, hi1:4, lo30:10, hi30:16, slots:"any", weight:8},
  {id:"scholarly", type:"prefix", name:{en:"Scholarly", th:"ฉลาดล้ำ"}, stat:"int", lo1:1, hi1:3, lo30:8, hi30:14, slots:"any", weight:7},

  // ---------- Suffixes ----------
  {id:"bear", type:"suffix", name:{en:"of the Bear", th:"แห่งหมี"}, stat:"vit", lo1:2, hi1:4, lo30:9, hi30:15, slots:"any", weight:8},
  {id:"eagle", type:"suffix", name:{en:"of the Eagle", th:"แห่งอินทรี"}, stat:"dex", lo1:1, hi1:3, lo30:8, hi30:14, slots:"any", weight:8},
  {id:"owl", type:"suffix", name:{en:"of the Owl", th:"แห่งนกฮูก"}, stat:"wis", lo1:1, hi1:3, lo30:9, hi30:15, slots:"any", weight:5},
  {id:"fortune", type:"suffix", name:{en:"of Fortune", th:"แห่งโชคลาภ"}, stat:"luk", lo1:1, hi1:3, lo30:8, hi30:14, slots:"any", weight:4},
  {id:"tortoise", type:"suffix", name:{en:"of the Tortoise", th:"แห่งเต่า"}, stat:"def", lo1:2, hi1:4, lo30:20, hi30:35, slots:["head","chest","hands","legs","feet"], weight:6},
  {id:"dawn", type:"suffix", name:{en:"of the Dawn", th:"แห่งรุ่งอรุณ"}, stat:"resLight", lo1:4, hi1:8, lo30:25, hi30:40, slots:["head","chest","hands","legs","feet"], weight:6},
  {id:"night", type:"suffix", name:{en:"of the Night", th:"แห่งราตรี"}, stat:"resDark", lo1:4, hi1:8, lo30:25, hi30:40, slots:["head","chest","hands","legs","feet"], weight:5},
  {id:"clarity", type:"suffix", name:{en:"of Clarity", th:"แห่งความกระจ่าง"}, stat:"cdr", lo1:2, hi1:3, lo30:10, hi30:15, slots:"any", weight:4},
  {id:"wind", type:"suffix", name:{en:"of the Wind", th:"แห่งสายลม"}, stat:"move", lo1:2, hi1:4, lo30:10, hi30:15, slots:"any", weight:5},
  {id:"leech", type:"suffix", name:{en:"of the Leech", th:"แห่งการดูดกลืน"}, stat:"leech", lo1:0.5, hi1:1, lo30:3, hi30:5, slots:["weapon"], weight:2},
  {id:"evasion", type:"suffix", name:{en:"of Evasion", th:"แห่งการหลบหลีก"}, stat:"dodge", lo1:1, hi1:2, lo30:6, hi30:10, slots:"any", weight:5},
  {id:"ruin", type:"suffix", name:{en:"of Ruin", th:"แห่งความพินาศ"}, stat:"critDmg", lo1:5, hi1:10, lo30:30, hi30:50, slots:["weapon"], weight:2},
  {id:"glacier", type:"suffix", name:{en:"of the Glacier", th:"แห่งธารน้ำแข็ง"}, stat:"resIce", lo1:4, hi1:8, lo30:25, hi30:40, slots:["head","chest","hands","legs","feet"], weight:6},
  {id:"embers", type:"suffix", name:{en:"of Embers", th:"แห่งถ่านเพลิง"}, stat:"resFire", lo1:4, hi1:8, lo30:25, hi30:40, slots:["head","chest","hands","legs","feet"], weight:6},
  {id:"storm", type:"suffix", name:{en:"of the Storm", th:"แห่งพายุ"}, stat:"resLightning", lo1:4, hi1:8, lo30:25, hi30:40, slots:["head","chest","hands","legs","feet"], weight:6}
];
