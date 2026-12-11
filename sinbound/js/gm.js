/* SINBOUND gm: GM / admin console (client-side cheat+debug tool, NOT security).
   Open chat with "/" and type the secret command (see source) to unlock. Everything here is session-local;
   characters touched by a GM action get c.gm = 1 (and are excluded from the local rankings). */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, R = SB.R, G = SB.G, TS = SB.TS || 16, C = SB.Combat;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const $ = id => document.getElementById(id);
const SECRET = 'gmstefan';
const GM = SB.GM = {
  unlocked: false, open: false, min: false, pauseOpen: false, worldPause: false, timeScale: 1, tab: 'items',
  cheat: { god: false, ohk: false, mp: false, cd: false, noclip: false, invis: false, freeze: false, speed: 1, drop: 1, xp: 1 },
  view: { master: false, ents: true, hp: true, hitbox: true, vel: true, tele: true, proj: true, loot: true, spawns: true, portals: true, npcs: true, grid: false, lines: false, hazard: true, cursor: true, panel: true },
  hits: [], errs: [], hist: [], picking: null, chatOpen: false,
  isPaused() { return !!(this.worldPause || (this.open && !this.min && this.pauseOpen)); },
  step(update, dt) { update(dt); }, draw() { }, onHit() { }
};
const Game = () => SB.Game, P = () => G.p, Cc = () => G.c;
const cv = document.getElementById('cv');

/* ---------------------------------------------------------------- pixel helpers: tiny canvases -> data urls */
function pxCanvas(rows, pal, scale) {
  const h = rows.length, w = Math.max.apply(null, rows.map(r => r.length)); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  rows.forEach((r, y) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } } });
  return c;
}
const ART = {
  crown: ['..a..aaa..a..', '..aa.aba.aa..', '.aaabaaabaaa.', '.abaaaaaaaba.', '.aaaaaaaaaaa.', '.acaaaaaaaca.', '.adddddddddd.'.slice(0, 13), '..ddddddddd..'],
  eye: ['....bbbbbb....', '..bbwwwwwwbb..', '.bwwwooooowwb.', 'bwwwoopppoowwb', 'bwwwoppkppowwb', 'bwwwoopppoowwb', '.bwwwooooowwb.', '..bbwwwwwwbb..', '....bbbbbb....'],
  wrench: ['.....bbb.....', '....bbwwb....', '....bww.b....', '.....wwb.....', '.....wwb.....', '.....wwb.....', '....bwwwb....', '....bwwwb....', '.....bbb.....']
};
const ARTPAL = { crown: { a: '#e6b73a', b: '#ff4d6d', c: '#ffe9a0', d: '#9a6a1a' }, eye: { b: '#0d0a09', w: '#e8dfd0', o: '#5ab0ff', p: '#2060c0', k: '#000' }, wrench: { b: '#0d0a09', w: '#aab2be' } };
const artUrl = {};
function art(k) { if (!artUrl[k]) { try { artUrl[k] = pxCanvas(ART[k], ARTPAL[k]).toDataURL(); } catch (e) { artUrl[k] = ''; } } return artUrl[k]; }
GM.art = art;
const IC = (k, cls) => `<img class="ico ${cls || ''}" src="${k.charAt(0) === '@' ? art(k.slice(1)) : (SB.Icons ? SB.Icons.url(k) : '')}" alt="" draggable="false">`;

/* ---------------------------------------------------------------- logging / toasts / feed */
let feedEl = null, barEl = null, inEl = null;
const feedLines = [];
function feed(msg, col, cls) {
  feedLines.push({ m: String(msg), c: col || '#ddd', t: Date.now(), cls: cls || '' }); if (feedLines.length > 60) feedLines.shift();
  paintFeed();
}
function paintFeed() {
  if (!feedEl) return; const now = Date.now(), open = GM.chatOpen;
  const lines = feedLines.slice(-(open ? 14 : 7)).filter(l => open || now - l.t < 9000);
  feedEl.innerHTML = lines.map(l => `<div class="${l.cls}" style="color:${l.c};opacity:${open ? 1 : Math.max(0, Math.min(1, (9000 - (now - l.t)) / 1800))}">${E(l.m)}</div>`).join('');
  feedEl.style.display = lines.length ? 'block' : 'none';
}
setInterval(() => { if (feedLines.length && !GM.chatOpen) paintFeed(); }, 400);
GM.say = (m, col) => feed(m, col || '#9ad0ff', 'sys');
function ok(msg, col) { col = col || '#ffd23f'; if (SB.UI) SB.UI.toast(msg, col); feed(msg, col, 'sys'); }
function bad(msg) { ok(msg, '#ff7a7a'); }
GM.ok = ok;
function mark() { const c = Cc(); if (c && !c.gm) { c.gm = 1; } paintBadge(); }

