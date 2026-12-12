/* SINBOUND main: title screen, character select/creation, boot */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U;
const $ = id => document.getElementById(id), T = SB.t, N = SB.n, E = U.esc;
const Main = SB.Main = {};
const IC = (k, c) => SB.UI && SB.UI.IC ? SB.UI.IC(k, c) : '';
const POR = (k, n) => SB.UI && SB.UI.portrait ? `<img class="por" alt="" src="${SB.UI.portrait(k, n)}">` : '';
let gtab = 'sprites';
let chars = [], view = 'select', draft = { name: '', cls: 'swordsman', sin: 'pride' };
Main.toTitle = async function () { $('hud').style.display = 'none'; $('title').style.display = 'flex'; SB.G.state = 'title'; chars = await SB.Save.list(); view = 'select'; Main.render(); };
const BK = () => SB.Book || {};
const lockLv = [0, 10, 20, 30];
let selSlot = 0;
function slotOpen(i) { return true;
  /* locks removed by owner request */ if (chars[i]) return true; if (i === 0) return true; const need = lockLv[i] || 10 * i, best = chars.reduce((m, c) => Math.max(m, c.lv || 1), 0); return best >= need; }
function statBars(cls) {
  const b = D.CLASSES[cls].base, f = (v, m) => Math.max(0.12, Math.min(1, v / m));
  return [['hp', 'HP', f(b.vit + b.str * 0.4, 9), '#e0485a'], ['mp', 'MP', f(b.int + b.wis, 15), '#5b8def'], ['atk', 'ATK', f(Math.max(b.str, b.dex, b.int), 9.5), '#f0a43c'], ['def', 'DEF', f(b.vit + b.str * 0.3, 9), '#3cc4b4'], ['spd', 'SPD', f(b.dex, 9.5), '#a070e8']];
}
function heroCard(sub) {
  const K = D.CLASSES[sub.cls], S = D.SINS[sub.sin];
  return `<aside class="tt-card" style="--sc:${S.color}"><div class="tt-sigil">${IC('sin:' + sub.sin, 'l')}</div>
    <div class="tt-hero"><i class="tt-aura"></i>${POR('player_' + sub.cls, 6)}<i class="tt-ring"></i></div>
    <div class="tt-nm">${E(sub.name)}</div><div class="tt-lv">Lv. ${sub.lv}</div>
    <div class="tt-tag" style="color:${K.color}">${IC('class:' + sub.cls, 's')} ${N(K.name)}</div>
    <div class="tt-ds">${N(K.desc)}</div>
    <div class="tt-bars">${statBars(sub.cls).map(([k, l, v, c]) => `<div class="tt-br"><span class="tt-bi" style="color:${c}">${l}</span><i><b style="width:${Math.round(v * 100)}%;background:${c}"></b></i></div>`).join('')}</div>
    ${sub.slot != null ? `<div class="tt-acts"><button class="b sm" data-m="ren" data-i="${sub.slot}">${T('rename')}</button><button class="b sm bad" data-m="del" data-i="${sub.slot}">${T('delete')}</button></div>` : ''}</aside>`;
}
function infoPanel(sub, mode) {
  const K = D.CLASSES[sub.cls], S = D.SINS[sub.sin], sk = (K.skills || []).slice(0, 4).map(k => D.SKILLS[k] ? `<span class="tt-chip">${IC('skill:' + k, 's')} ${N(D.SKILLS[k].name)}</span>` : '').join('');
  const txt = mode === 'sin' ? `<b style="color:${S.color}">${N(S.name)}</b> ${N(S.desc)}<div class="dim">${T('sin_skill')}: ${N(D.SKILLS[S.skill].name)}</div>` : `<b style="color:${K.color}">${N(K.name)}</b> ${N(K.desc)}`;
  return `<section class="tt-info"><div class="tt-ihd"><i></i>${T('tt_info')}<i></i></div><div class="tt-ib"><div class="tt-it"><div>${txt}</div><div class="tt-chips"><span class="dim">${T('tt_start_sk')}</span>${sk}</div></div>
    <div class="tt-art" style="--sc:${S.color}"><i></i>${POR('player_' + sub.cls, 6)}<span>${IC('sin:' + sub.sin, 's')} ${N(S.name)}</span></div></div></section>`;
}
const STEP_SVG = ['<path d="M0-7a3.6 3.6 0 1 1 0 7.2A3.6 3.6 0 0 1 0-7zM-6.5 8c0-4 3-6 6.5-6s6.5 2 6.5 6z"/>', '<path d="M-7-7L7 7M7-7L-7 7" stroke-width="2.6" stroke="currentColor" fill="none"/><path d="M-7-7h3l-3 3zM7-7h-3l3 3z"/>', '<circle r="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M-1.2-8h2.4l.6 2.6 2-1 1.7 1.7-1 2 2.6.6v2.4l-2.6.6 1 2-1.7 1.7-2-1-.6 2.6h-2.4l-.6-2.6-2 1-1.7-1.7 1-2-2.6-.6v-2.4l2.6-.6-1-2 1.7-1.7 2 1z" opacity=".9"/>', '<path d="M-6 0l4 4.5L7-5" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'];
function stepsHdr(cur) {
  return `<nav class="tt-steps">${[0, 1, 2, 3].map(i => `<div class="tt-st ${i === cur ? 'on' : i < cur ? 'done' : ''}"><span class="dia"><svg viewBox="-12 -12 24 24" fill="currentColor">${STEP_SVG[i]}</svg></span><em>${T('tt_s' + (i + 1))}</em></div>${i < 3 ? '<u></u>' : ''}`).join('')}</nav>`;
}
Main.render = function () {
  const el = $('title'); const L = SB.settings.lang;
  const lang = `<div class="tt-tools"><button class="b sm ${L === 'th' ? 'act' : ''}" data-m="lang" data-v="th">ไทย</button><button class="b sm ${L === 'en' ? 'act' : ''}" data-m="lang" data-v="en">EN</button><button class="b sm" data-m="gal" title="${T('gallery')}">${IC('ui:codex', 's')}</button></div>`;
  const logo = `<div class="tt-logo"><h1>SINBOUND</h1><div>${T('tt_slogan')}</div></div>`;
  const warn = SB.Save.persistent ? '' : `<div class="warn tt-warn">${T('save_mem')}</div>`;
  if (view === 'gallery') {
    el.className = '';
    el.innerHTML = `<div class="tbox"><h1>SINBOUND</h1><div class="btns" style="justify-content:center"><button class="b sm" data-m="back">${T('back')}</button>${['sprites', 'icons', 'fx', 'tiles'].map(t => `<button class="b sm ${gtab === t ? 'act' : ''}" data-m="gtab" data-v="${t}">${T('g_' + t)}</button>`).join('')}</div><div id="gal" class="gal"></div></div>`;
    const gal = $('gal'); if (gal) Main.fillGallery(gal); return;
  }
  el.className = 'tt-on';
  let sub, main, cta, step;
  if (view === 'select') {
    step = 0; if (!chars[selSlot] && chars.length) selSlot = 0;
    const cur = chars[selSlot], firstEmpty = chars.length;
    sub = cur ? { name: cur.name, cls: cur.cls, sin: cur.sin, lv: cur.lv, slot: selSlot } : { name: 'Sinner', cls: draft.cls, sin: draft.sin, lv: 1 };
    let slots = '';
    for (let i = 0; i < 4; i++) {
      const c = chars[i];
      if (c) slots += `<div class="tt-slot has ${i === selSlot ? 'sel' : ''}" data-m="slot" data-i="${i}" style="--sc:${D.SINS[c.sin].color}"><div class="tt-sp">${POR('player_' + c.cls, 4)}</div><div class="tt-sn">${E(c.name)}</div><div class="tt-sc" style="color:${D.CLASSES[c.cls].color}">${N(D.CLASSES[c.cls].name)}</div><div class="tt-sl">Lv ${c.lv}${c.lv >= D.MAX_LV ? ' ✦' + c.para.lv : ''}</div><div class="tt-ss" style="color:${D.SINS[c.sin].color}">${IC('sin:' + c.sin, 's')} ${N(D.SINS[c.sin].name)}</div></div>`;
      else if (false) slots += `<div class="tt-slot lock"><svg viewBox="0 0 24 24" class="tt-lk"><path d="M7 10V7a5 5 0 0 1 10 0v3h1.5v11h-13V10zm2 0h6V7a3 3 0 0 0-6 0z" fill="currentColor"/></svg><div class="tt-sn">${T('tt_locked')}</div><div class="dim">${T('tt_unlock')}</div><div class="tt-need">Lv. ${lockLv[i]}</div></div>`;
      else if (true) slots += `<div class="tt-slot new ${!cur && i === firstEmpty ? 'sel' : ''}" data-m="new"><i class="tt-plus"></i><div class="tt-sn">${T('new_char').replace(/^\+\s*/, '')}</div></div>`;
      else slots += `<div class="tt-slot empty"><div class="dim">—</div></div>`;
    }
    main = `<section class="tt-panel"><div class="tt-ph"><span>${T('tt_s1')}</span></div><div class="tt-psub">${T('tt_sub1')}</div><div class="tt-slots">${slots}</div></section>${infoPanel(sub, 'cls')}`;
    cta = cur ? `<button class="tt-cta" data-m="play" data-i="${selSlot}">${T('play')} <i>➜</i></button>` : `<button class="tt-cta" data-m="new">${T('tt_start')} <i>➜</i></button>`;
  } else {
    const st = draft.step || 'class'; step = st === 'class' ? 1 : st === 'custom' ? 2 : 3;
    sub = { name: draft.name.trim() || 'Sinner', cls: draft.cls, sin: draft.sin, lv: 1 };
    const clsCards = Object.keys(D.CLASSES).map(k => `<div class="opt tt-opt ${draft.cls === k ? 'on' : ''}" data-m="cls" data-v="${k}" style="--sc:${D.CLASSES[k].color}"><div class="tt-sp">${POR('player_' + k, 4)}</div><div class="tt-sn" style="color:${D.CLASSES[k].color}">${IC('class:' + k, 's')} ${N(D.CLASSES[k].name)}</div><div class="tt-od">${N(D.CLASSES[k].desc)}</div></div>`).join('');
    const sinCards = Object.keys(D.SINS).map(k => `<div class="opt tt-opt sin ${draft.sin === k ? 'on' : ''}" data-m="sin" data-v="${k}" style="--sc:${D.SINS[k].color}"><div class="tt-sn" style="color:${D.SINS[k].color}">${IC('sin:' + k, 'm')} ${N(D.SINS[k].name)}</div><div class="tt-od">${N(D.SINS[k].desc)}</div><div class="tt-ok">${T('sin_skill')}: ${N(D.SKILLS[D.SINS[k].skill].name)}</div></div>`).join('');
    if (st === 'class') main = `<section class="tt-panel"><div class="tt-ph"><span>${T('tt_s2')}</span></div><div class="tt-psub">${T('choose_class')}</div><div class="tt-cls">${clsCards}</div></section>${infoPanel(sub, 'cls')}`;
    else if (st === 'custom') main = `<section class="tt-panel"><div class="tt-ph"><span>${T('tt_s3')}</span></div><div class="tt-psub">${T('choose_sin')}</div><label class="tt-name">${T('tt_name')}<input id="cname" maxlength="14" placeholder="${T('char_name')}" value="${E(draft.name)}"></label><div class="tt-sins">${sinCards}</div></section>${infoPanel(sub, 'sin')}`;
    else main = `<section class="tt-panel"><div class="tt-ph"><span>${T('tt_s4')}</span></div><div class="tt-psub">${T('tt_sub4')}</div><div class="tt-sum"><div><em>${T('char_name')}</em><b>${E(sub.name)}</b></div><div><em>${T('choose_class')}</em><b style="color:${D.CLASSES[draft.cls].color}">${N(D.CLASSES[draft.cls].name)}</b></div><div><em>${T('choose_sin')}</em><b style="color:${D.SINS[draft.sin].color}">${N(D.SINS[draft.sin].name)}</b></div></div></section>${infoPanel(sub, 'sin')}`;
    cta = st === 'confirm' ? `<button class="tt-cta" data-m="create">${T('tt_begin')} <i>➜</i></button>` : `<button class="tt-cta" data-m="next">${T('tt_next')} <i>➜</i></button>`;
  }
  el.innerHTML = `<div class="tt"><header class="tt-top">${logo}${stepsHdr(step)}${lang}</header>${warn}<div class="tt-main">${heroCard(sub)}<div class="tt-right">${main}</div></div>
    <footer class="tt-foot"><button class="tt-esc" data-m="back" ${view === 'select' ? 'disabled' : ''}><kbd>ESC</kbd> ${T('back')}</button>${cta}<span class="tt-hint">${T('tt_hint')}</span></footer></div>`;
  const inp = $('cname'); if (inp) inp.oninput = () => { draft.name = inp.value; };
};
Main.fillGallery = function (gal) {
  gal.style.cssText = 'max-height:62vh;overflow:auto;text-align:left;padding:.4em;background:#0c0806;border:1px solid #3a2d20';
  if (gtab === 'icons') { if (SB.Icons) { const cv = SB.Icons.sheet(16, 3); cv.style.cssText = 'image-rendering:pixelated;max-width:100%'; gal.appendChild(cv); } }
  else if (gtab === 'sprites') { if (SB.Sprites) for (const k of SB.Sprites.keys()) { const sh = SB.Sprites.sheet(k); if (!sh) continue; const d = document.createElement('div'); d.style.margin = '.3em 0'; d.innerHTML = `<div class="dim sm">${k}</div>`; const cv = document.createElement('canvas'); cv.width = sh.width; cv.height = sh.height; cv.getContext('2d').drawImage(sh, 0, 0); const sc = sh.width > 300 ? 1 : 2; cv.style.cssText = `image-rendering:pixelated;width:${sh.width * sc}px;background:#1a1410`; d.appendChild(cv); gal.appendChild(d); } }
  else if (gtab === 'tiles') { if (SB.Tiles) { const TL = SB.Tiles, ths = TL.themes.slice(), sel = document.createElement('select'), box = document.createElement('div'); sel.style.cssText = 'margin:.3em 0;font:inherit;background:#1a1410;color:#e8d8b8'; for (const t of ths) { const o = document.createElement('option'); o.value = t; const inf = TL.themeInfo && TL.themeInfo[t]; o.textContent = t + (inf ? ' - ' + inf.name.en : ''); sel.appendChild(o); } for (const [v, l] of [['@blds', 'town: buildings'], ['@ground', 'town: ground tiles']]) { const o = document.createElement('option'); o.value = v; o.textContent = l; sel.appendChild(o); } const show = (lab, cv0, mw) => { if (!cv0) return; const d = document.createElement('div'); d.style.margin = '.4em 0'; d.innerHTML = `<div class="dim sm">${lab}</div>`; cv0.style.cssText = 'image-rendering:pixelated;max-width:' + (mw || '100%') + ';background:#1a1410'; d.appendChild(cv0); box.appendChild(d); }; const render = () => { box.innerHTML = ''; const v = sel.value; try { if (v === '@blds') show('buildings', TL.sheet('blds', null, 2)); else if (v === '@ground') show('ground', TL.sheet('ground', null, 3)); else { show('tiles', TL.sheet('tiles', v, 3)); show('objects', TL.sheet('objs', v, 2)); if (TL.scene) show('sample scene 40x25', TL.scene(v, 40, 25, 1)); } } catch (e) { box.textContent = 'error: ' + e.message; } }; sel.onchange = render; gal.appendChild(sel); gal.appendChild(box); render(); } }
  else { for (const k in (SB.FXMAN || {})) { const m = SB.FXMAN[k]; const d = document.createElement('div'); d.style.margin = '.3em 0'; d.innerHTML = `<div class="dim sm">${k} · ${m.n}f · ${m.w}x${m.h} @${m.fps}</div><img src="assets/fx/${k}.png" style="max-width:100%;image-rendering:pixelated;background:#14100c">`; gal.appendChild(d); } }
};
$('title').addEventListener('click', async e => {
  const el = e.target.closest('[data-m]'); if (!el) return; const m = el.dataset.m, v = el.dataset.v, i = +el.dataset.i;
  if (m === 'lang') { SB.settings.lang = v; SB.saveSettings(); Main.render(); }
  else if (m === 'new') { view = 'create'; draft = { name: '', cls: 'swordsman', sin: 'pride', step: 'class' }; Main.render(); }
  else if (m === 'slot') { selSlot = i; Main.render(); }
  else if (m === 'next') { const ci = $('cname'); if (ci) draft.name = ci.value; draft.step = draft.step === 'class' ? 'custom' : 'confirm'; Main.render(); }
  else if (m === 'back') { if (view === 'create' && draft.step === 'confirm') draft.step = 'custom'; else if (view === 'create' && draft.step === 'custom') draft.step = 'class'; else view = 'select'; Main.render(); }
  else if (m === 'gal') { view = 'gallery'; Main.render(); } else if (m === 'gtab') { gtab = v; Main.render(); }
  else if (m === 'cls') { draft.cls = v; Main.render(); } else if (m === 'sin') { draft.sin = v; Main.render(); }
  else if (m === 'create') { const ci = $('cname'); if (ci) draft.name = ci.value; const nm = (draft.name || '').trim() || 'Sinner'; const c = SB.newChar(nm.slice(0, 14), draft.cls, draft.sin); await SB.Save.put(c); chars = await SB.Save.list(); SB.Game.start(c); }
  else if (m === 'play') { SB.Game.start(SB.migrate(chars[i])); }
  else if (m === 'del') { if (el.dataset.sure) { await SB.Save.del(chars[i].id); chars = await SB.Save.list(); Main.render(); } else { el.dataset.sure = 1; el.textContent = T('sure'); } }
  else if (m === 'ren') { const nn = prompt ? null : null; const c = chars[i]; const box = document.createElement('input'); box.value = c.name; box.maxLength = 14; el.replaceWith(box); box.focus(); box.onkeydown = async ev => { if (ev.key === 'Enter') { c.name = box.value.trim() || c.name; await SB.Save.put(c); chars = await SB.Save.list(); Main.render(); } }; box.onblur = async () => { c.name = box.value.trim() || c.name; await SB.Save.put(c); chars = await SB.Save.list(); Main.render(); }; }
});
window.addEventListener('beforeunload', () => { if (SB.G.state === 'play') SB.Game.persist(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && SB.G.state === 'play') SB.Game.persist(); });
(async function boot() {
  SB.initUiEarly && SB.initUiEarly();
  await SB.Save.init(); chars = await SB.Save.list(); SB.UI.applySettings(); Main.render();
  $('loading').style.display = 'none';
})();
})();
