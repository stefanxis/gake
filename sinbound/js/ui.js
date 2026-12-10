/* SINBOUND ui: HUD, panels, shops, settings */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, G = SB.G, C = SB.Combat, TS = SB.TS;
const $ = id => document.getElementById(id);
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const UI = SB.UI = { modal: null, arg: null, dirty: true, sel: null, tab: {}, st: {} };
const WICON = { sword: '🗡️', axe: '🪓', dagger: '🔪', spear: '🔱', bow: '🏹', staff: '🪄' };
const SICON = { head: '⛑️', chest: '🥋', hands: '🧤', legs: '👖', feet: '👢', accessory: '💍', accessory2: '💍' };
const SLOT_ORDER = ['weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory', 'accessory2'];
const MATICON = { bone: '🦴', hide: '🟫', meat: '🍖', ember: '🔥', frost: '❄️', spark: '⚡', venom: '☠️', essence: '✨', sinshard: '💠' };
const iconOf = it => it.kind === 'mat' ? (MATICON[it.id] || '◆') : it.kind === 'cons' ? D.CONS[it.id].ic : (it.slot === 'weapon' ? WICON[it.wtype] : SICON[it.slot]);
const stLabel = k => N(D.STATLBL[k] || { en: k, th: k });
const fmtv = (k, v) => { const r = Math.round(v * 10) / 10; return (r > 0 ? '+' : '') + r; };
const C0 = () => G.c;

/* ---------- toast / log ---------- */
UI.toast = function (msg, col) {
  const el = document.createElement('div'); el.className = 'toast'; el.style.color = col || '#fff'; el.textContent = msg; $('toasts').appendChild(el);
  while ($('toasts').children.length > 5) $('toasts').firstChild.remove();
  setTimeout(() => el.remove(), 3200); UI.log(msg, col);
};
const logLines = [];
UI.log = function (msg, col) { logLines.push({ m: msg, c: col || '#bbb' }); if (logLines.length > 30) logLines.shift(); UI.logDirty = true; };
UI.zoneTitle = function (Z) { const e = $('ztitle'); e.textContent = N(Z.name); e.classList.remove('show'); void e.offsetWidth; e.classList.add('show'); };

/* ---------- items: tooltip html ---------- */
function reqLv(it) { return Math.max(1, it.ilvl - 2); }
UI.tip = function (it, cmpTo) {
  if (!it) return '';
  if (it.kind === 'mat') return `<b>${E(SB.itemName(it))}</b><div class="dim">${T('material')}</div><div>x${it.qty}</div>`;
  if (it.kind === 'cons') { const d = D.CONS[it.id]; let ds = d.heal ? T('heals', { n: Math.round(d.heal * 100) }) : d.mana ? T('restores_mp', { n: Math.round(d.mana * 100) }) : d.town ? T('town_desc') : Object.keys(d.buff).map(k => stLabel(k) + ' ' + fmtv(k, d.buff[k])).join(', ') + ' (' + Math.round(d.dur / 60) + 'm)'; return `<b style="color:${d.col}">${E(N(d.name))}</b><div>${ds}</div><div>x${it.qty}</div>`; }
  const r = D.RARITY[it.rar]; const st = SB.itemStats(it); const base = it.uniq ? null : SB.itemBase(it);
  let h = `<b style="color:${r.color}">${E(SB.itemName(it))}</b><div class="dim">${N(r)} · ${it.wtype ? N(D.WTYPE[it.wtype].name) : T('slot_' + it.slot)} · iLv ${it.ilvl}${it.up ? ' · +' + it.up : ''}</div>`;
  const lv = C0() ? C0().lv : 1; h += `<div class="${lv < reqLv(it) ? 'bad' : 'dim'}">${T('req_lv')} ${reqLv(it)}</div>`;
  if (base) { for (const k in base) if (k !== 'aspd' && base[k]) h += `<div>${stLabel(k)} <b>${base[k]}</b></div>`; if (base.aspd) h += `<div>${T('aspd')} <b>${base.aspd}</b></div>`; }
  else if (it.wtype) h += `<div class="dim">${N(D.WTYPE[it.wtype].name)}</div>`;
  for (const a of it.aff) h += `<div class="aff">${stLabel(a.stat)} ${fmtv(a.stat, a.type === 'uniq' ? a.val * (1 + it.up * 0.07) : a.val)}</div>`;
  if (it.fx) h += `<div class="fx">★ ${N(D.EFFECTS[it.fx])}</div>`;
  if (it.set) { const s = D.SETS[it.set]; h += `<div class="set">◈ ${N(s.name)}<br>2: ${Object.keys(s[2]).map(k => stLabel(k) + ' ' + fmtv(k, s[2][k])).join(', ')}<br>3: ${Object.keys(s[3]).map(k => stLabel(k) + ' ' + fmtv(k, s[3][k])).join(', ')}</div>`; }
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
  if (!it) return `<div class="slot empty ${cls || ''}" ${extra || ''}></div>`;
  const col = it.kind === 'gear' ? D.RARITY[it.rar].color : '#555';
  return `<div class="slot ${cls || ''}" style="border-color:${col};box-shadow:inset 0 0 6px ${col}55" data-uid="${it.uid || ''}" ${extra || ''}><span class="ic">${iconOf(it)}</span>${it.qty > 1 ? `<i class="q">${it.qty}</i>` : ''}${it.lock ? '<i class="lk">🔒</i>' : ''}${it.up ? `<i class="up">+${it.up}</i>` : ''}</div>`;
}