/* ---------------------------------------------------------------- error capture */
function pushErr(kind, msg, src) { GM.errs.push({ t: Date.now(), kind, msg: String(msg).slice(0, 600), src: src || '' }); if (GM.errs.length > 200) GM.errs.shift(); GM.errDirty = true; }
window.addEventListener('error', ev => pushErr('error', ev.message || (ev.error && ev.error.message) || 'error', (ev.filename || '').split('/').pop() + ':' + (ev.lineno || '')));
window.addEventListener('unhandledrejection', ev => pushErr('promise', (ev.reason && (ev.reason.stack || ev.reason.message)) || String(ev.reason)));
const _ce = console.error; console.error = function () { try { pushErr('console', Array.prototype.map.call(arguments, a => (a && a.stack) || (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')); } catch (e) { } return _ce.apply(console, arguments); };

/* ---------------------------------------------------------------- CSS */
const css = document.createElement('style');
css.textContent = `
#gmchat{position:fixed;left:50%;bottom:6.6em;transform:translateX(-50%);width:min(40em,92vw);z-index:36;pointer-events:none;font-size:.85em}
#gmfeed{display:none;margin-bottom:.25em;padding:.2em .5em;background:#0a0705aa;border-left:2px solid #6b5a43;text-shadow:0 1px 0 #000,0 0 3px #000;line-height:1.3;max-height:14em;overflow:hidden}
#gmfeed .sys{font-style:italic}
#gmbar{display:none;align-items:center;gap:.5em;padding:.3em .6em;background:linear-gradient(#2a1f16,#17110d);border:2px solid #0a0705;box-shadow:0 0 0 1px #d9b36a,inset 0 0 0 1px #4a3a28,0 3px 10px #000a;pointer-events:auto}
#gmbar .pr{color:#ffd23f;font-weight:700}
#gmin{flex:1;background:transparent;border:0;outline:0;color:#f1e6cf;font-size:1em;padding:.15em 0;caret-color:#ffd23f;min-width:0}
#gmin::placeholder{color:#7a6c55}
#gmbar .hint{color:#7a6c55;font-size:.8em;white-space:nowrap}
#gmbadge{display:none;margin-top:.3em;width:fit-content;pointer-events:auto;cursor:pointer;padding:.05em .55em;font-size:.72em;font-weight:700;letter-spacing:.1em;color:#ffe9a0;background:linear-gradient(#7a1c2a,#40101a);border:1px solid #0a0705;box-shadow:0 0 0 1px #e6b73a;border-radius:2px;text-shadow:0 1px 0 #000;align-items:center;gap:.3em}
#gmbadge:hover{filter:brightness(1.3)}#gmbadge img{width:1.3em;height:.9em;image-rendering:pixelated}
#gmmenu{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(64em,96vw);height:min(37em,92vh);z-index:40;display:none;flex-direction:column;background:linear-gradient(#1d1510,#130e0a);border:2px solid #0a0705;box-shadow:0 0 0 1px #e6b73a,inset 0 0 0 1px #4a3a28,0 0 40px #000;border-radius:2px;font-size:.88em}
#gmmenu.on{display:flex}#gmmenu.col{top:.4em;transform:translateX(-50%);height:auto;width:min(46em,96vw)}#gmmenu.col .gmmain{display:none}
#gmmenu .gmhd{display:flex;align-items:center;gap:.8em;padding:.35em .7em;background:linear-gradient(#6e1a28,#3a0e16);border-bottom:2px solid #0a0705;box-shadow:0 1px 0 #e6b73a;font-weight:700;letter-spacing:.06em;color:#ffe9a0;flex:none}
#gmmenu .gmhd img.cr{width:1.7em;height:1.2em;image-rendering:pixelated}
#gmmenu .gmhd .ttl{white-space:nowrap}#gmmenu .gmhd .chips{flex:1;display:flex;gap:.25em;flex-wrap:wrap;min-width:0}
#gmmenu .chip{font-size:.72em;padding:.05em .45em;border-radius:2px;background:#0a0705;border:1px solid #6b5a43;color:#9c8f7a;font-weight:700;letter-spacing:.04em}
#gmmenu .chip.on{color:#fff;background:#8a1c2c;border-color:#e6b73a}
#gmmenu .gmhd label{font-weight:400;font-size:.8em;display:flex;gap:.3em;align-items:center;cursor:pointer;color:#e8dfd0;white-space:nowrap}
#gmmenu .gmhd button{background:none;border:0;color:#ffe9a0;font-size:1.1em;cursor:pointer;padding:0 .3em}#gmmenu .gmhd button:hover{color:#fff}
.gmmain{display:flex;flex:1;min-height:0}
.gmtabs{width:9.6em;flex:none;display:flex;flex-direction:column;gap:2px;padding:.4em;background:#100b08;border-right:2px solid #0a0705;box-shadow:1px 0 0 #4a3a28;overflow:auto}
.gmtab{display:flex;align-items:center;gap:.5em;padding:.3em .45em;background:#17110d;border:1px solid #2a2018;cursor:pointer;color:#cdb98e;text-align:left;border-radius:2px;position:relative}
.gmtab:hover{background:#2a1f14;border-color:#7a6446;color:#fff}.gmtab.on{background:linear-gradient(#5a1a24,#33101a);border-color:#e6b73a;color:#ffe9a0}
.gmtab img{width:1.6em;height:1.6em;image-rendering:pixelated;flex:none}.gmtab b{font-weight:600;font-size:.95em}.gmtab i{position:absolute;right:.3em;top:.15em;font-style:normal;font-size:.7em;background:#c0392b;color:#fff;border-radius:1em;padding:0 .4em}
.gmbody{flex:1;min-width:0;display:flex;flex-direction:column;padding:.5em .7em;overflow:hidden}
.gmbody h4{margin:.6em 0 .3em}.gmscroll{flex:1;min-height:0;overflow:auto;padding:.1em .2em .1em 0}
.gmrow{display:flex;gap:.4em;align-items:center;flex-wrap:wrap;margin:.2em 0}
.gmrow label{color:#cdb98e;font-size:.85em;display:flex;align-items:center;gap:.25em}
.gmbody input[type=number],.gmbody input[type=text],.gmbody input:not([type]),.gmbody select{background:#17120e;border:1px solid #6b5a43;border-radius:2px;padding:.12em .35em;font-size:.9em;color:#f1e6cf}
.gmbody input[type=number]{width:4.6em}.gmbody input.wide{flex:1;min-width:7em}
.gmbody textarea{height:7em;font-family:monospace;font-size:.75em;background:#0c0806;border:1px solid #3a2d20}
.gmgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(2.9em,1fr));gap:3px}
.gmc{aspect-ratio:1;border:2px solid #3a2d20;background:radial-gradient(#1c1510,#0c0806);position:relative;display:flex;align-items:center;justify-content:center;cursor:pointer;min-width:0}
.gmc:hover{outline:2px solid #ffd23f;z-index:2}.gmc canvas{width:2em;height:2em;image-rendering:pixelated;image-rendering:crisp-edges;pointer-events:none}
.gmc .q{position:absolute;right:1px;bottom:0;font-size:.65em;text-shadow:0 0 2px #000}
.gmcards{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.6em,1fr));gap:4px}
.gmcard{border:1px solid #3a2d20;background:#0f0b08;padding:.25em;cursor:pointer;display:flex;flex-direction:column;gap:.15em;min-width:0;position:relative}
.gmcard:hover{border-color:#ffd23f;background:#1c140e}.gmcard.cur{border-color:#e6b73a;box-shadow:inset 0 0 0 1px #e6b73a}
.gmcard canvas{width:100%;height:auto;aspect-ratio:4/3;image-rendering:pixelated;border:1px solid #000;display:block}
.gmcard .nm{font-size:.85em;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gmcard .sub{font-size:.72em;color:#9c8f7a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gmmon{border:1px solid #3a2d20;background:#0f0b08;padding:.2em;cursor:pointer;display:flex;gap:.4em;align-items:center;min-width:0}.gmmon:hover{border-color:#ffd23f;background:#1c140e}
.gmmon canvas{width:2.6em;height:2.6em;flex:none;image-rendering:pixelated;background:#0c0806;border:1px solid #000}
.gmmon .t{min-width:0;font-size:.82em;line-height:1.2}.gmmon .t b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gmmon .t span{color:#9c8f7a;font-size:.88em}
.gmlist{display:grid;grid-template-columns:repeat(auto-fill,minmax(14.5em,1fr));gap:3px}
.gmsk{display:flex;gap:.5em;align-items:center;border:1px solid #2a2018;background:#0f0b08;padding:.2em .4em;margin:2px 0}.gmsk.off{opacity:.6}
.gmsk canvas{width:2em;height:2em;image-rendering:pixelated;flex:none}.gmsk .t{flex:1;min-width:0;font-size:.85em}.gmsk .t b{font-weight:600}.gmsk .t span{color:#9c8f7a;font-size:.85em}
.gmtog{display:inline-flex;align-items:center;gap:.3em;padding:.15em .55em;background:#17110d;border:1px solid #4a3a28;cursor:pointer;border-radius:2px;color:#cdb98e;font-size:.9em}
.gmtog:hover{border-color:#b79a68;color:#fff}.gmtog.on{background:linear-gradient(#6b1a26,#3a0e16);border-color:#e6b73a;color:#fff}.gmtog:before{content:"";width:.7em;height:.7em;border:1px solid #6b5a43;background:#0a0705}.gmtog.on:before{background:#ffd23f;border-color:#fff}
.gminfo{font-size:.82em;color:#cdb98e;background:#0f0b08;border:1px solid #2a2018;padding:.3em .5em;line-height:1.45}.gminfo b{color:#ffe9a0;font-weight:600}
.gmerr{font-family:monospace;font-size:.72em;border-bottom:1px solid #2a2018;padding:.1em 0;word-break:break-word}.gmerr.e{color:#ff9a9a}.gmerr.o{color:#9fdc9f}.gmerr.w{color:#ffcf6b}
.gmbody .b.sm{font-size:.85em}
#gmtip{position:fixed;display:none;z-index:60;background:#120d09f6;border:2px solid #0a0705;box-shadow:0 0 0 1px #b79a68,0 4px 14px #000;padding:.4em .6em;border-radius:3px;max-width:19em;pointer-events:none;font-size:.82em}
#gmtip .aff{color:#8cc7ff}#gmtip .fx{color:#ffcf6b}#gmtip .set{color:#6fe3b0}
#gmlive{position:fixed;right:.6em;top:17.5em;width:17.5em;max-height:calc(100vh - 26em);overflow:auto;z-index:31;background:#0a0705d8;border:1px solid #6b5a43;box-shadow:inset 0 0 0 1px #2a2018;padding:.3em .45em;font:.66em/1.35 monospace;color:#d8cdb4;pointer-events:none;display:none}
#gmlive b{color:#ffe9a0;font-weight:600}#gmlive .h{color:#e6b73a;border-bottom:1px solid #3a2d20;margin:.35em 0 .1em;letter-spacing:.08em}#gmlive .g{display:grid;grid-template-columns:1fr 1fr;gap:0 .8em}#gmlive .r{color:#ff9a9a}#gmlive .cy{color:#ffd23f}
`;
document.head.appendChild(css);

/* ---------------------------------------------------------------- clear input so nothing sticks */
function clearKeys() { const I = SB.input; I.down = {}; I.pressed = {}; I.padP = {}; I.mouse.l = false; I.mouse.r = false; if (I.touch) { I.touch.mx = I.touch.my = 0; } }

/* ---------------------------------------------------------------- chat box */
function buildChat() {
  const root = document.createElement('div'); root.id = 'gmchat';
  root.innerHTML = `<div id="gmfeed"></div><div id="gmbar"><span class="pr">&#9656;</span><input id="gmin" type="text" maxlength="200" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${E(T('gm_ph'))}"><span class="hint">${E(T('gm_enter'))}</span></div>`;
  document.body.appendChild(root); feedEl = $('gmfeed'); barEl = $('gmbar'); inEl = $('gmin');
  inEl.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return; // IME (Thai) composition in progress
    e.stopPropagation();
    if (e.key === 'Enter') { e.preventDefault(); const v = inEl.value; closeChat(); submit(v); }
    else if (e.key === 'Escape') { e.preventDefault(); closeChat(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (histIdx > 0) { histIdx--; inEl.value = GM.hist[histIdx] || ''; } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (histIdx < GM.hist.length) { histIdx++; inEl.value = GM.hist[histIdx] || ''; } }
    else if (e.key === 'Tab') e.preventDefault();
  });
  inEl.addEventListener('keyup', e => e.stopPropagation());
}
let histIdx = 0;
function openChat() {
  if (!barEl) buildChat(); clearKeys(); GM.chatOpen = true; barEl.style.display = 'flex'; inEl.value = ''; histIdx = GM.hist.length;
  const bl = $('bl'); if (bl) bl.style.visibility = 'hidden'; paintFeed(); inEl.focus();
}
function closeChat() {
  if (!GM.chatOpen) return; GM.chatOpen = false; barEl.style.display = 'none'; inEl.blur(); inEl.value = ''; clearKeys();
  const bl = $('bl'); if (bl) bl.style.visibility = ''; paintFeed();
}
GM.openChat = openChat; GM.closeChat = closeChat;
const isSlash = e => e.code === 'Slash' || e.code === 'NumpadDivide' || e.key === '/';
const typingIn = () => { const a = document.activeElement; const t = a && a.tagName; return (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') && a.getClientRects().length > 0; };
const blurMenu = () => { const a = document.activeElement; if (a && a !== document.body && a.closest && a.closest('#gmmenu') && a.blur) a.blur(); };
window.addEventListener('keydown', e => {
  if (GM.chatOpen) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeChat(); } return; }
  if (G.state !== 'play') return;
  if (e.key === 'Escape') { if (GM.picking) { cancelPick(); e.preventDefault(); e.stopPropagation(); return; } if (GM.open) { e.preventDefault(); e.stopPropagation(); GM.closeMenu(); return; } }
  if (isSlash(e) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !typingIn() && !(SB.UI && SB.UI.modal) && !SB.input._rebind) { e.preventDefault(); e.stopPropagation(); openChat(); }
}, true);
document.addEventListener('mousedown', e => { if (GM.chatOpen && e.target === cv) closeChat(); }, true);

/* ---------------------------------------------------------------- slash commands (only after unlock; before that: plain "unknown command") */
function findZone(q) {
  q = String(q || '').toLowerCase(); if (!q) return null; const ids = Object.keys(D.ZONES);
  return ids.find(i => i.toLowerCase() === q) || ids.find(i => i.toLowerCase().startsWith(q)) || ids.find(i => { const n = D.ZONES[i].name; return n && (String(n.en).toLowerCase().includes(q) || String(n.th || '').includes(q)); }) || null;
}
function findIn(table, q) {
  q = String(q || '').toLowerCase(); if (!q || !table) return null; const ids = Object.keys(table);
  return ids.find(i => i.toLowerCase() === q) || ids.find(i => i.toLowerCase().startsWith(q)) || ids.find(i => { const n = table[i].name; return n && (String(n.en).toLowerCase().includes(q) || String(n.th || '').includes(q)); }) || null;
}
GM.findItemEntry = function (q) {
  q = String(q || '').toLowerCase(); const all = GM.entries(); return all.find(x => x.id.toLowerCase() === q) || all.find(x => x.id.toLowerCase().startsWith(q)) || all.find(x => x.nameEn.toLowerCase().includes(q) || x.nameTh.includes(q)) || null;
};
const CMDS = {
  help() { return ['/tp <zone>  /item <id> [n]  /spawn <enemy> [n] [lv]  /lv <n>  /gold <n>', '/heal  /god  /ohk  /noclip  /kill  /time <scale>  /clear  /lvhere'].join('\n'); },
  tp(a) { const id = findZone(a[0]); if (!id) return { err: 'No zone: ' + (a[0] || '?') + '  (' + Object.keys(D.ZONES).slice(0, 12).join(', ') + '…)' }; return GM.teleport(id) ? 'Teleported: ' + id : { err: 'Teleport failed: ' + id }; },
  item(a) { const e = GM.findItemEntry(a[0]); if (!e) return { err: 'No item: ' + (a[0] || '?') }; const n = Math.max(1, Math.min(999, parseInt(a[1]) || 1)); GM.give(e, n, {}); return 'Added ' + n + 'x ' + e.nameEn; },
  spawn(a) {
    const eid = findIn(D.ENEMIES, a[0]), bid = eid ? null : findIn(D.BOSSES, a[0]); if (!eid && !bid) return { err: 'No monster: ' + (a[0] || '?') };
    const n = Math.max(1, Math.min(60, parseInt(a[1]) || 1)), lv = parseInt(a[2]) || 0; const p = P(); if (!p) return { err: 'no player' };
    if (bid) { GM.spawnBoss(bid, 0, p.x + 50, p.y); return 'Boss spawned: ' + bid; } GM.spawnEnemy(eid, n, lv, { x: p.x, y: p.y }); return 'Spawned ' + n + 'x ' + eid;
  },
  lvhere() { const p = P(), Z = D.ZONES[G.zone]; if (!Z || !Z.lv) return 'no level band here'; const f = SB.Game.levelAt; return Z.name.en + ' band Lv ' + Z.lv.join('-') + ' | here Lv ' + (f ? f(G.zone, p.x, p.y) : '?') + ' | player Lv ' + Cc().lv + ' | xp x' + D.lvXpMul(Cc().lv, f ? f(G.zone, p.x, p.y) : 1).toFixed(2); },
  lv(a) { const n = parseInt(a[0]); if (!(n >= 1 && n <= (D.MAX_LV || 30))) return { err: 'Usage: /lv 1-' + D.MAX_LV }; GM.setLevel(n); return 'Level ' + n; },
  gold(a) { const n = parseInt(a[0]); if (!isFinite(n)) return { err: 'Usage: /gold <n>' }; Cc().gold = Math.max(0, n); mark(); if (SB.UI) SB.UI.dirty = true; return 'Gold = ' + n; },
  heal() { GM.heal(); return 'Healed'; },
  god() { GM.toggle('god'); return 'God mode ' + (GM.cheat.god ? 'ON' : 'OFF'); },
  ohk() { GM.toggle('ohk'); return 'One-hit-kill ' + (GM.cheat.ohk ? 'ON' : 'OFF'); },
  noclip() { GM.toggle('noclip'); return 'Noclip ' + (GM.cheat.noclip ? 'ON' : 'OFF'); },
  kill() { const n = GM.killAll(); return 'Killed ' + n; },
  clear() { feedLines.length = 0; paintFeed(); return null; },
  time(a) { const s = parseFloat(a[0]); if (!(s >= 0.1 && s <= 5)) return { err: 'Usage: /time 0.1-5' }; GM.setTimeScale(s); return 'Time scale x' + s; }
};
function submit(raw) {
  const text = String(raw || '').trim(); if (!text || !G.c) return;
  GM.hist.push(text); if (GM.hist.length > 60) GM.hist.shift();
  const low = text.toLowerCase().replace(/^\//, '');
  if (low === SECRET) { // secret: never echoed to the feed
    const was = GM.unlocked; GM.unlocked = true; paintBadge();
    if (!was) { if (SB.UI && SB.UI.toast) SB.UI.toast(T('gm_btn_ready'), '#ffd23f'); } else if (GM.open) GM.closeMenu(); else GM.openMenu();
    return;
  }
  if (text.charAt(0) !== '/') { feed((Cc().name || 'You') + ': ' + text, '#f1e6cf'); return; }
  feed(text, '#cdb98e');
  const parts = text.slice(1).split(/\s+/), cmd = parts.shift().toLowerCase();
  if (!GM.unlocked || !CMDS[cmd]) { feed(T('gm_unknown', { c: '/' + cmd }), '#ff7a7a'); return; }
  let r; try { r = CMDS[cmd](parts); } catch (e) { r = { err: 'Error: ' + e.message }; console.error(e); }
  if (r && r.err) feed(r.err, '#ff7a7a'); else if (r) { const lines = String(r).split('\n'); lines.forEach(l => feed(l, '#9fdc9f', 'sys')); if (cmd !== 'help') { if (SB.UI) SB.UI.log(lines[0], '#9fdc9f'); } }
}
GM.submit = submit;

/* ---------------------------------------------------------------- HUD badge */
function paintBadge() {
  let b = $('gmbadge'); const tl = $('tl');
  if (!b && tl) { b = document.createElement('div'); b.id = 'gmbadge'; b.title = 'GM'; const por = $('portrait'); por.insertAdjacentElement('afterend', b); b.addEventListener('click', () => { if (GM.open && !GM.min) GM.closeMenu(); else GM.openMenu(); }); }
  const mbs = $('menubtns'); let gb = $('gmmenubtn');
  if (mbs && !gb) { gb = document.createElement('button'); gb.id = 'gmmenubtn'; gb.className = 'pf'; gb.style.cssText = 'width:auto;padding:0 .6em;font-weight:700;letter-spacing:.08em;color:#ffe9a0;background:linear-gradient(#7a1c2a,#40101a);border-color:#d9b36a'; gb.innerHTML = `<img src="${art('crown')}" alt="" style="width:1.3em;height:.9em;image-rendering:pixelated;margin-right:.3em">ADMIN`; gb.addEventListener('click', e => { e.stopPropagation(); if (GM.open && !GM.min) GM.closeMenu(); else GM.openMenu(); }); mbs.insertBefore(gb, mbs.firstChild); }
  if (gb) { gb.style.display = GM.unlocked || (Cc() && Cc().gm) ? 'flex' : 'none'; gb.title = T('gm_btn_tip'); }
  if (b) { b.style.display = GM.unlocked || (Cc() && Cc().gm) ? 'flex' : 'none'; b.innerHTML = `<img src="${art('crown')}" alt="">GM${Cc() && Cc().gm ? ' *' : ''}`; b.title = 'GM menu' + (Cc() && Cc().gm ? ' (character flagged as GM-modified)' : ''); }
}
SB.STR.gm_btn_ready = ['Admin menu unlocked — click the ADMIN button (bottom right) to open it.', 'ปลดล็อกเมนูแอดมินแล้ว — กดปุ่ม ADMIN (มุมขวาล่าง) เพื่อเปิดเมนู'];
SB.STR.gm_btn_tip = ['Admin menu (type gmstefan again to toggle)', 'เมนูแอดมิน (พิมพ์ gmstefan ซ้ำเพื่อสลับเปิด/ปิด)'];
setInterval(() => { if (G.state === 'play' && ((!$('gmbadge') && $('tl')) || ($('menubtns') && !$('gmmenubtn')))) paintBadge(); if (G.state !== 'play' && GM.open) GM.closeMenu(); }, 700);

/* ---------------------------------------------------------------- cheats wiring (wrap engine functions at load time) */
const _hit = C.hit;
C.hit = function (att, tgt, o) {
  if (GM.cheat.god && tgt === G.p) return 0;
  const r = _hit.apply(this, arguments);
  if (GM.cheat.ohk && att === G.p && tgt && !tgt.dead && tgt.team !== 0 && tgt.kind !== 'dummy' && !tgt.nohit && r !== undefined) { tgt.hp = 0; C.die(tgt, att, o || {}); }
  return r;
};
const _die = C.die;
C.die = function (e) { if (GM.cheat.god && e === G.p) { e.hp = e.maxHp; e.dead = false; return; } return _die.apply(this, arguments); };
const _recalc = SB.Game.recalc;
SB.Game.recalc = function () {
  _recalc.apply(this, arguments); const p = G.p, ch = GM.cheat; if (!p || !p.st) return;
  if (ch.speed !== 1) p.st.move *= ch.speed;
  if (ch.drop !== 1) p.st.drop = (1 + (p.st.drop || 0) / 100) * ch.drop * 100 - 100;
  if (ch.xp !== 1) p.st.xp = (1 + (p.st.xp || 0) / 100) * ch.xp * 100 - 100;
};
const _hot = SB.UI && SB.UI.hotkeys;
if (_hot) SB.UI.hotkeys = function () { if (GM.chatOpen || (GM.open && !GM.min) || GM.picking) { SB.input.pressed = {}; SB.input.padP = {}; return; } return _hot.apply(this, arguments); };

let tickAcc = 0, lastStepT = 0;
GM.step = function (update, dt) {
  const p = G.p, ch = GM.cheat;
  if (p) {
    if (ch.god && !p.dead) { p.hp = p.maxHp; }
    if (ch.mp) p.mp = p.st.maxMp;
    if (ch.cd) { for (const k in p.cd) p.cd[k] = 0; p.dodgeCd = 0; p.gcd = 0; p.potCd = 0; }
  }
  const s = GM.timeScale;
  if (s === 1) { update(dt); return; }
  const total = dt * s, n = Math.max(1, Math.ceil(total / 0.03));
  for (let i = 0; i < n; i++) { if (G.state !== 'play') break; update(total / n); }
};

GM.toggle = function (k, v) {
  GM.cheat[k] = v === undefined ? !GM.cheat[k] : !!v; mark();
  if (k === 'god' && GM.cheat.god && G.p) { G.p.hp = G.p.maxHp; }
  GM.refreshHeader(); ok(`${k.toUpperCase()} ${GM.cheat[k] ? 'ON' : 'OFF'}`);
  if (GM.open) GM.refreshTab();
};
GM.setMul = function (k, v) { GM.cheat[k] = v; mark(); if (SB.Game.recalc) SB.Game.recalc(); GM.refreshHeader(); ok(`${k} x${v}`); };
GM.setTimeScale = function (s) { GM.timeScale = s; mark(); GM.refreshHeader(); ok('Time x' + s); };

/* ---------------------------------------------------------------- generic actions */
GM.heal = function () { const p = P(); if (!p) return; p.dead = false; p.hp = p.maxHp; p.mp = p.st.maxMp; p.status = {}; p.stun = 0; p.stagger = 0; mark(); ok(T('gm_healed')); };
GM.killAll = function () { let n = 0; for (const e of G.ents.slice()) if (!e.dead && (e.kind === 'enemy' || e.kind === 'boss' || e.kind === 'bot')) { C.die(e, G.p, {}); n++; } mark(); ok(T('gm_killed', { n })); return n; };
GM.clearEnemies = function () { const k = G.ents.length; G.ents = G.ents.filter(e => !(e.kind === 'enemy' || e.kind === 'boss' || e.kind === 'bot')); G.boss = null; G.tele.length = 0; G.proj.length = 0; ok(T('gm_removed', { n: k - G.ents.length })); };
GM.clearLoot = function () { const n = G.loot.length; G.loot.length = 0; ok(T('gm_loot_cleared', { n })); };
GM.setLevel = function (n) {
  const c = Cc(); if (!c) return; n = U.clamp(Math.round(n), 1, D.MAX_LV); const g = D.CLASSES[c.cls].grow;
  while (c.lv < n) { c.lv++; c.ap += 4; c.sp += D.spGain ? D.spGain(c.lv) : 1; for (const k in g) c.attr[k] += g[k]; }
  while (c.lv > n) { c.sp = Math.max(0, c.sp - (D.spGain ? D.spGain(c.lv) : 1)); c.lv--; c.ap = Math.max(0, c.ap - 4); for (const k in g) c.attr[k] -= g[k]; }
  for (const k in c.attr) c.attr[k] = Math.round(c.attr[k] * 10) / 10; c.xp = 0; c.stats.maxLv = Math.max(c.stats.maxLv || 1, c.lv);
  mark(); SB.Game.recalc(); const p = P(); p.hp = p.maxHp; p.mp = p.st.maxMp; ok(T('gm_lv_set', { n })); if (SB.UI) SB.UI.dirty = true;
};
GM.teleport = function (zid, o) {
  const Z = D.ZONES[zid]; if (!Z || !G.c) return false; const I = GM.inst || (GM.inst = { diff: 0, boss: '', cls: 'swordsman', challenge: false });
  o = o || {}; I.diff = +I.diff || 0; if (Z.kind === 'dungeon') o = Object.assign({ diff: I.diff, challenge: I.challenge, boss: I.boss || undefined }, o); else if (Z.kind === 'worldboss') o = Object.assign({ diff: I.diff }, o); else if (Z.kind === 'arena') o = Object.assign({ cls: I.cls, diff: I.diff }, o);
  try { SB.Game.enterZone(zid, o); mark(); ok(T('gm_tp', { z: N(Z.name) })); return true; } catch (e) { console.error(e); bad('Teleport failed: ' + e.message); return false; }
};

/* ---- entity spawning ---- */
function freeSpot(x, y, i, n) {
  const m = G.map; if (n === 1 && !SB.solidAt(m, x, y)) return { x, y };
  for (let t = 0; t < 24; t++) { const a = Math.random() * 6.283, d = 14 + Math.random() * (24 + n * 3); const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; if (!SB.solidAt(m, px, py) && !SB.solidAt(m, px + 4, py + 4) && !SB.solidAt(m, px - 4, py - 4)) return { x: px, y: py }; }
  return { x, y };
}
GM.spawnEnemy = function (id, n, lv, o) {
  o = o || {}; const d = D.ENEMIES[id]; if (!d || !G.map) return 0; const p = P(); n = n || 1; const L = lv || Math.max(1, Math.min(D.MAX_LV, Cc().lv));
  let cnt = 0;
  for (let i = 0; i < n; i++) {
    const pos = freeSpot(o.x != null ? o.x : p.x + 40, o.y != null ? o.y : p.y, i, n); let el = null;
    if (o.elite) { const keys = Object.keys(D.ELITE_MODS); el = [o.elite === 'random' ? R.pick(keys) : o.elite]; }
    try { const e = SB.Game.makeEnemy(id, L, pos.x, pos.y, { diff: o.diff || 0, elite: el }); e.ai.state = 'chase'; e.ai.alert = true; G.ents.push(e); cnt++; } catch (er) { console.error(er); bad('Spawn failed: ' + id + ' ' + er.message); break; }
  }
  mark(); if (cnt) ok(T('gm_spawned', { n: cnt, id: N(d.name) })); return cnt;
};
GM.spawnBoss = function (bid, di, x, y) {
  const b = D.BOSSES[bid]; if (!b || !G.map) return null; const pos = freeSpot(x, y, 0, 1);
  try { const e = SB.Game.makeBoss(bid, di || 0, pos.x, pos.y); G.ents.push(e); G.boss = e; mark(); ok(T('gm_spawned', { n: 1, id: N(b.name) })); return e; } catch (er) { console.error(er); bad('Boss spawn failed: ' + er.message); return null; }
};
GM.respawnField = function () {
  const m = G.map, Z = D.ZONES[m.id]; if (!Z || !Z.mons || !m.spawns || !m.spawns.length) { bad(T('gm_no_field')); return; }
  G.ents = G.ents.filter(e => !(e.kind === 'enemy' && e.spawnIdx != null)); G.respawn.length = 0; let n = 0;
  m.spawns.forEach((s, i) => { const id = R.pick(Z.mons), lv = Math.max(1, SB.Game.levelAt ? SB.Game.levelAt(G.map.id, s.x, s.y) : Math.round(Z.lv[0] + (Z.lv[1] - Z.lv[0]) * (s.f || 0.5))); try { G.ents.push(SB.Game.makeEnemy(id, lv, s.x, s.y, { diff: 0, spawnIdx: i })); n++; } catch (e) { console.error(e); } });
  mark(); ok(T('gm_respawned', { n }));
};

/* ---- items ---- */
GM.entries = function () {
  const out = [], nm = o => ({ en: (o && o.en) || '', th: (o && o.th) || '' });
  for (const b of D.baseItems || []) out.push({ key: 'item:' + b.id, t: 'base', id: b.id, slot: b.slot, wtype: b.wtype, ilvl: b.ilvl, rar: 0, ik: 'item:' + b.id, nameEn: nm(b.name).en, nameTh: nm(b.name).th, name: b.name });
  for (const id in D.UNIQUES || {}) { const u = D.UNIQUES[id]; out.push({ key: 'unique:' + id, t: 'unique', id, slot: u.slot, wtype: u.wtype, ilvl: 1, rar: u.rar, set: u.set, ik: 'unique:' + id, nameEn: nm(u.name).en, nameTh: nm(u.name).th, name: u.name }); }
  for (const id in D.CONS || {}) { const u = D.CONS[id]; out.push({ key: 'con:' + id, t: 'cons', id, slot: '', rar: 0, ik: 'con:' + id, nameEn: nm(u.name).en, nameTh: nm(u.name).th, name: u.name, food: !!u.food }); }
  for (const id in D.MATS || {}) { const u = D.MATS[id]; out.push({ key: 'mat:' + id, t: 'mat', gem: id.indexOf('gem_') === 0, id, slot: '', rar: 0, ik: 'mat:' + id, nameEn: nm(u).en, nameTh: nm(u).th, name: u }); }
  return out;
};
GM.mkItem = function (e, o) {
  o = o || {}; const lv = Math.max(1, Math.min(60, o.ilvl || (Cc() ? Cc().lv : 1)));
  if (e.t === 'cons') return SB.cons(e.id, o.qty || 1); if (e.t === 'mat') return SB.mat(e.id, o.qty || 1);
  let it;
  if (e.t === 'unique') it = SB.genUnique(e.id, lv);
  else { const b = D.baseItems.find(x => x.id === e.id); it = SB.genItem(lv, { rar: o.rar || undefined, min: 1, slot: b.slot, wtype: b.wtype }); it.base = b.id; it.slot = b.slot; it.wtype = b.wtype || null; }
  it.up = Math.max(0, Math.min(10, o.up | 0)); return it;
};
GM.give = function (e, n, o) {
  const c = Cc(), p = P(); if (!c || !p) return; o = Object.assign({}, o); n = Math.max(1, n | 0); let added = 0, dropped = 0;
  const put = it => { if (o.drop || !SB.addItem(c, it)) { C.dropItem(p.x + (Math.random() - 0.5) * 14, p.y + 6 + Math.random() * 6, it); dropped++; } else added++; };
  if (e.t === 'cons' || e.t === 'mat') put(GM.mkItem(e, Object.assign({}, o, { qty: n }))); else for (let i = 0; i < n; i++) put(GM.mkItem(e, o));
  mark(); if (SB.UI) SB.UI.dirty = true;
  ok(T('gm_item_add', { n, name: N(e.name) }) + (dropped ? ' (' + T('gm_dropped', { n: dropped }) + ')' : ''), '#9fdc9f');
};
GM.dropLoot = function (rar, n) {
  const p = P(), c = Cc(); for (let i = 0; i < n; i++) C.dropItem(p.x + (Math.random() - 0.5) * 40, p.y + 8 + Math.random() * 14, SB.genItem(c.lv, { rar })); mark(); ok(T('gm_loot_spawned', { n, r: N(D.RARITY[rar]) }));
};

/* ---- pick a world position with the mouse ---- */
function cancelPick() { GM.picking = null; const m = $('gmmenu'); if (m && GM.open) m.style.display = ''; ok(T('gm_pick_cancel'), '#aaa'); }
GM.pick = function (cb) { GM.picking = cb; const m = $('gmmenu'); if (m) m.style.display = 'none'; ok(T('gm_pick'), '#9ad0ff'); };
document.addEventListener('mousedown', e => {
  if (!GM.picking || e.target !== cv) return; e.preventDefault(); e.stopPropagation();
  const r = cv.getBoundingClientRect(), wx = (e.clientX - r.left) / r.width * cv.width + G.cam.x, wy = (e.clientY - r.top) / r.height * cv.height + G.cam.y;
  const cb = GM.picking; GM.picking = null; const m = $('gmmenu'); if (m && GM.open) m.style.display = ''; try { cb(wx, wy); } catch (er) { console.error(er); }
}, true);
GM.cursorWorld = function () { const m = SB.input.mouse, p = P(); return { x: m.x + G.cam.x, y: m.y + G.cam.y }; };

/* ================================================================ GOD VIEW (overlay on the game canvas, world space) */
const FONT = { A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '65555', O: '25552', P: '65644', Q: '25573', R: '65655', S: '34216', T: '72222', U: '55557', V: '55522', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '61247', 3: '61216', 4: '55711', 5: '74616', 6: '34757', 7: '71222', 8: '75757', 9: '75716', '.': '00002', ':': '02020', '-': '00700', '+': '02720', '/': '11244', '%': '51245', '(': '24442', ')': '42224', '>': '42124', '<': '24142', '_': '00007', '=': '07070', '?': '61202', ',': '00024', '*': '05250', '#': '57575', '|': '22222', '!': '22202' };
const txtCache = new Map();
function txtCanvas(s, col) {
  const key = s + '|' + col; let c = txtCache.get(key); if (c) return c;
  if (txtCache.size > 700) txtCache.clear();
  const n = s.length; c = document.createElement('canvas'); c.width = n * 4 + 1; c.height = 7; const x = c.getContext('2d');
  const glyph = (ch, ox, color) => { const g = FONT[ch] || FONT['?']; x.fillStyle = color; for (let r = 0; r < 5; r++) { const bits = +g[r]; for (let b = 0; b < 3; b++) if (bits & (4 >> b)) x.fillRect(ox + b, 1 + r, 1, 1); } };
  const up = s.toUpperCase();
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { x.save(); x.translate(dx, dy); for (let i = 0; i < n; i++) if (up[i] !== ' ') glyph(up[i], 1 + i * 4, '#000'); x.restore(); }
  for (let i = 0; i < n; i++) if (up[i] !== ' ') glyph(up[i], 1 + i * 4, col);
  txtCache.set(key, c); return c;
}
function tx(ctx, s, x, y, col, align) { // 3x5 pixel font text, (x,y) = top-centre/left/right, outlined
  s = String(s); if (!s) return; const c = txtCanvas(s, col || '#fff'); const w = c.width; let ox = align === 'l' ? x : align === 'r' ? x - w : x - Math.floor(w / 2);
  ctx.drawImage(c, Math.round(ox), Math.round(y) - 1);
}
GM.tx = tx;
const TEAMCOL = { 0: '#5ac8ff', 1: '#ff5a5a' };
const RARC = ['#fff', '#c4c4c4', '#5ec26a', '#4aa3ff', '#b05cff', '#ff9d2e', '#ff4d6d', '#ffe066'];
const nmOf = e => e.kind === 'player' ? 'PLAYER' : e.kind === 'boss' ? String(e.bid || e.id0) : e.kind === 'merc' ? 'MERC ' + (e.type || '') : e.kind === 'bot' ? 'BOT ' + (e.cls || '') : e.kind === 'dummy' ? 'DUMMY' : String(e.id0 || e.kind);
GM.nmOf = nmOf;
const perf = { last: 0, ft: [], draw: 0 };
GM.perf = perf;
GM.onHit = function (att, tgt, d, o, crit, ele) {
  if (!att || !tgt) return; const h = GM.hits; h.push({ t: G.time, a: nmOf(att), b: nmOf(tgt), d: Math.round(d), ele: (o && o.ele) || ele || 'phys', crit: !!crit, sk: o && o.sk }); if (h.length > 30) h.shift();
};
const prevPos = new WeakMap();
GM.draw = function (ctx, cam) {
  const now = performance.now(); if (perf.last) { perf.ft.push(now - perf.last); if (perf.ft.length > 60) perf.ft.shift(); } perf.last = now;
  const V = GM.view; if (!V.master || !G.map || !G.p) return;
  const m = G.map, p = G.p, W = G.W, H = G.H, cx = cam.x, cy = cam.y, I = SB.input;
  const inView = (x, y, mg) => x > cx - (mg || 20) && x < cx + W + (mg || 20) && y > cy - (mg || 20) && y < cy + H + (mg || 20);
  const t0 = performance.now(); ctx.save(); ctx.lineWidth = 1; ctx.imageSmoothingEnabled = false;
  /* collision / hazard grid */
  if (V.grid || V.hazard) {
    const x0 = Math.max(0, Math.floor(cx / TS)), y0 = Math.max(0, Math.floor(cy / TS)), x1 = Math.min(m.w - 1, Math.ceil((cx + W) / TS)), y1 = Math.min(m.h - 1, Math.ceil((cy + H) / TS));
    for (let ty = y0; ty <= y1; ty++) for (let tx0 = x0; tx0 <= x1; tx0++) {
      const v = m.t[ty * m.w + tx0]; let f = null;
      if (V.grid && v === 1) f = 'rgba(255,50,50,.28)'; else if (V.grid && v === 3) f = 'rgba(255,160,40,.4)'; else if (V.hazard && v === 2) f = 'rgba(190,60,255,.38)'; else if (V.grid && v === 4) f = 'rgba(80,255,120,.2)';
      if (f) { ctx.fillStyle = f; ctx.fillRect(tx0 * TS, ty * TS, TS, TS); }
    }
    if (V.lines) { ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); for (let ty = y0; ty <= y1 + 1; ty++) { ctx.moveTo(x0 * TS, ty * TS + .5); ctx.lineTo((x1 + 1) * TS, ty * TS + .5); } for (let tx0 = x0; tx0 <= x1 + 1; tx0++) { ctx.moveTo(tx0 * TS + .5, y0 * TS); ctx.lineTo(tx0 * TS + .5, (y1 + 1) * TS); } ctx.stroke(); }
  }
  /* spawn points + respawn timers */
  if (V.spawns && m.spawns) {
    ctx.strokeStyle = '#6f6'; ctx.beginPath();
    for (const s of m.spawns) if (inView(s.x, s.y)) { ctx.moveTo(s.x - 2, s.y); ctx.lineTo(s.x + 3, s.y); ctx.moveTo(s.x, s.y - 2); ctx.lineTo(s.x, s.y + 3); }
    ctx.stroke();
    for (const r of G.respawn) { const s = m.spawns[r.idx]; if (s && inView(s.x, s.y)) tx(ctx, 'R' + Math.ceil(r.t), s.x, s.y + 3, '#9f9'); }
    if (m.spawn && inView(m.spawn.x, m.spawn.y)) { ctx.strokeStyle = '#fff'; ctx.strokeRect(m.spawn.x - 3.5, m.spawn.y - 3.5, 7, 7); tx(ctx, 'SPAWN', m.spawn.x, m.spawn.y + 5, '#fff'); }
    if (m.bossSpawn && inView(m.bossSpawn.x, m.bossSpawn.y)) tx(ctx, 'BOSS SPAWN', m.bossSpawn.x, m.bossSpawn.y, '#f84');
  }
  /* portals / links */
  if (V.portals && m.portals) for (const pt of m.portals) {
    if (!inView(pt.x, pt.y, 40)) continue; ctx.strokeStyle = pt.hidden ? '#667' : '#c8a0ff'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 10, 0, 6.283); ctx.stroke();
    const dz = pt.to && D.ZONES[pt.to]; tx(ctx, '>> ' + String(pt.to || pt.label || '?') + (pt.hidden ? ' H' : ''), pt.x, pt.y - 17, '#d9c8ff'); if (dz && dz.lv) tx(ctx, 'LV' + dz.lv[0] + '-' + dz.lv[1], pt.x, pt.y - 11, '#8a7ab0');
  }
  /* npcs */
  if (V.npcs && m.npcs) for (const n of m.npcs) { const x = (n.x + .5) * TS, y = (n.y + .5) * TS; if (!inView(x, y)) continue; ctx.strokeStyle = '#ffe9a8'; ctx.strokeRect(x - 5.5, y - 5.5, 11, 11); tx(ctx, 'NPC ' + n.id, x, y - 18, '#ffe9a8'); }
  /* loot */
  if (V.loot) for (const l of G.loot) {
    if (!inView(l.x, l.y)) continue; const it = l.it, col = it.kind === 'gear' ? RARC[it.rar] || '#fff' : '#bbb';
    ctx.fillStyle = col; ctx.fillRect(Math.round(l.x) - 1, Math.round(l.y) - 1, 3, 3); let nm = ''; try { nm = SB.itemName(it); } catch (e) { nm = it.id || it.base || ''; }
    tx(ctx, asciiName(it, nm), l.x, l.y - 9, col);
  }
  /* telegraphs */
  if (V.tele) for (const tl of G.tele) {
    if (!inView(tl.x, tl.y, 120)) continue; ctx.strokeStyle = tl.own && tl.own.team === 0 ? '#6ff' : '#ffb03a'; ctx.setLineDash([2, 2]); ctx.beginPath();
    if (tl.shape === 'circle') ctx.arc(tl.x, tl.y, tl.r, 0, 6.283);
    else if (tl.shape === 'cone') { const a0 = tl.ang - tl.arc * Math.PI / 360, a1 = tl.ang + tl.arc * Math.PI / 360; ctx.moveTo(tl.x, tl.y); ctx.arc(tl.x, tl.y, tl.r, a0, a1); ctx.lineTo(tl.x, tl.y); }
    else { const ax = Math.cos(tl.ang), ay = Math.sin(tl.ang), w = tl.w || 8, nx = -ay * w, ny = ax * w; ctx.moveTo(tl.x + nx, tl.y + ny); ctx.lineTo(tl.x + ax * tl.r + nx, tl.y + ay * tl.r + ny); ctx.lineTo(tl.x + ax * tl.r - nx, tl.y + ay * tl.r - ny); ctx.lineTo(tl.x - nx, tl.y - ny); ctx.closePath(); }
    ctx.stroke(); ctx.setLineDash([]); tx(ctx, tl.shape.slice(0, 3) + ' ' + Math.max(0, tl.t).toFixed(1), tl.x, tl.y - 2, '#ffd23f');
  }
  /* projectiles */
  if (V.proj) { let k = 0; for (const q of G.proj) {
    if (!inView(q.x, q.y)) continue; ctx.strokeStyle = q.team === 0 ? '#6ff' : '#f66'; ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, 6.283); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + q.vx * .12, q.y + q.vy * .12); ctx.stroke();
    if (k++ < 24) { const ow = q.own, st = ow && ow.st, o = q.o || {}, pow = st ? (o.mag ? st.M : st.P) : 0; tx(ctx, (ow ? nmOf(ow).slice(0, 8) : '?') + ' ' + Math.round(pow * (o.mul || 1)), q.x, q.y - 6, '#9ef'); }
  } }
  /* entities */
  if (V.ents || V.hitbox || V.hp || V.vel) for (const e of G.ents) {
    if (!inView(e.x, e.y, 30)) continue; const dead = e.dead, col = dead ? '#777' : TEAMCOL[e.team] || '#fff', r = Math.max(3, e.r || 5);
    if (V.hitbox) { ctx.strokeStyle = col; ctx.globalAlpha = dead ? .4 : .85; ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1; }
    if (V.vel && !dead) { const pp = prevPos.get(e); const dt = G.dtv || 0.016; if (pp && dt > 0) { const vx = (e.x - pp.x) / dt, vy = (e.y - pp.y) / dt, sp = Math.hypot(vx, vy); if (sp > 6 && sp < 900) { ctx.strokeStyle = '#ffe94d'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + vx * .22, e.y + vy * .22); ctx.stroke(); } } prevPos.set(e, { x: e.x, y: e.y }); }
    if (V.ents && !dead) {
      const st = e.ai ? (e.kind === 'boss' ? 'P' + ((e.ai.phase || 0) + 1) + ' ' + (e.broken > 0 ? 'BROKEN' : e.act ? 'ACT' : 'ATK') : e.ai.state) : (e.act ? e.act.type : '');
      tx(ctx, nmOf(e).slice(0, 12) + ' L' + (e.lv || (e.st && e.st.lv) || '?') + (st ? ' ' + String(st).slice(0, 6) : ''), e.x, e.y - r - (e.kind === 'enemy' ? 15 : 12), col);
      if (e.ai && e.ai.state === 'chase' && e.team === 1 && !p.dead) { ctx.strokeStyle = 'rgba(255,90,90,.55)'; ctx.setLineDash([1, 3]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.setLineDash([]); }
    }
    if (V.hp && !dead && e.maxHp && e.maxHp < 1e8) {
      const w = Math.round(U.clamp(r * 2.6, 14, 28)), bx = Math.round(e.x - w / 2), by = Math.round(e.y + r + 2), f = U.clamp(e.hp / e.maxHp, 0, 1);
      ctx.fillStyle = '#000'; ctx.fillRect(bx - 1, by - 1, w + 2, 4); ctx.fillStyle = '#4a1010'; ctx.fillRect(bx, by, w, 2); ctx.fillStyle = f > .5 ? '#5ad65a' : f > .25 ? '#f0c030' : '#f04040'; ctx.fillRect(bx, by, Math.round(w * f), 2);
      if (e.barrier > 0) { ctx.fillStyle = '#7af'; ctx.fillRect(bx, by - 1, Math.round(w * Math.min(1, e.barrier / e.maxHp)), 1); }
      if (e.kind === 'boss' || e.kind === 'player' || Math.hypot(e.x - (I.mouse.x + cx), e.y - (I.mouse.y + cy)) < 36) tx(ctx, Math.ceil(e.hp) + '/' + e.maxHp, e.x, by + 4, '#fff');
    }
  }
  /* cursor tile info */
  if (V.cursor && I.mouse && I.mouse.x >= 0 && I.mouse.x < W && I.mouse.y >= 0 && I.mouse.y < H) {
    const wx = I.mouse.x + cx, wy = I.mouse.y + cy, tX = Math.floor(wx / TS), tY = Math.floor(wy / TS);
    if (tX >= 0 && tY >= 0 && tX < m.w && tY < m.h) {
      const v = m.t[tY * m.w + tX]; ctx.strokeStyle = '#ffd23f'; ctx.strokeRect(tX * TS + .5, tY * TS + .5, TS - 1, TS - 1);
      const names = ['FLOOR', 'WALL', 'HAZARD', 'DOOR', 'OPEN DOOR']; const lines = ['TILE ' + tX + ',' + tY + '  PX ' + Math.round(wx) + ',' + Math.round(wy), (names[v] || 'T' + v) + '  ' + String(m.theme || '').toUpperCase() + '  Z ' + String(m.id).toUpperCase()];
      const bw = 4 * Math.max(lines[0].length, lines[1].length) + 5, bx = Math.min(cx + W - bw - 2, Math.max(cx + 2, wx + 8)), by = Math.min(cy + H - 20, wy + 10);
      ctx.fillStyle = 'rgba(8,5,3,.82)'; ctx.fillRect(bx, by, bw, 17); ctx.strokeStyle = '#6b5a43'; ctx.strokeRect(bx + .5, by + .5, bw - 1, 16); tx(ctx, lines[0], bx + 3, by + 3, '#ffd23f', 'l'); tx(ctx, lines[1], bx + 3, by + 10, '#cdb98e', 'l');
    }
  }
  ctx.restore(); perf.draw = performance.now() - t0;
};
function asciiName(it, nm) {
  let s = it.kind === 'gear' ? (it.uniq || it.base || 'item') : (it.id || 'item'); if (it.qty > 1) s += ' x' + it.qty; if (it.kind === 'gear') s = s.replace(/_/g, ' ') + ' R' + it.rar + ' L' + it.ilvl; return s.slice(0, 22);
}

/* ---------------------------------------------------------------- live side panel */
function buildLive() { const d = document.createElement('div'); d.id = 'gmlive'; document.body.appendChild(d); return d; }
let liveEl = null;
function stFmt(v) { return Math.abs(v) >= 1000 ? Math.round(v) : Math.round(v * 10) / 10; }
function updateLive() {
  if (!liveEl) liveEl = buildLive(); const V = GM.view;
  if (!V.master || !V.panel || G.state !== 'play' || !G.p) { liveEl.style.display = 'none'; return; }
  liveEl.style.display = 'block'; const p = G.p, m = G.map, cnt = {}; for (const e of G.ents) { const k = e.dead ? 'dead' : e.kind; cnt[k] = (cnt[k] || 0) + 1; }
  const ft = perf.ft, avg = ft.length ? ft.reduce((a, b) => a + b, 0) / ft.length : 0, mx = ft.length ? Math.max.apply(null, ft) : 0;
  const tm = Math.floor(G.time), mmss = Math.floor(tm / 60) + ':' + U.pad(tm % 60);
  let h = `<div class="h">PERF</div><div class="g"><span>FPS <b>${avg ? Math.round(1000 / avg) : '-'}</b></span><span>FRAME <b>${avg.toFixed(1)}</b>/${mx.toFixed(0)}ms</span><span>OVERLAY <b>${perf.draw.toFixed(2)}</b>ms</span><span>TIME <b>${mmss}</b> x${GM.timeScale}</span></div>`;
  h += `<div class="h">ENTITIES</div><div class="g"><span>ENEMY <b>${cnt.enemy || 0}</b></span><span>BOSS <b>${cnt.boss || 0}</b></span><span>MERC <b>${cnt.merc || 0}</b></span><span>BOT/DUMMY <b>${(cnt.bot || 0)}/${cnt.dummy || 0}</b></span><span>DEAD <b>${cnt.dead || 0}</b></span><span>LOOT <b>${G.loot.length}</b></span><span>PROJ <b>${G.proj.length}</b></span><span>TELE <b>${G.tele.length}</b></span><span>FX <b>${G.fx.length}</b></span><span>PARTS <b>${G.parts.length}</b></span><span>TEXTS <b>${G.texts.length}</b></span><span>RESPAWN <b>${G.respawn.length}</b></span></div>`;
  h += `<div class="h">MAP</div><div>${E(String(m.id))} ${m.w}x${m.h} <b>${E(String(m.theme))}</b> seed <b>${m.seed != null ? m.seed : (G.c && G.c.seed)}</b><br>spawns ${(m.spawns || []).length} portals ${(m.portals || []).length} npcs ${(m.npcs || []).length} chests ${(m.chests || []).length}</div>`;
  const b = G.boss; if (b && !b.dead && D.BOSSES[b.bid]) { const bd = D.BOSSES[b.bid]; h += `<div class="h">BOSS</div><div><b>${E(String(b.bid))}</b> lv${b.lv} P${(b.ai.phase || 0) + 1}/${bd.phases.length} ${E(N(bd.phases[b.ai.phase || 0].name))}<br>HP <b>${Math.ceil(b.hp)}</b>/${b.maxHp} (${Math.round(b.hp / b.maxHp * 100)}%) POISE ${Math.round(b.poise)}/${Math.round(b.poiseMax)} ${b.broken > 0 ? '<span class="r">BROKEN</span>' : ''}</div>`; }
  const st = p.st || {}, keys = ['lv', 'str', 'dex', 'int', 'vit', 'wis', 'luk', 'P', 'M', 'def', 'mdef', 'crit', 'critDmg', 'aspd', 'cdr', 'move', 'dodge', 'leech', 'allDmg', 'dmgFire', 'dmgIce', 'dmgLightning', 'dmgDark', 'dmgLight', 'resFire', 'resIce', 'resLightning', 'resDark', 'resLight', 'gold', 'drop', 'xp', 'maxHp', 'maxMp'];
  h += `<div class="h">PLAYER HP ${Math.ceil(p.hp)}/${p.maxHp} MP ${Math.floor(p.mp)}/${st.maxMp}</div><div class="g">${keys.filter(k => typeof st[k] === 'number').map(k => `<span>${k} <b>${stFmt(st[k])}</b></span>`).join('')}</div>`;
  h += `<div>pos ${Math.round(p.x)},${Math.round(p.y)} tile ${Math.floor(p.x / TS)},${Math.floor(p.y / TS)} fx: ${st.fx ? Array.from(st.fx).join(',') || '-' : '-'}</div>`;
  h += `<div class="h">LAST HITS (${GM.hits.length})</div>` + GM.hits.slice(-30).reverse().map(x => `<div class="${x.crit ? 'cy' : ''}">${x.a.slice(0, 9)}>${x.b.slice(0, 9)} <b>${x.d}</b> ${x.ele}${x.crit ? ' CRIT' : ''}</div>`).join('');
  liveEl.innerHTML = h;
}
setInterval(updateLive, 250);

/* ================================================================ ADMIN MENU */
const S = { items: { q: '', type: 'all', slot: 'all', rar: 'all', genRar: 0, ilvl: '', qty: 1, up: 0, drop: false }, mons: { q: '', kind: 'all', ele: 'all', n: 1, lv: '', elite: '', diff: 0, where: 'player' }, maps: { q: '', kind: 'all' }, sk: { cls: 'all', q: '', hb: 0 }, chk: [], wipe: 0, mat: 'bone', matn: 50, lootr: 5, lootn: 5, bosshp: 50 };
const TABS = [
  { id: 'items', ic: 'ui:inv', k: 'gm_t_items', tip: 'gm_tip_items' }, { id: 'mons', ic: 'ui:skull', k: 'gm_t_mons', tip: 'gm_tip_mons' }, { id: 'maps', ic: 'ui:map', k: 'gm_t_maps', tip: 'gm_tip_maps' },
  { id: 'player', ic: 'ui:char', k: 'gm_t_player', tip: 'gm_tip_player' }, { id: 'skills', ic: 'ui:skills', k: 'gm_t_skills', tip: 'gm_tip_skills' }, { id: 'world', ic: 'ui:portal', k: 'gm_t_world', tip: 'gm_tip_world' },
  { id: 'view', ic: '@eye', k: 'gm_t_view', tip: 'gm_tip_view' }, { id: 'save', ic: '@wrench', k: 'gm_t_save', tip: 'gm_tip_save' }
];
let menu = null;
function setS(path, v) { const a = path.split('.'); let o = S; for (let i = 0; i < a.length - 1; i++) o = o[a[i]]; o[a[a.length - 1]] = v; }
function getS(path) { let o = S; for (const k of path.split('.')) o = o[k]; return o; }
const sel = (path, opts, f, extra) => `<select data-s="${path}" ${f ? `data-f="${f}"` : ''} ${extra || ''}>${opts.map(o => `<option value="${E(String(o[0]))}" ${String(getS(path)) === String(o[0]) ? 'selected' : ''}>${E(o[1])}</option>`).join('')}</select>`;
const inp = (path, f, ph, type, extra) => `<input ${type === 'number' ? 'type="number"' : 'type="text"'} data-s="${path}" ${f ? `data-f="${f}"` : ''} value="${E(String(getS(path)))}" placeholder="${E(ph || '')}" ${extra || ''}>`;
const chk = (path, label, f) => `<label><input type="checkbox" data-s="${path}" ${f ? `data-f="${f}"` : ''} ${getS(path) ? 'checked' : ''}> ${E(label)}</label>`;
const btnG = (a, label, data, cls, title) => `<button class="b sm ${cls || ''}" data-g="${a}" ${data || ''} ${title ? `title="${E(title)}"` : ''}>${label}</button>`;
const tog = (k, label, on, tip) => `<span class="gmtog ${on ? 'on' : ''}" data-g="tog" data-k="${k}" title="${E(tip || '')}">${E(label)}</span>`;
const numRow = (label, id, val, act, extra) => `<div class="gmrow"><label>${E(label)} <input type="number" id="gmn_${id}" value="${val}" ${extra || ''}></label>${btnG(act, T('gm_set'), `data-id="${id}"`)}</div>`;
const numv = id => parseFloat(($('gmn_' + id) || {}).value);
const rarName = i => i ? N(D.RARITY[i]) : T('gm_random');
const rarCol = i => (D.RARITY[i] && D.RARITY[i].color) || '#9c8f7a';
const eleCol = e => (D.ELE_COLOR && D.ELE_COLOR[e]) || '#ccc';

/* ---------- lazy painters ---------- */
const iconIO = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver(es => { for (const en of es) if (en.isIntersecting) { iconIO.unobserve(en.target); paintAny(en.target); } }, { rootMargin: '120px' }) : null;
function paintAny(c) { if (c._p) return; c._p = 1; try { if (c.dataset.ik) paintIcon(c); else if (c.dataset.pk) queuePortrait(c); else if (c.dataset.th) paintThumb(c); } catch (e) { console.error(e); } }
function paintIcon(c) { const x = c.getContext('2d'); x.imageSmoothingEnabled = false; let k = c.dataset.ik; const src = SB.Icons.get(k); x.clearRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); c.dataset.painted = '1'; }
function lazyAll(root) { const list = root.querySelectorAll('canvas[data-ik],canvas[data-pk],canvas[data-th]'); if (iconIO) list.forEach(c => iconIO.observe(c)); else list.forEach(paintAny); }
const mq = []; let mqRun = false;
function queuePortrait(c) { mq.push(c); if (!mqRun) { mqRun = true; requestAnimationFrame(pump); } }
function pump() { const t0 = performance.now(); while (mq.length && performance.now() - t0 < 7) { const c = mq.shift(); try { const src = portrait(c.dataset.pk, c.dataset.bk === '1' ? D.BOSSES[c.dataset.pk] : D.ENEMIES[c.dataset.pk]); const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); c.dataset.painted = '1'; } catch (e) { console.error(e); } } if (mq.length) requestAnimationFrame(pump); else mqRun = false; }
const portCache = {};
function portrait(key, def) {
  if (portCache[key]) return portCache[key]; const out = document.createElement('canvas'); out.width = out.height = 40; const x = out.getContext('2d'); x.imageSmoothingEnabled = false; const SP = SB.Sprites;
  try {
    const inf = SP && SP.info(key), sh = inf && SP.sheet(key);
    if (sh) {
      const cw = inf.cell[0], ch = inf.cell[1], tmp = document.createElement('canvas'); tmp.width = cw; tmp.height = ch; const tc = tmp.getContext('2d'); tc.drawImage(sh, 0, 0, cw, ch, 0, 0, cw, ch); const d = tc.getImageData(0, 0, cw, ch).data;
      let x0 = cw, y0 = ch, x1 = -1, y1 = -1; for (let y = 0; y < ch; y++) for (let xx = 0; xx < cw; xx++) if (d[(y * cw + xx) * 4 + 3] > 24) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 >= x0) { const bw = x1 - x0 + 1, bh = y1 - y0 + 1; let sc = Math.min(38 / bw, 38 / bh); if (sc >= 1) sc = Math.floor(sc); x.drawImage(tmp, x0, y0, bw, bh, Math.round((40 - bw * sc) / 2), Math.round((40 - bh * sc) / 2), Math.round(bw * sc), Math.round(bh * sc)); return (portCache[key] = out); }
    }
  } catch (e) { }
  const pal = (def && def.pal && def.pal[0]) || '#888'; x.fillStyle = pal; x.beginPath(); x.arc(20, 20, 14, 0, 6.283); x.fill(); x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#fff'; x.font = 'bold 16px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(key).charAt(0).toUpperCase(), 20, 21);
  return (portCache[key] = out);
}
const KIND_IC = { town: 'ui:shop', field: 'ui:map', dungeon: 'ui:portal', worldboss: 'ui:skull', arena: 'ui:arena' };
function paintThumb(c) {
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const th = c.dataset.th; let drew = false;
  try { const TL = SB.Tiles; if (TL && TL.floor) for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const f = TL.floor(th, (i + j * 3) % 5); if (f) { x.drawImage(f, i * 16, j * 16, 16, 16); drew = true; } } } catch (e) { }
  if (!drew) { let h = 0; for (const ch of th) h = (h * 31 + ch.charCodeAt(0)) % 360; x.fillStyle = `hsl(${h},35%,28%)`; x.fillRect(0, 0, 64, 48); }
  const g = x.createLinearGradient(0, 0, 0, 48); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); x.fillStyle = g; x.fillRect(0, 0, 64, 48);
  try { x.drawImage(SB.Icons.get(KIND_IC[c.dataset.kind] || 'ui:map'), 46, 30, 16, 16); } catch (e) { } c.dataset.painted = '1';
}

