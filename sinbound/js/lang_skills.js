/* SINBOUND lang_skills: names + descriptions of all class skills, passives, trees and the skill-tree UI strings (EN / TH). */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, S = SB.STR;
const T = SB.SKTXT = {
  /* swordsman : Blademaster */
  cleave: ['Cleave', 'ฟันกวาด', 'Wide sweeping slash that knocks enemies back.', 'ฟันกวาดกว้าง ผลักศัตรูถอย'],
  blade_dash: ['Blade Dash', 'พุ่งฟัน', 'Dash forward through enemies with brief invulnerability.', 'พุ่งทะลุศัตรู อมตะชั่วครู่'],
  lunge: ['Piercing Thrust', 'แทงทะลวง', 'A long straight thrust that skewers every enemy in line and makes them bleed.', 'แทงตรงยาว ทะลุทุกตัวในแนว ทำให้เลือดไหล'],
  whirlwind: ['Whirlwind', 'พายุดาบ', 'Spin in place, slashing everything around you several times.', 'หมุนตัวฟันรอบตัวหลายครั้งติดกัน'],
  rend: ['Crimson Cross', 'กากบาทเลือด', 'Two crossing slashes that leave deep bleeding wounds.', 'ฟันไขว้สองครั้ง ทิ้งแผลลึกเลือดไหลไม่หยุด'],
  leap: ['Skyfall Leap', 'กระโดดทุบ', 'Leap to the target area and crash down, staggering foes. Invulnerable in the air.', 'กระโดดไปยังเป้าหมายแล้วทุบลง ศัตรูเซ อมตะขณะลอยตัว'],
  boomerang: ['Whirling Blade', 'ใบดาบหมุน', 'Hurl a spinning blade that cuts everything on the way out and on the way back.', 'ปาใบดาบหมุน ตัดทุกตัวทั้งขาไปและขากลับ'],
  riposte: ['Parry & Riposte', 'ปัดป้องสวนกลับ', 'Raise a parry: the next blow is negated and answered with a heavy counter-slash.', 'ตั้งท่าปัด หากโดนโจมตีจะไม่เสียเลือดแล้วสวนกลับอย่างหนัก'],
  flurry: ['Phantom Flurry', 'ฟันเงา', 'Vanish next to the nearest enemy and strike it in a rapid flurry. Untouchable meanwhile.', 'หายตัวไปประชิดศัตรูใกล้สุดแล้วฟันรัวเร็ว ไม่โดนโจมตีระหว่างนั้น'],
  frenzy: ['Bloodlust', 'คลั่งเลือด', 'Pay 10% HP for faster attacks, life leech and more damage.', 'เสีย HP 10% แลกกับโจมตีไวขึ้น ดูดเลือด และดาเมจเพิ่ม'],
  ten_thousand_cuts: ['Ten Thousand Cuts', 'หมื่นฟันพิฆาต', 'ULTIMATE. Become a storm of blades, teleporting between foes in a blinding dance, then end it with a devastating cross.', 'อัลติเมต กลายเป็นพายุดาบ วาร์ปฟันศัตรูไม่หยุดแล้วปิดท้ายด้วยกากบาทสังหาร'],
  /* swordsman : Bulwark */
  shield_bash: ['Shield Bash', 'กระแทกโล่', 'Short heavy bash that stuns and shoves back.', 'กระแทกโล่สั้นๆ สตันและผลักถอย'],
  iron_guard: ['Iron Guard', 'ป้องกันเหล็ก', 'Brace behind your guard: heavy damage reduction from the front and no staggering.', 'ตั้งการ์ด ลดดาเมจจากด้านหน้ามากและไม่เซ'],
  earthsplit: ['Earthsplit', 'ผ่าพสุธา', 'Smash the ground at the target, heavy stagger.', 'ฟาดพื้นที่เป้าหมาย สตันหนัก'],
  provoke: ['Taunting Roar', 'คำรามยั่วยุ', 'Force nearby enemies to attack only you and harden your skin.', 'บังคับศัตรูรอบตัวให้โจมตีคุณคนเดียว พร้อมผิวแข็งขึ้น'],
  second_wind: ['Second Wind', 'ลมหายใจที่สอง', 'Steady your breath and recover a large part of your HP over a few seconds.', 'หายใจลึกฟื้น HP จำนวนมากต่อเนื่องไม่กี่วินาที'],
  warcry: ['War Cry', 'เสียงสงคราม', 'Attack speed and damage up for a while.', 'ความเร็วโจมตีและดาเมจเพิ่มชั่วคราว'],
  shockwave: ['Shockwave', 'คลื่นกระแทก', 'Send a wave of force along the ground that bowls enemies over.', 'ส่งคลื่นพลังไปตามพื้น ซัดศัตรูกระเด็น'],
  thorns: ['Thorned Aura', 'ออร่าหนาม', 'Spikes cover you: attackers suffer a large part of the damage they deal.', 'หนามเคลือบตัว ผู้โจมตีรับดาเมจสะท้อนกลับมาก'],
  war_banner: ['War Banner', 'ธงศึก', 'Plant a banner; allies inside its radius gain defence and damage.', 'ปักธงศึก พวกเดียวกันในรัศมีได้พลังป้องกันและดาเมจ'],
  stomp: ['Seismic Stomp', 'กระทืบสะเทือนดิน', 'Stamp three times: expanding rings of shock that stagger.', 'กระทืบสามครั้ง ส่งวงคลื่นขยายออกทำให้เซ'],
  avatar_of_war: ['Avatar of War', 'อวตารสงคราม', 'ULTIMATE. Become a colossus: massive defence, damage and speed, and the earth shakes with every pulse.', 'อัลติเมต กลายเป็นยักษ์สงคราม ป้องกัน ดาเมจ ความเร็วพุ่ง และแผ่นดินสะเทือนเป็นจังหวะ'],
  /* archer : Marksman */
  power_shot: ['Power Shot', 'ธนูทะลวง', 'Piercing arrow.', 'ลูกธนูพลังสูง ทะลุเป้าหมาย'],
  multishot: ['Multishot', 'ยิงกระจาย', 'Fan of five arrows.', 'ยิงห้าดอกเป็นแฉก'],
  seeker: ['Seeker Shot', 'ธนูตามเป้า', 'Arrows that curve to hunt down nearby enemies.', 'ลูกธนูเลี้ยวตามล่าศัตรูที่อยู่ใกล้'],
  ricochet: ['Ricochet Shot', 'ธนูสะท้อน', 'An arrow that bounces off walls and jumps to a new enemy after every hit.', 'ลูกธนูที่เด้งสะท้อนกำแพงและกระโดดไปหาศัตรูตัวใหม่หลังโดนแต่ละครั้ง'],
  arrow_rain: ['Arrow Rain', 'ห่าธนู', 'Rain of arrows over an area for 2 seconds.', 'ห่าลูกธนูกระหน่ำพื้นที่ 2 วินาที'],
  volley: ['Rapid Volley', 'ระดมธนู', 'Loose a rapid stream of arrows where you aim.', 'ยิงธนูรัวเร็วต่อเนื่องไปทางที่เล็ง'],
  hunters_mark: ["Hunter's Mark", 'เครื่องหมายนักล่า', 'Mark an enemy: it takes extra damage from everything for a while.', 'ทำเครื่องหมายศัตรู ได้รับดาเมจจากทุกแหล่งเพิ่มขึ้นชั่วคราว'],
  bomb_arrow: ['Bomb Arrow', 'ธนูระเบิดเวลา', 'The arrow sticks into the first enemy and detonates after a short fuse.', 'ธนูปักเป้าหมายแรกที่โดนแล้วระเบิดหลังหน่วงเวลาสั้นๆ'],
  snipe: ['Snipe', 'ซุ่มยิง', 'Take careful aim: an instant long-range shot that always crits.', 'เล็งนิ่งแล้วยิงทันทีไกลสุด คริติคอลเสมอ'],
  steady_aim: ['Steady Aim', 'เล็งนิ่ง', 'Greatly improves crit chance and crit damage for a while.', 'โอกาสคริและดาเมจคริเพิ่มมากชั่วคราว'],
  sunpiercer: ['Sunpiercer', 'ศรทะลวงตะวัน', 'ULTIMATE. Charge a colossal arrow of light that pierces everything in a huge line and bursts at the end.', 'อัลติเมต ชาร์จลูกศรแสงยักษ์ ทะลุทุกอย่างในแนวยาวแล้วระเบิดที่ปลายทาง'],
  /* archer : Wildhunter */
  poison_arrow: ['Venom Arrow', 'ธนูพิษ', 'Poisoned arrow that bursts into a lingering toxic cloud.', 'ธนูอาบพิษ แตกเป็นกลุ่มควันพิษที่ค้างอยู่'],
  net_shot: ['Net Shot', 'ธนูตาข่าย', 'The arrow unfurls a net that roots everything inside.', 'ลูกธนูคลี่ตาข่ายจับทุกตัวในรัศมีให้ขยับไม่ได้'],
  trap: ['Spike Trap', 'กับดักหนาม', 'Place a trap that detonates after a moment and slows.', 'วางกับดักระเบิดหน่วงเวลา และทำให้ช้า'],
  vanish: ['Shadow Vanish', 'หายตัวในเงา', 'Hop backwards in a smoke bomb and turn invisible; your next attack hits harder.', 'ถอยหลังพร้อมควันระเบิดแล้วล่องหน การโจมตีถัดไปแรงขึ้น'],
  bear_trap: ['Bear Trap', 'กับดักหมี', 'A hidden jaw trap that snaps shut on the first enemy to step on it, rooting and wounding it.', 'กับดักเขี้ยวซ่อนอยู่ งับศัตรูตัวแรกที่เหยียบ ตรึงไว้และเลือดไหล'],
  call_wolf: ['Call Wolf', 'เรียกหมาป่า', 'A loyal wolf fights for you for a while, biting your foes.', 'หมาป่าซื่อสัตย์มาช่วยสู้ กัดศัตรูอยู่ชั่วครู่'],
  fire_trap: ['Fire Trap', 'กับดักไฟ', 'Bursts into a pool of flames when stepped on.', 'ระเบิดเป็นกองเพลิงเมื่อมีศัตรูเหยียบ'],
  decoy: ['Decoy', 'ตัวล่อ', 'A dummy lures enemies to it, then explodes.', 'หุ่นล่อศัตรูให้มารุม แล้วระเบิดเมื่อหมดเวลา'],
  turret: ['Sentry Turret', 'ป้อมหน้าไม้', 'Deploy an automatic crossbow turret that shoots nearby foes.', 'ตั้งป้อมหน้าไม้อัตโนมัติ ยิงศัตรูที่เข้าใกล้'],
  freeze_trap: ['Frost Trap', 'กับดักน้ำแข็ง', 'Flash-freezes everything around it when triggered.', 'แช่แข็งทุกตัวรอบๆ เมื่อถูกเหยียบ'],
  spirit_stampede: ['Spirit Stampede', 'ฝูงวิญญาณสัตว์', 'ULTIMATE. Call a pack of spectral beasts that charge down the field and trample everything.', 'อัลติเมต เรียกฝูงวิญญาณสัตว์พุ่งชนทุกอย่างบนสนามรบ'],
  /* mage : Pyroclast */
  fireball: ['Fireball', 'ลูกไฟ', 'Exploding fire orb that ignites.', 'ลูกไฟระเบิด ทำให้ติดไฟ'],
  flame_wall: ['Flame Wall', 'กำแพงเพลิง', 'Raise a wall of fire that burns anything crossing it.', 'สร้างกำแพงไฟเผาทุกสิ่งที่ผ่าน'],
  chain_light: ['Chain Lightning', 'สายฟ้าลูกโซ่', 'Lightning that leaps between enemies, shocking them.', 'สายฟ้ากระโดดระหว่างศัตรู ทำให้ช็อต'],
  fire_orbs: ['Orbiting Flames', 'เปลวไฟโคจร', 'Flame orbs circle you and burn whatever they touch.', 'ลูกไฟโคจรรอบตัว เผาทุกอย่างที่แตะ'],
  meteor: ['Meteor', 'อุกกาบาต', 'Call down a meteor after a short delay.', 'เรียกอุกกาบาตตกหลังหน่วงเวลา'],
  flame_breath: ['Dragon Breath', 'ลมหายใจมังกร', 'Channel a cone of flame in front of you.', 'พ่นเปลวเพลิงเป็นรูปพัดไปข้างหน้าต่อเนื่อง'],
  ball_lightning: ['Ball Lightning', 'สายฟ้าลูกกลม', 'A slow orb of lightning that zaps nearby enemies as it drifts.', 'ก้อนสายฟ้าลอยช้าๆ ปล่อยไฟฟ้าใส่ศัตรูใกล้ตัว'],
  searing_ray: ['Searing Ray', 'รังสีเพลิง', 'Channel a beam that burns the first enemy it touches. Follows your aim.', 'ยิงลำแสงเผาศัตรูตัวแรกที่โดน เล็งตามเมาส์ต่อเนื่อง'],
  thunderstorm: ['Thunderstorm', 'พายุฟ้าคะนอง', 'A storm cloud calls bolts down on enemies beneath it.', 'เมฆพายุเรียกสายฟ้าฟาดศัตรูเบื้องล่างไม่หยุด'],
  detonate: ['Detonate', 'จุดระเบิดสถานะ', 'Detonates burning, shocked, poisoned, bleeding or frozen enemies: each status adds heavy damage.', 'จุดชนวนศัตรูที่ติดไฟ ช็อต พิษ เลือดไหล หรือแข็ง แต่ละสถานะเพิ่มดาเมจแรง'],
  meteor_swarm: ['Meteor Swarm', 'ห่าอุกกาบาต', 'ULTIMATE. The sky tears open and a storm of meteors hammers the whole area.', 'อัลติเมต ท้องฟ้าฉีกขาด อุกกาบาตกระหน่ำทั้งพื้นที่'],
  /* mage : Frost & Arcane */
  ice_spikes: ['Ice Spikes', 'หอกน้ำแข็ง', 'A line of ice spikes erupts from the ground in front of you.', 'หอกน้ำแข็งพุ่งจากพื้นเป็นแนวตรงไปข้างหน้า'],
  frost_nova: ['Frost Nova', 'โนวาน้ำแข็ง', 'Freezing burst around you.', 'คลื่นน้ำแข็งรอบตัว ทำให้แข็ง'],
  blink: ['Blink', 'วาร์ป', 'Teleport a short distance toward the cursor, leaving a chilling burst behind.', 'เทเลพอร์ตระยะสั้นไปทางเมาส์ ทิ้งคลื่นเย็นไว้ที่เดิม'],
  arcane_barrier: ['Arcane Barrier', 'เกราะอาคม', 'A shield absorbs damage, then explodes when it breaks or fades.', 'โล่ดูดซับดาเมจ แล้วระเบิดเมื่อแตกหรือหมดเวลา'],
  gravity_well: ['Gravity Well', 'หลุมแรงโน้มถ่วง', 'Pull enemies into a point, then crush them in an implosion.', 'ดูดศัตรูเข้าหาจุดศูนย์กลาง แล้วบีบอัดระเบิด'],
  mana_siphon: ['Mana Siphon', 'ดูดมานา', 'Drain an enemy with a tether, turning its life into your mana.', 'ใช้สายดูดพลังชีวิตศัตรูกลับมาเป็นมานาของคุณ'],
  ice_prison: ['Ice Prison', 'คุกน้ำแข็ง', 'Encase several enemies in ice; the prison shatters violently.', 'ขังศัตรูหลายตัวในน้ำแข็ง แล้วระเบิดแตกกระจาย'],
  mirror_image: ['Mirror Images', 'ภาพสะท้อน', 'Conjure illusions of yourself that distract enemies and cast bolts.', 'สร้างภาพลวงตาเลียนแบบคุณ ล่อศัตรูและยิงเวท'],
  chrono_field: ['Chrono Field', 'สนามกาลเวลา', 'A dome where time crawls: enemies and their projectiles are slowed.', 'โดมที่เวลาเดินช้า ศัตรูและกระสุนในโดมช้าลงมาก'],
  glacial_aura: ['Glacial Aura', 'ออร่าธารน้ำแข็ง', 'A freezing aura follows you, chilling and hurting those who come close.', 'ออร่าเยือกแข็งตามตัว ทำให้ศัตรูที่เข้าใกล้ช้าลงและบาดเจ็บ'],
  absolute_zero: ['Absolute Zero', 'ศูนย์สัมบูรณ์', 'ULTIMATE. The world freezes: a vast pulse of cold locks everything in ice and then shatters it.', 'อัลติเมต โลกหยุดนิ่ง คลื่นความเย็นแช่แข็งทุกสิ่งแล้วทุบให้แตกสลาย']
};
const P = SB.PASSTXT = {
  combo_master: ['Combo Master', 'จอมคอมโบ', '+3% all damage per rank', 'ดาเมจ +3% ต่อแรงก์'], keen_edge: ['Keen Edge', 'คมดาบ', '+2% crit per rank', 'คริ +2% ต่อแรงก์'], quick_hands: ['Quick Hands', 'มือไว', '+3% attack speed per rank', 'ความเร็วโจมตี +3% ต่อแรงก์'], bloodthirst: ['Bloodthirst', 'กระหายเลือด', '+1% life leech per rank', 'ดูดเลือด +1% ต่อแรงก์'],
  iron_body: ['Iron Body', 'กายเหล็ก', '+6 Defense per rank', 'ป้องกัน +6 ต่อแรงก์'], tough_skin: ['Tough Skin', 'ผิวหนา', '+40 Max HP per rank', 'HP สูงสุด +40 ต่อแรงก์'], battle_hardened: ['Battle Hardened', 'ผ่านศึกหนัก', '+4% fire/ice/lightning resistance per rank', 'ต้านไฟ/น้ำแข็ง/สายฟ้า +4% ต่อแรงก์'], stalwart: ['Stalwart', 'มั่นคง', '+8 Magic Defense per rank', 'ป้องกันเวท +8 ต่อแรงก์'],
  eagle_eye: ['Eagle Eye', 'สายตาเหยี่ยว', '+3% crit per rank', 'คริ +3% ต่อแรงก์'], steady_hands: ['Steady Hands', 'มือนิ่ง', '+6% crit damage per rank', 'ดาเมจคริ +6% ต่อแรงก์'], quickdraw: ['Quickdraw', 'ชักไว', '+3% attack speed per rank', 'ความเร็วโจมตี +3% ต่อแรงก์'], deadeye: ['Deadeye', 'ตาเหยี่ยวมรณะ', '+5 Attack per rank', 'พลังโจมตี +5 ต่อแรงก์'],
  fleet_foot: ['Fleet Foot', 'เท้าลม', '+4% move speed per rank', 'ความเร็วเดิน +4% ต่อแรงก์'], thick_hide: ['Thick Hide', 'หนังหนา', '+35 Max HP per rank', 'HP สูงสุด +35 ต่อแรงก์'], survivalist: ['Survivalist', 'ผู้รอดชีวิต', '+2% dodge per rank', 'หลบหลีก +2% ต่อแรงก์'], forager: ['Forager', 'นักสำรวจ', '+3% experience per rank', 'EXP +3% ต่อแรงก์'],
  spell_power: ['Spell Power', 'พลังคาถา', '+6 Magic Attack per rank', 'พลังเวท +6 ต่อแรงก์'], pyromania: ['Pyromania', 'คลั่งไฟ', '+3% fire damage per rank', 'ดาเมจไฟ +3% ต่อแรงก์'], conduction: ['Conduction', 'ตัวนำ', '+3% lightning damage per rank', 'ดาเมจสายฟ้า +3% ต่อแรงก์'], ember_heart: ['Ember Heart', 'หัวใจถ่านร้อน', '+2% crit per rank', 'คริ +2% ต่อแรงก์'],
  arcane_mind: ['Arcane Mind', 'จิตอาคม', '+20 Max MP per rank', 'MP สูงสุด +20 ต่อแรงก์'], frostbite: ['Frostbite', 'น้ำแข็งกัด', '+3% ice damage per rank', 'ดาเมจน้ำแข็ง +3% ต่อแรงก์'], mana_flow: ['Mana Flow', 'ธารมานา', '+1.5% cooldown reduction per rank', 'ลดคูลดาวน์ +1.5% ต่อแรงก์'], ward: ['Ward', 'วอร์ด', '+6 Magic Defense per rank', 'ป้องกันเวท +6 ต่อแรงก์']
};
for (const id in T) if (D.SKILLS[id]) { const t = T[id]; D.SKILLS[id].name = { en: t[0], th: t[1] }; D.SKILLS[id].desc = { en: t[2], th: t[3] }; }
for (const id in P) if (D.PASSIVES[id]) { const t = P[id]; D.PASSIVES[id].name = { en: t[0], th: t[1] }; D.PASSIVES[id].desc = { en: t[2], th: t[3] }; }

