/* SINBOUND data_skills: 60 class skills (20 per class) + 6 ultimates, the 6 skill trees (two per class) and passive nodes.
   Skill texts live in lang_skills.js (SB.SKTXT). Executors for every `kind` live in combat.js (C.SKX), visuals in skillfx2.js. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, L = (en, th) => ({ en, th });
const S = D.SKILLS, PS = D.PASSIVES;

/* ---- rank scaling rules (see Combat.skillParams): rank >= 3 applies `mod` (n/pierce/hits/bounce/count/ticks are additive, other numbers multiply);
   every rank adds +15% damage and -4% cooldown. `max` = highest rank, `lv` = character level required to learn. ---- */
function def(id, cls, tree, role, lv, max, kind, p) {
  const o = Object.assign({ cls, tree, role, lv, max, kind, name: L(id, id), desc: L('', '') }, p);
  if (S[id]) Object.assign(S[id], o, { name: S[id].name, desc: S[id].desc }); else S[id] = o;
  return o;
}

/* ======================= SWORDSMAN : Blademaster (a) ======================= */
def('cleave', 'swordsman', 'a', 'r1', 1, 5, 'arc', { r: 40, arc: 170, mul: 1.9, cd: 3, mp: 6, kb: 60, cast: 0.22, mod: { r: 1.3 } });
def('blade_dash', 'swordsman', 'a', 'r2', 3, 5, 'dash', { dist: 84, mul: 1.6, cd: 5, mp: 8, inv: true, cast: 0.05, mod: { mul: 1.3 } });
def('lunge', 'swordsman', 'a', 'r3', 5, 5, 'thrust', { len: 78, w: 9, mul: 2.4, cd: 5, mp: 10, status: 'bleed', sc: 0.7, kb: 25, cast: 0.18, mod: { len: 1.3 } });
def('whirlwind', 'swordsman', 'a', 'r4', 8, 5, 'spin', { r: 36, hits: 4, gap: 0.2, mul: 0.9, cd: 9, mp: 18, kb: 20, cast: 0.12, mod: { hits: 2 } });
def('rend', 'swordsman', 'a', 'r5', 11, 5, 'xslash', { r: 38, arc: 100, mul: 1.5, cd: 7, mp: 14, status: 'bleed', sc: 1, cast: 0.15, mod: { r: 1.25 } });
def('leap', 'swordsman', 'a', 'r6', 14, 5, 'leap', { dist: 92, r: 30, mul: 2.8, cd: 10, mp: 15, stag: 1, kb: 40, cast: 0.1, mod: { r: 1.25 } });
def('boomerang', 'swordsman', 'a', 'r8', 17, 5, 'boomerang', { range: 120, speed: 210, pr: 9, mul: 1.7, cd: 9, mp: 16, kb: 10, cast: 0.18, mod: { range: 1.3 } });
def('riposte', 'swordsman', 'a', 'r7', 20, 3, 'counter', { dur: 1.4, r: 46, arc: 140, mul: 3.4, cd: 14, mp: 14, kb: 60, stag: 1, cast: 0.1, mod: { dur: 1.5 } });
def('flurry', 'swordsman', 'a', 'r9', 23, 3, 'flurry', { hits: 5, gap: 0.1, rng: 150, mul: 1.0, cd: 15, mp: 24, cast: 0.1, mod: { hits: 2 } });
def('frenzy', 'swordsman', 'a', 'r10', 26, 3, 'buff', { buff: { aspd: 35, leech: 8, allDmg: 12 }, dur: 10, hpCost: 0.1, cd: 30, mp: 12, cast: 0.15, mod: { dur: 1.4 } });
def('ten_thousand_cuts', 'swordsman', 'a', 'ult', 30, 3, 'bladedance', { hits: 12, gap: 0.18, rng: 170, mul: 4, fr: 74, fmul: 16, cd: 90, mp: 70, cast: 0.3, ult: true, mod: { hits: 4 } });