/* ---------- equipment logic ---------- */
function equipSlotFor(it) { const c = C0(); if (it.slot !== 'accessory') return it.slot; if (!c.equip.accessory) return 'accessory'; if (!c.equip.accessory2) return 'accessory2'; return 'accessory'; }
UI.equip = function (idx) {
  const c = C0(), it = c.inv[idx]; if (!it || it.kind !== 'gear') return;
  if (c.lv < reqLv(it)) { UI.toast(T('lv_too_low'), '#f88'); return; }
  const s = equipSlotFor(it); const old = c.equip[s]; c.equip[s] = it; c.inv[idx] = old || null;
  SB.Game.recalc(); UI.dirty = true; if (SB.tut) SB.tut('inv');
};
UI.unequip = function (slot) { const c = C0(), it = c.equip[slot]; if (!it) return; if (!SB.addToList(c.inv, SB.INV_SIZE, it)) { UI.toast(T('inv_full'), '#f88'); return; } delete c.equip[slot]; SB.Game.recalc(); UI.dirty = true; };
function sellItem(idx, all) {
  const c = C0(), it = c.inv[idx]; if (!it || it.lock) return; const n = all ? (it.qty || 1) : 1;
  c.gold += SB.itemValue(it) * n; if (it.qty > n) it.qty -= n; else c.inv[idx] = null; UI.dirty = true;
}
UI.sortInv = function () { const c = C0(); const items = c.inv.filter(Boolean); items.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'gear' ? -1 : b.kind === 'gear' ? 1 : a.kind < b.kind ? -1 : 1) || (b.rar || 0) - (a.rar || 0) || (b.ilvl || 0) - (a.ilvl || 0) || String(a.id || '').localeCompare(String(b.id || ''))); c.inv = items.concat(new Array(SB.INV_SIZE - items.length).fill(null)); };

