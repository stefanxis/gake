/* SINBOUND ui: HUD, panels, shops, settings */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, G = SB.G, C = SB.Combat, TS = SB.TS;
const $ = id => document.getElementById(id);
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const UI = SB.UI = { modal: null, arg: null, dirty: true, sel: null, tab: {}, st: {} };
const SLOT_ORDER = ['weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory', 'accessory2'];
const IC = (k, cls) => (SB.Icons ? `<img class="ico ${cls || ''}" src="${SB.Icons.url(k)}" alt="" draggable="false">` : '');
const itemKey = it => it.kind === 'mat' ? 'mat:' + it.id : it.kind === 'cons' ? 'con:' + it.id : it.uniq ? 'unique:' + it.uniq : 'item:' + it.base;
const iconOf = it => IC(itemKey(it));
UI.IC = IC; UI.itemKey = itemKey;
const portraitCache = {};
UI.portrait = function (key, scale) { // cropped idle frame of a sprite as a dataURL
  const ck = key + scale; if (portraitCache[ck]) return portraitCache[ck]; if (!SB.Sprites) return '';
  const inf = SB.Sprites.info(key), sh = inf && SB.Sprites.sheet(key); if (!sh) return '';
  const cv = document.createElement('canvas'); cv.width = inf.cell[0] * scale; cv.height = inf.cell[1] * scale; const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(sh, 0, 0, inf.cell[0], inf.cell[1], 0, 0, cv.width, cv.height);
  return (portraitCache[ck] = cv.toDataURL());
};
const stLabel = k => N(D.STATLBL[k] || { en: k, th: k });
const fmtv = (k, v) => { const r = Math.round(v * 10) / 10; return (r > 0 ? '+' : '') + r; };
const C0 = () => G.c;
const invView = c => { const n = SB.invSize(c); let last = -1; for (let i = Math.min(c.inv.length, n) - 1; i >= 0; i--) if (c.inv[i]) { last = i; break; } return Math.min(n, Math.max(40, Math.ceil((last + 1) / 8) * 8 + 16)); };
const invSlots = c => Array.from({ length: invView(c) }, (_, i) => c.inv[i] || null);

/* ---------- toast / log ---------- */
UI.toast = function (msg, col) {
  const el = document.createElement('div'); el.className = 'toast'; el.style.color = col || '#fff'; el.textContent = msg; $('toasts').appendChild(el);
  while ($('toasts').children.length > 5) $('toasts').firstChild.remove();
  setTimeout(() => el.remove(), 3200); UI.log(msg, col);
};
const logLines = [];
UI.log = function (msg, col) { logLines.push({ m: msg, c: col || '#bbb' }); if (logLines.length > 30) logLines.shift(); UI.logDirty = true; };
UI.zoneTitle = function (Z) { const e = $('ztitle'); if (!Z) return; e.textContent = N(Z.name) + (Z.kind === 'field' && Z.lv ? '  \u00b7  Lv ' + Z.lv[0] + '-' + Z.lv[1] : ''); e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); };

/* ---------- items: tooltip html ---------- */
function reqLv(it) { return Math.max(1, it.ilvl - 2); }
UI.tip = function (it, cmpTo) {
  if (!it) return '';
  if (it.kind === 'mat') return `<b>${E(SB.itemName(it))}</b><div class="dim">${T('material')}</div><div>x${it.qty}</div>`;
  if (it.kind === 'cons') { const d = D.CONS[it.id]; let ds = d.heal ? T('heals', { n: Math.round(d.heal * 100) }) : d.mana ? T('restores_mp', { n: Math.round(d.mana * 100) }) : d.town ? T('town_desc') : Object.keys(d.buff).map(k => stLabel(k) + ' ' + fmtv(k, d.buff[k])).join(', ') + ' (' + Math.round(d.dur / 60) + 'm)'; return `<b style="color:${d.col}">${E(N(d.name))}</b><div>${ds}</div><div>x${it.qty}</div>`; }
  const r = D.RARITY[it.rar]; const st = SB.itemStats(it); const base = it.uniq ? null : SB.itemBase(it);
  let h = `<div style="display:flex;gap:.5em;align-items:center">${IC(itemKey(it), 'm')}<b style="color:${r.color}">${E(SB.itemName(it))}</b></div><div class="dim">${N(r)} · ${it.wtype ? N(D.WTYPE[it.wtype].name) : T('slot_' + it.slot)} · iLv ${it.ilvl}${it.up ? ' · +' + it.up : ''}</div>`;
  const lv = C0() ? C0().lv : 1; h += `<div class="${lv < reqLv(it) ? 'bad' : 'dim'}">${T('req_lv')} ${reqLv(it)}</div>`;
  if (base) { for (const k in base) if (k !== 'aspd' && base[k]) h += `<div>${stLabel(k)} <b>${base[k]}</b></div>`; if (base.aspd) h += `<div>${T('aspd')} <b>${base.aspd}</b></div>`; }
  else if (it.wtype) h += `<div class="dim">${N(D.WTYPE[it.wtype].name)}</div>`;
  for (const a of it.aff) h += `<div class="aff">${stLabel(a.stat)} ${fmtv(a.stat, a.type === 'uniq' ? a.val * (1 + it.up * 0.07) : a.val)}</div>`;
  if (it.fx) h += `<div class="fx">★ ${N(D.EFFECTS[it.fx])}</div>`;
  if (it.set) { const s = D.SETS[it.set]; h += `<div class="set">◈ ${N(s.name)}<br>2: ${Object.keys(s[2]).map(k => stLabel(k) + ' ' + fmtv(k, s[2][k])).join(', ')}<br>3: ${Object.keys(s[3]).map(k => stLabel(k) + ' ' + fmtv(k, s[3][k])).join(', ')}${s[4] ? '<br>4: ' + Object.keys(s[4]).map(k => stLabel(k) + ' ' + fmtv(k, s[4][k])).join(', ') : ''}</div>`; }
  h += `<div class="dim">${T('value')}: ${SB.itemValue(it)}g</div>`;
  if (cmpTo !== undefined) { const other = cmpTo ? SB.itemStats(cmpTo) : {}; const keys = new Set([...Object.keys(st), ...Object.keys(other)]); let d = ''; keys.forEach(k => { const dv = (st[k] || 0) - (other[k] || 0); if (Math.abs(dv) >= 0.1) d += `<span class="${dv > 0 ? 'good' : 'bad'}">${stLabel(k)} ${fmtv(k, dv)}</span> `; }); if (d) h += `<div class="cmp">${T('compare')}: ${d}</div>`; }
  return h;
};
function findItem(uid) {
  const c = C0(); if (!c) return null;
  for (const l of [c.inv, c.stash]) for (const x of l) if (x && x.uid === uid) return x;
  for (const k in c.equip) if (c.equip[k] && c.equip[k].uid === uid) return c.equip[k];
  if (UI.shopStock) for (const x of UI.shopStock) if (x.uid === uid) return x;
  return null;
}
function slotHtml(it, extra, cls) {
  if (!it) return `<div class="slot empty ${cls || ''}" ${(extra || '').replace('data-a="sel"', 'data-a="sel"')}></div>`;
  const col = it.kind === 'gear' ? D.RARITY[it.rar].color : '#555';
  return `<div class="slot ${cls || ''}" draggable="true" style="border-color:${col};box-shadow:inset 0 0 8px ${col}66" data-uid="${it.uid || ''}" ${extra || ''}><span class="ic">${iconOf(it)}</span>${it.qty > 1 ? `<i class="q">${it.qty}</i>` : ''}${it.lock ? `<i class="lk">${IC('ui:lock', 's')}</i>` : ''}${it.up ? `<i class="up">+${it.up}</i>` : ''}</div>`;
}

/* ---------- equipment logic ---------- */
function equipSlotFor(it) { const c = C0(); if (it.slot !== 'accessory') return it.slot; if (!c.equip.accessory) return 'accessory'; if (!c.equip.accessory2) return 'accessory2'; return 'accessory'; }
UI.equip = function (idx) {
  const c = C0(), it = c.inv[idx]; if (!it || it.kind !== 'gear') return;
  if (c.lv < reqLv(it)) { UI.toast(T('lv_too_low'), '#f88'); return; }
  const s = equipSlotFor(it); const old = c.equip[s]; c.equip[s] = it; c.inv[idx] = old || null;
  SB.Game.recalc(); UI.dirty = true; if (SB.tut) SB.tut('inv');
};
UI.unequip = function (slot) { const c = C0(), it = c.equip[slot]; if (!it) return; if (!SB.addToList(c.inv, SB.invSize(c), it)) { UI.toast(T('inv_full'), '#f88'); return; } delete c.equip[slot]; SB.Game.recalc(); UI.dirty = true; };
function sellItem(idx, all) {
  const c = C0(), it = c.inv[idx]; if (!it || it.lock) return; const n = all ? (it.qty || 1) : 1;
  c.gold += SB.itemValue(it) * n; if (it.qty > n) it.qty -= n; else c.inv[idx] = null; UI.dirty = true;
}
UI.sortInv = function () { const c = C0(); const items = c.inv.filter(Boolean); items.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'gear' ? -1 : b.kind === 'gear' ? 1 : a.kind < b.kind ? -1 : 1) || (b.rar || 0) - (a.rar || 0) || (b.ilvl || 0) - (a.ilvl || 0) || String(a.id || '').localeCompare(String(b.id || ''))); c.inv = items.concat(new Array(Math.max(0, SB.invSize(c) - items.length)).fill(null)); };

/* ---------- window plumbing ---------- */
UI.open = function (name, arg) {
  if (!G.c) return; UI.modal = name; UI.arg = arg; UI.sel = null; $('modal').classList.add('on'); UI.render();
  if (name === 'inv' && SB.tut) SB.tut('inv');
};
UI.close = function (force) { if (UI.modal === 'death' && !force) return; UI.modal = null; $('modal').classList.remove('on'); $('tip').style.display = 'none'; SB.Game.persist(); };
UI.refresh = function () { UI.dirty = true; if (UI.modal) UI.render(); };
UI.render = function () {
  const m = UI.modal; if (!m) return; const w = $('win'); const sc = w.querySelector('.body'); const st = sc ? sc.scrollTop : 0;
  const fn = panels[m]; if (!fn) { UI.close(); return; }
  const out = fn(UI.arg);
  w.innerHTML = `<div class="hd"><span>${E(out.title)}</span><span class="gold">${IC('ui:gold', 's')} ${U.fmt(C0().gold)}</span>${m === "death" ? "" : `<button data-a="close">✕</button>`}</div><div class="body">${out.html}</div>`;
  const nb = w.querySelector('.body'); if (nb) nb.scrollTop = st;
};
const acts = {};
$('modal').addEventListener('click', e => { if (e.target.id === 'modal') { UI.close(); return; } const el = e.target.closest('[data-a]'); if (!el) return; const a = el.dataset.a; if (acts[a]) { acts[a](el.dataset, e); } });
$('modal').addEventListener('change', e => { const el = e.target.closest('[data-c]'); if (!el) return; const a = el.dataset.c; if (acts[a]) acts[a](el.dataset, e, el.value); });
$('modal').addEventListener('input', e => { const el = e.target.closest('[data-i]'); if (el && acts[el.dataset.i]) acts[el.dataset.i](el.dataset, e, el.value); });
document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-uid]'); const tip = $('tip'); if (!el || !el.dataset.uid) { tip.style.display = 'none'; return; } const it = findItem(el.dataset.uid); if (!it) { tip.style.display = 'none'; return; } let cmp; if (it.kind === 'gear') { const s = equipSlotFor(it); const eq = C0().equip[s]; cmp = eq && eq.uid !== it.uid ? eq : (eq ? undefined : null); } tip.innerHTML = UI.tip(it, cmp); tip.style.display = 'block'; });
document.addEventListener('mousemove', e => { const tip = $('tip'); if (tip.style.display === 'block') { tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, e.clientX + 14) + 'px'; tip.style.top = Math.min(innerHeight - tip.offsetHeight - 8, e.clientY + 14) + 'px'; } });
const btn = (a, label, data, cls) => `<button class="b ${cls || ''}" data-a="${a}" ${data || ''}>${label}</button>`;

/* ---------- panels ---------- */
const panels = {};
UI.panels = panels; UI.acts = acts;
function gearList() { const c = C0(); const out = []; c.inv.forEach((it, i) => { if (it && it.kind === 'gear') out.push({ it, src: 'inv', i }); }); for (const k of SLOT_ORDER) if (c.equip[k]) out.push({ it: c.equip[k], src: 'eq', i: k }); return out; }

