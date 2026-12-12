/* SINBOUND data_mon2: the 300-monster bestiary (generated deterministically at load; no Math.random).
   36 field maps x 8-9 monsters, each built from a body preset (kind) + the map's theme vocabulary + the map's adjective + palette.
   Sprites are painted by code in sprites_mon2.js. Loaded after data_zones.js; the new ids are appended to every field map's `mons` list. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, Z = D.ZONES, E = D.ENEMIES;
if (!D || !Z || !E) return;
const L = (en, th) => ({ en, th });

/* ---- body presets: [plan, flags, archetype, hp x, atk x, def x, speed x, scale] ---- */
const K = {
  grunt: ['biped', { wpn: 'club', hd: 'ears' }, 'melee', 1, 1, 1, 1, .95], goblin: ['biped', { wpn: 'sword', hd: 'ears', fangs: 1, tall: .8, head: 1.2 }, 'melee', .85, 1, .8, 1.15, .85],
  brute: ['biped', { wpn: 'club', wide: 1.4, hunch: 1, head: .9, hd: 'horned' }, 'tank', 1.4, 1.1, 1, .9, 1.6], troll: ['biped', { wpn: 'club', wide: 1.3, hunch: 1, hd: 'snout', fangs: 1, fx: 'drip' }, 'tank', 1.6, 1.2, 1.1, .8, 1.7],
  spearman: ['biped', { wpn: 'spear', hd: 'helm', armor: '#8a92a4' }, 'melee', 1, 1, 1.1, 1, 1], knight: ['biped', { wpn: 'sword', hd: 'helm', plume: '#a02020', shoulder: '#8a92a4', armor: '#6a7280', cape: '#7a1a1a' }, 'tank', 1.2, 1, 1.5, .85, 1.1],
  axeman: ['biped', { wpn: 'axe', hd: 'horned', wide: 1.1 }, 'melee', 1.1, 1.25, 1, .95, 1.1], bowman: ['biped', { wpn: 'bow', hd: 'hood' }, 'ranged', 1, 1, .9, 1, 1],
  mage: ['biped', { wpn: 'staff', hd: 'hood', tall: 1.1 }, 'caster', 1, 1, .8, 1, 1], shaman: ['biped', { wpn: 'staff', hd: 'skull', cape: '#3a2a4a' }, 'caster', 1.1, 1, .9, .95, 1],
  priest: ['biped', { wpn: 'staff', hd: 'hood', cape: '#2a3a5a', fx: 'mist' }, 'support', 1.1, .9, 1, 1, 1], assassin: ['biped', { wpn: 'sword', hd: 'hood', tall: .95 }, 'assassin', .8, 1.2, .8, 1.3, .95],
  skeleton: ['biped', { wpn: 'sword', hd: 'skull', ribs: 1, wide: .85, arm: 1.1 }, 'melee', .9, 1, .9, 1, 1], skelarcher: ['biped', { wpn: 'bow', hd: 'skull', ribs: 1, wide: .85 }, 'ranged', .8, 1, .8, 1, 1],
  zombie: ['biped', { hunch: 1, arm: 1.2, hd: 'long', fangs: 1, fx: 'drip' }, 'melee', 1.3, 1, 1, .7, 1], ghoul: ['biped', { wpn: 'claws', hunch: 1, arm: 1.3, hd: 'long', fangs: 1 }, 'assassin', 1, 1.1, .9, 1.2, 1],
  golem: ['biped', { core: 1, wide: 1.5, tall: 1.1, arm: 1.1, legs: .8, fist: 1.4 }, 'tank', 2, 1.1, 1.6, .7, 1.7], ape: ['biped', { hunch: 1, arm: 1.5, wide: 1.3, hd: 'snout', fangs: 1 }, 'melee', 1.2, 1.15, 1, 1.1, 1.2],
  gargoyle: ['biped', { wings: 1.1, hd: 'horned', wide: 1.1, tail: 1, hunch: .5 }, 'melee', 1.2, 1.1, 1.4, 1, 1.1], imp: ['biped', { wings: .7, hd: 'horned', tail: 2, tall: .7, legs: .8, wpn: 'claws' }, 'assassin', .8, 1, .8, 1.2, .75],
  demon: ['biped', { wings: 1, hd: 'ram', tail: 2, wide: 1.3, wpn: 'axe', fx: 'flame' }, 'tank', 1.6, 1.3, 1.2, .9, 1.5], lizard: ['biped', { hd: 'snout', tail: 1, wpn: 'spear', fangs: 1 }, 'melee', 1, 1.05, 1, 1.05, 1],
  mummy: ['biped', { hunch: .5, arm: 1.1, hd: 'hood', hood: '#c9b88a', torso: '#c9b88a', fx: 'mist' }, 'tank', 1.3, 1, 1.1, .8, 1.05], construct: ['biped', { core: 1, armor: '#7a5a4a', hd: 'helm', helm: '#6a6a72', wpn: 'axe', shoulder: '#6a6a72', wide: 1.2 }, 'tank', 1.5, 1.1, 1.4, .8, 1.3],
  cultist: ['biped', { wpn: 'torch', hd: 'hood', cape: '#4a2a5a' }, 'caster', 1, 1.05, .85, 1, 1], crowman: ['biped', { hd: 'beak', wpn: 'sword', tall: 1.05, cape: '#202030' }, 'assassin', .85, 1.1, .8, 1.25, 1],
  wolf: ['quad', { ears: 1, mane: 'b', snout: 1, fangs: 1 }, 'assassin', 1, 1, .9, 1.3, 1], boar: ['quad', { tusk: 1, ears: 1, wide: 1.2, legs: .8, snout: .7 }, 'melee', 1.3, 1.05, 1.1, 1, 1.05],
  panther: ['quad', { long: 1.2, ears: 1, stripe: 1, tail: 1.4 }, 'assassin', .9, 1.2, .8, 1.35, 1], jackal: ['quad', { ears: 1, long: .9, legs: 1.2, snout: 1.2 }, 'assassin', .8, .95, .8, 1.4, .9],
  lizq: ['quad', { long: 1.3, legs: .7, tail: 1.6, plates: 1, snout: 1.3 }, 'melee', 1.1, 1, 1.2, 1, 1.05], drake: ['quad', { wings: 1, horns: 1, plates: 1, tail: 1.5, neck: 1, high: 1 }, 'tank', 1.7, 1.3, 1.3, 1, 1.6],
  firehound: ['quad', { ears: 1, mane: 'f', fx: 'flame', tailflame: 1, snout: 1 }, 'assassin', 1, 1.1, .9, 1.3, 1], bear: ['quad', { wide: 1.4, ears: 1, legs: .9, snout: .8 }, 'tank', 1.7, 1.2, 1.2, .8, 1.5],
  ram: ['quad', { horns: 1, wide: 1.1, ears: 1 }, 'melee', 1.2, 1.1, 1, 1, 1.1], rodent: ['quad', { tail: 1.5, ears: 1, snout: 1.1, long: .8, legs: .8 }, 'melee', .7, .9, .7, 1.25, .8], stag: ['quad', { horns: 1, high: 1, neck: 1, legs: 1.3, ears: 1 }, 'melee', 1.2, 1.1, 1, 1.15, 1.2],
  spined: ['quad', { spines: 1, wide: 1.1, snout: .9, tail: 1 }, 'melee', 1.1, 1.05, 1.3, .9, 1],
  snake: ['crawler', { sub: 'snake' }, 'assassin', .8, 1.05, .7, 1.2, 1], cobra: ['crawler', { sub: 'snake', hood: 1 }, 'ranged', .9, 1.1, .8, 1, 1], rattler: ['crawler', { sub: 'snake', rattle: 1, fat: 1.1 }, 'melee', 1.1, 1, .9, 1, 1.1],
  worm: ['crawler', { sub: 'worm', fat: 1.3 }, 'melee', 1.4, 1, 1, .7, 1.2], centi: ['crawler', { sub: 'centi', mandible: 1 }, 'assassin', 1, 1.1, 1, 1.25, 1.1], crab: ['crawler', { sub: 'crab', shell: 1 }, 'tank', 1.2, 1, 1.5, .8, 1],
  scorp: ['crawler', { sub: 'scorp' }, 'melee', 1, 1.2, 1.1, 1, 1], spider: ['crawler', { sub: 'spider' }, 'ranged', .8, 1, .8, 1.1, 1], widow: ['crawler', { sub: 'spider', mark: 1 }, 'assassin', 1, 1.2, 1, 1.15, 1.3], beetle: ['crawler', { sub: 'beetle' }, 'melee', 1, 1, 1.4, 1, 1], rhino: ['crawler', { sub: 'beetle' }, 'tank', 1.6, 1.15, 1.6, .8, 1.4],
  slime: ['blobby', { sub: 'slime' }, 'melee', 1, .9, .8, .7, 1], kslime: ['blobby', { sub: 'slime', crown: 1, spk: 0 }, 'tank', 1.8, 1.1, 1.1, .6, 1.5], gel: ['blobby', { sub: 'slime', core: 1, bubbles: 1 }, 'caster', .9, 1.1, .7, .8, 1.1],
  spikyslime: ['blobby', { sub: 'slime', spk: 1 }, 'melee', 1.1, 1.1, 1.2, .8, 1.1], dripslime: ['blobby', { sub: 'slime', drip: 1 }, 'melee', 1, 1, .9, .75, 1], hornslime: ['blobby', { sub: 'slime', horn: 1, eyes: 1 }, 'melee', 1.1, 1.1, .9, .85, 1.05],
  mush: ['blobby', { sub: 'mush' }, 'support', 1, .9, .9, .7, 1], glowshroom: ['blobby', { sub: 'mush', glow: 1 }, 'caster', .9, 1.1, .8, .75, 1.1], tortoise: ['blobby', { sub: 'shell' }, 'tank', 1.5, .9, 1.7, .55, 1.2],
  spiketurtle: ['blobby', { sub: 'shell', spk: 1 }, 'tank', 1.4, 1.1, 1.6, .6, 1.25], mimic: ['blobby', { sub: 'mimic' }, 'assassin', 1.3, 1.3, 1.1, 1, 1.1], totem: ['blobby', { sub: 'totem' }, 'caster', 1.6, 1.1, 1.3, .6, 1.3],
  jelly: ['floater', { sub: 'jelly' }, 'ranged', .9, 1, .6, .8, 1], eye: ['floater', { sub: 'eye' }, 'caster', .9, 1.15, .7, .8, 1], beholder: ['floater', { sub: 'eye', tent: 7, lid: 1 }, 'caster', 1.6, 1.3, 1, .7, 1.5],
  skull: ['floater', { sub: 'skull' }, 'caster', .8, 1.1, .7, 1, 1], boneskull: ['floater', { sub: 'skull', fx: 'none' }, 'melee', .9, 1.1, .8, 1.05, 1], ghost: ['floater', { sub: 'ghost' }, 'caster', .9, 1.1, .6, .95, 1.1],
  banshee: ['floater', { sub: 'ghost', cloak: 1 }, 'support', 1, 1.1, .6, 1, 1.15], lantern: ['floater', { sub: 'lantern' }, 'support', .9, 1, .8, .8, 1], wisp: ['floater', { sub: 'wisp', sub2: 'flame' }, 'caster', .7, 1.2, .5, 1.1, .9],
  orb: ['floater', { sub: 'wisp', sub2: 'orbit' }, 'caster', .9, 1.15, .7, .9, 1], stormorb: ['floater', { sub: 'wisp', sub2: 'bolt' }, 'ranged', .8, 1.25, .6, 1, 1], mist: ['floater', { sub: 'wisp', fx: 'mist' }, 'support', .9, .9, .6, 1, 1.1],
  bird: ['flyer', { sub: 'bird', crest: 1 }, 'assassin', .8, 1, .7, 1.25, 1], hawk: ['flyer', { sub: 'bird' }, 'ranged', .8, 1.1, .7, 1.2, 1.05], harpy: ['flyer', { sub: 'harpy', crest: 1 }, 'ranged', 1, 1.1, .8, 1.1, 1.1],
  wyvern: ['flyer', { sub: 'wyvern', horn: 1 }, 'melee', 1.6, 1.3, 1.1, 1.05, 1.5], bee: ['flyer', { sub: 'insect' }, 'assassin', .6, 1, .6, 1.4, .85], moth: ['flyer', { sub: 'insect', hv: 10 }, 'support', .8, .9, .6, 1.1, 1],
  phoenix: ['flyer', { sub: 'bird', fx: 'flame', crest: 1 }, 'caster', 1.1, 1.3, .8, 1.1, 1.4],
  treant: ['plant', { sub: 'treant' }, 'tank', 1.6, 1.1, 1.4, .6, 1.4], vinebeast: ['plant', { sub: 'treant', leaf: '#4aa840' }, 'melee', 1.1, 1.1, 1, .8, 1], bulb: ['plant', { sub: 'bulb' }, 'ranged', 1, 1.1, .8, .5, 1.1],
  sporebulb: ['plant', { sub: 'bulb', spore: 1 }, 'caster', 1, 1.1, .8, .5, 1.2], cactus: ['plant', { sub: 'cactus' }, 'tank', 1.3, 1, 1.4, .7, 1.1]
};

