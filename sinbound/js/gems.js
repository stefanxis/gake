/* SINBOUND gems & sockets.
   Gems are stackable materials (kind 'mat', id 'gem_<type>_<tier>') so inventory/stash/sell/ground-loot all work.
   Gear gets item.sockets = [ {g:'ruby',t:3} | null, ... ]  (absent => no sockets; old saves untouched).
   Hooks (all by wrapping): SB.itemStats, SB.genItem, SB.genUnique, SB.itemValue, SB.Combat.dropLoot, SB.Game.interact (chests),
   SB.UI.tip, SB.UI.render (adds buttons / socket pips). Panel: UI.panels.gems (Gem Cutter). */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, G = SB.G;
const TYPES = ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst', 'onyx', 'diamond'];
const NT = 5;                                   // tiers: 1 chipped .. 5 perfect
/* per type: colour + stat in [weapon, armor, accessory] */
const GEM = {
  ruby:     { col: '#e0314b', st: ['atk', 'maxHp', 'str'] },
  sapphire: { col: '#3b6cf0', st: ['matk', 'mdef', 'maxMp'] },
  emerald:  { col: '#2fbf6a', st: ['crit', 'dodge', 'dex'] },
  topaz:    { col: '#ffb020', st: ['aspd', 'def', 'luk'] },
  amethyst: { col: '#a45cf0', st: ['critDmg', 'vit', 'wis'] },
  onyx:     { col: '#4a4560', st: ['leech', 'move', 'drop'] },
  diamond:  { col: '#bfeaff', st: ['allDmg', 'xp', 'gold'] }
};
const BASE = { atk: 3, matk: 3, maxHp: 15, mdef: 3, maxMp: 12, str: 2, crit: 1, dodge: 1, dex: 2, aspd: 2, def: 3, luk: 2, critDmg: 6, vit: 2, wis: 2, leech: 0.5, move: 2, drop: 4, allDmg: 2, xp: 3, gold: 4 };
const MULT = [1, 2, 3.5, 5.5, 8];
const VAL = [30, 100, 330, 1100, 3600];          // sell value per tier
const FEE_UNSOCKET = [60, 160, 360, 700, 1200];
const FEE_COMBINE = [50, 150, 400, 900];         // making tier+1 from tier (index tier-1)
const BUY_TIERS = 2;                             // shop sells tiers 1..2
const gid = (t, n) => 'gem_' + t + '_' + n;
const parseId = id => { const m = /^gem_([a-z]+)_([1-5])$/.exec(id || ''); return m && GEM[m[1]] ? { g: m[1], t: +m[2] } : null; };
const isGem = it => !!(it && it.kind === 'mat' && parseId(it.id));
const slotKind = slot => slot === 'weapon' ? 0 : (slot === 'accessory' || slot === 'accessory2') ? 2 : 1;
const SLOTKEY = ['gem_slot_weapon', 'gem_slot_armor', 'gem_slot_acc'];

function gemStat(type, tier, kind) {
  const d = GEM[type]; if (!d) return null;
  const stat = d.st[kind]; const v = BASE[stat] * MULT[tier - 1];
  return { stat, val: stat === 'leech' ? Math.round(v * 10) / 10 : Math.round(v) };
}
function socksOf(it) { return (it && it.kind === 'gear' && Array.isArray(it.sockets)) ? it.sockets : []; }
const validSock = s => !!(s && GEM[s.g] && s.t >= 1 && s.t <= NT);
function maxSockets(it) { const m = it.rar <= 2 ? 1 : it.rar === 3 ? 2 : 3; return (it.slot === 'accessory' || it.slot === 'accessory2') ? Math.min(2, m) : m; }

/* ---------------- data: names (D.MATS) ---------------- */
const GL = SB.GEMLANG || { types: {}, tiers: [] };
for (const t of TYPES) for (let n = 1; n <= NT; n++) {
  const ty = GL.types[t] || [t, t], ti = GL.tiers[n - 1] || ['T' + n, 'T' + n];
  D.MATS[gid(t, n)] = { en: ti[0] + ' ' + ty[0], th: ty[1] + ti[1] };
}

