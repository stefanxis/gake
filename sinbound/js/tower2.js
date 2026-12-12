/* SINBOUND endless tower v2 (roadmap A2). The Endless Tower already existed in dungeons.js (ever stronger floors, boss every 5th floor, boon shrine, records).
   This adds: floor traits (swarm / brutal / swift / elite squad / glass / hoard) from floor 3, Tower Marks + an exclusive exchange in the tower NPC panel,
   and a hall of fame that ranks you against simulated BOT records. Everything local. Wraps SB.Dungeons.H.tower (spawn / hud / reward) and the tower NPC panel. */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.Dungeons || !SB.Dungeons.H || !SB.Dungeons.H.tower || !SB.UI || !SB.Bots) return;
const Dg = SB.Dungeons, H = Dg.H.tower, D = SB.DATA, G = SB.G, U = SB.U, UI = SB.UI, Game = SB.Game, C = SB.Combat;
const Bots = SB.Bots, T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc, pick = a => a[Math.floor(Math.random() * a.length)];
const MODS = ['swarm', 'brutal', 'swift', 'squad', 'glass', 'hoard'];
const W = () => { const c = G.c; if (!c) return null; c.tw2 = (c.tw2 && typeof c.tw2 === 'object') ? c.tw2 : { marks: 0, mods: 0 }; c.tw2.marks = +c.tw2.marks || 0; return c.tw2; };

/* ---------- floor traits ---------- */
const _spawn = H.spawn;
H.spawn = function (run, spec, m) {
  const r = _spawn.apply(this, arguments); run.modName = null;
  try {
    if (spec.k !== 'fight' || !spec.floor || spec.floor < 3) return r;
    const mod = MODS[Math.floor(Math.random() * MODS.length)]; run.modName = mod; run.tw = run.tw || { fl: 0, hoard: 0, mods: 0 };
    const foes = G.ents.filter(e => e.dg && !e.dead && e.kind === 'enemy');
    const scale = (e, hp, atk, spd) => { if (hp !== 1) { e.maxHp = Math.round(e.maxHp * hp); e.hp = e.maxHp; e.st.maxHp = e.maxHp; } if (atk !== 1) { e.st.P *= atk; e.st.M *= atk; } if (spd !== 1) e.spd *= spd; };
    const clone = (src, o) => { try { const e = Game.makeEnemy(src.id0, src.lv + (o.dl || 0), src.x + (Math.random() - 0.5) * 30, src.y + (Math.random() - 0.5) * 30, { diff: run.diff, elite: o.elite || null, hpMul: (run.hpMul || 1) * (o.hp || 1) }); e.st.P *= (run.atkMul || 1) * (o.atk || 1); e.st.M = e.st.P; e.ai.state = 'chase'; e.ai.alert = true; e.dg = true; G.ents.push(e); return e; } catch (er) { return null; } };
    if (mod === 'swarm') { const n = Math.ceil(foes.length * 0.5); for (let i = 0; i < n; i++) clone(foes[i % foes.length], { hp: 0.8 }); for (const e of foes) scale(e, 0.8, 1, 1); }
    else if (mod === 'brutal') for (const e of foes) scale(e, 1.25, 1.35, 1);
    else if (mod === 'swift') for (const e of foes) scale(e, 1, 1, 1.3);
    else if (mod === 'squad') { const ks = Object.keys(D.ELITE_MODS); for (let i = 0; i < 3 && foes.length; i++) clone(foes[i % foes.length], { elite: [pick(ks)], dl: 1 }); }
    else if (mod === 'glass') for (const e of foes) scale(e, 0.55, 1.4, 1);
    else if (mod === 'hoard') run.tw.hoard++;
    run.tw.mods++; UI.toast(T('tw_m_' + mod), '#ffd23f');
  } catch (e) { console.error('[tower2:spawn]', e); }
  return r;
};
const _hud = H.hud;
H.hud = function (run) { const a = _hud.apply(this, arguments); try { if (run.modName) { const nm = T('tw_m_' + run.modName).split(' — ')[0]; a.push(`${T('tw_h_mod')}: <b>${E(nm)}</b>`); } } catch (e) { } return a; };

