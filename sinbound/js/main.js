/* SINBOUND main: title screen, character select/creation, boot */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U;
const $ = id => document.getElementById(id), T = SB.t, N = SB.n, E = U.esc;
const Main = SB.Main = {};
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
      if (c) h += `<div class="cslot"><div class="cn" style="color:${D.CLASSES[c.cls].color}">${E(c.name)}</div><div class="dim">${N(D.CLASSES[c.cls].name)} · Lv ${c.lv}${c.lv >= D.MAX_LV ? ' ✦' + c.para.lv : ''}</div><div style="color:${D.SINS[c.sin].color}">${N(D.SINS[c.sin].name)}</div><div class="btns"><button class="b" data-m="play" data-i="${i}">${T('play')}</button><button class="b sm" data-m="ren" data-i="${i}">${T('rename')}</button><button class="b sm bad" data-m="del" data-i="${i}">${T('delete')}</button></div></div>`;
      else h += `<div class="cslot empty"><button class="b" data-m="new">${T('new_char')}</button></div>`;
    }
    h += `</div><div class="dim sm">${T('controls_help')}</div><div class="dim sm">${T('prototype_note')}</div>`;
  } else {
    h += `<div class="create"><input id="cname" maxlength="14" placeholder="${T('char_name')}" value="${E(draft.name)}">
    <h4>${T('choose_class')}</h4><div class="opts">${Object.keys(D.CLASSES).map(k => `<div class="opt ${draft.cls === k ? 'on' : ''}" data-m="cls" data-v="${k}" style="border-color:${D.CLASSES[k].color}"><b style="color:${D.CLASSES[k].color}">${N(D.CLASSES[k].name)}</b><div class="dim">${N(D.CLASSES[k].desc)}</div></div>`).join('')}</div>
    <h4>${T('choose_sin')}</h4><div class="opts sins">${Object.keys(D.SINS).map(k => `<div class="opt ${draft.sin === k ? 'on' : ''}" data-m="sin" data-v="${k}" style="border-color:${D.SINS[k].color}"><b style="color:${D.SINS[k].color}">${N(D.SINS[k].name)}</b><div class="dim">${N(D.SINS[k].desc)}</div><div class="dim">${T('sin_skill')}: ${N(D.SKILLS[D.SINS[k].skill].name)}</div></div>`).join('')}</div>
    <div class="btns"><button class="b" data-m="create">${T('start')}</button><button class="b sm" data-m="back">${T('back')}</button></div></div>`;
  }
  el.innerHTML = h + '</div>';
  const inp = $('cname'); if (inp) inp.oninput = () => { draft.name = inp.value; };
};
$('title').addEventListener('click', async e => {
  const el = e.target.closest('[data-m]'); if (!el) return; const m = el.dataset.m, v = el.dataset.v, i = +el.dataset.i;
  if (m === 'lang') { SB.settings.lang = v; SB.saveSettings(); Main.render(); }
  else if (m === 'new') { view = 'create'; draft = { name: '', cls: 'swordsman', sin: 'pride' }; Main.render(); }
  else if (m === 'back') { view = 'select'; Main.render(); }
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