/* ======================= SWORDSMAN : Bulwark (b) ======================= */
def('shield_bash', 'swordsman', 'b', 'r1', 2, 5, 'arc', { r: 28, arc: 80, mul: 1.6, cd: 6, mp: 8, kb: 45, stun: 1.2, cast: 0.18, mod: { r: 1.25 } });
def('iron_guard', 'swordsman', 'b', 'r2', 5, 3, 'guard', { dur: 5, red: 0.6, cd: 14, mp: 10, cast: 0.1, mod: { dur: 1.4 } });
def('earthsplit', 'swordsman', 'b', 'r3', 6, 5, 'ground', { rng: 90, r: 32, delay: 0.45, mul: 3.1, cd: 8, mp: 16, stag: 1, cast: 0.3, mod: { r: 1.3 } });
def('provoke', 'swordsman', 'b', 'r4', 8, 3, 'taunt', { r: 96, dur: 4, mul: 0.5, defb: 14, cd: 18, mp: 12, cast: 0.15, mod: { r: 1.3, dur: 1.4 } });
def('second_wind', 'swordsman', 'b', 'r5', 9, 3, 'heal', { pct: 0.4, dur: 4, cd: 30, mp: 20, cast: 0.15, mod: { pct: 1.3 } });
def('warcry', 'swordsman', 'b', 'r8', 10, 5, 'buff', { buff: { aspd: 30, allDmg: 20 }, dur: 8, cd: 22, mp: 18, cast: 0.2, mod: { dur: 1.4 } });
def('shockwave', 'swordsman', 'b', 'r6', 13, 5, 'wave', { len: 150, speed: 190, w: 20, mul: 2.3, kb: 70, stag: 1, cd: 9, mp: 16, cast: 0.22, mod: { len: 1.3 } });
def('thorns', 'swordsman', 'b', 'r7', 16, 3, 'thorns', { dur: 8, refl: 0.6, cd: 22, mp: 16, cast: 0.12, mod: { dur: 1.4 } });
def('war_banner', 'swordsman', 'b', 'r10', 19, 3, 'banner', { r: 64, dur: 10, buff: { def: 14, allDmg: 12 }, cd: 32, mp: 22, cast: 0.2, mod: { r: 1.3, dur: 1.3 } });
def('stomp', 'swordsman', 'b', 'r9', 22, 5, 'rings', { radii: [28, 48, 68], r: 68, rs: 1, gap: 0.18, mul: 1.3, cd: 14, mp: 22, stag: 1, kb: 40, cast: 0.25, mod: { rs: 1.2 } });
def('avatar_of_war', 'swordsman', 'b', 'ult', 24, 3, 'avatar', { dur: 14, buff: { def: 30, allDmg: 30, aspd: 15, move: 10 }, pulse: 1.4, r: 66, mul: 5, nr: 84, nmul: 10, cd: 100, mp: 60, cast: 0.35, ult: true, mod: { dur: 1.3 } });