/* ---------------- icons (generated in code) ---------------- */
function drawGem(b, type, tier, X) {
  const { mix, ramp, rgb, hex, OL } = X; const col = GEM[type].col;
  const r = [4.3, 4.9, 5.5, 6.1, 6.6][tier - 1];
  const base = tier === 1 ? mix(col, '#7a7468', 0.32) : col;                  // chipped = dull
  const rp = type === 'onyx' ? ['#15121f', '#3b3650', '#8d86ad'] : type === 'diamond' ? ['#6fa8cc', '#c4ebff', '#ffffff'] : ramp(base);
  const cx = 8, cy = 8.2;
  const inside = (u, v) => {                                                  // u,v in units of r, y down
    const au = Math.abs(u), av = Math.abs(v);
    switch (type) {
      case 'ruby': return u * u + v * v <= 1.0;                                  // round brilliant
      case 'sapphire': return au + av * 1.05 <= 1.05;                           // rhombus
      case 'emerald': return au <= 0.8 && av <= 1.0 && au + av <= 1.5;          // octagon, step cut
      case 'topaz': return av <= 1.0 && au <= 0.9 && au * 0.58 + av <= 1.0;     // hexagon
      case 'amethyst': return au <= 0.68 && v >= -0.45 && v <= 1.0 || (v < -0.45 && v >= -1.1 && au <= 0.68 * (1.1 + v) / 0.65);   // pointed crystal
      case 'onyx': return (u * u) / 1.2 + (v * v) / 0.8 <= 1.0;                 // cabochon
      case 'diamond': return v >= -0.8 && v <= 1.0 && (v <= -0.15 ? au <= 0.72 + (v + 0.8) / 0.65 * 0.33 : au <= 1.05 * (1 - (v + 0.15) / 1.15));
    }
    return false;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const u = (x + 0.5 - cx) / r, v = (y + 0.5 - cy) / r;
    if (!inside(u, v)) continue;
    let tone;
    if (type === 'onyx') { const d = Math.hypot(u + 0.35, v + 0.35); tone = d < 0.35 ? 2 : d < 1.0 ? 1 : 0; }
    else if (type === 'emerald') {
      const ring = Math.max(Math.abs(u) / 0.8, Math.abs(v)) > 0.58;
      tone = ring ? (u + v < 0 ? 1 : 0) : (u + v < -0.2 ? 2 : 1);
      if (!ring && Math.abs(u) < 0.2 && v < -0.1) tone = 2;
    } else if (type === 'diamond') {
      if (v < -0.15) tone = Math.abs(u) < 0.3 ? 2 : (u < 0 ? 1 : 0); else tone = u < -0.25 ? 2 : u < 0.25 ? 1 : 0;
      if (Math.abs(v + 0.15) < 0.09) tone = 0;
    } else {
      const sec = Math.floor((Math.atan2(v, u) + 3.1416) / (3.1416 / 4));      // 8 facets
      tone = [2, 1, 2, 1, 0, 1, 0, 0][sec % 8];
      if (Math.hypot(u, v) < 0.32) tone = 2; else if (u + v < -0.5) tone = Math.max(tone, 1);
    }
    b.set(x, y, rp[tone]);
  }
  if (tier === 1) { const cxp = Math.round(cx + r * 0.72), cyp = Math.round(cy - r * 0.62); b.p[cyp * 16 + cxp] = null; b.p[cyp * 16 + cxp - 1] = null; }   // chipped corner
  b.outline(mix(rp[0], OL, 0.55));
  const hx = Math.round(cx - r * 0.45), hy = Math.round(cy - r * 0.45);
  b.set(hx, hy, '#ffffff');
  if (tier >= 4) b.spark(13, 2, '#ffffff', col);
  if (tier >= 5) { b.spark(2, 3, '#ffffff', col); b.set(14, 13, '#ffffff'); b.set(1, 12, col); }
}
function registerIcons() {
  const I = SB.Icons; if (!I || !I.def || !I._x) return;
  for (const t of TYPES) for (let n = 1; n <= NT; n++) I.def('mat:' + gid(t, n), b => drawGem(b, t, n, I._x));
}
registerIcons();