/* ---- one adjective per field map; the per-map palette family comes from its theme ---- */
const ADJ = {
  plains: ['Ashen', 'เถ้า'], ruins: ['Ruined', 'ปรักหักพัง'], meadow: ['Meadow', 'ทุ่งหญ้า'], forest: ['Greenwood', 'ป่าเขียว'], coast: ['Tidal', 'น้ำขึ้น'], farm: ['Harvest', 'เก็บเกี่ยว'], graveyard: ['Grave', 'สุสาน'], snowpass: ['Frostbitten', 'น้ำแข็งกัด'],
  swamp: ['Mire', 'หนองน้ำ'], mine: ['Delving', 'ขุดเหมือง'], elderwood: ['Elder', 'ผู้เฒ่า'], icecave: ['Glacial', 'ธารน้ำแข็ง'], marsh: ['Bog', 'ลุ่มโคลน'], jungle: ['Wild', 'ป่าดิบ'], canyon: ['Canyon', 'หุบผา'], mine2: ['Deepvein', 'เส้นลึก'],
  mansion: ['Haunted', 'ผีสิง'], clockwork: ['Cogwork', 'เฟือง'], desert: ['Dune', 'เนินทราย'], snow2: ['Whiteout', 'พายุหิมะ'], sunken: ['Drowned', 'จมน้ำ'], graveyard2: ['Crypt', 'สุสานใต้ดิน'], clock2: ['Steamforged', 'ไอน้ำ'],
  crystal: ['Prismatic', 'ปริซึม'], volcano: ['Magma', 'แมกมา'], jungle2: ['Primeval', 'ดึกดำบรรพ์'], volcano2: ['Obsidian', 'ออบซิเดียน'], icecave2: ['Rime', 'น้ำค้างแข็ง'], canyon2: ['Scorched', 'ไหม้เกรียม'], sky: ['Cloud', 'เมฆา'],
  void2: ['Rift', 'รอยแยก'], volcano3: ['Infernal', 'นรก'], sky2: ['Tempest', 'พายุฟ้า'], void3: ['Abyssal', 'ห้วงลึก'], void: ['Hollow', 'กลวงเปล่า'], voidend: ['Sinbound', 'พันธนาการบาป']
};