panels.inv = function () {
  const c = C0(), f = UI.tab.invf || 'all';
  const GA = { accessory: 'a1', accessory2: 'a2' };
  const eq = SLOT_ORDER.map(s => `<div class="eqs" style="grid-area:${GA[s] || s}"><small>${T('slot_' + s)}</small>${c.equip[s] ? slotHtml(c.equip[s], `data-a="sel" data-src="eq" data-i="${s}"`, UI.sel && UI.sel.src === 'eq' && UI.sel.i === s ? 'sel' : '') : `<div class="slot empty" data-src="eq" data-i="${s}"></div>`}</div>`).join('');
  const q = (UI.tab.q || '').toLowerCase();
  const grid = invSlots(c).map((it, i) => { const show = !it || f === 'all' || it.kind === f; const match = !q || !it || SB.itemName(it).toLowerCase().includes(q); return slotHtml(it && show && match ? it : null, `data-a="sel" data-src="inv" data-i="${i}" ${it ? 'data-dbl="1"' : ''}`, UI.sel && UI.sel.src === 'inv' && UI.sel.i === i ? 'sel' : ''); }).join('');
  let det = `<div class="dim">${T('select_item')}</div>`;
  if (UI.sel) {
    const it = UI.sel.src === 'inv' ? c.inv[UI.sel.i] : c.equip[UI.sel.i];
    if (it) {
      let cmp; if (it.kind === 'gear' && UI.sel.src === 'inv') { const eqi = c.equip[equipSlotFor(it)]; cmp = eqi || null; }
      det = `<div class="tipbox">${UI.tip(it, cmp)}</div><div class="btns">`;
      if (UI.sel.src === 'inv') {
        if (it.kind === 'gear') det += btn('equip', T('equip')); else if (it.kind === 'cons') det += btn('use', T('use'));
        if (it.kind === 'cons') det += `<select data-c="hb_item">${'<option value="">' + T('assign_hb') + '</option>' + [...Array(10).keys()].map(i => `<option value="${i}">${i + 1}</option>`).join('')}</select>`;
        det += btn('lock', it.lock ? T('unlock') : T('lock')) + btn('sell', T('sell') + ' ' + SB.itemValue(it) * (it.qty || 1) + 'g'); if (it.kind === 'gear') det += btn('salvage', T('salvage') + ' (' + SB.salvageOf(it) + ')'+' '+IC('mat:essence','s')); det += btn('drop', T('discard'));
      } else det += btn('unequip', T('unequip'));
      det += '</div>';
    }
  }
  return {
    title: T('inventory'), html: `<div class="inv"><div class="col"><div class="paper"><img class="por" src="${UI.portrait('player_' + c.cls, 4)}" alt="">${eq}</div><div class="dim sm">${T('set_hint')}</div></div>
    <div class="col grow"><div class="bar"><span>${['all', 'gear', 'mat', 'cons'].map(x => `<button class="b sm ${f === x ? 'act' : ''}" data-a="invf" data-f="${x}">${T('f_' + x)}</button>`).join('')}</span><input placeholder="${T('search')}" data-i="search" value="${E(UI.tab.q || '')}" ${''}><button class="b sm" data-a="sort">${T('sort')}</button><span class="dim sm">${T('bag_cap')} ${c.inv.filter(Boolean).length}/${SB.invSize(c)}</span>${(c.bagUp || 0) < SB.INV_MAXUP ? `<button class="b sm" data-a="bagbuy">${T('bag_buy', { n: SB.INV_STEP, g: SB.U.fmt(SB.bagCost(c)) })}</button>` : `<span class="good sm">${T('bag_max')}</span>`}</div>
    <div class="grid">${grid}</div></div><div class="col det">${det}</div></div>`
  };
};
acts.search = (d, e, v) => { UI.tab.q = v; const g = $('win').querySelector('.grid'); const pos = e.target.selectionStart; UI.render(); const inp = $('win').querySelector('input[data-i="search"]'); if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); } };
acts.invf = d => { UI.tab.invf = d.f; UI.render(); };
acts.sort = () => { UI.sortInv(); UI.render(); };
acts.bagbuy = () => { const c = C0(), cost = SB.bagCost(c); if ((c.bagUp || 0) >= SB.INV_MAXUP) return; if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; c.bagUp = (c.bagUp || 0) + 1; UI.toast(T('bag_ok', { n: SB.invSize(c) }), '#7f7'); UI.dirty = true; UI.render(); };
acts.sel = (d, e) => { const c = C0(); const src = d.src, i = src === 'inv' ? +d.i : d.i; if (UI.modal === 'stash' || UI.modal === 'npc_stash') { stashClick(src, i); return; } UI.sel = { src, i }; if (e.detail === 2 && src === 'inv') { const it = c.inv[i]; if (it && it.kind === 'gear') UI.equip(i); else if (it && it.kind === 'cons') { SB.Game.useItem(it.kind, it.id); } } UI.render(); };
acts.equip = () => { UI.equip(UI.sel.i); UI.sel = null; UI.render(); };
acts.unequip = () => { UI.unequip(UI.sel.i); UI.sel = null; UI.render(); };
acts.use = () => { const it = C0().inv[UI.sel.i]; if (it) SB.Game.useItem(it.kind, it.id); UI.render(); };
acts.lock = () => { const it = C0().inv[UI.sel.i]; if (it) it.lock = !it.lock; UI.render(); };
acts.sell = () => { sellItem(UI.sel.i, true); UI.sel = null; UI.render(); };
acts.drop = () => { const it = C0().inv[UI.sel.i]; if (it && !it.lock) { C0().inv[UI.sel.i] = null; UI.sel = null; } UI.render(); };
acts.salvage = () => { salvage(UI.sel.i); UI.sel = null; UI.render(); };
acts.hb_item = (d, e, v) => { if (v === '') return; const it = C0().inv[UI.sel.i]; if (it) C0().hotbar[+v] = { t: 'item', kind: it.kind, id: it.id }; UI.dirty = true; UI.render(); };
function salvage(idx) {
  const c = C0(), it = c.inv[idx]; if (!it || it.kind !== 'gear' || it.lock) return;
  SB.addItem(c, SB.mat('essence', SB.salvageOf(it))); if (it.rar >= 4 && R.chance(0.5)) SB.addItem(c, SB.mat('sinshard', 1)); c.inv[idx] = null; UI.dirty = true;
}

panels.char = function () {
  const c = C0(), p = G.p, st = p.st; const A = c.attr;
  const row = (k, lab) => `<div class="arow"><span>${lab || k.toUpperCase()}</span><b>${Math.round((A[k] + ((st[k] || 0) - A[k])) * 10) / 10}</b>${c.ap > 0 ? btn('ap', '+', `data-k="${k}"`, 'sm') : ''}${c.ap >= 10 ? btn('ap', '+10', `data-k="${k}" data-n="10"`, 'sm') : ''}${c.ap >= 50 ? btn('ap', '+50', `data-k="${k}" data-n="50"`, 'sm') : ''}</div>`;
  const stats = [['maxHp', Math.round(p.hp) + '/' + p.maxHp], ['maxMp', Math.round(p.mp) + '/' + st.maxMp], ['atk', Math.round(st.P)], ['matk', Math.round(st.M)], ['def', Math.round(st.def)], ['mdef', Math.round(st.mdef)], ['crit', st.crit.toFixed(1)], ['critDmg', Math.round(st.critDmg)], ['aspd', st.aspd.toFixed(2)], ['cdr', st.cdr.toFixed(1)], ['move', Math.round(st.move * 100)], ['dodge', st.dodge.toFixed(1)], ['leech', st.leech], ['allDmg', Math.round(st.allDmg)], ['dmgFire', st.dmgFire], ['dmgIce', st.dmgIce], ['dmgLightning', st.dmgLightning], ['dmgDark', st.dmgDark], ['dmgLight', st.dmgLight], ['resFire', st.resFire], ['resIce', st.resIce], ['resLightning', st.resLightning], ['resDark', st.resDark], ['resLight', st.resLight], ['drop', Math.round(st.drop)], ['gold', Math.round(st.gold)]];
  let para = '';
  if (c.lv >= D.MAX_LV || (c.para && (c.para.lv > 0 || c.para.pts.free))) para = `<h4>${T('paragon')} ${c.para.lv}/50 · ${T('free_pts')}: ${c.para.pts.free || 0}</h4><div class="btns">${Object.keys(D.PARA).map(k => btn('para', N(D.PARA[k].name) + ' ' + (c.para.pts[k] || 0), `data-k="${k}"`, 'sm')).join('')}</div>`;
  const mastery = Object.keys(c.mastery).filter(k => k !== 'undefined').map(k => `${N(D.WTYPE[k].name)} Lv${c.mastery[k]}`).join(' · ') || '-';
  const sets = Object.keys(st.sets).map(s => `${N(D.SETS[s].name)} (${st.sets[s]})`).join(', ');
  const pres = [0, 1, 2].map(i => `<div class="preset">#${i + 1} ${btn('psave', T('save'), `data-i="${i}"`, 'sm')} ${c.presets[i] ? btn('pload', T('load'), `data-i="${i}"`, 'sm') : ''}</div>`).join('');
  return {
    title: `${E(c.name)} — ${N(D.CLASSES[c.cls].name)} Lv${c.lv}`, html: `<div class="two"><div><div class="sinbox" style="border-color:${D.SINS[c.sin].color}"><b style="color:${D.SINS[c.sin].color}">${N(D.SINS[c.sin].name)}</b><div class="dim">${N(D.SINS[c.sin].desc)}</div></div>
    <div class="dim">EXP ${c.lv >= D.MAX_LV ? 'PARAGON ' + c.para.xp + '/' + SB.paraNeed(c.para.lv) : c.xp + '/' + SB.expNeed(c.lv)} · ${T('ap')}: <b>${c.ap}</b> · ${T('sp')}: <b>${c.sp}</b></div>
    ${['str', 'dex', 'int', 'vit', 'wis', 'luk'].map(k => row(k)).join('')}
    <div class="btns">${btn('respec', T('respec') + ' (' + c.lv * 40 + 'g)', '', 'sm')}</div>${para}
    <h4>${T('mastery')}</h4><div class="dim">${mastery}</div>${c.awaken ? `<h4>${T('awakening')}</h4><div>${N(D.AWAKENINGS[c.awaken].name)}</div>` : ''}
    ${sets ? `<h4>${T('sets')}</h4><div>${sets}</div>` : ''}<h4>${T('presets')}</h4>${pres}</div>
    <div><h4>${T('derived')}</h4><div class="stgrid">${stats.map(([k, v]) => `<div><span>${stLabel(k)}</span><b>${v}</b></div>`).join('')}</div></div></div>`
  };
};
acts.ap = d => { const c = C0(); if (c.ap <= 0) return; const n = Math.max(1, Math.min(c.ap, parseInt(d.n) || 1)); c.ap -= n; c.attr[d.k] = Math.round((c.attr[d.k] + n) * 10) / 10; SB.Game.recalc(); UI.render(); };
acts.para = d => { const c = C0(); if ((c.para.pts.free || 0) <= 0 || (c.para.pts[d.k] || 0) >= 50) return; c.para.pts.free--; c.para.pts[d.k] = (c.para.pts[d.k] || 0) + 1; SB.Game.recalc(); UI.render(); };
acts.respec = () => { const c = C0(), cost = c.lv * 40; if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; const B = D.CLASSES[c.cls]; c.attr = Object.assign({}, B.base); for (const k in B.grow) c.attr[k] += B.grow[k] * (c.lv - 1); c.ap = 4 * (c.lv - 1); SB.Game.recalc(); UI.render(); };
acts.psave = d => { const c = C0(); const eq = {}; for (const k in c.equip) eq[k] = c.equip[k].uid; c.presets[+d.i] = { hb: U.clone(c.hotbar), eq }; UI.toast(T('saved'), '#7f7'); UI.render(); };
acts.pload = d => { const c = C0(), pr = c.presets[+d.i]; if (!pr) return; c.hotbar = U.clone(pr.hb); for (const s in pr.eq) { const idx = c.inv.findIndex(x => x && x.uid === pr.eq[s]); if (idx >= 0 && c.inv[idx].kind === 'gear' && c.lv >= reqLv(c.inv[idx])) UI.equip(idx); } SB.Game.recalc(); UI.dirty = true; UI.render(); };