/* ---------- tooltips ---------- */
let tipEl = null;
function tipHtml(el) {
  const k = el.dataset.tip, id = el.dataset.id;
  if (k === 'item') { const e = (GM._entMap || {})[el.dataset.key]; if (!e) return ''; try { const it = GM.mkItem(e, { rar: +S.items.genRar || undefined, ilvl: +S.items.ilvl || undefined, up: +S.items.up || 0, qty: 1 }); return `<div class="dim sm">${E(e.id)} · ${T('gm_' + e.t)}</div>` + SB.UI.tip(it); } catch (er) { return E(e.id); } }
  if (k === 'mon') { const b = el.dataset.boss === '1', d = (b ? D.BOSSES : D.ENEMIES)[id]; if (!d) return ''; const res = Object.keys(d.res || {}).map(r => r + ' ' + d.res[r]).join(', ');
    return `<b>${E(N(d.name))}</b> <span class="dim">${E(id)}</span><div style="color:${eleCol(d.ele)}">${E(d.ele || 'phys')} · ${b ? 'BOSS' : (d.ar || '')}</div><div>HP ${d.hp} · ATK ${d.atk} · DEF ${d.def} · SPD ${d.spd}</div>${b ? `<div>Lv ${d.lv.join('/')} · ${d.phases.length} phases</div>` : `<div>XP ${d.xp || 0} · size ${d.size}</div>`}${res ? `<div class="dim">res: ${E(res)}</div>` : ''}${d.weak && d.weak.length ? `<div class="dim">weak: ${E(d.weak.join(', '))}</div>` : ''}`; }
  if (k === 'skill') { const s = D.SKILLS[id]; if (!s) return ''; const lv = (Cc().skillLv || {})[id] || 0; return `<b>${E(N(s.name))}</b> <span class="dim">${E(id)}</span><div class="dim">${E(s.cls || s.sin || '')} · req Lv ${s.lv} · MP ${s.mp} · CD ${s.cd}s ${s.ele ? '· ' + s.ele : ''}</div><div>${E(N(s.desc || ''))}</div><div class="dim">Lv ${lv}/${s.max || 5}</div>`; }
  if (k === 'zone') { const Z = D.ZONES[id]; if (!Z) return ''; return `<b>${E(N(Z.name))}</b> <span class="dim">${E(id)}</span><div class="dim">${Z.kind} · theme ${Z.theme} ${Z.lv ? '· Lv ' + Z.lv.join('-') : ''}${Z.req ? ' · req ' + Z.req : ''}</div>${Z.w ? `<div>${Z.w}x${Z.h} tiles</div>` : ''}${Z.mons ? `<div class="dim">${E(Z.mons.join(', '))}</div>` : ''}${Z.links ? `<div class="dim">links: ${E(Z.links.map(l => l.to + '(' + l.side + ')').join(', '))}</div>` : ''}`; }
  if (k === 'tab') return E(T(el.dataset.tt));
  return '';
}
function bindTips() {
  tipEl = document.createElement('div'); tipEl.id = 'gmtip'; document.body.appendChild(tipEl);
  menu.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (!el) { tipEl.style.display = 'none'; return; } const h = tipHtml(el); if (!h) { tipEl.style.display = 'none'; return; } tipEl.innerHTML = h; tipEl.style.display = 'block'; });
  menu.addEventListener('mousemove', e => { if (tipEl.style.display === 'block') { tipEl.style.left = Math.max(4, Math.min(innerWidth - tipEl.offsetWidth - 8, e.clientX + 14)) + 'px'; tipEl.style.top = Math.max(4, Math.min(innerHeight - tipEl.offsetHeight - 8, e.clientY + 14)) + 'px'; } });
  menu.addEventListener('mouseleave', () => { tipEl.style.display = 'none'; });
}