/* ======================= ARCHER : Marksman (a) ======================= */
def('power_shot', 'archer', 'a', 'r1', 1, 5, 'proj', { speed: 260, n: 1, pierce: 3, mul: 2.4, cd: 3.5, mp: 8, cast: 0.2, mod: { pierce: 3 } });
def('multishot', 'archer', 'a', 'r2', 3, 5, 'proj', { speed: 240, n: 5, spread: 40, pierce: 1, mul: 0.95, cd: 6, mp: 14, cast: 0.25, mod: { n: 2 } });
def('seeker', 'archer', 'a', 'r3', 5, 5, 'proj', { speed: 165, n: 3, spread: 36, homing: 5, pierce: 0, mul: 1.15, cd: 7, mp: 12, cast: 0.2, mod: { n: 2 } });
def('ricochet', 'archer', 'a', 'r4', 8, 5, 'proj', { speed: 250, n: 1, bounce: 3, pierce: 99, mul: 1.9, cd: 6, mp: 11, cast: 0.2, mod: { bounce: 2 } });
def('arrow_rain', 'archer', 'a', 'r8', 10, 5, 'ground', { rng: 110, r: 52, delay: 0.3, ticks: 6, gap: 0.35, mul: 0.9, cd: 16, mp: 28, cast: 0.3, mod: { r: 1.25 } });
def('volley', 'archer', 'a', 'r5', 12, 5, 'volley', { n: 8, gap: 0.11, spread: 7, speed: 270, mul: 0.85, cd: 14, mp: 20, cast: 0.15, mod: { n: 3 } });
def('hunters_mark', 'archer', 'a', 'r6', 14, 3, 'mark', { rng: 190, dur: 8, amp: 0.3, cd: 14, mp: 12, cast: 0.15, mod: { dur: 1.4 } });
def('bomb_arrow', 'archer', 'a', 'r9', 17, 5, 'proj', { speed: 230, n: 1, pierce: 0, stick: 1.3, explode: 36, mul: 4.2, cd: 10, mp: 18, cast: 0.2, mod: { explode: 1.3 } });
def('snipe', 'archer', 'a', 'r7', 20, 5, 'snipe', { len: 300, w: 5, pierce: 2, mul: 5.6, cd: 12, mp: 24, cast: 0.5, mod: { pierce: 1 } });
def('steady_aim', 'archer', 'a', 'r10', 23, 3, 'buff', { buff: { crit: 20, critDmg: 35 }, dur: 10, cd: 30, mp: 16, cast: 0.15, mod: { dur: 1.4 } });
def('sunpiercer', 'archer', 'a', 'ult', 30, 3, 'sunpiercer', { len: 380, w: 16, mul: 28, er: 48, emul: 12, cd: 100, mp: 72, cast: 0.85, ult: true, mod: { len: 1.15 } });

/* ======================= ARCHER : Wildhunter (b) ======================= */
def('poison_arrow', 'archer', 'b', 'r1', 2, 5, 'proj', { speed: 240, n: 1, pierce: 0, mul: 1.5, ele: 'poison', status: 'poison', cloud: 26, clouddur: 3, cd: 5, mp: 9, cast: 0.2, mod: { cloud: 1.3 } });
def('net_shot', 'archer', 'b', 'r2', 4, 5, 'proj', { speed: 220, n: 1, pierce: 0, explode: 30, status: 'root', mul: 0.8, cd: 9, mp: 12, cast: 0.2, mod: { explode: 1.3 } });
def('trap', 'archer', 'b', 'r3', 6, 5, 'ground', { rng: 100, r: 28, delay: 1.0, mul: 3.6, cd: 7, mp: 10, status: 'slow', trap: true, cast: 0.2, mod: { r: 1.3 } });
def('vanish', 'archer', 'b', 'r4', 8, 3, 'vanish', { dist: 60, dur: 3, bonus: 0.6, cd: 18, mp: 14, cast: 0.1, mod: { dur: 1.4 } });
def('bear_trap', 'archer', 'b', 'r5', 10, 5, 'trap', { fx: 'bear', rng: 90, tr: 15, life: 25, mul: 4.2, root: 2.4, status: 'bleed', cd: 10, mp: 12, cast: 0.2, mod: { root: 1.4 } });
def('call_wolf', 'archer', 'b', 'r8', 12, 3, 'summon', { type: 'wolf', dur: 25, n: 1, rate: 0.8, mul: 0.9, cd: 40, mp: 24, cast: 0.3, mod: { n: 1 } });
def('fire_trap', 'archer', 'b', 'r6', 14, 5, 'trap', { fx: 'fire', rng: 90, tr: 15, life: 25, r: 34, dur: 4, tick: 0.5, mul: 0.7, ele: 'fire', status: 'burn', cd: 12, mp: 14, cast: 0.2, mod: { dur: 1.3 } });
def('decoy', 'archer', 'b', 'r9', 17, 3, 'summon', { type: 'decoy', dur: 6, taunt: 130, er: 40, mul: 3.5, cd: 22, mp: 16, cast: 0.2, mod: { dur: 1.4 } });
def('turret', 'archer', 'b', 'r10', 20, 3, 'summon', { type: 'turret', dur: 14, rate: 0.9, range: 150, mul: 1.1, cd: 30, mp: 24, cast: 0.3, mod: { dur: 1.3 } });
def('freeze_trap', 'archer', 'b', 'r7', 23, 5, 'trap', { fx: 'freeze', rng: 90, tr: 15, life: 25, r: 40, mul: 2.2, ele: 'ice', status: 'freeze', cd: 14, mp: 16, cast: 0.2, mod: { r: 1.3 } });
def('spirit_stampede', 'archer', 'b', 'ult', 24, 3, 'stampede', { n: 5, speed: 200, len: 250, w: 16, mul: 9, kb: 40, cd: 90, mp: 60, cast: 0.4, ult: true, mod: { n: 2 } });

