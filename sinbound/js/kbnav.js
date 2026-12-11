/* SINBOUND kbnav: keyboard + gamepad navigation for every menu / panel, and a nicer gamepad layout for gameplay.
   Self-contained: hooks only by wrapping (SB.pollPad) + DOM events + MutationObservers.  Nothing here edits game logic. */
(function () {
'use strict';
const SB = window.SB; if (!SB) return;
const KB = SB.KBNAV = { mode: 'mouse', scope: null, ver: 1 };
const G = SB.G, doc = document, $ = id => doc.getElementById(id);
const T = k => { const s = SB.STR && SB.STR[k]; return s ? (SB.settings && SB.settings.lang === 'en' ? s[0] : s[1]) : k; };

/* ---------------------------------------------------------------- strings (no lang file for this module) */
const S = SB.STR = SB.STR || {};
S.kb_help = ['Keyboard: Arrows move focus (WASD still moves the hero) · Enter/Space select · Esc back · Tab next.  Gamepad: D-pad/stick move · A select · B back · X alt · LB/RB tabs',
  'คีย์บอร์ด: ลูกศรย้ายโฟกัส (WASD ยังเดินตัวละคร) · Enter/Space เลือก · Esc ย้อนกลับ · Tab ถัดไป   จอยเกม: D-pad/stick ย้าย · A เลือก · B ย้อนกลับ · X ทางเลือก · LB/RB สลับแท็บ'];
S.kb_pad_help = ['Gamepad in game: stick move · A/RT attack · B dodge · X interact · Y inventory · LB/RB/D-pad skills (hold LT: LB/RB = slots 7/8; D-pad up/down = potions) · Start menu · Back map',
  'จอยเกมตอนเล่น: stick เดิน · A/RT โจมตี · B หลบ · X โต้ตอบ · Y กระเป๋า · LB/RB/D-pad สกิล (กด LT ค้าง: LB/RB = ช่อง 7/8; D-pad ขึ้น/ลง = ยา) · Start เมนู · Back แผนที่'];
S.kb_hint_kb = ['Arrows move · Enter select · Shift+Enter alt · Esc back', 'ลูกศรย้าย · Enter เลือก · Shift+Enter ทางเลือก · Esc ย้อนกลับ'];
S.kb_hint_pad = ['D-pad/Stick move · A select · X alt · B back · LB/RB tab', 'D-pad/Stick ย้าย · A เลือก · X ทางเลือก · B ย้อนกลับ · LB/RB แท็บ'];
S.kb_pad_on = ['Gamepad connected', 'เชื่อมต่อจอยเกมแล้ว'];

/* ---------------------------------------------------------------- css */
{
  const st = doc.createElement('style'); st.id = 'kbcss';
  st.textContent = `
.kbf{outline:2px solid #ffd23f!important;outline-offset:2px!important;box-shadow:0 0 0 1px #000,0 0 10px 2px #ffd23fb0!important;position:relative;z-index:2;animation:kbpulse 1.1s ease-in-out infinite}
svg .kbf,g.kbf{outline:none!important;box-shadow:none!important;animation:none;filter:drop-shadow(0 0 4px #ffd23f) drop-shadow(0 0 2px #fff)}
.kbf.opt{outline:3px solid #ffd23f!important;outline-offset:-6px!important;box-shadow:inset 0 0 16px #ffd23f88!important}
@keyframes kbpulse{0%,100%{outline-color:#ffd23f}50%{outline-color:#fff4b0}}
[data-kbx]:focus{outline:none}
#kbhint{position:fixed;left:50%;top:.5em;transform:translateX(-50%);z-index:60;display:none;background:#120d09ec;border:1px solid #7a6446;box-shadow:0 0 0 1px #0a0705;padding:.15em .8em;border-radius:3px;font-size:.78em;color:#cdb98e;pointer-events:none;white-space:nowrap;max-width:96vw;overflow:hidden;text-overflow:ellipsis}
#kbhint.on{display:block}
.body .kbhelp{margin:.8em 0 0;max-width:none;text-align:left}
.kbhelp{margin:.6em auto 0;max-width:46em;font-size:.78em;color:#9c8f7a;line-height:1.5}
`;
  doc.head.appendChild(st);
}

/* ---------------------------------------------------------------- helpers */
const CAND = 'button,input,select,textarea,a[href],[data-a],[data-c],[data-m],[data-g],[data-open],.opt,.sic,.slot,.stn,.sthb,[data-kbn]';
const isShown = el => { if (!el.isConnected) return false; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden' && cs.display !== 'none' && cs.pointerEvents !== 'none'; };
const isText = el => { const t = el.tagName; if (t === 'TEXTAREA') return true; if (t !== 'INPUT') return false; return !['checkbox', 'radio', 'range', 'button', 'submit', 'color', 'file', 'reset'].includes(el.type); };
const isRange = el => el.tagName === 'INPUT' && el.type === 'range';
const isSelect = el => el.tagName === 'SELECT';
const vis = el => { const o = el.getBoundingClientRect(); return { l: o.left, t: o.top, r: o.right, b: o.bottom, cx: (o.left + o.right) / 2, cy: (o.top + o.bottom) / 2, w: o.width, h: o.height }; };

KB.gmOpen = () => !!(SB.GM && SB.GM.open && !SB.GM.min && !SB.GM.picking && $('gmmenu') && $('gmmenu').classList.contains('on'));
KB.scopeEl = function () {
  if (SB.GM && SB.GM.chatOpen) return null;
  const m = $('modal'); if (m && m.classList.contains('on') && SB.UI && SB.UI.modal) return $('win') || m;
  const t = $('title'); if (t && t.style.display !== 'none' && G.state !== 'play') return t;
  if (KB.gmOpen()) { const a = doc.activeElement, g = $('gmmenu'); if (KB.mode === 'pad' || KB.forceGm || (a && g.contains(a))) return g; } else KB.forceGm = false;
  return null;
};
KB.cands = function (root) {
  root = root || KB.scopeEl(); if (!root) return [];
  const out = []; const all = root.querySelectorAll(CAND);
  for (const el of all) {
    if (el.disabled || el.hasAttribute('data-kbskip') || el.type === 'hidden') continue;
    if (el.closest('[hidden],.kbskip')) continue;
    if (!isShown(el)) continue;
    out.push(el);
  }
  // an outer candidate that only wraps inner candidates (e.g. a clickable card holding buttons) is kept only when it has no own text/label reach; simplest: keep all, spatial scoring copes
  return out;
};
const prepare = root => { for (const el of KB.cands(root)) { if (!el.hasAttribute('tabindex') && !/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(el.tagName)) { el.setAttribute('tabindex', '-1'); el.setAttribute('data-kbx', '1'); } } };

/* ---------------------------------------------------------------- spatial navigation */
function pick(cur, dir, list) {
  const c = vis(cur); let best = null, bs = Infinity;
  for (const el of list) {
    if (el === cur || el.contains(cur) || cur.contains(el)) continue;
    const r = vis(el); let major, gap, off;
    if (dir === 'right') { major = r.cx - c.cx; if (r.l < c.r - 0.5 * Math.min(r.w, c.w) && major < 2) continue; gap = Math.max(0, r.t - c.b, c.t - r.b); off = Math.abs(r.cy - c.cy); }
    else if (dir === 'left') { major = c.cx - r.cx; if (r.r > c.l + 0.5 * Math.min(r.w, c.w) && major < 2) continue; gap = Math.max(0, r.t - c.b, c.t - r.b); off = Math.abs(r.cy - c.cy); }
    else if (dir === 'down') { major = r.cy - c.cy; if (r.t < c.b - 0.5 * Math.min(r.h, c.h) && major < 2) continue; gap = Math.max(0, r.l - c.r, c.l - r.r); off = Math.abs(r.cx - c.cx); }
    else { major = c.cy - r.cy; if (r.b > c.t + 0.5 * Math.min(r.h, c.h) && major < 2) continue; gap = Math.max(0, r.l - c.r, c.l - r.r); off = Math.abs(r.cx - c.cx); }
    if (major < 2) continue;
    const sc = major + gap * 4 + off * 1.3;
    if (sc < bs) { bs = sc; best = el; }
  }
  return best;
}
function readingOrder(list) { return list.slice().sort((a, b) => { const A = vis(a), B = vis(b); return Math.abs(A.cy - B.cy) > Math.min(A.h, B.h) * 0.5 ? A.cy - B.cy : A.cx - B.cx; }); }

/* ---------------------------------------------------------------- focus + memory */
let memo = null, scopeSeen = null, lastScope = null;
const sigOf = el => { let s = el.tagName; if (el.dataset) for (const k of Object.keys(el.dataset)) if (k !== 'kbx' && k !== 'sure') s += '|' + k + '=' + el.dataset[k]; if (el.id) s += '#' + el.id; return s; };
function remember(el) { const r = vis(el); memo = { sig: sigOf(el), cx: r.cx, cy: r.cy, cls: el.className && el.className.baseVal === undefined ? String(el.className).replace(/\s*kbf\s*/, ' ').trim() : '' }; }
function tipFor(el) {
  if (!el.dispatchEvent) return; const r = vis(el), o = { bubbles: true, cancelable: true, view: window, clientX: r.r - Math.min(10, r.w / 3), clientY: r.b - Math.min(10, r.h / 3) };
  try { el.dispatchEvent(new MouseEvent('mouseover', o)); el.dispatchEvent(new MouseEvent('mousemove', o)); } catch (e) { }
}
function setRing(el) { doc.querySelectorAll('.kbf').forEach(x => { if (x !== el) x.classList.remove('kbf'); }); if (el && KB.mode !== 'mouse') el.classList.add('kbf'); }
function focusEl(el, opts) {
  if (!el) return; opts = opts || {};
  if (!el.hasAttribute('tabindex') && !/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(el.tagName)) { el.setAttribute('tabindex', '-1'); el.setAttribute('data-kbx', '1'); }
  if (KB.mode !== 'mouse' || (navigator.userActivation && navigator.userActivation.hasBeenActive)) { try { el.focus({ preventScroll: true }); } catch (e) { } }
  try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
  setRing(el); remember(el); if (!opts.quiet) tipFor(el);
}
KB.focus = focusEl;
function restore(root) {
  const list = KB.cands(root); if (!list.length) return null; let t = null;
  if (memo) {
    const same = list.filter(e => sigOf(e) === memo.sig);
    const pool = same.length ? same : list;
    let bd = Infinity; for (const e of pool) { const r = vis(e), d = Math.hypot(r.cx - memo.cx, r.cy - memo.cy); if (d < bd) { bd = d; t = e; } }
    if (!same.length && bd > 260) t = null;
  }
  return t;
}
function firstOf(root) {
  if (root.id === 'title') { const nm = root.querySelector('#cname'); if (nm && KB.mode !== 'pad') return nm; const o = root.querySelector('.opt'); if (o && nm) return o; }
  const body = root.querySelector && root.querySelector('.body'); const inB = body ? KB.cands(body).filter(e => !e.matches('[data-a="close"]')) : [];
  let list = inB.length ? inB : KB.cands(root); if (!list.length) return null;
  const safe = list.filter(e => !e.classList.contains('bad') && !/(reset|respec|strst|wipe|del|quit|sell|drop|import|export|clear|rst|salvage|dismantle)/i.test((e.dataset.a || '') + (e.dataset.m || '') + (e.dataset.g || ''))); if (safe.length) list = safe;
  const pref = list.find(e => e.matches('[data-kbfirst],[data-m=play],[data-m=new]')) || null;
  return pref || readingOrder(list)[0];
}

/* make sure focus lives inside the active scope; called after every DOM change and on scope change */
function ensureFocus(force) {
  if (KB.gmOpen()) prepare($('gmmenu'));
  const root = KB.scopeEl(); if (!root) { if (lastScope) { lastScope = null; memo = null; setRing(null); hint(); } return; }
  const key = root.id + ':' + (SB.UI && SB.UI.modal) + ':' + (root.id === 'title' ? (root.querySelector('#cname') ? 'create' : root.querySelector('[data-m=back]') ? 'sub' : 'sel') : '');
  prepare(root);
  const a = doc.activeElement, inside = a && a !== doc.body && root.contains(a) && isShown(a);
  if (key !== lastScope) { lastScope = key; memo = null; const f = firstOf(root); if (f && !(a && root.contains(a) && isText(a))) focusEl(f, { quiet: KB.mode === 'mouse' }); hint(); return; }
  if (inside) return;
  const t = restore(root) || firstOf(root); if (t) focusEl(t, { quiet: true });
}
KB.ensureFocus = ensureFocus;
let obsT = 0; const sched = () => { try { injectHelp(); } catch (e) { } if (obsT) return; obsT = 1; requestAnimationFrame(() => { obsT = 0; try { ensureFocus(); } catch (e) { console.error('kbnav', e); } }); };
function watch() {
  const mo = new MutationObserver(recs => { for (const r of recs) if (r.type === 'childList' || r.target === $('modal') || r.target === $('title') || r.target === $('gmmenu')) { sched(); return; } });
  for (const id of ['modal', 'title', 'gmmenu']) { const e = $(id); if (e) mo.observe(e, { childList: true, subtree: true, attributes: id !== 'title' || true, attributeFilter: ['class', 'style'] }); }
  mo.observe(doc.body, { childList: true });
}

/* ---------------------------------------------------------------- hint strip */
function hint() {
  let h = $('kbhint'); if (!h) { h = doc.createElement('div'); h.id = 'kbhint'; doc.body.appendChild(h); }
  const on = !!KB.scopeEl() && KB.mode !== 'mouse' && !(SB.GM && SB.GM.chatOpen);
  h.classList.toggle('on', on); if (on) h.textContent = T(KB.mode === 'pad' ? 'kb_hint_pad' : 'kb_hint_kb');
}
KB.hint = hint;

/* ---------------------------------------------------------------- actions */
function press(el, secondary) {
  if (!el || !el.isConnected) return; const r = vis(el), o = { bubbles: true, cancelable: true, view: window, clientX: r.cx, clientY: r.cy, button: secondary ? 2 : 0 };
  tipFor(el);
  if (secondary) { el.dispatchEvent(new MouseEvent('contextmenu', o)); return; }
  if (isSelect(el)) return;
  try { el.dispatchEvent(new MouseEvent('mousedown', o)); el.dispatchEvent(new MouseEvent('mouseup', o)); } catch (e) { }
  let det = 1; const sg = sigOf(el), nowT = performance.now();
  if (el.dataset && el.dataset.dbl !== undefined && lastPress.sig === sg && nowT - lastPress.t < 2500) det = 2; // second confirm on an already-selected item = double-click (equip / use)
  lastPress = { sig: sg, t: nowT };
  el.dispatchEvent(new MouseEvent('click', Object.assign({ detail: det }, o)));
}
let lastPress = { sig: '', t: 0 };
KB.press = press;
function back() {
  const U = SB.UI;
  if (SB.GM && SB.GM.chatOpen) return false;
  if (U && U.modal && $('modal').classList.contains('on')) { if (U.modal === 'death') return false; U.close(); return true; }
  const t = $('title');
  if (t && t.style.display !== 'none' && G.state !== 'play') { const b = t.querySelector('[data-m=back]'); if (b) { b.click(); return true; } return false; }
  if (KB.gmOpen() && SB.GM.closeMenu) { SB.GM.closeMenu(); return true; }
  return false;
}
KB.back = back;
function cycleTab(dir) { // LB/RB: switch between tab-like sibling buttons (the one carrying .act / [aria-selected])
  const root = KB.scopeEl(); if (!root) return;
  const cur = root.querySelector('.bar .b.act:not(.sm.bad),.gmtab.on,.tabs .on'); if (!cur) return;
  const sibs = [...cur.parentNode.children].filter(e => e.tagName === cur.tagName && isShown(e)); const i = sibs.indexOf(cur); const n = sibs[i + dir];
  if (n) { memo = null; press(n); }
}
function scrollNear(el, dy) {
  let p = el && el.parentElement; while (p && p !== doc.body) { const cs = getComputedStyle(p); if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 2) { const b = p.scrollTop; p.scrollTop += dy; if (p.scrollTop !== b) return true; } p = p.parentElement; }
  const root = KB.scopeEl(); if (!root) return false;
  const sc = [root, ...root.querySelectorAll('.body,.list,[class*=scroll]')].filter(x => x.scrollHeight > x.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.getClientRects().length).sort((a, b) => b.clientHeight - a.clientHeight);
  for (const x of sc) { const b = x.scrollTop; x.scrollTop += dy; if (x.scrollTop !== b) return true; }
  return false;
}
KB.move = function (dir) {
  const root = KB.scopeEl(); if (!root) return false; prepare(root);
  const list = KB.cands(root); if (!list.length) return false;
  let cur = doc.activeElement; if (!cur || cur === doc.body || !root.contains(cur) || !list.includes(cur)) { const t = restore(root) || firstOf(root); if (t) { focusEl(t); return true; } return false; }
  let n = pick(cur, dir, list);
  if (!n && (dir === 'left' || dir === 'right')) { const ord = readingOrder(list), i = ord.indexOf(cur); n = ord[i + (dir === 'right' ? 1 : -1)] || null; if (n) { const A = vis(cur), B = vis(n); if (Math.abs(A.cy - B.cy) > 200) n = null; } }
  if (n) { focusEl(n); return true; }
  if (dir === 'down' || dir === 'up') scrollNear(cur, dir === 'down' ? 90 : -90);
  return false;
};
KB.next = function (rev) {
  const root = KB.scopeEl(); if (!root) return false; prepare(root); const ord = readingOrder(KB.cands(root)); if (!ord.length) return false;
  const a = doc.activeElement; let i = ord.indexOf(a); i = i < 0 ? (rev ? ord.length - 1 : 0) : (i + (rev ? -1 : 1) + ord.length) % ord.length; focusEl(ord[i]); return true;
};

/* ---------------------------------------------------------------- keyboard */
const NAVKEY = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }; // WASD keeps moving the hero: windows never pause the game
const reservedCode = code => { const k = SB.settings.keys || {}; for (const a in k) if (k[a] === code && !['up', 'down', 'left', 'right'].includes(a)) return true; return false; };
function setMode(m) { if (KB.mode !== m) { KB.mode = m; if (m === 'mouse') setRing(null); else { const a = doc.activeElement; if (a && a.classList && KB.scopeEl() && KB.scopeEl().contains(a)) a.classList.add('kbf'); } hint(); } }
window.addEventListener('keydown', e => {
  if (e.defaultPrevented && !e.__kb) { }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  let root = KB.scopeEl(); if (!root && e.code === 'Tab' && KB.gmOpen() && !(SB.GM && SB.GM.chatOpen)) { KB.forceGm = true; root = $('gmmenu'); prepare(root); }
  if (!root) return;
  if (SB.input && SB.input._rebind) return;
  const a = doc.activeElement; const inside = a && root.contains(a) && a !== doc.body; const typing = inside && isText(a);
  const isNav = e.code in NAVKEY && !(e.code.startsWith('Key') && (typing || reservedCode(e.code) || (root.id === 'gmmenu' && !inside)));
  const isTab = e.code === 'Tab', isAct = (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space'), isCtx = e.code === 'ContextMenu';
  if (e.code === 'Escape' && root.id === 'title') { const bk = root.querySelector('[data-m=back]'); if (bk) { e.preventDefault(); bk.click(); } return; }
  if (!(isNav || isTab || isAct || isCtx)) return;
  if (root.id === 'gmmenu' && !inside && !isTab) return; // GM menu is not modal: arrows keep moving the player unless focus is inside it
  if (typing && e.code === 'Enter' && a.id === 'cname') { const f = root.querySelector('.opt'); if (f) { e.preventDefault(); e.stopImmediatePropagation(); setMode('kb'); focusEl(f); } return; }
  if (typing) {
    // text fields keep their keys; Up/Down (single-line) and Tab leave the field. Enter is left to the page (rename box, chat...).
    if (a.tagName === 'TEXTAREA' && !isTab) return;
    if (!(e.code === 'ArrowUp' || e.code === 'ArrowDown' || isTab)) return;
  }
  if (isSelect(a) && (e.code === 'ArrowLeft' || e.code === 'ArrowRight' )) { e.preventDefault(); e.stopImmediatePropagation(); setMode('kb'); stepDir(e.code === 'ArrowLeft' || e.code === 'KeyA' ? 'left' : 'right'); return; }
  if (isRange(a) && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return;
  if (isSelect(a) && (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter')) return;
  setMode('kb');
  e.preventDefault(); e.stopImmediatePropagation(); if (isAct) swallowUp[e.code] = 1;
  if (isNav) { if (!e.repeat || true) KB.move(NAVKEY[e.code]); }
  else if (isTab) KB.next(e.shiftKey);
  else if (isCtx) { if (inside) press(a, true); }
  else if (isAct) { if (!inside) { const f = restore(root) || firstOf(root); if (f) focusEl(f); } else if (!e.repeat) press(a, e.shiftKey); }
}, true);
let swallowUp = {};
window.addEventListener('keyup', e => { if (swallowUp[e.code]) { delete swallowUp[e.code]; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
// real mouse movement = back to pointer mode (ring hidden); a click keeps focus where it landed
let lastMX = -1, lastMY = -1;
window.addEventListener('mousemove', e => { if (e.isTrusted === false) return; if (Math.abs(e.clientX - lastMX) + Math.abs(e.clientY - lastMY) > 3) { if (lastMX >= 0) setMode('mouse'); } lastMX = e.clientX; lastMY = e.clientY; }, true);
window.addEventListener('mousedown', e => { if (e.isTrusted === false) return; setMode('mouse'); const g = $('gmmenu'); if (g && !g.contains(e.target)) { KB.forceGm = false; const a = doc.activeElement; if (a && g.contains(a) && a.blur) a.blur(); } }, true);
doc.addEventListener('focusin', e => { const el = e.target; if (el && el.nodeType === 1 && KB.scopeEl() && KB.scopeEl().contains(el)) { remember(el); if (KB.mode !== 'mouse') setRing(el); } });

/* ---------------------------------------------------------------- gamepad: menu navigation + gameplay layer */
const I = SB.input;
const pad = { prev: [], consumed: {}, ctx: false, layer: {}, rep: { dir: null, next: 0 }, lastAxes: [0, 0, 0, 0] };
function getGp() { try { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const g of l) if (g && g.connected) return g; } catch (e) { } return null; }
const bdown = (g, i) => { const x = g.buttons[i]; return !!x && (x.pressed || x.value > 0.5); };
function consumeHeld(g) { for (let i = 0; i < g.buttons.length; i++) if (bdown(g, i)) pad.consumed[i] = true; }
function navStep() {
  const g = getGp(); if (!g) { pad.prev = []; pad.consumed = {}; pad.ctx = !!KB.scopeEl(); return null; }
  KB.padSeen = true; const now = performance.now();
  let active = !!KB.scopeEl();
  if (active !== pad.ctx) { pad.ctx = active; consumeHeld(g); }
  const down = []; for (let i = 0; i < g.buttons.length; i++) down[i] = bdown(g, i);
  if (active) {
    const edge = i => down[i] && !pad.prev[i] && !pad.consumed[i];
    let used = false;
    const root = KB.scopeEl(), a = doc.activeElement, inside = a && a !== doc.body && root && root.contains(a);
    if (edge(0)) { used = true; setMode('pad'); if (!inside) { const f = restore(root) || firstOf(root); if (f) focusEl(f); } else if (isText(a)) { const v = window.prompt ? window.prompt(T('kb_text'), a.value) : null; if (v != null) { a.value = v.slice(0, a.maxLength > 0 ? a.maxLength : 40); a.dispatchEvent(new Event('input', { bubbles: true })); } } else press(a); }
    if (edge(1) || edge(9)) { used = true; setMode('pad'); back(); }
    if (edge(2)) { used = true; setMode('pad'); if (inside) press(a, true); }
    if (edge(4)) { used = true; setMode('pad'); cycleTab(-1); }
    if (edge(5)) { used = true; setMode('pad'); cycleTab(1); }
    // direction: d-pad or left stick with repeat
    let dir = null; const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
    if (down[12]) dir = 'up'; else if (down[13]) dir = 'down'; else if (down[14]) dir = 'left'; else if (down[15]) dir = 'right';
    else if (Math.hypot(ax, ay) > 0.55) dir = Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? 'left' : 'right') : (ay < 0 ? 'up' : 'down');
    if (dir) {
      if (dir !== pad.rep.dir) { pad.rep.dir = dir; pad.rep.next = now + 380; used = true; setMode('pad'); stepDir(dir); }
      else if (now >= pad.rep.next) { pad.rep.next = now + 110; stepDir(dir); }
    } else pad.rep.dir = null;
    const ry = g.axes[3] || 0; if (Math.abs(ry) > 0.5) { const r2 = KB.scopeEl(); const body = r2 && (r2.querySelector('.body,.gmscroll') || r2); if (body) body.scrollTop += ry * 14; }
    // everything pressed while a menu is up belongs to the menu
    for (let i = 0; i < down.length; i++) if (down[i]) pad.consumed[i] = true;
    if (used && KB.mode !== 'pad') setMode('pad');
    const a2 = !!KB.scopeEl(); if (a2 !== pad.ctx) { pad.ctx = a2; consumeHeld(g); }
  } else {
    pad.rep.dir = null;
    if (down.some((d, i) => d && !pad.prev[i]) && KB.mode !== 'pad') setMode('pad');
  }
  for (let i = 0; i < down.length; i++) { if (!down[i]) delete pad.consumed[i]; }
  pad.prev = down; pad.lastAxes = g.axes.slice();
  return g;
}
function stepDir(dir) { const root = KB.scopeEl(); if (!root) return; const a = doc.activeElement;
  if (a && root.contains(a) && isSelect(a) && (dir === 'left' || dir === 'right')) { const n = a.selectedIndex + (dir === 'right' ? 1 : -1); if (n >= 0 && n < a.options.length) { a.selectedIndex = n; a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true })); } return; }
  if (a && root.contains(a) && isRange(a) && (dir === 'left' || dir === 'right')) { if (dir === 'right') a.stepUp(); else a.stepDown(); a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true })); return; }
  KB.move(dir); }
