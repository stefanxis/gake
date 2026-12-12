/* SINBOUND build: playstyle registry, build planner (level-by-level skill/attribute plan), apply/follow, recommender, gear advisor,
   auto-battle rotation hook and the BUILD panel.  Owned by the BUILD agent.  Everything is wrapped around existing code (no source edits
   except the SB.Auto.rotationHook / SB.Auto.overlay hook points in auto.js).  Bench numbers come from a BOT (see SB.Build.bench), not a human. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, G = SB.G;
const B = SB.Build = { version: 1, styles: {}, order: [], infeasible: [], bench: null };
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const cur = () => SB.G && SB.G.c;
const S_ = (k, en, th) => { SB.STR[k] = [en, th]; };
const CLASSES = ['swordsman', 'archer', 'mage', 'priest', 'assassin', 'monk'];
const ATTRS = ['str', 'dex', 'int', 'vit', 'wis', 'luk'];
const ST = () => SB.SkillTree;
const sinSkillOf = sin => D.SINS[sin].skill;
const isStarter = id => { const s = D.SKILLS[id]; return !!s && s.lv <= 1 && !s.sin; };

/* ================================================================== goal strings */
// 'id:rank id:rank @sin:rank'  (order = priority; prerequisites are inserted automatically)
function parseGoals(str) { return str.trim().split(/\s+/).map(t => { const [id, r] = t.split(':'); return { id, to: +r || 1 }; }); }
function nodeOf(cls, id) { return (D.NODE[cls + ':' + id] || {}).node; }
function treeOf(cls, id) { return (D.NODE[cls + ':' + id] || {}).tree; }
function expandGoals(cls, goals) { // insert missing prerequisite chains before the goal that needs them; drop unknown ids
  const out = [], seen = {};
  const add = (id, to) => {
    if (id === '@sin') { if (!seen[id]) { seen[id] = out.length; out.push({ id, to }); } else out[seen[id]].to = Math.max(out[seen[id]].to, to); return; }
    const n = nodeOf(cls, id); if (!n) return;
    for (const q of n.req) if (!seen[q]) add(q, 1);
    if (seen[id] != null) { out[seen[id]].to = Math.max(out[seen[id]].to, Math.min(to, n.max)); return; }
    seen[id] = out.length; out.push({ id, to: Math.min(to, n.max) });
  };
  for (const g of goals) add(g.id, g.to);
  return out;
}

/* ================================================================== the planner (pure: runs on a throw-away character) */
function fakeChar(cls, sin) {
  const c = { cls, sin, lv: 1, sp: 0, ap: 0, skillLv: {}, passives: {}, hotbar: new Array(10).fill(null) };
  for (const s of D.CLASSES[cls].skills) if (isStarter(s)) c.skillLv[s] = 1;
  c.skillLv[sinSkillOf(sin)] = 1; return c;
}
const rankOf = (c, id) => (c.passives[id] || c.skillLv[id] || 0);
function sinMax(c) { return (D.SKILLS[sinSkillOf(c.sin)] || {}).max || 5; }
/* try to learn one rank of goal g on char c without side effects; returns true when done */
function learnOne(c, g, real) {
  const sk = ST(); let id = g.id;
  if (id === '@sin') { const s = sinSkillOf(c.sin); if ((c.skillLv[s] || 1) >= Math.min(g.to, sinMax(c)) || c.sp < 1) return false; return real ? sk.learn(c, s) : (c.sp--, c.skillLv[s] = (c.skillLv[s] || 1) + 1, true); }
  const n = nodeOf(c.cls, id), tr = treeOf(c.cls, id); if (!n || rankOf(c, id) >= g.to) return false;
  if (!sk.canLearn(c, tr, n).ok) return false;
  if (real) return sk.learn(c, id);
  c.sp -= n.passive ? 1 : D.skillCost(id); if (n.passive) c.passives[id] = (c.passives[id] || 0) + 1; else c.skillLv[id] = (c.skillLv[id] || 0) + 1; return true;
}
/* spend c.sp in goal order; returns the list of ids learned */
function reserveOf(c, core) { let r = 0; for (const g of core) { const n = g.id === '@sin' ? null : nodeOf(c.cls, g.id); if (n && n.ult) { const rem = Math.max(0, g.to - rankOf(c, g.id)) * D.skillCost(g.id); r += Math.max(0, rem - D.SP_PER_LV * Math.max(0, n.lv - c.lv)); } } return r; }
function spend(c, goals, real, log, core) {
  let any = true; const got = [];
  while (any && c.sp > 0) { any = false; const res = core ? reserveOf(c, core) : 0; for (const g of goals) { if (g.fill && res && c.sp - ((nodeOf(c.cls, g.id) || {}).passive || g.id === '@sin' ? 1 : D.skillCost(g.id)) < res) continue; if (learnOne(c, g, real)) { got.push(g.id); if (log) log.push({ lv: c.lv, id: g.id, rank: g.id === '@sin' ? (c.skillLv[sinSkillOf(c.sin)] || 1) : rankOf(c, g.id) }); any = true; break; } } }
  return got;
}
function attrAlloc(cls, w, lv) { // integer AP split after (lv-1) level-ups (largest remainder, stable)
  const tot = 4 * (lv - 1); let s = 0; for (const k of ATTRS) s += w[k] || 0; const out = {}; if (!tot || !s) { for (const k of ATTRS) out[k] = 0; return out; }
  let used = 0; const rem = [];
  for (const k of ATTRS) { const x = tot * (w[k] || 0) / s; out[k] = Math.floor(x); used += out[k]; rem.push([x - out[k], k]); }
  rem.sort((a, b) => b[0] - a[0] || (ATTRS.indexOf(a[1]) - ATTRS.indexOf(b[1]))); for (let i = 0; used < tot; i++, used++) out[rem[i % rem.length][1]]++;
  return out;
}
function attrTarget(cls, alloc, lv) { const Cl = D.CLASSES[cls], o = {}; for (const k of ATTRS) { o[k] = (Cl.base[k] || 0) + ((Cl.grow[k] || 0) * (lv - 1)) + (alloc[k] || 0); o[k] = Math.round(o[k] * 10) / 10; } return o; }

/* makePlan -> { goals, steps:[{lv,id,rank}], levels:[{lv, learned:[ids], spent, sp}], final:{skillLv,passives}, leftover, attr, hotbar:[ids] } */
const planCache = {};
function makePlan(cls, st, goalList, attr, hot, sin, maxLv, id) {
  const core = expandGoals(cls, goalList), c = fakeChar(cls, sin), steps = [], levels = [];
  // after the stated goals every goal skill is raised to its maximum (same order), then every other node of the class (primary tree first)
  const goals = core.slice(), have = new Set(core.map(g => g.id)), mxOf = id => id === '@sin' ? sinMax({ sin }) : ((nodeOf(cls, id) || {}).max || 1);
  for (const g of core) goals.push({ id: g.id, to: mxOf(g.id), fill: true });
  const trW = {}; for (const g of core) { const t = treeOf(cls, g.id); if (t) trW[t.id] = (trW[t.id] || 0) + g.to; }
  const trees = D.TREES[cls].slice().sort((a, b) => (trW[b.id] || 0) - (trW[a.id] || 0));
  for (const t of trees) for (const n of t.nodes.slice().sort((a, b) => (a.passive ? 1 : 0) - (b.passive ? 1 : 0) || (a.ult ? 1 : 0) - (b.ult ? 1 : 0))) if (!have.has(n.id)) { have.add(n.id); goals.push({ id: n.id, to: n.max, fill: true }); }
  for (let lv = 2; lv <= maxLv; lv++) {
    c.lv = lv; c.sp += D.SP_PER_LV; const before = c.sp, got = spend(c, goals, false, steps, core);
    levels.push({ lv, learned: got, spent: before - c.sp, sp: c.sp });
  }
  return { cls, style: id, sin, goals, core, steps, levels, final: { skillLv: c.skillLv, passives: c.passives }, leftover: c.sp, attr, hotbar: B.hotbarOf(cls, { hot }, goals) };
}
B.plan = function (cls, styleId, sin, maxLv) {
  maxLv = maxLv || D.BUILD_LV; const key = cls + '|' + styleId + '|' + sin + '|' + maxLv; if (planCache[key]) return planCache[key];
  const st = B.styles[styleId] && B.variant(styleId, cls); if (!st) return null;
  return (planCache[key] = makePlan(cls, st, st.goals, st.attr, st.hot, sin, maxLv, styleId));
};
B.customPlan = function (c, cb) { // cb = {name, base, goals:'id:rank ...', attr:{}, hot:[]}
  const st = B.variant(cb.base, c.cls) || B.variant(B.listFor(c.cls)[0], c.cls);
  return makePlan(c.cls, st, parseGoals(cb.goals || ''), cb.attr || st.attr, cb.hot && cb.hot.length ? cb.hot : st.hot, c.sin, D.BUILD_LV, 'custom');
};
B.clearCache = () => { for (const k in planCache) delete planCache[k]; };
/* hotbar layout (slots 1-8): style hint list first, then remaining goal actives, sin skill last */
B.hotbarOf = function (cls, st, goals) {
  const act = id => { const s = D.SKILLS[id]; return !!s && !s.sin; };
  const out = []; const push = id => { if (id && out.indexOf(id) < 0 && out.length < 8) out.push(id); };
  for (const id of (st.hot || [])) push(id === '@sin' ? '@sin' : id);
  for (const g of goals) if (g.id === '@sin' || act(g.id)) push(g.id);
  for (const id of D.CLASSES[cls].skills) if (isStarter(id)) push(id);
  if (out.indexOf('@sin') < 0) { if (out.length >= 8) out.pop(); out.push('@sin'); }
  return out;
};
B.resolveHotbar = (plan) => plan.hotbar.map(id => id === '@sin' ? sinSkillOf(plan.sin) : id);

/* ---- the real thing: apply a plan to a character (uses the game's own SkillTree rules) ---- */
B.applyCost = c => ({ skills: ST().resetCost(c), attrs: c.lv * 40, total: ST().resetCost(c) + c.lv * 40 });
function layoutHotbar(c, plan) {
  const ids = B.resolveHotbar(plan).filter(id => (c.skillLv[id] || 0) > 0);
  for (const g of plan.goals) { if (ids.length >= 8) break; const id = g.id; const d = D.SKILLS[id]; if (d && !d.sin && ids.indexOf(id) < 0 && (c.skillLv[id] || 0) > 0 && !d.ult) ids.push(id); }
  for (const g of plan.goals) { if (ids.length >= 8) break; const d = D.SKILLS[g.id]; if (d && d.ult && ids.indexOf(g.id) < 0 && (c.skillLv[g.id] || 0) > 0) ids.push(g.id); }
  // potions/items the player put on slots 1-8 stay; only skill/empty slots are laid out
  const free = []; for (let i = 0; i < 8; i++) { const e = c.hotbar[i]; if (!(e && e.t === 'item')) free.push(i); }
  free.forEach((slot, k) => { c.hotbar[slot] = ids[k] ? { t: 'skill', id: ids[k] } : null; });
}
B.layoutHotbar = layoutHotbar;
/* free==true skips gold (used by tests / bench / GM); returns {ok, why} */
B.apply = function (c, styleId, opts) {
  opts = opts || {}; const plan = B.planFor(c, styleId); if (!plan) return { ok: false, why: 'nostyle' };
  const cost = B.applyCost(c);
  if (!opts.free && c.gold < cost.total) return { ok: false, why: 'gold', cost };
  if (!opts.free) c.gold -= cost.total;
  const sk = ST(); const gp = SB.G && SB.G.p; if (opts.quiet && SB.G) SB.G.p = null; // suppress live recalc while we mutate
  try {
    sk.reset(c); const goals = plan.goals; c.sp = sk.total(c);
    // replay level by level so the order equals the plan
    const lvBak = c.lv; // learn() checks c.lv >= node.lv; replay with the real (higher) level, order is identical to the plan order
    for (const stp of plan.steps) { if (stp.lv > lvBak) break; const g = goals.find(x => x.id === stp.id); const r = learnOne(c, { id: stp.id, to: stp.rank }, true); if (!r && !opts.quiet) console.warn('build apply: could not learn', stp.id, stp.rank); }
    // attributes
    const alloc = attrAlloc(c.cls, plan.attr, c.lv), tg = attrTarget(c.cls, alloc, c.lv); c.attr = tg; c.ap = 0;
    layoutHotbar(c, plan);
    c.build = c.build || {}; c.build.style = styleId; c.build.applied = c.lv; c.build.custom = c.build.custom || [];
  } finally { if (opts.quiet && SB.G) SB.G.p = gp; }
  if (SB.Game && SB.Game.recalc && SB.G && SB.G.p) SB.Game.recalc();
  return { ok: true, cost, plan };
};
B.planFor = function (c, styleId) { // honours custom builds (id 'custom:N')
  if (styleId && styleId.indexOf('custom:') === 0) { const cb = (c.build && c.build.custom || [])[+styleId.slice(7)]; if (!cb) return null; return B.customPlan(c, cb); }
  return B.plan(c.cls, styleId, c.sin, D.BUILD_LV);
};
/* follow: spend the current SP/AP along the plan order (state-based, so it works from any state) */
B.follow = function (c, quiet) {
  const b = c.build; if (!b || !b.style) return null; const plan = B.planFor(c, b.style); if (!plan) return null;
  const sp0 = c.sp, ap0 = c.ap, learned = [];
  const sk = ST(); c.sp = Math.max(0, c.sp);
  if (c.sp > 0) { const goals = plan.goals; const got = spend(c, goals, true, null, plan.core); for (const g of got) learned.push(g); }
  // attributes: spend AP on the attribute that is furthest below the target split
  let spentAp = 0;
  if (c.ap > 0) {
    const alloc = attrAlloc(c.cls, plan.attr, c.lv), tg = attrTarget(c.cls, alloc, c.lv);
    while (c.ap > 0) { let best = null, bd = -1e9; for (const k of ATTRS) { const d = (tg[k] || 0) - c.attr[k]; if (d > bd) { bd = d; best = k; } } if (!best || bd <= 0) { let bk = null, bw = -1; for (const k of ATTRS) if ((plan.attr[k] || 0) > bw) { bw = plan.attr[k]; bk = k; } best = bk; } c.attr[best] = Math.round((c.attr[best] + 1) * 10) / 10; c.ap--; spentAp++; }
  }
  if (learned.length) layoutHotbar(c, plan);
  if (SB.Game && SB.Game.recalc && SB.G && SB.G.p) SB.Game.recalc();
  return { learned, ap: spentAp };
};

/* ================================================================== STYLE REGISTRY
   One archetype entry = shared texts/gear weights/auto rotation + a per-class block (goals / attribute split / hotbar hints).
   A class that has no block for an archetype cannot do it: the reason is listed in B.infeasible (shown in the panel and in the report). */
const ARCH = {};
function A(id, o) { ARCH[id] = o; B.order.push(id); }
A('crit', { ic: { swordsman: 'lunge', archer: 'snipe', mage: 'meteor' }, tag: 'burst', diff: 2, name: ['Critical Striker', 'นักหวดคริติคอล'], desc: ['Stack crit chance and crit damage, hit with heavy single skills.', 'สะสมคริและคริดาเมจ ใช้สกิลแรงสูงทีละเป้า'],
  pros: ['High burst vs bosses and elites', 'Pairs with Pride (+5% crit)'], cons: ['Damage is spiky (RNG)', 'Needs LUK/DEX investment'], prosT: ['เบิร์สต์สูงใส่บอสและอีลีท', 'เข้ากับโทสะ/หยิ่ง (คริ +5%)'], consT: ['ดาเมจขึ้นลงตามดวง', 'ต้องลงแต้ม LUK/DEX'],
  sin: ['pride', 'Pride gives +5% crit and +22% damage to elites and bosses.', 'ความหยิ่งให้คริ +5% และดาเมจ +22% ต่ออีลีท/บอส'], gear: { wo: 1, ws: 0.3, as: 0.4 }, rot: { ult: 'boss', hpPot: 45 },
  cls: { swordsman: { g: 'cleave:2 blade_dash:1 lunge:5 keen_edge:5 combo_master:3 leap:5 rend:3 riposte:3 flurry:3 whirlwind:2 boomerang:2 frenzy:3 ten_thousand_cuts:3 @sin:3', a: { str: 3, dex: 2, luk: 4, vit: 1 }, hot: ['lunge', 'leap', 'riposte', 'flurry', 'cleave', 'ten_thousand_cuts', 'frenzy', '@sin'] },
    archer: { g: 'power_shot:3 multishot:1 eagle_eye:3 seeker:2 steady_hands:5 hunters_mark:3 volley:1 snipe:5 bomb_arrow:3 deadeye:3 ricochet:2 arrow_rain:1 steady_aim:3 sunpiercer:3 quickdraw:2 @sin:3', a: { str: 3, dex: 3, luk: 4 }, hot: ['hunters_mark', 'snipe', 'bomb_arrow', 'steady_aim', 'power_shot', 'sunpiercer', 'multishot', '@sin'] },
    mage: { g: 'fireball:3 spell_power:3 chain_light:3 pyromania:2 fire_orbs:1 meteor:5 flame_breath:2 searing_ray:3 ball_lightning:2 thunderstorm:3 ember_heart:4 detonate:5 meteor_swarm:3 conduction:2 @sin:3', a: { int: 6, luk: 3, wis: 1 }, hot: ['meteor', 'detonate', 'fireball', 'searing_ray', 'chain_light', 'thunderstorm', 'meteor_swarm', '@sin'] } } });
A('aspd', { ic: { swordsman: 'whirlwind', archer: 'volley', mage: 'fireball' }, tag: 'speed', diff: 2, name: ['Rapid Combo', 'คอมโบความเร็ว'], desc: ['Attack speed and fast low-cooldown skills; many small hits.', 'ความเร็วโจมตีสูง สกิลคูลดาวน์สั้น ตีถี่ๆ'],
  pros: ['Smooth steady damage', 'Great vs packs and fast enemies'], cons: ['Weak single hits', 'Needs DEX and aspd gear'], prosT: ['ดาเมจสม่ำเสมอ', 'เก่งกับฝูงและศัตรูเร็ว'], consT: ['ตีทีละครั้งไม่แรง', 'ต้องใช้ DEX/ของความเร็ว'],
  sin: ['lust', 'Lust adds +10% attack speed and +4% life leech.', 'ราคะให้ความเร็วโจมตี +10% และดูดเลือด +4%'], gear: { wo: 1, ws: 0.3, as: 1 }, rot: { ult: 'boss', hpPot: 45 },
  cls: { swordsman: { g: 'cleave:3 whirlwind:5 blade_dash:2 combo_master:3 lunge:2 rend:3 riposte:1 quick_hands:5 leap:2 flurry:3 bloodthirst:2 boomerang:2 frenzy:3 ten_thousand_cuts:3 @sin:3', a: { str: 2, dex: 5, vit: 1, luk: 1 }, hot: ['whirlwind', 'cleave', 'flurry', 'frenzy', 'rend', 'lunge', 'ten_thousand_cuts', '@sin'] },
    archer: { g: 'power_shot:3 multishot:5 eagle_eye:2 volley:5 snipe:1 quickdraw:5 ricochet:5 arrow_rain:3 seeker:2 steady_hands:2 hunters_mark:1 bomb_arrow:1 deadeye:2 steady_aim:3 sunpiercer:3 @sin:3', a: { str: 3, dex: 6, luk: 1 }, hot: ['volley', 'multishot', 'ricochet', 'power_shot', 'arrow_rain', 'steady_aim', 'sunpiercer', '@sin'] } } });
A('glass', { ic: { swordsman: 'leap', archer: 'bomb_arrow', mage: 'meteor_swarm' }, tag: 'burst', diff: 3, name: ['Glass Cannon', 'ปืนใหญ่กระจก'], desc: ['All-in damage, minimum vitality. Kill before being killed.', 'ลงแต้มโจมตีล้วน เลือดน้อย ฆ่าก่อนถูกฆ่า'],
  pros: ['Highest raw damage', 'Wrath scales as HP drops'], cons: ['Dies to any mistake', 'Burns potions'], prosT: ['ดาเมจดิบสูงสุด', 'โทสะแรงขึ้นเมื่อเลือดลด'], consT: ['พลาดนิดเดียวตาย', 'ใช้ยาเปลือง'],
  sin: ['wrath', 'Wrath: up to +45% damage as your HP drops.', 'โทสะ: ดาเมจสูงสุด +45% เมื่อเลือดลด'], gear: { wo: 1.25, ws: 0.1, as: 0.5 }, rot: { ult: 'always', hpPot: 55, mpReserve: 10 },
  cls: { swordsman: { g: 'cleave:3 lunge:5 keen_edge:3 combo_master:3 leap:5 blade_dash:2 whirlwind:3 boomerang:3 frenzy:3 rend:3 flurry:3 ten_thousand_cuts:3 riposte:2 @sin:3', a: { str: 6, dex: 2, luk: 2 }, hot: ['leap', 'lunge', 'flurry', 'cleave', 'whirlwind', 'frenzy', 'ten_thousand_cuts', '@sin'] },
    archer: { g: 'power_shot:5 multishot:3 eagle_eye:3 seeker:3 steady_hands:3 hunters_mark:2 bomb_arrow:5 deadeye:5 volley:2 snipe:3 ricochet:3 arrow_rain:2 steady_aim:3 sunpiercer:3 @sin:3', a: { str: 6, dex: 2, luk: 2 }, hot: ['bomb_arrow', 'power_shot', 'multishot', 'hunters_mark', 'steady_aim', 'sunpiercer', 'snipe', '@sin'] },
    mage: { g: 'fireball:5 flame_wall:2 spell_power:3 pyromania:5 fire_orbs:2 meteor:5 chain_light:3 detonate:5 searing_ray:3 flame_breath:2 meteor_swarm:3 @sin:3', a: { int: 9, luk: 1 }, hot: ['meteor', 'fireball', 'detonate', 'searing_ray', 'chain_light', 'meteor_swarm', 'flame_wall', '@sin'] } } });
A('dot', { ic: { swordsman: 'rend', archer: 'fire_trap', mage: 'flame_wall' }, tag: 'dot', diff: 2, name: ['Damage over Time', 'ดาเมจต่อเนื่อง'], desc: ['Bleed, poison and burn do the work while you stay safe.', 'เลือดไหล พิษ และไฟเผา ทำดาเมจแทนคุณ'],
  pros: ['Good vs tanky targets', 'Low risk'], cons: ['Slow start of each fight', 'Statuses are weaker on bosses'], prosT: ['เก่งกับเป้าที่ทนทาน', 'เสี่ยงต่ำ'], consT: ['ช้าตอนเริ่มสู้', 'สถานะอ่อนลงกับบอส'],
  sin: ['envy', 'Envy stacks damage against repeated monster types (good for packs).', 'ริษยาสะสมดาเมจต่อมอนชนิดเดิม'], gear: { wo: 0.9, ws: 0.4, as: 0.3 }, rot: { ult: 'boss', hpPot: 45 },
  cls: { swordsman: { name: ['Bleed Reaper', 'เพชฌฆาตเลือดไหล'], g: 'cleave:2 lunge:5 blade_dash:2 rend:5 whirlwind:5 keen_edge:2 combo_master:2 leap:3 riposte:2 flurry:3 bloodthirst:3 boomerang:2 frenzy:3 ten_thousand_cuts:3 @sin:2', a: { str: 4, dex: 2, vit: 2, luk: 1 }, hot: ['rend', 'lunge', 'whirlwind', 'flurry', 'cleave', 'leap', 'frenzy', '@sin'] },
    archer: { name: ['Venom Stalker', 'นักล่าพิษ'], g: 'power_shot:2 poison_arrow:5 net_shot:2 trap:2 bear_trap:5 fire_trap:5 thick_hide:3 vanish:1 call_wolf:2 turret:1 spirit_stampede:3 decoy:1 @sin:2', a: { str: 4, dex: 3, vit: 2, luk: 1 }, hot: ['poison_arrow', 'fire_trap', 'bear_trap', 'power_shot', 'trap', 'call_wolf', 'spirit_stampede', '@sin'] },
    mage: { name: ['Wildfire Scorcher', 'จอมเพลิงเผา'], g: 'fireball:3 flame_wall:5 spell_power:3 pyromania:5 fire_orbs:5 flame_breath:5 searing_ray:5 meteor:3 detonate:3 chain_light:1 meteor_swarm:3 @sin:2', a: { int: 6, wis: 2, vit: 2 }, hot: ['flame_wall', 'searing_ray', 'flame_breath', 'fire_orbs', 'fireball', 'detonate', 'meteor_swarm', '@sin'] } } });