/* ---------------- stats: wrap itemStats ---------------- */
const _itemStats = SB.itemStats;
SB.itemStats = function (it) {
  const s = _itemStats(it);
  const so = socksOf(it); if (!so.length) return s;
  const k = slotKind(it.slot);
  for (const g of so) { if (!validSock(g)) continue; const gs = gemStat(g.g, g.t, k); if (gs) s[gs.stat] = (s[gs.stat] || 0) + gs.val; }
  return s;
};
/* sale value includes socketed gems so selling never silently destroys value */
const _itemValue = SB.itemValue;
SB.itemValue = function (it) {
  if (isGem(it)) return VAL[parseId(it.id).t - 1];
  let v = _itemValue(it);
  for (const g of socksOf(it)) if (validSock(g)) v += VAL[g.t - 1];
  return v;
};

/* ---------------- sockets on generated gear ---------------- */
const SOCK_W = [null, [88, 12, 0, 0], [60, 40, 0, 0], [25, 50, 25, 0], [10, 35, 45, 10], [0, 20, 50, 30], [0, 10, 40, 50], [0, 0, 30, 70]];
function rollSockets(it) {
  const w = SOCK_W[it.rar] || SOCK_W[1]; let tot = 0; for (const x of w) tot += x;
  let r = R.f() * tot, n = 0; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) { n = i; break; } }
  if (it.slot === 'accessory' && n > 2) n = 2;
  return n;
}
function addSockets(it) {
  if (it && it.kind === 'gear' && it.sockets === undefined) { const n = rollSockets(it); if (n > 0) it.sockets = new Array(n).fill(null); }
  return it;
}
const _genItem = SB.genItem; SB.genItem = function () { return addSockets(_genItem.apply(this, arguments)); };
const _genUnique = SB.genUnique; SB.genUnique = function () { return addSockets(_genUnique.apply(this, arguments)); };

/* ---------------- drops ---------------- */
function rollTier(lv, bonus) {
  let t = U.clamp(1 + Math.floor((lv - 1) / 8), 1, 4) + (bonus || 0);
  if (R.chance(0.25)) t--; else if (R.chance(0.08)) t++;
  if (t >= 5 && !(lv >= 24 && R.chance(lv >= 120 ? 0.6 : lv >= 60 ? 0.35 : 0.15))) t = 4;
  return U.clamp(t, 1, NT);
}
function gemItem(lv, bonus) { return SB.mat(gid(R.pick(TYPES), rollTier(lv, bonus)), 1); }
SB.Gems = SB.Gems || {};
function dropGems(x, y, n, lv, bonus) { for (let i = 0; i < n; i++) SB.Combat.dropItem(x + R.r(-8, 8), y + R.r(-6, 6), gemItem(lv, bonus)); }
const C = SB.Combat;
const _dropLoot = C.dropLoot;
C.dropLoot = function (e, boss, diff) {
  _dropLoot.apply(this, arguments);
  try {
    const st = (G.p && G.p.st) || {}, dropB = 1 + (st.drop || 0) / 100, dr = 1 + ((diff && diff.rar) || 0) * 0.5;
    let n = 0, bonus = 0;
    if (boss) { n = 2 + (R.chance(0.5) ? 1 : 0); bonus = 1; }
    else if (e.elite) { n = (R.chance(0.3 * dropB * dr) ? 1 : 0) + (R.chance(0.08 * dropB * dr) ? 1 : 0); bonus = 1; }
    else if (R.chance(0.035 * dropB * dr)) n = 1;
    if (n) dropGems(e.x, e.y, n, e.lv || 1, bonus);
  } catch (err) { console.error('gems drop', err); }
};
const Game = SB.Game;
const _interact = Game.interact;
Game.interact = function () {
  let ch = null;
  try { const it = Game.nearestInteract && Game.nearestInteract(); if (it && it.type === 'chest' && !it.ch.open) ch = it.ch; } catch (e) { }
  const r = _interact.apply(this, arguments);
  if (ch && ch.open) { try { const lv = (G.run && G.run.lv) || (G.c && G.c.lv) || 1; dropGems(ch.x, ch.y, R.chance(0.6) ? 2 : 1, lv, 1); } catch (e) { console.error('gems chest', e); } }
  return r;
};

