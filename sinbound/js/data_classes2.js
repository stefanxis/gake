/* SINBOUND data_classes2: three more classes — Cloistered Nun (priest), Assassin, Fist Monk.
   22 active skills (2 trees x (10 + ultimate)) and 8 passives each, class weapons (mace / katar / fist) with tier families,
   weapon-type table entries, starter weapons and bot skill lists. Every skill reuses an executor `kind` of combat.js, so visuals and rules
   come for free; only data lives here. Texts (EN/TH) are part of the rows. Loaded after data_skills.js. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, L = (en, th) => ({ en, th });
const S = D.SKILLS, PS = D.PASSIVES;
const TXT = SB.SKTXT = SB.SKTXT || {}, PTXT = SB.PASSTXT = SB.PASSTXT || {};

/* ---------- weapon types ---------- */
Object.assign(D.WTYPE, {
  mace: { reach: 32, arc: 120, mul: [1, 1, 1.5], dur: 0.42, mag: true, name: L('Mace', 'กระบอง') },
  katar: { reach: 24, arc: 80, mul: [0.7, 0.7, 1.15], dur: 0.24, mag: false, name: L('Katar', 'กาตาร์') },
  fist: { reach: 22, arc: 100, mul: [0.85, 0.85, 0.85, 1.5], dur: 0.3, mag: false, name: L('Fist Weapon', 'อาวุธหมัด') }
});
D.STARTER.priest = 'mace_1'; D.STARTER.assassin = 'katar_1'; D.STARTER.monk = 'fist_1';

/* ---------- class weapons (+ the same tier families as every other weapon) ---------- */
const wp = (id, wtype, ilvl, en, th, base) => ({ id, slot: 'weapon', wtype, ilvl, name: { en, th }, base });
const NEW_BASES = [
  wp('mace_1', 'mace', 1, 'Pilgrim Mace', 'กระบองผู้แสวงบุญ', { atk: 0, matk: 10, aspd: 0.9 }), wp('mace_10', 'mace', 10, 'Blessed Flail', 'กระบองอวยพร', { atk: 0, matk: 30, aspd: 0.9 }), wp('mace_20', 'mace', 20, 'Seraphic Scepter', 'คทาเซราฟิม', { atk: 0, matk: 64, aspd: 0.9 }),
  wp('katar_1', 'katar', 1, 'Rusted Katar', 'กาตาร์ขึ้นสนิม', { atk: 9, matk: 0, aspd: 1.25 }), wp('katar_10', 'katar', 10, 'Nightfang Katar', 'กาตาร์เขี้ยวราตรี', { atk: 28, matk: 0, aspd: 1.25 }), wp('katar_20', 'katar', 20, 'Viper Katar', 'กาตาร์งูพิษ', { atk: 60, matk: 0, aspd: 1.25 }),
  wp('fist_1', 'fist', 1, 'Wrapped Fists', 'ผ้าพันหมัด', { atk: 10, matk: 0, aspd: 1.05 }), wp('fist_10', 'fist', 10, 'Iron Knuckles', 'นวมเหล็ก', { atk: 30, matk: 0, aspd: 1.05 }), wp('fist_20', 'fist', 20, 'Dragonbone Gauntlets', 'ถุงมือกระดูกมังกร', { atk: 62, matk: 0, aspd: 1.05 })
];
const byId = {}; for (const b of D.baseItems) byId[b.id] = b;
for (const b of NEW_BASES) if (!byId[b.id]) { D.baseItems.push(b); byId[b.id] = b; }
try {
  const fams = { mace: ['mace_20', 'Warmace', 'กระบองศึก'], katar: ['katar_20', 'Katar', 'กาตาร์'], fist: ['fist_20', 'War Gauntlets', 'นวมศึก'] };
  for (const T of D.ITEM_TIERS) for (const f in fams) {
    const ref = byId[fams[f][0]]; if (!ref) continue; const k = Math.pow(T[0] / ref.ilvl, 1.05), base = {};
    for (const s in ref.base) base[s] = s === 'aspd' ? ref.base[s] : Math.round(ref.base[s] * k);
    const nb = { id: f + '_' + T[0], slot: ref.slot, wtype: ref.wtype, ilvl: T[0], tier: true, fam: ref.id, tint: T[3], name: { en: T[1] + ' ' + fams[f][1], th: fams[f][2] + T[2] }, base };
    if (!byId[nb.id]) { D.baseItems.push(nb); byId[nb.id] = nb; }
  }
} catch (e) { console.error('class2 tiers', e); }

/* ---------- classes ---------- */
D.CLASSES.priest = { name: L('Cloistered Nun', 'นักบวชแม่ชี'), desc: L('Holy battle-nun: smites with light, heals herself and shields the fight.', 'แม่ชีนักรบศักดิ์สิทธิ์ ฟาดด้วยแสง ฟื้นฟูตนเอง และสร้างเกราะคุ้มกันสนามรบ'),
  color: '#f2dc8a', base: { str: 3, dex: 4, int: 7, vit: 6, wis: 9, luk: 3 }, grow: { wis: 1, int: 0.6, vit: 0.4 }, pref: ['mace', 'staff'], skills: [], passives: [] };
D.CLASSES.assassin = { name: L('Assassin', 'นักฆ่า'), desc: L('Shadow killer: huge crits, bleeds, poison and vanishing tricks.', 'นักฆ่าเงามืด คริติคอลรุนแรง เลือดไหล พิษ และกลวิธีหายตัว'),
  color: '#a974e8', base: { str: 5, dex: 10, int: 2, vit: 4, wis: 2, luk: 7 }, grow: { dex: 1, luk: 0.6, str: 0.4 }, pref: ['katar', 'dagger'], skills: [], passives: [] };
D.CLASSES.monk = { name: L('Fist Monk', 'นักพรตหมัด'), desc: L('Unarmed ascetic: relentless combos, chi waves and an unbreakable inner spirit.', 'นักพรตสายหมัด คอมโบไม่หยุด คลื่นชี่ และจิตวิญญาณที่ไม่มีวันแตก'),
  color: '#f0a43c', base: { str: 7, dex: 6, int: 2, vit: 8, wis: 4, luk: 4 }, grow: { str: 0.7, dex: 0.4, vit: 0.8 }, pref: ['fist'], skills: [], passives: [] };