A('fire', { ic: { mage: 'meteor' }, tag: 'ele', diff: 1, name: ['Fire Specialist', 'จอมเพลิง'], desc: ['Pure fire: burn, meteors and fire-damage gear.', 'สายไฟล้วน เผา อุกกาบาต และของเพิ่มดาเมจไฟ'],
  pros: ['Strongest passive scaling (Pyromania + weapon fire dmg)', 'Easy rotation'], cons: ['Fire-resistant enemies (Flame Brute, titan) resist 80%', 'No control'], prosT: ['สกิลไฟสเกลดี', 'ใช้ง่าย'], consT: ['ศัตรูทนไฟต้านถึง 80%', 'ไม่มีควบคุม'],
  sin: ['wrath', 'Wrath fire eruption and +damage as HP drops.', 'โทสะ: ระเบิดไฟและดาเมจสูงขึ้นเมื่อเลือดลด'], gear: { wo: 1, ws: 0.35, as: 0.2, ele: 'Fire' }, rot: { ult: 'boss', hpPot: 45 },
  cls: { mage: { g: 'fireball:5 flame_wall:3 spell_power:3 pyromania:5 fire_orbs:3 meteor:5 flame_breath:4 searing_ray:5 detonate:5 chain_light:1 meteor_swarm:3 @sin:3', a: { int: 7, wis: 2, vit: 1 }, hot: ['meteor', 'fireball', 'searing_ray', 'flame_breath', 'detonate', 'fire_orbs', 'meteor_swarm', '@sin'] } } });
A('ice', { ic: { mage: 'frost_nova' }, tag: 'ele', diff: 2, name: ['Frost Specialist', 'จอมน้ำแข็ง'], desc: ['Ice damage with freezes, slows and shatter control.', 'น้ำแข็งล้วน แช่แข็ง หน่วง และควบคุมสนาม'],
  pros: ['Freezes packs (shatter with physical hits)', 'Strong crowd control'], cons: ['Lower damage per cast', 'Bosses only slow, never freeze'], prosT: ['แช่แข็งฝูง', 'คุมฝูงได้ดี'], consT: ['ดาเมจต่อสกิลต่ำกว่า', 'บอสแค่ช้า ไม่แข็ง'],
  sin: ['sloth', 'Sloth: +15% defence and -15% MP cost; slams while you stand still.', 'เกียจคร้าน: ป้องกัน +15% ลด MP 15%'], gear: { wo: 0.9, ws: 0.5, as: 0.1, ele: 'Ice', u: { cdr: 0.02 } }, rot: { ult: 'boss', hpPot: 45 },
  cls: { mage: { g: 'fireball:2 flame_wall:1 spell_power:3 ice_spikes:5 frost_nova:5 blink:3 frostbite:5 arcane_mind:2 gravity_well:2 ice_prison:5 mana_flow:3 arcane_barrier:1 mana_siphon:2 mirror_image:1 chrono_field:1 glacial_aura:3 absolute_zero:3 @sin:2', a: { int: 6, wis: 3, vit: 1 }, hot: ['ice_spikes', 'frost_nova', 'ice_prison', 'glacial_aura', 'fireball', 'blink', 'absolute_zero', '@sin'] } } });
A('lightning', { ic: { mage: 'chain_light' }, tag: 'ele', diff: 2, name: ['Storm Specialist', 'จอมสายฟ้า'], desc: ['Chain lightning, balls and storms; shock stuns small enemies.', 'สายฟ้าลูกโซ่ ลูกฟ้า และพายุ ช็อตทำให้ศัตรูเล็กสตัน'],
  pros: ['Hits many targets at once', 'Shock stuns packs; works on fire-resistant foes'], cons: ['Slow ball skills', 'Needs the fire path for Conduction'], prosT: ['โดนหลายเป้า', 'ช็อตสตันฝูง ใช้กับศัตรูทนไฟได้'], consT: ['ลูกฟ้าช้า', 'ต้องผ่านสายไฟเพื่อได้ Conduction'],
  sin: ['pride', 'Pride: crit and bonus vs elites.', 'หยิ่ง: คริและดาเมจต่ออีลีท'], gear: { wo: 1, ws: 0.35, as: 0.2, ele: 'Lightning' }, rot: { ult: 'boss', hpPot: 45 },
  cls: { mage: { g: 'fireball:1 chain_light:5 flame_wall:1 spell_power:3 ball_lightning:5 thunderstorm:5 flame_breath:1 searing_ray:1 conduction:5 ember_heart:4 fire_orbs:1 meteor:2 detonate:1 meteor_swarm:3 @sin:2', a: { int: 7, wis: 2, vit: 1 }, hot: ['chain_light', 'thunderstorm', 'ball_lightning', 'fireball', 'meteor', 'meteor_swarm', 'searing_ray', '@sin'] } } });
A('react', { ic: { archer: 'freeze_trap', mage: 'chain_light' }, tag: 'combo', diff: 3, name: ['Elemental Reaction Combo', 'คอมโบปฏิกิริยาธาตุ'], desc: ['Chain elements: ice on burn = MELT (x1.4), lightning on burn = OVERLOAD (AoE), fire on poison = TOXIC (x1.3), physical on frozen = SHATTER (x1.5).', 'ผสมธาตุให้เกิดปฏิกิริยา: ไอซ์ทับไฟ=หลอมละลาย x1.4, ฟ้าทับไฟ=โอเวอร์โหลด, ไฟทับพิษ=เพลิงพิษ x1.3, ตีกายภาพใส่ตัวที่แข็ง=แตกกระจาย x1.5'],
  pros: ['Big multipliers on every combo', 'Fun and rewarding'], cons: ['Needs a spread of skills (lower ranks)', 'Shatter does not work on bosses'], prosT: ['ตัวคูณสูงทุกคอมโบ', 'สนุกและคุ้มค่า'], consT: ['ต้องกระจายแต้มหลายสกิล', 'แตกกระจายใช้กับบอสไม่ได้'],
  sin: ['envy', 'Envy: damage grows on repeated monster types.', 'ริษยา: ดาเมจสะสมต่อมอนชนิดเดิม'], gear: { wo: 1, ws: 0.4, as: 0.2 }, rot: { ult: 'boss', hpPot: 45 },
  cls: { archer: { name: ['Toxic Fire Hunter', 'พรานเพลิงพิษ'], g: 'power_shot:5 poison_arrow:5 net_shot:2 trap:3 fire_trap:5 bear_trap:3 freeze_trap:5 multishot:2 eagle_eye:3 thick_hide:2 survivalist:3 @sin:2', a: { str: 4, dex: 3, wis: 1, luk: 2 }, hot: ['poison_arrow', 'fire_trap', 'freeze_trap', 'power_shot', 'trap', 'bear_trap', 'multishot', '@sin'] },
    mage: { name: ['Melt and Overload Mage', 'จอมหลอมละลาย'], g: 'fireball:5 flame_wall:2 spell_power:3 chain_light:4 pyromania:3 ice_spikes:5 frost_nova:5 frostbite:3 blink:1 fire_orbs:3 meteor:3 ball_lightning:3 detonate:2 @sin:2', a: { int: 6, wis: 2, luk: 1, vit: 1 }, hot: ['fireball', 'ice_spikes', 'chain_light', 'frost_nova', 'meteor', 'flame_wall', 'ball_lightning', '@sin'] } } });
A('tank', { ic: { swordsman: 'iron_guard', mage: 'arcane_barrier' }, tag: 'def', diff: 1, name: ['Bulwark Tank', 'ผู้พิทักษ์เกราะหนา'], desc: ['Guard, taunt, thorns and a huge life pool; outlast everything.', 'ป้องกัน ยั่วยุ หนาม และเลือดหนาเตอะ อึดกว่าทุกอย่าง'],
  pros: ['Very safe, few potions', 'Reflects damage and holds aggro'], cons: ['Slow kills', 'Low burst'], prosT: ['ปลอดภัยมาก ใช้ยาน้อย', 'สะท้อนดาเมจและดึงเป้า'], consT: ['ฆ่าช้า', 'เบิร์สต์ต่ำ'],
  sin: ['sloth', 'Sloth: +15% defence, standing still charges your next hit.', 'เกียจคร้าน: ป้องกัน +15% ยืนนิ่งชาร์จโจมตี'], gear: { wo: 0.45, ws: 1.25, as: 0.2, u: { dodge: 0.01 } }, rot: { ult: 'always', hpPot: 40, mpPot: 25 },
  cls: { swordsman: { g: 'shield_bash:3 iron_guard:3 iron_body:3 provoke:3 earthsplit:3 tough_skin:5 second_wind:3 thorns:3 battle_hardened:4 warcry:3 shockwave:3 war_banner:3 stomp:3 stalwart:2 avatar_of_war:3 cleave:1 @sin:2', a: { str: 2, vit: 6, wis: 1 }, hot: ['shield_bash', 'iron_guard', 'earthsplit', 'shockwave', 'warcry', 'stomp', 'avatar_of_war', '@sin'] },
    mage: { name: ['Arcane Warden', 'ผู้พิทักษ์อาคม'], g: 'fireball:3 ice_spikes:3 frost_nova:4 arcane_barrier:3 arcane_mind:3 blink:2 frostbite:2 mana_siphon:3 gravity_well:3 chrono_field:3 glacial_aura:3 ward:4 mirror_image:2 absolute_zero:3 @sin:2', a: { int: 3, vit: 5, wis: 2 }, hot: ['arcane_barrier', 'frost_nova', 'glacial_aura', 'gravity_well', 'fireball', 'chrono_field', 'absolute_zero', '@sin'] } } });
A('dodge', { ic: { swordsman: 'blade_dash', archer: 'vanish' }, tag: 'def', diff: 3, name: ['Evasion Duelist', 'นักหลบหลีก'], desc: ['Dodge chance (DEX + evasion gear), invulnerable dashes and vanish; avoid damage instead of absorbing it.', 'โอกาสหลบสูง (DEX + ของหลบ) พุ่งอมตะและหายตัว หลบแทนที่จะรับ'],
  pros: ['Takes no damage when it works', 'Pairs with perfect dodges'], cons: ['Evasion is capped at 40%', 'Does nothing vs area telegraphs'], prosT: ['เมื่อหลบได้ ไม่เสียเลือด', 'เข้ากับการหลบสมบูรณ์แบบ'], consT: ['หลบสูงสุด 40%', 'ไม่ช่วยเรื่องวงอันตราย'],
  sin: ['gluttony', 'Gluttony heals 3% HP on kill to refill after unlucky hits.', 'ตะกละ: ฟื้นเลือดเมื่อสังหาร'], gear: { wo: 0.75, ws: 0.6, as: 0.4, u: { dodge: 0.045 } }, rot: { ult: 'boss', hpPot: 45 },
  cls: { swordsman: { g: 'cleave:2 blade_dash:5 lunge:3 combo_master:3 keen_edge:2 leap:3 rend:3 riposte:3 flurry:2 whirlwind:2 @sin:2', a: { str: 2, dex: 5, vit: 2, luk: 1 }, hot: ['blade_dash', 'riposte', 'lunge', 'leap', 'rend', 'cleave', 'flurry', '@sin'] },
    archer: { g: 'power_shot:3 poison_arrow:2 net_shot:2 fleet_foot:3 trap:2 thick_hide:3 vanish:3 bear_trap:2 fire_trap:2 freeze_trap:2 survivalist:5 multishot:2 seeker:2 call_wolf:2 decoy:3 @sin:2', a: { dex: 6, vit: 2, luk: 1, str: 1 }, hot: ['power_shot', 'multishot', 'vanish', 'poison_arrow', 'bear_trap', 'decoy', 'call_wolf', '@sin'] } } });
A('leech', { ic: { swordsman: 'second_wind' }, tag: 'sust', diff: 2, name: ['Bloodthirst Sustain', 'ดูดเลือดอึดทน'], desc: ['Life leech, heals and frenzy: every hit pays for itself.', 'ดูดเลือด ฮีล และคลั่ง ตีแล้วฟื้นเอง'],
  pros: ['Rarely needs potions', 'Strong in long fights'], cons: ['Leech comes late (Lv23+)', 'Moderate damage'], prosT: ['แทบไม่ใช้ยา', 'เก่งในศึกยาว'], consT: ['ดูดเลือดมาช้า (เลเวล 23+)', 'ดาเมจปานกลาง'],
  sin: ['lust', 'Lust: +4% life leech and +10% attack speed.', 'ราคะ: ดูดเลือด +4% และความเร็ว +10%'], gear: { wo: 0.8, ws: 0.7, as: 0.5, u: { leech: 0.1 } }, rot: { ult: 'boss', hpPot: 35 },
  cls: { swordsman: { g: 'cleave:3 lunge:3 blade_dash:2 rend:3 leap:3 flurry:3 bloodthirst:3 whirlwind:2 boomerang:2 frenzy:3 shield_bash:2 iron_guard:1 second_wind:3 combo_master:3 riposte:2 @sin:2', a: { str: 4, vit: 3, dex: 1, luk: 1 }, hot: ['rend', 'lunge', 'flurry', 'second_wind', 'cleave', 'frenzy', 'leap', '@sin'] } } });
A('boss', { ic: { swordsman: 'earthsplit', archer: 'sunpiercer', mage: 'meteor_swarm' }, tag: 'boss', diff: 2, name: ['Boss Killer', 'นักล่าบอส'], desc: ['Single-target burst, marks, buffs and ultimates timed on bosses.', 'ดาเมจเป้าเดียวแรงสูง มาร์ก บัฟ และอัลติเมทใส่บอส'],
  pros: ['Fast boss kills', 'Ultimates saved for bosses'], cons: ['Slow vs packs', 'Needs level 20+ for full power'], prosT: ['ฆ่าบอสไว', 'เก็บอัลติเมทไว้ใช้กับบอส'], consT: ['ช้ากับฝูง', 'ต้องเลเวล 20+ ถึงสมบูรณ์'],
  sin: ['pride', 'Pride: +22% damage to bosses and elites.', 'หยิ่ง: ดาเมจ +22% ต่อบอสและอีลีท'], gear: { wo: 1.1, ws: 0.4, as: 0.3 }, rot: { ult: 'boss', hpPot: 45, bossFirst: 1 },
  cls: { swordsman: { g: 'cleave:1 shield_bash:3 earthsplit:5 warcry:3 lunge:5 leap:5 riposte:3 keen_edge:3 combo_master:3 flurry:3 whirlwind:1 boomerang:1 frenzy:3 ten_thousand_cuts:3 @sin:3', a: { str: 5, vit: 2, luk: 2, dex: 1 }, hot: ['earthsplit', 'lunge', 'leap', 'riposte', 'warcry', 'flurry', 'ten_thousand_cuts', '@sin'] },
    archer: { g: 'power_shot:3 seeker:2 hunters_mark:3 multishot:1 volley:1 snipe:5 bomb_arrow:5 ricochet:1 arrow_rain:1 steady_aim:3 eagle_eye:3 steady_hands:3 deadeye:5 sunpiercer:3 poison_arrow:2 @sin:3', a: { str: 4, dex: 2, luk: 4 }, hot: ['hunters_mark', 'snipe', 'bomb_arrow', 'steady_aim', 'power_shot', 'sunpiercer', 'poison_arrow', '@sin'] },
    mage: { g: 'fireball:3 flame_wall:1 spell_power:3 fire_orbs:1 meteor:5 flame_breath:3 searing_ray:5 pyromania:3 detonate:5 meteor_swarm:3 chain_light:2 @sin:3', a: { int: 6, luk: 2, wis: 2 }, hot: ['meteor', 'searing_ray', 'detonate', 'fireball', 'flame_breath', 'meteor_swarm', 'chain_light', '@sin'] } } });
A('aoe', { ic: { swordsman: 'shockwave', archer: 'arrow_rain', mage: 'thunderstorm' }, tag: 'pack', diff: 1, name: ['Pack Clearer', 'กวาดฝูง'], desc: ['Wide area skills, pierce and chain: kill whole packs fast.', 'สกิลวงกว้าง ทะลุ ลูกโซ่ ฆ่าทั้งฝูงไว'],
  pros: ['Fastest field farming', 'Easy to play'], cons: ['Low single-target damage', 'MP hungry'], prosT: ['ฟาร์มสนามเร็ว', 'เล่นง่าย'], consT: ['ดาเมจเดี่ยวต่ำ', 'กิน MP'],
  sin: ['gluttony', 'Gluttony heals and restores MP on every kill: perfect for packs.', 'ตะกละ: ฟื้นเลือดและ MP ทุกครั้งที่ฆ่า เหมาะกับฝูง'], gear: { wo: 0.9, ws: 0.5, as: 0.5 }, rot: { ult: 'boss', hpPot: 45 },
  cls: { swordsman: { g: 'cleave:5 whirlwind:5 shield_bash:2 earthsplit:3 shockwave:5 stomp:5 boomerang:3 combo_master:3 blade_dash:1 provoke:1 tough_skin:3 @sin:3', a: { str: 4, vit: 3, wis: 1, dex: 1 }, hot: ['whirlwind', 'cleave', 'shockwave', 'stomp', 'earthsplit', 'boomerang', 'blade_dash', '@sin'] },
    archer: { g: 'power_shot:3 multishot:5 ricochet:5 arrow_rain:5 volley:5 bomb_arrow:3 seeker:2 hunters_mark:1 eagle_eye:2 steady_aim:3 sunpiercer:3 @sin:3', a: { str: 4, dex: 4, vit: 2 }, hot: ['arrow_rain', 'multishot', 'volley', 'ricochet', 'bomb_arrow', 'power_shot', 'sunpiercer', '@sin'] },
    mage: { g: 'fireball:3 flame_wall:5 spell_power:3 chain_light:3 pyromania:2 ball_lightning:5 thunderstorm:5 fire_orbs:3 meteor:5 flame_breath:3 detonate:2 meteor_swarm:3 @sin:3', a: { int: 6, wis: 2, vit: 2 }, hot: ['thunderstorm', 'meteor', 'flame_wall', 'ball_lightning', 'chain_light', 'fireball', 'meteor_swarm', '@sin'] } } });
A('cc', { ic: { swordsman: 'shield_bash', archer: 'net_shot', mage: 'ice_prison' }, tag: 'control', diff: 2, name: ['Crowd Controller', 'จอมควบคุม'], desc: ['Stun, freeze, root, slow, prison and gravity: nothing reaches you.', 'สตัน แช่แข็ง ตรึง หน่วง ขังคุก แรงโน้มถ่วง ไม่ให้ใครเข้าใกล้'],
  pros: ['Very safe fights', 'Great vs melee packs'], cons: ['Bosses resist freeze and stun', 'Lower damage'], prosT: ['สู้ปลอดภัยมาก', 'เก่งกับฝูงระยะประชิด'], consT: ['บอสต้านแช่แข็ง/สตัน', 'ดาเมจต่ำกว่า'],
  sin: ['sloth', 'Sloth: +15% defence and cheaper skills.', 'เกียจคร้าน: ป้องกัน +15% สกิลถูกลง'], gear: { wo: 0.7, ws: 0.65, as: 0.2, u: { cdr: 0.03 } }, rot: { ult: 'boss', hpPot: 40 },
  cls: { swordsman: { g: 'shield_bash:5 earthsplit:5 shockwave:5 stomp:5 provoke:3 iron_guard:2 cleave:2 tough_skin:3 warcry:2 @sin:2', a: { str: 3, vit: 4, wis: 2 }, hot: ['shield_bash', 'shockwave', 'earthsplit', 'stomp', 'provoke', 'cleave', 'warcry', '@sin'] },
    archer: { g: 'power_shot:2 poison_arrow:2 net_shot:5 trap:4 bear_trap:5 freeze_trap:5 vanish:1 fire_trap:1 fleet_foot:3 thick_hide:3 survivalist:2 call_wolf:1 turret:2 spirit_stampede:3 @sin:2', a: { str: 2, dex: 4, vit: 2, wis: 2 }, hot: ['net_shot', 'bear_trap', 'freeze_trap', 'trap', 'power_shot', 'poison_arrow', 'spirit_stampede', '@sin'] },
    mage: { g: 'fireball:3 ice_spikes:5 frost_nova:5 blink:3 gravity_well:5 ice_prison:5 chrono_field:5 glacial_aura:3 frostbite:3 mana_flow:3 arcane_mind:2 arcane_barrier:2 mana_siphon:1 mirror_image:1 absolute_zero:3 @sin:2', a: { int: 5, wis: 3, vit: 2 }, hot: ['frost_nova', 'ice_prison', 'gravity_well', 'chrono_field', 'ice_spikes', 'glacial_aura', 'absolute_zero', '@sin'] } } });
A('kite', { ic: { swordsman: 'boomerang', archer: 'fleet_foot', mage: 'blink' }, tag: 'mobile', diff: 2, name: ['Kiter / Skirmisher', 'นักถอยยิง/ซุ่มโจมตี'], desc: ['Mobility first: dashes, blink, slows and move speed; hit and stay away.', 'เน้นเคลื่อนที่ พุ่ง วาร์ป หน่วง ตีแล้วถอย'],
  pros: ['Avoids melee damage', 'Good vs slow bosses'], cons: ['Needs constant movement', 'Mediocre burst'], prosT: ['หลบดาเมจประชิด', 'เก่งกับบอสช้า'], consT: ['ต้องขยับตลอด', 'เบิร์สต์ปานกลาง'],
  sin: ['lust', 'Lust: attack speed and leech while kiting.', 'ราคะ: ความเร็วโจมตีและดูดเลือด'], gear: { wo: 0.8, ws: 0.5, as: 0.5, u: { move: 0.03 } }, rot: { ult: 'boss', hpPot: 45, kite: 1.6 },
  cls: { swordsman: { name: ['Skirmisher', 'นักซุ่มโจมตี'], g: 'cleave:2 blade_dash:5 lunge:3 combo_master:3 keen_edge:3 leap:5 whirlwind:2 boomerang:5 rend:2 @sin:2', a: { str: 3, dex: 4, vit: 2, luk: 1 }, hot: ['blade_dash', 'leap', 'boomerang', 'lunge', 'cleave', 'whirlwind', 'rend', '@sin'] },
    archer: { name: ['Ranger Kiter', 'พรานถอยยิง'], g: 'power_shot:4 multishot:3 seeker:3 net_shot:3 fleet_foot:3 vanish:3 trap:3 ricochet:3 thick_hide:3 bear_trap:2 hunters_mark:1 @sin:2', a: { str: 3, dex: 5, vit: 2 }, hot: ['power_shot', 'multishot', 'net_shot', 'trap', 'seeker', 'ricochet', 'vanish', '@sin'] },
    mage: { name: ['Blink Kiter', 'จอมวาร์ปถอยยิง'], g: 'fireball:3 spell_power:2 ice_spikes:4 blink:5 frost_nova:3 frostbite:3 chrono_field:3 gravity_well:3 ice_prison:3 @sin:2', a: { int: 5, dex: 2, wis: 2, vit: 1 }, hot: ['fireball', 'ice_spikes', 'blink', 'frost_nova', 'ice_prison', 'gravity_well', 'chrono_field', '@sin'] } } });