panels.skills = function () {
  const c = C0(), cl = D.CLASSES[c.cls]; const list = cl.skills.concat([D.SINS[c.sin].skill]);
  const hb = c.hotbar.map((h, i) => `<div class="hbs" data-hbdrop="${i}">${i + 1}: ${h ? (h.t === 'skill' ? IC('skill:' + h.id, 'm') + ' ' + N(D.SKILLS[h.id].name) : IC('con:' + h.id, 'm') + ' ' + N(D.CONS[h.id].name)) + ' ' + btn('hbclr', '✕', `data-i="${i}"`, 'sm') : '<span class="dim">—</span>'}</div>`).join('');
  const rows = list.map(id => { const s = D.SKILLS[id], lv = c.skillLv[id] || 0, q = C.skillParams(s, Math.max(1, lv)); const locked = c.lv < s.lv && !lv;
    return `<div class="skill ${lv ? '' : 'lock'}"><div class="sic" ${lv ? `draggable="true" data-drag="skill" data-id="${id}"` : ''}>${IC('skill:' + id, 'l')}</div><div class="sinfo"><b>${N(s.name)}</b> <span class="dim">Lv ${lv}/5 · MP ${s.mp} · CD ${(s.cd * (1 - 0.04 * Math.max(0, lv - 1))).toFixed(1)}s ${s.ele ? '· ' + s.ele : ''}</span><div class="dim">${N(s.desc)}</div><div class="dim">×${(q.mulL || 0).toFixed(2)} ${lv >= 3 ? '★' + T('mod') : ''}</div></div>
    <div class="sbt">${locked ? `<span class="bad">${T('unlock_lv', { n: s.lv })}</span>` : (lv < 5 ? btn('slv', lv ? '+' : T('learn'), `data-id="${id}"`, 'sm') : '<span class="good">MAX</span>')}${lv ? `<select data-c="hb_skill" data-id="${id}"><option value="">${T('assign_hb')}</option>${[...Array(10).keys()].map(i => `<option value="${i}">${i + 1}</option>`).join('')}</select>` : ''}</div></div>`; }).join('');
  const pas = cl.passives.map(id => { const p = D.PASSIVES[id], lv = c.passives[id] || 0; return `<div class="skill"><div class="sinfo"><b>${N(p.name)}</b> <span class="dim">${lv}/${p.max}</span><div class="dim">${N(p.desc)}</div></div><div class="sbt">${lv < p.max ? btn('plv', '+', `data-id="${id}"`, 'sm') : 'MAX'}</div></div>`; }).join('');
  return { title: T('skills') + ' — ' + T('sp') + ': ' + c.sp, html: `${rows}<h4>${T('passives')}</h4>${pas}<h4>${T('hotbar')} <span class="dim sm">${T('drag_hint')}</span></h4><div class="hbrow">${hb}</div><div class="btns">${btn('respecsk', T('respec_sk') + ' (' + c.lv * 30 + 'g)', '', 'sm')}</div>` };
};
acts.slv = d => { const c = C0(); if (c.sp <= 0) { UI.toast(T('no_sp'), '#f88'); return; } const id = d.id, s = D.SKILLS[id]; if (c.lv < s.lv) return; c.sp--; c.skillLv[id] = (c.skillLv[id] || 0) + 1; UI.render(); };
acts.plv = d => { const c = C0(); if (c.sp <= 0) { UI.toast(T('no_sp'), '#f88'); return; } const p = D.PASSIVES[d.id]; if ((c.passives[d.id] || 0) >= p.max) return; c.sp--; c.passives[d.id] = (c.passives[d.id] || 0) + 1; SB.Game.recalc(); UI.render(); };
acts.hb_skill = (d, e, v) => { if (v === '') return; C0().hotbar[+v] = { t: 'skill', id: d.id }; UI.dirty = true; UI.render(); };
acts.hbclr = d => { C0().hotbar[+d.i] = null; UI.dirty = true; UI.render(); };
acts.respecsk = () => { const c = C0(), cost = c.lv * 30; if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; c.sp = c.lv - 1 + Object.values(c.passives).reduce((a, b) => a + b, 0) + Object.keys(c.skillLv).reduce((a, k) => a + Math.max(0, c.skillLv[k] - 1), 0); c.passives = {}; for (const k in c.skillLv) c.skillLv[k] = 1; SB.Game.recalc(); UI.render(); };

panels.quest = function () {
  const c = C0(); let h = `<h4>${T('active_q')}</h4>`; let any = false;
  for (const qid in c.q.active) { const q = D.QUESTS[qid]; if (!q) continue; any = true; const pr = SB.Q.prog(qid), g = q.obj.n, rd = pr >= g; h += `<div class="quest"><b>${q.main ? '★ ' : ''}${N(q.name)}</b><div class="dim">${N(q.desc)}</div><div>${Math.min(pr, g)}/${g} ${rd ? btn('qclaim', T('claim'), `data-id="${qid}"`, 'sm good') : ''}</div><div class="dim">${rewText(q.rew)}</div></div>`; }
  if (!any) h += `<div class="dim">—</div>`;
  h += `<h4>${T('avail_q')}</h4>`; let av = false;
  for (const qid in D.QUESTS) { const q = D.QUESTS[qid]; if (q.main || c.q.active[qid] || (!q.daily && !q.weekly && c.q.done[qid])) continue; if (q.daily && c.q.dailyKey === U.today()) continue; if (q.weekly && c.q.weeklyKey === U.weekKey()) continue; av = true; h += `<div class="quest"><b>${q.daily ? '[D] ' : q.weekly ? '[W] ' : ''}${N(q.name)}</b><div class="dim">${N(q.desc)}</div>${btn('qacc', T('accept'), `data-id="${qid}"`, 'sm')}<div class="dim">${rewText(q.rew)}</div></div>`; }
  if (!av) h += `<div class="dim">—</div>`;
  return { title: T('quests'), html: h };
};
function rewText(r) { const o = []; if (r.gold) o.push(r.gold + 'g'); if (r.xp) o.push(r.xp + ' EXP'); if (r.cons) for (const k in r.cons) o.push(r.cons[k] + '× ' + N(D.CONS[k].name)); if (r.mats) for (const k in r.mats) o.push(r.mats[k] + '× ' + N(D.MATS[k])); return o.join(' · '); }
acts.qclaim = d => { SB.Q.claim(d.id); UI.render(); };
acts.qacc = d => { SB.Q.accept(d.id); UI.render(); };

panels.codex = function () {
  const c = C0(), tab = UI.tab.cx || 'mon'; const tabs = ['mon', 'boss', 'item', 'ach', 'rank', 'zone'];
  let h = `<div class="bar">${tabs.map(x => `<button class="b sm ${tab === x ? 'act' : ''}" data-a="cxt" data-t="${x}">${T('cx_' + x)}</button>`).join('')}</div>`;
  if (tab === 'mon') { h += `<div class="list">`; for (const id in D.ENEMIES) { const d = D.ENEMIES[id], n = c.codex.mon[id] || 0; h += `<div class="cxrow ${n ? '' : 'dim'}"><b>${n ? E(N(d.name)) : '???'}</b> ${n ? `<span class="dim">${T('killed')}: ${n} · ${T('drops')}: ${Object.keys(d.mats).map(m => N(D.MATS[m])).join(', ')} · ${T('weak')}: ${d.weak ? d.weak.join(', ') : '-'}</span>` : ''}</div>`; } h += '</div>'; }
  else if (tab === 'boss') { h += `<div class="list">`; for (const id in D.BOSSES) { const b = D.BOSSES[id], n = c.codex.mon[id] || 0; h += `<div class="cxrow ${n ? '' : 'dim'}"><b>${n ? E(N(b.name)) : '???'}</b> ${n ? `<span class="dim">${T('killed')}: ${n} · ${T('weak')}: ${b.weak.join(', ')} · ${SB.bossDropText ? SB.bossDropText(b) : b.uniques.map(u => N(D.UNIQUES[u].name)).join(', ')}</span>` : `<span class="dim">${T('unknown')}</span>`}</div>`; } h += `<div class="dim">${T('pity')}: ${c.pity.boss}/3</div></div>`; }
  else if (tab === 'item') { const all = D.baseItems.length + Object.keys(D.UNIQUES).length; const got = Object.keys(c.codex.item).length; h += `<div class="dim">${got}/${all}</div><div class="list">`; for (const b of D.baseItems) { const r = c.codex.item[b.id]; h += `<div class="cxrow ${r ? '' : 'dim'}">${r ? `<span style="color:${D.RARITY[r].color}">${E(N(b.name))}</span>` : '???'}</div>`; } for (const u in D.UNIQUES) { const r = c.codex.item[u]; h += `<div class="cxrow ${r ? '' : 'dim'}">${r ? `<span style="color:${D.RARITY[D.UNIQUES[u].rar].color}">${E(N(D.UNIQUES[u].name))}</span>` : '??? (' + T('unique') + ')'}</div>`; } h += '</div>'; }
  else if (tab === 'zone') { h += `<div class="list">`; for (const z in D.ZONES) h += `<div class="cxrow ${c.codex.zone[z] ? '' : 'dim'}">${c.codex.zone[z] ? E(N(D.ZONES[z].name)) : '???'}</div>`; h += '</div>'; }
  else if (tab === 'ach') { h += `<div class="list">`; for (const a of D.ACH) { const v = c.stats[a.stat] || 0, done = c.ach[a.id]; if (a.secret && !done) { h += `<div class="cxrow dim">??? (${T('secret')})</div>`; continue; } h += `<div class="cxrow ${done ? 'good' : ''}"><b>${done ? '✓ ' : ''}${N(a.name)}</b> <span class="dim">${Math.min(v, a.goal)}/${a.goal} · ${a.gold}g</span></div>`; } h += '</div>'; }
  else if (tab === 'rank') { const rk = SB.ls.get('sb_rank', {}); h += `<div class="warn">${T('rank_note')}</div>`; const boards = Object.keys(rk); if (!boards.length) h += `<div class="dim">—</div>`; boards.forEach(b => { h += `<h4>${b.startsWith('boss_') ? N(D.BOSSES[b.slice(5)].name) + ' (' + T('time') + ')' : b === 'arena' ? T('arena') + ' (' + T('time') + ')' : T('dps_rank')}</h4>`; rk[b].forEach((e, i) => { h += `<div class="cxrow">${i + 1}. ${E(e.name)} — <b>${e.v}${b.startsWith('boss_') || b === 'arena' ? 's' : ''}</b> <span class="dim">${N(D.DIFFS[e.diff || 0])} · ${e.date}</span></div>`; }); }); }
  return { title: T('codex'), html: h };
};
acts.cxt = d => { UI.tab.cx = d.t; UI.render(); };

/* ---- NPC panels ---- */
function regenShop() {
  const c = C0(), key = U.today() + ':' + Math.floor(c.lv / 3);
  if (UI.shopKey === key && UI.shopStock) return; UI.shopKey = key; const rr = SB.makeRng((c.seed ^ U.today()) >>> 0); const old = SB.rng; SB.rng = rr; UI.shopStock = [];
  for (const s of ['weapon', 'weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory']) { const it = SB.genItem(Math.max(1, c.lv + R.i(-1, 2)), { slot: s, bonus: 0.2 }); UI.shopStock.push(it); }
  SB.rng = old;
}
panels.npc_vendor = function () {
  const c = C0(); regenShop(); const tab = UI.tab.shop || 'buy';
  let h = `<div class="bar"><button class="b sm ${tab === 'buy' ? 'act' : ''}" data-a="shopt" data-t="buy">${T('buy')}</button><button class="b sm ${tab === 'sell' ? 'act' : ''}" data-a="shopt" data-t="sell">${T('sell')}</button></div>`;
  if (tab === 'buy') {
    h += `<h4>${T('supplies')}</h4><div class="shoprow">`; for (const id of ['hp_s', 'hp_m', 'hp_l'].concat(c.lv > 30 ? ['hp_g'] : [], c.lv >= 100 ? ['hp_x'] : [], ['mp_s', 'mp_m'], c.lv > 30 ? ['mp_l'] : [], c.lv >= 100 ? ['mp_g'] : [], ['scroll'])) { const d = D.CONS[id]; h += `<div class="shopitem"><span style="color:${d.col}">${IC('con:' + id, 'm')}</span> ${N(d.name)} <b>${d.price}g</b> ${btn('buyc', T('buy'), `data-id="${id}"`, 'sm')}</div>`; } h += '</div>';
    h += `<h4>${T('gear_stock')}</h4><div class="shoprow">`; UI.shopStock.forEach((it, i) => { if (it.sold) return; h += `<div class="shopitem">${slotHtml(it)}<span style="color:${D.RARITY[it.rar].color}">${E(SB.itemName(it))}</span> <b>${SB.itemValue(it) * 3}g</b> ${btn('buyg', T('buy'), `data-i="${i}"`, 'sm')}</div>`; }); h += '</div>';
  } else {
    h += `<div class="btns">${btn('sellall', T('sell_low'), '', 'sm')}</div><div class="grid">` + invSlots(c).map((it, i) => slotHtml(it, `data-a="sellone" data-i="${i}"`)).join('') + `</div><div class="dim">${T('click_sell')}</div>`;
  }
  return { title: T('npc_vendor'), html: h };
};
acts.shopt = d => { UI.tab.shop = d.t; UI.render(); };
acts.buyc = d => { const c = C0(), p = D.CONS[d.id].price; if (c.gold < p) { UI.toast(T('no_gold'), '#f88'); return; } if (!SB.addItem(c, SB.cons(d.id, 1))) { UI.toast(T('inv_full'), '#f88'); return; } c.gold -= p; UI.dirty = true; UI.render(); };
acts.buyg = d => { const c = C0(), it = UI.shopStock[+d.i], p = SB.itemValue(it) * 3; if (c.gold < p) { UI.toast(T('no_gold'), '#f88'); return; } if (!SB.addItem(c, it)) { UI.toast(T('inv_full'), '#f88'); return; } c.gold -= p; it.sold = true; c.codex.item[it.uniq || it.base] = Math.max(c.codex.item[it.uniq || it.base] || 0, it.rar); UI.render(); };
acts.sellone = d => { sellItem(+d.i, true); UI.render(); };
acts.sellall = () => { const c = C0(); c.inv.forEach((it, i) => { if (it && it.kind === 'gear' && it.rar <= 2 && !it.lock) sellItem(i, true); }); UI.render(); };

