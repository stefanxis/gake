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
Main.render = function () {
  const el = $('title'); const L = SB.settings.lang;
  let h = `<div class="tbox"><h1>SINBOUND</h1><div class="sub">${T('subtitle')}</div><div class="langsw"><button class="b sm ${L === 'th' ? 'act' : ''}" data-m="lang" data-v="th">ไทย</button><button class="b sm ${L === 'en' ? 'act' : ''}" data-m="lang" data-v="en">EN</button></div>`;
  if (!SB.Save.persistent) h += `<div class="warn">${T('save_mem')}</div>`;
  if (view === 'select') {
    h += `<div class="slots">`;
    for (let i = 0; i < 4; i++) {
      const c = chars[i];
      if (c) h += `<div class="cslot">${POR('player_' + c.cls, 3)}<div class="cn" style="color:${D.CLASSES[c.cls].color}">${E(c.name)}</div><div class="dim">${N(D.CLASSES[c.cls].name)} · Lv ${c.lv}${c.lv >= D.MAX_LV ? ' ✦' + c.para.lv : ''}</div><div style="color:${D.SINS[c.sin].color}">${IC('sin:' + c.sin, 's')} ${N(D.SINS[c.sin].name)}</div><div class="btns"><button class="b" data-m="play" data-i="${i}">${T('play')}</button><button class="b sm" data-m="ren" data-i="${i}">${T('rename')}</button><button class="b sm bad" data-m="del" data-i="${i}">${T('delete')}</button></div></div>`;
      else h += `<div class="cslot empty"><button class="b" data-m="new">${T('new_char')}</button></div>`;
    }
    h += `</div><div class="btns" style="justify-content:center"><button class="b sm" data-m="gal">${IC('ui:codex', 's')} ${T('gallery')}</button></div><div class="dim sm">${T('controls_help')}</div><div class="dim sm">${T('prototype_note')}</div><div class="dim sm" style="max-width:48em;margin:.6em auto 0;opacity:.7">${T('credits_txt')}</div>`;
  } else if (view === 'gallery') {
    h += `<div class="btns" style="justify-content:center"><button class="b sm" data-m="back">${T('back')}</button>${['sprites', 'icons', 'fx', 'tiles'].map(t => `<button class="b sm ${gtab === t ? 'act' : ''}" data-m="gtab" data-v="${t}">${T('g_' + t)}</button>`).join('')}</div><div id="gal" class="gal"></div>`;
  } else {
    h += `<div class="create"><input id="cname" maxlength="14" placeholder="${T('char_name')}" value="${E(draft.name)}">
    <h4>${T('choose_class')}</h4><div class="opts">${Object.keys(D.CLASSES).map(k => `<div class="opt ${draft.cls === k ? 'on' : ''}" data-m="cls" data-v="${k}" style="border-color:${D.CLASSES[k].color}">${POR('player_' + k, 3)}<br>${IC('class:' + k, 'm')} <b style="color:${D.CLASSES[k].color}">${N(D.CLASSES[k].name)}</b><div class="dim">${N(D.CLASSES[k].desc)}</div></div>`).join('')}</div>
    <h4>${T('choose_sin')}</h4><div class="opts sins">${Object.keys(D.SINS).map(k => `<div class="opt ${draft.sin === k ? 'on' : ''}" data-m="sin" data-v="${k}" style="border-color:${D.SINS[k].color}">${IC('sin:' + k, 'm')} <b style="color:${D.SINS[k].color}">${N(D.SINS[k].name)}</b><div class="dim">${N(D.SINS[k].desc)}</div><div class="dim">${T('sin_skill')}: ${N(D.SKILLS[D.SINS[k].skill].name)}</div></div>`).join('')}</div>
    <div class="btns"><button class="b" data-m="create">${T('start')}</button><button class="b sm" data-m="back">${T('back')}</button></div></div>`;
  }
  el.innerHTML = h + '</div>';
  const inp = $('cname'); if (inp) inp.oninput = () => { draft.name = inp.value; };
  const gal = $('gal'); if (gal) Main.fillGallery(gal);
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
  else if (m === 'new') { view = 'create'; draft = { name: '', cls: 'swordsman', sin: 'pride' }; Main.render(); }
  else if (m === 'back') { view = 'select'; Main.render(); }
  else if (m === 'gal') { view = 'gallery'; Main.render(); } else if (m === 'gtab') { gtab = v; Main.render(); }
  else if (m === 'cls') { draft.cls = v; Main.render(); } else if (m === 'sin') { draft.sin = v; Main.render(); }
  else if (m === 'create') { const nm = ($('cname').value || '').trim() || 'Sinner'; const c = SB.newChar(nm.slice(0, 14), draft.cls, draft.sin); await SB.Save.put(c); chars = await SB.Save.list(); SB.Game.start(c); }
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