/* ======================= MAGE : Pyroclast (a) ======================= */
def('fireball', 'mage', 'a', 'r1', 1, 5, 'proj', { speed: 150, n: 1, pierce: 0, explode: 26, mul: 2.4, ele: 'fire', mag: true, status: 'burn', cd: 2.5, mp: 10, cast: 0.25, mod: { explode: 1.4 } });
def('flame_wall', 'mage', 'a', 'r2', 4, 5, 'wall', { rng: 110, len: 90, hw: 6, dur: 6, tick: 0.5, mul: 0.75, ele: 'fire', mag: true, status: 'burn', sc: 0.5, cd: 14, mp: 20, cast: 0.25, mod: { len: 1.3, dur: 1.3 } });
def('chain_light', 'mage', 'a', 'r3', 6, 5, 'chain', { n: 4, range: 72, mul: 2.1, ele: 'lightning', mag: true, status: 'shock', cd: 6, mp: 16, cast: 0.2, mod: { n: 3 } });
def('fire_orbs', 'mage', 'a', 'r4', 8, 5, 'orbit', { n: 3, orr: 26, dur: 9, mul: 1.1, ele: 'fire', mag: true, status: 'burn', sc: 0.35, cd: 20, mp: 20, cast: 0.2, mod: { n: 1 } });
def('meteor', 'mage', 'a', 'r8', 10, 5, 'ground', { rng: 120, r: 44, delay: 0.9, mul: 5.5, ele: 'fire', mag: true, status: 'burn', cd: 18, mp: 38, cast: 0.35, mod: { r: 1.3 } });
def('flame_breath', 'mage', 'a', 'r5', 12, 5, 'cone', { r: 56, arc: 50, dur: 1.5, tick: 0.15, mul: 0.55, ele: 'fire', mag: true, status: 'burn', sc: 0.35, cd: 12, mp: 22, cast: 0.2, mod: { r: 1.2, dur: 1.3 } });
def('ball_lightning', 'mage', 'a', 'r6', 14, 5, 'ball', { speed: 55, life: 5, tick: 0.35, r: 56, jumps: 2, mul: 0.9, ele: 'lightning', mag: true, status: 'shock', sc: 0.3, cd: 14, mp: 20, cast: 0.25, mod: { life: 1.3 } });
def('searing_ray', 'mage', 'a', 'r7', 16, 5, 'beam', { len: 150, dur: 1.6, tick: 0.2, mul: 0.75, ele: 'fire', mag: true, status: 'burn', sc: 0.3, cd: 12, mp: 20, cast: 0.2, mod: { len: 1.25, dur: 1.3 } });
def('thunderstorm', 'mage', 'a', 'r9', 19, 5, 'storm', { rng: 120, r: 70, dur: 6, tick: 0.4, mul: 1.0, ele: 'lightning', mag: true, status: 'shock', sc: 0.3, cd: 26, mp: 36, cast: 0.3, mod: { r: 1.25, dur: 1.3 } });
def('detonate', 'mage', 'a', 'r10', 22, 5, 'detonate', { rng: 120, r: 76, mul: 1.2, per: 1.0, ele: 'fire', mag: true, cd: 14, mp: 20, cast: 0.25, mod: { r: 1.25 } });
def('meteor_swarm', 'mage', 'a', 'ult', 30, 3, 'swarm', { rng: 120, n: 9, span: 4, r: 30, area: 120, delay: 0.9, mul: 6, ele: 'fire', mag: true, status: 'burn', cd: 110, mp: 80, cast: 0.5, ult: true, mod: { n: 3 } });