panels.npc_smith = function () {
  const c = C0(), tab = UI.tab.sm || 'up'; const tabs = ['up', 'reroll', 'salv', 'craft'];
  let h = `<div class="bar">${tabs.map(x => `<button class="b sm ${tab === x ? 'act' : ''}" data-a="smt" data-t="${x}">${T('sm_' + x)}</button>`).join('')}<span class="dim">✨ ${SB.countOf(c, 'mat', 'essence')} · 💠 ${SB.countOf(c, 'mat', 'sinshard')}</span></div>`;
  if (tab === 'up' || tab === 'reroll') {
    const gl = gearList(); h += `<div class="grid sm">` + gl.map(x => slotHtml(x.it, `data-a="smsel" data-u="${x.it.uid}"`, UI.st.smSel === x.it.uid ? 'sel' : '')).join('') + `</div>`;
    const it = UI.st.smSel && findItem(UI.st.smSel);
    if (it && it.kind === 'gear') {
      h += `<div class="tipbox">${UI.tip(it)}</div>`;
      if (tab === 'up') { if (it.up >= 10) h += `<div class="good">MAX</div>`; else { const ch = D.UPG_CHANCE[it.up], cost = Math.round((50 + it.ilvl * 8) * Math.pow(it.up + 1, 1.5)), es = 1 + it.up; h += `<div>${T('upg_to')} +${it.up + 1}: <b>${Math.round(ch * 100)}%</b> · ${cost}g · ${es} ${IC('mat:essence','s')}</div><div class="warn">${it.up >= 6 ? T('upg_risk') : T('upg_safe')}</div>${UI.upBoostHtml(it)}${btn('doup', T('upgrade'), '')}`; } }
      else { h += it.aff.length ? it.aff.map((a, i) => `<div class="aff">${stLabel(a.stat)} ${fmtv(a.stat, a.val)} ${a.type !== 'uniq' ? btn('doreroll', T('reroll') + ' (' + (100 + it.ilvl * 10) + 'g · 3)', `data-i="${i}"`, 'sm') : ''}</div>`).join('') : `<div class="dim">${T('no_affix')}</div>`; }
    }
  } else if (tab === 'salv') {
    h += `<div class="btns">${btn('salvlow', T('salv_low'), '', 'sm')}</div><div class="grid">` + invSlots(c).map((it, i) => slotHtml(it && it.kind === 'gear' ? it : null, `data-a="salvone" data-i="${i}"`)).join('') + `</div><div class="dim">${T('click_salv')}</div>`;
  } else {
    h += D.RECIPES.filter(r => (!r.secret || c.codex.mon.wrath_titan) && (!r.minLv || c.lv >= r.minLv)).map(r => { const out = r.out ? D.CONS[r.out] : null; const name = out ? N(out.name) : T('forge') + ' ' + N(D.WTYPE[r.forge].name); const mats = Object.keys(r.mats).map(m => { const have = SB.countOf(c, 'mat', m); return `<span class="${have >= r.mats[m] ? 'good' : 'bad'}">${IC("mat:" + m, "s")} ${r.mats[m]} (${have})</span>`; }).join(' '); return `<div class="shopitem"><b>${out ? IC('con:' + r.out, 'm') : IC('ui:anvil', 'm')} ${name}</b> ${mats} <b>${r.gold}g</b> ${btn('craft', T('craft'), `data-id="${r.id}"`, 'sm')}</div>`; }).join('');
  }
  return { title: T('npc_smith'), html: h };
};
acts.smt = d => { UI.tab.sm = d.t; UI.render(); }; acts.smsel = d => { UI.st.smSel = d.u; UI.render(); };
/* optional boosters: tier ore (+12% success, 1+up ore) and a tier rune (a failed +7..+10 does not lose a level) */
UI.upTier = it => D.tierOfLv ? D.tierOfLv(it.ilvl) : 0;
UI.upBoostHtml = it => { const c = C0(), t = UI.upTier(it), ore = 'ore_' + t, rn = 'rune_' + t; if (!D.MATS[ore]) return ''; const need = 1 + it.up, ho = SB.countOf(c, 'mat', ore), hr = SB.countOf(c, 'mat', rn);
  return `<div class="sm">${btn('upore', (UI.st.upOre ? '☑ ' : '☐ ') + T('upg_ore', { n: need }) + ' (' + ho + ')', '', 'sm')} ${IC('mat:' + ore, 's')} ${N(D.MATS[ore])}</div><div class="sm">${btn('uprune', (UI.st.upRune ? '☑ ' : '☐ ') + T('upg_rune') + ' (' + hr + ')', '', 'sm')} ${IC('mat:' + rn, 's')} ${N(D.MATS[rn])}</div>`; };
acts.upore = () => { UI.st.upOre = !UI.st.upOre; UI.render(); }; acts.uprune = () => { UI.st.upRune = !UI.st.upRune; UI.render(); };
UI.upgInfo = it => ({ ch: D.UPG_CHANCE[it.up], cost: Math.round((50 + it.ilvl * 8) * Math.pow(it.up + 1, 1.5)), es: 1 + it.up });
UI.findItem = uid => findItem(uid);
acts.doup = () => {
  const c = C0(), it = findItem(UI.st.smSel); if (!it || it.up >= 10) return; const { cost, es } = UI.upgInfo(it);
  if (c.gold < cost || SB.countOf(c, 'mat', 'essence') < es) { UI.toast(T('no_mats'), '#f88'); return; }
  c.gold -= cost; SB.takeOf(c, 'mat', 'essence', es);
  let ch = D.UPG_CHANCE[it.up], prot = false; const t = UI.upTier(it), ore = 'ore_' + t, rn = 'rune_' + t;
  if (UI.st.upOre && SB.countOf(c, 'mat', ore) >= 1 + it.up) { SB.takeOf(c, 'mat', ore, 1 + it.up); ch = Math.min(1, ch + 0.12); }
  if (UI.st.upRune && SB.countOf(c, 'mat', rn) >= 1) { SB.takeOf(c, 'mat', rn, 1); prot = true; }
  if (Math.random() < ch) { it.up++; UI.toast(T('upg_ok') + ' +' + it.up, '#7f7'); SB.stat('upgrades'); SB.Q.check(); } else { if (it.up >= 7 && !prot && !(c.ward > 0 && (c.ward--, true))) { it.up--; UI.toast(T('upg_fail_down'), '#f88'); } else UI.toast(T('upg_fail'), '#f88'); }
  SB.Game.recalc(); UI.render();
};
acts.doreroll = d => { const c = C0(), it = findItem(UI.st.smSel); if (!it) return; const cost = 100 + it.ilvl * 10; if (c.gold < cost || SB.countOf(c, 'mat', 'essence') < 3) { UI.toast(T('no_mats'), '#f88'); return; } const i = +d.i, old = it.aff[i]; c.gold -= cost; SB.takeOf(c, 'mat', 'essence', 3); const used = it.aff.map(a => a.stat); const n = SB.rollAffix(it.slot, it.ilvl, used, old.type); if (n) it.aff[i] = n; SB.Game.recalc(); UI.render(); };
acts.salvone = d => { salvage(+d.i); UI.render(); };
acts.salvlow = () => { const c = C0(); c.inv.forEach((it, i) => { if (it && it.kind === 'gear' && it.rar <= 2 && !it.lock) salvage(i); }); UI.render(); };
acts.craft = d => {
  const c = C0(), r = D.RECIPES.find(x => x.id === d.id); if (c.gold < r.gold) { UI.toast(T('no_gold'), '#f88'); return; }
  for (const m in r.mats) if (SB.countOf(c, 'mat', m) < r.mats[m]) { UI.toast(T('no_mats'), '#f88'); return; }
  let it; if (r.out) it = SB.cons(r.out, 1); else it = SB.genItem(c.lv + 3, { rar: 4, slot: 'weapon', wtype: r.forge });
  if (!SB.addItem(c, it)) { UI.toast(T('inv_full'), '#f88'); return; }
  c.gold -= r.gold; for (const m in r.mats) SB.takeOf(c, 'mat', m, r.mats[m]); SB.stat('crafts'); UI.toast(T('crafted') + ': ' + SB.itemName(it), '#7f7'); UI.render();
};

function stashClick(src, i) {
  const c = C0(); let it;
  if (src === 'inv') { it = c.inv[+i]; if (!it) return; if (SB.addToList(c.stash, SB.STASH_SIZE, it)) c.inv[+i] = null; else UI.toast(T('stash_full'), '#f88'); }
  else if (src === 'st') { it = c.stash[+i]; if (!it) return; if (SB.addItem(c, it)) c.stash[+i] = null; else UI.toast(T('inv_full'), '#f88'); }
  UI.render();
}
panels.npc_stash = function () {
  const c = C0();
  return { title: T('npc_stash'), html: `<h4>${T('inventory')}</h4><div class="grid">${invSlots(c).map((it, i) => slotHtml(it, `data-a="sel" data-src="inv" data-i="${i}"`)).join('')}</div><h4>${T('stash')}</h4><div class="grid">${c.stash.map((it, i) => slotHtml(it, `data-a="stc" data-i="${i}"`)).join('')}</div><div class="dim">${T('click_move')}</div>` };
};
panels.stash = panels.npc_stash;
acts.stc = d => stashClick('st', d.i);
UI.open_stash = () => { UI.open('npc_stash'); };

panels.gate = function (a) {
  const c = C0(), s = UI.st.pt = UI.st.pt || { dd: 0, wd: 0, ch: false }; a = a || { k: 'all' }; const K = a.k || 'all';
  const dsel = (k, max) => [0, 1, 2].map(i => `<button class="b sm ${s[k] === i ? 'act' : ''}" ${i > max ? 'disabled' : ''} data-a="pdiff" data-k="${k}" data-v="${i}">${N(D.DIFFS[i])}</button>`).join('');
  const dz = D.ZONES.dungeon, wz = D.ZONES.world; let h = '';
  const chk = `<label><input type="checkbox" data-c="pch" ${s.ch ? 'checked' : ''}> ${T('challenge')}</label> `;
  if (K === 'dungeon' || K === 'all') h += `<h4>${N(dz.name)} <span class="dim">Lv ${D.BOSSES[dz.boss].lv[s.dd]}</span></h4><div>${dsel('dd', c.unlock.diff.dungeon)}</div><div class="dim">${T('dungeon_desc')} · ${N(D.BOSSES[dz.boss].name)} · ${T('weak')}: ${D.BOSSES[dz.boss].weak.join(', ')}</div>
    ${chk}${c.lv >= dz.req ? btn('gdun', T('enter'), '', '') : `<span class="bad">${T('unlock_lv', { n: dz.req })}</span>`}`;
  if (K === 'trial' || K === 'all') {
    const list = Object.keys(D.BOSSES).filter(k => D.BOSSES[k].trial && (!a.boss || a.boss === k));
    h += `<h4>${T('trials')}</h4><div class="dim sm">${T('trials_desc')}</div>${K === 'trial' ? `<div>${dsel('dd', c.unlock.diff.dungeon)}</div>${chk}` : ''}<div class="btns">${list.map(k => { const b = D.BOSSES[k]; return `<button class="b sm" data-a="gtrial" data-b="${k}" ${c.lv >= b.lv[0] - 2 ? '' : 'disabled'}>${IC('sin:' + b.sin, 's')} ${N(b.name)} <span class="dim">Lv ${b.lv[s.dd]}</span></button>`; }).join('')}</div>`;
  }
  if (K === 'world' || K === 'all') {
    const wl = Object.keys(D.BOSSES).filter(k => D.BOSSES[k].world && (!a.boss || a.boss === k));
    h += `<h4>${T('worldb')}</h4><div class="dim sm">${T('world_desc')}</div><div>${dsel('wd', c.unlock.diff.world)}</div>${K === 'world' ? chk : ''}<div class="btns">${wl.map(k => { const b = D.BOSSES[k]; return `<button class="b sm" data-a="gworld" data-b="${k}" ${c.lv >= b.lv[0] - 2 ? '' : 'disabled'}>${IC('sin:' + b.sin, 's')} ${N(b.name)} <span class="dim">Lv ${b.lv[s.wd]} · ${T('weak')}: ${b.weak.join(', ')}</span></button>`; }).join('')}</div>`;
  }
  const title = K === 'dungeon' ? N(dz.name) : K === 'world' ? (a.boss ? N(D.BOSSES[a.boss].name) : T('worldb')) : K === 'trial' ? T('trials') : T('gate');
  return { title, html: h };
};
panels.npc_portal = () => panels.gate({ k: 'all' });