Object.assign(SB.Gems, { TYPES, GEM, NT, id: gid, parse: parseId, isGem, stat: gemStat, slotKind, socksOf, maxSockets, VAL, FEE_UNSOCKET, FEE_COMBINE, BUY_TIERS, mk: (t, n, q) => SB.mat(gid(t, n), q || 1), drawGem });

/* =====================================================================================================
   UI: tooltip, Gem Cutter panel, buttons, socket pips
   ===================================================================================================== */
const UI = SB.UI, T = (k, v) => SB.t(k, v), E = U.esc, N = o => SB.n(o);
const stLabel = k => N(D.STATLBL[k] || { en: k, th: k });
const fmtv = v => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10);
const gemName = (t, n) => N(D.MATS[gid(t, n)]);
const gemTxt = (g, kind) => { const s = gemStat(g.g, g.t, kind); return s ? stLabel(s.stat) + ' ' + fmtv(s.val) : ''; };
const gic = (t, n, cls) => UI.IC('mat:' + gid(t, n), cls || 's');
const tierCol = n => ['#9a9484', '#8fd18f', '#6fb7ff', '#d79bff', '#ffd24d'][n - 1];

const _tip = UI.tip;
UI.tip = function (it, cmpTo) {
  if (isGem(it)) {
    const g = parseId(it.id); let h = `<div style="display:flex;gap:.5em;align-items:center">${gic(g.g, g.t, 'm')}<b style="color:${tierCol(g.t)}">${E(SB.itemName(it))}</b></div><div class="dim">${T('gem_type_gem')} · ${T('gem_tier')} ${g.t}/${NT}</div>`;
    for (let k = 0; k < 3; k++) h += `<div class="aff">${T(SLOTKEY[k])}: ${gemTxt(g, k)}</div>`;
    return h + `<div class="dim">${T('value')}: ${VAL[g.t - 1]}g</div><div>x${it.qty || 1}</div>`;
  }
  let h = _tip.apply(this, arguments);
  const so = socksOf(it);
  if (so.length) {
    const k = slotKind(it.slot); let s = `<div class="gsock">◇ ${T('gem_sock_tag')} ${so.filter(validSock).length}/${so.length}`;
    for (const g of so) s += validSock(g) ? `<div class="aff" style="color:${GEM[g.g].col === '#4a4560' ? '#9d96c0' : GEM[g.g].col}">${gic(g.g, g.t)} ${E(gemName(g.g, g.t))}: ${gemTxt(g, k)}</div>` : `<div class="dim">◇ ${T('gem_empty')}</div>`;
    s += '</div>';
    const i = h.lastIndexOf('<div class="dim">' + T('value')); h = i >= 0 ? h.slice(0, i) + s + h.slice(i) : h + s;
  }
  return h;
};

