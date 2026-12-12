/* HUD menu collapse: all the menu buttons (#menubtns) fold into one toggle button (☰). State is remembered. Buttons stay direct children of #menubtns,
   so every module that adds a button with buildHud keeps working; hotkeys work whether the menu is open or closed. */
(function () {
'use strict';
const SB = window.SB, UI = SB && SB.UI; if (!UI) return;
const KEY = 'sinbound_menu_open', get = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
const set = v => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { } };
const css = document.createElement('style');
css.textContent = '#menubtns{padding-right:3.1em;min-height:2.7em;max-width:min(27em,40vw)!important}#menubtns #mbtoggle{position:absolute;right:0;bottom:0;font-size:1em;color:#e8d8b0;font-weight:bold;z-index:2}'
  + '#menubtns #mbtoggle.open{filter:brightness(1.3)}#menubtns.mcol>button:not(#mbtoggle){display:none!important}'
  + '#menubtns #mbtoggle.dot:after{content:"";position:absolute;right:2px;top:2px;width:.65em;height:.65em;border-radius:50%;background:#e33;box-shadow:0 0 0 1px #000,0 0 6px #f55}';
document.head.appendChild(css);
function apply(mb) { const open = get(); mb.classList.toggle('mcol', !open); const t = mb.querySelector('#mbtoggle'); if (t) { t.classList.toggle('open', open); t.textContent = open ? '✕' : '☰'; t.title = open ? SB.t('hm_close') : SB.t('hm_open'); } }
function ensure() { const mb = document.getElementById('menubtns'); if (!mb) return; if (!mb.querySelector('#mbtoggle')) { const b = document.createElement('button'); b.id = 'mbtoggle'; b.className = 'pf'; mb.appendChild(b); } apply(mb); }
Object.assign(SB.STR, { hm_open: ['Menu (show buttons)', 'เมนู (แสดงปุ่ม)'], hm_close: ['Hide menu buttons', 'ซ่อนปุ่มเมนู'] });
const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { ensure(); } catch (e) { console.error(e); } return r; };
document.addEventListener('click', e => {
  const mb = document.getElementById('menubtns'); if (!mb || !mb.contains(e.target)) return;
  if (e.target.closest('#mbtoggle')) { set(!get()); apply(mb); e.stopPropagation(); return; }
  if (e.target.closest('[data-open]') && get()) { set(false); apply(mb); } /* picking a panel folds the menu again */
}, true);
setInterval(() => { try { const mb = document.getElementById('menubtns'), t = mb && mb.querySelector('#mbtoggle'); if (!mb) return; if (!t) { ensure(); return; } t.classList.toggle('dot', !get() && !!mb.querySelector('.dnew,.dot,.badge:not(#mbtoggle)')); } catch (e) { } }, 1000);
})();