/* ---- themes: element, palette family [body, shadow, accent], materials, and 9 vocabulary rows "kind|English|Thai" ---- */
const TH = {
  ash: { ele: 'fire', pal: ['#8a6a5a', '#3a2a22', '#ff8a3a'], mats: ['ember', 'bone'], v: ['wisp|Ember Wisp|วิสป์ถ่านไฟ', 'rodent|Soot Rat|หนูเขม่า', 'goblin|Torch Goblin|ก็อบลินคบเพลิง', 'slime|Char Slime|สไลม์ถ่าน', 'beetle|Coal Beetle|ด้วงถ่านหิน', 'crab|Cinder Crab|ปูเถ้า', 'bird|Smoke Crow|กาควัน', 'skeleton|Burnt Skeleton|โครงกระดูกไหม้', 'mimic|Ash Chest|หีบเถ้า'] },
  ruin: { ele: 'dark', pal: ['#7a7488', '#2a2634', '#b090e0'], mats: ['bone', 'shroud'], v: ['skeleton|Rubble Skeleton|โครงกระดูกซากปรัก', 'ghost|Lost Shade|เงาผู้หลงทาง', 'gargoyle|Broken Gargoyle|การ์กอยล์แตกร้าว', 'spider|Crypt Spider|แมงมุมสุสาน', 'skull|Wailing Skull|กะโหลกคร่ำครวญ', 'cultist|Ruin Cultist|สาวกซากปรัก', 'rodent|Tomb Rat|หนูหลุมศพ', 'knight|Fallen Sentinel|ทหารยามผู้ล้ม', 'lantern|Grave Lantern|โคมสุสาน'] },
  meadow: { ele: 'phys', pal: ['#8aa05a', '#3a4a22', '#f0d860'], mats: ['hide', 'meat'], v: ['rodent|Field Rat|หนูทุ่ง', 'slime|Dew Slime|สไลม์น้ำค้าง', 'boar|Tusk Boar|หมูป่างา', 'bee|Honey Hornet|ต่อน้ำผึ้ง', 'bulb|Snapdragon|ดอกสแนปดราก้อน', 'mush|Puffcap|เห็ดพองหมวก', 'goblin|Hedge Goblin|ก็อบลินพุ่มไม้', 'bird|Meadowlark|นกทุ่งหญ้า', 'stag|Antler Buck|กวางเขาใหญ่'] },
  forest: { ele: 'phys', pal: ['#4a7a3a', '#1e3a1a', '#c8e060'], mats: ['hide', 'sap'], v: ['wolf|Timber Wolf|หมาป่าไม้', 'treant|Mossy Treant|เทรนต์มอส', 'spider|Webweaver|แมงมุมถักใย', 'goblin|Thicket Goblin|ก็อบลินพงไม้', 'mush|Toadstool|เห็ดพิษ', 'bear|Cave Bear|หมีถ้ำ', 'snake|Viper|งูพิษ', 'vinebeast|Bramble Beast|อสูรหนาม', 'bird|Owlhawk|นกเค้าเหยี่ยว'] },
  coast: { ele: 'ice', pal: ['#5a9ab0', '#1e4a5a', '#e8f0f0'], mats: ['scale', 'meat'], v: ['crab|Reef Crab|ปูแนวปะการัง', 'jelly|Tide Jelly|แมงกะพรุนน้ำขึ้น', 'bird|Cliff Gull|นกนางนวลผา', 'lizard|Merrow|เมอร์โรว์', 'tortoise|Shell Back|เต่าสันเปลือก', 'worm|Sand Eel|ปลาไหลทราย', 'skeleton|Wreck Skeleton|โครงกระดูกเรืออับปาง', 'ghost|Drowned Spirit|วิญญาณจมน้ำ', 'orb|Spray Elemental|เอเลเมนทัลละอองน้ำ'] },
  graveyard: { ele: 'dark', pal: ['#6a7a6a', '#222a22', '#9aff9a'], mats: ['bone', 'shroud'], v: ['zombie|Shambler|ผีดิบเดินโซเซ', 'ghoul|Grave Ghoul|กูลสุสาน', 'skelarcher|Bone Sniper|พลซุ่มกระดูก', 'banshee|Keening Banshee|แบนชีคร่ำครวญ', 'skeleton|Gravewarden|ผู้คุมสุสาน', 'bird|Carrion Crow|กาซากศพ', 'mummy|Wrapped Dead|ศพห่อผ้า', 'lantern|Corpse Lantern|โคมศพ', 'rodent|Grave Rat|หนูสุสาน'] },
  snow: { ele: 'ice', pal: ['#9ac0d8', '#2a4a68', '#e8ffff'], mats: ['frost', 'hide'], v: ['wolf|Snow Wolf|หมาป่าหิมะ', 'ape|Snow Ape|ลิงหิมะ', 'golem|Ice Brute|ยักษ์น้ำแข็ง', 'bear|Polar Bear|หมีขาว', 'wisp|Blizzard Wisp|วิสป์พายุหิมะ', 'imp|Frost Imp|อิมป์น้ำแข็ง', 'bird|Snow Owl|นกฮูกหิมะ', 'ghost|Frozen Soul|วิญญาณแข็งตัว', 'stag|Rime Elk|กวางเอลก์น้ำแข็ง'] },
  swamp: { ele: 'poison', pal: ['#5a7a4a', '#22301a', '#a0e060'], mats: ['venom', 'meat'], v: ['slime|Bog Slime|สไลม์โคลน', 'lizard|Swamp Lurker|ผู้ซุ่มหนอง', 'snake|Marsh Adder|งูเห่าหนอง', 'mush|Rot Cap|เห็ดเน่า', 'spider|Pond Spider|แมงมุมบึง', 'bulb|Pitcher Fiend|ปีศาจกระถางดักแมลง', 'troll|Mud Troll|ทรอลล์โคลน', 'wisp|Will-o-Wisp|วิสป์หลอก', 'worm|Leech Worm|หนอนปลิง'] },
  mine: { ele: 'phys', pal: ['#8a7a6a', '#3a2e24', '#ffd060'], mats: ['ore', 'spark'], v: ['goblin|Pick Goblin|ก็อบลินพลั่ว', 'golem|Ore Golem|โกเล็มแร่', 'spider|Tunnel Spider|แมงมุมอุโมงค์', 'rodent|Cave Rat|หนูถ้ำ', 'beetle|Rock Beetle|ด้วงหิน', 'worm|Rock Worm|หนอนหิน', 'construct|Mine Cart Fiend|ปีศาจรถขุด', 'skeleton|Buried Miner|คนขุดฝังศพ', 'mimic|Ore Mimic|มิมิกแร่'] },
  autumn: { ele: 'phys', pal: ['#b0703a', '#4a2a14', '#ffc040'], mats: ['sap', 'hide'], v: ['treant|Leaf Treant|เทรนต์ใบไม้', 'wolf|Rust Wolf|หมาป่าสนิม', 'vinebeast|Thorn Hulk|อสูรหนามใหญ่', 'stag|Harvest Stag|กวางเก็บเกี่ยว', 'bird|Rust Crow|กาสนิม', 'mage|Hedge Witch|แม่มดพุ่มไม้', 'mush|Amber Shroom|เห็ดอำพัน', 'moth|Dusk Moth|ผีเสื้อกลางคืนพลบค่ำ', 'ghost|Autumn Shade|เงาใบไม้ร่วง'] },
  icecave: { ele: 'ice', pal: ['#7ac0e0', '#1e4a78', '#ffffff'], mats: ['frost', 'prism'], v: ['golem|Glacier Golem|โกเล็มธารน้ำแข็ง', 'worm|Ice Worm|หนอนน้ำแข็ง', 'bird|Icicle Bat|ค้างคาวน้ำแข็ง', 'skeleton|Frozen Warrior|นักรบแช่แข็ง', 'wisp|Cold Spark|ประกายเย็น', 'spider|Frost Spider|แมงมุมน้ำแข็ง', 'mage|Rime Mage|จอมเวทน้ำค้างแข็ง', 'crab|Ice Crab|ปูน้ำแข็ง', 'jelly|Frost Jelly|เยลลี่น้ำแข็ง'] },
  bog: { ele: 'poison', pal: ['#6a7a3a', '#2a301a', '#d0e060'], mats: ['venom', 'sap'], v: ['slime|Sludge|เมือกตะกอน', 'lizard|Bog Lizard|กิ้งก่าโคลน', 'mush|Spore Cap|เห็ดสปอร์', 'worm|Mud Wyrm|หนอนโคลน', 'troll|Fen Ogre|โอเกอร์ลุ่มน้ำ', 'jelly|Toxic Jelly|เยลลี่พิษ', 'beetle|Bloat Beetle|ด้วงพอง', 'zombie|Drowned Corpse|ศพจมน้ำ', 'sporebulb|Spore Pod|ฝักสปอร์'] },
  jungle: { ele: 'poison', pal: ['#3a8a4a', '#143a1a', '#ffe060'], mats: ['scale', 'feather'], v: ['panther|Shadow Panther|เสือดำเงา', 'ape|Canopy Ape|ลิงยอดไม้', 'snake|Tree Python|งูหลามต้นไม้', 'bird|Rainbow Macaw|นกมาคอว์สายรุ้ง', 'bulb|Man-eater|ดอกกินคน', 'lizard|Fang Raptor|แร็พเตอร์เขี้ยว', 'spider|Orchid Spider|แมงมุมกล้วยไม้', 'shaman|Witch Doctor|หมอผี', 'totem|Idol Guardian|เทวรูปผู้พิทักษ์'] },
  canyon: { ele: 'phys', pal: ['#b08a5a', '#4a3620', '#ffb060'], mats: ['hide', 'ore'], v: ['jackal|Dust Jackal|หมาจิ้งจอกฝุ่น', 'scorp|Rock Scorpion|แมงป่องหิน', 'lizq|Cliff Drake|เกรกก้อนหน้าผา', 'golem|Sandstone Golem|โกเล็มหินทราย', 'bird|Canyon Vulture|แร้งหุบผา', 'axeman|Raider|โจรบุกตะลุย', 'bowman|Bandit Archer|นักธนูโจร', 'snake|Sidewinder|งูไซด์ไวน์เดอร์', 'ram|Mountain Ram|แกะภูเขา'] },
  mansion: { ele: 'dark', pal: ['#6a5a7a', '#241a2e', '#e060a0'], mats: ['shroud', 'essence'], v: ['ghost|Poltergeist|พอลเทอร์ไกสต์', 'knight|Possessed Armor|เกราะถูกสิง', 'banshee|Weeping Maid|สาวใช้ร่ำไห้', 'bird|Blood Bat|ค้างคาวเลือด', 'mimic|Cursed Chest|หีบต้องสาป', 'lantern|Candle Spirit|วิญญาณเทียน', 'skull|Chandelier Skull|กะโหลกโคมระย้า', 'cultist|Butler|พ่อบ้านลึกลับ', 'imp|Gremlin|เกรมลิน'] },
  clockwork: { ele: 'lightning', pal: ['#9a8a6a', '#3a3224', '#60e0ff'], mats: ['cog', 'spark'], v: ['construct|Gear Soldier|ทหารเฟือง', 'spider|Brass Spider|แมงมุมทองเหลือง', 'orb|Tesla Coil|คอยล์เทสลา', 'golem|Steam Golem|โกเล็มไอน้ำ', 'bee|Gyro Drone|โดรนไจโร', 'beetle|Clockwork Beetle|ด้วงลานนาฬิกา', 'imp|Spring Imp|อิมป์สปริง', 'knight|Piston Knight|อัศวินลูกสูบ', 'mimic|Toy Box|กล่องของเล่น'] },
  desert: { ele: 'fire', pal: ['#c8a060', '#5a4220', '#ffe080'], mats: ['scale', 'sap'], v: ['jackal|Sand Jackal|หมาจิ้งจอกทราย', 'mummy|Tomb Guard|ผู้พิทักษ์สุสาน', 'cactus|Walking Cactus|กระบองเพชรเดินได้', 'scorp|Sand Scorpion|แมงป่องทราย', 'wisp|Dust Devil|ลมหมุนฝุ่น', 'snake|Asp|งูเห่าอสป์', 'worm|Sand Worm|หนอนทราย', 'beetle|Scarab|ด้วงสคารับ', 'shaman|Sun Priest|นักบวชสุริยะ'] },
  sunken: { ele: 'ice', pal: ['#3a7a8a', '#123a48', '#80ffd0'], mats: ['scale', 'prism'], v: ['jelly|Moon Jelly|แมงกะพรุนจันทร์', 'crab|Armored Crab|ปูเกราะ', 'lizard|Deep Dweller|ชาวใต้น้ำ', 'eye|Abyss Eye|ดวงตาห้วงลึก', 'skeleton|Drowned Captain|กัปตันจมน้ำ', 'worm|Giant Eel|ปลาไหลยักษ์', 'tortoise|Reef Turtle|เต่าแนวปะการัง', 'banshee|Siren|ไซเรน', 'knight|Coral Knight|อัศวินปะการัง'] },
  graveyard2: { ele: 'dark', pal: ['#5a5a6a', '#1e1e28', '#c070ff'], mats: ['bone', 'shroud'], v: ['skeleton|Crypt Guard|ผู้คุมสุสานใต้ดิน', 'mage|Necromancer|นักเรียกวิญญาณ', 'zombie|Rotted Giant|ยักษ์เน่า', 'ghoul|Tomb Ghoul|กูลหลุมฝังศพ', 'skull|Soul Skull|กะโหลกวิญญาณ', 'ghost|Restless Spirit|วิญญาณไม่สงบ', 'priest|Dark Chaplain|บาทหลวงมืด', 'mimic|Coffin Mimic|มิมิกโลง', 'knight|Death Knight|อัศวินมัจจุราช'] },
  clock2: { ele: 'lightning', pal: ['#8a8a9a', '#2e2e3a', '#ffa040'], mats: ['cog', 'ore'], v: ['construct|Forge Automaton|หุ่นเตาหลอม', 'golem|Boiler Titan|ไททันหม้อไอน้ำ', 'spider|Piston Spider|แมงมุมลูกสูบ', 'orb|Arc Reactor|เครื่องปฏิกรณ์อาร์ค', 'bee|Rotor Drone|โดรนใบพัด', 'imp|Cog Imp|อิมป์เฟือง', 'knight|Iron Sentinel|ทหารยามเหล็ก', 'crab|Steam Crab|ปูไอน้ำ', 'beetle|Gear Beetle|ด้วงเฟือง'] },
  crystal: { ele: 'light', pal: ['#a090e0', '#2e2a5a', '#80ffff'], mats: ['prism', 'spark'], v: ['golem|Quartz Golem|โกเล็มควอตซ์', 'orb|Prism Orb|ลูกแก้วปริซึม', 'spider|Geode Spider|แมงมุมจีโอด', 'bird|Crystal Bat|ค้างคาวคริสตัล', 'jelly|Gem Jelly|เยลลี่อัญมณี', 'mage|Crystal Weaver|ผู้ถักคริสตัล', 'crab|Gem Crab|ปูอัญมณี', 'wisp|Light Mote|ผงแสง', 'knight|Shard Knight|อัศวินเศษแก้ว'] },
  volcano: { ele: 'fire', pal: ['#8a4a3a', '#2e1410', '#ffb030'], mats: ['ember', 'ore'], v: ['firehound|Magma Hound|หมาป่าแมกมา', 'golem|Lava Golem|โกเล็มลาวา', 'imp|Fire Imp|อิมป์ไฟ', 'drake|Fire Drake|ดราเกะไฟ', 'wisp|Cinder Spirit|วิญญาณเถ้า', 'scorp|Fire Scorpion|แมงป่องไฟ', 'phoenix|Ash Bird|นกเถ้า', 'demon|Pit Fiend|ปีศาจหลุมนรก', 'slime|Molten Slime|สไลม์หลอมเหลว'] },
  jungle2: { ele: 'poison', pal: ['#2a7a3a', '#0e3014', '#ffd040'], mats: ['scale', 'feather'], v: ['drake|Jungle Drake|ดราเกะป่าดิบ', 'ape|Titan Ape|ลิงไททัน', 'treant|Ancient Treant|เทรนต์โบราณ', 'snake|Basilisk|บาซิลิสก์', 'bulb|Death Blossom|ดอกมรณะ', 'panther|Spirit Panther|เสือวิญญาณ', 'totem|War Totem|โทเท็มสงคราม', 'wyvern|Canopy Wyvern|ไวเวิร์นยอดไม้', 'shaman|Tribal Elder|ผู้เฒ่าเผ่า'] },
  volcano2: { ele: 'fire', pal: ['#4a3a4a', '#14101a', '#ff6030'], mats: ['ember', 'ore'], v: ['knight|Obsidian Guard|ทหารออบซิเดียน', 'golem|Basalt Colossus|ยักษ์บะซอลต์', 'drake|Black Drake|ดราเกะดำ', 'demon|Flame Warden|ผู้คุมเปลวเพลิง', 'wisp|Soul Ember|ถ่านวิญญาณ', 'firehound|Hellhound|เซอร์เบอรัส', 'scorp|Lava Scorpion|แมงป่องลาวา', 'imp|Magma Imp|อิมป์แมกมา', 'skull|Pyre Skull|กะโหลกกองไฟ'] },
  icecave2: { ele: 'ice', pal: ['#6ab0e8', '#16386a', '#e0ffff'], mats: ['frost', 'prism'], v: ['golem|Rime Colossus|ยักษ์น้ำค้างแข็ง', 'knight|Frost Revenant|ผู้กลับมาน้ำแข็ง', 'drake|Ice Drake|ดราเกะน้ำแข็ง', 'banshee|Winter Banshee|แบนชีฤดูหนาว', 'wolf|Dire Frostwolf|หมาป่าน้ำแข็งยักษ์', 'mage|Cryomancer|จอมเวทเยือกแข็ง', 'wisp|Glimmer|แสงระยิบ', 'spider|Rime Weaver|ผู้ถักน้ำค้าง', 'eye|Frozen Gaze|สายตาแช่แข็ง'] },
  canyon2: { ele: 'fire', pal: ['#a05a3a', '#3a1c10', '#ffcc40'], mats: ['hide', 'ore'], v: ['knight|Dust Warlord|จอมทัพฝุ่น', 'scorp|Magma Scorpion|แมงป่องแมกมา', 'wyvern|Storm Wyvern|ไวเวิร์นพายุ', 'golem|Redrock Giant|ยักษ์หินแดง', 'drake|Desert Drake|ดราเกะทะเลทราย', 'bird|Thunderbird|นกสายฟ้า', 'axeman|Cliff Reaver|โจรผาสังหาร', 'worm|Sand Wyrm|หนอนยักษ์ทราย', 'jackal|Blaze Jackal|หมาจิ้งจอกเพลิง'] },
  sky: { ele: 'lightning', pal: ['#a0b8e0', '#344a78', '#fff0a0'], mats: ['feather', 'spark'], v: ['harpy|Storm Harpy|ฮาร์ปี้พายุ', 'golem|Cloud Sentinel|ทหารยามเมฆ', 'stormorb|Thunder Spirit|วิญญาณฟ้าร้อง', 'bird|Sky Raptor|แร็พเตอร์ฟ้า', 'wyvern|Gale Wyvern|ไวเวิร์นลมแรง', 'mage|Aether Mage|จอมเวทอากาศ', 'jelly|Sky Jelly|เยลลี่ฟ้า', 'orb|Wind Elemental|เอเลเมนทัลลม', 'moth|Cloud Moth|ผีเสื้อเมฆ'] },
  void: { ele: 'dark', pal: ['#4a3a6a', '#120a22', '#ff60d0'], mats: ['voidcore', 'essence'], v: ['ghost|Void Shade|เงาว่างเปล่า', 'assassin|Rift Stalker|นักล่ารอยแยก', 'beholder|Watcher|ผู้เฝ้ามอง', 'knight|Void Knight|อัศวินว่างเปล่า', 'cultist|Abyss Acolyte|สาวกห้วงลึก', 'demon|Chaos Brute|ปีศาจโกลาหล', 'wisp|Null Wisp|วิสป์ศูนย์', 'jelly|Void Jelly|เยลลี่ว่างเปล่า', 'skull|Hollow Skull|กะโหลกกลวง'] }
};
const THEME_OF = { plains: 'ash', ruins: 'ruin', meadow: 'meadow', farm: 'meadow', forest: 'forest', coast: 'coast', graveyard: 'graveyard', snowpass: 'snow', snow2: 'snow', swamp: 'swamp', mine: 'mine', mine2: 'mine', elderwood: 'autumn', icecave: 'icecave', marsh: 'bog', jungle: 'jungle', canyon: 'canyon', mansion: 'mansion', clockwork: 'clockwork', desert: 'desert', sunken: 'sunken', graveyard2: 'graveyard2', clock2: 'clock2', crystal: 'crystal', volcano: 'volcano', jungle2: 'jungle2', volcano2: 'volcano2', icecave2: 'icecave2', canyon2: 'canyon2', sky: 'sky', void2: 'void', volcano3: 'volcano', sky2: 'sky', void3: 'void', void: 'void', voidend: 'void' };
const ZORDER = ['plains', 'ruins', 'meadow', 'forest', 'coast', 'farm', 'graveyard', 'snowpass', 'swamp', 'mine', 'elderwood', 'icecave', 'marsh', 'jungle', 'canyon', 'mine2', 'mansion', 'clockwork', 'desert', 'snow2', 'sunken', 'graveyard2', 'clock2', 'crystal', 'volcano', 'jungle2', 'volcano2', 'icecave2', 'canyon2', 'sky', 'void2', 'volcano3', 'sky2', 'void3', 'void', 'voidend'];
const BASE = { melee: [30, 6, 2, 44], ranged: [24, 7, 1, 34], assassin: [26, 7, 1, 62], tank: [80, 10, 6, 26], caster: [46, 12, 2, 36], support: [40, 8, 3, 34] };
const OPP = { fire: 'ice', ice: 'fire', dark: 'light', light: 'dark', lightning: 'ice', poison: 'fire', phys: null };
const hex = n => '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => (v < 16 ? '0' : '') + v.toString(16)).join('');
const rgbOf = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixh = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return hex(x.map((v, i) => Math.round(v + (y[i] - v) * t) & 255).reduce((s, v, i) => s | v << (16 - i * 8), 0)); };
/* per-map palette: a hue-neutral drift (darken / lighten / slight accent mix) so the same theme looks different on each map */
const palFor = (th, zi, n) => { const P = TH[th].pal, t = ((zi * 3 + n * 7) % 10) / 10; return [mixh(P[0], n % 2 ? '#ffffff' : '#000000', .06 + t * .18), mixh(P[1], P[2], .05 + ((zi + n) % 4) * .04), mixh(P[2], n % 3 ? '#ffffff' : P[0], .1 + t * .2)]; };