/* ---------- menu skeleton ---------- */
function buildMenu() {
  menu = document.createElement('div'); menu.id = 'gmmenu';
  menu.innerHTML = `<div class="gmhd"><img class="cr" src="${art('crown')}" alt=""><span class="ttl">${E(T('gm_title'))}</span><span class="chips" id="gmchips"></span><label title="${E(T('gm_pause_tip'))}"><input type="checkbox" data-g="pause" id="gmpause"> ${E(T('gm_pause'))}</label><button data-g="collapse" title="${E(T('gm_collapse'))}">&#8211;</button><button data-g="close" title="${E(T('gm_close'))}">&#10005;</button></div><div class="gmmain"><div class="gmtabs" id="gmtabs"></div><div class="gmbody" id="gmbody"></div></div>`;
  document.body.appendChild(menu); bindTips();
  menu.addEventListener('click', e => { const el = e.target.closest('[data-g]'); if (!el || el.tagName === 'INPUT') return; const f = A[el.dataset.g]; if (f) { try { f(el.dataset, e, el); } catch (er) { console.error(er); bad('GM error: ' + er.message); } } if (e.target.tagName === 'BUTTON') e.target.blur(); });
  menu.addEventListener('change', e => { const el = e.target; if (el.dataset.g === 'pause') { GM.pauseOpen = el.checked; el.blur(); return; } onField(el); if (el.dataset.ga && A[el.dataset.ga]) A[el.dataset.ga](el.dataset, e, el); });
  menu.addEventListener('input', e => { const el = e.target; if (el.type !== 'checkbox' && el.tagName !== 'SELECT') onField(el); });
  menu.addEventListener('keydown', e => e.stopPropagation()); // typing inside the menu never reaches the game
}
function onField(el) {
  const p = el.dataset.s; if (!p) return; setS(p, el.type === 'checkbox' ? el.checked : (el.type === 'number' ? (el.value === '' ? '' : +el.value) : el.value));
  const f = el.dataset.f; if (f && F[f]) F[f]();
}
GM.openMenu = function () {
  if (!G.c || G.state !== 'play') return; if (!menu) buildMenu(); GM.open = true; GM.min = false; menu.classList.add('on'); menu.classList.remove('col'); menu.style.display = ''; clearKeys(); paintBadge(); renderAll();
};
GM.closeMenu = function () { blurMenu(); GM.open = false; GM.min = false; GM.picking = null; if (menu) menu.classList.remove('on'); if (tipEl) tipEl.style.display = 'none'; clearKeys(); };
function renderAll() { renderTabs(); GM.refreshHeader(); renderTab(); $('gmpause').checked = GM.pauseOpen; }
function renderTabs() {
  $('gmtabs').innerHTML = TABS.map(t => `<div class="gmtab ${GM.tab === t.id ? 'on' : ''}" data-g="tab" data-id="${t.id}" data-tip="tab" data-tt="${t.tip}">${IC(t.ic)}<b>${E(T(t.k))}</b>${t.id === 'save' && GM.errs.length ? `<i>${GM.errs.length}</i>` : ''}</div>`).join('');
}
GM.refreshHeader = function () {
  const el = $('gmchips'); if (!el) return; const ch = GM.cheat, V = GM.view;
  const list = [['GOD', ch.god], ['OHK', ch.ohk], ['MP&infin;', ch.mp], ['CD0', ch.cd], ['NOCLIP', ch.noclip], ['INVIS', ch.invis], ['FREEZE', ch.freeze], ['SPD x' + ch.speed, ch.speed !== 1], ['DROP x' + ch.drop, ch.drop !== 1], ['XP x' + ch.xp, ch.xp !== 1], ['TIME x' + GM.timeScale, GM.timeScale !== 1], ['HALT', GM.worldPause], ['GODVIEW', V.master]];
  el.innerHTML = list.map(l => `<span class="chip ${l[1] ? 'on' : ''}">${l[0]}</span>`).join('');
  if (menu) { const t = $('gmtabs'); if (t) renderTabs(); }
};
GM.refreshTab = function () { if (['items', 'mons', 'maps'].includes(GM.tab)) return; const sc = $('gmbody'); const st = (sc.querySelector('.gmscroll') || {}).scrollTop; renderTab(); const n = sc.querySelector('.gmscroll'); if (n && st) n.scrollTop = st; };
function renderTab() {
  const b = $('gmbody'); const fn = TAB[GM.tab]; if (!fn) return; b.innerHTML = fn(); const post = POST[GM.tab]; if (post) post(); lazyAll(b);
}