A('summon', { ic: { archer: 'call_wolf' }, tag: 'pet', diff: 2, name: ['Beastmaster Summoner', 'จอมเรียกสัตว์'], desc: ['Wolf, decoy and turret fight for you while you shoot.', 'หมาป่า ตัวล่อ และป้อมปืนช่วยสู้ ขณะที่คุณยิง'],
  pros: ['Extra damage sources and aggro control', 'Safe'], cons: ['Summons are time-limited', 'Skills come late (Lv12-24)'], prosT: ['มีแหล่งดาเมจเพิ่มและล่อเป้า', 'ปลอดภัย'], consT: ['ตัวเรียกมีเวลาจำกัด', 'สกิลมาช้า (เลเวล 12-24)'],
  sin: ['sloth', 'Sloth: standing still charges hits while pets fight.', 'เกียจคร้าน: ยืนนิ่งชาร์จโจมตีขณะสัตว์สู้'], gear: { wo: 0.75, ws: 0.5, as: 0.3, u: { cdr: 0.04 } }, rot: { ult: 'boss', hpPot: 45 },
  cls: { archer: { g: 'power_shot:3 poison_arrow:1 net_shot:1 vanish:2 call_wolf:3 trap:1 fire_trap:1 decoy:3 turret:3 spirit_stampede:3 thick_hide:3 forager:3 fleet_foot:3 multishot:2 @sin:2', a: { str: 4, dex: 2, vit: 2, wis: 2 }, hot: ['call_wolf', 'turret', 'decoy', 'power_shot', 'multishot', 'spirit_stampede', 'poison_arrow', '@sin'] } } });
A('trap', { ic: { archer: 'bear_trap' }, tag: 'trap', diff: 2, name: ['Trap Master', 'จอมกับดัก'], desc: ['Spike, bear, fire and freeze traps: the fight is won before it starts.', 'กับดักหนาม หมี ไฟ และน้ำแข็ง ชนะก่อนเริ่มสู้'],
  pros: ['Huge damage when enemies path into traps', 'Very safe'], cons: ['Needs positioning', 'Weaker vs mobile bosses'], prosT: ['ดาเมจสูงเมื่อศัตรูเดินเข้ากับดัก', 'ปลอดภัยมาก'], consT: ['ต้องวางตำแหน่ง', 'อ่อนกับบอสเคลื่อนที่'],
  sin: ['sloth', 'Sloth: -15% MP cost, slam when you wait.', 'เกียจคร้าน: ลด MP 15%'], gear: { wo: 0.85, ws: 0.5, as: 0.2, u: { cdr: 0.04 } }, rot: { ult: 'boss', hpPot: 45 },
  cls: { archer: { g: 'power_shot:2 poison_arrow:1 trap:5 net_shot:3 bear_trap:5 fire_trap:5 freeze_trap:5 thick_hide:3 survivalist:5 vanish:1 call_wolf:1 turret:2 spirit_stampede:3 @sin:2', a: { str: 4, dex: 2, wis: 2, vit: 2 }, hot: ['bear_trap', 'fire_trap', 'freeze_trap', 'trap', 'net_shot', 'power_shot', 'spirit_stampede', '@sin'] } } });
A('ult', { ic: { swordsman: 'ten_thousand_cuts', archer: 'sunpiercer', mage: 'absolute_zero' }, tag: 'ult', diff: 2, name: ['Ultimate Spammer', 'จอมอัลติเมท'], desc: ['Cooldown reduction (WIS, Clarity gear) so both ultimates come back fast.', 'ลดคูลดาวน์ (WIS ของลดคูลดาวน์) ให้อัลติเมทกลับมาไว'],
  pros: ['Two ultimates with high uptime', 'Great boss burst windows'], cons: ['Needs Lv24-30 to shine', 'Weak between ultimates'], prosT: ['อัลติเมททั้งสองใช้บ่อย', 'ช่วงเบิร์สต์บอสแรง'], consT: ['ต้องเลเวล 24-30', 'ช่วงระหว่างอัลติเมทอ่อน'],
  sin: ['sloth', 'Sloth: -15% MP cost for 70-80 MP ultimates.', 'เกียจคร้าน: ลดค่า MP 15% ให้อัลติเมทราคาแพง'], gear: { wo: 0.8, ws: 0.4, as: 0.2, u: { cdr: 0.09 } }, rot: { ult: 'always', hpPot: 45, mpReserve: 5 },
  cls: { swordsman: { g: 'cleave:3 lunge:5 blade_dash:2 combo_master:3 whirlwind:3 boomerang:3 frenzy:3 ten_thousand_cuts:3 shield_bash:5 provoke:3 warcry:5 war_banner:3 iron_guard:3 avatar_of_war:3 @sin:2', a: { str: 3, wis: 5, vit: 2 }, hot: ['lunge', 'whirlwind', 'warcry', 'frenzy', 'cleave', 'ten_thousand_cuts', 'avatar_of_war', '@sin'] },
    archer: { g: 'power_shot:2 multishot:2 seeker:2 ricochet:3 arrow_rain:3 steady_aim:3 sunpiercer:3 poison_arrow:3 net_shot:3 vanish:3 call_wolf:3 turret:3 spirit_stampede:3 trap:3 @sin:2', a: { str: 3, dex: 2, wis: 5 }, hot: ['arrow_rain', 'power_shot', 'steady_aim', 'poison_arrow', 'call_wolf', 'sunpiercer', 'spirit_stampede', '@sin'] },
    mage: { g: 'fireball:2 flame_wall:2 spell_power:3 fire_orbs:2 meteor:3 detonate:3 meteor_swarm:3 ice_spikes:3 frost_nova:3 gravity_well:3 ice_prison:3 mana_flow:5 arcane_barrier:2 mana_siphon:2 mirror_image:2 absolute_zero:3 @sin:2', a: { int: 4, wis: 6 }, hot: ['meteor', 'frost_nova', 'detonate', 'fireball', 'ice_prison', 'meteor_swarm', 'absolute_zero', '@sin'] } } });
A('farm', { ic: { swordsman: 'whirlwind', archer: 'multishot', mage: 'ball_lightning' }, tag: 'farm', diff: 1, name: ['Treasure Hunter (Farm)', 'นักล่าสมบัติ (ฟาร์ม)'], desc: ['LUK for drop rate and crit, fast pack kills, Greed for gold. The bot cannot measure loot value; it measures clear speed only.', 'LUK เพิ่มอัตราดรอปและคริ ฆ่าฝูงไว โลภะเพิ่มทอง (บอทวัดได้แค่ความเร็วฆ่า)'],
  pros: ['More drops and gold (LUK x0.4 drop, Greed +30% gold/+12% drop)', 'Quick field clears'], cons: ['Lower boss performance', 'No gold or drop affixes exist on gear'], prosT: ['ดรอปและทองมากขึ้น', 'เคลียร์สนามไว'], consT: ['สู้บอสอ่อนกว่า', 'ไม่มีออฟชั่นทอง/ดรอปบนของ'],
  sin: ['greed', 'Greed: +30% gold and +12% drop rate.', 'โลภะ: ทอง +30% ดรอป +12%'], gear: { wo: 0.7, ws: 0.4, as: 0.4, u: { drop: 0.02, xp: 0.012, gold: 0.006 } }, rot: { ult: 'boss', hpPot: 45 },
  cls: { swordsman: { g: 'cleave:5 whirlwind:5 blade_dash:3 combo_master:3 lunge:3 keen_edge:3 boomerang:3 leap:3 @sin:5', a: { str: 3, luk: 5, vit: 2 }, hot: ['whirlwind', 'cleave', 'boomerang', 'lunge', 'blade_dash', 'leap', 'rend', '@sin'] },
    archer: { g: 'power_shot:3 multishot:5 ricochet:3 arrow_rain:4 eagle_eye:3 poison_arrow:2 net_shot:2 trap:3 fire_trap:2 decoy:1 forager:3 fleet_foot:3 @sin:5', a: { str: 3, dex: 2, luk: 5 }, hot: ['multishot', 'arrow_rain', 'ricochet', 'power_shot', 'poison_arrow', 'trap', 'fire_trap', '@sin'] },
    mage: { g: 'fireball:3 flame_wall:3 spell_power:3 chain_light:3 ball_lightning:5 thunderstorm:5 meteor:3 fire_orbs:2 pyromania:2 @sin:5', a: { int: 5, luk: 4, wis: 1 }, hot: ['thunderstorm', 'ball_lightning', 'meteor', 'flame_wall', 'chain_light', 'fireball', 'fire_orbs', '@sin'] } } });
A('support', { ic: { swordsman: 'war_banner' }, tag: 'buff', diff: 2, name: ['Warlord (Buffer)', 'จอมทัพ (บัฟ)'], desc: ['War cry, war banner, avatar: permanent buffs for you and your mercenary. Buffs affect only you and your merc; there is no party.', 'วอร์ครี ธงศึก อวตาร บัฟตลอดสำหรับคุณและทหารรับจ้าง (เกมนี้ไม่มีปาร์ตี้)'],
  pros: ['Big buff uptime incl. mercenary', 'Sturdy'], cons: ['Modest own damage', 'Only helps you and your merc'], prosT: ['บัฟตลอดรวมทหารรับจ้าง', 'อึด'], consT: ['ดาเมจตัวเองปานกลาง', 'ช่วยได้แค่คุณและทหาร'],
  sin: ['sloth', 'Sloth: +15% defence.', 'เกียจคร้าน: ป้องกัน +15%'], gear: { wo: 0.6, ws: 0.9, as: 0.3, u: { cdr: 0.04 } }, rot: { ult: 'always', hpPot: 40 },
  cls: { swordsman: { g: 'shield_bash:2 provoke:3 warcry:5 war_banner:3 avatar_of_war:3 iron_guard:2 earthsplit:3 tough_skin:3 cleave:3 lunge:2 combo_master:3 second_wind:2 @sin:2', a: { str: 3, vit: 4, wis: 3 }, hot: ['warcry', 'war_banner', 'shield_bash', 'earthsplit', 'cleave', 'avatar_of_war', 'lunge', '@sin'] } } });

/* the three later classes (priest, assassin, monk): class blocks for the archetypes they can really play */
function NC(id, cls, g, a, hot) { const o = ARCH[id]; if (!o) return; o.cls[cls] = { g, a, hot }; o.ic[cls] = hot[0]; }
NC('boss', 'priest', 'holy_smite:3 divine_judgment:5 radiance:5 zealots_vow:3 searing_light:5 divine_zeal:3 heavens_lance:3 faith:3 blessed_aim:4 mending_light:3 @sin:3', { int: 3, wis: 5, vit: 1 }, ['divine_judgment', 'searing_light', 'zealots_vow', 'holy_smite', 'mending_light', 'heavens_lance', 'rebuke', '@sin']);
NC('aoe', 'priest', 'holy_smite:2 holy_nova:5 consecrated_ground:5 pillars_of_light:5 halo_spheres:5 radiance:5 divine_zeal:3 chains_of_faith:3 faith:3 heavens_lance:1 @sin:3', { int: 3, wis: 5, vit: 1 }, ['holy_nova', 'consecrated_ground', 'pillars_of_light', 'halo_spheres', 'holy_smite', 'chains_of_faith', 'heavens_lance', '@sin']);
NC('tank', 'priest', 'mending_light:5 aegis_blessing:5 aegis_prayer:3 purifying_ward:3 wrath_mantle:3 vitality:5 serene_mind:4 holy_ward:4 sanctuary:5 seraphs_descent:3 holy_smite:2 @sin:2', { vit: 4, wis: 4, int: 1 }, ['aegis_prayer', 'purifying_ward', 'mending_light', 'aegis_blessing', 'wrath_mantle', 'sanctuary', 'seraphs_descent', '@sin']);
NC('support', 'priest', 'mending_light:5 aegis_blessing:5 sanctuary:5 hymn_of_light:3 rejuvenation:5 devotion:5 vitality:3 seraphs_descent:3 holy_smite:2 @sin:2', { wis: 5, vit: 3, int: 1 }, ['sanctuary', 'aegis_blessing', 'rejuvenation', 'hymn_of_light', 'mending_light', 'seraphs_descent', 'holy_smite', '@sin']);
NC('leech', 'priest', 'mending_light:5 rejuvenation:5 vitality:5 holy_smite:3 holy_nova:3 purifying_ward:3 wrath_mantle:3 devotion:3 aegis_blessing:3 @sin:2', { vit: 4, wis: 4, int: 1 }, ['rejuvenation', 'mending_light', 'purifying_ward', 'wrath_mantle', 'holy_smite', 'holy_nova', 'aegis_blessing', '@sin']);
NC('cc', 'priest', 'rebuke:5 binding_prayer:5 hymn_of_light:3 holy_nova:3 pillars_of_light:3 purifying_ward:3 devotion:3 mending_light:2 @sin:2', { wis: 4, int: 3, vit: 2 }, ['rebuke', 'binding_prayer', 'hymn_of_light', 'pillars_of_light', 'holy_nova', 'purifying_ward', 'mending_light', '@sin']);
NC('ult', 'priest', 'holy_smite:3 divine_judgment:3 heavens_lance:3 seraphs_descent:3 devotion:5 faith:3 mending_light:2 aegis_blessing:2 @sin:3', { wis: 5, int: 3, vit: 1 }, ['heavens_lance', 'seraphs_descent', 'divine_judgment', 'holy_smite', 'mending_light', 'aegis_blessing', 'holy_nova', '@sin']);
NC('farm', 'priest', 'holy_smite:3 holy_nova:5 consecrated_ground:3 pillars_of_light:3 halo_spheres:3 radiance:3 faith:3 divine_zeal:3 @sin:5', { int: 3, wis: 3, luk: 4 }, ['holy_nova', 'pillars_of_light', 'consecrated_ground', 'halo_spheres', 'holy_smite', 'mending_light', 'chains_of_faith', '@sin']);
NC('crit', 'assassin', 'shadow_slash:2 gouge:3 deathblow:5 death_mark:3 lethality:5 killer_instinct:3 crescent_rend:3 killing_spree:3 thousand_shadows:3 night_sense:4 @sin:3', { dex: 4, luk: 4, str: 1 }, ['deathblow', 'death_mark', 'killing_spree', 'crescent_rend', 'gouge', 'thousand_shadows', 'shadow_step', '@sin']);
NC('aspd', 'assassin', 'shadow_slash:3 shadow_step:2 shade_rush:3 razor_dance:5 crescent_rend:3 swift_blade:5 killing_spree:3 lethality:3 knife_fan:3 @sin:2', { dex: 6, luk: 2, str: 1 }, ['razor_dance', 'shade_rush', 'shadow_slash', 'crescent_rend', 'killing_spree', 'knife_fan', 'shadow_step', '@sin']);
NC('glass', 'assassin', 'deathblow:5 death_mark:3 killing_spree:3 lethality:5 killer_instinct:3 thousand_shadows:3 gouge:3 shadow_step:3 pounce:3 @sin:3', { dex: 4, luk: 5 }, ['deathblow', 'death_mark', 'killing_spree', 'thousand_shadows', 'gouge', 'shadow_step', 'pounce', '@sin']);
NC('dot', 'assassin', 'venom_dart:5 toxic_cloud:5 gouge:5 crescent_rend:3 venom_lore:5 venom_coat:3 rain_of_daggers:3 caltrops:3 night_sense:2 @sin:3', { dex: 4, luk: 3, str: 2 }, ['toxic_cloud', 'venom_dart', 'gouge', 'crescent_rend', 'venom_coat', 'rain_of_daggers', 'caltrops', '@sin']);
NC('dodge', 'assassin', 'shadow_step:5 smoke_bomb:3 nimble:5 shadow_walk:3 shadow_slash:3 gouge:3 pounce:3 blinding_dust:3 shadow_doubles:3 @sin:2', { dex: 6, luk: 2, vit: 1 }, ['shadow_step', 'smoke_bomb', 'shadow_doubles', 'blinding_dust', 'pounce', 'shadow_slash', 'gouge', '@sin']);
NC('boss', 'assassin', 'shadow_slash:2 gouge:3 deathblow:5 death_mark:3 killing_spree:3 venom_coat:3 thousand_shadows:3 lethality:5 killer_instinct:3 smoke_bomb:3 @sin:3', { dex: 4, luk: 3, str: 2 }, ['deathblow', 'death_mark', 'killing_spree', 'venom_coat', 'thousand_shadows', 'smoke_bomb', 'gouge', '@sin']);
NC('kite', 'assassin', 'venom_dart:5 knife_fan:5 caltrops:3 snare_trap:3 shadow_step:5 pounce:3 smoke_bomb:3 shadow_walk:3 nimble:3 @sin:2', { dex: 6, luk: 2, vit: 1 }, ['venom_dart', 'knife_fan', 'caltrops', 'snare_trap', 'shadow_step', 'pounce', 'smoke_bomb', '@sin']);
NC('trap', 'assassin', 'caltrops:5 snare_trap:5 venom_dart:3 toxic_cloud:3 smoke_bomb:3 blinding_dust:3 venom_lore:3 night_sense:3 rain_of_daggers:2 @sin:2', { dex: 5, luk: 3, str: 1 }, ['snare_trap', 'caltrops', 'toxic_cloud', 'venom_dart', 'blinding_dust', 'smoke_bomb', 'rain_of_daggers', '@sin']);
NC('summon', 'assassin', 'shadow_doubles:3 shadow_slash:3 venom_dart:3 smoke_bomb:3 shadow_step:3 venom_lore:5 nimble:3 killing_spree:2 @sin:2', { dex: 5, luk: 3, str: 1 }, ['shadow_doubles', 'venom_dart', 'smoke_bomb', 'shadow_step', 'shadow_slash', 'killing_spree', 'pounce', '@sin']);
NC('ult', 'assassin', 'shadow_slash:2 gouge:3 deathblow:3 thousand_shadows:3 rain_of_daggers:3 killing_spree:3 lethality:3 venom_coat:2 @sin:3', { dex: 5, luk: 3, str: 1 }, ['thousand_shadows', 'rain_of_daggers', 'deathblow', 'killing_spree', 'gouge', 'shadow_step', 'venom_coat', '@sin']);
NC('aoe', 'assassin', 'shadow_slash:3 razor_dance:5 crescent_rend:3 knife_fan:5 toxic_cloud:5 rain_of_daggers:3 venom_lore:5 swift_blade:3 @sin:3', { dex: 5, luk: 2, str: 2 }, ['razor_dance', 'knife_fan', 'toxic_cloud', 'crescent_rend', 'shadow_slash', 'rain_of_daggers', 'blinding_dust', '@sin']);
NC('farm', 'assassin', 'shadow_slash:3 razor_dance:5 knife_fan:5 toxic_cloud:3 shadow_step:3 cutpurse:3 swift_blade:3 venom_lore:3 @sin:5', { dex: 4, luk: 5 }, ['razor_dance', 'knife_fan', 'toxic_cloud', 'shadow_slash', 'shadow_step', 'crescent_rend', 'venom_dart', '@sin']);
NC('aspd', 'monk', 'palm_strike:3 flying_kick:2 hundred_fists:5 whirling_fists:5 swift_fists:5 tiger_fury:3 chi_surge:4 sweeping_kick:3 nine_dragon_fist:3 @sin:2', { dex: 5, str: 3, vit: 1 }, ['hundred_fists', 'whirling_fists', 'palm_strike', 'sweeping_kick', 'tiger_fury', 'flying_kick', 'nine_dragon_fist', '@sin']);
NC('tank', 'monk', 'palm_strike:2 diamond_body:3 meditation:5 palm_counter:3 qi_barrier:3 inner_peace:5 spirit_ward:4 toughened:5 reflecting_palm:3 celestial_ascension:3 chi_mandala:5 @sin:2', { vit: 5, str: 3, wis: 1 }, ['diamond_body', 'palm_counter', 'qi_barrier', 'meditation', 'reflecting_palm', 'chi_mandala', 'celestial_ascension', '@sin']);
NC('aoe', 'monk', 'palm_strike:2 whirling_fists:5 sweeping_kick:5 earth_slam:5 dragon_palm:5 iron_knuckle:3 toughened:3 nine_dragon_fist:3 @sin:3', { str: 5, dex: 3, vit: 2 }, ['whirling_fists', 'sweeping_kick', 'earth_slam', 'dragon_palm', 'palm_strike', 'nine_dragon_fist', '@sin']);
NC('cc', 'monk', 'palm_strike:3 sweeping_kick:5 earth_slam:5 stunning_palm:5 dragon_palm:3 palm_counter:3 toughened:3 @sin:2', { str: 4, vit: 3, dex: 2 }, ['stunning_palm', 'earth_slam', 'sweeping_kick', 'dragon_palm', 'palm_counter', 'palm_strike', '@sin']);
NC('dodge', 'monk', 'flying_kick:5 cloud_step:5 lotus_step:5 palm_strike:3 tiger_pounce:3 diamond_body:2 palm_counter:3 deep_breath:3 hundred_fists:3 @sin:2', { dex: 6, vit: 2, str: 1 }, ['cloud_step', 'flying_kick', 'palm_counter', 'tiger_pounce', 'palm_strike', 'hundred_fists', 'diamond_body', '@sin']);
NC('leech', 'monk', 'palm_strike:3 meditation:5 inner_peace:5 diamond_body:3 qi_burst:3 reflecting_palm:3 spirit_aura:3 toughened:3 celestial_ascension:3 @sin:2', { vit: 5, str: 3, wis: 1 }, ['meditation', 'diamond_body', 'spirit_aura', 'reflecting_palm', 'qi_burst', 'palm_strike', 'celestial_ascension', '@sin']);
NC('boss', 'monk', 'palm_strike:2 chi_wave:3 earth_slam:5 stunning_palm:5 dragon_palm:5 tiger_pounce:5 tiger_fury:3 nine_dragon_fist:3 iron_knuckle:3 chi_surge:4 @sin:3', { str: 5, dex: 3, vit: 2 }, ['tiger_fury', 'nine_dragon_fist', 'earth_slam', 'stunning_palm', 'dragon_palm', 'tiger_pounce', 'chi_wave', '@sin']);
NC('crit', 'monk', 'palm_strike:3 chi_wave:3 tiger_pounce:5 dragon_palm:3 chi_surge:4 tiger_fury:3 nine_dragon_fist:3 iron_knuckle:3 swift_fists:3 @sin:3', { str: 4, dex: 3, luk: 3 }, ['tiger_pounce', 'dragon_palm', 'tiger_fury', 'chi_wave', 'palm_strike', 'nine_dragon_fist', 'flying_kick', '@sin']);
NC('ult', 'monk', 'palm_strike:2 chi_wave:3 nine_dragon_fist:3 celestial_ascension:3 tiger_fury:3 chi_surge:3 meditation:3 diamond_body:2 @sin:3', { str: 5, vit: 3, dex: 1 }, ['nine_dragon_fist', 'celestial_ascension', 'tiger_fury', 'chi_wave', 'meditation', 'palm_strike', 'diamond_body', '@sin']);
NC('farm', 'monk', 'palm_strike:3 whirling_fists:5 sweeping_kick:5 chi_wave:3 flying_kick:3 iron_knuckle:3 swift_fists:3 @sin:5', { str: 4, dex: 3, luk: 4 }, ['whirling_fists', 'sweeping_kick', 'chi_wave', 'palm_strike', 'flying_kick', 'earth_slam', '@sin']);
NC('support', 'monk', 'chi_mandala:5 spirit_aura:3 meditation:5 diamond_body:3 qi_barrier:3 inner_peace:5 deep_breath:3 celestial_ascension:3 palm_strike:2 @sin:2', { wis: 4, vit: 4, str: 1 }, ['chi_mandala', 'spirit_aura', 'meditation', 'qi_barrier', 'diamond_body', 'celestial_ascension', 'palm_strike', '@sin']);

/* infeasible (class, archetype) pairs with the real reason (verified against D.SKILLS / D.PASSIVES / calcStats / combat.js) */
const NOPE = {
  swordsman: { fire: 'No fire skills or fire passive (only the Wrath sin skill burns).', ice: 'No ice skill: nothing freezes, so no ice build.', lightning: 'No lightning skill or passive.', react: 'Reactions need two elements; the swordsman has none (no freeze, poison or elemental skill).', summon: 'No summon skills (wolf/turret/clones are archer and mage).', trap: 'No traps in the swordsman trees.' },
  archer: { fire: 'Only Fire Trap is fire: not enough for a fire build.', ice: 'Only Freeze Trap is ice: not enough for an ice build.', lightning: 'No lightning skills.', tank: 'No guard, taunt or defence passive (only Thick Hide HP and the Decoy).', leech: 'No leech passive or heal skill (leech only from gear affix / Lust).', support: 'Buffs only hit yourself and your merc; Steady Aim and Hunter\'s Mark are already part of Crit/Boss.' },
  mage: { aspd: 'Spell damage ignores attack speed; there is no aspd passive for the mage.', dodge: 'No evasion passive or skill (DEX gives only 0.12% each); Blink is a reposition, not a dodge.', leech: 'No life leech: Mana Siphon drains MP, not HP.', summon: 'Only Mirror Image exists as a summon: not enough for a style.', trap: 'No traps for the mage.', support: 'Buffs only affect yourself; the mage has no buff skill.' }
};
for (const cls in NOPE) for (const id in NOPE[cls]) B.infeasible.push({ cls, style: id, reason: NOPE[cls][id] });
B.infeasible.push({ cls: 'all', style: 'dark', reason: 'Dark Specialist: only Gravity Well and Mana Siphon (mage) and the sin skills deal dark damage; there is no dark passive, so there is no stand-alone dark build.' });
B.infeasible.push({ cls: 'all', style: 'light', reason: 'Light Specialist: Arcane Barrier, Mirror Image and Chrono Field are utility with weak light damage; only the weapon affix scales light. Not a build.' });