D.MON2 = true; D.MON2_LIST = []; D.MON2_ZONE = {};
const used = {};
let total = 0;
ZORDER.forEach((zid, zi) => {
  const z = Z[zid]; if (!z || !z.mons) return;
  const th = THEME_OF[zid], T = TH[th]; if (!T) return;
  const cnt = zi < 12 ? 9 : 8, mid = (z.lv[0] + z.lv[1]) / 2, tier = Math.max(1, Math.min(6, Math.ceil(mid / 20))), kt = 1 + .07 * (tier - 1);
  const multi = ZORDER.filter(q => THEME_OF[q] === th).length > 1, adj = ADJ[zid];
  const rows = T.v.slice(); if (cnt === 8) rows.splice((zi * 5) % 9, 1);
  rows.forEach((row, n) => {
    const [kind, en, tha] = row.split('|'), k = K[kind]; if (!k) { console.error('mon2 kind', kind); return; }
    const b = BASE[k[2]], id = 'mz_' + zid + '_' + n, scale = k[7];
    let nm = multi ? adj[0] + ' ' + en : en, nt = multi ? tha + adj[1] : tha;
    if (used[nm]) { nm += ' ' + 'II'; nt += ' II'; } used[nm] = 1;
    const ele = T.ele, mats = {}; mats[T.mats[0]] = .3; mats[T.mats[1]] = .22; if (k[2] === 'tank' || scale > 1.3) mats.essence = (mats.essence || 0) + .06;
    const res = {}, weak = []; if (ele !== 'phys') { res[ele] = 50; if (OPP[ele]) weak.push(OPP[ele]); }
    E[id] = { name: L(nm, nt), ar: k[2], hp: Math.round(b[0] * k[3] * kt * (1 + (scale - 1) * .5)), atk: Math.round(b[1] * k[4] * kt * 10) / 10, def: Math.round(b[2] * k[5] * kt * 10) / 10, spd: Math.round(b[3] * k[6]),
      xp: Math.round((8 + b[0] / 8) * (1 + .1 * (tier - 1)) * (1 + (scale - 1) * .4)), gold: [Math.round(2 + tier * 1.5), Math.round(5 + tier * 3)], ele, pal: palFor(th, zi, n), size: Math.round(5 + scale * 3), mats, res, weak: weak.length ? weak : undefined, tier, shape: k[0], zone: zid, kind,
      sp: Object.assign({ plan: k[0], k: scale }, k[1]) };
    D.MON2_LIST.push(id); z.mons.push(id); (D.MON2_ZONE[zid] = D.MON2_ZONE[zid] || []).push(id); total++;
  });
});
/* balance pass: in every map the new monsters get the same average HP / attack / defence as the map's original monsters (the spread between archetypes is kept),
   so a Lv-N map is equally tough whichever creature spawns; enemyMul(level) does the rest */
for (const zid of ZORDER) {
  const z = Z[zid], nw = D.MON2_ZONE[zid]; if (!nw) continue; const old = z.mons.filter(m => !/^mz_/.test(m));
  const avg = (ids, k) => ids.reduce((a, i) => a + E[i][k], 0) / ids.length;
  for (const k of ['hp', 'atk', 'def']) {
    const f = Math.max(.6, Math.min(2.2, avg(old, k) / avg(nw, k)));
    for (const i of nw) E[i][k] = k === 'hp' ? Math.round(E[i][k] * f) : Math.round(E[i][k] * f * 10) / 10;
  }
}
D.MON2_COUNT = total;
})();