/* ---------- actions ---------- */
const A = {
  tab(d) { GM.tab = d.id; renderTabs(); renderTab(); },
  close() { GM.closeMenu(); }, collapse() { blurMenu(); GM.min = !GM.min; menu.classList.toggle('col', GM.min); },
  pause() { },
  tog(d) { A.tog0(d); syncTogs(); },
  tog0(d) { if (d.k === 'worldPause') { GM.worldPause = !GM.worldPause; mark(); GM.refreshHeader(); GM.refreshTab(); ok('HALT ' + (GM.worldPause ? 'ON' : 'OFF')); } else if (d.k === 'view') { GM.view.master = !GM.view.master; GM.refreshHeader(); GM.refreshTab(); ok('GOD VIEW ' + (GM.view.master ? 'ON' : 'OFF')); } else if (d.k === 'hud') { const h = $('hud'); h.style.visibility = h.style.visibility === 'hidden' ? '' : 'hidden'; GM.refreshTab(); } else GM.toggle(d.k); },
  vtog(d) { GM.view[d.k] = !GM.view[d.k]; GM.refreshTab(); updateLive(); },
  give(d, e) { const en = (GM._entMap || {})[d.key]; if (!en) return; const s = S.items; GM.give(en, e.shiftKey ? 10 : Math.max(1, +s.qty || 1), { rar: +s.genRar || undefined, ilvl: +s.ilvl || undefined, up: +s.up || 0, drop: s.drop }); },
  mon(d, e) {
    const s = S.mons, boss = d.boss === '1', p = P(); const run = (x, y) => { if (boss) GM.spawnBoss(d.id, +s.diff || 0, x, y); else GM.spawnEnemy(d.id, e.shiftKey ? 10 : Math.max(1, +s.n || 1), +s.lv || 0, { x, y, elite: s.elite || null, diff: +s.diff || 0 }); };
    if (s.where === 'pick') GM.pick(run); else run(p.x + 44, p.y);
  },
  killall() { GM.killAll(); }, clearen() { GM.clearEnemies(); }, clearloot() { GM.clearLoot(); },
  tp(d) { if (GM.teleport(d.id)) { renderTab(); } },
  reveal() { const m = G.map; let did = false; for (const k of ['fog', 'explored', 'seen']) if (m && m[k] && m[k].fill) { m[k].fill(1); did = true; } if (m) m.revealed = true; ok(did ? T('gm_revealed') : T('gm_nofog')); },
  heal() { GM.heal(); }, fullmp() { P().mp = P().st.maxMp; ok(T('gm_mp_full')); mark(); },
  setlv(d) { const v = numv('lv'); if (v >= 1) GM.setLevel(v); GM.refreshTab(); },
  setxp() { const v = numv('xp'); if (v >= 0) { Cc().xp = v; mark(); ok('XP = ' + v); } },
  setap() { const v = numv('ap'); if (v >= 0) { Cc().ap = Math.floor(v); mark(); ok('AP = ' + v); if (SB.UI) SB.UI.dirty = true; } },
  setsp() { const v = numv('sp'); if (v >= 0) { Cc().sp = Math.floor(v); mark(); ok('SP = ' + v); if (SB.UI) SB.UI.dirty = true; } },
  setgold() { const v = numv('gold'); if (v >= 0) { Cc().gold = Math.floor(v); mark(); ok('Gold = ' + v); } },
  addgold() { const v = numv('gold'); if (isFinite(v)) { Cc().gold = Math.max(0, Cc().gold + Math.floor(v)); mark(); ok('Gold +' + v); GM.refreshTab(); } },
  setpara() { const v = numv('para'); if (v >= 0) { const c = Cc(); if (c.lv < D.MAX_LV) GM.setLevel(D.MAX_LV); c.para.lv = Math.min(50, Math.floor(v)); c.para.pts = { free: c.para.lv }; c.para.xp = 0; SB.Game.recalc(); mark(); ok('Paragon ' + c.para.lv); GM.refreshTab(); } },
  setattr() { const c = Cc(); for (const k of ['str', 'dex', 'int', 'vit', 'wis', 'luk']) { const v = numv('a_' + k); if (isFinite(v)) c.attr[k] = v; } SB.Game.recalc(); mark(); ok(T('gm_attr_set')); },
  speed(d) { GM.setMul('speed', +d.v); GM.refreshTab(); }, dropm(d) { GM.setMul('drop', +d.v); GM.refreshTab(); }, xpm(d) { GM.setMul('xp', +d.v); GM.refreshTab(); },
  timesc(d, e, el) { GM.setTimeScale(+d.v); GM.refreshTab(); },
  setclass() { const cls = $('gmcls').value, c = Cc(); if (!D.CLASSES[cls] || c.cls === cls) return; GM.setClass(cls); GM.refreshTab(); },
  setsin() { const s = $('gmsin').value; GM.setSin(s); GM.refreshTab(); },
  setawk() { const v = $('gmawk').value, c = Cc(); if (v) c.awaken = v; else delete c.awaken; SB.Game.recalc(); mark(); ok('Awakening: ' + (v || '-')); },
  unlockall() { GM.unlockAll(); },
  sk(d) {
    const c = Cc(), id = d.id, s = D.SKILLS[id]; if (!s) return; const mx = s.max || 5, op = d.op; c.skillLv = c.skillLv || {};
    if (op === 'learn') c.skillLv[id] = Math.max(1, c.skillLv[id] || 0); else if (op === 'up') c.skillLv[id] = Math.min(mx, (c.skillLv[id] || 0) + 1); else if (op === 'max') c.skillLv[id] = mx; else if (op === 'reset') delete c.skillLv[id];
    else if (op === 'cast') { const p = P(), w = GM.cursorWorld(); try { C.execSkill(p, id, Math.max(1, c.skillLv[id] || 1), Math.atan2(w.y - p.y, w.x - p.x), w.x, w.y); mark(); ok(T('gm_cast', { n: N(s.name) })); } catch (er) { console.error(er); bad('Cast failed: ' + er.message); } return; }
    mark(); SB.Game.recalc(); if (SB.UI) SB.UI.dirty = true; ok(`${N(s.name)}: Lv ${c.skillLv[id] || 0}`); GM.refreshTab();
  },
  skhb(d, e, el) { if (el.value === '') return; const i = +el.value; Cc().hotbar[i] = { t: 'skill', id: d.id }; if (SB.UI) { SB.UI.buildHud && SB.UI.buildHud(); } mark(); ok(`${N(D.SKILLS[d.id].name)} -> [${i + 1}]`); el.value = ''; },
  skall(d) { const c = Cc(), cls = c.cls; const list = Object.keys(D.SKILLS).filter(id => { const s = D.SKILLS[id]; return !s.cls && !s.sin || s.cls === cls || s.sin === c.sin || (d.op === 'every'); });
    for (const id of list) { const s = D.SKILLS[id]; if (d.op === 'reset') delete c.skillLv[id]; else c.skillLv[id] = d.op === 'max' ? (s.max || 5) : Math.max(1, c.skillLv[id] || 0); }
    if (d.op === 'reset') { c.skillLv[D.SINS[c.sin].skill] = 1; for (const s of D.CLASSES[cls].skills) if (D.SKILLS[s] && D.SKILLS[s].lv <= 1) c.skillLv[s] = 1; }
    mark(); SB.Game.recalc(); if (SB.UI) SB.UI.dirty = true; ok(T('gm_done')); GM.refreshTab(); },
  clrcd() { const p = P(); for (const k in p.cd) p.cd[k] = 0; p.dodgeCd = 0; p.gcd = 0; p.potCd = 0; mark(); ok(T('gm_cd_cleared')); },
  lootr() { GM.dropLoot(+S.lootr, +S.lootn || 1); }, respawn() { GM.respawnField(); },
  givemat() { const e = GM.entries().find(x => x.key === 'mat:' + S.mat); if (e) GM.give(e, +S.matn || 1, {}); },
  allmats() { for (const e of GM.entries()) if (e.t === 'mat' && !e.gem) GM.give(e, 99, {}); },
  bosshp() { const b = G.boss; if (!b || b.dead) { bad(T('gm_no_boss')); return; } b.hp = Math.max(1, b.maxHp * (+S.bosshp) / 100); mark(); ok('Boss HP ' + S.bosshp + '%'); },
  killboss() { const b = G.boss; if (!b || b.dead) { bad(T('gm_no_boss')); return; } C.die(b, G.p, {}); mark(); },
  qcomplete() { const c = Cc(); let n = 0; for (const qid in c.q.active) { const q = D.QUESTS[qid]; if (!q) continue; const o = q.obj, a = c.q.active[qid]; if (o.type === 'have') SB.addItem(c, SB.mat(o.mat, o.n)); else if (o.type === 'stat') { if (o.rel) a.base = (c.stats[o.stat] || 0) - o.n; else c.stats[o.stat] = Math.max(c.stats[o.stat] || 0, o.n); } else a.n = o.n; n++; } SB.Q.check(); mark(); ok(T('gm_quests_done', { n })); },
  qclaim() { const c = Cc(); let n = 0; for (const qid of Object.keys(c.q.active)) if (SB.Q.ready(qid) && SB.Q.claim(qid)) n++; mark(); ok(T('gm_quests_claimed', { n })); },
  qreset() { const c = Cc(); c.q = { active: {}, done: {} }; SB.Q.accept('m1'); mark(); ok(T('gm_quests_reset')); },
  qall() { const c = Cc(); for (const qid in D.QUESTS) if (!c.q.done[qid] && !c.q.active[qid]) SB.Q.accept(qid); mark(); },
  stats() { }, 
  export() { const c = Cc(); $('gmsave').value = JSON.stringify(c, null, 1); ok(T('gm_exported')); },
  copy() { const t = $('gmsave'); if (!t.value) A.export(); t.select(); let done = false; try { navigator.clipboard.writeText(t.value).then(() => ok(T('gm_copied')), () => { document.execCommand('copy'); ok(T('gm_copied')); }); done = true; } catch (e) { } if (!done) { try { document.execCommand('copy'); ok(T('gm_copied')); } catch (e) { bad('copy failed'); } } },
  import() { try { const c = JSON.parse($('gmsave').value); if (!SB.validateChar(c)) throw new Error('invalid character'); c.id = 'c' + Date.now().toString(36); c.imported = true; SB.migrate(c); SB.Save.put(c).then(() => ok(T('gm_imported'))); } catch (e) { bad(T('gm_import_fail') + ': ' + e.message); } },
  persist() { SB.Game.persist().then(() => ok(T('gm_saved'))); },
  shot() { try { const a = document.createElement('a'); a.download = 'sinbound_' + Date.now() + '.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); ok(T('gm_shot')); } catch (e) { bad('screenshot failed'); } },
  wipe(d, e, el) { if (!S.wipe || Date.now() - S.wipe > 5000) { S.wipe = Date.now(); el.textContent = T('gm_wipe_sure'); return; } const id = Cc().id; closeAll(); SB.Save.del(id).then(() => { G.state = 'title'; G.p = null; G.c = null; $('hud').style.display = 'none'; if (SB.Main) SB.Main.toTitle(); }); },
  errclear() { GM.errs.length = 0; GM.refreshTab(); renderTabs(); }, errtest() { setTimeout(() => { throw new Error('GM test error'); }, 0); setTimeout(() => { GM.refreshTab(); renderTabs(); }, 50); },
  errcopy() { const t = GM.errs.map(x => new Date(x.t).toISOString() + ' ' + x.kind + ' ' + x.msg + ' ' + x.src).join('\n'); try { navigator.clipboard.writeText(t); } catch (e) { } ok(T('gm_copied')); },
  check() { runCheck(); }
};
function closeAll() { GM.closeMenu(); }
function syncTogs() { if (!menu) return; const on = { worldPause: GM.worldPause, view: GM.view.master, hud: $('hud').style.visibility === 'hidden' }; menu.querySelectorAll('.gmtog[data-k]').forEach(el => { const k = el.dataset.k; if (el.dataset.g === 'vtog') el.classList.toggle('on', !!GM.view[k]); else el.classList.toggle('on', !!(k in on ? on[k] : GM.cheat[k])); }); }

/* ---------- character mutators ---------- */
GM.setClass = function (cls) {
  const c = Cc(), B = D.CLASSES[cls]; c.cls = cls; c.attr = Object.assign({}, B.base); for (const k in B.grow) c.attr[k] += B.grow[k] * (c.lv - 1); for (const k in c.attr) c.attr[k] = Math.round(c.attr[k] * 10) / 10;
  c.ap = 4 * (c.lv - 1); c.sp = c.lv - 1; c.skillLv = {}; c.passives = {};
  for (const s of B.skills) if (D.SKILLS[s] && D.SKILLS[s].lv <= Math.max(1, c.lv)) c.skillLv[s] = 1; c.skillLv[D.SINS[c.sin].skill] = 1;
  c.hotbar = c.hotbar.map(h => h && h.t === 'skill' ? null : h); c.hotbar[0] = { t: 'skill', id: B.skills[0] }; c.hotbar[1] = { t: 'skill', id: D.SINS[c.sin].skill };
  if (G.p) G.p.cls = cls; SB.Game.recalc(); if (SB.UI) { SB.UI.buildHud(); SB.UI.dirty = true; } mark(); ok(T('gm_class_set', { n: N(B.name) }));
};
GM.setSin = function (sin) {
  const c = Cc(); if (!D.SINS[sin] || c.sin === sin) return; const old = D.SINS[c.sin].skill; delete c.skillLv[old]; c.hotbar = c.hotbar.map(h => h && h.t === 'skill' && h.id === old ? null : h); c.sin = sin; c.skillLv[D.SINS[sin].skill] = 1; c.hotbar[1] = { t: 'skill', id: D.SINS[sin].skill };
  SB.Game.recalc(); if (SB.UI) { SB.UI.buildHud(); SB.UI.dirty = true; } mark(); ok(T('gm_sin_set', { n: N(D.SINS[sin].name) }));
};
GM.unlockAll = function () {
  const c = Cc(); c.unlock = c.unlock || {}; for (const z in D.ZONES) c.unlock[z] = 1; c.unlock.diff = c.unlock.diff || {}; for (const k of Object.keys(c.unlock.diff).concat(['dungeon', 'world'])) c.unlock.diff[k] = 2;
  c.codex = c.codex || { mon: {}, boss: {}, item: {}, zone: {} }; for (const k in D.ENEMIES) c.codex.mon[k] = Math.max(1, c.codex.mon[k] || 0); for (const k in D.BOSSES) c.codex.boss[k] = Math.max(1, c.codex.boss[k] || 0);
  for (const b of D.baseItems) c.codex.item[b.id] = Math.max(1, c.codex.item[b.id] || 0); for (const k in D.UNIQUES) c.codex.item[k] = Math.max(D.UNIQUES[k].rar, c.codex.item[k] || 0); for (const z in D.ZONES) c.codex.zone[z] = 1;
  for (const a of D.ACH || []) c.ach[a.id] = 1; mark(); if (SB.UI) SB.UI.dirty = true; ok(T('gm_unlocked_all'));
};

/* ---------- self check ---------- */
async function runCheck() {
  const out = []; const add = (lvl, m) => out.push({ lvl, m }); S.chk = out; const t0 = performance.now(); const box = () => { const e = $('gmchk'); if (e) e.innerHTML = renderChk(); };
  add('o', 'start ' + new Date().toLocaleTimeString()); box();
  const themes = SB.Tiles && SB.Tiles.themes ? (Array.isArray(SB.Tiles.themes) ? SB.Tiles.themes : Object.keys(SB.Tiles.themes)) : null;
  let zOk = 0; const ids = Object.keys(D.ZONES);
  for (const id of ids) {
    const Z = D.ZONES[id]; let bad0 = 0; const w = (m) => { bad0++; add('w', id + ': ' + m); }, f = (m) => { bad0++; add('e', id + ': ' + m); };
    if (!Z.name || !Z.name.en) w('no name'); if (themes && !themes.includes(Z.theme)) f('unknown theme ' + Z.theme);
    for (const mid of Z.mons || []) if (!D.ENEMIES[mid]) f('unknown monster ' + mid);
    if (Z.boss && !D.BOSSES[Z.boss]) f('unknown boss ' + Z.boss);
    for (const l of Z.links || []) { if (!D.ZONES[l.to]) f('link to unknown zone ' + l.to); else if (!(D.ZONES[l.to].links || []).some(x => x.to === id) && D.ZONES[l.to].kind !== 'dungeon' && Z.kind !== 'dungeon') w('one-way link to ' + l.to); }
    try {
      const o = id === 'dungeon' ? { w: 34, h: 22, room: 'fight', seed: 7 } : id === 'world' ? { seed: 7, room: 'boss' } : { seed: 1234 + id.length };
      const t1 = performance.now(), m = SB.makeMap(id, o), ms = performance.now() - t1;
      if (!m || !m.t) f('makeMap returned nothing'); else {
        if (ms > 400) w('makeMap slow ' + Math.round(ms) + 'ms');
        const sp = m.spawn; if (!sp) f('no player spawn'); else {
          const W = m.w, Hh = m.h, seen = new Uint8Array(W * Hh), st = [[Math.floor(sp.x / TS), Math.floor(sp.y / TS)]]; const pass = v => v === 0 || v === 2 || v === 4;
          if (!pass(m.t[st[0][1] * W + st[0][0]])) f('spawn on solid tile'); seen[st[0][1] * W + st[0][0]] = 1;
          while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= Hh) continue; const i = ny * W + nx; if (!seen[i] && pass(m.t[i])) { seen[i] = 1; st.push([nx, ny]); } } }
          const reach = (x, y) => { const tx0 = Math.floor(x / TS), ty0 = Math.floor(y / TS); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = tx0 + dx, b = ty0 + dy; if (a >= 0 && b >= 0 && a < W && b < Hh && seen[b * W + a]) return true; } return false; };
          for (const pt of m.portals || []) { if (pt.to && pt.to !== 'return' && !D.ZONES[pt.to]) f('portal to unknown ' + pt.to); if (!reach(pt.x, pt.y)) f('portal unreachable (' + (pt.to || pt.label) + ')'); }
          for (const n of m.npcs || []) if (!reach((n.x + .5) * TS, (n.y + .5) * TS)) w('npc ' + n.id + ' unreachable');
          let un = 0; for (const s of m.spawns || []) if (!reach(s.x, s.y)) un++; if (un) w(un + ' spawn points unreachable');
          if (Z.kind === 'field' && !(m.spawns || []).length) w('field without monster spawns');
        }
      }
    } catch (e) { f('makeMap threw: ' + e.message); }
    if (!bad0) zOk++; await new Promise(r => setTimeout(r, 0));
  }
  add(zOk === ids.length ? 'o' : 'w', `zones: ${zOk}/${ids.length} clean`);
  let eb = 0; for (const id in D.ENEMIES) { const d = D.ENEMIES[id]; if (!d.name || !d.ar || !d.hp || !d.pal) { add('e', 'enemy ' + id + ': incomplete data'); eb++; } if (SB.Sprites && !SB.Sprites.info(id)) { add('w', 'enemy ' + id + ': no sprite'); eb++; } }
  add(eb ? 'w' : 'o', `enemies: ${Object.keys(D.ENEMIES).length} checked, ${eb} issues`);
  let bb = 0; for (const id in D.BOSSES) { const b = D.BOSSES[id]; if (SB.Sprites && !SB.Sprites.info(id)) { add('w', 'boss ' + id + ': no sprite'); bb++; } for (const u of b.uniques || []) if (!D.UNIQUES[u]) { add('e', 'boss ' + id + ': unknown unique ' + u); bb++; } }
  add(bb ? 'w' : 'o', `bosses: ${Object.keys(D.BOSSES).length} checked, ${bb} issues`);
  let ib = 0; const fb = SB.Icons && SB.Icons._fallback && SB.Icons._fallback(); for (const e of GM.entries()) if (fb && SB.Icons.get(e.ik) === fb) { ib++; add('w', 'icon missing: ' + e.ik); }
  add(ib ? 'w' : 'o', `items: ${GM.entries().length} entries, ${ib} without icon`);
  let sb = 0; for (const id in D.SKILLS) { const s = D.SKILLS[id]; if (!s.name || !s.kind) { add('e', 'skill ' + id + ': incomplete'); sb++; } const k = SB.Icons && (SB.Icons.has('sk_' + id) ? 'sk_' + id : 'skill:' + id); if (fb && k && SB.Icons.get(k) === fb) { sb++; add('w', 'skill ' + id + ': no icon'); } }
  for (const cl in D.CLASSES) for (const s of D.CLASSES[cl].skills) if (!D.SKILLS[s]) { add('e', cl + ': unknown skill ' + s); sb++; }
  add(sb ? 'w' : 'o', `skills: ${Object.keys(D.SKILLS).length} checked, ${sb} issues`);
  add('o', 'done in ' + Math.round(performance.now() - t0) + 'ms, errors captured so far: ' + GM.errs.length); box();
}
function renderChk() { return S.chk.map(x => `<div class="gmerr ${x.lvl}">${E(x.m)}</div>`).join(''); }
GM.runCheck = runCheck;