/* ---------- skills ----------
   row = [role, id, en, th, descEn, descTh, charLevel, maxRank, kind, params]  (see data_skills.js for the meaning of role slots r1..r10 + ult) */
function def(cls, tree, row) {
  const [role, id, en, th, de, dt, lv, max, kind, p] = row;
  S[id] = Object.assign({ cls, tree, role, lv, max, kind, name: L(en, th), desc: L(de, dt) }, p);
  TXT[id] = [en, th, de, dt];
}
const ROWS = {
  priest: {
    a: [
      ['r1', 'holy_smite', 'Holy Smite', 'ฟาดศักดิ์สิทธิ์', 'Hurl a bolt of light that pierces several enemies.', 'ยิงลูกแสงทะลุศัตรูหลายตัว', 1, 5, 'proj', { speed: 200, n: 1, pierce: 1, mul: 2.3, ele: 'light', mag: true, cd: 2.8, mp: 8, cast: 0.2, mod: { pierce: 2 } }],
      ['r2', 'holy_nova', 'Holy Nova', 'โนวาศักดิ์สิทธิ์', 'A burst of radiance around you that sears every nearby foe.', 'คลื่นแสงรอบตัว แผดเผาศัตรูใกล้ๆ ทุกตัว', 3, 5, 'nova', { r: 56, mul: 1.9, ele: 'light', mag: true, cd: 7, mp: 16, cast: 0.22, mod: { r: 1.3 } }],
      ['r3', 'divine_judgment', 'Divine Judgment', 'การพิพากษาแห่งสวรรค์', 'Call a pillar of light on the target spot after a short delay; heavy stagger.', 'เรียกลำแสงลงตรงจุดเป้าหมายหลังหน่วงสั้นๆ ศัตรูเซหนัก', 5, 5, 'ground', { rng: 100, r: 30, delay: 0.6, mul: 3.6, ele: 'light', mag: true, stag: 1, cd: 8, mp: 16, cast: 0.3, mod: { r: 1.3 } }],
      ['r4', 'searing_light', 'Searing Light', 'แสงแผดเผา', 'Channel a beam of light that burns everything in a line.', 'รวบรวมลำแสงแผดเผาทุกสิ่งในแนวตรง', 8, 5, 'beam', { len: 140, dur: 1.4, tick: 0.2, mul: 0.7, ele: 'light', mag: true, cd: 11, mp: 20, cast: 0.2, mod: { len: 1.25, dur: 1.3 } }],
      ['r5', 'chains_of_faith', 'Chains of Faith', 'โซ่แห่งศรัทธา', 'Lightning of faith leaps between enemies.', 'สายฟ้าแห่งศรัทธากระโดดข้ามไปมาระหว่างศัตรู', 11, 5, 'chain', { n: 4, range: 72, mul: 1.9, ele: 'light', mag: true, cd: 7, mp: 16, cast: 0.2, mod: { n: 3 } }],
      ['r6', 'rebuke', 'Rebuke', 'ตำหนิโทษ', 'A crushing mace blow that stuns what it hits.', 'ฟาดกระบองหนักๆ ทำให้ศัตรูมึนงง', 14, 5, 'arc', { r: 38, arc: 120, mul: 2.4, ele: 'light', mag: true, kb: 70, stun: 0.8, cd: 6, mp: 12, cast: 0.2, mod: { r: 1.3 } }],
      ['r7', 'consecrated_ground', 'Consecrated Ground', 'ผืนดินศักดิ์สิทธิ์', 'Sanctify an area; light keeps scorching those inside.', 'ทำให้พื้นที่เป็นแดนศักดิ์สิทธิ์ แสงเผาผลาญผู้อยู่ข้างในต่อเนื่อง', 17, 5, 'storm', { rng: 100, r: 60, dur: 6, tick: 0.5, mul: 0.9, ele: 'light', mag: true, cd: 22, mp: 28, cast: 0.3, mod: { r: 1.25, dur: 1.3 } }],
      ['r8', 'halo_spheres', 'Halo Spheres', 'ลูกแสงรัศมี', 'Orbs of holy light circle you, burning whoever touches them.', 'ลูกแสงหมุนรอบตัว เผาผู้ที่สัมผัส', 20, 5, 'orbit', { n: 3, orr: 26, dur: 10, mul: 1.0, ele: 'light', mag: true, cd: 22, mp: 20, cast: 0.2, mod: { n: 1 } }],
      ['r9', 'pillars_of_light', 'Pillars of Light', 'เสาแสง', 'A row of light pillars erupts forward.', 'เสาแสงพุ่งขึ้นเป็นแถวไปข้างหน้า', 23, 5, 'spikes', { n: 6, sp: 18, gap: 0.09, mul: 1.7, ele: 'light', mag: true, kb: 25, cd: 9, mp: 20, cast: 0.2, mod: { n: 2 } }],
      ['r10', 'zealots_vow', "Zealot's Vow", 'คำปฏิญาณผู้ศรัทธา', 'Offer some of your blood for a surge of power: +25% damage, +15% crit.', 'สละเลือดบางส่วนแลกพลัง ดาเมจ +25% คริ +15%', 26, 3, 'buff', { buff: { allDmg: 25, crit: 15 }, dur: 10, hpCost: 0.12, cd: 34, mp: 20, cast: 0.15, mod: { dur: 1.4 } }],
      ['ult', 'heavens_lance', "Heaven's Lance", 'หอกสวรรค์', 'ULTIMATE. Charge, then fire a colossal lance of light that obliterates a line and bursts at its end.', 'อัลติเมต รวบรวมพลังแล้วยิงหอกแสงยักษ์ทะลวงเป็นแนว ระเบิดที่ปลายทาง', 30, 3, 'sunpiercer', { len: 380, w: 16, mul: 28, er: 48, emul: 12, ele: 'light', mag: true, cd: 100, mp: 72, cast: 0.85, ult: true, mod: { len: 1.15 } }]
    ],
    b: [
      ['r1', 'mending_light', 'Mending Light', 'แสงเยียวยา', 'Heal a portion of your life over a few seconds.', 'ฟื้นฟูพลังชีวิตส่วนหนึ่งในไม่กี่วินาที', 2, 5, 'heal', { pct: 0.35, dur: 4, cd: 9, mp: 14, cast: 0.2, mod: { pct: 1.3 } }],
      ['r2', 'aegis_blessing', 'Blessing of Aegis', 'พรแห่งอีจิส', 'Bless yourself: +14 defense and magic defense for a long time.', 'อวยพรตนเอง ป้องกัน +14 และต้านเวท +14 เป็นเวลานาน', 4, 5, 'buff', { buff: { def: 14, mdef: 14 }, dur: 16, cd: 24, mp: 16, cast: 0.2, mod: { dur: 1.4 } }],
      ['r3', 'sanctuary', 'Sanctuary', 'แดนสงบ', 'Plant a holy banner: those inside it gain defense and damage.', 'ปักธงศักดิ์สิทธิ์ ผู้อยู่ในรัศมีได้ป้องกันและดาเมจเพิ่ม', 6, 5, 'banner', { r: 64, dur: 10, buff: { def: 10, allDmg: 10 }, cd: 26, mp: 22, cast: 0.2, mod: { r: 1.3, dur: 1.3 } }],
      ['r4', 'aegis_prayer', 'Aegis Prayer', 'ภาวนาอีจิส', 'Kneel in prayer: massively reduce damage from the front for a few seconds.', 'คุกเข่าภาวนา ลดความเสียหายจากด้านหน้าอย่างมากชั่วครู่', 9, 3, 'guard', { dur: 4, red: 0.65, cd: 16, mp: 12, cast: 0.1, mod: { dur: 1.4 } }],
      ['r5', 'purifying_ward', 'Purifying Ward', 'เกราะชำระล้าง', 'A shield absorbs damage, then bursts in holy light when it breaks or fades.', 'โล่ดูดซับดาเมจ แล้วระเบิดเป็นแสงเมื่อแตกหรือหมดเวลา', 12, 3, 'barrier', { pct: 0.25, dur: 8, r: 50, mul: 1.8, ele: 'light', mag: true, cd: 20, mp: 22, cast: 0.2, mod: { pct: 1.3 } }],
      ['r6', 'wing_step', 'Wing Step', 'ก้าวปีกนางฟ้า', 'Dash on feathered light through enemies, untouchable for a moment.', 'พุ่งไปบนแสงขนนก ทะลุศัตรู อมตะชั่วครู่', 15, 5, 'dash', { dist: 80, mul: 0.9, ele: 'light', mag: true, cd: 7, mp: 10, inv: true, cast: 0.05, mod: { mul: 1.3 } }],
      ['r7', 'rejuvenation', 'Rejuvenation', 'คืนชีวิตา', 'A slow, powerful heal over time.', 'ฟื้นฟูต่อเนื่องแรงกว่าแต่ช้ากว่า', 18, 5, 'heal', { pct: 0.55, dur: 8, cd: 26, mp: 24, cast: 0.2, mod: { pct: 1.3 } }],
      ['r8', 'hymn_of_light', 'Hymn of Light', 'บทสวดแห่งแสง', 'A singing aura follows you, scorching and slowing nearby enemies.', 'ออร่าบทสวดตามตัว แผดเผาและทำให้ศัตรูใกล้ๆ ช้าลง', 21, 3, 'aura', { r: 46, dur: 10, tick: 0.5, mul: 0.6, slow: 0.3, ele: 'light', mag: true, cd: 26, mp: 22, cast: 0.2, mod: { r: 1.25, dur: 1.3 } }],
      ['r9', 'binding_prayer', 'Binding Prayer', 'คำภาวนาพันธนาการ', 'Bind several enemies in light; the prison bursts when it ends.', 'พันธนาการศัตรูหลายตัวด้วยแสง แล้วระเบิดเมื่อหมดเวลา', 24, 5, 'prison', { rng: 140, area: 90, n: 3, dur: 2.2, mul: 3, ele: 'light', mag: true, cd: 16, mp: 24, cast: 0.25, mod: { n: 2, dur: 1.3 } }],
      ['r10', 'wrath_mantle', 'Mantle of Retribution', 'ผ้าคลุมแห่งการลงทัณฑ์', 'Reflect part of every blow back at the attacker.', 'สะท้อนความเสียหายส่วนหนึ่งกลับไปยังผู้โจมตี', 27, 3, 'thorns', { dur: 8, refl: 0.7, cd: 22, mp: 16, cast: 0.12, mod: { dur: 1.4 } }],
      ['ult', 'seraphs_descent', "Seraph's Descent", 'เซราฟิมลงมา', 'ULTIMATE. Become a radiant seraph: huge defense and damage, light pulses and a shockwave on arrival.', 'อัลติเมต กลายเป็นเซราฟิมเรืองรอง ป้องกันและดาเมจสูงมาก ปล่อยคลื่นแสงเป็นจังหวะ', 24, 3, 'avatar', { dur: 14, buff: { def: 25, allDmg: 25, aspd: 10, move: 10 }, pulse: 1.4, r: 66, mul: 4.5, nr: 84, nmul: 9, ele: 'light', mag: true, cd: 100, mp: 60, cast: 0.35, ult: true, mod: { dur: 1.3 } }]
    ]
  },
  assassin: {
    a: [
      ['r1', 'shadow_slash', 'Shadow Slash', 'ฟันเงา', 'A fast double-bladed sweep in front of you.', 'ฟาดสองใบมีดอย่างรวดเร็วด้านหน้า', 1, 5, 'arc', { r: 30, arc: 100, mul: 2.0, cd: 2.8, mp: 6, kb: 20, cast: 0.15, mod: { r: 1.3 } }],
      ['r2', 'shadow_step', 'Shadow Step', 'ก้าวเงา', 'Vanish and reappear a short way ahead, cutting through enemies.', 'หายตัวแล้วโผล่ข้างหน้า ตัดผ่านศัตรู', 3, 5, 'dash', { dist: 90, mul: 1.7, cd: 5, mp: 8, inv: true, cast: 0.05, ele: 'dark', mod: { mul: 1.3 } }],
      ['r3', 'gouge', 'Gouge', 'แทงเจาะ', 'A deep thrust that leaves a bleeding wound.', 'แทงลึกทิ้งบาดแผลเลือดไหล', 5, 5, 'thrust', { len: 70, w: 8, mul: 2.6, status: 'bleed', sc: 0.8, kb: 20, cd: 5, mp: 10, cast: 0.12, mod: { len: 1.3 } }],
      ['r4', 'knife_fan', 'Knife Fan', 'พัดมีด', 'Throw a fan of throwing knives.', 'ปาพัดมีดพุ่งเป็นรูปพัด', 8, 5, 'proj', { speed: 260, n: 7, spread: 50, pierce: 0, mul: 0.9, cd: 7, mp: 14, cast: 0.15, mod: { n: 2 } }],
      ['r5', 'shade_rush', 'Shade Rush', 'พุ่งเงา', 'Blink between nearby enemies, striking each in a rapid flurry.', 'วาร์ปไปรอบศัตรูใกล้ๆ ฟันรัวเร็ว ไม่โดนโจมตีระหว่างนั้น', 11, 3, 'flurry', { hits: 5, gap: 0.1, rng: 140, mul: 1.0, cd: 14, mp: 22, cast: 0.1, mod: { hits: 2 } }],
      ['r6', 'crescent_rend', 'Crescent Rend', 'ฉีกจันทร์เสี้ยว', 'Two crossing slashes that open deep wounds.', 'ฟันไขว้สองครั้งทิ้งแผลลึก', 14, 5, 'xslash', { r: 34, arc: 100, mul: 1.6, status: 'bleed', sc: 1, cd: 6, mp: 12, cast: 0.15, mod: { r: 1.25 } }],
      ['r7', 'deathblow', 'Deathblow', 'ดับชีพ', 'A slow wind-up for a single devastating stab.', 'ง้างช้าๆ แล้วแทงครั้งเดียวรุนแรงมาก', 17, 5, 'thrust', { len: 60, w: 10, mul: 5.5, stag: 1, kb: 30, cd: 12, mp: 20, cast: 0.35, mod: { len: 1.25 } }],
      ['r8', 'razor_dance', 'Razor Dance', 'ระบำใบมีด', 'Spin in place, slashing everything around you again and again.', 'หมุนตัวฟันทุกสิ่งรอบตัวติดๆ กัน', 20, 5, 'spin', { r: 32, hits: 5, gap: 0.12, mul: 0.75, kb: 15, cd: 10, mp: 18, cast: 0.1, mod: { hits: 2 } }],
      ['r9', 'death_mark', 'Death Mark', 'ตราประหาร', 'Mark a target: it takes +35% damage from all sources.', 'ติดตราเป้าหมาย ทำให้รับดาเมจเพิ่ม 35% จากทุกแหล่ง', 23, 3, 'mark', { rng: 180, dur: 8, amp: 0.35, cd: 14, mp: 12, cast: 0.15, mod: { dur: 1.4 } }],
      ['r10', 'killing_spree', 'Killing Spree', 'อาละวาดสังหาร', 'Whip yourself into a frenzy: +30% attack speed, +20% crit, +30% crit damage.', 'คลั่งสังหาร ความเร็วโจมตี +30% คริ +20% คริดาเมจ +30%', 26, 3, 'buff', { buff: { aspd: 30, crit: 20, critDmg: 30 }, dur: 9, cd: 32, mp: 14, cast: 0.15, mod: { dur: 1.4 } }],
      ['ult', 'thousand_shadows', 'Thousand Shadows', 'พันเงาสังหาร', 'ULTIMATE. Become many shadows, cutting down every enemy nearby in a blur, then a final flaying burst.', 'อัลติเมต กลายเป็นพันเงา ฟันศัตรูรอบตัวไม่ทันตั้งตัว ปิดท้ายด้วยแรงระเบิดสุดท้าย', 30, 3, 'bladedance', { hits: 14, gap: 0.15, rng: 180, mul: 3.6, fr: 70, fmul: 18, cd: 90, mp: 70, cast: 0.3, ult: true, mod: { hits: 4 } }]
    ],
    b: [
      ['r1', 'venom_dart', 'Venom Dart', 'ลูกดอกพิษ', 'A poisoned dart that leaves a toxic cloud where it lands.', 'ลูกดอกอาบพิษ ทิ้งหมอกพิษที่จุดตก', 2, 5, 'proj', { speed: 250, n: 1, pierce: 0, mul: 1.5, ele: 'poison', status: 'poison', cloud: 22, clouddur: 3, cd: 4, mp: 8, cast: 0.18, mod: { cloud: 1.3 } }],
      ['r2', 'caltrops', 'Caltrops', 'ตะปูเรือใบ', 'Scatter spikes: enemies that step on them are hurt and slowed.', 'โปรยตะปูเหล็ก ศัตรูที่เหยียบจะบาดเจ็บและช้าลง', 4, 5, 'ground', { rng: 90, r: 30, delay: 0.9, mul: 2.4, status: 'slow', trap: true, cd: 7, mp: 10, cast: 0.2, mod: { r: 1.3 } }],
      ['r3', 'smoke_bomb', 'Smoke Bomb', 'ระเบิดควัน', 'Throw down smoke and slip away: your next attacks deal bonus damage while unseen.', 'โยนควันแล้วหายตัว การโจมตีถัดไปแรงขึ้นขณะไม่ถูกเห็น', 6, 3, 'vanish', { dist: 60, dur: 3, bonus: 0.7, cd: 18, mp: 14, cast: 0.1, mod: { dur: 1.4 } }],
      ['r4', 'toxic_cloud', 'Toxic Cloud', 'หมอกพิษ', 'Release a lingering cloud that poisons everything inside.', 'ปล่อยหมอกพิษค้างอยู่ ทำให้ทุกตัวข้างในติดพิษ', 9, 5, 'ground', { rng: 100, r: 44, delay: 0.3, ticks: 6, gap: 0.4, mul: 0.8, ele: 'poison', status: 'poison', sc: 0.8, cd: 14, mp: 22, cast: 0.25, mod: { r: 1.25 } }],
      ['r5', 'garrote', 'Garrote', 'เชือกรัดคอ', 'Strangle a nearby enemy with a cord, draining its life into energy.', 'รัดคอศัตรูใกล้ๆ ด้วยเชือก ดูดพลังชีวิตกลับเป็นพลังงาน', 12, 5, 'siphon', { rng: 80, dur: 2, tick: 0.25, mul: 0.9, mpt: 2, ele: 'dark', cd: 12, mp: 8, cast: 0.15, mod: { dur: 1.3 } }],
      ['r6', 'snare_trap', 'Snare Trap', 'กับดักตาข่าย', 'Hide a snare: the first enemy to step on it is rooted and bleeds.', 'ซ่อนกับดัก ศัตรูตัวแรกที่เหยียบถูกตรึงและเลือดไหล', 15, 5, 'trap', { fx: 'bear', rng: 90, tr: 15, life: 25, mul: 4.0, root: 2.4, status: 'bleed', cd: 10, mp: 12, cast: 0.2, mod: { root: 1.4 } }],
      ['r7', 'blinding_dust', 'Blinding Dust', 'ผงตาบอด', 'Throw dust in every nearby face: stunned for a moment.', 'สาดผงใส่หน้าศัตรูใกล้ๆ ทุกตัว ทำให้มึนงงชั่วครู่', 18, 5, 'nova', { r: 50, mul: 0.7, stun: 1.5, cd: 14, mp: 12, cast: 0.15, mod: { r: 1.3 } }],
      ['r8', 'shadow_doubles', 'Shadow Doubles', 'เงาแฝด', 'Summon shadowy doubles that distract enemies and strike from behind.', 'สร้างเงาแฝดล่อศัตรูและโจมตีจากด้านหลัง', 21, 3, 'summon', { type: 'clone', n: 2, dur: 10, rate: 1.2, mul: 0.9, ele: 'dark', cd: 40, mp: 28, cast: 0.25, mod: { n: 1 } }],
      ['r9', 'venom_coat', 'Venom Coat', 'อาบพิษใบมีด', 'Coat your blades: +15% damage and +8% life leech.', 'อาบพิษใบมีด ดาเมจ +15% ดูดเลือด +8%', 24, 3, 'buff', { buff: { allDmg: 15, leech: 8 }, dur: 12, cd: 26, mp: 14, cast: 0.15, mod: { dur: 1.4 } }],
      ['r10', 'pounce', 'Pounce', 'กระโจนล่า', 'Leap onto the target area and strike it hard.', 'กระโจนใส่พื้นที่เป้าหมายแล้วฟันหนัก', 27, 5, 'leap', { dist: 100, r: 26, mul: 3.2, stag: 1, kb: 30, cd: 12, mp: 16, cast: 0.1, mod: { r: 1.25 } }],
      ['ult', 'rain_of_daggers', 'Rain of Daggers', 'ห่าฝนมีดสั้น', 'ULTIMATE. Fling poisoned daggers into the sky; they fall in a deadly volley across the target area.', 'อัลติเมต ปามีดอาบพิษขึ้นฟ้า ตกลงมาเป็นห่าฝนทั่วพื้นที่เป้าหมาย', 26, 3, 'swarm', { rng: 120, n: 10, span: 4, r: 28, area: 120, delay: 0.8, mul: 5, ele: 'poison', status: 'poison', cd: 100, mp: 76, cast: 0.45, ult: true, mod: { n: 3 } }]
    ]
  },
  monk: {
    a: [
      ['r1', 'palm_strike', 'Palm Strike', 'ฝ่ามือกระแทก', 'A quick open-palm blow that shoves enemies back.', 'ฝ่ามือเร็วกระแทกศัตรูถอยหลัง', 1, 5, 'arc', { r: 28, arc: 90, mul: 2.1, kb: 50, cd: 2.5, mp: 5, cast: 0.14, mod: { r: 1.3 } }],
      ['r2', 'flying_kick', 'Flying Kick', 'เตะทะยานฟ้า', 'Launch yourself forward with a kick that tramples through enemies.', 'พุ่งตัวเตะผ่านศัตรูไปข้างหน้า', 3, 5, 'dash', { dist: 84, mul: 1.8, cd: 5, mp: 8, inv: true, cast: 0.05, mod: { mul: 1.3 } }],
      ['r3', 'chi_wave', 'Chi Wave', 'คลื่นชี่', 'Release a wave of chi that pierces many enemies.', 'ปล่อยคลื่นชี่ทะลุศัตรูหลายตัว', 5, 5, 'proj', { speed: 210, n: 1, pierce: 4, mul: 2.2, ele: 'light', cd: 3, mp: 8, cast: 0.16, mod: { pierce: 2 } }],
      ['r4', 'whirling_fists', 'Whirling Fists', 'หมัดวนพายุ', 'Spin, striking all around you with a storm of fists.', 'หมุนตัวต่อยพายุหมัดรอบตัว', 8, 5, 'spin', { r: 34, hits: 6, gap: 0.1, mul: 0.7, kb: 20, cd: 9, mp: 16, cast: 0.1, mod: { hits: 2 } }],
      ['r5', 'sweeping_kick', 'Sweeping Kick', 'เตะกวาด', 'A wide low kick that knocks down a whole crowd.', 'เตะกวาดกว้าง ปัดศัตรูล้มเป็นกลุ่ม', 11, 5, 'arc', { r: 44, arc: 200, mul: 1.9, kb: 60, stag: 1, cd: 6, mp: 12, cast: 0.18, mod: { r: 1.25 } }],
      ['r6', 'earth_slam', 'Earth Slam', 'ทุบพสุธา', 'Slam the ground; the shock bursts at the target spot.', 'ทุบพื้นให้แรงสั่นสะเทือนระเบิดตรงจุดเป้าหมาย', 14, 5, 'ground', { rng: 60, r: 34, delay: 0.35, mul: 3.4, stag: 1, cd: 8, mp: 14, cast: 0.25, mod: { r: 1.3 } }],
      ['r7', 'dragon_palm', 'Dragon Palm', 'ฝ่ามือมังกร', 'Thrust out a dragon-shaped wave of force.', 'ปล่อยคลื่นแรงรูปมังกรพุ่งไปข้างหน้า', 17, 5, 'wave', { len: 160, speed: 200, w: 22, mul: 2.4, kb: 80, stag: 1, cd: 9, mp: 16, cast: 0.22, mod: { len: 1.3 } }],
      ['r8', 'hundred_fists', 'Hundred Fists', 'ร้อยหมัดพิฆาต', 'Blur between enemies, landing a flurry of punches.', 'วาร์ปรอบศัตรูต่อยรัวเป็นร้อยหมัด', 20, 5, 'flurry', { hits: 7, gap: 0.09, rng: 130, mul: 0.9, cd: 14, mp: 22, cast: 0.1, mod: { hits: 3 } }],
      ['r9', 'tiger_pounce', 'Tiger Pounce', 'เสือกระโจน', 'Leap and crash down like a tiger, staggering foes.', 'กระโจนลงเหมือนเสือ ศัตรูเซ', 23, 5, 'leap', { dist: 96, r: 32, mul: 3, stag: 1, kb: 40, cd: 10, mp: 15, cast: 0.1, mod: { r: 1.25 } }],
      ['r10', 'tiger_fury', 'Fury of the Tiger', 'พิโรธพยัคฆ์', 'Channel a tiger spirit: +30% attack speed, +15% damage, +10% crit.', 'เรียกวิญญาณพยัคฆ์ ความเร็วโจมตี +30% ดาเมจ +15% คริ +10%', 26, 3, 'buff', { buff: { aspd: 30, allDmg: 15, crit: 10 }, dur: 9, cd: 30, mp: 12, cast: 0.15, mod: { dur: 1.4 } }],
      ['ult', 'nine_dragon_fist', 'Nine Dragon Fist', 'หมัดเก้ามังกร', 'ULTIMATE. Nine spirit dragons burst from your fist and tear through everything ahead.', 'อัลติเมต เก้ามังกรวิญญาณพุ่งออกจากหมัดฉีกทุกสิ่งข้างหน้า', 30, 3, 'stampede', { n: 7, speed: 210, len: 260, w: 16, mul: 8.5, kb: 40, cd: 90, mp: 62, cast: 0.4, ult: true, mod: { n: 2 } }]
    ],
    b: [
      ['r1', 'qi_burst', 'Qi Burst', 'ชี่ระเบิด', 'Hurl a ball of chi that explodes on impact.', 'ปาลูกพลังชี่ ระเบิดเมื่อชนเป้า', 2, 5, 'proj', { speed: 170, n: 1, pierce: 0, explode: 24, mul: 2.2, ele: 'light', cd: 3.5, mp: 9, cast: 0.2, mod: { explode: 1.4 } }],
      ['r2', 'meditation', 'Meditation', 'สมาธิ', 'Sit in calm focus and recover life steadily.', 'นั่งสมาธิ ฟื้นฟูพลังชีวิตอย่างต่อเนื่อง', 4, 5, 'heal', { pct: 0.4, dur: 5, cd: 20, mp: 10, cast: 0.15, mod: { pct: 1.3 } }],
      ['r3', 'diamond_body', 'Diamond Body', 'กายาเพชร', 'Harden your body: heavy damage reduction from the front.', 'ทำให้ร่างกายแข็งดุจเพชร ลดดาเมจจากด้านหน้ามาก', 6, 3, 'guard', { dur: 5, red: 0.55, cd: 14, mp: 10, cast: 0.1, mod: { dur: 1.4 } }],
      ['r4', 'palm_counter', 'Palm Counter', 'ฝ่ามือสวนกลับ', 'Raise a guard: the next blow is turned into a powerful counter-palm.', 'ตั้งท่าป้องกัน การโจมตีถัดไปจะถูกสวนด้วยฝ่ามือรุนแรง', 9, 3, 'counter', { dur: 1.4, r: 44, arc: 150, mul: 3.2, kb: 60, stag: 1, cd: 13, mp: 14, cast: 0.1, mod: { dur: 1.5 } }],
      ['r5', 'spirit_aura', 'Spirit Aura', 'ออร่าวิญญาณ', 'A spirit aura around you hurts and slows those who dare come close.', 'ออร่าวิญญาณรอบตัว ทำร้ายและทำให้ผู้เข้าใกล้ช้าลง', 12, 3, 'aura', { r: 44, dur: 10, tick: 0.5, mul: 0.5, slow: 0.3, ele: 'light', cd: 24, mp: 20, cast: 0.2, mod: { r: 1.25, dur: 1.3 } }],
      ['r6', 'chi_mandala', 'Chi Mandala', 'มณฑลชี่', 'Draw a mandala: those inside gain defense and attack speed.', 'วาดมณฑลชี่ ผู้อยู่ข้างในได้ป้องกันและความเร็วโจมตี', 15, 5, 'banner', { r: 60, dur: 10, buff: { def: 12, aspd: 8 }, cd: 28, mp: 22, cast: 0.2, mod: { r: 1.3, dur: 1.3 } }],
      ['r7', 'qi_barrier', 'Qi Barrier', 'เกราะชี่', 'A chi shield absorbs damage then bursts outward.', 'เกราะชี่ดูดซับดาเมจแล้วระเบิดออก', 18, 3, 'barrier', { pct: 0.28, dur: 8, r: 50, mul: 2.0, ele: 'light', cd: 22, mp: 22, cast: 0.2, mod: { pct: 1.3 } }],
      ['r8', 'stunning_palm', 'Stunning Palm', 'ฝ่ามือสะท้านเส้น', 'A pinpoint strike on a pressure point; the target is stunned.', 'ฝ่ามือกดจุด ทำให้เป้าหมายมึนงงนาน', 21, 5, 'thrust', { len: 56, w: 10, mul: 3, stun: 2, kb: 20, cd: 12, mp: 14, cast: 0.15, mod: { len: 1.3 } }],
      ['r9', 'cloud_step', 'Cloud Step', 'ก้าวเมฆา', 'Step through the clouds to a point ahead, leaving a chilling wake.', 'ก้าวผ่านเมฆไปข้างหน้า ทิ้งแรงเย็นไว้เบื้องหลัง', 24, 5, 'blink', { dist: 100, r: 26, mul: 1.2, status: 'slow', cd: 9, mp: 12, cast: 0.05, mod: { dist: 1.25 } }],
      ['r10', 'reflecting_palm', 'Reflecting Palm', 'ฝ่ามือสะท้อน', 'Reflect part of every blow back at its source.', 'สะท้อนความเสียหายส่วนหนึ่งกลับไปที่ผู้โจมตี', 27, 3, 'thorns', { dur: 8, refl: 0.6, cd: 22, mp: 16, cast: 0.12, mod: { dur: 1.4 } }],
      ['ult', 'celestial_ascension', 'Celestial Ascension', 'ขึ้นสู่สรวงสวรรค์', 'ULTIMATE. Ascend as a golden luohan: high defense and damage, pulses of force around you.', 'อัลติเมต ยกระดับเป็นพระอรหันต์สีทอง ป้องกันและดาเมจสูง ปล่อยคลื่นแรงเป็นจังหวะ', 24, 3, 'avatar', { dur: 14, buff: { def: 25, allDmg: 30, aspd: 20, move: 12 }, pulse: 1.3, r: 62, mul: 4.5, nr: 80, nmul: 9, ele: 'light', cd: 100, mp: 60, cast: 0.35, ult: true, mod: { dur: 1.3 } }]
    ]
  }
};
const TREE = {
  priest: { a: { name: L('Sanctity', 'ศักดิ์สิทธิ์'), sub: L('Holy damage, judgement, pillars of light', 'ดาเมจแสง การพิพากษา เสาแสง'), color: '#f5d76e', pas: ['radiance', 'divine_zeal', 'faith', 'blessed_aim'] },
    b: { name: L('Grace', 'พระกรุณา'), sub: L('Healing, wards, banners, retribution', 'รักษา เกราะ ธง การลงทัณฑ์'), color: '#8fd8e8', pas: ['vitality', 'serene_mind', 'devotion', 'holy_ward'] } },
  assassin: { a: { name: L('Shadowblade', 'ใบมีดเงา'), sub: L('Burst, bleeds, blinks and executions', 'ระเบิดดาเมจ เลือดไหล วาร์ป ประหาร'), color: '#9a6ad8', pas: ['lethality', 'killer_instinct', 'swift_blade', 'shadow_walk'] },
    b: { name: L('Venomcraft', 'ศาสตร์พิษ'), sub: L('Poison, traps, smoke and doubles', 'พิษ กับดัก ควัน เงาแฝด'), color: '#4fb86a', pas: ['venom_lore', 'nimble', 'cutpurse', 'night_sense'] } },
  monk: { a: { name: L('Iron Fist', 'หมัดเหล็ก'), sub: L('Combos, kicks, chi waves and dragons', 'คอมโบ เตะ คลื่นชี่ มังกร'), color: '#e8803a', pas: ['iron_knuckle', 'toughened', 'swift_fists', 'chi_surge'] },
    b: { name: L('Inner Spirit', 'จิตวิญญาณภายใน'), sub: L('Meditation, guard, auras and counters', 'สมาธิ ป้องกัน ออร่า สวนกลับ'), color: '#6fd6c8', pas: ['inner_peace', 'deep_breath', 'spirit_ward', 'lotus_step'] } }
};
const PAS = [ // id, en, th, descEn, descTh, max, stats
  ['radiance', 'Radiance', 'รัศมี', '+3% light damage per rank', 'ดาเมจแสง +3% ต่อแรงก์', 5, { dmgLight: 3 }], ['divine_zeal', 'Divine Zeal', 'ศรัทธาร้อนแรง', '+6 Magic Attack per rank', 'พลังเวท +6 ต่อแรงก์', 3, { matk: 6 }],
  ['faith', 'Faith', 'ศรัทธา', '+20 Max MP per rank', 'MP สูงสุด +20 ต่อแรงก์', 3, { maxMp: 20 }], ['blessed_aim', 'Blessed Aim', 'เล็งอวยพร', '+2% crit per rank', 'คริ +2% ต่อแรงก์', 4, { crit: 2 }],
  ['vitality', 'Vitality', 'พลังชีวิต', '+35 Max HP per rank', 'HP สูงสุด +35 ต่อแรงก์', 5, { maxHp: 35 }], ['serene_mind', 'Serene Mind', 'จิตสงบ', '+6 Magic Defense per rank', 'ต้านเวท +6 ต่อแรงก์', 4, { mdef: 6 }],
  ['devotion', 'Devotion', 'ความภักดี', '+1.5% cooldown reduction per rank', 'ลดคูลดาวน์ +1.5% ต่อแรงก์', 5, { cdr: 1.5 }], ['holy_ward', 'Holy Ward', 'เกราะศักดิ์สิทธิ์', '+4% dark resistance per rank', 'ต้านมืด +4% ต่อแรงก์', 4, { resDark: 4 }],
  ['lethality', 'Lethality', 'พิฆาตแม่นยำ', '+6% crit damage per rank', 'คริดาเมจ +6% ต่อแรงก์', 5, { critDmg: 6 }], ['killer_instinct', 'Killer Instinct', 'สัญชาตญาณนักฆ่า', '+3% crit per rank', 'คริ +3% ต่อแรงก์', 3, { crit: 3 }],
  ['swift_blade', 'Swift Blade', 'ใบมีดไว', '+3% attack speed per rank', 'ความเร็วโจมตี +3% ต่อแรงก์', 5, { aspd: 3 }], ['shadow_walk', 'Shadow Walk', 'ย่างก้าวเงา', '+4% move speed per rank', 'ความเร็วเดิน +4% ต่อแรงก์', 3, { move: 4 }],
  ['venom_lore', 'Venom Lore', 'ตำราพิษ', '+3% all damage per rank', 'ดาเมจทั้งหมด +3% ต่อแรงก์', 5, { allDmg: 3 }], ['nimble', 'Nimble', 'คล่องแคล่ว', '+2% evasion per rank', 'หลบหลีก +2% ต่อแรงก์', 5, { dodge: 2 }],
  ['cutpurse', 'Cutpurse', 'หัวขโมย', '+5% gold per rank', 'ทอง +5% ต่อแรงก์', 3, { gold: 5 }], ['night_sense', 'Night Sense', 'ประสาทราตรี', '+2% crit per rank', 'คริ +2% ต่อแรงก์', 4, { crit: 2 }],
  ['iron_knuckle', 'Iron Knuckle', 'นวมเหล็ก', '+3% all damage per rank', 'ดาเมจทั้งหมด +3% ต่อแรงก์', 3, { allDmg: 3 }], ['toughened', 'Toughened', 'ผิวกร้านศึก', '+5 Defense per rank', 'ป้องกัน +5 ต่อแรงก์', 5, { def: 5 }],
  ['swift_fists', 'Swift Fists', 'หมัดไว', '+3% attack speed per rank', 'ความเร็วโจมตี +3% ต่อแรงก์', 5, { aspd: 3 }], ['chi_surge', 'Chi Surge', 'ชี่พลุ่งพล่าน', '+2% crit per rank', 'คริ +2% ต่อแรงก์', 4, { crit: 2 }],
  ['inner_peace', 'Inner Peace', 'ความสงบภายใน', '+30 Max HP per rank', 'HP สูงสุด +30 ต่อแรงก์', 5, { maxHp: 30 }], ['deep_breath', 'Deep Breath', 'หายใจลึก', '+18 Max MP per rank', 'MP สูงสุด +18 ต่อแรงก์', 3, { maxMp: 18 }],
  ['spirit_ward', 'Spirit Ward', 'เกราะวิญญาณ', '+6 Magic Defense per rank', 'ต้านเวท +6 ต่อแรงก์', 4, { mdef: 6 }], ['lotus_step', 'Lotus Step', 'ก้าวบัว', '+2% evasion per rank', 'หลบหลีก +2% ต่อแรงก์', 5, { dodge: 2 }]
];
for (const p of PAS) { PS[p[0]] = { name: L(p[1], p[2]), desc: L(p[3], p[4]), stats: p[6], max: p[5] }; PTXT[p[0]] = [p[1], p[2], p[3], p[4]]; }
for (const cls in ROWS) for (const t in ROWS[cls]) for (const row of ROWS[cls][t]) def(cls, t, row);