/* ---- state + lookups ---- */
const GS = () => (UI.st.gem = UI.st.gem || { tab: 'sock', uid: null, gem: null });
const cc = () => SB.G.c;
function gearAll() { const c = cc(), out = []; c.inv.forEach(it => { if (it && it.kind === 'gear') out.push(it); }); for (const s of SB.SLOTS) if (c.equip[s]) out.push(c.equip[s]); return out; }
function gearByUid(uid) { return gearAll().find(x => x.uid === uid) || null; }
function gemStacks() { const c = cc(), out = []; for (const x of c.inv) if (isGem(x) && x.qty > 0) out.push(x); out.sort((a, b) => parseId(a.id).t - parseId(b.id).t || TYPES.indexOf(parseId(a.id).g) - TYPES.indexOf(parseId(b.id).g)); return out; }
const gemQty = id => { const c = cc(); return SB.countOf(c, 'mat', id); };
const drillCost = it => { const n = socksOf(it).length; return { gold: Math.round((120 + it.ilvl * 25) * (n + 1)), ess: 2 + n * 2 }; };
const pay = g => { const c = cc(); if (c.gold < g) { UI.toast(T('no_gold'), '#f88'); return false; } c.gold -= g; return true; };
const done = (k, col) => UI.toast(T(k), col || '#7f7');
const recalc = () => { if (SB.Game.recalc) SB.Game.recalc(); UI.dirty = true; };
function refundGems(it) { // gems from gear that is about to be destroyed go back to the bag (or the floor)
  const c = cc(); if (!c) return;
  for (const g of socksOf(it)) if (validSock(g)) { const m = SB.mat(gid(g.g, g.t), 1); if (!SB.addItem(c, m) && G.p) SB.Combat.dropItem(G.p.x, G.p.y, m); }
  if (Array.isArray(it.sockets)) it.sockets = it.sockets.map(() => null);
}