/* ---------- tabs ---------- */
const F = {};
const TAB = {}, POST = {};
const SLOTS = ['weapon', 'head', 'chest', 'hands', 'legs', 'feet', 'accessory'];
TAB.items = function () {
  const s = S.items;
  return `<div class="gmrow">${inp('items.q', 'itemsFill', T('gm_search'), 'text', 'class="wide"')}${sel('items.type', [['all', T('gm_all')], ['base', T('gm_base')], ['unique', T('gm_unique')], ['cons', T('gm_cons')], ['mat', T('gm_mat')], ['gem', T('gm_gem')]], 'itemsFill')}${sel('items.slot', [['all', T('gm_slot') + ': ' + T('gm_all')]].concat(SLOTS.map(x => [x, T('slot_' + x)])), 'itemsFill')}${sel('items.rar', [['all', T('gm_rarity') + ': ' + T('gm_all')]].concat([1, 2, 3, 4, 5, 6, 7].map(i => [i, N(D.RARITY[i])])), 'itemsFill')}</div>
  <div class="gmrow"><label>${T('gm_rarity')} ${sel('items.genRar', [[0, T('gm_random')]].concat([1, 2, 3, 4, 5, 6, 7].map(i => [i, N(D.RARITY[i])])))}</label><label>iLv ${inp('items.ilvl', '', String(Cc().lv), 'number', 'min="1" max="60"')}</label><label>${T('gm_qty')} ${inp('items.qty', '', '1', 'number', 'min="1" max="999"')}</label><label>+${inp('items.up', '', '0', 'number', 'min="0" max="10"')}</label>${chk('items.drop', T('gm_drop_feet'))}<span class="dim sm" id="gmcount"></span></div>
  <div class="gminfo">${E(T('gm_items_help'))}</div><div class="gmscroll" style="margin-top:.3em"><div class="gmgrid" id="gmgrid"></div></div>`;
};
POST.items = function () { F.itemsFill(); };
F.itemsFill = function () {
  const s = S.items, g = $('gmgrid'); if (!g) return; const q = String(s.q || '').toLowerCase(); const all = GM.entries(); GM._entMap = {}; let n = 0, html = '';
  for (const e of all) {
    GM._entMap[e.key] = e;
    if (s.type !== 'all' && (s.type === 'gem' ? !e.gem : (e.t !== s.type || (s.type === 'mat' && e.gem)))) continue; if (s.slot !== 'all' && e.slot !== s.slot) continue; if (s.rar !== 'all' && (e.t === 'unique' ? e.rar !== +s.rar : (e.t !== 'base' ? false : false))) continue;
    if (q && !(e.id.toLowerCase().includes(q) || e.nameEn.toLowerCase().includes(q) || e.nameTh.includes(q))) continue;
    const col = e.t === 'unique' ? rarCol(e.rar) : e.t === 'base' ? '#4a3a28' : '#3a2d20'; n++;
    html += `<div class="gmc" data-g="give" data-key="${E(e.key)}" data-tip="item" style="border-color:${col}"><canvas width="32" height="32" data-ik="${E(e.ik)}"></canvas>${e.t === 'unique' && e.set ? '<span class="q" style="color:#6fe3b0">&#9672;</span>' : ''}</div>`;
  }
  g.innerHTML = html; const c = $('gmcount'); if (c) c.textContent = n + ' / ' + all.length; lazyAll(g);
};
GM.itemsFill = () => F.itemsFill();