/* ARCH + class block -> flattened style variant (what the rest of the code uses) */
B.styles = ARCH;
B.variant = function (id, cls) {
  const a = ARCH[id], c = a && a.cls[cls]; if (!a || !c) return null;
  if (c._v) return c._v;
  const v = Object.assign({}, a, { id, cls, name: c.name || a.name, desc: c.desc || a.desc, goals: parseGoals(c.g), attr: c.a, hot: c.hot || [], ic: (a.ic[cls] || Object.values(a.ic)[0]) });
  return (c._v = v);
};
B.listFor = cls => B.order.filter(id => ARCH[id].cls[cls]);
B.infeasibleFor = cls => B.infeasible.filter(x => x.cls === cls || x.cls === 'all');

/* ================================================================== character state + migration + hooks */
S_('k_build', 'Build assistant', 'ผู้ช่วยจัดบิลด์');
function ensure(c) {
  if (!c) return null; const b = c.build = (c.build && typeof c.build === 'object') ? c.build : {};
  if (typeof b.style !== 'string' || (b.style.indexOf('custom:') !== 0 && !ARCH[b.style])) b.style = null;
  if (b.style && b.style.indexOf('custom:') !== 0 && !(ARCH[b.style].cls[c.cls])) b.style = null;
  b.follow = !!b.follow; b.rot = b.rot !== false; if (!Array.isArray(b.custom)) b.custom = [];
  b.custom = b.custom.filter(x => x && typeof x.name === 'string' && typeof x.goals === 'string' && ARCH[x.base] && ARCH[x.base].cls[c.cls]).slice(0, 5); for (const x of b.custom) { if (!x.attr || typeof x.attr !== 'object') x.attr = {}; if (!Array.isArray(x.hot)) x.hot = []; }
  if (b.style && b.style.indexOf('custom:') === 0 && !b.custom[+b.style.slice(7)]) b.style = null;
  if (!b.content || typeof b.content !== 'object') b.content = { boss: 0, farm: 0 }; b.content.boss = +b.content.boss || 0; b.content.farm = +b.content.farm || 0;
  return b;
}
B.ensure = ensure;
{ const _mig = SB.migrate; SB.migrate = function (c) { const r = _mig ? (_mig.call(this, c) || c) : c; try { ensure(r); } catch (e) { console.error('build migrate', e); } return r; }; }
SB.DEFAULT_KEYS.build = 'KeyN'; if (!SB.settings.keys.build) SB.settings.keys.build = 'KeyN';
/* auto-follow on level up */
{ const _add = SB.addXp; SB.addXp = function (c, amount) {
  const lv0 = c.lv, r = _add.apply(this, arguments);
  try { if (c.lv > lv0 && c.build && c.build.follow && c.build.style && c === cur()) { const res = B.follow(c); if (res && (res.learned.length || res.ap) && SB.UI) SB.UI.toast(T('bd_followed', { n: res.learned.length, a: res.ap, s: styleName(c, c.build.style) }), '#ffd23f'); } } catch (e) { console.error('build follow', e); }
  return r; }; }
/* content tracking: what the player does decides the recommendation */
if (SB.Game && SB.Game.enterZone) { const _ez = SB.Game.enterZone; SB.Game.enterZone = function (id) {
  const r = _ez.apply(this, arguments);
  try { const c = cur(), z = D.ZONES[id]; if (c && z) { const b = ensure(c), k = z.kind === 'field' ? 'farm' : (z.kind === 'dungeon' || z.kind === 'worldboss' || z.kind === 'arena') ? 'boss' : null; if (k) { b.content.boss *= 0.85; b.content.farm *= 0.85; b.content[k] += 1; } } } catch (e) { console.error(e); }
  return r; }; }

/* ================================================================== gear advisor */
const reqLv = it => Math.max(1, it.ilvl - 2);
const SLOT_LIST = ['weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory', 'accessory2'];
B.statsWith = function (c, eq) { const t = Object.assign({}, c, { equip: eq, buffs: [] }); return SB.calcStats(t); };
/* the style objective over derived stats: offence x survivability x utility */
B.objective = function (o, st, cls) {
  const g = st.gear || {}, mag = cls === 'mage';
  const pw = Math.max(1, mag ? o.M : o.P), critF = 1 + Math.min(o.crit, 100) / 100 * (o.critDmg / 100 - 1);
  const eleF = g.ele ? 1 + (o['dmg' + g.ele] || 0) / 100 : 1 + ((o.dmgFire || 0) + (o.dmgIce || 0) + (o.dmgLightning || 0) + (o.dmgDark || 0) + (o.dmgLight || 0)) / 500;
  const off = pw * critF * (1 + (o.allDmg || 0) / 100) * eleF * Math.pow(Math.max(0.3, o.aspd), g.as == null ? 0.5 : g.as);
  const surv = o.maxHp * (1 + o.def / (o.def + 60)) * (1 + (o.dodge || 0) / 100 * 1.5) * (1 + (o.resFire + o.resIce + o.resLightning) / 600);
  let util = 0; const u = g.u || {};
  util += (u.cdr || 0) * o.cdr + (u.move || 0) * (o.move - 1) * 100 + (u.leech || 0) * o.leech + (u.dodge || 0) * (o.dodge || 0) + (u.drop || 0) * (o.drop || 0) + (u.xp || 0) * (o.xp || 0) + (u.gold || 0) * (o.gold || 0);
  const mpF = 1 + Math.min(1, o.maxMp / 400) * 0.1;
  return Math.pow(off, g.wo == null ? 1 : g.wo) * Math.pow(surv, g.ws == null ? 0.4 : g.ws) * (1 + util) * mpF;
};
const styleOf = (c, id) => { if (!id) return null; if (id.indexOf('custom:') === 0) { const cb = (c.build.custom || [])[+id.slice(7)]; return cb ? B.variant(cb.base, c.cls) : null; } return B.variant(id, c.cls); };
B.styleOf = styleOf;
const eligible = (c, it, slot) => it && it.kind === 'gear' && c.lv >= reqLv(it) && (slot === 'weapon' ? (!it.wtype || D.CLASSES[c.cls].pref.indexOf(it.wtype) >= 0) : true) && (it.slot === slot || (it.slot === 'accessory' && slot === 'accessory2'));
B.score = (c, st, eq) => B.objective(B.statsWith(c, eq), st, c.cls);
/* gain (%) of replacing the item in `slot` by `it` (all else equal) */
B.itemGain = function (c, st, it, slotHint) {
  const eq = Object.assign({}, c.equip), slot = slotHint || (it.slot === 'accessory' ? (c.equip.accessory ? (c.equip.accessory2 ? 'accessory' : 'accessory2') : 'accessory') : it.slot);
  if (c.equip[slot] === it) return 0; const base = B.score(c, st, eq); eq[slot] = it; return (B.score(c, st, eq) / base - 1) * 100;
};
/* the best set from inventory + equipped: greedy hill-climb, two passes */
B.bestGear = function (c, st) {
  const pool = []; for (const it of c.inv) if (it && it.kind === 'gear') pool.push(it); for (const s of SLOT_LIST) if (c.equip[s]) pool.push(c.equip[s]);
  const eq = Object.assign({}, c.equip), before = B.score(c, st, eq);
  for (let pass = 0; pass < 3; pass++) {
    let changed = false;
    for (const s of SLOT_LIST) {
      let best = eq[s] || null, bs = best ? B.score(c, st, eq) : B.score(c, st, Object.assign({}, eq, { [s]: undefined }));
      const used = new Set(SLOT_LIST.filter(x => x !== s && eq[x]).map(x => eq[x].uid));
      for (const it of pool) { if (used.has(it.uid) || it === eq[s] || !eligible(c, it, s)) continue; const t = Object.assign({}, eq, { [s]: it }); const sc = B.score(c, st, t); if (sc > bs * 1.0005) { bs = sc; best = it; } }
      if (best !== (eq[s] || null)) { eq[s] = best; changed = true; }
    }
    if (!changed) break;
  }
  const after = B.score(c, st, eq), changes = [];
  for (const s of SLOT_LIST) if ((eq[s] || null) !== (c.equip[s] || null)) changes.push({ slot: s, from: c.equip[s] || null, to: eq[s] || null });
  return { eq, before, after, gain: (after / before - 1) * 100, changes };
};
/* put a target equipment map on the character; items are found by uid in inventory + equipment; returns false when the inventory has no room */
B.setEquip = function (c, target) {
  const all = {}; for (const it of c.inv) if (it && it.uid) all[it.uid] = it; for (const s of SLOT_LIST) if (c.equip[s]) all[c.equip[s].uid] = c.equip[s];
  const want = {}; for (const s of SLOT_LIST) if (target[s] && all[target[s].uid]) want[s] = all[target[s].uid];
  const wantIds = new Set(Object.values(want).map(x => x.uid));
  const loose = []; for (const s of SLOT_LIST) { const it = c.equip[s]; if (it && !wantIds.has(it.uid)) loose.push(it); delete c.equip[s]; }
  for (let i = 0; i < c.inv.length; i++) if (c.inv[i] && wantIds.has(c.inv[i].uid)) c.inv[i] = null;
  for (const s in want) c.equip[s] = want[s];
  for (const it of loose) if (!SB.addToList(c.inv, SB.invSize(c), it)) { SB.addToList(c.inv, 999, it); }
  if (SB.Game && SB.Game.recalc && SB.G && SB.G.p) SB.Game.recalc(); return true;
};
B._undoGear = null;
B.equipBest = function (c, styleId) {
  const st = styleOf(c, styleId); if (!st) return null; const r = B.bestGear(c, st); if (!r.changes.length) return r;
  B._undoGear = { snap: Object.assign({}, c.equip), cid: c.id, gain: r.gain }; B.setEquip(c, r.eq); r.applied = true; return r;
};
B.undoGear = function (c) { const u = B._undoGear; if (!u || u.cid !== c.id) return false; B.setEquip(c, u.snap); B._undoGear = null; return true; };
B.gearPriority = function (st, c) { // human-readable stat priority list from the weights
  const g = st.gear || {}, u = g.u || {}, L = [], mag = (c ? c.cls : st.cls) === 'mage';
  L.push([mag ? 'matk' : 'atk', g.wo || 1]); if (mag) L.push(['int', (g.wo || 1) * 0.9]); else L.push(['str', (g.wo || 1) * 0.8]);
  if ((g.as || 0.4) >= 0.6) L.push(['aspd', g.as]); L.push(['crit', (g.wo || 1) * 0.4], ['critDmg', (g.wo || 1) * 0.3]);
  if (g.ele) L.push(['dmg' + g.ele, g.wo || 1]);
  if ((g.ws || 0) >= 0.5) { L.push(['maxHp', g.ws], ['def', g.ws * 0.8], ['vit', g.ws * 0.7]); }
  for (const k in u) L.push([k === 'dodge' ? 'dodge' : k === 'move' ? 'move' : k, u[k] * 10]);
  return L.sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x[0]);
};

const styleName = (c, id) => { if (!id) return ''; if (id.indexOf('custom:') === 0) { const cb = (c.build.custom || [])[+id.slice(7)]; return cb ? cb.name : '?'; } const v = B.variant(id, c.cls); return v ? N({ en: v.name[0], th: v.name[1] }) : id; };
B.styleName = styleName;
const pick = a => a[SB.settings.lang === 'en' ? 0 : 1] || a[0];
B.tx = pick;

/* ================================================================== auto-battle rotation (hook into SB.Auto) */
const AOEK = new Set(['nova', 'spin', 'rings', 'wave', 'ground', 'storm', 'wall', 'volley', 'ball', 'cone', 'arc', 'xslash', 'abszero', 'swarm', 'chain']);
let rotCache = { key: null, cfg: null };
B.rotation = function (c) { // -> cfg | null
  const b = c && c.build; if (!b || !b.style || b.rot === false) return null;
  const key = c.id + '|' + b.style + '|' + c.lv + '|' + JSON.stringify(b.custom && b.style.indexOf('custom:') === 0 ? b.custom[+b.style.slice(7)] : 0); if (rotCache.key === key) return rotCache.cfg;
  const st = styleOf(c, b.style); if (!st) return null; const plan = B.planFor(c, b.style), hot = plan ? B.resolveHotbar(plan) : [];
  const prio = {}; hot.forEach((id, i) => { prio[id] = i === 0 ? 1.35 : i === 1 ? 1.25 : i === 2 ? 1.15 : 1; });
  const cfg = { style: b.style, tag: st.tag, rot: st.rot || {}, prio, hot };
  rotCache = { key, cfg }; return cfg;
};
if (SB.Auto) {
  SB.Auto.overlay = function () { const c = cur(); const cf = c && B.rotation(c); if (!cf) return null; const r = cf.rot; return { ult: r.ult, hpPot: r.hpPot, mpPot: r.mpPot, mpReserve: r.mpReserve, kite: r.kite }; };
  SB.Auto.rotationHook = function (id, def, sc, ctx) {
    const c = cur(); const cf = c && B.rotation(c); if (!cf) return null;
    let m = cf.prio[id] != null ? cf.prio[id] : 0.8;
    const t = cf.tag, k = ctx.kind;
    if ((t === 'pack' || t === 'farm') && ctx.near >= 3 && AOEK.has(k)) m *= 1.25;
    if ((t === 'boss' || t === 'burst' || t === 'ult') && ctx.bossy && def.mul >= 2.4) m *= 1.2;
    if (t === 'def' && (k === 'guard' || k === 'thorns' || k === 'taunt' || k === 'barrier') && ctx.near) m *= 1.2;
    if (t === 'control' && (def.stun || def.stag || def.status === 'freeze' || def.status === 'root' || def.status === 'slow' || k === 'gravity' || k === 'prison' || k === 'field')) m *= 1.25;
    if (t === 'trap' && (k === 'trap' || def.trap)) m *= 1.25;
    if (t === 'pet' && k === 'summon') m *= 1.3;
    if (t === 'buff' && (k === 'buff' || k === 'banner' || k === 'avatar')) m *= 1.3;
    return sc * m;
  };
}

/* ================================================================== benchmark data helpers (SB.Build.bench is filled by the embedded block at the end of this file) */
const BLV = [14, 20, 30];
function nearBench(lv) { return BLV.reduce((a, b) => Math.abs(b - lv) < Math.abs(a - lv) ? b : a); }
function metricBoss(m) { return m ? m.win * 100 - 0.12 * Math.min(m.t, 200) - 0.08 * m.hp - 1.5 * m.pots : null; }
function metricFarm(m) { return m ? -(m.t) - 0.04 * m.hp - 2 * m.pots - 40 * (m.dead || 0) : null; }
/* per-class normalised measured scores 0..100 at a given bench level; flags noise using the std-errors stored with the numbers */
B.benchScores = function (cls, lv) {
  const bn = B.bench; if (!bn || !bn.rows) return null; const L = nearBench(lv), out = {}, ids = B.listFor(cls);
  const raw = {}; for (const id of ids) { const r = bn.rows[cls + '|' + id]; const x = r && r[L]; if (x) raw[id] = { boss: metricBoss(x.boss), farm: metricFarm(x.farm), x }; }
  const norm = key => { const vs = Object.values(raw).map(r => r[key]).filter(v => v != null); if (!vs.length) return; const lo = Math.min(...vs), hi = Math.max(...vs); for (const id in raw) if (raw[id][key] != null) raw[id][key + 'N'] = hi > lo ? (raw[id][key] - lo) / (hi - lo) * 100 : 50; };
  norm('boss'); norm('farm'); for (const id in raw) out[id] = { boss: raw[id].bossN, farm: raw[id].farmN, x: raw[id].x, L };
  return out;
};
/* a measured statement for the panel: 'bench Lv20: boss win 83%, kill 48s / farm: 15 kills in 31s' */
B.benchText = function (cls, id, lv) {
  const bn = B.bench; const r = bn && bn.rows && bn.rows[cls + '|' + id]; if (!r) return null; const L = nearBench(lv), x = r[L]; if (!x) return null;
  const bs = x.boss, fm = x.farm; const en = [], th = []; const v = B.variant(id, cls), sn = v && D.SINS[v.sin[0]];
  if (bs) { en.push('boss win ' + Math.round(bs.win * 100) + '%, kill ' + Math.round(bs.t) + 's, HP lost ' + Math.round(bs.hp) + '%'); th.push('ชนะบอส ' + Math.round(bs.win * 100) + '% ฆ่าใน ' + Math.round(bs.t) + ' วิ เสียเลือด ' + Math.round(bs.hp) + '%'); }
  if (fm) { en.push('farm: ' + fm.k + ' kills in ' + Math.round(fm.t) + 's, ' + Math.round(fm.hp) + '% HP lost'); th.push('ฟาร์ม: ฆ่า ' + fm.k + ' ตัวใน ' + Math.round(fm.t) + ' วิ เสียเลือด ' + Math.round(fm.hp) + '%'); }
  const wen = sn ? ', measured with ' + sn.name.en + ' sin' : '', wth = sn ? ' วัดด้วยบาป' + sn.name.th : '';
  return { L, enBody: en.join(' / '), thBody: th.join(' / '), en: 'bench Lv' + L + ' (bot' + wen + '): ' + en.join(' / '), th: 'ทดสอบ Lv' + L + ' (บอท' + wth + '): ' + th.join(' / ') };
};
/* the boss signature the bench was measured against vs. the boss stats in this build of the game */
B.bossSig = function () { const b = D.BOSSES || {}; return [D.BOSS_HP_MUL, D.BOSS_ATK_MUL, b.wrath_titan && b.wrath_titan.hp, b.pride_archon && b.pride_archon.hp, b.wrath_titan && b.wrath_titan.atk].join('/'); };
B.benchStale = function () { const bn = B.bench; return !!(bn && bn.bossSig && bn.bossSig !== B.bossSig()); };
/* measured content score per style from the RAW per-run metrics (mean of the run metric; no min-max).
   boss and farm are put on one scale by the spread of the style means in this class/level; se is propagated. */
B.measured = function (cls, lv, wb, wf) {
  const bn = B.bench; if (!bn || !bn.rows) return null; const L = nearBench(lv), ids = B.listFor(cls), raw = {};
  for (const id of ids) { const r = bn.rows[cls + '|' + id], x = r && r[L]; if (x && ((x.boss && x.boss.m != null) || (x.farm && x.farm.m != null))) raw[id] = x; }
  const sdOf = key => { const vs = Object.values(raw).map(x => x[key] && x[key].m).filter(v => v != null); if (vs.length < 2) return 1; const mu = vs.reduce((a, v) => a + v, 0) / vs.length; return Math.max(1e-6, Math.sqrt(vs.reduce((a, v) => a + (v - mu) ** 2, 0) / (vs.length - 1))); };
  const Sb = sdOf('boss'), Sf = sdOf('farm'), out = {};
  for (const id in raw) { const x = raw[id]; let M = 0, V = 0, w = 0;
    if (x.boss && x.boss.m != null) { M += wb * x.boss.m / Sb; V += (wb * (x.boss.se || 0) / Sb) ** 2; w += wb; }
    if (x.farm && x.farm.m != null) { M += wf * x.farm.m / Sf; V += (wf * (x.farm.se || 0) / Sf) ** 2; w += wf; }
    if (w > 0) out[id] = { M: M / w, se: Math.sqrt(V) / w, x, L }; }
  return Object.keys(out).length ? out : null;
};

/* ================================================================== recommender */
function ownFit(c, plan) { // fraction of the style's goal ranks the character already owns (0..1)
  let tot = 0, have = 0; for (const g of plan.goals) { if (g.id === '@sin') continue; const n = nodeOf(c.cls, g.id); if (!n) continue; tot += g.to; have += Math.min(g.to, rankOf(c, g.id)); } return tot ? have / tot : 0;
}
function readyFit(c, plan) { // how many of the style's skill points can already be reached at this level
  let tot = 0, ok = 0; for (const g of plan.goals) { const n = nodeOf(c.cls, g.id); if (!n) continue; tot += g.to; if (n.lv <= c.lv) ok += g.to; } return tot ? ok / tot : 0;
}
B.recommend = function (c) { // -> [{id, score(0-100), reasons:[{en,th}], bench, ties:bool}], sorted, ALL feasible styles
  const ids = B.listFor(c.cls), b = ensure(c), bs = B.benchScores(c.cls, c.lv);
  const ct = b.content, tot = ct.boss + ct.farm, wb = tot > 0.5 ? ct.boss / tot : 0.5, wf = 1 - wb;
  const ms = B.measured(c.cls, c.lv, wb, wf);
  const gears = {}; let gmax = 0; for (const id of ids) { const st = B.variant(id, c.cls); gears[id] = B.objective(B.statsWith(c, c.equip), st, c.cls); }
  // normalise gear objective across styles by dividing by their own typical scale: compare each style's score to the BEST re-geared score
  const gfit = {}; for (const id of ids) { const st = B.variant(id, c.cls); const r = B.bestGear(c, st); gfit[id] = r.before / r.after; gmax = Math.max(gmax, gfit[id]); }
  const gvals = ids.map(id => gfit[id] * 100), gmaxSpread = Math.max(...gvals) - Math.min(...gvals);
  const out = [];
  for (const id of ids) {
    const st = B.variant(id, c.cls), plan = B.plan(c.cls, id, c.sin, D.BUILD_LV); const own = ownFit(c, plan), rdy = readyFit(c, plan);
    let bench = null, benchTxt = null;
    if (bs && bs[id]) { const s = bs[id]; const parts = [], w = []; if (s.boss != null) { parts.push(s.boss); w.push(wb); } if (s.farm != null) { parts.push(s.farm); w.push(wf); } let sw = w.reduce((a, x) => a + x, 0); bench = sw ? parts.reduce((a, x, i) => a + x * w[i], 0) / sw : null; benchTxt = B.benchText(c.cls, id, c.lv); }
    const sinF = st.sin[0] === c.sin ? 100 : 35, gearF = 100 * gfit[id];
    const ownW = Math.min(0.2, 0.02 + 0.18 * Math.min(1, B.spentSp(c) / 40));
    const parts = bench == null ? { gear: 0.3, sin: 0.15, rdy: 0.25, own: ownW, base: 0 } : { bench: 0.42, gear: 0.18, sin: 0.1, rdy: 0.14, own: ownW };
    let sum = 0, sw2 = 0; const vals = { bench, gear: gearF, sin: sinF, rdy: rdy * 100, own: own * 100 };
    for (const k in parts) if (vals[k] != null) { sum += vals[k] * parts[k]; sw2 += parts[k]; }
    const score = Math.round(Math.max(0, Math.min(100, sw2 ? sum / sw2 : 50)));
    // reasons: the two strongest drivers
    const rs = [];
    if (bench != null && bench >= 60) rs.push({ k: bench, en: 'Bot tests: strong results for ' + (wb >= wf ? 'bosses' : 'field farming') + ' at Lv' + nearBench(c.lv) + ' (numbers below).', th: 'บอททดสอบ: ผลดีสำหรับ' + (wb >= wf ? 'บอส' : 'การฟาร์มสนาม') + ' ที่ Lv' + nearBench(c.lv) + ' (ตัวเลขด้านล่าง)' });
    if (gearF >= 95 && gmaxSpread > 3) rs.push({ k: gearF - 20, en: 'Your equipped gear already fits this style (' + Math.round(gearF) + '% of its best possible set).', th: 'ของที่ใส่อยู่เข้ากับสไตล์นี้แล้ว (' + Math.round(gearF) + '% ของชุดที่ดีที่สุด)' });
    if (st.sin[0] === c.sin) rs.push({ k: 80, en: st.sin[1], th: st.sin[2] });
    if (own >= 0.25) rs.push({ k: 70 + own * 20, en: 'You already own ' + Math.round(own * 100) + '% of its skill ranks: no respec waste.', th: 'คุณมีสกิลของสไตล์นี้อยู่แล้ว ' + Math.round(own * 100) + '% ไม่เสียแต้มเปล่า' });
    if (rdy >= 0.95) rs.push({ k: 60, en: 'Every skill of the plan is already unlocked at your level.', th: 'ปลดสกิลของแผนครบแล้วที่เลเวลปัจจุบัน' });
    else if (rdy < 0.5) rs.push({ k: 10, en: 'Only ' + Math.round(rdy * 100) + '% of the plan is unlocked yet (level gates), power comes later.', th: 'ปลดได้เพียง ' + Math.round(rdy * 100) + '% ของแผน (ติดเลเวล) พลังจะมาทีหลัง' });
    if (!rs.length) rs.push({ k: 1, en: 'Balanced fit for your class, gear and level.', th: 'เหมาะสมพอดีกับอาชีพ ของ และเลเวลของคุณ' });
    rs.sort((a, b) => b.k - a.k);
    out.push({ id, score, reasons: rs.slice(0, 2), bench, benchTxt, bx: bs && bs[id] && bs[id].x, own, rdy, gearF });
  }
  out.sort((a, b) => b.score - a.score || (b.bench || 0) - (a.bench || 0));
  // BEST = the style with the best MEASURED content score (raw bot metric, boss/farm weighted by your play); it is forced to the top card.
  // "about equal" = the gap to BEST is below 2 combined standard errors of the measurement. No bench data: fit order, flagged r.measured=false.
  out.forEach(r => { r.measured = false; r.tie = false; r.best = false; const m = ms && ms[r.id]; if (m) { r.measured = true; r.M = m.M; r.se = m.se; } });
  const withM = out.filter(r => r.measured);
  if (withM.length) {
    const top = withM.reduce((a, r) => r.M > a.M ? r : a, withM[0]);
    out.splice(out.indexOf(top), 1); out.unshift(top); top.best = true;
    for (const r of out) if (r !== top && r.measured) { const z = (top.M - r.M) / Math.max(1e-9, Math.hypot(top.se, r.se)); r.z = z; r.tie = z < 2; }
    top.eqCount = out.filter(r => r.tie).length; // how many others are statistically indistinguishable from BEST
    // cards 2..3 stay ordered by fit score (already sorted)
  } else { out[0].best = true; }
  out.stale = B.benchStale(); out.hasBench = withM.length > 0;
  return out;
};
B.spentSp = c => { try { return ST().spent(c); } catch (e) { return 0; } };
B.focus = c => { const ct = ensure(c).content; const t = ct.boss + ct.farm; return t < 0.5 ? 'mixed' : ct.boss / t > 0.6 ? 'boss' : ct.farm / t > 0.6 ? 'farm' : 'mixed'; };

