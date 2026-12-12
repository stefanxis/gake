/* SINBOUND awakening 2 (system 13, roadmap B1): 6 classes x 3 paths = 18 awakenings. A trial dungeon boss unlocks a path;
   a path gives permanent stats, a world-drawn aura / wings, and an Awakening skill on key Z (45 s cooldown). Local, drawn by code. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, C = SB.Combat, UI = SB.UI, Game = SB.Game, T = (k, v) => SB.t(k, v), N = SB.n;
if (!C || !UI || !Game) return;
const L = (en, th) => ({ en, th }), E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const Ak = SB.Awaken = {}, CD = 45;
const TRIAL = { A: 'wrath_titan', B: 'sloth_wyrm', C: 'lust_siren' };
const ELE = { swordsman: ['fire', '#ff7a3a'], archer: ['lightning', '#ffe14a'], mage: ['ice', '#8ad0ff'], priest: ['light', '#fff2a0'], assassin: ['dark', '#b58cff'], monk: ['phys', '#ffb870'] };
const NM = {
  swordsman: [L('Berserker Ascendant', 'เบอร์เซิร์กเหนือมนุษย์'), L('Iron Colossus', 'ยักษ์เหล็ก'), L('Phantom Blade', 'ดาบผี')],
  archer: [L('Hawkeye Sovereign', 'ราชันตาเหยี่ยว'), L('Thornwarden', 'ผู้พิทักษ์หนาม'), L('Windwalker', 'ผู้ย่างลม')],
  mage: [L('Archmage of Ruin', 'อาร์คเมจแห่งความพินาศ'), L('Rune Sentinel', 'ผู้เฝ้ารูน'), L('Chronomancer', 'จอมเวทกาลเวลา')],
  priest: [L('Judicator', 'ผู้พิพากษา'), L('Aegis Saint', 'นักบุญอีจิส'), L('Lightbringer', 'ผู้นำแสง')],
  assassin: [L('Shadow Executioner', 'เพชฌฆาตเงา'), L('Veil Dancer', 'นักเต้นม่านหมอก'), L('Nightstalker', 'ผู้ตามรอยราตรี')],
  monk: [L('Dragon Fist', 'กำปั้นมังกร'), L('Mountain Sage', 'ปราชญ์ขุนเขา'), L('Wind Pilgrim', 'ผู้แสวงบุญสายลม')]
};
const SEC = { swordsman: ['str', 'leech'], archer: ['dex', 'aspd'], mage: ['int', 'maxMp'], priest: ['wis', 'maxHp'], assassin: ['dex', 'dodge'], monk: ['str', 'move'] };
D.AWK2 = {};
for (const cls in NM) { D.AWK2[cls] = {}; ['A', 'B', 'C'].forEach((k, i) => { const s = SEC[cls]; D.AWK2[cls][k] = { name: NM[cls][i], kind: k, ele: ELE[cls][0], col: ELE[cls][1],
  stats: k === 'A' ? { allDmg: 10, crit: 4, critDmg: 20, [s[0]]: 8 } : k === 'B' ? { def: 40, mdef: 40, maxHp: 300, leech: 1, [s[1]]: s[1] === 'maxHp' ? 150 : 6 } : { cdr: 10, aspd: 10, move: 8, maxMp: 80, [s[0]]: 8 } }; }); }
const S = () => { const c = SB.G && SB.G.c; if (!c) return null; const s = c.awk2 = c.awk2 || {}; return s; };
const cur = () => { const s = S(); return s && s.path && D.AWK2[SB.G.c.cls] && D.AWK2[SB.G.c.cls][s.path] || null; };
Ak.cur = cur;
/* ---- permanent stats ---- */
const _cs = SB.calcStats;
SB.calcStats = function (c, extra) { const s = c && c.awk2, a = s && s.path && D.AWK2[c.cls] && D.AWK2[c.cls][s.path]; if (a) { const ex = Object.assign({}, extra || {}), m = 1 + c.lv / 250; for (const k in a.stats) ex[k] = (ex[k] || 0) + a.stats[k] * m; extra = ex; } return _cs.call(this, c, extra); };
/* ---- trial ---- */
SB.Combat.killEnemy = (function (k0) { return function (e) { const r = k0.apply(this, arguments); try { const s = S(); if (s && s.trial && e && e.kind === 'boss' && e.bid === TRIAL[s.trial]) { s.path = s.trial; s.trial = null; s.cd = 0; Game.recalc(); const a = cur(); if (a) { UI.toast(T('ak_done', { n: N(a.name) }), a.col); C.text(SB.G.p.x, SB.G.p.y - 24, N(a.name), a.col, true); C.fxRing(SB.G.p.x, SB.G.p.y, 60, a.col, 0.8); C.burst(SB.G.p.x, SB.G.p.y, a.col, 30, 120); } } } catch (er) { console.error(er); } return r; }; })(SB.Combat.killEnemy);
/* ---- the skill ---- */
Ak.cast = function () {
  const G = SB.G, p = G.p, c = G.c, s = S(), a = cur(); if (!a || !p || p.dead || (s.cd || 0) > 0) return false;
  const z = D.ZONES[G.map.id]; if (!z || z.kind === 'town' || (G.run && G.run.pvp)) return false;
  s.cd = CD; const P = SB.Awaken;
  if (a.kind === 'A') { const mul = 5 + c.lv / 40; C.fxRing(p.x, p.y, 70, a.col, 0.6); C.fxRing(p.x, p.y, 40, '#fff', 0.35); C.burst(p.x, p.y, a.col, 40, 160); C.shake(5); C.aoe(p, p.x, p.y, 70, { mul, ele: a.ele, mag: ['mage', 'priest'].includes(c.cls), noCrit: false, awk: 1, stun: 0.4 }); }
  else if (a.kind === 'B') { p.barrier = (p.barrier || 0) + p.maxHp * 0.35; c.buffs = c.buffs.filter(b => b.id !== 'awk_b'); c.buffs.push({ id: 'awk_b', stats: { def: 60, mdef: 60 }, left: 8 }); Game.recalc(); C.fxRing(p.x, p.y, 54, a.col, 0.7); C.burst(p.x, p.y, a.col, 28, 120); C.shake(3); C.aoe(p, p.x, p.y, 54, { mul: 2 + c.lv / 80, ele: a.ele, mag: ['mage', 'priest'].includes(c.cls), awk: 1, stun: 0.9 }); }
  else { c.buffs = c.buffs.filter(b => b.id !== 'awk_c'); c.buffs.push({ id: 'awk_c', stats: { aspd: 35, cdr: 20, move: 15 }, left: 10 }); Game.recalc(); p.mp = Math.min(p.st.maxMp, p.mp + p.st.maxMp * 0.5); C.fxRing(p.x, p.y, 36, a.col, 0.6); C.burst(p.x, p.y, a.col, 30, 150); }
  s.glow = 1.2; C.text(p.x, p.y - 26, T('ak_cast', { n: N(a.name) }), a.col, true); return true;
};
SB.tickHooks = SB.tickHooks || [];
SB.tickHooks.push(function (dt) { const s = S(); if (!s) return; if (s.cd > 0) { const was = s.cd; s.cd = Math.max(0, s.cd - dt); if (was > 0 && s.cd === 0 && cur()) UI.toast(T('ak_ready'), cur().col); } if (s.glow > 0) s.glow -= dt; updateHud(); });
/* ---- aura / wings drawn by code ---- */
SB.worldDraw = SB.worldDraw || [];
SB.worldDraw.push(function (ctx, t) {
  const a = cur(), p = SB.G.p; if (!a || !p || p.dead) return; const s = S(), g = Math.max(0, s.glow || 0), x = Math.round(p.x), y = Math.round(p.y);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.22 + 0.07 * Math.sin(t * 3) + g * 0.3; ctx.fillStyle = a.col; ctx.beginPath(); ctx.ellipse(x, y + 2, 13 + g * 6, 5 + g * 2, 0, 0, 6.283); ctx.fill();
  ctx.globalAlpha = 0.5 + g * 0.4;
  for (let i = 0; i < 8; i++) { const an = t * 1.6 + i * 0.785, r = 11 + (i % 2) * 3; ctx.fillStyle = i % 2 ? '#fff' : a.col; ctx.fillRect(Math.round(x + Math.cos(an) * r), Math.round(y + 2 + Math.sin(an) * r * 0.4 - ((t * 14 + i * 5) % 14)), 1, 2); }
  const fl = Math.sin(t * 4) * 2;   /* wings: two additive feathers behind the shoulders */
  ctx.globalAlpha = 0.35 + g * 0.3; ctx.fillStyle = a.col;
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + sd * 3, y - 10); ctx.lineTo(x + sd * (15 + fl), y - 17 - fl); ctx.lineTo(x + sd * (11 + fl), y - 8); ctx.lineTo(x + sd * 3, y - 6); ctx.closePath(); ctx.fill(); }
  ctx.restore();
});
/* ---- HUD pill ---- */
function updateHud() {
  let el = document.getElementById('awkult'); const a = cur(), s = S();
  if (!a) { if (el) el.style.display = 'none'; return; }
  if (!el) { el = document.createElement('div'); el.id = 'awkult'; el.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);padding:2px 10px;border-radius:10px;font:bold 11px monospace;background:#000b;border:1px solid #888;color:#fff;pointer-events:none;z-index:5;display:none'; document.body.appendChild(el); }
  const z = SB.G.state === 'play' && !UI.modal; el.style.display = z ? 'block' : 'none'; const txt = s.cd > 0 ? 'Z · ' + Math.ceil(s.cd) + 's' : 'Z · ' + T('ak_ult'); el.style.borderColor = a.col; el.style.color = s.cd > 0 ? '#aaa' : a.col; if (el._t !== txt) { el._t = txt; el.textContent = txt; }
}
SB.DEFAULT_KEYS.awk = 'KeyZ'; if (SB.settings && SB.settings.keys && !SB.settings.keys.awk) SB.settings.keys.awk = 'KeyZ'; SB.STR.k_awk = SB.STR.k_awk || ['Awakening skill', 'สกิลตื่นรู้'];
{ const _hk = UI.hotkeys; UI.hotkeys = function () { try { const G = SB.G; if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && !UI.modal && SB.keyPressed('awk') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) Ak.cast(); } catch (e) { console.error(e); } return _hk.apply(this, arguments); }; }
/* ---- panel (replaces the old NPC panel, keeps the legacy awakening) ---- */
const old = UI.panels.npc_awaken;
UI.panels.npc_awaken = function () {
  const c = SB.G.c, s = S(), o = old ? old.apply(this, arguments) : { title: T('ak_title'), html: '' }, A = D.AWK2[c.cls]; if (!A) return o;
  let h = '<div class="dim" style="margin-bottom:.4em">' + E(T('ak_h')) + '</div>';
  if (c.lv < D.OLD_CAP) h += '<div class="bad">' + E(T('ak_need30')) + '</div>';
  const a0 = cur(); if (a0) h += '<div class="good">' + E(T('ak_cur', { n: N(a0.name) })) + '</div>';
  for (const k of ['A', 'B', 'C']) {
    const a = A[k], bn = N(D.BOSSES[TRIAL[k]].name), on = s.path === k, tr = s.trial === k;
    h += '<div class="shopitem" style="border-left:3px solid ' + a.col + ';padding-left:.5em;margin:.3em 0"><b style="color:' + a.col + '">' + E(N(a.name)) + '</b> <span class="dim">· ' + E(T('ak_p' + k)) + '</span><br><span class="dim">' + E(T('ak_stats')) + ': ' + Object.keys(a.stats).map(x => E(N(D.STATLBL[x] || { en: x, th: x })) + ' +' + a.stats[x]).join(', ') + '</span><br><span class="dim">' + E(k === 'A' ? T('ak_uA', { n: Math.round(5 + c.lv / 40) }) : T('ak_u' + k)) + '</span><br>' +
      (on ? '<span class="good">✓</span>' : tr ? '<span class="dim">' + E(T('ak_trialon', { b: bn })) + '</span>' : c.lv >= D.OLD_CAP ? '<span class="dim">' + E(T('ak_req', { b: bn })) + '</span> <button class="b sm act" data-a="ak_trial" data-k="' + k + '">' + E(T('ak_begin')) + '</button>' : '') + '</div>';
  }
  return { title: o.title, html: o.html + '<h4>' + E(T('ak_title')) + '</h4>' + h + '<div class="dim" style="font-size:.85em;margin-top:.4em">' + E(T('ak_note')) + '</div>' };
};
UI.acts.ak_trial = d => { const c = SB.G.c, s = S(), k = d.k; if (c.lv < D.OLD_CAP) return; if (s.path && s.path !== k) { if (c.gold < 5000) { UI.toast(T('no_gold') || 'Not enough gold', '#f88'); return; } c.gold -= 5000; }
  s.trial = k; UI.close(); try { Game.enterZone('dungeon', { diff: 0, boss: TRIAL[k] }); } catch (e) { console.error(e); } };
})();