/* ---------- window plumbing ---------- */
UI.open = function (name, arg) {
  if (!G.c) return; UI.modal = name; UI.arg = arg; UI.sel = null; $('modal').classList.add('on'); UI.render();
  if (name === 'inv' && SB.tut) SB.tut('inv');
};
UI.close = function () { UI.modal = null; $('modal').classList.remove('on'); $('tip').style.display = 'none'; SB.Game.persist(); };
UI.refresh = function () { UI.dirty = true; if (UI.modal) UI.render(); };
UI.render = function () {
  const m = UI.modal; if (!m) return; const w = $('win'); const sc = w.querySelector('.body'); const st = sc ? sc.scrollTop : 0;
  const fn = panels[m]; if (!fn) { UI.close(); return; }
  const out = fn(UI.arg);
  w.innerHTML = `<div class="hd"><span>${E(out.title)}</span><span class="gold">💰 ${U.fmt(C0().gold)}</span><button data-a="close">✕</button></div><div class="body">${out.html}</div>`;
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
function gearList() { const c = C0(); const out = []; c.inv.forEach((it, i) => { if (it && it.kind === 'gear') out.push({ it, src: 'inv', i }); }); for (const k of SLOT_ORDER) if (c.equip[k]) out.push({ it: c.equip[k], src: 'eq', i: k }); return out; }

panels.inv = function () {
  const c = C0(), f = UI.tab.invf || 'all';
  const eq = SLOT_ORDER.map(s => `<div class="eqs"><small>${T('slot_' + s)}</small>${c.equip[s] ? slotHtml(c.equip[s], `data-a="sel" data-src="eq" data-i="${s}"`, UI.sel && UI.sel.src === 'eq' && UI.sel.i === s ? 'sel' : '') : `<div class="slot empty"></div>`}</div>`).join('');
  const q = (UI.tab.q || '').toLowerCase();
  const grid = c.inv.map((it, i) => { const show = !it || f === 'all' || it.kind === f; const match = !q || !it || SB.itemName(it).toLowerCase().includes(q); return slotHtml(it && show && match ? it : null, `data-a="sel" data-src="inv" data-i="${i}" ${it ? 'data-dbl="1"' : ''}`, UI.sel && UI.sel.src === 'inv' && UI.sel.i === i ? 'sel' : ''); }).join('');
  let det = `<div class="dim">${T('select_item')}</div>`;
  if (UI.sel) {
    const it = UI.sel.src === 'inv' ? c.inv[UI.sel.i] : c.equip[UI.sel.i];
    if (it) {
      let cmp; if (it.kind === 'gear' && UI.sel.src === 'inv') { const eqi = c.equip[equipSlotFor(it)]; cmp = eqi || null; }
      det = `<div class="tipbox">${UI.tip(it, cmp)}</div><div class="btns">`;
      if (UI.sel.src === 'inv') {
        if (it.kind === 'gear') det += btn('equip', T('equip')); else if (it.kind === 'cons') det += btn('use', T('use'));
        if (it.kind === 'cons') det += `<select data-c="hb_item">${'<option value="">' + T('assign_hb') + '</option>' + [...Array(10).keys()].map(i => `<option value="${i}">${i + 1}</option>`).join('')}</select>`;
        det += btn('lock', it.lock ? T('unlock') : T('lock')) + btn('sell', T('sell') + ' ' + SB.itemValue(it) * (it.qty || 1) + 'g'); if (it.kind === 'gear') det += btn('salvage', T('salvage') + ' (' + SB.salvageOf(it) + '✨)'); det += btn('drop', T('discard'));
      } else det += btn('unequip', T('unequip'));
      det += '</div>';
    }
  }
  return {
    title: T('inventory'), html: `<div class="inv"><div class="col"><div class="eqgrid">${eq}</div><div class="dim sm">${T('set_hint')}</div></div>
    <div class="col grow"><div class="bar"><span>${['all', 'gear', 'mat', 'cons'].map(x => `<button class="b sm ${f === x ? 'act' : ''}" data-a="invf" data-f="${x}">${T('f_' + x)}</button>`).join('')}</span><input placeholder="${T('search')}" data-i="search" value="${E(UI.tab.q || '')}" ${''}><button class="b sm" data-a="sort">${T('sort')}</button></div>
    <div class="grid">${grid}</div></div><div class="col det">${det}</div></div>`
  };
};
acts.search = (d, e, v) => { UI.tab.q = v; const g = $('win').querySelector('.grid'); const pos = e.target.selectionStart; UI.render(); const inp = $('win').querySelector('input[data-i="search"]'); if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); } };
acts.invf = d => { UI.tab.invf = d.f; UI.render(); };
acts.sort = () => { UI.sortInv(); UI.render(); };
acts.sel = (d, e) => { const c = C0(); const src = d.src, i = src === 'inv' ? +d.i : d.i; if (UI.modal === 'stash') { stashClick(src, i); return; } UI.sel = { src, i }; if (e.detail === 2 && src === 'inv') { const it = c.inv[i]; if (it && it.kind === 'gear') UI.equip(i); else if (it && it.kind === 'cons') { SB.Game.useItem(it.kind, it.id); } } UI.render(); };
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
  const row = (k, lab) => `<div class="arow"><span>${lab || k.toUpperCase()}</span><b>${Math.round((A[k] + ((st[k] || 0) - A[k])) * 10) / 10}</b>${c.ap > 0 ? btn('ap', '+', `data-k="${k}"`, 'sm') : ''}</div>`;
  const stats = [['maxHp', Math.round(p.hp) + '/' + p.maxHp], ['maxMp', Math.round(p.mp) + '/' + st.maxMp], ['atk', Math.round(st.P)], ['matk', Math.round(st.M)], ['def', Math.round(st.def)], ['mdef', Math.round(st.mdef)], ['crit', st.crit.toFixed(1)], ['critDmg', Math.round(st.critDmg)], ['aspd', st.aspd.toFixed(2)], ['cdr', st.cdr.toFixed(1)], ['move', Math.round(st.move * 100)], ['dodge', st.dodge.toFixed(1)], ['leech', st.leech], ['allDmg', Math.round(st.allDmg)], ['dmgFire', st.dmgFire], ['dmgIce', st.dmgIce], ['dmgLightning', st.dmgLightning], ['dmgDark', st.dmgDark], ['dmgLight', st.dmgLight], ['resFire', st.resFire], ['resIce', st.resIce], ['resLightning', st.resLightning], ['resDark', st.resDark], ['resLight', st.resLight], ['drop', Math.round(st.drop)], ['gold', Math.round(st.gold)]];
  let para = '';
  if (c.lv >= D.MAX_LV) para = `<h4>${T('paragon')} ${c.para.lv}/50 · ${T('free_pts')}: ${c.para.pts.free || 0}</h4><div class="btns">${Object.keys(D.PARA).map(k => btn('para', N(D.PARA[k].name) + ' ' + (c.para.pts[k] || 0), `data-k="${k}"`, 'sm')).join('')}</div>`;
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
acts.ap = d => { const c = C0(); if (c.ap <= 0) return; c.ap--; c.attr[d.k] = Math.round((c.attr[d.k] + 1) * 10) / 10; SB.Game.recalc(); UI.render(); };
acts.para = d => { const c = C0(); if ((c.para.pts.free || 0) <= 0 || (c.para.pts[d.k] || 0) >= 50) return; c.para.pts.free--; c.para.pts[d.k] = (c.para.pts[d.k] || 0) + 1; SB.Game.recalc(); UI.render(); };
acts.respec = () => { const c = C0(), cost = c.lv * 40; if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; const B = D.CLASSES[c.cls]; c.attr = Object.assign({}, B.base); for (const k in B.grow) c.attr[k] += B.grow[k] * (c.lv - 1); c.ap = 4 * (c.lv - 1); SB.Game.recalc(); UI.render(); };
acts.psave = d => { const c = C0(); const eq = {}; for (const k in c.equip) eq[k] = c.equip[k].uid; c.presets[+d.i] = { hb: U.clone(c.hotbar), eq }; UI.toast(T('saved'), '#7f7'); UI.render(); };
acts.pload = d => { const c = C0(), pr = c.presets[+d.i]; if (!pr) return; c.hotbar = U.clone(pr.hb); for (const s in pr.eq) { const idx = c.inv.findIndex(x => x && x.uid === pr.eq[s]); if (idx >= 0 && c.inv[idx].kind === 'gear' && c.lv >= reqLv(c.inv[idx])) UI.equip(idx); } SB.Game.recalc(); UI.dirty = true; UI.render(); };