const btn = (a, label, data, cls) => `<button class="b ${cls || ''}" data-a="${a}" ${data || ''}>${label}</button>`;
function gearSlot(it, sel) {
  const col = D.RARITY[it.rar].color, so = socksOf(it);
  return `<div class="slot ${sel ? 'sel' : ''}" style="border-color:${col};box-shadow:inset 0 0 8px ${col}66" data-uid="${it.uid}" data-a="gx_gsel" data-u="${it.uid}"><span class="ic">${UI.IC(UI.itemKey(it))}</span></div>`;
}
const panels = UI.panels, acts = UI.acts;
panels.gems = function () {
  const c = cc(), st = GS(), tab = st.tab; const tabs = [['sock', 'gem_tab_socket'], ['comb', 'gem_tab_combine'], ['buy', 'gem_tab_buy']];
  let h = `<div class="bar">${tabs.map(x => `<button class="b sm ${tab === x[0] ? 'act' : ''}" data-a="gx_gtab" data-t="${x[0]}">${T(x[1])}</button>`).join('')}<span class="dim sm">${T('gem_note')}</span></div>`;
  if (tab === 'sock') {
    const gl = gearAll();
    h += gl.length ? `<div class="grid sm">${gl.map(it => gearSlot(it, st.uid === it.uid)).join('')}</div>` : `<div class="dim">${T('gem_no_gear')}</div>`;
    const it = st.uid && gearByUid(st.uid);
    if (!it) { if (st.uid) st.uid = null; h += `<div class="dim">${T('gem_pick_gear')}</div>`; }
    else {
      const k = slotKind(it.slot), so = socksOf(it);
      h += `<div class="tipbox">${UI.tip(it)}</div><h4>${T('gem_sockets')} ${so.length}/${maxSockets(it)}</h4>`;
      so.forEach((g, i) => {
        if (validSock(g)) h += `<div class="shopitem">${gic(g.g, g.t, 'm')} <b style="color:${tierCol(g.t)}">${E(gemName(g.g, g.t))}</b> <span class="aff">${gemTxt(g, k)}</span> ${btn('gx_gunsock', T('gem_unsocket') + ' (' + FEE_UNSOCKET[g.t - 1] + 'g)', `data-i="${i}"`, 'sm')}</div>`;
        else { const gs = st.gem && parseId(st.gem); h += `<div class="shopitem"><span class="dim">◇ ${T('gem_empty')}</span> ${gs && gemQty(st.gem) > 0 ? `<span class="aff">${gic(gs.g, gs.t)} ${gemTxt(gs, k)}</span> ${btn('gx_gsock', T('gem_socket_btn'), `data-i="${i}"`, 'sm good')}` : `<span class="dim sm">${T('gem_pick_gem')}</span>`}</div>`; }
      });
      if (so.length < maxSockets(it)) { const dc = drillCost(it); h += `<div class="shopitem">${btn('gx_gadd', T('gem_add_socket') + ' (' + dc.gold + 'g · ' + dc.ess + ' ', '', 'sm').replace('</button>', UI.IC('mat:essence', 's') + ')</button>')}</div>`; }
      else h += `<div class="dim sm">${T('gem_max_sockets')}</div>`;
    }
    h += `<h4>${T('gem_your_gems')}</h4>`;
    const gs = gemStacks();
    h += gs.length ? `<div class="grid sm">${gs.map(x => { const g = parseId(x.id); return `<div class="slot ${st.gem === x.id ? 'sel' : ''}" style="border-color:${tierCol(g.t)}" data-a="gx_ggem" data-id="${x.id}" title="${E(SB.itemName(x))} — ${T('gem_in_weapon')}: ${gemTxt(g, 0)} / ${T('gem_in_armor')}: ${gemTxt(g, 1)} / ${T('gem_in_acc')}: ${gemTxt(g, 2)}"><span class="ic">${UI.IC('mat:' + x.id)}</span><i class="q">${x.qty}</i></div>`; }).join('')}</div>` : `<div class="dim">${T('gem_none')}</div>`;
    if (st.gem && gemQty(st.gem) > 0) { const g = parseId(st.gem); h += `<div class="tipbox">${UI.tip(SB.mat(st.gem, gemQty(st.gem)))}</div>`; }
  } else if (tab === 'comb') {
    const gs = gemStacks();
    h += `<div class="dim sm">${T('gem_combine_note')}</div><div class="btns">${btn('gx_gcomball', T('gem_combine_all'), '', 'sm')}</div>`;
    h += gs.length ? gs.map(x => { const g = parseId(x.id), ok = g.t < NT && x.qty >= 3; return `<div class="shopitem">${gic(g.g, g.t, 'm')} <b style="color:${tierCol(g.t)}">${E(SB.itemName(x))}</b> x${x.qty} ${g.t >= NT ? `<span class="good">${T('gem_max_tier')}</span>` : ok ? `→ ${gic(g.g, g.t + 1)} <b>${E(gemName(g.g, g.t + 1))}</b> ${btn('gx_gcomb', T('gem_combine') + ' (' + FEE_COMBINE[g.t - 1] + 'g)', `data-id="${x.id}"`, 'sm')}` : `<span class="dim">${T('gem_need3')}</span>`}</div>`; }).join('') : `<div class="dim">${T('gem_none')}</div>`;
  } else {
    h += `<div class="dim sm">${T('gem_buy_note')}</div>`;
    for (let n = 1; n <= BUY_TIERS; n++) { h += `<div class="shoprow">`; for (const t of TYPES) { const price = VAL[n - 1] * 4; h += `<div class="shopitem">${gic(t, n, 'm')} <b style="color:${tierCol(n)}">${E(gemName(t, n))}</b> <span class="aff">${gemTxt({ g: t, t: n }, 0)} / ${gemTxt({ g: t, t: n }, 1)} / ${gemTxt({ g: t, t: n }, 2)}</span> <b>${price}g</b> ${btn('gx_gbuy', T('gem_buy'), `data-id="${gid(t, n)}"`, 'sm')}</div>`; } h += `</div>`; }
  }
  return { title: T('gem_cutter'), html: h };
};
acts.gx_gtab = d => { GS().tab = d.t; UI.render(); };
acts.gx_gsel = d => { GS().uid = d.u; UI.render(); };
acts.gx_ggem = d => { const s = GS(); s.gem = s.gem === d.id ? null : d.id; UI.render(); };
acts.gx_gsock = d => {
  const s = GS(), c = cc(), it = gearByUid(s.uid); if (!it || !s.gem || gemQty(s.gem) < 1) return; const i = +d.i, so = socksOf(it); if (i < 0 || i >= so.length || validSock(so[i])) return;
  const g = parseId(s.gem); SB.takeOf(c, 'mat', s.gem, 1); it.sockets[i] = { g: g.g, t: g.t }; if (gemQty(s.gem) < 1) s.gem = null;
  recalc(); done('gem_done_socket'); UI.render();
};
acts.gx_gunsock = d => {
  const s = GS(), c = cc(), it = gearByUid(s.uid); if (!it) return; const i = +d.i, g = socksOf(it)[i]; if (!validSock(g)) return;
  if (c.gold < FEE_UNSOCKET[g.t - 1]) { UI.toast(T('no_gold'), '#f88'); return; }
  const m = SB.mat(gid(g.g, g.t), 1); if (!SB.addItem(c, m)) { UI.toast(T('inv_full'), '#f88'); return; }
  c.gold -= FEE_UNSOCKET[g.t - 1]; it.sockets[i] = null; recalc(); done('gem_done_unsocket'); UI.render();
};
acts.gx_gadd = () => {
  const s = GS(), c = cc(), it = gearByUid(s.uid); if (!it || socksOf(it).length >= maxSockets(it)) return; const dc = drillCost(it);
  if (c.gold < dc.gold || SB.countOf(c, 'mat', 'essence') < dc.ess) { UI.toast(T('no_mats'), '#f88'); return; }
  c.gold -= dc.gold; SB.takeOf(c, 'mat', 'essence', dc.ess); if (!Array.isArray(it.sockets)) it.sockets = []; it.sockets.push(null); recalc(); done('gem_done_add'); UI.render();
};
function combineOne(id) {
  const c = cc(), g = parseId(id); if (!g || g.t >= NT || gemQty(id) < 3) return false;
  const fee = FEE_COMBINE[g.t - 1]; if (c.gold < fee) { UI.toast(T('no_gold'), '#f88'); return false; }
  SB.takeOf(c, 'mat', id, 3); if (!SB.addItem(c, SB.mat(gid(g.g, g.t + 1), 1))) { SB.addItem(c, SB.mat(id, 3)); UI.toast(T('inv_full'), '#f88'); return false; }
  c.gold -= fee; return true;
}
acts.gx_gcomb = d => { if (combineOne(d.id)) { done('gem_done_combine'); UI.dirty = true; } UI.render(); };
acts.gx_gcomball = () => {
  let any = false, guard = 0;
  for (let t = 1; t < NT; t++) for (const ty of TYPES) { while (gemQty(gid(ty, t)) >= 3 && guard++ < 200) { if (!combineOne(gid(ty, t))) { t = NT; break; } any = true; } if (t >= NT) break; }
  if (any) { done('gem_done_combine'); UI.dirty = true; } UI.render();
};
acts.gx_gbuy = d => {
  const c = cc(), g = parseId(d.id); if (!g || g.t > BUY_TIERS) return; const price = VAL[g.t - 1] * 4;
  if (c.gold < price) { UI.toast(T('no_gold'), '#f88'); return; } if (!SB.addItem(c, SB.mat(d.id, 1))) { UI.toast(T('inv_full'), '#f88'); return; }
  c.gold -= price; UI.dirty = true; UI.render();
};
UI.openGems = function (uid, tab) { const s = GS(); if (uid) s.uid = uid; if (tab) s.tab = tab; UI.open('gems'); };
acts.gx_gemopen = () => { const c = cc(); let it = null; if (UI.sel) it = UI.sel.src === 'inv' ? c.inv[UI.sel.i] : c.equip[UI.sel.i]; UI.openGems(it && it.kind === 'gear' ? it.uid : null, it && isGem(it) ? 'sock' : null); if (it && isGem(it)) GS().gem = it.id; UI.render(); };
acts.gx_gemopen2 = () => UI.openGems(null, 'sock');
acts.gx_gemopen3 = () => UI.openGems(null, 'buy');