/* ======================= MAGE : Frost & Arcane (b) ======================= */
def('ice_spikes', 'mage', 'b', 'r1', 2, 5, 'spikes', { n: 5, sp: 17, gap: 0.09, mul: 1.5, ele: 'ice', mag: true, status: 'freeze', sc: 0.25, kb: 25, cd: 6, mp: 11, cast: 0.2, mod: { n: 2 } });
def('frost_nova', 'mage', 'b', 'r2', 3, 5, 'nova', { r: 60, mul: 1.8, ele: 'ice', mag: true, status: 'freeze', cd: 8, mp: 18, cast: 0.25, mod: { r: 1.3 } });
def('blink', 'mage', 'b', 'r3', 5, 5, 'blink', { dist: 105, r: 30, mul: 1.2, ele: 'ice', mag: true, status: 'slow', cd: 9, mp: 14, cast: 0.05, mod: { dist: 1.25 } });
def('arcane_barrier', 'mage', 'b', 'r4', 7, 3, 'barrier', { pct: 0.3, dur: 8, r: 56, mul: 2.2, ele: 'light', mag: true, cd: 22, mp: 24, cast: 0.2, mod: { pct: 1.3 } });
def('gravity_well', 'mage', 'b', 'r5', 11, 5, 'gravity', { rng: 120, r: 70, dur: 2.8, pull: 90, tick: 0.4, mul: 0.5, emul: 3.0, ele: 'dark', mag: true, cd: 18, mp: 32, cast: 0.3, mod: { r: 1.25 } });
def('mana_siphon', 'mage', 'b', 'r8', 9, 5, 'siphon', { rng: 140, dur: 2, tick: 0.25, mul: 0.8, mpt: 2.5, ele: 'dark', mag: true, cd: 12, mp: 8, cast: 0.15, mod: { dur: 1.3 } });
def('ice_prison', 'mage', 'b', 'r7', 14, 5, 'prison', { rng: 150, area: 100, n: 3, dur: 2.4, mul: 3.2, ele: 'ice', mag: true, cd: 16, mp: 24, cast: 0.25, mod: { n: 2, dur: 1.3 } });
def('mirror_image', 'mage', 'b', 'r10', 17, 3, 'summon', { type: 'clone', n: 2, dur: 10, rate: 1.2, mul: 0.9, ele: 'light', mag: true, cd: 40, mp: 30, cast: 0.25, mod: { n: 1 } });
def('chrono_field', 'mage', 'b', 'r6', 20, 5, 'field', { rng: 110, r: 70, dur: 6, slow: 0.65, tick: 0.5, mul: 0.3, ele: 'light', mag: true, cd: 28, mp: 30, cast: 0.25, mod: { r: 1.25, dur: 1.3 } });
def('glacial_aura', 'mage', 'b', 'r9', 23, 3, 'aura', { r: 46, dur: 10, tick: 0.5, mul: 0.5, slow: 0.4, ele: 'ice', mag: true, status: 'freeze', sc: 0.1, cd: 26, mp: 22, cast: 0.2, mod: { r: 1.25, dur: 1.3 } });
def('absolute_zero', 'mage', 'b', 'ult', 24, 3, 'abszero', { r: 130, pulses: 3, gap: 0.5, mul: 4, fmul: 12, ele: 'ice', mag: true, cd: 100, mp: 70, cast: 0.6, ult: true, mod: { r: 1.15 } });

/* ---- old-save compat: the 12 original ids kept; their level gates / tree position are new. ---- */