/* ================================================================== BUILD PANEL */
S_('bd_followed', 'Build "{s}": learned {n} skill rank(s), +{a} attributes', 'บิลด์ "{s}": เรียนสกิล {n} แรงค์ ลงแต้มสถานะ +{a}');
S_('bd_title', 'Build assistant', 'ผู้ช่วยจัดบิลด์'); S_('bd_btn', 'Build assistant [{k}]', 'ผู้ช่วยจัดบิลด์ [{k}]');
const X = (en, th) => SB.settings.lang === 'en' ? en : th;
const UIs = B.ui = { sel: null, confirm: false, edit: -1, io: null, msg: '', rec: null, recKey: '' };
const IC = (k, cls) => (SB.Icons ? `<img class="ico ${cls || ''}" src="${SB.Icons.url(k)}" alt="" draggable="false">` : '');
const skName = id => { const s = D.SKILLS[id]; if (s) return N(s.name); const p = D.PASSIVES[id]; return p ? N(p.name) : id; };
const skDesc = id => { const s = D.SKILLS[id], p = D.PASSIVES[id]; return N((s && s.desc) || (p && p.desc) || ''); };
const stLbl = k => N(D.STATLBL[k] || { en: k, th: k });
const ATL = { str: 'STR', dex: 'DEX', int: 'INT', vit: 'VIT', wis: 'WIS', luk: 'LUK' };
const ATC = { str: '#e86a50', dex: '#6fcf5a', int: '#6a9cff', vit: '#d9a030', wis: '#a98cff', luk: '#ffd23f' };
(function css() {
  if (document.getElementById('bd-css')) return; const s = document.createElement('style'); s.id = 'bd-css';
  s.textContent = `#win:has(.bdp){width:min(62em,98vw)}.bdp{font-size:.95em}.bdp h4{margin:.5em 0 .3em;font-size:1em;color:#ffd23f;letter-spacing:.05em;border-bottom:1px solid #3a2e22;padding-bottom:.15em}
.bdp .bdnote{font-size:.76em;color:#9a8c78;margin:.2em 0}.bdp .bdrow{display:flex;gap:.5em;flex-wrap:wrap;align-items:center}.bdp .bdgrow{flex:1}
.bdp .bdbar2{display:flex;gap:.5em;align-items:center;flex-wrap:wrap;padding:.4em .5em;background:linear-gradient(#25201b,#181410);border:1px solid #3a2e22;margin-bottom:.4em}
.bdp .bdtg{background:#1c1510;border:1px solid #5a4a36;padding:.2em .6em;cursor:pointer;color:#cdbf9f;font:inherit}.bdp .bdtg.on{background:#4a3a14;border-color:#ffd23f;color:#ffe9a0}
.bdp .bdrec{display:grid;grid-template-columns:repeat(3,1fr);gap:.5em}.bdp .bdrc{position:relative;background:linear-gradient(#2a2118,#1a140f);border:2px solid #3a2e22;padding:.4em .5em .5em;cursor:pointer;min-width:0}.bdp .bdrc:hover{border-color:#8a7450}.bdp .bdrc.sel{border-color:#ffd23f}
.bdp .bdrc .bdt{display:flex;align-items:center;gap:.4em;font-weight:700}.bdp .bdrc .bdt img{width:2em;height:2em;image-rendering:pixelated}.bdp .bdrc .bdsc{margin-left:auto;font-size:1.3em;color:#ffd23f}.bdp .bdrc .bdrs{font-size:.74em;color:#cdbf9f;margin-top:.25em;line-height:1.3}.bdp .bdrc .bdbt{font-size:.68em;color:#8fb0d0;margin-top:.25em}
.bdp .bdbest{position:absolute;right:-.3em;top:-.7em;background:#b8860b;color:#fff;font-size:.68em;padding:.05em .5em;border:1px solid #ffd23f;box-shadow:0 0 .6em #ffd23f99;letter-spacing:.1em}.bdp .bdeq{position:absolute;right:.3em;top:-.7em;background:#2a3a4a;color:#cfe;font-size:.64em;padding:.05em .4em;border:1px solid #6a8aa0}
.bdp .bdfb{height:.35em;background:#0c0906;margin-top:.3em}.bdp .bdfb i{display:block;height:100%;background:linear-gradient(90deg,#8a5a10,#ffd23f)}
.bdp .bdsg{display:grid;grid-template-columns:repeat(auto-fill,minmax(7.2em,1fr));gap:.35em}.bdp .bdsb{display:flex;flex-direction:column;align-items:center;gap:.15em;background:#1c1510;border:2px solid #3a2e22;padding:.3em .2em;cursor:pointer;text-align:center;font-size:.8em;line-height:1.15;color:#e8dfd0;font-family:inherit}
.bdp .bdsb img{width:2.3em;height:2.3em;image-rendering:pixelated}.bdp .bdsb:hover{border-color:#8a7450;background:#2a2118}.bdp .bdsb.sel{border-color:#ffd23f;background:#33281a}.bdp .bdsb.cur{box-shadow:0 0 .6em #6fcf5a88;border-color:#6fcf5a}.bdp .bdsb.cur.sel{border-color:#ffd23f}
.bdp .bddet{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:.7em}@media(max-width:900px){.bdp .bddet{grid-template-columns:1fr}}
.bdp .bdbox{background:linear-gradient(#25201b,#181410);border:1px solid #3a2e22;padding:.4em .55em}.bdp .bdpc{display:flex;gap:1.2em}.bdp ul{margin:.1em 0 .2em 1.1em;padding:0;font-size:.82em}.bdp .bdgood li{color:#8fe08a}.bdp .bdbad li{color:#ff9a8a}
.bdp .bdplan{display:grid;grid-template-columns:repeat(2,1fr);gap:.1em .9em;font-size:.74em}.bdp .bdpl{display:flex;align-items:center;gap:.15em;min-height:1.9em;border-bottom:1px dotted #2a2218}.bdp .bdpl b{color:#ffd23f;min-width:2.1em;display:inline-block}.bdp .bdpl .bdk{position:relative;display:inline-block;margin-right:.1em}.bdp .bdpl img{width:1.6em;height:1.6em;image-rendering:pixelated;vertical-align:middle}.bdp .bdpl .bdk i{position:absolute;right:-.3em;bottom:-.3em;font-size:.7em;background:#000a;color:#fff;font-style:normal;padding:0 .15em}
.bdp .bdfin{display:flex;flex-wrap:wrap;gap:.25em}.bdp .bdfin .bdk{position:relative}.bdp .bdfin img{width:2em;height:2em;image-rendering:pixelated;background:#14100c;border:1px solid #5a4e3c;padding:1px}.bdp .bdfin .bdk i{position:absolute;right:-.2em;bottom:-.3em;font-size:.65em;background:#000c;color:#ffd23f;font-style:normal;padding:0 .2em}.bdp .bdfin .bdk.pas img{border-radius:50%}
.bdp .bdab{display:flex;align-items:center;gap:.4em;font-size:.78em;margin:.12em 0}.bdp .bdab span{width:2.8em}.bdp .bdab .bdtr{flex:1;height:.6em;background:#0c0906;border:1px solid #2a2218}.bdp .bdab .bdtr i{display:block;height:100%}.bdp .bdab em{font-style:normal;width:5em;text-align:right;color:#cdbf9f}
.bdp .bdhb{display:flex;gap:.25em}.bdp .bdhb div{position:relative;width:2.4em;height:2.4em;background:#14100c;border:1px solid #5a4e3c;display:flex;align-items:center;justify-content:center}.bdp .bdhb img{width:1.7em;height:1.7em;image-rendering:pixelated}.bdp .bdhb i{position:absolute;left:.15em;top:0;font-size:.6em;color:#ffd23f;font-style:normal}
.bdp .bdacts{display:flex;gap:.4em;flex-wrap:wrap;margin:.5em 0}.bdp .bdacts .b{font-size:.9em}.bdp .bdacts .bdbig{background:linear-gradient(#6b4a1f,#3f2a10);border-color:#e0b050}.bdp .bdcf{background:#3a1a14;border:1px solid #c0503a;padding:.4em .6em;margin:.3em 0;font-size:.85em}
.bdp .bdcu{display:flex;gap:.4em;align-items:center;margin:.2em 0;flex-wrap:wrap}.bdp .bdcu input[type=text]{background:#0c0906;border:1px solid #5a4a36;color:#f1e6cf;padding:.15em .4em;width:11em;font:inherit}.bdp textarea{width:100%;height:4.5em;background:#0c0906;color:#cdbf9f;border:1px solid #5a4a36;font-size:.75em;box-sizing:border-box}
.bdp .bdge{display:flex;gap:.3em;flex-wrap:wrap;font-size:.78em}.bdp .bdge span{background:#1c1510;border:1px solid #4a3a28;padding:.05em .45em}.bdp .bded{display:flex;align-items:center;gap:.3em;font-size:.78em;margin:.1em 0}.bdp .bded img{width:1.7em;height:1.7em;image-rendering:pixelated}.bdp .bded .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bdp .bded button{padding:0 .4em;background:#2a2118;border:1px solid #5a4a36;color:#e8dfd0;cursor:pointer}.bdp .bded.off{opacity:.4}
.bdp .bdnf{font-size:.8em;color:#9a8c78;margin:.3em 0}.bdp input[type=range]{width:7em;accent-color:#e0b050;vertical-align:middle}
.slot.bdup{position:relative}.slot.bdup .bdarr{position:absolute;right:1px;top:0;color:#7dff7a;font-size:.8em;text-shadow:0 0 3px #000,0 0 2px #000;font-weight:700;pointer-events:none;line-height:1}
#bdtip{position:fixed;z-index:70;display:none;max-width:24em;min-width:15em;pointer-events:none;background:linear-gradient(#241c14,#15100b);border:2px solid #0a0705;box-shadow:0 0 0 1px #8a7450,0 4px 18px #000;padding:.5em .65em;font-size:.88em;line-height:1.35;color:#e8dfd0}#bdtip h4{margin:0 0 .2em;color:#ffd23f;font-size:1.05em}#bdtip .g{color:#8fe08a}#bdtip .r{color:#ff9a8a}#bdtip .d{color:#9a8c78}
.bdtoast{position:fixed;left:50%;bottom:7.5em;transform:translateX(-50%);z-index:80;background:linear-gradient(#33261a,#1a120c);border:2px solid #0a0705;box-shadow:0 0 0 1px #c0a060,0 4px 16px #000;padding:.5em .8em;color:#f1e6cf;font-size:.9em;display:flex;gap:.8em;align-items:center}.bdtoast button{background:#6b4a1f;border:1px solid #e0b050;color:#fff;padding:.2em .7em;cursor:pointer}`;
  document.head.appendChild(s);
  const t = document.createElement('div'); t.id = 'bdtip'; document.body.appendChild(t);
})();
const diffStars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
function toastUndo(msg, fn) {
  document.querySelectorAll('.bdtoast').forEach(e => e.remove()); const el = document.createElement('div'); el.className = 'bdtoast'; el.innerHTML = `<span>${E(msg)}</span>${fn ? `<button>${X('Undo', 'ย้อนกลับ')}</button>` : ''}`;
  if (fn) el.querySelector('button').onclick = () => { fn(); el.remove(); }; document.body.appendChild(el); setTimeout(() => el.remove(), 9000);
}
const rerender = () => { SB.UI.dirty = true; SB.UI.render(); };

/* ---- cached recommendation (heavy: runs the gear advisor for each style) ---- */
function recSig(c) { return [c.id, c.lv, c.sin, Object.keys(c.skillLv).map(k => k + c.skillLv[k]).join(','), Object.keys(c.passives).map(k => k + c.passives[k]).join(','), SLOT_LIST.map(s => c.equip[s] ? c.equip[s].uid : '').join(','), c.inv.filter(x => x && x.kind === 'gear').map(x => x.uid).join(','), B.focus(c), Object.keys(c.attr).map(k => c.attr[k]).join(','), B.bench ? 1 : 0].join('|'); }
B.recommendCached = function (c) { const k = recSig(c); if (UIs.recKey !== k) { UIs.rec = B.recommend(c); UIs.recKey = k; } return UIs.rec; };

/* ---- tooltip ---- */
function styleTip(id) {
  const c = cur(); const v = B.variant(id, c.cls); if (!v) return ''; const sin = D.SINS[v.sin[0]];
  const bt = B.benchText(c.cls, id, c.lv);
  return `<h4>${E(styleName(c, id))}</h4><div>${E(pick(v.desc))}</div><div class="d" style="margin-top:.3em">${X('Difficulty', 'ความยาก')} ${diffStars(v.diff)}</div>
  <div class="g">+ ${(SB.settings.lang === 'en' ? v.pros : v.prosT).map(E).join('<br>+ ')}</div><div class="r">- ${(SB.settings.lang === 'en' ? v.cons : v.consT).map(E).join('<br>- ')}</div>
  <div style="margin-top:.3em">${X('Recommended sin', 'บาปที่แนะนำ')}: <b style="color:${sin.color}">${E(N(sin.name))}</b>${c.sin === v.sin[0] ? ' ✓' : ''}<br><span class="d">${E(pick([v.sin[1], v.sin[2]]))}</span></div>${bt ? `<div class="d" style="margin-top:.3em">${E(pick([bt.en, bt.th]))}</div>` : ''}`;
}
document.addEventListener('mouseover', e => {
  const tp = document.getElementById('bdtip'); if (!tp) return; const el = e.target.closest && e.target.closest('[data-bdtip]');
  if (!el || !cur() || SB.UI.modal !== 'build') { tp.style.display = 'none'; return; }
  const k = el.dataset.bdtip; tp.innerHTML = k.indexOf('sk:') === 0 ? `<h4>${E(skName(k.slice(3)))}</h4><div>${E(skDesc(k.slice(3)))}</div>` : styleTip(k); tp.style.display = 'block';
});
document.addEventListener('mousemove', e => { const tp = document.getElementById('bdtip'); if (tp && tp.style.display === 'block') { tp.style.left = Math.max(4, Math.min(innerWidth - tp.offsetWidth - 8, e.clientX + 14)) + 'px'; tp.style.top = Math.max(4, Math.min(innerHeight - tp.offsetHeight - 8, e.clientY + 14)) + 'px'; } });