/* ---- keep gems when gear is salvaged/discarded ---- */
for (const k of ['salvage', 'drop']) { const o = acts[k]; if (o) acts[k] = function () { try { const c = cc(), it = UI.sel && UI.sel.src === 'inv' ? c.inv[UI.sel.i] : null; if (it && it.kind === 'gear' && !it.lock) refundGems(it); } catch (e) { } return o.apply(this, arguments); }; }
{ const o = acts.salvone; if (o) acts.salvone = function (d) { try { const it = cc().inv[+d.i]; if (it && it.kind === 'gear' && !it.lock) refundGems(it); } catch (e) { } return o.apply(this, arguments); }; }
{ const o = acts.salvlow; if (o) acts.salvlow = function () { try { cc().inv.slice().forEach(it => { if (it && it.kind === 'gear' && it.rar <= 2 && !it.lock) refundGems(it); }); } catch (e) { } return o.apply(this, arguments); }; }

/* ---- post-render decoration: entry buttons + socket pips ---- */
(function () { const st = document.createElement('style'); st.textContent = '.gp{position:absolute;left:2px;bottom:2px;display:flex;gap:1px;pointer-events:none}.gp b{display:block;width:6px;height:6px;border:1px solid #e8d9b0;transform:rotate(45deg);background:#0b0807;margin-right:2px}.gp b.f{border-color:#000}.gp b.f{box-shadow:0 0 3px #fff8}.gsock{margin-top:.25em;border-top:1px solid #4a3d2c;padding-top:.2em}.slot.sel{outline:2px solid #ffd23f}'; document.head.appendChild(st); })();
function findAny(uid) { const c = cc(); if (!c) return null; for (const l of [c.inv, c.stash]) for (const x of l) if (x && x.uid === uid) return x; for (const k in c.equip) if (c.equip[k] && c.equip[k].uid === uid) return c.equip[k]; if (UI.shopStock) for (const x of UI.shopStock) if (x.uid === uid) return x; return null; }
const _render = UI.render;
UI.render = function () {
  const r = _render.apply(this, arguments);
  try {
    const w = document.getElementById('win'); if (!w || !UI.modal) return r;
    const m = UI.modal;
    w.querySelectorAll('.slot[data-uid]').forEach(el => {
      if (el.querySelector('.gp')) return; const it = findAny(el.dataset.uid), so = socksOf(it); if (!so.length) return;
      const p = document.createElement('span'); p.className = 'gp';
      for (const g of so) { const b = document.createElement('b'); if (validSock(g)) { b.className = 'f'; b.style.background = GEM[g.g].col === '#4a4560' ? '#8d86ad' : GEM[g.g].col; } p.appendChild(b); }
      el.appendChild(p);
    });
    if (m === 'inv' && UI.sel) {
      const c = cc(), it = UI.sel.src === 'inv' ? c.inv[UI.sel.i] : c.equip[UI.sel.i];
      const bt = w.querySelector('.det .btns'); if (bt && it && (it.kind === 'gear' || isGem(it)) && !bt.querySelector('[data-a=gx_gemopen]')) bt.insertAdjacentHTML('beforeend', `<button class="b" data-a="gx_gemopen">${UI.IC('mat:' + gid('ruby', 3), 's')} ${T('gem_btn_sockets')}</button>`);
    }
    if (m === 'npc_smith' || m === 'npc_vendor') { const bar = w.querySelector('.bar'); if (bar && !bar.querySelector('[data-a=gx_gemopen2]')) bar.insertAdjacentHTML('beforeend', `<button class="b sm" data-a="${m === 'npc_vendor' ? 'gx_gemopen3' : 'gx_gemopen2'}">${UI.IC('mat:' + gid('sapphire', 3), 's')} ${T('gem_open_cutter')}</button>`); }
  } catch (e) { console.error('gems ui', e); }
  return r;
};

})();