panels.skills = function () {
  const c = C0(), cl = D.CLASSES[c.cls]; const list = cl.skills.concat([D.SINS[c.sin].skill]);
  const hb = c.hotbar.map((h, i) => `<div class="hbs">${i + 1}: ${h ? (h.t === 'skill' ? D.SKILLS[h.id].ic + ' ' + N(D.SKILLS[h.id].name) : D.CONS[h.id].ic + ' ' + N(D.CONS[h.id].name)) + ' ' + btn('hbclr', '✕', `data-i="${i}"`, 'sm') : '<span class="dim">—</span>'}</div>`).join('');
  const rows = list.map(id => { const s = D.SKILLS[id], lv = c.skillLv[id] || 0, q = C.skillParams(s, Math.max(1, lv)); const locked = c.lv < s.lv && !lv;
    return `<div class="skill ${lv ? '' : 'lock'}"><div class="sic">${s.ic}</div><div class="sinfo"><b>${N(s.name)}</b> <span class="dim">Lv ${lv}/5 · MP ${s.mp} · CD ${(s.cd * (1 - 0.04 * Math.max(0, lv - 1))).toFixed(1)}s ${s.ele ? '· ' + s.ele : ''}</span><div class="dim">${N(s.desc)}</div><div class="dim">×${(q.mulL || 0).toFixed(2)} ${lv >= 3 ? '★' + T('mod') : ''}</div></div>
    <div class="sbt">${locked ? `<span class="bad">${T('unlock_lv', { n: s.lv })}</span>` : (lv < 5 ? btn('slv', lv ? '+' : T('learn'), `data-id="${id}"`, 'sm') : '<span class="good">MAX</span>')}${lv ? `<select data-c="hb_skill" data-id="${id}"><option value="">${T('assign_hb')}</option>${[...Array(10).keys()].map(i => `<option value="${i}">${i + 1}</option>`).join('')}</select>` : ''}</div></div>`; }).join('');
  const pas = cl.passives.map(id => { const p = D.PASSIVES[id], lv = c.passives[id] || 0; return `<div class="skill"><div class="sinfo"><b>${N(p.name)}</b> <span class="dim">${lv}/${p.max}</span><div class="dim">${N(p.desc)}</div></div><div class="sbt">${lv < p.max ? btn('plv', '+', `data-id="${id}"`, 'sm') : 'MAX'}</div></div>`; }).join('');
  return { title: T('skills') + ' — ' + T('sp') + ': ' + c.sp, html: `${rows}<h4>${T('passives')}</h4>${pas}<h4>${T('hotbar')}</h4><div class="hbrow">${hb}</div><div class="btns">${btn('respecsk', T('respec_sk') + ' (' + c.lv * 30 + 'g)', '', 'sm')}</div>` };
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
  else if (tab === 'boss') { h += `<div class="list">`; for (const id in D.BOSSES) { const b = D.BOSSES[id], n = c.codex.mon[id] || 0; h += `<div class="cxrow ${n ? '' : 'dim'}"><b>${n ? E(N(b.name)) : '???'}</b> ${n ? `<span class="dim">${T('killed')}: ${n} · ${T('weak')}: ${b.weak.join(', ')} · ${b.uniques.map(u => N(D.UNIQUES[u].name)).join(', ')}</span>` : `<span class="dim">${T('unknown')}</span>`}</div>`; } h += `<div class="dim">${T('pity')}: ${c.pity.boss}/3</div></div>`; }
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
    h += `<h4>${T('supplies')}</h4><div class="shoprow">`; for (const id of ['hp_s', 'hp_m', 'hp_l', 'mp_s', 'mp_m', 'scroll']) { const d = D.CONS[id]; h += `<div class="shopitem"><span style="color:${d.col}">${d.ic}</span> ${N(d.name)} <b>${d.price}g</b> ${btn('buyc', T('buy'), `data-id="${id}"`, 'sm')}</div>`; } h += '</div>';
    h += `<h4>${T('gear_stock')}</h4><div class="shoprow">`; UI.shopStock.forEach((it, i) => { if (it.sold) return; h += `<div class="shopitem">${slotHtml(it)}<span style="color:${D.RARITY[it.rar].color}">${E(SB.itemName(it))}</span> <b>${SB.itemValue(it) * 3}g</b> ${btn('buyg', T('buy'), `data-i="${i}"`, 'sm')}</div>`; }); h += '</div>';
  } else {
    h += `<div class="btns">${btn('sellall', T('sell_low'), '', 'sm')}</div><div class="grid">` + c.inv.map((it, i) => slotHtml(it, `data-a="sellone" data-i="${i}"`)).join('') + `</div><div class="dim">${T('click_sell')}</div>`;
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
      if (tab === 'up') { if (it.up >= 10) h += `<div class="good">MAX</div>`; else { const ch = D.UPG_CHANCE[it.up], cost = Math.round((50 + it.ilvl * 8) * Math.pow(it.up + 1, 1.5)), es = 1 + it.up; h += `<div>${T('upg_to')} +${it.up + 1}: <b>${Math.round(ch * 100)}%</b> · ${cost}g · ${es}✨</div><div class="warn">${it.up >= 6 ? T('upg_risk') : T('upg_safe')}</div>${btn('doup', T('upgrade'), '')}`; } }
      else { h += it.aff.length ? it.aff.map((a, i) => `<div class="aff">${stLabel(a.stat)} ${fmtv(a.stat, a.val)} ${a.type !== 'uniq' ? btn('doreroll', T('reroll') + ' (' + (100 + it.ilvl * 10) + 'g · 3✨)', `data-i="${i}"`, 'sm') : ''}</div>`).join('') : `<div class="dim">${T('no_affix')}</div>`; }
    }
  } else if (tab === 'salv') {
    h += `<div class="btns">${btn('salvlow', T('salv_low'), '', 'sm')}</div><div class="grid">` + c.inv.map((it, i) => slotHtml(it && it.kind === 'gear' ? it : null, `data-a="salvone" data-i="${i}"`)).join('') + `</div><div class="dim">${T('click_salv')}</div>`;
  } else {
    h += D.RECIPES.filter(r => !r.secret || c.codex.mon.wrath_titan).map(r => { const out = r.out ? D.CONS[r.out] : null; const name = out ? N(out.name) : T('forge') + ' ' + N(D.WTYPE[r.forge].name); const mats = Object.keys(r.mats).map(m => { const have = SB.countOf(c, 'mat', m); return `<span class="${have >= r.mats[m] ? 'good' : 'bad'}">${MATICON[m]} ${r.mats[m]} (${have})</span>`; }).join(' '); return `<div class="shopitem"><b>${out ? out.ic : '⚒'} ${name}</b> ${mats} <b>${r.gold}g</b> ${btn('craft', T('craft'), `data-id="${r.id}"`, 'sm')}</div>`; }).join('');
  }
  return { title: T('npc_smith'), html: h };
};
acts.smt = d => { UI.tab.sm = d.t; UI.render(); }; acts.smsel = d => { UI.st.smSel = d.u; UI.render(); };
acts.doup = () => {
  const c = C0(), it = findItem(UI.st.smSel); if (!it || it.up >= 10) return; const cost = Math.round((50 + it.ilvl * 8) * Math.pow(it.up + 1, 1.5)), es = 1 + it.up;
  if (c.gold < cost || SB.countOf(c, 'mat', 'essence') < es) { UI.toast(T('no_mats'), '#f88'); return; }
  c.gold -= cost; SB.takeOf(c, 'mat', 'essence', es);
  if (Math.random() < D.UPG_CHANCE[it.up]) { it.up++; UI.toast(T('upg_ok') + ' +' + it.up, '#7f7'); SB.stat('upgrades'); SB.Q.check(); } else { if (it.up >= 7) { it.up--; UI.toast(T('upg_fail_down'), '#f88'); } else UI.toast(T('upg_fail'), '#f88'); }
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
  return { title: T('npc_stash'), html: `<h4>${T('inventory')}</h4><div class="grid">${c.inv.map((it, i) => slotHtml(it, `data-a="sel" data-src="inv" data-i="${i}"`)).join('')}</div><h4>${T('stash')}</h4><div class="grid">${c.stash.map((it, i) => slotHtml(it, `data-a="stc" data-i="${i}"`)).join('')}</div><div class="dim">${T('click_move')}</div>` };
};
panels.stash = panels.npc_stash;
acts.stc = d => stashClick('st', d.i);
UI.open_stash = () => { UI.open('npc_stash'); };