/* ---------- world map (graph of all maps; walking only, no teleport) ---------- */
const THI = th => (SB.Tiles && SB.Tiles.themeInfo && SB.Tiles.themeInfo[th]) || null;
const thCol = th => { const t = THI(th), f = D.THEME_INFO && D.THEME_INFO[th]; return (t && t.ground) || (f && f.f) || '#6a5a44'; };
const thAcc = th => { const t = THI(th), f = D.THEME_INFO && D.THEME_INFO[th]; return (t && t.accent) || (f && f.ac) || '#e0b050'; };
const thName = th => { const t = THI(th); return t && t.name ? N(t.name) : th; };
panels.worldmap = function () {
  const c = C0(), cur = G.zone, sel = (UI.st.wm && D.ZONES[UI.st.wm]) ? UI.st.wm : (D.ZONES[cur] && D.ZONES[cur].grid ? cur : 'town');
  const ids = Object.keys(D.ZONES).filter(id => D.ZONES[id].grid), vis = id => !!c.codex.zone[id] || id === cur;
  const CX = 100, CY = 82, ox = 4.5 * CX, oy = 3.6 * CY, pos = id => { const g = D.ZONES[id].grid; return [ox + g[0] * CX, oy + g[1] * CY]; };
  let svg = `<svg viewBox="0 0 ${9 * CX} ${7.3 * CY}" class="wmap" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-height:52vh;background:#0d0a07;border:1px solid #3a2e22">`;
  const drawn = {};
  for (const id of ids) for (const l of D.ZONES[id].links || []) { const k = [id, l.to].sort().join('|'); if (drawn[k] || !D.ZONES[l.to] || !D.ZONES[l.to].grid) continue; drawn[k] = 1; const a = pos(id), b = pos(l.to), both = vis(id) && vis(l.to); svg += `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${both ? '#c9a45c' : '#4a3d2c'}" stroke-width="${both ? 3 : 2}" ${both ? '' : 'stroke-dasharray="4 4"'}/>`; }
  for (const id of ids) {
    const Z = D.ZONES[id], [x, y] = pos(id), v = vis(id), locked = Z.req && c.lv > 0 && c.lv < Z.req, isCur = id === cur, isSel = id === sel, r = id === 'town' ? 21 : 16;
    const fill = v ? thCol(Z.theme || 'town') : '#2a2218', stroke = isCur ? '#fff' : isSel ? '#ffd23f' : v ? thAcc(Z.theme || 'town') : '#4a3d2c';
    svg += `<g ${v ? `data-a="wmsel" data-z="${id}" style="cursor:pointer"` : ''}>`;
    if (isCur) svg += `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 3"><animate attributeName="r" values="${r + 4};${r + 9};${r + 4}" dur="1.6s" repeatCount="indefinite"/></circle>`;
    svg += `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isSel || isCur ? 3 : 2}" ${v ? '' : 'opacity=".7"'}/>`;
    if (id === 'town') svg += `<path d="M${x - 8} ${y + 6}v-9l4 3 4-6 4 6 4-3v9z" fill="#2a241f"/>`;
    else if (!v) svg += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" fill="#8a7a62">?</text>`;
    if (locked) svg += `<text x="${x}" y="${y + 5}" text-anchor="middle" font-size="13" fill="#ff7a7a">&#128274;</text>`;
    if (Z.inst && Z.inst.length) svg += `<path d="M${x + r - 2} ${y - r - 6}l6 6-6 6-6-6z" fill="#ff9d2e" stroke="#000" stroke-width="1"/>`;
    svg += `<text x="${x}" y="${y + r + 14}" text-anchor="middle" font-size="13" fill="${v ? '#f1e6cf' : '#7a6e5c'}" stroke="#000" stroke-width="2.5" paint-order="stroke">${v ? E(N(Z.name)) : '???'}</text>`;
    if (Z.lv) svg += `<text x="${x}" y="${y + r + 27}" text-anchor="middle" font-size="11" fill="${locked ? '#ff7a7a' : '#a89a80'}" stroke="#000" stroke-width="2" paint-order="stroke">Lv ${Z.lv[0]}-${Z.lv[1]}</text>`;
    svg += `</g>`;
  }
  svg += `</svg>`;
  // info for the selected map
  const Z = D.ZONES[sel]; let info = '';
  if (Z) {
    const v = vis(sel), locked = Z.req && c.lv < Z.req;
    info = `<div class="shopitem" style="display:block"><b>${v ? E(N(Z.name)) : '???'}</b> ${Z.lv ? `<span class="dim">Lv ${Z.lv[0]}-${Z.lv[1]}</span>` : ''} ${sel === cur ? `<span class="good">${T('wm_here')}</span>` : ''} ${locked ? `<span class="bad">${T('unlock_lv', { n: Z.req })}</span>` : ''}`;
    if (v) {
      info += `<div class="dim sm">${T('wm_theme')}: ${E(thName(Z.theme))}${Z.hazard ? ' · ' + T('wm_hazard') + ': ' + E(String(Z.hazard)) : ''}</div>`;
      if (Z.mons) info += `<div class="sm">${T('wm_mons')}: ${Z.mons.filter(k => D.ENEMIES[k]).map(k => E(N(D.ENEMIES[k].name))).join(', ')}</div>`;
      if (Z.mini && D.ENEMIES[Z.mini.mon]) info += `<div class="sm">${T('wm_elite')}: ${E(N(D.ENEMIES[Z.mini.mon].name))}</div>`;
      const sd = { n: 'N', s: 'S', e: 'E', w: 'W' };
      info += `<div class="sm">${T('wm_links')}: ${(Z.links || []).map(l => `${sd[l.side] || ''} ${vis(l.to) ? E(N(D.ZONES[l.to].name)) : '???'}`).join(' · ')}</div>`;
      if (Z.inst) info += `<div class="sm" style="color:#ff9d2e">${T('wm_gates')}: ${Z.inst.map(g => E(SB.n(SB.instName ? SB.instName(g) : g.k))).join(', ')}</div>`;
    } else info += `<div class="dim sm">${T('wm_unknown')}</div>`;
    info += `</div>`;
  }
  const legend = `<div class="dim sm">${T('wm_legend')}</div>`;
  return { title: T('worldmap'), html: svg + info + legend };
};
acts.wmsel = d => { UI.st.wm = d.z; UI.render(); };
acts.pdiff = d => { UI.st.pt[d.k] = +d.v; UI.render(); };
acts.pch = (d, e, v) => { UI.st.pt.ch = e.target.checked; };
acts.gdun = () => { const s = UI.st.pt; UI.close(); SB.Game.startDungeon(s.dd, s.ch); };
acts.gtrial = d => { const s = UI.st.pt; UI.close(); SB.Game.enterZone('dungeon', { diff: s.dd, challenge: s.ch, boss: d.b }); };
acts.gworld = d => { const s = UI.st.pt; UI.close(); SB.Game.startWorld(s.wd, s.ch, d && d.b); };

panels.npc_guild = function () {
  const c = C0(), g = c.guild; SB.Q.genBounties(); let rank = 0; D.GUILD_RANKS.forEach((x, i) => { if (g.xp >= x) rank = i; });
  const nx = D.GUILD_RANKS[rank + 1];
  let h = `<div><b>${T('guild_rank')} ${rank + 1}</b> · ${T('guild_xp')} ${g.xp}${nx ? '/' + nx : ''} <div class="dim">${T('guild_note')}</div></div><h4>${T('bounties')}</h4>`;
  g.bounties.forEach((b, i) => { const rd = b.n >= b.goal; h += `<div class="quest"><b>${T('hunt')} ${b.goal}× ${N(D.ENEMIES[b.mon].name)}</b> ${Math.min(b.n, b.goal)}/${b.goal} · ${b.gold}g · ${b.gx} ${T('guild_xp')} ${b.done ? '<span class="good">✓</span>' : rd ? btn('bclaim', T('claim'), `data-i="${i}"`, 'sm') : ''}</div>`; });
  h += `<h4>${T('guild_perks')}</h4>`;
  for (const k in D.GUILD_PERKS) { const p = D.GUILD_PERKS[k], lv = g.perks[k] || 0, cost = 200 * (lv + 1) * (lv + 1); h += `<div class="shopitem"><b>${N(p.name)}</b> ${lv}/${p.max} <span class="dim">${N(p.desc)}</span> ${lv < p.max ? btn('gperk', cost + 'g', `data-k="${k}"`, 'sm') : 'MAX'}</div>`; }
  return { title: T('npc_guild'), html: h };
};
acts.bclaim = d => { const c = C0(), b = c.guild.bounties[+d.i]; if (b.n < b.goal || b.done) return; b.done = true; C.gold(b.gold); c.guild.xp += b.gx; UI.toast('+' + b.gold + 'g', '#ffd23f'); UI.render(); };
acts.gperk = d => { const c = C0(), g = c.guild, lv = g.perks[d.k] || 0, cost = 200 * (lv + 1) * (lv + 1); if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; g.perks[d.k] = lv + 1; SB.Game.recalc(); UI.render(); };

panels.npc_merc = function () {
  const c = C0(), m = c.merc; let h = '';
  if (m) h += `<div class="quest"><b>${N(D.MERCS[m.type].name)}</b> Lv ${c.lv} ${m.down ? '<span class="bad">(' + T('down') + ')</span>' : ''}<div class="dim">${N(D.MERCS[m.type].role)}</div><div class="btns">${['follow', 'attack', 'defend', 'focus', 'retreat'].map(s => `<button class="b sm ${(m.stance || 'follow') === s ? 'act' : ''}" data-a="mstance" data-s="${s}">${T('st_' + s)}</button>`).join('')}</div>${btn('mdis', T('dismiss'), '', 'sm')}</div>`;
  h += `<h4>${T('hire')}</h4>` + Object.keys(D.MERCS).map(k => { const d = D.MERCS[k], cost = 120 + c.lv * 60; return `<div class="shopitem"><b>${N(d.name)}</b> <span class="dim">${N(d.role)}</span> ${btn('hire', cost + 'g', `data-k="${k}"`, 'sm')}</div>`; }).join('') + `<div class="dim">${T('merc_note')}</div>`;
  return { title: T('npc_merc'), html: h };
};
acts.hire = d => { const c = C0(), cost = 120 + c.lv * 60; if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; c.merc = { type: d.k, stance: 'follow', down: false }; UI.toast(T('hired'), '#7f7'); SB.Game.refreshMerc(); UI.render(); };
acts.mdis = () => { C0().merc = null; for (let i = G.ents.length - 1; i >= 0; i--) if (G.ents[i].kind === 'merc') G.ents.splice(i, 1); UI.render(); };
acts.mstance = d => { C0().merc.stance = d.s; UI.render(); };
UI.cycleMerc = function () { const c = C0(); if (!c.merc) return; const l = ['follow', 'attack', 'defend', 'focus', 'retreat']; c.merc.stance = l[(l.indexOf(c.merc.stance || 'follow') + 1) % l.length]; UI.toast(T('merc_stance') + ': ' + T('st_' + c.merc.stance), '#fd8'); };