/* ---- UI strings ---- */
const A = (k, en, th) => { S[k] = [en, th]; };
A('st_points', 'Points Available', 'แต้มสกิลที่เหลือ'); A('st_spent', 'Points spent in', 'แต้มที่ใช้ใน');
A('st_reset', 'Reset all', 'รีเซ็ตทั้งหมด'); A('st_resetq', 'Reset all skills and refund every point?', 'รีเซ็ตสกิลทั้งหมดและคืนแต้มทั้งหมด?');
A('st_rank', 'Rank', 'แรงก์'); A('st_next', 'Next rank', 'แรงก์ถัดไป'); A('st_now', 'Current', 'ปัจจุบัน'); A('st_req', 'Requires', 'ต้องการ');
A('st_lvreq', 'Character level', 'เลเวลตัวละคร'); A('st_prereq', 'Learn first', 'ต้องเรียนก่อน'); A('st_need', 'points in this tree', 'แต้มในสายนี้');
A('st_cost', 'Cost', 'ค่าใช้'); A('st_sp', 'SP', 'แต้ม'); A('st_ult', 'ULTIMATE', 'อัลติเมต'); A('st_passive', 'Passive', 'พาสซีฟ'); A('st_active', 'Active', 'แอคทีฟ');
A('st_hint', 'Left-click: +1 point · Right-click: -1 point (free) · Drag a skill to the hotbar, or click it and press 1-8', 'คลิกซ้าย +1 แต้ม · คลิกขวา -1 แต้ม (ฟรี) · ลากสกิลไปแถบลัด หรือคลิกแล้วกด 1-8');
A('st_assign', 'Assigned to slot', 'ใส่ช่องลัดแล้ว'); A('st_pick', 'Press 1-8 to place the selected skill on the hotbar', 'กด 1-8 เพื่อใส่สกิลที่เลือกในแถบลัด');
A('st_nosp', 'No skill points left', 'แต้มสกิลไม่พอ'); A('st_locked', 'Locked', 'ล็อก'); A('st_blocked', 'Another skill depends on this one', 'มีสกิลอื่นต้องพึ่งสกิลนี้');
A('st_maxed', 'Max rank', 'แรงก์สูงสุด'); A('st_mp', 'MP', 'MP'); A('st_cd', 'Cooldown', 'คูลดาวน์'); A('st_dmg', 'Damage', 'ดาเมจ'); A('st_dur', 'Duration', 'ระยะเวลา'); A('st_area', 'Area', 'พื้นที่');
A('st_ele', 'Element', 'ธาตุ'); A('st_hits', 'Hits', 'จำนวนครั้ง'); A('st_range', 'Range', 'ระยะ'); A('st_free', 'Free starter skill', 'สกิลเริ่มต้นฟรี');
A('st_ultbanner', 'ULTIMATE', 'อัลติเมต'); A('st_capacity', 'You earn {n} points by Lv60 (4/level up to Lv30, then 1/level); the trees hold {m}.', 'ได้แต้มรวม {n} ภายใน Lv60 (4 ต่อเลเวลถึง Lv30 แล้วเลเวลละ 1) สายสกิลรวม {m}');
A('st_full', 'Hotbar slot', 'ช่องแถบลัด'); A('parry', 'PARRY', 'ปัด!');
})();