panels.npc_portal = function () {
  const c = C0(), s = UI.st.pt = UI.st.pt || { dd: 0, wd: 0, ch: false };
  const zrow = (id) => { const Z = D.ZONES[id], ok = c.lv >= (Z.req || 1); return `<div class="shopitem"><b>${N(Z.name)}</b> <span class="dim">${Z.lv ? 'Lv ' + Z.lv[0] + '-' + Z.lv[1] : ''}</span> ${ok ? btn('travel', T('go'), `data-z="${id}"`, 'sm') : `<span class="bad">${T('unlock_lv', { n: Z.req })}</span>`}</div>`; };
  const dsel = (k, max) => [0, 1, 2].map(i => `<button class="b sm ${s[k] === i ? 'act' : ''}" ${i > max ? 'disabled' : ''} data-a="pdiff" data-k="${k}" data-v="${i}">${N(D.DIFFS[i])}</button>`).join('');
  const dz = D.ZONES.dungeon, wz = D.ZONES.world;
  return {
    title: T('npc_portal'), html: `<h4>${T('hunting')}</h4>${zrow('plains')}${zrow('ruins')}
    <h4>${N(dz.name)} <span class="dim">Lv ${D.BOSSES[dz.boss].lv[s.dd]}</span></h4><div>${dsel('dd', c.unlock.diff.dungeon)}</div><div class="dim">${T('dungeon_desc')} · ${N(D.BOSSES[dz.boss].name)} · ${T('weak')}: ${D.BOSSES[dz.boss].weak.join(', ')}</div>
    <label><input type="checkbox" data-c="pch" ${s.ch ? 'checked' : ''}> ${T('challenge')}</label> ${c.lv >= dz.req ? btn('gdun', T('enter'), '', '') : `<span class="bad">${T('unlock_lv', { n: dz.req })}</span>`}
    <h4>${N(wz.name)} <span class="dim">Lv ${D.BOSSES[wz.boss].lv[s.wd]}</span></h4><div>${dsel('wd', c.unlock.diff.world)}</div><div class="dim">${T('world_desc')} · ${T('weak')}: ${D.BOSSES[wz.boss].weak.join(', ')}</div>${c.lv >= wz.req ? btn('gworld', T('enter'), '', '') : `<span class="bad">${T('unlock_lv', { n: wz.req })}</span>`}`
  };
};
acts.travel = d => { UI.close(); SB.Game.enterZone(d.z); };
acts.pdiff = d => { UI.st.pt[d.k] = +d.v; UI.render(); };
acts.pch = (d, e, v) => { UI.st.pt.ch = e.target.checked; };
acts.gdun = () => { const s = UI.st.pt; UI.close(); SB.Game.startDungeon(s.dd, s.ch); };
acts.gworld = () => { const s = UI.st.pt; UI.close(); SB.Game.startWorld(s.wd, s.ch); };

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
acts.hire = d => { const c = C0(), cost = 120 + c.lv * 60; if (c.gold < cost) { UI.toast(T('no_gold'), '#f88'); return; } c.gold -= cost; c.merc = { type: d.k, stance: 'follow', down: false }; UI.toast(T('hired'), '#7f7'); SB.Game.enterZone('town'); UI.render(); };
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
  [5, 10, 15, 20, 25, 30].forEach(l => { h += row('l' + l, T('rew_mile') + ' Lv' + l, c.lv >= l && !(r.mile && r.mile[l]), T('rare_item')); });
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
  else if (c.lv >= D.MAX_LV && c.codex.boss.wrath_titan) h += Object.keys(D.AWAKENINGS).map(k => `<div class="shopitem"><b>${N(D.AWAKENINGS[k].name)}</b> <span class="dim">${Object.keys(D.AWAKENINGS[k].stats).map(s => stLabel(s) + ' ' + fmtv(s, D.AWAKENINGS[k].stats[s])).join(', ')}</span> ${btn('awk', T('awaken'), `data-k="${k}"`, 'sm')}</div>`).join('');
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
acts.respawn = () => { UI.close(); SB.Game.respawn(); };