/* ---- panel ---- */
function planHtml(c, plan, st) {
  let h = '<div class="bdplan">'; let prev = attrAlloc(c.cls, plan.attr, 1);
  for (const L of plan.levels) {
    const al = attrAlloc(c.cls, plan.attr, L.lv), da = ATTRS.filter(k => al[k] - prev[k] > 0).map(k => ATL[k][0] + (al[k] - prev[k])).join(' '); prev = al;
    const ranks = {}; for (const s of plan.steps) if (s.lv === L.lv) ranks[s.id] = s.rank;
    const ic = Object.keys(ranks).map(id => { const sid = id === '@sin' ? sinSkillOf(c.sin) : id; return `<span class="bdk" data-bdtip="sk:${sid}">${IC('skill:' + sid)}<i>${ranks[id]}</i></span>`; }).join('');
    h += `<div class="bdpl" ${c.lv === L.lv ? 'style="background:#3a2e1055"' : ''}><b>${L.lv}</b>${ic || '<span class="dim">–</span>'}<span class="dim" style="margin-left:auto;color:#8a7e6c">${da}</span></div>`;
  }
  return h + '</div>';
}
function finalHtml(c, plan) {
  let h = '<div class="bdfin">'; const seen = new Set();
  for (const g of plan.core) { const id = g.id === '@sin' ? sinSkillOf(c.sin) : g.id; if (seen.has(id)) continue; seen.add(id); const r = g.id === '@sin' ? (plan.final.skillLv[id] || 1) : (plan.final.skillLv[id] || plan.final.passives[id] || 0); if (!r) continue; h += `<span class="bdk ${D.PASSIVES[id] ? 'pas' : ''}" data-bdtip="sk:${id}">${IC('skill:' + id)}<i>${r}</i></span>`; }
  return h + '</div>';
}
function attrHtml(c, plan) {
  const al = attrAlloc(c.cls, plan.attr, D.BUILD_LV), tg = attrTarget(c.cls, al, D.BUILD_LV), tgNow = attrTarget(c.cls, attrAlloc(c.cls, plan.attr, c.lv), c.lv); const mx = Math.max(...ATTRS.map(k => tg[k]));
  return ATTRS.map(k => `<div class="bdab"><span style="color:${ATC[k]}">${ATL[k]}</span><div class="bdtr"><i style="width:${Math.round(tg[k] / mx * 100)}%;background:${ATC[k]}"></i></div><em>${tgNow[k]} / ${tg[k]}</em></div>`).join('') + `<div class="bdnote">${X('now at Lv ' + c.lv + ' / at Lv30 (class growth included)', 'ตอนนี้เลเวล ' + c.lv + ' / ที่เลเวล 30 (รวมการเติบโตของอาชีพ)')}</div>`;
}
function hotbarHtml(c, plan) { return '<div class="bdhb">' + B.resolveHotbar(plan).map((id, i) => `<div data-bdtip="sk:${id}"><i>${i + 1}</i>${IC('skill:' + id)}</div>`).join('') + '</div>'; }
function gearSummary(c, st) {
  const pr = B.gearPriority(st, c).map(k => `<span>${E(stLbl(k))}</span>`).join(''); let adv = ''; try { const r = B.bestGear(c, st); adv = r.changes.length ? `<div class="bdnote" style="color:#8fe08a">${X('Gear advisor: ' + r.changes.length + ' change(s) available, about +' + r.gain.toFixed(1) + '% style score', 'ที่ปรึกษาเกียร์: เปลี่ยนได้ ' + r.changes.length + ' ชิ้น คะแนนสไตล์ประมาณ +' + r.gain.toFixed(1) + '%')}</div>` : `<div class="bdnote">${X('Gear advisor: your best items are already equipped.', 'ที่ปรึกษาเกียร์: ใส่ของที่ดีที่สุดอยู่แล้ว')}</div>`; } catch (e) { adv = ''; }
  return `<div class="bdge">${pr}</div>${adv}`;
}
function customEditor(c, i) {
  const cb = c.build.custom[i]; if (!cb) return ''; const goals = parseGoals(cb.goals); const plan = B.customPlan(c, cb);
  let h = `<div class="bdbox" style="margin:.4em 0"><b>${E(cb.name)}</b> <span class="bdnote">${X('Edit goals (order = priority). Prerequisites are added automatically; the plan simulates 4 SP per level.', 'แก้เป้าหมาย (ลำดับ = ความสำคัญ) พรีเรคจะถูกเพิ่มเอง จำลอง 4 SP ต่อเลเวล')}</span>`;
  goals.forEach((g, gi) => { const id = g.id === '@sin' ? sinSkillOf(c.sin) : g.id; const mx = g.id === '@sin' ? sinMax({ sin: c.sin }) : ((nodeOf(c.cls, g.id) || {}).max || 1); h += `<div class="bded"><button data-a="bd_gmv" data-i="${i}" data-g="${gi}" data-d="-1">▲</button><button data-a="bd_gmv" data-i="${i}" data-g="${gi}" data-d="1">▼</button>${IC('skill:' + id)}<span class="n">${E(skName(id))}</span><button data-a="bd_gr" data-i="${i}" data-g="${gi}" data-d="-1">−</button><b>${g.to}/${mx}</b><button data-a="bd_gr" data-i="${i}" data-g="${gi}" data-d="1">+</button><button data-a="bd_gdel" data-i="${i}" data-g="${gi}">✕</button></div>`; });
  const have = new Set(goals.map(g => g.id)); const avail = [].concat(D.CLASSES[c.cls].skills, D.CLASSES[c.cls].passives).filter(id => !have.has(id));
  h += `<div class="bdrow" style="margin-top:.3em"><select data-c="bd_gadd" data-i="${i}"><option value="">${X('+ add skill / passive', '+ เพิ่มสกิล / พาสซีฟ')}</option>${avail.map(id => `<option value="${id}">${E(skName(id))}</option>`).join('')}</select></div>`;
  h += `<div style="margin-top:.4em"><b style="font-size:.85em">${X('Attribute weights', 'สัดส่วนแต้มสถานะ')}</b>` + ATTRS.map(k => `<div class="bdab"><span style="color:${ATC[k]}">${ATL[k]}</span><input type="range" min="0" max="10" step="1" value="${(cb.attr && cb.attr[k]) || 0}" data-i="bd_aw" data-ci="${i}" data-k="${k}"><em id="bdaw_${k}">${(cb.attr && cb.attr[k]) || 0}</em></div>`).join('') + '</div>';
  h += `<div class="bdnote">${X('Leftover SP at Lv30 with this plan: ', 'SP เหลือที่เลเวล 30: ')}${plan.leftover}</div><div class="bdrow"><button class="b sm" data-a="bd_edone">${X('Done', 'เสร็จ')}</button></div></div>`;
  return h;
}
function customHtml(c) {
  const b = c.build; let h = `<h4>${X('Custom builds', 'บิลด์ที่ปรับเอง')} (${b.custom.length}/5)</h4>`;
  b.custom.forEach((cb, i) => { const id = 'custom:' + i; h += `<div class="bdcu"><input type="text" maxlength="24" value="${E(cb.name)}" data-c="bd_ren" data-i="${i}"><span class="bdnote">${E(B.variant(cb.base, c.cls) ? styleName(c, cb.base) : cb.base)}</span><button class="b sm ${UIs.sel === id ? 'act' : ''}" data-a="bd_sel" data-s="${id}">${X('Preview', 'ดู')}</button><button class="b sm" data-a="bd_cedit" data-i="${i}">${X('Edit', 'แก้ไข')}</button><button class="b sm" data-a="bd_cexp" data-i="${i}">${X('Export', 'ส่งออก')}</button><button class="b sm" data-a="bd_cdel" data-i="${i}">✕</button>${b.style === id ? `<span class="bdnote" style="color:#6fcf5a">${X('active', 'ใช้งานอยู่')}</span>` : ''}</div>`; if (UIs.edit === i) h += customEditor(c, i); });
  h += `<div class="bdrow"><button class="b sm" data-a="bd_cnew" ${b.custom.length >= 5 ? 'disabled' : ''}>${X('+ New from selected style', '+ สร้างจากสไตล์ที่เลือก')}</button><button class="b sm" data-a="bd_cimp">${X('Import text', 'นำเข้าข้อความ')}</button></div>`;
  if (UIs.io) h += `<textarea id="bdio" ${UIs.io.mode === 'exp' ? 'readonly' : ''} placeholder="SBBUILD1:...">${E(UIs.io.text || '')}</textarea>${UIs.io.mode === 'imp' ? `<div class="bdrow"><button class="b sm" data-a="bd_cimp2">${X('Import', 'นำเข้า')}</button><button class="b sm" data-a="bd_cclose">${X('Close', 'ปิด')}</button></div>` : `<div class="bdrow"><button class="b sm" data-a="bd_cclose">${X('Close', 'ปิด')}</button></div>`}`;
  return h;
}
function benchTable(c) {
  const bn = B.bench; if (!bn || !bn.rows) return ''; const L = nearBench(c.lv), ids = B.listFor(c.cls); const rows = [];
  for (const id of ids.concat(['none'])) { const r = bn.rows[c.cls + '|' + id], x = r && r[L]; if (!x) continue; rows.push({ id, x, sc: id === 'none' ? -1e9 : (metricBoss(x.boss) || 0) + (metricFarm(x.farm) || 0) * 0.5 }); }
  { const ct = ensure(c).content, tt = ct.boss + ct.farm, wb = tt > 0.5 ? ct.boss / tt : 0.5, ms = B.measured(c.cls, c.lv, wb, 1 - wb) || {}; rows.forEach(r => { r.sc = r.id === 'none' ? -1e9 : (ms[r.id] ? ms[r.id].M : -1e8); }); }
  rows.sort((a, b) => b.sc - a.sc);
  const tr = rows.map(r => `<tr${r.id === 'none' ? ' style="color:#9a8c78"' : ''}><td>${r.id === 'none' ? X('no build (old kit)', 'ไม่มีบิลด์ (ชุดเดิม)') : E(styleName(c, r.id))}</td><td>${r.x.boss ? Math.round(r.x.boss.win * 100) + '%' : '-'}</td><td>${r.x.boss ? Math.round(r.x.boss.t) + 's' : '-'}</td><td>${r.x.boss ? Math.round(r.x.boss.hp) + '%' : '-'}</td><td>${r.x.farm ? Math.round(r.x.farm.t) + 's' : '-'}</td><td>${r.x.farm ? Math.round(r.x.farm.hp) + '%' : '-'}</td></tr>`).join('');
  return `<details class="bdnote" style="margin-top:.5em"><summary style="cursor:pointer;color:#8fb0d0">${X('Bot test results, Lv' + L + ' (' + bn.reps + ' runs each, ' + E(bn.date) + ', numbers from a BOT, each style with its own recommended sin, not a human)', 'ผลทดสอบบอท Lv' + L + ' (ละ ' + bn.reps + ' รอบ ' + E(bn.date) + ' ตัวเลขจากบอท แต่ละสไตล์ใช้บาปที่แนะนำของตัวเอง ไม่ใช่คนเล่น)')}</summary><table style="width:100%;font-size:1em;border-collapse:collapse;text-align:right"><tr style="color:#ffd23f"><td style="text-align:left">${X('style', 'สไตล์')}</td><td>${X('boss win', 'ชนะบอส')}</td><td>${X('boss time', 'เวลาบอส')}</td><td>${X('boss HP lost', 'เสียเลือด')}</td><td>${X('farm 15 kills', 'ฟาร์ม 15 ตัว')}</td><td>${X('farm HP lost', 'เสียเลือด')}</td></tr>${tr}</table><div class="bdnote">${E(bn.gear)}. ${E(bn.seed || '')}</div></details>`;
}
SB.UI.panels.build = function () {
  const c = cur(), b = ensure(c); const rec = B.recommendCached(c), ids = B.listFor(c.cls);
  if (!UIs.sel || (UIs.sel.indexOf('custom:') === 0 ? !b.custom[+UIs.sel.slice(7)] : !ARCH[UIs.sel] || !ARCH[UIs.sel].cls[c.cls])) UIs.sel = b.style || rec[0].id;
  const sel = UIs.sel, st = styleOf(c, sel), plan = B.planFor(c, sel), cost = B.applyCost(c), foc = B.focus(c);
  const cls = N(D.CLASSES[c.cls].name);
  let h = `<div class="bdp"><div class="bdbar2"><b>${X('Active build', 'บิลด์ที่ใช้')}: <span style="color:${b.style ? '#6fcf5a' : '#9a8c78'}">${b.style ? E(styleName(c, b.style)) : X('none (manual)', 'ไม่มี (ปรับเอง)')}</span></b>
  <button class="bdtg ${b.follow ? 'on' : ''}" data-a="bd_follow" title="${X('Spend new skill and attribute points by the plan on every level up', 'ใช้แต้มสกิลและสถานะใหม่ตามแผนทุกครั้งที่เลเวลอัป')}">${X('Auto-follow on level up', 'ทำตามแผนเมื่อเลเวลอัป')}: ${b.follow ? 'ON' : 'OFF'}</button>
  <button class="bdtg ${b.rot ? 'on' : ''}" data-a="bd_rot" title="${X('Auto-battle uses the build rotation (skill priority, ultimate policy, potion thresholds, kiting)', 'ออโต้ใช้ลำดับสกิล/อัลติเมท/ยา/การถอยตามบิลด์')}">${X('Auto-battle rotation', 'ออโต้ตามบิลด์')}: ${b.rot ? 'ON' : 'OFF'}</button>
  ${b.style ? `<button class="b sm" data-a="bd_clear">${X('Clear build', 'ล้างบิลด์')}</button>` : ''}<span class="bdgrow"></span><button class="b bdbig" style="background:linear-gradient(#6b4a1f,#3f2a10);border-color:#e0b050" data-a="bd_auto" title="${X('Apply the top recommendation, spend points, equip the best gear and switch auto-battle on', 'ใช้สไตล์แนะนำอันดับ 1 ลงแต้ม ใส่ของดีที่สุด และเปิดออโต้')}">⚡ ${X('Auto with best build', 'ออโต้ด้วยบิลด์ที่ดีที่สุด')}</button></div>
  <div class="bdnote">${X('Bench numbers come from an auto-battle BOT on fixed test gear, not from a human player. Treat them as a guide.', 'ตัวเลขทดสอบมาจากบอทออโต้ที่ใช้ของทดสอบคงที่ ไม่ใช่ผู้เล่นจริง ใช้เป็นแนวทางเท่านั้น')}</div>
  <h4>${X('Recommended for you', 'แนะนำสำหรับคุณ')} <span class="bdnote">${cls} Lv${c.lv} · ${X('focus', 'เล่นเน้น')}: ${foc === 'boss' ? X('bosses / dungeons', 'บอส/ดันเจี้ยน') : foc === 'farm' ? X('field farming', 'ฟาร์มสนาม') : X('mixed', 'ผสม')} · ${X('sin', 'บาป')}: ${E(N(D.SINS[c.sin].name))}</span></h4><div class="bdrec">`;
  rec.slice(0, 3).forEach((r, i) => { h += `<div class="bdrc ${sel === r.id ? 'sel' : ''}" data-a="bd_sel" data-s="${r.id}" data-bdtip="${r.id}">${r.best ? (rec.hasBench ? `<span class="bdbest">${X('BEST', 'ดีที่สุด')}</span>` : `<span class="bdeq">${X('top fit', 'เหมาะสุด')}</span>`) : r.tie ? `<span class="bdeq">${X('about equal', 'พอๆ กัน')}</span>` : ''}<div class="bdt">${IC('skill:' + B.variant(r.id, c.cls).ic)}<span>${E(styleName(c, r.id))}</span><span class="bdsc">${r.score}</span></div><div class="bdfb"><i style="width:${r.score}%"></i></div><div class="bdrs">${r.reasons.map(x => E(pick([x.en, x.th]))).join('<br>')}</div>${r.benchTxt ? `<div class="bdbt">${E(pick([r.benchTxt.en, r.benchTxt.th]))}</div>` : ''}</div>`; });
  h += `</div>${!rec.hasBench ? `<div class="bdnote" style="color:#d9a24a">${X('No bot test data for this class and level: cards are ordered by fit score only, nothing here is measured.', 'ไม่มีข้อมูลทดสอบบอทสำหรับอาชีพ/เลเวลนี้ เรียงตามคะแนนเหมาะสมอย่างเดียว ไม่มีค่าที่วัดจริง')}</div>` : `<div class="bdnote">${X('BEST = highest measured bot score for your content (boss vs farm share of what you played). "About equal" = the gap to BEST is within the test noise (under 2 standard errors).', 'ดีที่สุด = คะแนนบอทที่วัดได้สูงสุดตามเนื้อหาที่คุณเล่น (บอส/ฟาร์ม) "พอๆ กัน" = ต่างจากอันดับ 1 ไม่เกินความคลาดเคลื่อนของการทดสอบ')}${rec[0].eqCount ? ' ' + X(rec[0].eqCount + ' other style(s) are statistically about equal to BEST.', 'มีอีก ' + rec[0].eqCount + ' สไตล์ที่พอๆ กับอันดับ 1') : ''}</div>`}${rec.stale ? `<div class="bdnote" style="color:#e06a5a">${X('Bench predates the current boss stats (HP/ATK were retuned): boss numbers may be off.', 'ผลทดสอบเก่ากว่าค่าสถานะบอสปัจจุบัน (HP/ATK ถูกปรับ) ตัวเลขบอสอาจคลาดเคลื่อน')}</div>` : ''}<div class="bdnote">${X('Fit score 0-100: bot results for your content (boss vs farm), your gear, your sin, skills already owned, and how much of the plan is unlocked at your level.', 'คะแนนเหมาะสม 0-100: ผลบอทตามเนื้อหาที่เล่น ของที่ใส่ บาป สกิลที่มี และสกิลที่ปลดแล้ว')}</div>
  <h4>${X('Choose a playstyle', 'เลือกสไตล์การเล่น')} · ${cls}</h4><div class="bdsg">${ids.map(id => `<button class="bdsb ${sel === id ? 'sel' : ''} ${b.style === id ? 'cur' : ''}" data-a="bd_sel" data-s="${id}" data-bdtip="${id}">${IC('skill:' + B.variant(id, c.cls).ic)}<span>${E(styleName(c, id))}</span></button>`).join('')}</div>`;
  const inf = B.infeasibleFor(c.cls); h += `<div class="bdnote" title="${E(inf.map(x => x.style + ': ' + x.reason).join('\n'))}">${X('Not possible for this class: ', 'ทำไม่ได้กับอาชีพนี้: ')}${inf.filter(x => x.cls !== 'all').map(x => E(pick(ARCH[x.style] ? ARCH[x.style].name : [x.style, x.style]))).join(', ')} <span style="color:#6a9cff">(${X('hover for reasons', 'เอาเมาส์ชี้ดูเหตุผล')})</span></div><details class="bdnote"><summary style="cursor:pointer">${X('Why not? (reasons per style)', 'ทำไมไม่ได้? (เหตุผลแต่ละสไตล์)')}</summary>${inf.map(x => '<div>• <b>' + E(x.style) + '</b>: ' + E(x.reason) + '</div>').join('')}</details>`;
  if (st && plan) {
    const sinN = D.SINS[st.sin[0]]; const bt = sel.indexOf('custom:') === 0 ? null : B.benchText(c.cls, sel, c.lv);
    h += `<h4>${E(styleName(c, sel))} <span class="bdnote">${diffStars(st.diff)} · ${X('recommended sin', 'บาปที่แนะนำ')}: <b style="color:${sinN.color}">${E(N(sinN.name))}</b>${c.sin === st.sin[0] ? ' ✓' : ' (' + X('yours is ', 'ของคุณคือ ') + E(N(D.SINS[c.sin].name)) + ')'}</span></h4>
    <div class="bddet"><div><div class="bdbox"><div>${E(pick(st.desc))}</div><div class="bdpc"><ul class="bdgood">${(SB.settings.lang === 'en' ? st.pros : st.prosT).map(x => '<li>' + E(x) + '</li>').join('')}</ul><ul class="bdbad">${(SB.settings.lang === 'en' ? st.cons : st.consT).map(x => '<li>' + E(x) + '</li>').join('')}</ul></div><div class="bdnote">${E(pick([st.sin[1], st.sin[2]]))}</div>${bt ? `<div class="bdnote" style="color:#8fb0d0">${E(pick([bt.en, bt.th]))}</div>` : ''}</div>
      <h4>${X('Level-by-level plan (skills learned, attributes)', 'แผนทีละเลเวล (สกิลที่เรียน และสถานะ)')}</h4><div class="bdbox">${planHtml(c, plan, st)}<div class="bdnote">${X('Points beyond the stated goals fill the same skills up to max, then the rest of the class. Leftover SP at Lv30: ', 'แต้มที่เหลือจะเติมสกิลเดิมจนเต็มก่อน แล้วค่อยสกิลอื่น SP เหลือที่เลเวล 30: ')}${plan.leftover}</div></div></div>
    <div><h4 style="margin-top:0">${X('Final skill set', 'สกิลสุดท้าย')}</h4><div class="bdbox">${finalHtml(c, plan)}</div><h4>${X('Attribute split', 'การลงแต้มสถานะ')}</h4><div class="bdbox">${attrHtml(c, plan)}</div><h4>${X('Hotbar slots 1-8', 'ช่องลัด 1-8')}</h4><div class="bdbox">${hotbarHtml(c, plan)}</div><h4>${X('Gear priorities', 'ของที่ควรหา')}</h4><div class="bdbox">${gearSummary(c, st)}</div></div></div>
    <div class="bdacts"><button class="b bdbig" style="background:linear-gradient(#6b4a1f,#3f2a10);border-color:#e0b050" data-a="bd_apply">${X('Apply now', 'ใช้เลย')}</button><button class="b" data-a="bd_gear">${X('Equip best gear', 'ใส่เกียร์ที่ดีที่สุด')}</button>${B._undoGear ? `<button class="b" data-a="bd_gundo">${X('Undo gear', 'ย้อนเกียร์')}</button>` : ''}</div>`;
    if (UIs.confirm) h += `<div class="bdcf">${X('Apply "' + styleName(c, sel) + '" now? This resets ALL skill points (' + cost.skills + ' gold) and attributes (' + cost.attrs + ' gold), total <b>' + cost.total + '</b> gold, then spends them by the plan up to Lv' + c.lv + '. You have ' + c.gold + ' gold.', 'ใช้ "' + styleName(c, sel) + '" ตอนนี้? จะรีเซ็ตแต้มสกิล (' + cost.skills + ' ทอง) และสถานะ (' + cost.attrs + ' ทอง) รวม <b>' + cost.total + '</b> ทอง แล้วลงแต้มตามแผนถึงเลเวล ' + c.lv + ' คุณมี ' + c.gold + ' ทอง')} <div class="bdrow" style="margin-top:.3em"><button class="b" data-a="bd_apply2" ${c.gold < cost.total ? 'disabled' : ''}>${X('Confirm', 'ยืนยัน')}</button><button class="b" data-a="bd_cancel">${X('Cancel', 'ยกเลิก')}</button></div></div>`;
  }
  h += benchTable(c) + customHtml(c) + `<div class="bdnote">${X('Key', 'ปุ่ม')}: ${SB.keyLabel(SB.key('build'))} · ${X('"B" is already the mercenary stance key.', '"B" ถูกใช้สลับท่าทางทหารรับจ้างอยู่แล้ว')}</div></div>`;
  return { title: T('bd_title') + ' — ' + cls, html: h };
};
const A_ = SB.UI.acts;
A_.bd_sel = d => { UIs.sel = d.s; UIs.confirm = false; UIs.edit = -1; rerender(); };
A_.bd_apply = () => { UIs.confirm = true; rerender(); };
A_.bd_cancel = () => { UIs.confirm = false; rerender(); };
A_.bd_apply2 = () => { const c = cur(); UIs.confirm = false; const r = B.apply(c, UIs.sel); if (!r.ok) SB.UI.toast(r.why === 'gold' ? T('no_gold') : '?', '#f88'); else SB.UI.toast(X('Build applied: ', 'ใช้บิลด์แล้ว: ') + styleName(c, UIs.sel), '#7f7'); rerender(); };
A_.bd_follow = () => { const c = cur(), b = ensure(c); b.follow = !b.follow; if (b.follow) { if (!b.style) b.style = UIs.sel; const r = B.follow(c); if (r && (r.learned.length || r.ap)) SB.UI.toast(T('bd_followed', { n: r.learned.length, a: r.ap, s: styleName(c, b.style) }), '#ffd23f'); } rerender(); };
A_.bd_rot = () => { const c = cur(), b = ensure(c); b.rot = !b.rot; rerender(); };
A_.bd_clear = () => { const c = cur(), b = ensure(c); b.style = null; b.follow = false; rerender(); };
A_.bd_gear = () => { const c = cur(), id = UIs.sel; const r = B.equipBest(c, id); if (!r) return; if (!r.changes.length) SB.UI.toast(X('Already wearing the best gear for this style.', 'ใส่ของที่ดีที่สุดสำหรับสไตล์นี้อยู่แล้ว'), '#ccc'); else toastUndo(X('Equipped ' + r.changes.length + ' item(s) for "' + styleName(c, id) + '" (+' + r.gain.toFixed(1) + '%)', 'ใส่ของ ' + r.changes.length + ' ชิ้นสำหรับ "' + styleName(c, id) + '" (+' + r.gain.toFixed(1) + '%)'), () => { B.undoGear(c); rerender(); }); rerender(); };
A_.bd_gundo = () => { B.undoGear(cur()); rerender(); };
A_.bd_auto = () => { const c = cur(); const rec = B.recommendCached(c)[0]; const id = rec.id; const cost = B.applyCost(c).total; let applied = false;
  if (c.gold >= cost) { const r = B.apply(c, id); applied = r.ok; } else { const b = ensure(c); b.style = id; B.follow(c); SB.UI.toast(X('Not enough gold to respec (' + cost + '): spending free points by the plan instead.', 'ทองไม่พอรีเซ็ต (' + cost + ') ใช้แต้มที่ยังว่างตามแผนแทน'), '#fc8'); }
  const b = ensure(c); b.style = id; b.follow = true; b.rot = true; const g = B.equipBest(c, id);
  if (SB.Auto && !SB.Auto.on()) SB.Auto.setOn(true);
  const aOn = !!(SB.Auto && SB.Auto.on());
  toastUndo(X('Auto with "' + styleName(c, id) + '": ' + (applied ? 'build applied, ' : '') + (g && g.changes.length ? g.changes.length + ' item(s) equipped, ' : '') + (aOn ? 'auto-battle ON' : 'build ready: enter a field or dungeon to start auto-battle'), 'ออโต้ด้วย "' + styleName(c, id) + '": ' + (applied ? 'ใช้บิลด์ ' : '') + (g && g.changes.length ? 'ใส่ของ ' + g.changes.length + ' ชิ้น ' : '') + (aOn ? 'เปิดออโต้' : 'บิลด์พร้อม เข้าสนามหรือดันเจี้ยนเพื่อเริ่มออโต้')), g && g.changes.length ? () => { B.undoGear(c); rerender(); } : null); UIs.sel = id; rerender(); };