/* ---------- build the skill trees (same layout rules as data_skills.js) ---------- */
const TPL = { r1: [2, 0, null], r2: [1, 0, 'r1'], r3: [3, 0, 'r1'], r4: [2, 1, 'r1'], r5: [1, 1, 'r2'], r6: [3, 1, 'r3'], r7: [1, 2, 'r5'], r8: [2, 2, 'r4'], r9: [3, 2, 'r6'], r10: [2, 3, 'r8'], ult: [2, 4, 'r10'], q1: [0, 0, 'r2'], q2: [4, 0, 'r3'], q3: [0, 2, 'r7'], q4: [4, 2, 'r9'] };
const QLV = { q1: 'r2', q2: 'r3', q3: 'r7', q4: 'r9' };
for (const cls in TREE) {
  D.TREES[cls] = ['a', 'b'].map(tid => {
    const t = TREE[cls][tid], byRole = {}; for (const id in S) if (S[id].cls === cls && S[id].tree === tid) byRole[S[id].role] = id;
    const nodes = [];
    for (const role in TPL) {
      const tp = TPL[role]; let id, passive = false;
      if (role[0] === 'q') { id = t.pas[+role[1] - 1]; passive = true; } else id = byRole[role];
      if (!id) throw new Error('data_classes2: missing role ' + cls + '/' + tid + '/' + role);
      const reqRole = tp[2];
      nodes.push({ id, role, x: tp[0], y: tp[1], req: reqRole ? [role[0] === 'q' ? byRole[QLV[role]] : byRole[reqRole]] : [], passive, ult: role === 'ult', lv: passive ? S[byRole[QLV[role]]].lv : S[id].lv, max: passive ? PS[id].max : S[id].max, need: role === 'ult' ? 22 : 0 });
    }
    return { id: tid, cls, name: t.name, sub: t.sub, color: t.color, nodes };
  });
  for (const t of D.TREES[cls]) for (const n of t.nodes) D.NODE[cls + ':' + n.id] = { tree: t, node: n };
  const list = [];
  for (const t of D.TREES[cls]) for (const n of t.nodes) if (!n.passive && !n.ult) list.push(n.id);
  for (const t of D.TREES[cls]) for (const n of t.nodes) if (n.ult) list.push(n.id);
  D.CLASSES[cls].skills = list;
  D.CLASSES[cls].passives = D.TREES[cls].reduce((a, t) => a.concat(t.nodes.filter(n => n.passive).map(n => n.id)), []);
}
D.CLASSES.priest.botSkills = ['holy_smite', 'holy_nova', 'divine_judgment', 'chains_of_faith', 'rebuke', 'pillars_of_light'];
D.CLASSES.assassin.botSkills = ['shadow_slash', 'shadow_step', 'gouge', 'crescent_rend', 'razor_dance', 'deathblow', 'venom_dart'];
D.CLASSES.monk.botSkills = ['palm_strike', 'flying_kick', 'chi_wave', 'whirling_fists', 'sweeping_kick', 'earth_slam', 'dragon_palm'];
})();