TAB.mons = function () {
  const s = S.mons; const bosses = Object.keys(D.BOSSES);
  const eles = ['all'].concat(D.ELE || []).concat(['poison']);
  return `<div class="gmrow">${inp('mons.q', 'monsFill', T('gm_search'), 'text', 'class="wide"')}${sel('mons.kind', [['all', T('gm_all')], ['enemy', T('gm_enemies')], ['boss', T('gm_bosses')]], 'monsFill')}${sel('mons.ele', eles.map(x => [x, x === 'all' ? T('gm_element') + ': ' + T('gm_all') : x]), 'monsFill')}<span class="dim sm" id="gmcount"></span></div>
  <div class="gmrow"><label>${T('gm_count')} ${inp('mons.n', '', '1', 'number', 'min="1" max="60"')}</label><label>${T('gm_level')} ${inp('mons.lv', '', T('gm_auto'), 'number', 'min="1" max="60"')}</label><label>${T('gm_elite')} ${sel('mons.elite', [['', T('gm_none')], ['random', T('gm_random')]].concat(Object.keys(D.ELITE_MODS || {}).map(k => [k, N(D.ELITE_MODS[k].name)])))}</label><label>${T('gm_diff')} ${sel('mons.diff', (D.DIFFS || []).map((d, i) => [i, N(d)]))}</label><label>${T('gm_where')} ${sel('mons.where', [['player', T('gm_at_player')], ['pick', T('gm_at_cursor')]])}</label></div>
  <div class="gmrow">${btnG('killall', T('gm_kill_all'), '', 'bad')}${btnG('clearen', T('gm_clear_enemies'))}${btnG('clearloot', T('gm_clear_loot'))}${tog('freeze', T('gm_freeze'), GM.cheat.freeze, T('gm_freeze_tip'))}</div>
  <div class="gminfo">${E(T('gm_mons_help'))}</div><div class="gmscroll" style="margin-top:.3em"><div class="gmlist" id="gmmonl"></div></div>`;
};
POST.mons = function () { F.monsFill(); };
F.monsFill = function () {
  const s = S.mons, g = $('gmmonl'); if (!g) return; const q = String(s.q || '').toLowerCase(); let html = '', n = 0, tot = 0;
  const add = (id, d, boss) => {
    tot++; if (s.kind !== 'all' && (boss ? 'boss' : 'enemy') !== s.kind) return; if (s.ele !== 'all' && (d.ele || 'phys') !== s.ele) return;
    const nm = N(d.name), en = (d.name && d.name.en || '').toLowerCase(); if (q && !(id.toLowerCase().includes(q) || en.includes(q) || String(d.name && d.name.th || '').includes(q))) return; n++;
    html += `<div class="gmmon" data-g="mon" data-id="${E(id)}" data-boss="${boss ? 1 : 0}" data-tip="mon" style="${boss ? 'border-color:#8a5a1a' : ''}"><canvas width="40" height="40" data-pk="${E(id)}" data-bk="${boss ? 1 : 0}"></canvas><div class="t"><b style="color:${boss ? '#ffb347' : '#f1e6cf'}">${boss ? '&#9760; ' : ''}${E(nm)}</b><span><i style="color:${eleCol(d.ele)}">&#9679;</i> ${E(d.ele || 'phys')} · HP ${d.hp}${boss ? ' · Lv ' + d.lv[0] + '-' + d.lv[2] : ''}</span></div></div>`;
  };
  for (const id in D.ENEMIES) add(id, D.ENEMIES[id], false); for (const id in D.BOSSES) add(id, D.BOSSES[id], true);
  g.innerHTML = html; const c = $('gmcount'); if (c) c.textContent = n + ' / ' + tot; lazyAll(g);
};
GM.monsFill = () => F.monsFill();

function zoneIds() { const order = (D.ZONE_ORDER || []).filter(i => D.ZONES[i]); const rest = Object.keys(D.ZONES).filter(i => !order.includes(i)); return order.concat(rest); }
GM.zoneIds = zoneIds;
function mapInfoHtml() {
  const m = G.map, Z = D.ZONES[G.zone] || {}; if (!m) return '';
  const ls = (m.portals || []).map(pt => `${pt.to || pt.label || '?'}${pt.hidden ? '(h)' : ''}`).join(', ');
  return `<b>${E(N(Z.name || { en: m.id }))}</b> (${E(String(m.id))}) · ${E(String(m.theme))} · ${m.w}x${m.h} tiles (${m.pw}x${m.ph}px) · seed ${m.seed != null ? m.seed : (Cc().seed)}<br>ents ${G.ents.length} · spawns ${(m.spawns || []).length} · npcs ${(m.npcs || []).length} · chests ${(m.chests || []).length} · portals: ${E(ls || '-')}`;
}
TAB.maps = function () {
  const I = GM.inst || (GM.inst = { diff: 0, boss: '', cls: 'swordsman', challenge: false }); S.inst = I;
  return `<div class="gmrow">${inp('maps.q', 'mapsFill', T('gm_search'), 'text', 'class="wide"')}${sel('maps.kind', [['all', T('gm_all')], ['town', 'town'], ['field', 'field'], ['dungeon', 'dungeon'], ['worldboss', 'worldboss'], ['arena', 'arena']], 'mapsFill')}<span class="dim sm" id="gmcount"></span></div>
  <div class="gmrow"><span class="dim sm">${T('gm_instance')}:</span><label>${T('gm_diff')} ${sel('inst.diff', (D.DIFFS || []).map((d, i) => [i, N(d)]))}</label><label>${T('gm_boss')} ${sel('inst.boss', [['', T('gm_auto')]].concat(Object.keys(D.BOSSES).map(b => [b, N(D.BOSSES[b].name)])))}</label><label>${T('gm_arena_cls')} ${sel('inst.cls', Object.keys(D.CLASSES).map(k => [k, N(D.CLASSES[k].name)]))}</label>${chk('inst.challenge', T('gm_challenge'))}${btnG('reveal', T('gm_reveal'))}</div>
  <div class="gminfo" id="gmmapinfo">${mapInfoHtml()}</div><div class="gmscroll" style="margin-top:.3em"><div class="gmcards" id="gmcards"></div></div>`;
};
POST.maps = function () { F.mapsFill(); };
F.mapsFill = function () {
  const s = S.maps, g = $('gmcards'); if (!g) return; const q = String(s.q || '').toLowerCase(); let html = '', n = 0; const ids = zoneIds();
  for (const id of ids) {
    const Z = D.ZONES[id]; if (s.kind !== 'all' && Z.kind !== s.kind) continue; const en = (Z.name && Z.name.en || '').toLowerCase(); if (q && !(id.toLowerCase().includes(q) || en.includes(q) || String(Z.name && Z.name.th || '').includes(q) || String(Z.theme).includes(q))) continue; n++;
    html += `<div class="gmcard ${G.zone === id ? 'cur' : ''}" data-g="tp" data-id="${E(id)}" data-tip="zone"><canvas width="64" height="48" data-th="${E(String(Z.theme))}" data-kind="${E(String(Z.kind))}"></canvas><div class="nm">${E(N(Z.name))}</div><div class="sub">${E(Z.kind)} · ${Z.lv ? 'Lv ' + Z.lv[0] + '-' + Z.lv[1] : (Z.req ? 'req ' + Z.req : '-')} · ${E(String(Z.theme))}</div></div>`;
  }
  g.innerHTML = html; const c = $('gmcount'); if (c) c.textContent = n + ' / ' + ids.length; lazyAll(g);
};
GM.mapsFill = () => F.mapsFill();