/* custom builds */
const newCustom = (c, baseId) => { const base = baseId.indexOf('custom:') === 0 ? c.build.custom[+baseId.slice(7)].base : baseId, v = B.variant(base, c.cls); return { name: X('My ', 'ของฉัน ') + styleName(c, base), base, goals: v.goals.map(g => g.id + ':' + g.to).join(' '), attr: Object.assign({}, v.attr), hot: v.hot.slice() }; };
A_.bd_cnew = () => { const c = cur(), b = ensure(c); if (b.custom.length >= 5) return; b.custom.push(newCustom(c, UIs.sel)); UIs.sel = 'custom:' + (b.custom.length - 1); UIs.edit = b.custom.length - 1; rerender(); };
A_.bd_cdel = d => { const c = cur(), b = ensure(c), i = +d.i; if (b.style === 'custom:' + i) { b.style = null; b.follow = false; } else if (b.style && b.style.indexOf('custom:') === 0 && +b.style.slice(7) > i) b.style = 'custom:' + (+b.style.slice(7) - 1); b.custom.splice(i, 1); UIs.edit = -1; UIs.sel = b.style || null; rerender(); };
A_.bd_cedit = d => { UIs.edit = UIs.edit === +d.i ? -1 : +d.i; UIs.sel = 'custom:' + d.i; rerender(); };
A_.bd_edone = () => { UIs.edit = -1; rerender(); };
A_.bd_ren = (d, e, v) => { const cb = ensure(cur()).custom[+d.i]; if (cb) cb.name = String(v).trim().slice(0, 24) || cb.name; rerender(); };
const editGoals = (i, fn) => { const c = cur(), cb = ensure(c).custom[i]; if (!cb) return; const gl = parseGoals(cb.goals); fn(gl, cb); cb.goals = gl.map(g => g.id + ':' + g.to).join(' '); B.clearCache(); rerender(); };
A_.bd_gmv = d => editGoals(+d.i, gl => { const g = +d.g, o = g + +d.d; if (o < 0 || o >= gl.length) return; const t = gl[g]; gl[g] = gl[o]; gl[o] = t; });
A_.bd_gr = d => editGoals(+d.i, (gl, cb) => { const g = gl[+d.g]; const c = cur(); const mx = g.id === '@sin' ? sinMax({ sin: c.sin }) : ((nodeOf(c.cls, g.id) || {}).max || 1); g.to = Math.max(1, Math.min(mx, g.to + +d.d)); });
A_.bd_gdel = d => editGoals(+d.i, gl => { gl.splice(+d.g, 1); });
A_.bd_gadd = (d, e, v) => { if (!v) return; editGoals(+d.i, gl => { const n = nodeOf(cur().cls, v); gl.push({ id: v, to: n ? Math.min(3, n.max) : 1 }); }); };
A_.bd_aw = (d, e, v) => { const cb = ensure(cur()).custom[+d.ci]; if (!cb) return; cb.attr = cb.attr || {}; cb.attr[d.k] = +v; const el = document.getElementById('bdaw_' + d.k); if (el) el.textContent = v; B.clearCache(); };
A_.bd_cexp = d => { const cb = ensure(cur()).custom[+d.i]; if (!cb) return; UIs.io = { mode: 'exp', text: 'SBBUILD1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ n: cb.name, b: cb.base, g: cb.goals, a: cb.attr, h: cb.hot })))) }; rerender(); };
A_.bd_cimp = () => { UIs.io = { mode: 'imp', text: '' }; rerender(); };
A_.bd_cclose = () => { UIs.io = null; rerender(); };
A_.bd_cimp2 = () => { const c = cur(), b = ensure(c), ta = document.getElementById('bdio'); const txt = ta ? ta.value.trim() : '';
  try { if (txt.indexOf('SBBUILD1:') !== 0) throw 0; const o = JSON.parse(decodeURIComponent(escape(atob(txt.slice(9))))); if (!o || !ARCH[o.b] || !ARCH[o.b].cls[c.cls]) throw 1; if (b.custom.length >= 5) { SB.UI.toast(X('Custom slots full (5).', 'ช่องบิลด์เต็ม (5)'), '#f88'); return; }
    const gl = parseGoals(String(o.g)).filter(g => g.id === '@sin' || nodeOf(c.cls, g.id)); if (!gl.length) throw 2; const at = {}; for (const k of ATTRS) at[k] = Math.max(0, Math.min(10, +((o.a || {})[k]) || 0));
    b.custom.push({ name: String(o.n || 'Import').slice(0, 24), base: o.b, goals: gl.map(g => g.id + ':' + g.to).join(' '), attr: at, hot: Array.isArray(o.h) ? o.h.filter(x => x === '@sin' || D.SKILLS[x]).slice(0, 8) : [] }); UIs.io = null; UIs.sel = 'custom:' + (b.custom.length - 1); SB.UI.toast(X('Build imported.', 'นำเข้าบิลด์แล้ว'), '#7f7'); }
  catch (er) { SB.UI.toast(X('Import failed: not a valid build text for this class.', 'นำเข้าไม่สำเร็จ: ข้อความไม่ถูกต้องสำหรับอาชีพนี้'), '#f88'); } rerender(); };

/* ---- HUD button + hotkey + inventory badges ---- */
{ const _bh = SB.UI.buildHud; SB.UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=build]')) { const el = document.createElement('button'); el.className = 'pf'; el.dataset.open = 'build'; el.title = T('bd_btn', { k: SB.keyLabel(SB.key('build')) }); el.innerHTML = IC('skill:war_banner') + '<i>' + SB.keyLabel(SB.key('build')) + '</i>'; const sk = mb.querySelector('[data-open=skills]'); if (sk && sk.nextSibling) mb.insertBefore(el, sk.nextSibling); else mb.appendChild(el); } } catch (e) { console.error('build hud', e); } return r; }; }
{ const _hk = SB.UI.hotkeys; SB.UI.hotkeys = function () { try { if (SB.input && !SB.input._rebind && cur() && SB.keyPressed('build')) { if (SB.UI.modal === 'build') { SB.UI.close(); return; } if (!SB.UI.modal && !(SB.G.p && SB.G.p.dead)) { SB.UI.open('build'); return; } } } catch (e) { console.error(e); } return _hk.apply(this, arguments); }; }
let decoSig = '', decoGain = {};
function decorateInv() {
  const c = cur(); if (!c || !c.build || !c.build.style || SB.UI.modal !== 'inv') return; const st = styleOf(c, c.build.style); if (!st) return;
  const sig = c.build.style + '|' + SLOT_LIST.map(s => c.equip[s] ? c.equip[s].uid : '').join(',') + '|' + c.lv + '|' + Object.keys(c.attr).map(k => c.attr[k]).join(','); if (sig !== decoSig) { decoSig = sig; decoGain = {}; }
  document.querySelectorAll('#win .grid .slot[data-uid]').forEach(el => {
    const uid = el.dataset.uid; const it = c.inv.find(x => x && x.uid === uid); if (!it || it.kind !== 'gear') return;
    if (decoGain[uid] == null) decoGain[uid] = c.lv >= reqLv(it) && (it.slot !== 'weapon' || D.CLASSES[c.cls].pref.indexOf(it.wtype) >= 0) ? B.itemGain(c, st, it) : -99;
    const g = decoGain[uid]; if (g >= 1 && !el.querySelector('.bdarr')) { el.classList.add('bdup'); const a = document.createElement('b'); a.className = 'bdarr'; a.textContent = '▲'; a.title = '+' + g.toFixed(1) + '% ' + X('for your build', 'สำหรับบิลด์ของคุณ'); el.appendChild(a); }
  });
}
{ const _r = SB.UI.render; SB.UI.render = function () { const r = _r.apply(this, arguments); try { decorateInv(); } catch (e) { console.error('build deco', e); } return r; }; }

/* ===== BENCH-BEGIN (generated by the bench harness; bot results, not human) ===== */
B.bench = {"date":"2026-12-11","reps":6,"seed":"gear pool seed = 1000 + rep*77 + level (rep 0..5); Math.random in combat unseeded","bossSig":"2/1.25/6600/9200/20","bossHp":{"w14":[32340],"a20":[61640],"a30":[161092]},"gear":"tier1 (Lv14) / tier2 (Lv20, Lv30) random bot gear; same seeded pool for every style per repetition; each style equips the best set via the gear advisor and uses its own recommended sin","scenarios":{"farm":"snow2 Lv14 / volcano2 Lv20 / void3 Lv30: kill 15 monsters (cap 200s)","boss":"Lv14 wrath_titan normal, Lv20 pride_archon normal, Lv30 pride_archon hard; 6 potions; cap 260s"},"metric":"per-run: boss = win*100 - 0.12*min(t,200) - 0.08*hpLost% - 1.5*potions ; farm = -t - 0.04*hpLost% - 2*potions - 40*death; m = mean, se = standard error","note":"Auto-battle BOT on the virtual clock. Not human play.","rows":{"swordsman|none":{"14":{"farm":{"k":15,"t":60.5,"tse":7.5,"hp":68.7,"pots":0.17,"dead":0,"m":-64.21,"se":8.75,"n":6},"boss":{"win":0.67,"t":57.4,"tse":4.1,"hp":102.3,"pots":1,"m":50.09,"se":21.7,"n":6}},"20":{"farm":{"k":15.2,"t":59.2,"tse":3.6,"hp":26.9,"pots":-0.33,"dead":0,"m":-60.29,"se":3.54,"n":6},"boss":{"win":1,"t":59.9,"tse":2.7,"hp":75,"pots":1,"m":85.31,"se":0.73,"n":6}},"30":{"farm":{"k":15,"t":46.9,"tse":3.2,"hp":24.8,"pots":-0.17,"dead":0,"m":-47.87,"se":3.49,"n":6},"boss":{"win":1,"t":96.6,"tse":4.7,"hp":109.3,"pots":2,"m":76.67,"se":0.79,"n":6}}},"swordsman|glass":{"14":{"farm":{"k":15,"t":37.6,"tse":1.5,"hp":41.3,"pots":-0.17,"dead":0,"m":-39.62,"se":2.08,"n":6},"boss":{"win":1,"t":30.2,"tse":1.4,"hp":66.3,"pots":1.17,"m":89.32,"se":0.41,"n":6}},"20":{"farm":{"k":15,"t":42.3,"tse":2.4,"hp":13.8,"pots":0,"dead":0,"m":-42.85,"se":2.54,"n":6},"boss":{"win":1,"t":24.6,"tse":1,"hp":43.5,"pots":1,"m":92.07,"se":0.22,"n":6}},"30":{"farm":{"k":15,"t":31.4,"tse":2.3,"hp":37.5,"pots":0,"dead":0,"m":-32.93,"se":2.33,"n":6},"boss":{"win":1,"t":30.3,"tse":1.6,"hp":76.6,"pots":0,"m":90.24,"se":0.38,"n":6}}},"swordsman|dodge":{"14":{"farm":{"k":15,"t":41.6,"tse":2.4,"hp":22.9,"pots":0,"dead":0,"m":-42.53,"se":2.39,"n":6},"boss":{"win":1,"t":35.1,"tse":1.6,"hp":25.4,"pots":0,"m":93.76,"se":0.24,"n":6}},"20":{"farm":{"k":15,"t":47.9,"tse":2.9,"hp":8.1,"pots":-0.33,"dead":0,"m":-48.19,"se":2.92,"n":6},"boss":{"win":1,"t":33.5,"tse":1.2,"hp":13,"pots":0,"m":94.94,"se":0.16,"n":6}},"30":{"farm":{"k":15,"t":39.1,"tse":3.6,"hp":5.4,"pots":0,"dead":0,"m":-39.33,"se":3.61,"n":6},"boss":{"win":1,"t":53.9,"tse":2,"hp":17.4,"pots":0,"m":92.15,"se":0.26,"n":6}}},"swordsman|aoe":{"14":{"farm":{"k":15.2,"t":40.8,"tse":3,"hp":11.6,"pots":0,"dead":0,"m":-41.25,"se":3.16,"n":6},"boss":{"win":1,"t":43.9,"tse":2.8,"hp":24.1,"pots":0.17,"m":92.56,"se":0.71,"n":6}},"20":{"farm":{"k":15,"t":45.6,"tse":2.8,"hp":5,"pots":-0.33,"dead":0,"m":-45.84,"se":2.77,"n":6},"boss":{"win":1,"t":36.7,"tse":1,"hp":9.4,"pots":0,"m":94.85,"se":0.11,"n":6}},"30":{"farm":{"k":15,"t":35.6,"tse":3.3,"hp":9.8,"pots":-0.17,"dead":0,"m":-36.01,"se":3.25,"n":6},"boss":{"win":1,"t":63.2,"tse":2.3,"hp":14,"pots":0,"m":91.29,"se":0.3,"n":6}}},"swordsman|ult":{"14":{"farm":{"k":15,"t":41.4,"tse":2.7,"hp":24.1,"pots":-0.5,"dead":0,"m":-42.36,"se":2.75,"n":6},"boss":{"win":0.83,"t":32,"tse":2.2,"hp":41.3,"pots":0,"m":76.19,"se":17.36,"n":6}},"20":{"farm":{"k":15,"t":45.3,"tse":2.9,"hp":13,"pots":-0.17,"dead":0,"m":-45.82,"se":2.99,"n":6},"boss":{"win":1,"t":30.2,"tse":1.3,"hp":11.9,"pots":0,"m":95.42,"se":0.16,"n":6}},"30":{"farm":{"k":15,"t":36.9,"tse":3.8,"hp":32,"pots":-0.17,"dead":0,"m":-38.21,"se":3.81,"n":6},"boss":{"win":1,"t":24.7,"tse":1.9,"hp":21,"pots":0,"m":95.36,"se":0.31,"n":6}}},"archer|none":{"14":{"farm":{"k":15,"t":76.1,"tse":8.3,"hp":6.2,"pots":-0.33,"dead":0,"m":-76.31,"se":8.2,"n":6},"boss":{"win":1,"t":89.4,"tse":11.8,"hp":165.7,"pots":2.83,"m":71.77,"se":5.58,"n":6}},"20":{"farm":{"k":15,"t":69.6,"tse":5.4,"hp":6.5,"pots":-0.33,"dead":0,"m":-69.83,"se":5.46,"n":6},"boss":{"win":1,"t":48.3,"tse":3.4,"hp":55.8,"pots":1,"m":88.24,"se":0.5,"n":6}},"30":{"farm":{"k":15,"t":50,"tse":4.4,"hp":0,"pots":-0.17,"dead":0,"m":-50.02,"se":4.37,"n":6},"boss":{"win":1,"t":69.8,"tse":6.9,"hp":89.4,"pots":1.5,"m":82.22,"se":1.58,"n":6}}},"archer|glass":{"14":{"farm":{"k":15,"t":47.6,"tse":1.3,"hp":0,"pots":0,"dead":0,"m":-47.55,"se":1.33,"n":6},"boss":{"win":1,"t":28.2,"tse":2.6,"hp":63.3,"pots":0.83,"m":90.3,"se":1.12,"n":6}},"20":{"farm":{"k":15,"t":48.9,"tse":3,"hp":2.3,"pots":-0.17,"dead":0,"m":-49.01,"se":3.09,"n":6},"boss":{"win":1,"t":44,"tse":24.2,"hp":63.8,"pots":1.17,"m":87.87,"se":7.08,"n":6}},"30":{"farm":{"k":15,"t":37.9,"tse":1.4,"hp":7.1,"pots":0,"dead":0,"m":-38.24,"se":1.34,"n":6},"boss":{"win":1,"t":28.8,"tse":2.9,"hp":58.6,"pots":1,"m":90.35,"se":0.49,"n":6}}},"archer|dodge":{"14":{"farm":{"k":15,"t":52.1,"tse":2.3,"hp":2.4,"pots":0,"dead":0,"m":-52.25,"se":2.34,"n":6},"boss":{"win":1,"t":34.2,"tse":2.5,"hp":28,"pots":0,"m":93.66,"se":0.4,"n":6}},"20":{"farm":{"k":15,"t":44,"tse":1.6,"hp":0,"pots":-0.5,"dead":0,"m":-44.03,"se":1.65,"n":6},"boss":{"win":1,"t":25.4,"tse":0.6,"hp":15.5,"pots":0,"m":95.71,"se":0.09,"n":6}},"30":{"farm":{"k":15,"t":41.9,"tse":5.8,"hp":1,"pots":-0.17,"dead":0,"m":-41.91,"se":5.77,"n":6},"boss":{"win":1,"t":46.3,"tse":3.1,"hp":23.3,"pots":0,"m":92.58,"se":0.3,"n":6}}},"archer|cc":{"14":{"farm":{"k":15,"t":51.9,"tse":2.7,"hp":1.6,"pots":-0.17,"dead":0,"m":-51.93,"se":2.72,"n":6},"boss":{"win":1,"t":37.2,"tse":2.1,"hp":24.8,"pots":0,"m":93.55,"se":0.3,"n":6}},"20":{"farm":{"k":15,"t":44.7,"tse":1.6,"hp":0.1,"pots":0,"dead":0,"m":-44.69,"se":1.57,"n":6},"boss":{"win":1,"t":33.3,"tse":2.8,"hp":14.7,"pots":0,"m":94.83,"se":0.35,"n":6}},"30":{"farm":{"k":15,"t":43.8,"tse":5.2,"hp":0.5,"pots":-0.17,"dead":0,"m":-43.81,"se":5.23,"n":6},"boss":{"win":1,"t":50.1,"tse":1.3,"hp":22.8,"pots":0,"m":92.16,"se":0.17,"n":6}}},"archer|trap":{"14":{"farm":{"k":15,"t":49.8,"tse":2.4,"hp":0,"pots":-0.17,"dead":0,"m":-49.78,"se":2.43,"n":6},"boss":{"win":1,"t":37.1,"tse":2.3,"hp":29.3,"pots":0,"m":93.2,"se":0.37,"n":6}},"20":{"farm":{"k":15,"t":46.8,"tse":1.7,"hp":0,"pots":-0.33,"dead":0,"m":-46.77,"se":1.68,"n":6},"boss":{"win":1,"t":44.1,"tse":15.6,"hp":14.4,"pots":0,"m":93.55,"se":1.87,"n":6}},"30":{"farm":{"k":15,"t":42.4,"tse":1.9,"hp":0.9,"pots":0,"dead":0,"m":-42.4,"se":1.87,"n":6},"boss":{"win":1,"t":49,"tse":1.8,"hp":24.6,"pots":0,"m":92.15,"se":0.21,"n":6}}},"mage|none":{"14":{"farm":{"k":15,"t":56.4,"tse":4.8,"hp":2.6,"pots":-0.33,"dead":0,"m":-56.51,"se":4.88,"n":6},"boss":{"win":0.83,"t":84.6,"tse":6.7,"hp":182.1,"pots":2.67,"m":54.61,"se":15.65,"n":6}},"20":{"farm":{"k":15,"t":79.3,"tse":5.1,"hp":9.4,"pots":-0.5,"dead":0,"m":-79.64,"se":5.13,"n":6},"boss":{"win":0.83,"t":80.8,"tse":35.9,"hp":92.7,"pots":1.67,"m":64.92,"se":24.28,"n":6}},"30":{"farm":{"k":15,"t":53.4,"tse":3.8,"hp":4.8,"pots":0,"dead":0,"m":-53.61,"se":3.81,"n":6},"boss":{"win":1,"t":84.9,"tse":1.6,"hp":112.1,"pots":2.17,"m":77.6,"se":0.47,"n":6}}},"mage|dot":{"14":{"farm":{"k":15,"t":43.3,"tse":2.8,"hp":0,"pots":-0.17,"dead":0,"m":-43.32,"se":2.83,"n":6},"boss":{"win":1,"t":34.5,"tse":0.5,"hp":25.2,"pots":0,"m":93.84,"se":0.12,"n":6}},"20":{"farm":{"k":15,"t":63.5,"tse":1.9,"hp":0.3,"pots":-0.17,"dead":0,"m":-63.54,"se":1.92,"n":6},"boss":{"win":1,"t":49,"tse":25.8,"hp":9.6,"pots":0,"m":93.35,"se":3.22,"n":6}},"30":{"farm":{"k":15,"t":44.3,"tse":2.4,"hp":0.2,"pots":-0.17,"dead":0,"m":-44.26,"se":2.43,"n":6},"boss":{"win":1,"t":36.1,"tse":1.3,"hp":16.1,"pots":0,"m":94.37,"se":0.27,"n":6}}},"mage|lightning":{"14":{"farm":{"k":15,"t":41.1,"tse":1.3,"hp":0,"pots":-0.17,"dead":0,"m":-41.08,"se":1.26,"n":6},"boss":{"win":1,"t":31.3,"tse":1,"hp":43.7,"pots":0.5,"m":92,"se":1.31,"n":6}},"20":{"farm":{"k":15,"t":55.1,"tse":3.4,"hp":0,"pots":-0.33,"dead":0,"m":-55.12,"se":3.43,"n":6},"boss":{"win":1,"t":17.6,"tse":0.9,"hp":8.4,"pots":0,"m":97.22,"se":0.29,"n":6}},"30":{"farm":{"k":15,"t":41.7,"tse":1.9,"hp":0,"pots":0,"dead":0,"m":-41.74,"se":1.95,"n":6},"boss":{"win":1,"t":37.4,"tse":2.4,"hp":27.2,"pots":0,"m":93.33,"se":0.41,"n":6}}},"mage|boss":{"14":{"farm":{"k":15,"t":46,"tse":1.5,"hp":0,"pots":-0.17,"dead":0,"m":-46.03,"se":1.48,"n":6},"boss":{"win":1,"t":30.9,"tse":1.4,"hp":39.3,"pots":0.5,"m":92.4,"se":0.51,"n":6}},"20":{"farm":{"k":15.2,"t":73.1,"tse":5.7,"hp":7.1,"pots":0,"dead":0,"m":-73.43,"se":5.91,"n":6},"boss":{"win":1,"t":23.5,"tse":1.1,"hp":11.4,"pots":0,"m":96.27,"se":0.24,"n":6}},"30":{"farm":{"k":15.2,"t":41.2,"tse":2.8,"hp":0.6,"pots":-0.17,"dead":0,"m":-41.22,"se":2.76,"n":6},"boss":{"win":1,"t":34.1,"tse":1.4,"hp":25.5,"pots":0,"m":93.88,"se":0.31,"n":6}}},"mage|kite":{"14":{"farm":{"k":15,"t":42.1,"tse":1.4,"hp":2.3,"pots":-0.17,"dead":0,"m":-42.19,"se":1.4,"n":6},"boss":{"win":1,"t":29,"tse":0.6,"hp":0,"pots":0,"m":96.52,"se":0.08,"n":6}},"20":{"farm":{"k":15,"t":54.7,"tse":4,"hp":0.5,"pots":0,"dead":0,"m":-54.75,"se":3.98,"n":6},"boss":{"win":1,"t":30.9,"tse":1.1,"hp":1.1,"pots":0,"m":96.2,"se":0.16,"n":6}},"30":{"farm":{"k":15,"t":47.8,"tse":4.5,"hp":0.1,"pots":0,"dead":0,"m":-47.84,"se":4.49,"n":6},"boss":{"win":1,"t":54,"tse":1.8,"hp":1.9,"pots":0,"m":93.36,"se":0.2,"n":6}}},"swordsman|crit":{"14":{"farm":{"k":15,"t":59.2,"tse":5.7,"hp":31.1,"pots":0.17,"dead":0,"m":-60.81,"se":6.29,"n":6},"boss":{"win":1,"t":31,"tse":2.3,"hp":32.4,"pots":0,"m":93.69,"se":0.36,"n":6}},"20":{"farm":{"k":15,"t":39.6,"tse":3.2,"hp":9.2,"pots":-0.33,"dead":0,"m":-39.93,"se":3.23,"n":6},"boss":{"win":1,"t":28.1,"tse":0.9,"hp":14.3,"pots":0,"m":95.48,"se":0.15,"n":6}},"30":{"farm":{"k":15.2,"t":31.5,"tse":1.7,"hp":33,"pots":-0.17,"dead":0,"m":-32.8,"se":1.66,"n":6},"boss":{"win":1,"t":30,"tse":0.6,"hp":31.7,"pots":0,"m":93.87,"se":0.25,"n":6}}},"swordsman|dot":{"14":{"farm":{"k":15,"t":61,"tse":2.3,"hp":45.6,"pots":-0.17,"dead":0,"m":-62.79,"se":2.19,"n":6},"boss":{"win":1,"t":27.4,"tse":0.9,"hp":17.3,"pots":0,"m":95.33,"se":0.1,"n":6}},"20":{"farm":{"k":15,"t":43.1,"tse":3.7,"hp":6.4,"pots":-0.17,"dead":0,"m":-43.39,"se":3.59,"n":6},"boss":{"win":1,"t":28.3,"tse":0.9,"hp":9.3,"pots":0,"m":95.87,"se":0.12,"n":6}},"30":{"farm":{"k":15,"t":34.8,"tse":1.8,"hp":14.9,"pots":-0.17,"dead":0,"m":-35.43,"se":1.77,"n":6},"boss":{"win":1,"t":37.8,"tse":2.1,"hp":28.3,"pots":0,"m":93.2,"se":0.41,"n":6}}},"swordsman|leech":{"14":{"farm":{"k":15,"t":62.1,"tse":3.2,"hp":23.8,"pots":-0.33,"dead":0,"m":-63.1,"se":3.5,"n":6},"boss":{"win":1,"t":34.2,"tse":1.6,"hp":23.4,"pots":0,"m":94.02,"se":0.18,"n":6}},"20":{"farm":{"k":15,"t":51.2,"tse":5.4,"hp":10.7,"pots":-0.33,"dead":0,"m":-51.59,"se":5.43,"n":6},"boss":{"win":1,"t":32.1,"tse":0.8,"hp":10.7,"pots":0,"m":95.29,"se":0.12,"n":6}},"30":{"farm":{"k":15,"t":41.8,"tse":2.5,"hp":25,"pots":0,"dead":0,"m":-42.83,"se":2.62,"n":6},"boss":{"win":1,"t":52.5,"tse":1.6,"hp":36.4,"pots":0,"m":90.79,"se":0.2,"n":6}}},"swordsman|cc":{"14":{"farm":{"k":15,"t":79.7,"tse":4.8,"hp":28.6,"pots":-0.33,"dead":0,"m":-80.88,"se":4.67,"n":6},"boss":{"win":1,"t":42.3,"tse":2.9,"hp":17.4,"pots":0,"m":93.53,"se":0.46,"n":6}},"20":{"farm":{"k":15,"t":54.2,"tse":5.2,"hp":8.1,"pots":-0.17,"dead":0,"m":-54.54,"se":5.25,"n":6},"boss":{"win":1,"t":42,"tse":2.2,"hp":10.6,"pots":0,"m":94.12,"se":0.33,"n":6}},"30":{"farm":{"k":15,"t":50.1,"tse":4,"hp":13,"pots":-0.17,"dead":0,"m":-50.67,"se":4,"n":6},"boss":{"win":1,"t":65.4,"tse":2.1,"hp":13.1,"pots":0,"m":91.1,"se":0.25,"n":6}}},"swordsman|farm":{"14":{"farm":{"k":15,"t":59,"tse":3.7,"hp":23.9,"pots":0.17,"dead":0,"m":-60.32,"se":4.02,"n":6},"boss":{"win":1,"t":37,"tse":2.1,"hp":26.5,"pots":0.17,"m":93.19,"se":0.74,"n":6}},"20":{"farm":{"k":15,"t":42.1,"tse":2.5,"hp":13.7,"pots":-0.17,"dead":0,"m":-42.65,"se":2.64,"n":6},"boss":{"win":1,"t":32.2,"tse":1,"hp":12.6,"pots":0,"m":95.13,"se":0.18,"n":6}},"30":{"farm":{"k":15,"t":34.8,"tse":2.4,"hp":8,"pots":0,"dead":0,"m":-35.09,"se":2.46,"n":6},"boss":{"win":1,"t":50.8,"tse":1.5,"hp":18.6,"pots":0,"m":92.42,"se":0.15,"n":6}}},"archer|crit":{"14":{"farm":{"k":15,"t":71.1,"tse":3.6,"hp":1.1,"pots":-0.33,"dead":0,"m":-71.14,"se":3.62,"n":6},"boss":{"win":1,"t":23.8,"tse":1.3,"hp":27.9,"pots":0.33,"m":94.4,"se":0.85,"n":6}},"20":{"farm":{"k":15,"t":47.4,"tse":4.4,"hp":3.9,"pots":-0.17,"dead":0,"m":-47.57,"se":4.49,"n":6},"boss":{"win":1,"t":18,"tse":1.2,"hp":15.4,"pots":0,"m":96.61,"se":0.37,"n":6}},"30":{"farm":{"k":15,"t":38.1,"tse":1.5,"hp":2.3,"pots":0,"dead":0,"m":-38.16,"se":1.55,"n":6},"boss":{"win":1,"t":23.8,"tse":0.8,"hp":25.6,"pots":0,"m":95.1,"se":0.37,"n":6}}},"archer|dot":{"14":{"farm":{"k":15,"t":58.3,"tse":5.4,"hp":0,"pots":-0.17,"dead":0,"m":-58.28,"se":5.44,"n":6},"boss":{"win":1,"t":23.9,"tse":0.7,"hp":23,"pots":0,"m":95.29,"se":0.17,"n":6}},"20":{"farm":{"k":15,"t":46.6,"tse":3.1,"hp":1.2,"pots":-0.17,"dead":0,"m":-46.61,"se":3.08,"n":6},"boss":{"win":1,"t":21.3,"tse":1.5,"hp":10.8,"pots":0,"m":96.59,"se":0.21,"n":6}},"30":{"farm":{"k":15,"t":43.2,"tse":4,"hp":1.3,"pots":-0.17,"dead":0,"m":-43.27,"se":4,"n":6},"boss":{"win":1,"t":30.5,"tse":2.3,"hp":17.2,"pots":0,"m":94.97,"se":0.29,"n":6}}},"archer|boss":{"14":{"farm":{"k":15,"t":75.1,"tse":6.8,"hp":2.4,"pots":-0.17,"dead":0,"m":-75.16,"se":6.74,"n":6},"boss":{"win":0.83,"t":60.2,"tse":40,"hp":19.3,"pots":0,"m":75.76,"se":19.95,"n":6}},"20":{"farm":{"k":15,"t":50.4,"tse":3.9,"hp":1.7,"pots":0,"dead":0,"m":-50.49,"se":3.95,"n":6},"boss":{"win":1,"t":14.9,"tse":0.9,"hp":10.6,"pots":0,"m":97.37,"se":0.25,"n":6}},"30":{"farm":{"k":15,"t":36.6,"tse":2,"hp":1.9,"pots":0,"dead":0,"m":-36.69,"se":2.03,"n":6},"boss":{"win":1,"t":19.9,"tse":0.6,"hp":26,"pots":0,"m":95.53,"se":0.32,"n":6}}},"archer|kite":{"14":{"farm":{"k":15,"t":62.4,"tse":3.9,"hp":0.5,"pots":-0.17,"dead":0,"m":-62.38,"se":3.94,"n":6},"boss":{"win":1,"t":39.9,"tse":2.7,"hp":7.8,"pots":0,"m":94.59,"se":0.71,"n":6}},"20":{"farm":{"k":15,"t":43.4,"tse":3.1,"hp":0.3,"pots":-0.33,"dead":0,"m":-43.4,"se":3.06,"n":6},"boss":{"win":1,"t":32.5,"tse":0.9,"hp":0,"pots":0,"m":96.1,"se":0.11,"n":6}},"30":{"farm":{"k":15,"t":38.7,"tse":4.5,"hp":1.4,"pots":-0.17,"dead":0,"m":-38.72,"se":4.51,"n":6},"boss":{"win":0.83,"t":92.1,"tse":33.6,"hp":0,"pots":0,"m":73.48,"se":19.5,"n":6}}},"archer|ult":{"14":{"farm":{"k":15,"t":62.1,"tse":6.7,"hp":0,"pots":0,"dead":0,"m":-62.05,"se":6.68,"n":6},"boss":{"win":1,"t":31.1,"tse":1.9,"hp":38.4,"pots":0.33,"m":92.7,"se":0.83,"n":6}},"20":{"farm":{"k":15,"t":46.2,"tse":7.1,"hp":1.9,"pots":-0.5,"dead":0,"m":-46.24,"se":7.16,"n":6},"boss":{"win":1,"t":24.5,"tse":1.3,"hp":11.9,"pots":0,"m":96.1,"se":0.27,"n":6}},"30":{"farm":{"k":15,"t":42.8,"tse":3.1,"hp":0,"pots":-0.17,"dead":0,"m":-42.75,"se":3.13,"n":6},"boss":{"win":1,"t":39.4,"tse":1.2,"hp":26.6,"pots":0,"m":93.15,"se":0.16,"n":6}}},"mage|crit":{"14":{"farm":{"k":15,"t":50.8,"tse":3.8,"hp":1.6,"pots":0,"dead":0,"m":-50.83,"se":3.78,"n":6},"boss":{"win":1,"t":30,"tse":0.8,"hp":44.3,"pots":0.5,"m":92.1,"se":0.79,"n":6}},"20":{"farm":{"k":15,"t":57.6,"tse":2.6,"hp":0.1,"pots":-0.33,"dead":0,"m":-57.64,"se":2.59,"n":6},"boss":{"win":1,"t":20.2,"tse":0.5,"hp":11.2,"pots":0,"m":96.68,"se":0.26,"n":6}},"30":{"farm":{"k":15,"t":35,"tse":2.2,"hp":0,"pots":-0.17,"dead":0,"m":-35.03,"se":2.24,"n":6},"boss":{"win":1,"t":26.5,"tse":1,"hp":14.5,"pots":0,"m":95.66,"se":0.19,"n":6}}},"mage|fire":{"14":{"farm":{"k":15,"t":59.2,"tse":4.5,"hp":1.9,"pots":-0.33,"dead":0,"m":-59.28,"se":4.51,"n":6},"boss":{"win":1,"t":37.5,"tse":1.1,"hp":77.7,"pots":1.33,"m":87.29,"se":0.98,"n":6}},"20":{"farm":{"k":15,"t":65.6,"tse":3.4,"hp":4.2,"pots":-0.33,"dead":0,"m":-65.77,"se":3.38,"n":6},"boss":{"win":1,"t":25.2,"tse":0.6,"hp":36.9,"pots":0.17,"m":93.78,"se":0.58,"n":6}},"30":{"farm":{"k":15.2,"t":65.5,"tse":9.2,"hp":5.9,"pots":-0.33,"dead":0,"m":-65.75,"se":9.19,"n":6},"boss":{"win":1,"t":49.3,"tse":0.7,"hp":81.3,"pots":1,"m":86.08,"se":0.16,"n":6}}},"mage|react":{"14":{"farm":{"k":15,"t":61.7,"tse":4.9,"hp":4,"pots":-0.17,"dead":0,"m":-61.88,"se":4.9,"n":6},"boss":{"win":1,"t":21.2,"tse":0.5,"hp":14.5,"pots":0,"m":96.29,"se":0.22,"n":6}},"20":{"farm":{"k":15,"t":53.4,"tse":1.4,"hp":0.6,"pots":-0.67,"dead":0,"m":-53.42,"se":1.43,"n":6},"boss":{"win":1,"t":34.6,"tse":14.7,"hp":10.6,"pots":0,"m":95,"se":2.02,"n":6}},"30":{"farm":{"k":15,"t":43.7,"tse":6.2,"hp":0,"pots":-0.17,"dead":0,"m":-43.73,"se":6.21,"n":6},"boss":{"win":1,"t":27.9,"tse":1.5,"hp":16.7,"pots":0,"m":95.32,"se":0.34,"n":6}}},"mage|aoe":{"14":{"farm":{"k":15,"t":53.5,"tse":4.6,"hp":0.3,"pots":0,"dead":0,"m":-53.48,"se":4.6,"n":6},"boss":{"win":1,"t":43.1,"tse":1.5,"hp":39.1,"pots":0.5,"m":90.95,"se":0.82,"n":6}},"20":{"farm":{"k":15.2,"t":50.9,"tse":5.1,"hp":1,"pots":0,"dead":0,"m":-50.97,"se":5.15,"n":6},"boss":{"win":1,"t":23.8,"tse":0.7,"hp":11.5,"pots":0,"m":96.22,"se":0.22,"n":6}},"30":{"farm":{"k":15,"t":39.6,"tse":2.1,"hp":0.1,"pots":0,"dead":0,"m":-39.57,"se":2.11,"n":6},"boss":{"win":1,"t":46.4,"tse":12,"hp":20.5,"pots":-0.17,"m":92.79,"se":1.31,"n":6}}},"mage|ult":{"14":{"farm":{"k":15,"t":65.2,"tse":6.1,"hp":3.8,"pots":0,"dead":0,"m":-65.35,"se":6.18,"n":6},"boss":{"win":1,"t":33.8,"tse":1.3,"hp":44.7,"pots":0.5,"m":91.62,"se":0.63,"n":6}},"20":{"farm":{"k":15,"t":54.7,"tse":4.1,"hp":0.4,"pots":-0.67,"dead":0,"m":-54.68,"se":4.12,"n":6},"boss":{"win":1,"t":30.8,"tse":2.5,"hp":14.4,"pots":0,"m":95.15,"se":0.47,"n":6}},"30":{"farm":{"k":15,"t":40.9,"tse":1.9,"hp":0,"pots":0,"dead":0,"m":-40.93,"se":1.93,"n":6},"boss":{"win":1,"t":57.6,"tse":1.6,"hp":27.4,"pots":0,"m":90.9,"se":0.21,"n":6}}},"swordsman|aspd":{"14":{"farm":{"k":15,"t":68.2,"tse":9.5,"hp":40.7,"pots":-0.33,"dead":0,"m":-69.78,"se":9.5,"n":6},"boss":{"win":1,"t":33.3,"tse":1.6,"hp":25.3,"pots":0,"m":93.98,"se":0.13,"n":6}},"20":{"farm":{"k":15,"t":42.5,"tse":2.1,"hp":5.2,"pots":-0.33,"dead":0,"m":-42.71,"se":2.12,"n":6},"boss":{"win":1,"t":30.2,"tse":1.1,"hp":13.4,"pots":0,"m":95.3,"se":0.13,"n":6}},"30":{"farm":{"k":15,"t":39.3,"tse":6,"hp":27.8,"pots":0,"dead":0,"m":-40.44,"se":5.91,"n":6},"boss":{"win":1,"t":33.9,"tse":1.9,"hp":42.4,"pots":0,"m":92.55,"se":0.3,"n":6}}},"swordsman|tank":{"14":{"farm":{"k":15,"t":80,"tse":8.3,"hp":27.6,"pots":-0.17,"dead":0,"m":-81.12,"se":8.4,"n":6},"boss":{"win":1,"t":52.5,"tse":3.7,"hp":21.3,"pots":0,"m":92,"se":0.58,"n":6}},"20":{"farm":{"k":15,"t":65.9,"tse":3.3,"hp":7.1,"pots":0,"dead":0,"m":-66.22,"se":3.24,"n":6},"boss":{"win":1,"t":52.9,"tse":3.1,"hp":11.5,"pots":0,"m":92.73,"se":0.42,"n":6}},"30":{"farm":{"k":15,"t":39,"tse":4.5,"hp":7,"pots":0,"dead":0,"m":-39.3,"se":4.43,"n":6},"boss":{"win":1,"t":68.5,"tse":4.1,"hp":30.4,"pots":0.17,"m":89.1,"se":1.77,"n":6}}},"swordsman|boss":{"14":{"farm":{"k":15,"t":60.6,"tse":9.1,"hp":28.5,"pots":-0.17,"dead":0,"m":-62.12,"se":9.08,"n":6},"boss":{"win":1,"t":24.9,"tse":1,"hp":23.7,"pots":0,"m":95.12,"se":0.21,"n":6}},"20":{"farm":{"k":15,"t":47.3,"tse":2.9,"hp":8.1,"pots":-0.17,"dead":0,"m":-47.61,"se":2.93,"n":6},"boss":{"win":1,"t":25.9,"tse":1.6,"hp":13.1,"pots":0,"m":95.84,"se":0.21,"n":6}},"30":{"farm":{"k":15,"t":31,"tse":3.9,"hp":7.1,"pots":-0.17,"dead":0,"m":-31.25,"se":3.95,"n":6},"boss":{"win":1,"t":30.8,"tse":4.6,"hp":13.8,"pots":0,"m":95.2,"se":0.55,"n":6}}},"swordsman|kite":{"14":{"farm":{"k":15,"t":55.4,"tse":6.6,"hp":33,"pots":-0.5,"dead":0,"m":-56.67,"se":6.67,"n":6},"boss":{"win":1,"t":34.3,"tse":2.8,"hp":24.8,"pots":0,"m":93.9,"se":0.34,"n":6}},"20":{"farm":{"k":15,"t":37.5,"tse":3,"hp":14.8,"pots":0,"dead":0,"m":-38.06,"se":3.07,"n":6},"boss":{"win":1,"t":29.5,"tse":0.8,"hp":12.4,"pots":0,"m":95.48,"se":0.14,"n":6}},"30":{"farm":{"k":15,"t":32.3,"tse":3.1,"hp":11.6,"pots":0,"dead":0,"m":-32.78,"se":3.06,"n":6},"boss":{"win":1,"t":50.9,"tse":1.4,"hp":17.8,"pots":0,"m":92.47,"se":0.17,"n":6}}},"swordsman|support":{"14":{"farm":{"k":15.2,"t":65.7,"tse":6,"hp":12.8,"pots":0,"dead":0,"m":-66.23,"se":5.88,"n":6},"boss":{"win":1,"t":38,"tse":2.3,"hp":22.8,"pots":0.17,"m":93.37,"se":0.87,"n":6}},"20":{"farm":{"k":15,"t":46,"tse":2,"hp":6.5,"pots":-0.33,"dead":0,"m":-46.26,"se":1.99,"n":6},"boss":{"win":1,"t":35.3,"tse":1.7,"hp":9,"pots":0,"m":95.04,"se":0.2,"n":6}},"30":{"farm":{"k":15,"t":32.8,"tse":2.2,"hp":11.9,"pots":0,"dead":0,"m":-33.23,"se":2.13,"n":6},"boss":{"win":1,"t":49.8,"tse":3,"hp":14.2,"pots":0,"m":92.89,"se":0.41,"n":6}}},"archer|aspd":{"14":{"farm":{"k":15,"t":70.8,"tse":8.4,"hp":2.5,"pots":0,"dead":0,"m":-70.9,"se":8.42,"n":6},"boss":{"win":0.83,"t":66.1,"tse":38.8,"hp":53.5,"pots":0.17,"m":72.07,"se":21.52,"n":6}},"20":{"farm":{"k":15,"t":38.1,"tse":1.6,"hp":0.9,"pots":0,"dead":0,"m":-38.09,"se":1.65,"n":6},"boss":{"win":1,"t":22.4,"tse":0.9,"hp":17,"pots":0,"m":95.95,"se":0.33,"n":6}},"30":{"farm":{"k":15,"t":38.5,"tse":4.9,"hp":0.3,"pots":-0.17,"dead":0,"m":-38.53,"se":4.94,"n":6},"boss":{"win":1,"t":34.1,"tse":1.5,"hp":31.1,"pots":0,"m":93.42,"se":0.15,"n":6}}},"archer|react":{"14":{"farm":{"k":15,"t":72.4,"tse":6.4,"hp":1.4,"pots":-0.33,"dead":0,"m":-72.47,"se":6.4,"n":6},"boss":{"win":1,"t":26.8,"tse":1.5,"hp":26.8,"pots":0,"m":94.65,"se":0.28,"n":6}},"20":{"farm":{"k":15,"t":42.9,"tse":3.2,"hp":0.7,"pots":-0.17,"dead":0,"m":-42.91,"se":3.22,"n":6},"boss":{"win":1,"t":24.3,"tse":1.5,"hp":12.8,"pots":0,"m":96.06,"se":0.2,"n":6}},"30":{"farm":{"k":15,"t":33.8,"tse":3.5,"hp":1.6,"pots":-0.33,"dead":0,"m":-33.81,"se":3.44,"n":6},"boss":{"win":1,"t":33.4,"tse":1.4,"hp":19.6,"pots":0,"m":94.43,"se":0.17,"n":6}}},"archer|aoe":{"14":{"farm":{"k":15,"t":68.9,"tse":7.2,"hp":1,"pots":0,"dead":0,"m":-68.94,"se":7.21,"n":6},"boss":{"win":1,"t":30.2,"tse":0.7,"hp":50.4,"pots":0.83,"m":91.1,"se":0.63,"n":6}},"20":{"farm":{"k":15,"t":47.6,"tse":6.3,"hp":3.4,"pots":-0.33,"dead":0,"m":-47.75,"se":6.38,"n":6},"boss":{"win":1,"t":25.3,"tse":0.9,"hp":14.9,"pots":0,"m":95.77,"se":0.25,"n":6}},"30":{"farm":{"k":15,"t":26.5,"tse":2.5,"hp":0,"pots":0,"dead":0,"m":-26.52,"se":2.47,"n":6},"boss":{"win":1,"t":49.2,"tse":2.5,"hp":26.6,"pots":0,"m":91.97,"se":0.37,"n":6}}},"archer|summon":{"14":{"farm":{"k":15,"t":75.3,"tse":7,"hp":1.9,"pots":0,"dead":0,"m":-75.36,"se":7,"n":6},"boss":{"win":1,"t":34.8,"tse":3.6,"hp":33.4,"pots":0.17,"m":92.91,"se":0.8,"n":6}},"20":{"farm":{"k":15,"t":44.6,"tse":2.5,"hp":0,"pots":-0.17,"dead":0,"m":-44.55,"se":2.51,"n":6},"boss":{"win":1,"t":26.7,"tse":0.8,"hp":15.7,"pots":0,"m":95.54,"se":0.14,"n":6}},"30":{"farm":{"k":15,"t":34.9,"tse":3.3,"hp":0.1,"pots":-0.17,"dead":0,"m":-34.87,"se":3.25,"n":6},"boss":{"win":1,"t":42.9,"tse":1.6,"hp":23.3,"pots":0,"m":92.99,"se":0.21,"n":6}}},"archer|farm":{"14":{"farm":{"k":15,"t":64.6,"tse":6.6,"hp":0.5,"pots":-0.33,"dead":0,"m":-64.59,"se":6.56,"n":6},"boss":{"win":1,"t":40.9,"tse":2.6,"hp":58.9,"pots":1,"m":88.87,"se":0.65,"n":6}},"20":{"farm":{"k":15,"t":40.9,"tse":2.6,"hp":0,"pots":-0.17,"dead":0,"m":-40.88,"se":2.59,"n":6},"boss":{"win":1,"t":27.1,"tse":1.3,"hp":22.1,"pots":0,"m":94.98,"se":0.22,"n":6}},"30":{"farm":{"k":15,"t":30.5,"tse":2.3,"hp":0.5,"pots":0,"dead":0,"m":-30.49,"se":2.34,"n":6},"boss":{"win":1,"t":34.1,"tse":2.7,"hp":29.8,"pots":0,"m":93.53,"se":0.23,"n":6}}},"mage|glass":{"14":{"farm":{"k":15,"t":65.4,"tse":3.9,"hp":10.8,"pots":-0.17,"dead":0,"m":-65.85,"se":3.92,"n":6},"boss":{"win":1,"t":34.4,"tse":1.1,"hp":73.8,"pots":1.67,"m":87.47,"se":0.68,"n":6}},"20":{"farm":{"k":15,"t":61.6,"tse":5,"hp":7,"pots":-0.17,"dead":0,"m":-61.86,"se":5.15,"n":6},"boss":{"win":1,"t":23.5,"tse":1.8,"hp":30.2,"pots":0.33,"m":94.26,"se":0.74,"n":6}},"30":{"farm":{"k":15.2,"t":38.2,"tse":4.8,"hp":2.7,"pots":0,"dead":0,"m":-38.32,"se":4.81,"n":6},"boss":{"win":1,"t":29.3,"tse":0.9,"hp":54.4,"pots":1,"m":90.63,"se":0.36,"n":6}}},"mage|ice":{"14":{"farm":{"k":15,"t":73,"tse":7.4,"hp":2.4,"pots":-0.33,"dead":0,"m":-73.04,"se":7.49,"n":6},"boss":{"win":1,"t":28.2,"tse":1.7,"hp":37.1,"pots":0.33,"m":93.14,"se":0.57,"n":6}},"20":{"farm":{"k":15,"t":48.4,"tse":2,"hp":0,"pots":0,"dead":0,"m":-48.45,"se":1.98,"n":6},"boss":{"win":1,"t":26.6,"tse":1.6,"hp":10.7,"pots":0,"m":95.95,"se":0.31,"n":6}},"30":{"farm":{"k":15,"t":35.8,"tse":2.7,"hp":1.3,"pots":-0.17,"dead":0,"m":-35.85,"se":2.73,"n":6},"boss":{"win":1,"t":50.4,"tse":3.5,"hp":26.3,"pots":0,"m":91.86,"se":0.45,"n":6}}},"mage|tank":{"14":{"farm":{"k":15.2,"t":78.8,"tse":5.4,"hp":0.1,"pots":-0.17,"dead":0,"m":-78.82,"se":5.38,"n":6},"boss":{"win":1,"t":47,"tse":2.6,"hp":28.1,"pots":0.17,"m":91.86,"se":0.56,"n":6}},"20":{"farm":{"k":15,"t":55.9,"tse":3,"hp":0.7,"pots":-0.33,"dead":0,"m":-55.98,"se":2.99,"n":6},"boss":{"win":1,"t":37.6,"tse":1.7,"hp":13.8,"pots":0,"m":94.38,"se":0.25,"n":6}},"30":{"farm":{"k":15,"t":47.5,"tse":4.6,"hp":0,"pots":0,"dead":0,"m":-47.55,"se":4.61,"n":6},"boss":{"win":1,"t":83.3,"tse":1.8,"hp":26.1,"pots":0,"m":87.91,"se":0.34,"n":6}}},"mage|cc":{"14":{"farm":{"k":15,"t":68.4,"tse":6.1,"hp":4.9,"pots":0,"dead":0,"m":-68.58,"se":6.1,"n":6},"boss":{"win":1,"t":37.6,"tse":3.4,"hp":37.8,"pots":0.33,"m":91.96,"se":0.69,"n":6}},"20":{"farm":{"k":15,"t":56.3,"tse":3.6,"hp":0.7,"pots":0,"dead":0,"m":-56.29,"se":3.61,"n":6},"boss":{"win":1,"t":31.7,"tse":1.3,"hp":10.1,"pots":0,"m":95.39,"se":0.26,"n":6}},"30":{"farm":{"k":15.2,"t":55.3,"tse":2.4,"hp":0.3,"pots":0,"dead":0,"m":-55.28,"se":2.44,"n":6},"boss":{"win":1,"t":65.7,"tse":1.7,"hp":32.1,"pots":0.17,"m":89.3,"se":1.22,"n":6}}},"mage|farm":{"14":{"farm":{"k":15.2,"t":62.7,"tse":6.6,"hp":1.8,"pots":-0.5,"dead":0,"m":-62.75,"se":6.63,"n":6},"boss":{"win":0.83,"t":36.7,"tse":1.5,"hp":71,"pots":0.83,"m":72,"se":18,"n":6}},"20":{"farm":{"k":15,"t":57,"tse":5.4,"hp":0,"pots":0,"dead":0,"m":-56.98,"se":5.42,"n":6},"boss":{"win":1,"t":22.1,"tse":1.3,"hp":15.1,"pots":0,"m":96.15,"se":0.3,"n":6}},"30":{"farm":{"k":15,"t":30.7,"tse":3.6,"hp":0.1,"pots":0,"dead":0,"m":-30.74,"se":3.56,"n":6},"boss":{"win":1,"t":38.3,"tse":2.4,"hp":27.3,"pots":0,"m":93.23,"se":0.36,"n":6}}}}};
/* ===== BENCH-END ===== */
})();