/* ---- pause menu & settings ---- */
panels.menu = function () {
  const s = SB.settings, tab = UI.tab.menu || 'main';
  let h = `<div class="bar">${['main', 'settings', 'keys', 'save'].map(x => `<button class="b sm ${tab === x ? 'act' : ''}" data-a="mt" data-t="${x}">${T('mt_' + x)}</button>`).join('')}</div>`;
  const chk = (k, l) => `<label class="srow"><input type="checkbox" data-c="setb" data-k="${k}" ${s[k] ? 'checked' : ''}> ${T(l)}</label>`;
  const sel = (k, opts) => `<select data-c="sets" data-k="${k}">${opts.map(o => `<option value="${o[0]}" ${String(s[k]) === String(o[0]) ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  if (tab === 'main') h += `<div class="btns col">${btn('resume', T('resume'))}${btn('savenow', T('save_now'))}${btn('quit', T('quit_title'))}</div><div class="dim">${SB.Save.persistent ? T('save_ok') : '<span class="bad">' + T('save_mem') + '</span>'}</div><div class="dim">${T('controls_help')}</div>`;
  else if (tab === 'settings') h += `<div class="srow">${T('language')}: ${sel('lang', [['th', 'ไทย'], ['en', 'English']])}</div><div class="srow">${T('quality')}: ${sel('quality', [['high', T('q_high')], ['med', T('q_med')], ['low', T('q_low')]])}</div><div class="srow">${T('ui_scale')}: ${sel('uiScale', [[0.85, '85%'], [1, '100%'], [1.2, '120%'], [1.4, '140%']])}</div><div class="srow">${T('colorblind')}: ${sel('cb', [['none', T('none')], ['p', 'Protanopia'], ['d', 'Deuteranopia'], ['t', 'Tritanopia']])}</div><div class="srow">${T('loot_filter')}: ${sel('lootMin', D.RARITY.slice(1).map((r, i) => [i + 1, N(r)]))}</div>${chk('contrast', 's_contrast')}${chk('shake', 's_shake')}${chk('flash', 's_flash')}${chk('particles', 's_part')}${chk('dmgNums', 's_dmg')}${chk('hitstop', 's_hitstop')}${chk('aimAssist', 's_aim')}${chk('fps', 's_fps')}${chk('mini', 's_mini')}`;
  else if (tab === 'keys') h += `<div class="keys">${Object.keys(SB.DEFAULT_KEYS).map(a => `<div class="krow"><span>${T('k_' + a)}</span><button class="b sm" data-a="rebind" data-k="${a}">${UI.rebinding === a ? '…' : SB.keyLabel(SB.key(a))}</button></div>`).join('')}</div>${btn('keyreset', T('reset'), '', 'sm')}<div class="dim">${T('mouse_help')}</div>`;
  else h += `<div class="dim">${T('export_note')}</div><div class="btns">${btn('export', T('export_copy'), '', 'sm')}</div><textarea id="savebox" rows="5" placeholder="${T('paste_here')}"></textarea><div class="btns">${btn('import', T('import'), '', 'sm')}</div><div class="warn">${T('import_warn')}</div>`;
  return { title: T('menu'), html: h };
};
acts.mt = d => { UI.tab.menu = d.t; UI.render(); };
acts.resume = () => UI.close();
acts.savenow = async () => { await SB.Game.persist(); UI.toast(T('saved'), '#7f7'); };
acts.quit = async () => { UI.close(); await SB.Game.quit(); SB.Main.toTitle(); };
acts.setb = (d, e) => { SB.settings[d.k] = e.target.checked; SB.saveSettings(); UI.applySettings(); };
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
  $('hotbar').innerHTML = [...Array(10).keys()].map(i => `<div class="hs" id="hs${i}" data-hb="${i}"><span class="k">${SB.keyLabel(SB.key('h' + i))}</span><span class="hi" id="hi${i}"></span><span class="cdo" id="cd${i}"></span><span class="hq" id="hq${i}"></span></div>`).join('');
  $('hotbar').onclick = e => { const el = e.target.closest('[data-hb]'); if (el) SB.Game.useHotbar(+el.dataset.hb); };
  $('menubtns').innerHTML = [['char', 'C', T('character')], ['inv', 'I', T('inventory')], ['skills', 'K', T('skills')], ['quest', 'Q', T('quests')], ['codex', 'X', T('codex')], ['menu', '☰', T('menu')]].map(b => `<button data-open="${b[0]}" title="${b[2]}">${b[1]}</button>`).join('');
  $('menubtns').onclick = e => { const el = e.target.closest('[data-open]'); if (el) UI.open(el.dataset.open); };
  last = {};
};
UI.onStart = function () { UI.applySettings(); UI.buildHud(); $('hud').style.display = 'block'; $('title').style.display = 'none'; $('modal').classList.remove('on'); UI.modal = null; UI.showTut(); UI.dirty = true; };
UI.hotkeys = function () {
  if (SB.input._rebind) return; const I = SB.input;
  const map = { inv: 'inv', char: 'char', skills: 'skills', quest: 'quest', codex: 'codex', ach: 'codex' };
  if (UI.modal) { if (SB.keyPressed('menu') || I.pressed.Escape) { UI.close(); return; } for (const k in map) if (SB.keyPressed(k) && UI.modal === map[k]) { UI.close(); return; } return; }
  if (G.p && G.p.dead) return;
  for (const k in map) if (SB.keyPressed(k)) { UI.open(map[k]); return; }
  if (SB.keyPressed('menu')) UI.open('menu');
};
const rcol = c => c;
UI.frame = function (dt) {
  const c = C0(), p = G.p; if (!c || !p) return;
  const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  const w = (id, f) => { const v = Math.round(U.clamp(f, 0, 1) * 1000); if (last[id] !== v) { last[id] = v; $(id).style.width = v / 10 + '%'; } };
  w('hpf', p.hp / p.maxHp); w('mpf', p.mp / p.st.maxMp); w('xpf', c.lv >= D.MAX_LV ? c.para.xp / SB.paraNeed(c.para.lv) : c.xp / SB.expNeed(c.lv));
  set('hptx', Math.ceil(p.hp) + '/' + p.maxHp); set('mptx', Math.floor(p.mp) + '/' + p.st.maxMp); set('lvtx', 'Lv ' + c.lv + (c.lv >= D.MAX_LV ? ' ✦' + c.para.lv : '') + ' · ' + c.name); set('goldtx', '💰 ' + U.fmt(c.gold));
  set('ztx', N(D.ZONES[G.zone].name) + (G.run && G.run.zone === 'dungeon' ? ' · ' + T('room') + ' ' + (G.run.room + 1) + '/4' : ''));
  if (c.ap > 0 || c.sp > 0) set('pts', (c.ap > 0 ? '+' + c.ap + ' ' + T('ap') : '') + ' ' + (c.sp > 0 ? '+' + c.sp + ' ' + T('sp') : '')); else set('pts', '');
  // hotbar
  for (let i = 0; i < 10; i++) {
    const h = c.hotbar[i]; const hi = $('hi' + i), cdo = $('cd' + i), hq = $('hq' + i); let ic = '', cdf = 0, q = '', ok = true;
    if (h && h.t === 'skill') { const s = D.SKILLS[h.id]; ic = s.ic; const cd = p.cd[h.id] || 0; cdf = cd > 0 ? cd / (p.cdMax[h.id] || 1) : 0; ok = p.mp >= s.mp; hi.style.color = D.ELE_COLOR[s.ele || 'phys']; }
    else if (h && h.t === 'item') { const d = D.CONS[h.id]; ic = d.ic; q = SB.countOf(c, h.kind, h.id); cdf = (d.heal || d.mana) && p.potCd > 0 ? p.potCd / 8 : 0; ok = q > 0; hi.style.color = d.col; }
    if (last['hi' + i] !== ic) { last['hi' + i] = ic; hi.textContent = ic; }
    hq.textContent = q; const cv = cdf > 0 ? (cdf * 100).toFixed(0) : '0'; if (last['cd' + i] !== cv) { last['cd' + i] = cv; cdo.style.height = cv + '%'; } $('hs' + i).style.opacity = ok ? 1 : 0.45;
  }
  // buffs
  const bf = [...c.buffs.map(b => ({ i: D.CONS[b.id].ic, t: Math.ceil(b.left) })), ...p.tbuf.map(b => ({ i: '!', t: Math.ceil(b.t) }))].map(b => `<span>${b.i}${b.t}</span>`).join(''); if (last.bf !== bf) { last.bf = bf; $('buffs').innerHTML = bf; }
  // boss bar
  const bs = G.boss; if (bs && !bs.dead) { $('bossbar').style.display = 'block'; const b = D.BOSSES[bs.bid]; set('bossnm', N(b.name) + ' — ' + N(b.phases[bs.ai.phase].name)); w('bossf', bs.hp / bs.maxHp); w('bossp', bs.poise / bs.poiseMax); } else $('bossbar').style.display = 'none';
  // merc
  const mc = G.ents.find(e => e.kind === 'merc'); if (mc && !mc.dead) { $('mercbar').style.display = 'block'; w('mercf', mc.hp / mc.maxHp); set('mercnm', N(D.MERCS[mc.type].name) + ' · ' + T('st_' + (c.merc.stance || 'follow'))); } else $('mercbar').style.display = 'none';
  // arena
  const ar = $('arenabox'); if (G.run && G.run.zone === 'arena') { ar.style.display = 'block'; const b = G.run.bot; ar.innerHTML = `${T('arena')} · ${Math.floor(G.run.t)}s<div class="bar2"><i style="width:${Math.max(0, b.hp / b.maxHp * 100)}%"></i></div>`; } else ar.style.display = 'none';
  // quests
  const qs = Object.keys(c.q.active).slice(0, 4).map(qid => { const q = D.QUESTS[qid]; if (!q) return ''; const pr = Math.min(SB.Q.prog(qid), q.obj.n); return `<div class="${pr >= q.obj.n ? 'good' : ''}">${q.main ? '★' : '•'} ${E(N(q.name))} ${pr}/${q.obj.n}</div>`; }).join(''); if (last.qs !== qs) { last.qs = qs; $('qtrack').innerHTML = qs; }
  // log
  if (UI.logDirty) { UI.logDirty = false; $('log').innerHTML = logLines.slice(-6).map(l => `<div style="color:${l.c}">${E(l.m)}</div>`).join(''); }
  // interaction prompt + labels
  UI.labels(); if (G.fps != null && SB.settings.fps) set('fps', G.fps + ' FPS');
  if (!(G.time % 1 > 0.5 && UI._tm === Math.floor(G.time))) { }
  if (SB.input.down[SB.key('up')] || SB.input.down[SB.key('left')] || SB.input.down[SB.key('down')] || SB.input.down[SB.key('right')]) { if (SB.tut) SB.tut('move'); }
  UI.drawMini(); if (UI.dirty) { UI.dirty = false; last = Object.assign({}, last, { qs: null }); if (UI.modal) UI.render(); }
  if (G.recall > 0) set('recall', T('recalling') + ' ' + G.recall.toFixed(1)); else set('recall', '');
};
UI.labels = function () {
  const lab = $('labels'), cv = $('cv'), r = cv.getBoundingClientRect(), sx = r.width / G.W, sy = r.height / G.H; const out = [];
  const add = (x, y, text, col) => { const px = (x - G.cam.x) * sx + r.left, py = (y - G.cam.y) * sy + r.top; if (px < -50 || py < -20 || px > innerWidth + 50 || py > innerHeight + 20) return; out.push(`<span style="left:${px}px;top:${py}px;color:${col || '#fff'}">${text}</span>`); };
  for (const n of G.map.npcs) if (!n.dummy) add((n.x + 0.5) * TS, (n.y + 0.5) * TS - 20, T('npc_' + n.id), '#ffe9a8');
  for (const e of G.ents) if (e.kind === 'dummy') add(e.x, e.y - 18, T('dummy') + ' ' + U.fmt(e.log.reduce((a, b) => a + b.d, 0) / 5) + ' DPS', '#ddd');
  for (const e of G.ents) if (e.kind === 'enemy' && e.elite && !e.dead) add(e.x, e.y - e.r - 14, e.elite.map(m => N(D.ELITE_MODS[m].name)).join('+') + ' ' + N(e.def.name), D.ELITE_MODS[e.elite[0]].color);
  for (const pt of G.map.portals) if (!pt.hidden) add(pt.x, pt.y - 12, T('exit'), '#d9c8ff');
  const it = SB.Game.nearestInteract(); let prompt = '';
  if (it) { prompt = `[${SB.keyLabel(SB.key('interact'))}] ` + (it.type === 'npc' ? T('npc_' + it.n.id) : it.type === 'portal' ? T('exit') : it.type === 'chest' ? T('open_chest') : T('dummy')); }
  let near = null, nd = 40; for (const l of G.loot) { const d = Math.hypot(l.x - G.p.x, l.y - G.p.y); if (d < nd && l.it.kind === 'gear') { nd = d; near = l; } }
  if (near) { add(near.x, near.y - 14, E(SB.itemName(near.it)), SB.rarCol(near.it)); }
  const h = out.join(''); if (last.lab !== h) { last.lab = h; lab.innerHTML = h; }
  if (last.prompt !== prompt) { last.prompt = prompt; $('prompt').textContent = prompt; $('prompt').style.display = prompt ? 'block' : 'none'; }
};
let miniCache = null;
UI.drawMini = function () {
  if (!SB.settings.mini) return; const cv = $('mini'), x = cv.getContext('2d'), m = G.map, p = G.p; if (!m) return;
  if (!m.mini) { const o = document.createElement('canvas'); o.width = m.w; o.height = m.h; const ox = o.getContext('2d'); for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) { const v = m.t[ty * m.w + tx]; ox.fillStyle = v === 1 || v === 3 ? '#555' : v === 2 ? '#a33' : '#222'; ox.fillRect(tx, ty, 1, 1); } m.mini = o; }
  if (m.t !== m._mt) { m.mini = null; m._mt = m.t; }
  const vw = 48, vh = 32; x.fillStyle = '#000'; x.fillRect(0, 0, cv.width, cv.height);
  const px = p.x / TS, py = p.y / TS; let sx = U.clamp(px - vw / 2, 0, Math.max(0, m.w - vw)), sy = U.clamp(py - vh / 2, 0, Math.max(0, m.h - vh));
  if (m.mini) { x.imageSmoothingEnabled = false; x.drawImage(m.mini, sx, sy, vw, vh, 0, 0, cv.width, cv.height); }
  const k = cv.width / vw; const dot = (wx, wy, col, s) => { const dx = (wx / TS - sx) * k, dy = (wy / TS - sy) * k; if (dx < 0 || dy < 0 || dx > cv.width || dy > cv.height) return; x.fillStyle = col; x.fillRect(dx - s / 2, dy - s / 2, s, s); };
  for (const n of m.npcs) if (!n.dummy) dot((n.x + 0.5) * TS, (n.y + 0.5) * TS, '#fd5', 3);
  for (const pt of m.portals) if (!pt.hidden) dot(pt.x, pt.y, '#a6f', 4);
  for (const e of G.ents) { if (e.dead) continue; if (e.kind === 'enemy') dot(e.x, e.y, '#f44', 2); else if (e.kind === 'boss') dot(e.x, e.y, '#f80', 5); else if (e.kind === 'merc') dot(e.x, e.y, '#5f5', 2); else if (e.kind === 'bot') dot(e.x, e.y, '#f44', 3); }
  dot(p.x, p.y, '#fff', 3);
};
UI.checkAch = function () {
  const c = C0(); if (!c) return; for (const a of D.ACH) { if (c.ach[a.id]) continue; const v = a.stat === 'maxLv' ? c.lv : (c.stats[a.stat] || 0); if (v >= a.goal) { c.ach[a.id] = 1; C.gold(a.gold); UI.toast('🏆 ' + N(a.name) + ' +' + a.gold + 'g', '#ffd23f'); } }
};
/* tutorial */
const TUT = ['move', 'attack', 'dodge', 'skill', 'loot', 'inv', 'npc', 'zone:plains'];
UI.showTut = function () { const c = C0(); const e = $('tut'); if (!c || c.tut >= TUT.length || c.tutOff) { e.style.display = 'none'; return; } e.style.display = 'block'; e.innerHTML = `${T('tut_' + c.tut)} <button data-a="tutskip">${T('skip')}</button>`; };
SB.tut = function (ev) { const c = C0(); if (!c || c.tut >= TUT.length) return; if (TUT[c.tut] === ev) { c.tut++; UI.showTut(); } };
$('tut').addEventListener('click', e => { if (e.target.dataset.a === 'tutskip') { C0().tut = TUT.length; UI.showTut(); } });

/* wire */
SB.UI.init = function () { };
})();