TAB.player = function () {
  const c = Cc(), ch = GM.cheat, p = P();
  const T1 = (k, lbl, tip) => tog(k, lbl, ch[k], tip);
  const mulBtns = (a, cur, vals) => vals.map(v => btnG(a, 'x' + v, `data-v="${v}"`, cur === v ? 'act' : '')).join('');
  return `<div class="gmscroll">
  <h4>${T('gm_cheats')}</h4><div class="gmrow">${T1('god', T('gm_god'), T('gm_god_tip'))}${T1('ohk', T('gm_ohk'), T('gm_ohk_tip'))}${T1('mp', T('gm_inf_mp'))}${T1('cd', T('gm_no_cd'))}${T1('noclip', T('gm_noclip'), T('gm_noclip_tip'))}${T1('invis', T('gm_invis'), T('gm_invis_tip'))}${btnG('heal', T('gm_heal'))}${btnG('fullmp', T('gm_full_mp'))}</div>
  <div class="gmrow"><span class="dim sm">${T('gm_speed')}:</span>${mulBtns('speed', ch.speed, [1, 1.5, 2, 3, 5])}</div>
  <h4>${T('gm_progress')}</h4>
  <div class="gmrow"><span class="dim sm">Lv ${c.lv} · XP ${c.xp} · AP ${c.ap} · SP ${c.sp} · ${T('gm_gold')} ${c.gold} · ${T('gm_para')} ${c.para ? c.para.lv : 0}</span></div>
  ${numRow(T('gm_level'), 'lv', c.lv, 'setlv', 'min="1" max="' + D.MAX_LV + '"')}${numRow('XP', 'xp', c.xp, 'setxp', 'min="0"')}${numRow('AP', 'ap', c.ap, 'setap', 'min="0"')}${numRow('SP', 'sp', c.sp, 'setsp', 'min="0"')}
  <div class="gmrow"><label>${T('gm_gold')} <input type="number" id="gmn_gold" value="1000" style="width:6em"></label>${btnG('setgold', T('gm_set'))}${btnG('addgold', '+/-')}</div>${numRow(T('gm_para'), 'para', c.para ? c.para.lv : 0, 'setpara', 'min="0" max="50"')}
  <h4>${T('gm_attrs')}</h4><div class="gmrow">${['str', 'dex', 'int', 'vit', 'wis', 'luk'].map(k => `<label>${k.toUpperCase()} <input type="number" id="gmn_a_${k}" value="${c.attr[k]}" style="width:4em"></label>`).join('')}${btnG('setattr', T('gm_apply'))}</div>
  <h4>${T('gm_identity')}</h4>
  <div class="gmrow"><label>${T('gm_class')} <select id="gmcls">${Object.keys(D.CLASSES).map(k => `<option value="${k}" ${c.cls === k ? 'selected' : ''}>${E(N(D.CLASSES[k].name))}</option>`).join('')}</select></label>${btnG('setclass', T('gm_apply'), '', '', T('gm_class_tip'))}
  <label>${T('gm_sin')} <select id="gmsin">${Object.keys(D.SINS).map(k => `<option value="${k}" ${c.sin === k ? 'selected' : ''}>${E(N(D.SINS[k].name))}</option>`).join('')}</select></label>${btnG('setsin', T('gm_apply'))}
  <label>${T('gm_awaken')} <select id="gmawk"><option value="">-</option>${Object.keys(D.AWAKENINGS || {}).map(k => `<option value="${k}" ${c.awaken === k ? 'selected' : ''}>${E(N(D.AWAKENINGS[k].name))}</option>`).join('')}</select></label>${btnG('setawk', T('gm_apply'))}</div>
  <h4>${T('gm_unlocks')}</h4><div class="gmrow">${btnG('unlockall', T('gm_unlock_all'), '', 'good', T('gm_unlock_tip'))}</div>
  <div class="gminfo">${p ? `pos ${Math.round(p.x)},${Math.round(p.y)} · HP ${Math.ceil(p.hp)}/${p.maxHp} · MP ${Math.floor(p.mp)}/${p.st.maxMp} · ${c.gm ? 'GM-flagged' : ''}` : ''}</div></div>`;
};
TAB.skills = function () {
  const c = Cc(), s = S.sk; const cls = Object.keys(D.CLASSES);
  return `<div class="gmrow">${inp('sk.q', 'skFill', T('gm_search'), 'text', 'class="wide"')}${sel('sk.cls', [['all', T('gm_all')]].concat(cls.map(k => [k, N(D.CLASSES[k].name)])).concat([['sin', T('gm_sin')], ['other', T('gm_other')]]), 'skFill')}<span class="dim sm" id="gmcount"></span></div>
  <div class="gmrow">${btnG('skall', T('gm_learn_cls'), 'data-op="learn"')}${btnG('skall', T('gm_max_cls'), 'data-op="max"')}${btnG('skall', T('gm_max_every'), 'data-op="every"')}${btnG('skall', T('gm_reset_cls'), 'data-op="reset"', 'bad')}${btnG('clrcd', T('gm_clear_cd'))}</div>
  <div class="gminfo">${E(T('gm_skills_help'))} SP ${c.sp}</div><div class="gmscroll" style="margin-top:.3em" id="gmsklist"></div>`;
};
POST.skills = function () { F.skFill(); };
F.skFill = function () {
  const s = S.sk, g = $('gmsklist'); if (!g) return; const c = Cc(), q = String(s.q || '').toLowerCase(); let html = '', n = 0, tot = 0;
  const ids = Object.keys(D.SKILLS).sort((a, b) => { const A1 = D.SKILLS[a], B1 = D.SKILLS[b]; return String(A1.cls || A1.sin || 'zz').localeCompare(String(B1.cls || B1.sin || 'zz')) || (A1.lv || 0) - (B1.lv || 0); });
  for (const id of ids) {
    const d = D.SKILLS[id]; tot++; const grp = d.cls || (d.sin ? 'sin' : 'other'); if (s.cls !== 'all' && grp !== s.cls) continue; const en = (d.name && d.name.en || '').toLowerCase(); if (q && !(id.includes(q) || en.includes(q) || String(d.name && d.name.th || '').includes(q))) continue; n++;
    const lv = (c.skillLv || {})[id] || 0, mx = d.max || 5, ik = SB.Icons && SB.Icons.has && SB.Icons.has('sk_' + id) ? 'sk_' + id : 'skill:' + id;
    html += `<div class="gmsk ${lv ? '' : 'off'}" data-tip="skill" data-id="${E(id)}"><canvas width="32" height="32" data-ik="${E(ik)}"></canvas><div class="t"><b>${E(N(d.name))}</b> <span>${E(d.cls || d.sin || '')} · req ${d.lv} · MP ${d.mp} · CD ${d.cd}s${d.ele ? ' · ' + d.ele : ''}</span><br><span style="color:${lv ? '#9fdc9f' : '#9c8f7a'}">Lv ${lv}/${mx}</span></div>${btnG('sk', lv ? '+' : T('gm_learn'), `data-id="${E(id)}" data-op="${lv ? 'up' : 'learn'}"`)}${btnG('sk', 'MAX', `data-id="${E(id)}" data-op="max"`)}${btnG('sk', '&#10005;', `data-id="${E(id)}" data-op="reset"`)}${btnG('sk', T('gm_cast_btn'), `data-id="${E(id)}" data-op="cast"`, '', T('gm_cast_tip'))}<select data-ga="skhb" data-id="${E(id)}" style="width:3.6em"><option value="">[#]</option>${[...Array(10).keys()].map(i => `<option value="${i}">${i + 1}</option>`).join('')}</select></div>`;
  }
  g.innerHTML = html; const cc = $('gmcount'); if (cc) cc.textContent = n + ' / ' + tot; lazyAll(g);
};
F.skFill = F.skFill;
A.skhb = A.skhb;

TAB.world = function () {
  const ch = GM.cheat, mats = Object.keys(D.MATS || {}).filter(k => k.indexOf('gem_') !== 0); const b = G.boss;
  const mulB = (a, cur) => [1, 5, 20].map(v => btnG(a, 'x' + v, `data-v="${v}"`, cur === v ? 'act' : '')).join('');
  return `<div class="gmscroll"><h4>${T('gm_time')}</h4><div class="gmrow">${[0.1, 0.25, 0.5, 1, 2, 3, 5].map(v => btnG('timesc', 'x' + v, `data-v="${v}"`, GM.timeScale === v ? 'act' : '')).join('')}${tog('worldPause', T('gm_halt'), GM.worldPause, T('gm_halt_tip'))}${tog('hud', T('gm_hide_hud'), $('hud') && $('hud').style.visibility === 'hidden')}</div>
  <h4>${T('gm_rates')}</h4><div class="gmrow"><span class="dim sm">${T('gm_drop_rate')}:</span>${mulB('dropm', ch.drop)}<span class="dim sm">${T('gm_xp_rate')}:</span>${mulB('xpm', ch.xp)}</div>
  <h4>${T('gm_loot')}</h4><div class="gmrow"><label>${T('gm_rarity')} ${sel('lootr', [1, 2, 3, 4, 5, 6, 7].map(i => [i, N(D.RARITY[i])]))}</label><label>${T('gm_count')} ${inp('lootn', '', '5', 'number', 'min="1" max="50"')}</label>${btnG('lootr', T('gm_spawn_loot'))}${btnG('clearloot', T('gm_clear_loot'))}</div>
  <div class="gmrow"><label>${T('gm_mat')} ${sel('mat', mats.map(k => [k, N(D.MATS[k])]))}</label><label>${T('gm_qty')} ${inp('matn', '', '50', 'number', 'min="1" max="999"')}</label>${btnG('givemat', T('gm_give'))}${btnG('allmats', T('gm_all_mats'))}</div>
  <h4>${T('gm_monsters')}</h4><div class="gmrow">${btnG('respawn', T('gm_respawn'))}${btnG('killall', T('gm_kill_all'), '', 'bad')}${btnG('clearen', T('gm_clear_enemies'))}${tog('freeze', T('gm_freeze'), ch.freeze)}</div>
  <h4>${T('gm_boss')} <span class="dim sm">${b && !b.dead ? E(String(b.bid)) + ' ' + Math.round(b.hp / b.maxHp * 100) + '%' : '(' + T('gm_none') + ')'}</span></h4><div class="gmrow"><label>HP% ${sel('bosshp', [100, 90, 75, 66, 50, 33, 20, 10, 1].map(v => [v, v + '%']))}</label>${btnG('bosshp', T('gm_set_hp'))}${btnG('killboss', T('gm_kill_boss'), '', 'bad')}</div>
  <h4>${T('gm_quests')}</h4><div class="gmrow">${btnG('qcomplete', T('gm_q_complete'))}${btnG('qclaim', T('gm_q_claim'))}${btnG('qall', T('gm_q_all'))}${btnG('qreset', T('gm_q_reset'), '', 'bad')}</div>
  <h4>${T('gm_atmos')}</h4><div class="gminfo">${E(T('gm_no_weather'))}</div></div>`;
};
TAB.view = function () {
  const V = GM.view; const names = { ents: 'gm_v_ents', hp: 'gm_v_hp', hitbox: 'gm_v_hitbox', vel: 'gm_v_vel', tele: 'gm_v_tele', proj: 'gm_v_proj', loot: 'gm_v_loot', spawns: 'gm_v_spawns', portals: 'gm_v_portals', npcs: 'gm_v_npcs', grid: 'gm_v_grid', lines: 'gm_v_lines', hazard: 'gm_v_hazard', cursor: 'gm_v_cursor', panel: 'gm_v_panel' };
  return `<div class="gmscroll"><div class="gmrow">${tog('view', T('gm_view_master'), V.master)}<button class="b sm" data-g="collapse">${T('gm_collapse_menu')}</button></div><div class="gminfo">${E(T('gm_view_help'))}</div>
  <h4>${T('gm_layers')}</h4><div class="gmrow">${Object.keys(names).map(k => `<span class="gmtog ${V[k] ? 'on' : ''}" data-g="vtog" data-k="${k}">${E(T(names[k]))}</span>`).join('')}</div>
  <div class="gminfo" style="margin-top:.5em">${mapInfoHtml()}</div></div>`;
};
TAB.save = function () {
  return `<div class="gmscroll"><h4>${T('gm_charjson')}</h4><textarea id="gmsave" style="width:100%" placeholder="{...}"></textarea>
  <div class="gmrow">${btnG('export', T('gm_export'))}${btnG('copy', T('gm_copy'))}${btnG('import', T('gm_import'), '', '', T('gm_import_tip'))}${btnG('persist', T('gm_persist'))}${btnG('shot', T('gm_screenshot'))}${btnG('wipe', T('gm_wipe'), '', 'bad')}</div>
  <h4>${T('gm_selfcheck')}</h4><div class="gmrow">${btnG('check', T('gm_run_check'))}</div><div id="gmchk" style="max-height:11em;overflow:auto">${renderChk()}</div>
  <h4>${T('gm_errors')} (${GM.errs.length})</h4><div class="gmrow">${btnG('errclear', T('gm_clear'))}${btnG('errcopy', T('gm_copy'))}${btnG('errtest', T('gm_err_test'))}</div>
  <div id="gmerrs" style="max-height:14em;overflow:auto">${GM.errs.slice().reverse().map(x => `<div class="gmerr e">${new Date(x.t).toLocaleTimeString()} [${x.kind}] ${E(x.msg)} ${E(x.src)}</div>`).join('') || `<div class="dim sm">${T('gm_no_errors')}</div>`}</div></div>`;
};
setInterval(() => { if (GM.errDirty) { GM.errDirty = false; if (GM.open && menu) { renderTabs(); if (GM.tab === 'save') GM.refreshTab(); } } }, 500);
GM.S = S; GM.TAB = TAB; GM.TABS = TABS;
})();