panels.npc_arena = function () {
  const s = UI.st.ar = UI.st.ar || { cls: 'swordsman', d: 0 };
  return { title: T('npc_arena'), html: `<div class="dim">${T('arena_desc')}</div><h4>${T('bot_class')}</h4><div>${Object.keys(D.CLASSES).map(k => `<button class="b sm ${s.cls === k ? 'act' : ''}" data-a="arc" data-k="${k}">${N(D.CLASSES[k].name)}</button>`).join('')}</div><h4>${T('bot_diff')}</h4><div>${['Easy', 'Medium', 'Hard'].map((x, i) => `<button class="b sm ${s.d === i ? 'act' : ''}" data-a="ard" data-v="${i}">${T('bot_' + i)}</button>`).join('')}</div><div class="btns">${btn('fight', T('fight'), '')}</div>` };
};
acts.arc = d => { UI.st.ar.cls = d.k; UI.render(); }; acts.ard = d => { UI.st.ar.d = +d.v; UI.render(); };
acts.fight = () => { const s = UI.st.ar; UI.close(); SB.Game.startArena(s.cls, s.d); };

panels.npc_quest = panels.quest;
panels.npc_rewards = function () {
  const c = C0(), r = c.rewards; const today = U.today(); const anomaly = r.lastDay && today < r.lastDay;
  let h = anomaly ? `<div class="warn">${T('clock_warn')}</div>` : `<div class="dim">${T('rew_note')}</div>`;
  const row = (id, label, ok, desc) => `<div class="shopitem"><b>${label}</b> <span class="dim">${desc}</span> ${ok && !anomaly ? btn('rclaim', T('claim'), `data-k="${id}"`, 'sm') : '<span class="dim">✓</span>'}</div>`;
  h += row('d', T('rew_daily'), r.dailyKey !== today, '50+ gold, potions');
  h += row('w', T('rew_weekly'), r.weeklyKey !== U.weekKey(), 'gold, ✨');
  h += row('m', T('rew_monthly'), r.monthKey !== U.monthKey(), T('epic_item'));
  [5, 10, 15, 20, 25, 30, 50, 75, 100, 150, 200, 250].forEach(l => { h += row('l' + l, T('rew_mile') + ' Lv' + l, c.lv >= l && !(r.mile && r.mile[l]), T('rare_item')); });
  return { title: T('npc_rewards'), html: h };
};
acts.rclaim = d => {
  const c = C0(), r = c.rewards, k = d.k; if (r.lastDay && U.today() < r.lastDay) return;
  if (k === 'd') { r.dailyKey = U.today(); r.lastDay = U.today(); C.gold(50 + c.lv * 10); SB.addItem(c, SB.cons('hp_m', 3)); }
  else if (k === 'w') { r.weeklyKey = U.weekKey(); C.gold(200 + c.lv * 30); SB.addItem(c, SB.mat('essence', 8)); }
  else if (k === 'm') { r.monthKey = U.monthKey(); SB.addItem(c, SB.genItem(c.lv, { rar: 4 })); }
  else { const l = +k.slice(1); r.mile = r.mile || {}; r.mile[l] = 1; C.gold(l * 50); SB.addItem(c, SB.genItem(c.lv, { rar: 3 })); }
  UI.toast(T('claimed'), '#7f7'); UI.render();
};
panels.npc_awaken = function () {
  const c = C0(); let h = `<div class="dim">${T('awaken_desc')}</div>`;
  if (c.awaken) h += `<div class="good">${N(D.AWAKENINGS[c.awaken].name)}</div>`;
  else if (c.lv >= D.OLD_CAP && c.codex.boss.wrath_titan) h += Object.keys(D.AWAKENINGS).map(k => `<div class="shopitem"><b>${N(D.AWAKENINGS[k].name)}</b> <span class="dim">${Object.keys(D.AWAKENINGS[k].stats).map(s => stLabel(s) + ' ' + fmtv(s, D.AWAKENINGS[k].stats[s])).join(', ')}</span> ${btn('awk', T('awaken'), `data-k="${k}"`, 'sm')}</div>`).join('');
  else h += `<div class="bad">${T('awaken_req')}</div>`;
  return { title: T('npc_awaken'), html: h };
};
acts.awk = d => { const c = C0(); c.awaken = d.k; SB.Game.recalc(); UI.render(); };
panels.dummy = function (e) {
  const dps = e.log.reduce((a, b) => a + b.d, 0) / 5;
  const pres = [['def_0', 0, 0], ['def_1', 40, 0], ['def_2', 120, 0], ['res_50', 0, 50]];
  return { title: T('dummy'), html: `<div>${T('dps')}: <b>${U.fmt(dps)}</b> · ${T('total')}: <b>${U.fmt(e.total)}</b> · DEF ${e.st.def}</div><div class="btns">${pres.map(p => `<button class="b sm" data-a="dsetp" data-d="${p[1]}" data-r="${p[2]}">${T(p[0])}</button>`).join('')}${btn('dreset', T('reset'), '', 'sm')}${btn('dsave', T('save_rank'), '', 'sm')}</div><div class="dim">${T('dummy_note')}</div>` };
};
acts.dsetp = d => { const e = UI.arg; e.st.def = +d.d; e.st.mdef = +d.d; for (const k of ['Fire', 'Ice', 'Lightning', 'Dark', 'Light']) e.st['res' + k] = +d.r; UI.render(); };
acts.dreset = () => { const e = UI.arg; e.total = 0; e.log.length = 0; UI.render(); };
acts.dsave = () => { const e = UI.arg; const dps = Math.round(e.log.reduce((a, b) => a + b.d, 0) / 5); if (dps > 0) { SB.rankAdd('dps', { v: dps }, false); UI.toast(T('saved'), '#7f7'); } };
panels.death = function () { return { title: T('you_died'), html: `<div class="center"><h2 style="color:#e55">${T('you_died')}</h2><div class="dim">${T('death_note')}</div>${btn('respawn', T('respawn'), '')}</div>` }; };
acts.respawn = () => { UI.close(true); SB.Game.respawn(); };
acts.close = () => UI.close();