/* ======================= passives (picked up by Items.calcStats through c.passives) ======================= */
function pas(id, max, stats, p) { PS[id] = Object.assign({ name: L(id, id), desc: L('', ''), stats, max }, p || {}); }
pas('combo_master', 3, { allDmg: 3 }); pas('keen_edge', 5, { crit: 2 }); pas('quick_hands', 5, { aspd: 3 }); pas('bloodthirst', 3, { leech: 1 });
pas('iron_body', 3, { def: 6 }); pas('tough_skin', 5, { maxHp: 40 }); pas('battle_hardened', 4, { resFire: 4, resIce: 4, resLightning: 4 }); pas('stalwart', 4, { mdef: 8 });
pas('eagle_eye', 3, { crit: 3 }); pas('steady_hands', 5, { critDmg: 6 }); pas('quickdraw', 5, { aspd: 3 }); pas('deadeye', 5, { atk: 5 });
pas('fleet_foot', 3, { move: 4 }); pas('thick_hide', 5, { maxHp: 35 }); pas('survivalist', 5, { dodge: 2 }); pas('forager', 3, { xp: 3 });
pas('spell_power', 3, { matk: 6 }); pas('pyromania', 5, { dmgFire: 3 }); pas('conduction', 5, { dmgLightning: 3 }); pas('ember_heart', 4, { crit: 2 });
pas('arcane_mind', 3, { maxMp: 20 }); pas('frostbite', 5, { dmgIce: 3 }); pas('mana_flow', 5, { cdr: 1.5 }); pas('ward', 4, { mdef: 6 });

/* ======================= trees ======================= */
/* grid template (cols 0..4, rows 0..4); every arrow is a straight horizontal/vertical link */
const TPL = { r1: [2, 0, null], r2: [1, 0, 'r1'], r3: [3, 0, 'r1'], r4: [2, 1, 'r1'], r5: [1, 1, 'r2'], r6: [3, 1, 'r3'], r7: [1, 2, 'r5'], r8: [2, 2, 'r4'], r9: [3, 2, 'r6'], r10: [2, 3, 'r8'], ult: [2, 4, 'r10'], q1: [0, 0, 'r2'], q2: [4, 0, 'r3'], q3: [0, 2, 'r7'], q4: [4, 2, 'r9'] };
const TREEDEF = {
  swordsman: [
    { id: 'a', name: L('Blademaster', 'จอมดาบ'), sub: L('Offence, combos, bleed, mobility', 'บุก คอมโบ เลือดไหล เคลื่อนที่'), color: '#d9534f', pas: ['combo_master', 'keen_edge', 'quick_hands', 'bloodthirst'] },
    { id: 'b', name: L('Bulwark', 'ผู้พิทักษ์'), sub: L('Guard, taunt, auras, shockwaves', 'ป้องกัน ยั่วยุ ออร่า คลื่นกระแทก'), color: '#c9a227', pas: ['iron_body', 'tough_skin', 'battle_hardened', 'stalwart'] }],
  archer: [
    { id: 'a', name: L('Marksman', 'พลแม่นปืน'), sub: L('Precision, piercing, crits, marks', 'แม่นยำ ทะลุ คริติคอล มาร์ก'), color: '#5cb85c', pas: ['eagle_eye', 'steady_hands', 'quickdraw', 'deadeye'] },
    { id: 'b', name: L('Wildhunter', 'พรานป่า'), sub: L('Traps, beasts, poison, evasion', 'กับดัก สัตว์ร่วมรบ พิษ หลบหลีก'), color: '#8a6a2a', pas: ['fleet_foot', 'thick_hide', 'survivalist', 'forager'] }],
  mage: [
    { id: 'a', name: L('Pyroclast', 'จอมเพลิงสายฟ้า'), sub: L('Fire and lightning', 'ไฟและสายฟ้า'), color: '#ff7a3d', pas: ['spell_power', 'pyromania', 'conduction', 'ember_heart'] },
    { id: 'b', name: L('Frost & Arcane', 'น้ำแข็งและอาคม'), sub: L('Ice, barriers, blink, gravity', 'น้ำแข็ง เกราะ วาร์ป แรงโน้มถ่วง'), color: '#6fb4ff', pas: ['arcane_mind', 'frostbite', 'mana_flow', 'ward'] }]
};
D.TREES = {};
const QLV = { q1: 'r2', q2: 'r3', q3: 'r7', q4: 'r9' };
for (const cls in TREEDEF) {
  D.TREES[cls] = TREEDEF[cls].map(t => {
    const byRole = {}; for (const id in S) if (S[id].cls === cls && S[id].tree === t.id) byRole[S[id].role] = id;
    const nodes = [];
    for (const role in TPL) {
      const tp = TPL[role]; let id, passive = false;
      if (role[0] === 'q') { id = t.pas[+role[1] - 1]; passive = true; } else id = byRole[role];
      if (!id) throw new Error('data_skills: missing role ' + cls + '/' + t.id + '/' + role);
      const reqRole = tp[2];
      nodes.push({ id, role, x: tp[0], y: tp[1], req: reqRole ? [role[0] === 'q' ? byRole[QLV[role]] : byRole[reqRole]] : [], passive, ult: role === 'ult', lv: passive ? S[byRole[QLV[role]]].lv : S[id].lv, max: passive ? PS[id].max : S[id].max, need: role === 'ult' ? 22 : 0 });
    }
    return { id: t.id, cls, name: t.name, sub: t.sub, color: t.color, nodes };
  });
}
D.NODE = {}; // quick lookup: node id -> {tree, node}
for (const cls in D.TREES) for (const t of D.TREES[cls]) for (const n of t.nodes) D.NODE[cls + ':' + n.id] = { tree: t, node: n };