// own loop only drives the pad while NOT in play (title); during play it is driven from the game's own pollPad call so the order is deterministic
(function loop() { requestAnimationFrame(loop); if (G.state !== 'play') { try { navStep(); } catch (e) { console.error('kbnav pad', e); } } })();
const _poll = SB.pollPad;
SB.pollPad = function () {
  const r = _poll.apply(this, arguments);
  try {
    const g = navStep(); if (!g) return r;
    const P = SB.PADMAP || {};
    if (pad.ctx) { I.pad = {}; I.padP = {}; I.padPrev = {}; return r; }
    for (const act in P) if (P[act].some(i => pad.consumed[i])) { delete I.pad[act]; delete I.padP[act]; }
    // LT held = second layer: LB/RB become skill slots 7/8
    if (bdown(g, 6)) for (const [bi, base, alt] of [[4, 'h0', 'h6'], [5, 'h1', 'h7']]) {
      if (bdown(g, bi)) { delete I.pad[base]; delete I.padP[base]; I.pad[alt] = true; if (!pad.layer[alt]) I.padP[alt] = true; pad.layer[alt] = true; } else pad.layer[alt] = false;
    } else { pad.layer.h6 = pad.layer.h7 = false; }
  } catch (e) { console.error('kbnav pollPad', e); }
  return r;
};
window.addEventListener('gamepadconnected', () => { KB.padSeen = true; try { if (G.state === 'play' && SB.UI && SB.UI.toast) SB.UI.toast(T('kb_pad_on'), '#9fe'); } catch (e) { } });
S.kb_text = ['Enter text', 'พิมพ์ข้อความ'];

/* ---------------------------------------------------------------- help text injected into the title screen and the pause menu */
function injectHelp() {
  const t = $('title'); if (t && t.style.display !== 'none') { const box = t.querySelector('.tbox'); if (box && !box.querySelector('.kbhelp')) { const d = doc.createElement('div'); d.className = 'kbhelp'; d.innerHTML = T('kb_help') + '<br>' + T('kb_pad_help'); box.appendChild(d); } }
  if (SB.UI && SB.UI.modal === 'menu' && (SB.UI.tab.menu || 'main') === 'main') { const b = $('win') && $('win').querySelector('.body'); if (b && !b.querySelector('.kbhelp') && !b.querySelector('textarea')) { const d = doc.createElement('div'); d.className = 'kbhelp'; d.innerHTML = T('kb_help') + '<br>' + T('kb_pad_help'); b.appendChild(d); } }
}

/* ---------------------------------------------------------------- boot */
function boot() { watch(); ensureFocus(); hint(); }
if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot); else boot();
})();