/* ---- pause menu & settings ---- */
panels.menu = function () {
  const s = SB.settings, tab = UI.tab.menu || 'main';
  let h = `<div class="bar">${['main', 'settings', 'keys', 'save'].map(x => `<button class="b sm ${tab === x ? 'act' : ''}" data-a="mt" data-t="${x}">${T('mt_' + x)}</button>`).join('')}</div>`;
  const chk = (k, l) => `<label class="srow"><input type="checkbox" data-c="setb" data-k="${k}" ${s[k] ? 'checked' : ''}> ${T(l)}</label>`;
  const sel = (k, opts) => `<select data-c="sets" data-k="${k}">${opts.map(o => `<option value="${o[0]}" ${String(s[k]) === String(o[0]) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  if (tab === 'main') h += `<div class="btns col">${btn('resume', T('resume'))}${btn('savenow', T('save_now'))}${btn('quit', T('quit_title'))}</div><div class="dim">${SB.Save.persistent ? T('save_ok') : '<span class="bad">' + T('save_mem') + '</span>'}</div><div class="dim">${T('controls_help')}</div>`;
  else if (tab === 'settings') h += `<div class="srow">${T('language')}: ${sel('lang', [['th', 'ไทย'], ['en', 'English']])}</div><div class="srow">${T('quality')}: ${sel('quality', [['high', T('q_high')], ['med', T('q_med')], ['low', T('q_low')]])}</div><div class="srow">${T('ui_scale')}: ${sel('uiScale', [[0.85, '85%'], [1, '100%'], [1.2, '120%'], [1.4, '140%']])}</div><div class="srow">${T('zoom')}: <button data-a="zoomset" data-v="-1">&minus;</button> <button data-a="zoomset" data-v="0">Auto</button> <button data-a="zoomset" data-v="1">+</button> <span style="opacity:.7">${(SB.G && SB.G.zoomScale) || ''}x</span></div><div class="srow">${T('colorblind')}: ${sel('cb', [['none', T('none')], ['p', 'Protanopia'], ['d', 'Deuteranopia'], ['t', 'Tritanopia']])}</div><div class="srow">${T('loot_filter')}: ${sel('lootMin', D.RARITY.slice(1).map((r, i) => [i + 1, N(r)]))}</div>${chk('contrast', 's_contrast')}${chk('shake', 's_shake')}${chk('flash', 's_flash')}${chk('particles', 's_part')}${chk('dmgNums', 's_dmg')}${chk('hitstop', 's_hitstop')}${chk('aimAssist', 's_aim')}${chk('touch', 's_touch')}${chk('fps', 's_fps')}${chk('mini', 's_mini')}`;
  else if (tab === 'keys') h += `<div class="keys">${Object.keys(SB.DEFAULT_KEYS).map(a => `<div class="krow"><span>${T('k_' + a)}</span><button class="b sm" data-a="rebind" data-k="${a}">${UI.rebinding === a ? '…' : SB.keyLabel(SB.key(a))}</button></div>`).join('')}</div>${btn('keyreset', T('reset'), '', 'sm')}<div class="dim">${T('mouse_help')}</div>`;
  else h += `<div class="dim">${T('export_note')}</div><div class="btns">${btn('export', T('export_copy'), '', 'sm')}</div><textarea id="savebox" rows="5" placeholder="${T('paste_here')}"></textarea><div class="btns">${btn('import', T('import'), '', 'sm')}</div><div class="warn">${T('import_warn')}</div>`;
  return { title: T('menu'), html: h };
};
acts.mt = d => { UI.tab.menu = d.t; UI.render(); };
acts.resume = () => UI.close();
acts.savenow = async () => { await SB.Game.persist(); UI.toast(T('saved'), '#7f7'); };
acts.quit = async () => { UI.close(); await SB.Game.quit(); SB.Main.toTitle(); };
acts.setb = (d, e) => { SB.settings[d.k] = e.target.checked; SB.saveSettings(); UI.applySettings(); };
acts.zoomset = d => { SB.Game.zoom(+d.v); UI.render(); };
acts.sets = (d, e, v) => { SB.settings[d.k] = (d.k === 'uiScale') ? parseFloat(v) : (d.k === 'lootMin' ? +v : v); SB.saveSettings(); UI.applySettings(); UI.render(); };
acts.rebind = d => { UI.rebinding = d.k; SB.input._rebind = code => { SB.settings.keys[d.k] = code; SB.saveSettings(); UI.rebinding = null; UI.render(); }; UI.render(); };
acts.keyreset = () => { SB.settings.keys = Object.assign({}, SB.DEFAULT_KEYS); SB.saveSettings(); UI.render(); };
acts.export = async () => {
  const c = C0(); await SB.Game.persist(); const txt = JSON.stringify(c); const box = $('savebox'); box.value = txt; box.select();
  try { await navigator.clipboard.writeText(txt); UI.toast(T('copied'), '#7f7'); } catch (e) { UI.toast(T('copy_manual'), '#fd8'); }
};
acts.import = async () => {
  const txt = $('savebox').value.trim(); if (!txt) return;
  try { const c = JSON.parse(txt); if (!SB.validateChar(c)) throw new Error('bad'); c.id = 'c' + Date.now().toString(36); c.imported = true; SB.migrate(c); await SB.Save.put(c); UI.toast(T('imported'), '#7f7'); } catch (e) { UI.toast(T('import_fail'), '#f88'); }
};
UI.applySettings = function () {
  const s = SB.settings; document.documentElement.style.fontSize = (16 * s.uiScale) + 'px'; document.body.classList.toggle('hc', !!s.contrast);
  $('cv').style.filter = s.cb === 'none' ? '' : 'url(#cb-' + s.cb + ')'; $('fps').style.display = s.fps ? 'block' : 'none'; $('mini').style.display = s.mini ? 'block' : 'none';
  if (G.c) { UI.buildHud(); } UI.dirty = true;
};

/* ---------- HUD ---------- */
let hudBuilt = false, last = {};
UI.buildHud = function () {
  const c = C0(); if (!c) return;
  $('hotbar').innerHTML = [...Array(10).keys()].map(i => `<div class="hs empty" id="hs${i}" data-hb="${i}" draggable="true"><span class="k">${SB.keyLabel(SB.key('h' + i))}</span><span class="hi" id="hi${i}"></span><span class="cdo" id="cd${i}"></span><span class="cdn" id="cn${i}"></span><span class="hq" id="hq${i}"></span></div>`).join('');
  $('hotbar').onclick = e => { const el = e.target.closest('[data-hb]'); if (el) SB.Game.useHotbar(+el.dataset.hb); };
  const MB = [['char', 'C', 'ui:char', 'character'], ['inv', 'I', 'ui:inv', 'inventory'], ['skills', 'K', 'ui:skills', 'skills'], ['quest', 'Q', 'ui:quest', 'quests'], ['codex', 'X', 'ui:codex', 'codex'], ['worldmap', 'M', 'ui:portal', 'worldmap'], ['menu', 'Esc', 'ui:menu', 'menu']];
  $('menubtns').innerHTML = MB.map(b => `<button class="pf" data-open="${b[0]}" title="${T(b[3])} [${b[1]}]">${IC(b[2])}<i>${b[1]}</i></button>`).join('');
  $('menubtns').onclick = e => { const el = e.target.closest('[data-open]'); if (el) UI.open(el.dataset.open); };
  $('pimg').src = UI.portrait('player_' + c.cls, 3); $('goldic').src = SB.Icons ? SB.Icons.url('ui:gold') : '';
  $('sintx').innerHTML = `${IC('sin:' + c.sin, 's')} ${E(N(D.SINS[c.sin].name))}`;
  last = {};
};
UI.onStart = function () { UI.applySettings(); UI.buildHud(); UI.buildTouch(); $('hud').style.display = 'block'; $('title').style.display = 'none'; $('modal').classList.remove('on'); UI.modal = null; UI.showTut(); UI.dirty = true; };
UI.hotkeys = function () {
  if (SB.input._rebind) return; const I = SB.input;
  const map = { inv: 'inv', char: 'char', skills: 'skills', quest: 'quest', codex: 'codex', ach: 'codex', map: 'worldmap' };
  if (UI.modal) { if (SB.keyPressed('menu') || I.pressed.Escape) { UI.close(); return; } for (const k in map) if (SB.keyPressed(k) && UI.modal === map[k]) { UI.close(); return; } return; }
  if (G.p && G.p.dead) return;
  for (const k in map) if (SB.keyPressed(k)) { UI.open(map[k]); return; }
  if (SB.keyPressed('menu')) UI.open('menu');
};
const rcol = c => c;
const hq_ch = (id, v) => { if (last[id] !== v) { last[id] = v; return true; } return false; };
UI.frame = function (dt) {
  const c = C0(), p = G.p; if (!c || !p) return;
  const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  const w = (id, f) => { const v = Math.round(U.clamp(f, 0, 1) * 1000); if (last[id] !== v) { last[id] = v; $(id).style.width = v / 10 + '%'; } };
  const hgt = (id, f) => { const v = Math.round(U.clamp(f, 0, 1) * 200); if (last[id] !== v) { last[id] = v; $(id).style.height = v / 2 + '%'; } };
  hgt('hpf', p.hp / p.maxHp); hgt('mpf', p.mp / p.st.maxMp); const xf = c.lv >= D.MAX_LV ? c.para.xp / SB.paraNeed(c.para.lv) : c.xp / SB.expNeed(c.lv); w('xpf', xf); w('xpf2', xf);
  set('hptx', Math.ceil(p.hp) + '/' + p.maxHp); set('mptx', Math.floor(p.mp) + '/' + p.st.maxMp); set('lvtx', 'Lv ' + c.lv + (c.lv >= D.MAX_LV ? ' ✦' + c.para.lv : '') + ' · ' + c.name); set('goldtx', U.fmt(c.gold));
  set('ztx', (D.ZONES[G.zone] ? N(D.ZONES[G.zone].name) : '') + (G.run && G.run.zone === 'dungeon' ? ' · ' + T('room') + ' ' + (G.run.room + 1) + '/4' : ''));
  if (c.ap > 0 || c.sp > 0) set('pts', (c.ap > 0 ? '+' + c.ap + ' ' + T('ap') : '') + ' ' + (c.sp > 0 ? '+' + c.sp + ' ' + T('sp') : '')); else set('pts', '');
  // hotbar
  for (let i = 0; i < 10; i++) {
    const h = c.hotbar[i], el = $('hs' + i), hi = $('hi' + i); let key = '', cdt = 0, cdf = 0, q = '', ok = true, noMp = false;
    if (h && h.t === 'skill') { const s = D.SKILLS[h.id]; key = 'skill:' + h.id; cdt = p.cd[h.id] || 0; cdf = cdt > 0 ? cdt / (p.cdMax[h.id] || 1) : 0; noMp = p.mp < s.mp; }
    else if (h && h.t === 'item') { const d = D.CONS[h.id]; key = 'con:' + h.id; q = SB.countOf(c, h.kind, h.id); cdt = (d.heal || d.mana) && p.potCd > 0 ? p.potCd : 0; cdf = cdt > 0 ? cdt / 8 : 0; ok = q > 0; }
    if (last['hi' + i] !== key) { last['hi' + i] = key; hi.innerHTML = key ? IC(key) : ''; el.classList.toggle('empty', !key); }
    if (hq_ch('hq' + i, q)) $('hq' + i).textContent = q;
    const deg = Math.round(cdf * 360); if (last['cd' + i] !== deg) { const was = last['cd' + i]; last['cd' + i] = deg; $('cd' + i).style.setProperty('--cd', deg); if (was > 0 && deg === 0) { el.classList.remove('ready'); void el.offsetWidth; el.classList.add('ready'); } }
    const cn = cdt > 0.05 ? (cdt >= 10 ? Math.ceil(cdt) : cdt.toFixed(1)) : ''; if (last['cn' + i] !== cn) { last['cn' + i] = cn; $('cn' + i).textContent = cn; }
    const op = ok ? 1 : 0.4; if (last['op' + i] !== op) { last['op' + i] = op; el.style.opacity = op; } el.classList.toggle('nomp', noMp && !!key);
  }
  // buffs
  const bf = [...c.buffs.map(b => ({ k: 'con:' + b.id, t: Math.ceil(b.left) })), ...p.tbuf.map(b => ({ k: D.SKILLS[b.id] ? 'skill:' + b.id : 'status:buff', t: Math.ceil(b.t) }))].map(b => `<div class="bf">${IC(b.k)}<b>${b.t}</b></div>`).join(''); if (last.bf !== bf) { last.bf = bf; $('buffs').innerHTML = bf; }
  // boss bar
  const bs = G.boss; if (bs && !bs.dead) { $('bossbar').style.display = 'block'; const b = D.BOSSES[bs.bid]; set('bossnm', '\u2620 ' + N(b.name) + ' \u2014 ' + N(b.phases[bs.ai.phase].name)); if (last.bn !== bs.bid) { last.bn = bs.bid; const bb = $('bossf').parentNode; bb.querySelectorAll('.notch').forEach(n => n.remove()); const th = (b.phases || []).slice(1).map(ph => ph.at).filter(v => v != null && v > 0 && v < 1); for (const v of th) { const n = document.createElement('div'); n.className = 'notch'; n.style.left = (v * 100) + '%'; bb.appendChild(n); } } w('bossf', bs.hp / bs.maxHp); w('bossp', bs.poise / bs.poiseMax); } else $('bossbar').style.display = 'none';
  // merc
  const mc = G.ents.find(e => e.kind === 'merc'); if (mc && !mc.dead) { $('mercbar').style.display = 'block'; w('mercf', mc.hp / mc.maxHp); set('mercnm', N(D.MERCS[mc.type].name) + ' · ' + T('st_' + (c.merc.stance || 'follow'))); } else $('mercbar').style.display = 'none';
  // arena
  const ar = $('arenabox'); if (G.run && G.run.pvp) { if (UI.modal) ar.style.display = 'none'; else { ar.style.display = 'block'; const hh = SB.PVP.hudHtml(); if (ar._h !== hh) { ar._h = hh; ar.innerHTML = hh; } } } else if (G.run && G.run.zone === 'arena') { ar.style.display = 'block'; const b = G.run.bot; ar.innerHTML = `${T('arena')} · ${Math.floor(G.run.t)}s<div class="bar2"><i style="width:${Math.max(0, b.hp / b.maxHp * 100)}%"></i></div>`; } else ar.style.display = 'none';
  // quests
  const qs = Object.keys(c.q.active).slice(0, 4).map(qid => { const q = D.QUESTS[qid]; if (!q) return ''; const pr = Math.min(SB.Q.prog(qid), q.obj.n); return `<div class="${pr >= q.obj.n ? 'good' : ''}">${q.main ? '★' : '•'} ${E(N(q.name))} ${pr}/${q.obj.n}</div>`; }).join(''); if (last.qs !== qs) { last.qs = qs; $('qtrack').innerHTML = qs; }
  // log
  if (UI.logDirty) { UI.logDirty = false; $('log').innerHTML = logLines.slice(-6).map(l => `<div style="color:${l.c}">${E(l.m)}</div>`).join(''); }
  // interaction prompt + labels
  UI.labels(); if (G.fps != null && SB.settings.fps) set('fps', G.fps + ' FPS');
  if (!(G.time % 1 > 0.5 && UI._tm === Math.floor(G.time))) { }
  if (SB.input.down[SB.key('up')] || SB.input.down[SB.key('left')] || SB.input.down[SB.key('down')] || SB.input.down[SB.key('right')]) { if (SB.tut) SB.tut('move'); }
  UI.drawMini();
  if (UI.dirty) { // the world keeps running behind open windows: rebuild an open window at most twice a second, and never mid-click/drag
    if (!UI.modal) { UI.dirty = false; last = Object.assign({}, last, { qs: null }); }
    else { const now = performance.now(); if (now - (UI._rt || 0) > 500 && !SB.input.mouse.l && !SB.input.mouse.r && !(typeof drag !== 'undefined' && drag)) { UI._rt = now; UI.dirty = false; last = Object.assign({}, last, { qs: null }); UI.render(); } }
  }
  if (G.recall > 0) set('recall', T('recalling') + ' ' + G.recall.toFixed(1)); else set('recall', '');
};
UI.labels = function () {
  // Labels live in a container that is moved with ONE transform per frame; the label HTML only changes when the
  // label set changes (not every time the camera scrolls), so there is no per-frame DOM rebuild or layout.
  const lab = $('labels'), r = G.rect || $('cv').getBoundingClientRect(), sx = r.width / G.W, sy = r.height / G.H, ccx = Math.round(G.cam.x), ccy = Math.round(G.cam.y); const out = [];
  const tr = 'translate(' + Math.round(r.left - ccx * sx) + 'px,' + Math.round(r.top - ccy * sy) + 'px)'; if (last.labtr !== tr) { last.labtr = tr; lab.style.transform = tr; }
  const add = (x, y, text, col) => { const px = (x - ccx) * sx, py = (y - ccy) * sy; if (px < -50 || py < -20 || px > innerWidth + 50 || py > innerHeight + 20) return; out.push(`<span style="left:${Math.round(x * sx)}px;top:${Math.round(y * sy)}px;color:${col || '#fff'}">${text}</span>`); };
  for (const n of G.map.npcs) if (!n.dummy) add((n.x + 0.5) * TS, (n.y + 0.5) * TS - 20, T('npc_' + n.id), '#ffe9a8');
  for (const e of G.ents) if (e.kind === 'dummy') add(e.x, e.y - 18, T('dummy') + ' ' + U.fmt(e.log.reduce((a, b) => a + b.d, 0) / 5) + ' DPS', '#ddd');
  { /* monster level nameplates (round 4b): colour = level relative to the player (grey trivial .. red much higher .. magenta skull); normal monsters only when near / hurt */
    const pl = G.c.lv, px = G.p.x, py = G.p.y; let nl = 0;
    for (const e of G.ents) if (e.kind === 'enemy' && !e.dead && e.lv) {
      const col = D.lvColor(pl, e.lv), tag = (D.lvSkull(pl, e.lv) ? '\u2620 ' : '') + 'Lv ' + e.lv;
      if (e.elite) add(e.x, e.y - e.r - 14, tag + ' ' + e.elite.map(m => N(D.ELITE_MODS[m].name)).join('+') + ' ' + N(e.def.name), D.ELITE_MODS[e.elite[0]].color);
      else if (nl < 12 && ((e.x - px) * (e.x - px) + (e.y - py) * (e.y - py) < 150 * 150 || e.hp < e.maxHp)) { nl++; add(Math.round(e.x / 2) * 2, Math.round((e.y - e.r - 10) / 2) * 2, tag, col + ';font-weight:700;font-size:.8em'); }
    }
  }
  for (const l of G.map.labels || []) add((l.x + 0.5) * TS, (l.y - 0.4) * TS, N(l.text), '#e8d7a8');
  for (const pt of G.map.portals) if (!pt.hidden) { if (pt.kind === 'edge') { const Zt = D.ZONES[pt.to], lk = Zt && Zt.req && G.c.lv < Zt.req; add(pt.x, pt.y - (pt.castle ? 26 : 20), N(pt.name) + (Zt && Zt.lv ? ' \u00b7 Lv ' + Zt.lv[0] + '-' + Zt.lv[1] : '') + (lk ? ' \u00b7 ' + T('unlock_lv', { n: Zt.req }) : ''), lk ? '#ff9a9a' : '#d9f0ff'); } else if (pt.kind === 'inst') add(pt.x, pt.y - 28, N(pt.name), '#ffbf6a'); else add(pt.x, pt.y - 12, T('exit'), '#d9c8ff'); }
  const it = SB.Game.nearestInteract(); let prompt = '';
  if (it) { prompt = `[${SB.keyLabel(SB.key('interact'))}] ` + (it.type === 'npc' ? T('npc_' + it.n.id) : it.type === 'portal' ? (it.pt.kind === 'edge' ? N(it.pt.name) : it.pt.kind === 'inst' ? N(it.pt.name) : T('exit')) : it.type === 'chest' ? T('open_chest') : T('dummy')); }
  let near = null, nd = 40; for (const l of G.loot) { const d = Math.hypot(l.x - G.p.x, l.y - G.p.y); if (d < nd && l.it.kind === 'gear') { nd = d; near = l; } }
  if (near) { add(near.x, near.y - 14, E(SB.itemName(near.it)), SB.rarCol(near.it)); }
  const h = out.join(''); if (last.lab !== h) { last.lab = h; lab.innerHTML = h; }
  if (last.prompt !== prompt) { last.prompt = prompt; $('prompt').textContent = prompt; $('prompt').style.display = prompt ? 'block' : 'none'; }
};
let miniCache = null;
const hexRGB = h => { const n = parseInt(String(h).replace('#', '').padEnd(6, '0').slice(0, 6), 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixc = (a, b, t) => 'rgb(' + [0, 1, 2].map(i => Math.round(a[i] + (b[i] - a[i]) * t)).join(',') + ')';
UI.miniPalette = function (m) {
  const vt = m.opt && m.opt.tset && D.THEME_INFO && D.THEME_INFO[m.opt.tset], ti = !vt && SB.Tiles && SB.Tiles.themeInfo && SB.Tiles.themeInfo[m.theme], fi = vt || D.THEME_INFO && D.THEME_INFO[m.theme] || {};
  const f = hexRGB((ti && ti.ground) || fi.f || '#4a4034'), w = hexRGB((ti && ti.wallc) || fi.w || '#1a1612'), hz = hexRGB(fi.hz || '#d04a1a');
  return { fl: mixc(f, [0, 0, 0], 0.15), rd: mixc(f, [255, 240, 200], 0.35), pl: mixc(f, [255, 255, 255], 0.5), wl: mixc(w, [0, 0, 0], 0.2), hz: mixc(hz, [0, 0, 0], 0.1), dr: 'rgb(150,110,60)' };
};
UI.drawMini = function () {
  if (!SB.settings.mini) return; const cv = $('mini'), x = cv.getContext('2d'), m = G.map, p = G.p; if (!m || !p) return;
  if (m.t !== m._mt) { m.mini = null; m._mt = m.t; }
  if (!m.mini) {
    const o = document.createElement('canvas'); o.width = m.w; o.height = m.h; const ox = o.getContext('2d'), P = UI.miniPalette(m);
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const i = ty * m.w + tx, v = m.t[i]; let col;
      if (v === 1) col = P.wl; else if (v === 3) col = P.dr; else if (v === 2) col = P.hz; else { const r = m.ground ? ({ 1: 1, 2: 3, 3: 3, 4: 1 }[m.ground[i]] || 0) : m.road ? m.road[i] : 0; col = r === 3 ? P.pl : r ? P.rd : P.fl; }
      ox.fillStyle = col; ox.fillRect(tx, ty, 1, 1);
    }
    if (m.blds) { ox.fillStyle = '#8a6a48'; for (const b of m.blds) ox.fillRect(b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1); }
    m.mini = o;
  }
  const vw = 72, vh = 48; x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
  const px = p.x / TS, py = p.y / TS; const sx = U.clamp(px - vw / 2, 0, Math.max(0, m.w - vw)), sy = U.clamp(py - vh / 2, 0, Math.max(0, m.h - vh));
  const sw = Math.min(vw, m.w - sx), sh = Math.min(vh, m.h - sy), k = cv.width / vw;
  x.imageSmoothingEnabled = false; x.drawImage(m.mini, sx, sy, sw, sh, 0, 0, sw * k, sh * k);
  const dot = (wx, wy, col, s) => { const dx = (wx / TS - sx) * k, dy = (wy / TS - sy) * k; if (dx < 0 || dy < 0 || dx > cv.width || dy > cv.height) return; x.fillStyle = col; x.fillRect(Math.round(dx - s / 2), Math.round(dy - s / 2), s, s); };
  for (const n of m.npcs) if (!n.dummy) dot((n.x + 0.5) * TS, (n.y + 0.5) * TS, '#fd5', 3);
  for (const pt of m.portals) if (!pt.hidden) dot(pt.x, pt.y, pt.kind === 'inst' ? '#ff9d2e' : pt.kind === 'edge' ? '#6cf' : '#a6f', 5);
  for (const e of G.ents) { if (e.dead) continue; if (e.kind === 'enemy') dot(e.x, e.y, e.elite ? '#f80' : '#f44', e.elite ? 4 : 2); else if (e.kind === 'boss') dot(e.x, e.y, '#f80', 6); else if (e.kind === 'merc') dot(e.x, e.y, '#5f5', 2); else if (e.kind === 'bot') dot(e.x, e.y, e.pb && e.team === 0 ? '#7cf' : '#f44', 3); }
  dot(p.x, p.y, '#000', 5); dot(p.x, p.y, '#fff', 3);
};
UI.checkAch = function () {
  const c = C0(); if (!c) return; for (const a of D.ACH) { if (c.ach[a.id]) continue; const v = a.stat === 'maxLv' ? c.lv : (c.stats[a.stat] || 0); if (v >= a.goal) { c.ach[a.id] = 1; C.gold(a.gold); UI.toast('🏆 ' + N(a.name) + ' +' + a.gold + 'g', '#ffd23f'); } }
};
/* tutorial */
const TUT = ['move', 'attack', 'dodge', 'skill', 'loot', 'inv', 'npc', 'zone:plains'];
UI.showTut = function () { const c = C0(); const e = $('tut'); if (!c || c.tut >= TUT.length || c.tutOff) { e.style.display = 'none'; return; } e.style.display = 'block'; e.innerHTML = `${T('tut_' + c.tut)} <button data-a="tutskip">${T('skip')}</button>`; };
SB.tut = function (ev) { const c = C0(); if (!c || c.tut >= TUT.length) return; if (TUT[c.tut] === ev) { c.tut++; UI.showTut(); } };
$('tut').addEventListener('click', e => { if (e.target.dataset.a === 'tutskip') { C0().tut = TUT.length; UI.showTut(); } });


/* ---------- drag & drop: inventory <-> equipment <-> hotbar, skills -> hotbar ---------- */
let drag = null;
const dragSrc = t => { const sl = t.closest && t.closest('.slot[data-src]'); if (sl && !sl.classList.contains('empty')) return { type: sl.dataset.src, i: sl.dataset.src === 'inv' ? +sl.dataset.i : sl.dataset.i }; const sk = t.closest && t.closest('[data-drag="skill"]'); if (sk) return { type: 'skill', id: sk.dataset.id }; const hs = t.closest && t.closest('.hs[data-hb]'); if (hs && C0() && C0().hotbar[+hs.dataset.hb]) return { type: 'hb', i: +hs.dataset.hb }; return null; };
const dropTarget = t => { const hs = t.closest && t.closest('.hs[data-hb],[data-hbdrop]'); if (hs) return { type: 'hb', i: +(hs.dataset.hb != null ? hs.dataset.hb : hs.dataset.hbdrop), el: hs }; const sl = t.closest && t.closest('.slot[data-src]'); if (sl) return { type: sl.dataset.src, i: sl.dataset.src === 'inv' ? +sl.dataset.i : sl.dataset.i, el: sl }; return null; };
document.addEventListener('dragstart', e => { drag = dragSrc(e.target); if (!drag) { return; } try { e.dataTransfer.setData('text/plain', 'sb'); e.dataTransfer.effectAllowed = 'move'; const im = e.target.querySelector && e.target.querySelector('img.ico'); if (im) e.dataTransfer.setDragImage(im, 16, 16); } catch (x) { } $('tip').style.display = 'none'; });
document.addEventListener('dragover', e => { if (!drag) return; const t = dropTarget(e.target); document.querySelectorAll('.dragover').forEach(x => { if (!t || x !== t.el) x.classList.remove('dragover'); }); if (t) { e.preventDefault(); t.el.classList.add('dragover'); } });
document.addEventListener('dragend', () => { drag = null; document.querySelectorAll('.dragover').forEach(x => x.classList.remove('dragover')); });
document.addEventListener('drop', e => {
  const src = drag; drag = null; document.querySelectorAll('.dragover').forEach(x => x.classList.remove('dragover')); if (!src) return; const t = dropTarget(e.target); if (!t) return; e.preventDefault();
  const c = C0(); if (!c) return;
  if (t.type === 'hb') {
    let v = null;
    if (src.type === 'skill') v = { t: 'skill', id: src.id };
    else if (src.type === 'inv') { const it = c.inv[src.i]; if (it && it.kind === 'cons') v = { t: 'item', kind: it.kind, id: it.id }; else { UI.toast(T('hb_only'), '#f88'); return; } }
    else if (src.type === 'hb') { const a = c.hotbar[src.i]; c.hotbar[src.i] = c.hotbar[t.i] || null; c.hotbar[t.i] = a; UI.dirty = true; UI.refresh(); return; }
    else return;
    c.hotbar[t.i] = v; UI.dirty = true; UI.refresh(); return;
  }
  if (UI.modal !== 'inv' && UI.modal !== 'stash') return;
  if (UI.modal === 'stash') return;
  if (t.type === 'inv' && src.type === 'inv') { if (src.i !== t.i) { const a = c.inv[src.i]; c.inv[src.i] = c.inv[t.i] || null; c.inv[t.i] = a || null; } }
  else if (t.type === 'inv' && src.type === 'eq') { const it = c.equip[src.i], dst = c.inv[t.i]; if (!it) return; if (!dst) { c.inv[t.i] = it; delete c.equip[src.i]; SB.Game.recalc(); } else if (dst.kind === 'gear' && dst.slot === it.slot) { UI.equip(t.i); } }
  else if (t.type === 'eq' && src.type === 'inv') { const it = c.inv[src.i]; if (it && it.kind === 'gear' && (it.slot === t.i || (it.slot === 'accessory' && t.i === 'accessory2'))) UI.equip(src.i); else if (it && it.kind === 'gear') UI.toast(T('wrong_slot'), '#f88'); }
  UI.sel = null; UI.dirty = true; UI.refresh();
});

/* ---------- touch controls (virtual stick + buttons) ---------- */
UI.buildTouch = function () {
  let el = $('touch'); const on = !!SB.settings.touch || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
  if (!el) { el = document.createElement('div'); el.id = 'touch'; $('hud').appendChild(el); }
  SB.input.touch.on = on; el.style.display = on ? 'block' : 'none'; if (!on) return;
  el.innerHTML = `<div id="joy"><i id="joyk"></i></div><div id="tbtns">${[['attack', 'ui:sword', 'ta'], ['dodge', 'ui:boot', 'td'], ['interact', 'ui:key', 'ti'], ['h0', 'ui:star', 't0'], ['h1', 'ui:star', 't1'], ['h2', 'ui:star', 't2']].map(b => `<button data-t="${b[0]}" class="pf ${b[2]}">${IC(b[1])}</button>`).join('')}</div>`;
  const T0 = SB.input.touch, joy = $('joy'), k = $('joyk'); let pid = null;
  const mv = ev => { const r = joy.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let dx = (ev.clientX - cx) / (r.width / 2), dy = (ev.clientY - cy) / (r.height / 2); const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } T0.mx = dx; T0.my = dy; k.style.transform = `translate(${dx * 40}%,${dy * 40}%)`; };
  joy.onpointerdown = ev => { pid = ev.pointerId; joy.setPointerCapture(pid); mv(ev); ev.preventDefault(); };
  joy.onpointermove = ev => { if (ev.pointerId === pid) mv(ev); };
  const end = ev => { if (ev.pointerId === pid) { pid = null; T0.mx = T0.my = 0; k.style.transform = ''; } };
  joy.onpointerup = end; joy.onpointercancel = end;
  for (const b of el.querySelectorAll('[data-t]')) { const n = b.dataset.t; b.onpointerdown = ev => { T0.btn[n] = true; b.setPointerCapture(ev.pointerId); ev.preventDefault(); }; const up = () => { T0.btn[n] = false; }; b.onpointerup = up; b.onpointercancel = up; b.onlostpointercapture = up; }
};
/* wire */
SB.UI.init = function () { };
})();