/* class skill lists: every active + ultimate, ordered (first = the Lv1 starter; arena bots and balance scripts read these) */
for (const cls in D.TREES) {
  const list = [];
  for (const t of D.TREES[cls]) for (const n of t.nodes) if (!n.passive && !n.ult) list.push(n.id);
  for (const t of D.TREES[cls]) for (const n of t.nodes) if (n.ult) list.push(n.id);
  D.CLASSES[cls].skills = list;
  D.CLASSES[cls].passives = D.TREES[cls].reduce((a, t) => a.concat(t.nodes.filter(n => n.passive).map(n => n.id)), []);
}
D.CLASSES.swordsman.botSkills = ['cleave', 'blade_dash', 'lunge', 'whirlwind', 'shield_bash', 'earthsplit', 'shockwave', 'stomp'];
D.CLASSES.archer.botSkills = ['power_shot', 'multishot', 'seeker', 'ricochet', 'trap', 'poison_arrow', 'volley'];
D.CLASSES.mage.botSkills = ['fireball', 'frost_nova', 'chain_light', 'meteor', 'ice_spikes', 'flame_breath'];

/* kinds a bot may use (everything that only needs `a.team`, positions and C.hit) */
D.BOT_KINDS = ['arc', 'nova', 'proj', 'ground', 'chain', 'dash', 'thrust', 'spin', 'xslash', 'wave', 'rings', 'spikes', 'cone', 'leap'];

/* skill-point economy: SP per level-up (Lv2..30 = 29 level-ups).  node cost: 1 SP per rank, 3 SP per rank for ultimates. */
D.SP_PER_LV = 4; D.ULT_COST = 3;
D.skillCost = id => (S[id] && S[id].ult) ? D.ULT_COST : 1;
D.spTotal = lv => { lv = Math.min(lv, D.MAX_LV); let t = Math.max(0, (Math.min(lv, 30) - 1) * D.SP_PER_LV); for (let l = 31; l <= lv; l++) t += D.spGain(l); return t; };
D.treeCapacity = cls => { let t = 0, tot = 0; for (const tr of D.TREES[cls]) for (const n of tr.nodes) { const cost = n.passive ? 1 : D.skillCost(n.id); tot += n.max * cost; if (!n.passive && !n.ult && S[n.id].lv <= 1) tot -= 1; t++; } return tot; };
})();