/* ---------- Tower Marks ---------- */
const _rew = H.reward;
H.reward = function (run, win) {
  const r = _rew.apply(this, arguments);
  try {
    const w = W(); if (w && !run._marks) {
      const n = Math.max(0, run.floorsDone - run.startFloor + 1), boss = Math.floor(run.floorsDone / 5) - Math.floor((run.startFloor - 1) / 5), hoard = run.tw ? run.tw.hoard : 0;
      const m = Math.round((n * (1 + run.diff * 0.5) + boss * 5) * (1 + 0.15 * hoard) * (win ? 1.2 : 1)); run._marks = m; w.marks += m; w.mods += run.tw ? run.tw.mods : 0;
      if (hoard) r.gold = Math.round((r.gold || 0) * (1 + 0.1 * hoard));
    }
  } catch (e) { console.error('[tower2:reward]', e); }
  return r;
};
{ const _res = UI.panels.dgresult; UI.panels.dgresult = function () { const o = _res.apply(this, arguments); try { const run = G.run; if (run && run.mode === 'tower' && run._marks != null) { const add = `<div class="quest" style="margin-top:.3em"><b style="color:#9fd0ff">${E(T('tw_earned', { n: run._marks }))}</b>${run.tw && run.tw.mods ? ` <span class="dim">· ${E(T('tw_cleared_mods', { n: run.tw.mods }))}</span>` : ''}</div>`; const i = o.html.indexOf('<div class="dim sm">'); o.html = i > 0 ? o.html.slice(0, i) + add + o.html.slice(i) : o.html + add; } } catch (e) { } return o; }; }

/* ---------- hall of fame (BOT records are simulated, derived from their level / gear / dungeon count) ---------- */
function botFloor(r) { let h = 2166136261; const s = r.id; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); const j = ((h >>> 0) % 1000) / 1000; return Math.max(2, Math.round(r.lv / (D.MAX_LV || 250) * 55 + (r.stats ? r.stats.dun : 0) * 0.08 + r.gear * 0.18 + j * 7)); }
function hall(diff) {
  const c = G.c, mine = ((c.dg && c.dg.rec && c.dg.rec.tower && c.dg.rec.tower.best) || {})[diff + 'floor'] || 0;
  const list = Bots.roster.filter(r => !r.extra || true).map(r => ({ n: Bots.label(r), f: Math.round(botFloor(r) * (1 + diff * 0.25)), bot: 1 })); list.push({ n: c.name, f: mine, bot: 0 });
  list.sort((a, b) => b.f - a.f); return list;
}
const _pan = UI.panels.npc_dgtower;
UI.panels.npc_dgtower = function () {
  const o = _pan.apply(this, arguments);
  try {
    const w = W(), c = G.c; let h = `<h4>${E(T('tw_shop'))} <span style="color:#9fd0ff">· ${E(T('tw_marks'))}: <b>${w.marks}</b></span></h4><div class="btns" style="flex-wrap:wrap"><button class="b sm" data-a="tw_shop" data-k="cache">${E(T('tw_cache', { n: 50 }))}</button><button class="b sm" data-a="tw_shop" data-k="relic">${E(T('tw_relic', { n: 120 }))}</button></div>`;
    const diff = (UI.st.dg && UI.st.dg.diff) || 0, L = hall(diff), me = L.findIndex(x => !x.bot);
    h += `<h4>${E(T('tw_hall'))}</h4><div style="font-size:.9em">`;
    const show = L.slice(0, 8); if (me >= 8) show.push(L[me]);
    show.forEach((x, i) => { const rank = x.bot ? L.indexOf(x) + 1 : me + 1; h += `<div style="display:flex;gap:.6em;${x.bot ? '' : 'color:#ffd23f;font-weight:bold'}"><span style="width:2.2em">#${rank}</span><span style="flex:1">${x.bot ? SB.Bots.markHtml() + ' ' : ''}${E(x.n)}</span><span>${E(T('tw_floor'))} ${x.f}</span></div>`; });
    h += '</div>'; const k = o.html.indexOf('data-a="dg_enter"'); const e2 = k > 0 ? o.html.indexOf('</div>', k) : -1; if (e2 > 0) o.html = o.html.slice(0, e2 + 6) + h + o.html.slice(e2 + 6); else o.html += h;
  } catch (e) { console.error('[tower2:panel]', e); } return o;
};
UI.acts.tw_shop = function (d) {
  const w = W(), c = G.c, cost = d.k === 'cache' ? 50 : 120; if (!w) return; if (w.marks < cost) { UI.toast(T('tw_no'), '#f88'); return; }
  let it = d.k === 'cache' ? SB.genItem(c.lv, { min: 5, bonus: 1.2 }) : (SB.rollUnique ? SB.rollUnique(c.lv, 1) : null); if (!it) it = SB.genItem(c.lv, { min: 6, bonus: 1.8 });
  if (!SB.addItem(c, it)) { UI.toast(T('inv_full'), '#f88'); return; }
  w.marks -= cost; UI.toast(T('tw_got', { n: SB.itemName(it) }), SB.rarCol(it)); UI.render();
};
Dg.towerMarks = () => (W() || {}).marks || 0;
})();
