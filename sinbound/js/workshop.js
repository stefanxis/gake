/* SINBOUND workshop (system 12, roadmap R7): gives the six special materials a use, adds targeted forging from the tier material lines,
   and a Rebase service so old gear (including uniques) never becomes dead weight. Key O. Everything is local. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, UI = SB.UI, Game = SB.Game, T = (k, v) => SB.t(k, v), N = SB.n;
if (!UI || !Game || !D.MATS) return;
const E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), A = UI.acts, W = SB.Workshop = {};
const SLOTS = ['weapon:sword', 'weapon:axe', 'weapon:spear', 'weapon:bow', 'weapon:staff', 'weapon:mace', 'weapon:katar', 'weapon:dagger', 'weapon:fist', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory'];
const tier = c => D.tierOfLv ? D.tierOfLv(c.lv) : 0;
const C0 = () => SB.G && SB.G.c, st = () => UI.st.ws = UI.st.ws || { tab: 'craft', slot: SLOTS[0], leaf: false, sel: null };
const mn = id => D.MATS[id] ? N(D.MATS[id]) : id, have = id => SB.countOf(C0(), 'mat', id);
const need = (m, g) => { const c = C0(); if (c.gold < g) return false; for (const k in m) if (have(k) < m[k]) return false; return true; };
const take = (m, g) => { const c = C0(); c.gold -= g; for (const k in m) SB.takeOf(c, 'mat', k, m[k]); };
const mtxt = m => Object.keys(m).map(k => UI.IC('mat:' + k, 's') + ' ' + E(mn(k)) + ' ' + have(k) + '/' + m[k]).join(' · ');
const okc = (m, g) => need(m, g) ? '' : ' style="opacity:.55"';
const gearList = () => { const c = C0(), out = []; for (const k in c.equip) if (c.equip[k]) out.push([c.equip[k], true]); for (const x of c.inv) if (x && x.kind === 'gear') out.push([x, false]); return out; };
const find = uid => { for (const [it] of gearList()) if (it.uid === uid) return it; return null; };
const maxSock = it => { const m = it.rar <= 2 ? 1 : it.rar === 3 ? 2 : 3; return (it.slot === 'accessory' || it.slot === 'accessory2') ? Math.min(2, m) : m; };

W.craftCost = function (c, slot) { const t = tier(c), wp = slot.startsWith('weapon'); return { m: wp ? { ['ore_' + t]: 8, ['rune_' + t]: 4, ['relic_' + t]: 2 } : { ['ore_' + t]: 5, ['pelt_' + t]: 4, ['rune_' + t]: 3 }, g: 300 + c.lv * 60 }; };
W.rebaseCost = function (c, it) { const t = tier(c), d = Math.max(0, c.lv + 2 - it.ilvl); return { m: { ['ore_' + t]: 2 + Math.floor(d / 12), ['rune_' + t]: 2 + Math.floor(d / 8) }, g: Math.round(it.ilvl * 40 + d * 60) }; };
W.rebase = function (c, it) {
  const nl = c.lv + 2, old = it.ilvl; if (nl <= old) return false;
  if (it.uniq && D.UNIQUES[it.uniq]) { const u = D.UNIQUES[it.uniq]; for (const a of it.aff) { const k = a.stat; if (u.stats[k]) a.val = Math.round((u.stats[k][0] + u.stats[k][1] * nl) * 10) / 10; } }
  else { const f = (nl + 20) / (old + 20); for (const a of it.aff) a.val = Math.round(a.val * f * 10) / 10; }
  it.ilvl = nl; return true;
};
UI.panels.workshop = function () {
  const c = C0(), s = st(); if (!c) return { title: T('ws_title'), html: '' }; const t = tier(c);
  let h = '<div style="padding:.2em .1em"><div class="bar">' + ['craft', 'brew', 'tune', 'rebase'].map(x => '<button class="b sm ' + (s.tab === x ? 'act' : '') + '" data-a="ws_tab" data-t="' + x + '">' + E(T('ws_t_' + x)) + '</button>').join('') + '<span class="dim" style="margin-left:auto">' + c.gold + 'g</span></div>';
  if (s.tab === 'craft') {
    h += '<p class="dim">' + E(T('ws_craft_h', { n: c.lv + 2 })) + '</p><div style="display:flex;flex-wrap:wrap;gap:.3em">' + SLOTS.map(x => '<button class="b sm ' + (s.slot === x ? 'act' : '') + '" data-a="ws_slot" data-s="' + x + '">' + E(T('ws_s_' + x.replace(':', '_'))) + '</button>').join('') + '</div>';
    const co = W.craftCost(c, s.slot), m = Object.assign({}, co.m); if (s.leaf) m.goldleaf = 1;
    h += '<div class="sm" style="margin-top:.5em">' + UI.IC('mat:goldleaf', 's') + ' <button class="b sm" data-a="ws_leaf">' + (s.leaf ? '☑ ' : '☐ ') + E(T('ws_catal')) + ' (' + have('goldleaf') + ')</button></div>';
    h += '<div class="sm" style="margin:.4em 0">' + mtxt(m) + '</div><button class="b act"' + okc(m, co.g) + ' data-a="ws_make">' + E(T('ws_make', { m: '', g: co.g })) + '</button>';
  } else if (s.tab === 'brew') {
    const wd = c.ward || 0, rows = [
      ['ws_oil', { whet: 1, ['ore_' + t]: 2 }, 400, 'ws_oil'], ['ws_charm', { goldleaf: 1, ['dust_' + t]: 2 }, 400, 'ws_charm'], ['ws_ward', { blessed: 1, ['rune_' + t]: 2 }, 300, 'ws_ward']];
    h += '<p class="dim">' + E(T('ws_brew_h')) + '</p>';
    for (const [k, m, g, a] of rows) h += '<div class="card" style="padding:.4em .6em;margin:.3em 0;border:1px solid #5a4a30;border-radius:6px"><b>' + E(T(k, { n: wd })) + '</b><div class="sm">' + mtxt(m) + ' · ' + g + 'g</div><button class="b sm act"' + okc(m, g) + ' data-a="ws_brew" data-k="' + a + '">OK</button></div>';
  } else {
    const gl = gearList(), it = s.sel && find(s.sel);
    h += '<div style="display:flex;flex-wrap:wrap;gap:.3em;max-height:8em;overflow:auto;margin:.4em 0">';
    if (!gl.length) h += '<span class="dim">' + E(T('ws_none')) + '</span>';
    for (const [x, eq] of gl) h += '<div data-a="ws_sel" data-u="' + x.uid + '" title="' + E(SB.itemName(x)) + (eq ? ' (' + E(T('ws_eq')) + ')' : '') + '" style="cursor:pointer;padding:2px;border-radius:5px;border:1px solid ' + (s.sel === x.uid ? '#ffd23f' : SB.rarCol(x) + '77') + ';' + (eq ? 'background:#ffffff14' : '') + '">' + UI.IC(UI.itemKey(x), 's') + '</div>';
    h += '</div>';
    if (!it) h += '<div class="dim">' + E(T('ws_pick')) + '</div>';
    else {
      h += '<div class="tipbox">' + UI.tip(it) + '</div>';
      if (s.tab === 'tune') {
        const so = Array.isArray(it.sockets) ? it.sockets.length : 0, mx = maxSock(it), g = 600 + it.ilvl * 15, ms = { socketkit: 1 };
        h += '<div class="sm" style="margin-top:.4em">' + mtxt(ms) + '</div><button class="b sm act"' + okc(ms, g) + ' data-a="ws_sock">' + E(T('ws_sock', { g, a: so, b: mx })) + '</button>';
        const pg = 200 + it.ilvl * 8, pm = { rerollink: 1 };
        h += '<div class="sm" style="margin-top:.5em">' + mtxt(pm) + '</div>';
        it.aff.forEach((a, i) => { const n = (it.pol && it.pol[i]) || 0; h += '<div style="display:flex;gap:.5em;align-items:center;margin:.1em 0"><button class="b sm"' + (n >= 3 ? ' disabled' : okc(pm, pg)) + ' data-a="ws_pol" data-i="' + i + '">' + E(n >= 3 ? T('ws_polmax') : T('ws_pol', { s: N(D.STATLBL[a.stat] || { en: a.stat, th: a.stat }), v: Math.round(a.val * 10) / 10, g: pg, a: n })) + '</button></div>'; });
      } else {
        const co = W.rebaseCost(c, it);
        if (it.ilvl >= c.lv + 2) h += '<div class="dim" style="margin-top:.4em">' + E(T('ws_rbno')) + '</div>';
        else h += '<p class="dim">' + E(T('ws_rb_h')) + '</p><div class="sm">' + mtxt(co.m) + '</div><button class="b act"' + okc(co.m, co.g) + ' data-a="ws_rebase">' + E(T('ws_rb', { a: it.ilvl, b: c.lv + 2, m: '', g: co.g })) + '</button>';
      }
    }
    if (s.tab === 'tune') { const vm = { voidthread: 3, ['relic_' + t]: 3 }, vg = 2000 + c.lv * 80; h += '<h4>' + E(T('ws_void', { g: vg })) + '</h4><div class="sm">' + mtxt(vm) + '</div><button class="b sm act"' + okc(vm, vg) + ' data-a="ws_void">OK</button>'; }
  }
  return { title: T('ws_title'), html: h + '<div class="dim" style="margin-top:.6em;font-size:.85em">' + E(T('ws_note')) + '</div></div>' };
};
A.ws_tab = d => { st().tab = d.t; UI.render(); }; A.ws_slot = d => { st().slot = d.s; UI.render(); }; A.ws_leaf = () => { st().leaf = !st().leaf; UI.render(); }; A.ws_sel = d => { st().sel = d.u; UI.render(); };
A.ws_make = () => {
  const c = C0(), s = st(), co = W.craftCost(c, s.slot), m = Object.assign({}, co.m); if (s.leaf) m.goldleaf = 1;
  if (!need(m, co.g)) { UI.toast(T('ws_need'), '#f88'); return; }
  const [sl, wt] = s.slot.split(':'), o = { min: s.leaf ? 5 : 4, bonus: 1, slot: sl }; if (wt) o.wtype = wt; if (!s.leaf) o.rar = 4; else o.rar = 5;
  const it = SB.genItem(c.lv + 2, o); if (!SB.addItem(c, it)) { UI.toast(T('inv_full'), '#f88'); return; }
  take(m, co.g); UI.toast(T('ws_made', { n: SB.itemName(it) }), SB.rarCol(it)); UI.render();
};
A.ws_brew = d => {
  const c = C0(), t = tier(c), k = d.k;
  const def = { ws_oil: [{ whet: 1, ['ore_' + t]: 2 }, 400], ws_charm: [{ goldleaf: 1, ['dust_' + t]: 2 }, 400], ws_ward: [{ blessed: 1, ['rune_' + t]: 2 }, 300] }[k]; if (!def) return;
  if (!need(def[0], def[1])) { UI.toast(T('ws_need'), '#f88'); return; }
  if (k === 'ws_ward' && (c.ward || 0) >= 5) { UI.toast(T('ws_wardfull'), '#f88'); return; }
  take(def[0], def[1]);
  if (k === 'ws_oil') { c.buffs = c.buffs.filter(b => b.id !== 'ws_oil'); c.buffs.push({ id: 'ws_oil', stats: { allDmg: 12 }, left: 900 }); }
  else if (k === 'ws_charm') { c.buffs = c.buffs.filter(b => b.id !== 'ws_charm'); c.buffs.push({ id: 'ws_charm', stats: { gold: 30, drop: 12 }, left: 1200 }); }
  else c.ward = (c.ward || 0) + 1;
  Game.recalc(); UI.toast(T('ws_brewed', { n: T(k, { n: c.ward || 0 }).split(' — ')[0] }), '#9fe'); UI.render();
};
A.ws_sock = () => {
  const c = C0(), it = find(st().sel); if (!it) return; const so = Array.isArray(it.sockets) ? it.sockets.length : 0, g = 600 + it.ilvl * 15, m = { socketkit: 1 };
  if (so >= maxSock(it)) { UI.toast(T('ws_sockmax'), '#f88'); return; } if (!need(m, g)) { UI.toast(T('ws_need'), '#f88'); return; }
  take(m, g); if (!Array.isArray(it.sockets)) it.sockets = []; it.sockets.push(null); Game.recalc(); UI.toast(T('ws_sockdone'), '#9fe'); UI.render();
};
A.ws_pol = d => {
  const c = C0(), it = find(st().sel); if (!it) return; const i = +d.i, a = it.aff[i], g = 200 + it.ilvl * 8, m = { rerollink: 1 }; if (!a) return;
  it.pol = it.pol || {}; if ((it.pol[i] || 0) >= 3) return; if (!need(m, g)) { UI.toast(T('ws_need'), '#f88'); return; }
  take(m, g); it.pol[i] = (it.pol[i] || 0) + 1; a.val = Math.round(a.val * (1.02 + Math.random() * 0.06) * 10) / 10;
  Game.recalc(); UI.toast(T('ws_poldone', { s: N(D.STATLBL[a.stat] || { en: a.stat, th: a.stat }), v: a.val }), '#9fe'); UI.render();
};
A.ws_void = () => {
  const c = C0(), t = tier(c), m = { voidthread: 3, ['relic_' + t]: 3 }, g = 2000 + c.lv * 80; if (!need(m, g)) { UI.toast(T('ws_need'), '#f88'); return; }
  let it = SB.rollUnique ? SB.rollUnique(c.lv + 3, 1) : null; if (!it) it = SB.genItem(c.lv + 3, { min: 6, bonus: 2 });
  if (!SB.addItem(c, it)) { UI.toast(T('inv_full'), '#f88'); return; } take(m, g); UI.toast(T('ws_voiddone', { n: SB.itemName(it) }), SB.rarCol(it)); UI.render();
};
A.ws_rebase = () => {
  const c = C0(), it = find(st().sel); if (!it) return; const co = W.rebaseCost(c, it); if (it.ilvl >= c.lv + 2) { UI.toast(T('ws_rbno'), '#f88'); return; }
  if (!need(co.m, co.g)) { UI.toast(T('ws_need'), '#f88'); return; } take(co.m, co.g); W.rebase(c, it); Game.recalc(); UI.toast(T('ws_rbdone', { n: SB.itemName(it), l: it.ilvl }), '#ffd23f'); UI.render();
};
W.open = () => UI.open('workshop');
SB.DEFAULT_KEYS.workshop = 'KeyO'; if (SB.settings && SB.settings.keys && !SB.settings.keys.workshop) SB.settings.keys.workshop = 'KeyO';
SB.STR.k_workshop = SB.STR.k_workshop || ['Workshop panel', 'หน้าเวิร์กช็อป'];
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
  try { const G = SB.G; if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && SB.keyPressed('workshop') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'workshop') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead) && !(G.run && G.run.pvp)) { W.open(); return; } } } catch (e) { console.error(e); }
  return _hk.apply(this, arguments); }; }
function btnIcon() { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.fillStyle = '#6a6a74'; x.fillRect(2, 8, 12, 3); x.fillRect(4, 6, 8, 2); x.fillStyle = '#b8b8c6'; x.fillRect(2, 8, 12, 1); x.fillStyle = '#3a2a1a'; x.fillRect(5, 11, 6, 4); x.fillStyle = '#ff9d2e'; x.fillRect(11, 3, 2, 2); x.fillStyle = '#ffe27a'; x.fillRect(12, 2, 1, 1); x.fillRect(10, 4, 1, 1); return cv.toDataURL(); }
{ const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=workshop]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'workshop'; b.title = T('ws_btn', { k: SB.keyLabel(SB.key('workshop')) }); b.innerHTML = '<img class="ico" src="' + btnIcon() + '" style="image-rendering:pixelated;height:1.7em;width:auto" alt=""><i>' + SB.keyLabel(SB.key('workshop')) + '</i>'; const q = mb.querySelector('[data-open=quest]'); if (q) mb.insertBefore(b, q); else mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error(e); } return r; }; }
})();
