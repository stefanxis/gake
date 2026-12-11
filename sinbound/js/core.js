/* SINBOUND core: namespace, utils, RNG, settings, storage, input */
(function () {
'use strict';
const SB = window.SB = window.SB || {};
SB.DATA = SB.DATA || {};
const U = SB.U = {
  clamp: (v, a, b) => v < a ? a : v > b ? b : v,
  lerp: (a, b, t) => a + (b - a) * t,
  dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
  ang: (a, b) => Math.atan2(b.y - a.y, b.x - a.x),
  angDiff: (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; },
  fmt: n => { n = Math.round(n); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : String(n); },
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  clone: o => JSON.parse(JSON.stringify(o)),
  pad: (n, l) => String(n).padStart(l || 2, '0'),
  today: () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); },
  weekKey: () => Math.floor((Date.now() / 86400000 + 4) / 7),
  monthKey: () => { const d = new Date(); return d.getFullYear() * 100 + d.getMonth() + 1; }
};

/* ---------- seeded RNG (state saved with the character) ---------- */
SB.makeRng = function (seed) {
  const st = { s: (seed >>> 0) || 1 };
  const f = function () {
    st.s = (st.s + 0x6D2B79F5) >>> 0;
    let t = st.s; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  f.st = st;
  return f;
};
SB.rng = SB.makeRng(Date.now() ^ 0x5bd1e995);
const R = SB.R = {
  f: () => SB.rng(),
  i: (a, b) => a + Math.floor(SB.rng() * (b - a + 1)),
  r: (a, b) => a + SB.rng() * (b - a),
  pick: arr => arr[Math.floor(SB.rng() * arr.length)],
  chance: p => SB.rng() < p,
  wpick: (arr, wf) => {
    let tot = 0; for (const x of arr) tot += wf(x);
    let r = SB.rng() * tot;
    for (const x of arr) { r -= wf(x); if (r <= 0) return x; }
    return arr[arr.length - 1];
  }
};
// non-seeded randomness for cosmetics / combat variance
SB.rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- safe localStorage ---------- */
const memLS = {};
SB.ls = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? (k in memLS ? JSON.parse(memLS[k]) : d) : JSON.parse(v); } catch (e) { return k in memLS ? JSON.parse(memLS[k]) : d; } },
  set(k, v) { const s = JSON.stringify(v); memLS[k] = s; try { localStorage.setItem(k, s); } catch (e) { } }
};

/* ---------- settings ---------- */
SB.DEFAULT_KEYS = {
  up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', attack: 'Space', dodge: 'ShiftLeft', interact: 'KeyE',
  inv: 'KeyI', char: 'KeyC', skills: 'KeyK', quest: 'KeyQ', codex: 'KeyX', ach: 'KeyJ', menu: 'Escape', map: 'KeyM',
  town: 'KeyT', lock: 'Tab', merc: 'KeyB', h0: 'Digit1', h1: 'Digit2', h2: 'Digit3', h3: 'Digit4', h4: 'Digit5',
  h5: 'Digit6', h6: 'Digit7', h7: 'Digit8', h8: 'Digit9', h9: 'Digit0'
};
SB.settings = Object.assign({
  lang: 'th', shake: false, zoom: 0, setv: 3, flash: true, particles: true, dmgNums: true, hitstop: false, uiScale: 1, contrast: false,
  cb: 'none', touch: false, lootMin: 1, aimAssist: true, fps: false, quality: 'high', mini: true, diffAssist: 1, keys: {}
}, SB.ls.get('sb_settings', {}));
if ((SB.settings.setv || 0) < 3) { SB.settings.setv = 3; SB.settings.shake = false; SB.settings.hitstop = false; SB.settings.zoom = SB.settings.zoom || 0; } // v3: screen shake off by default
SB.settings.keys = Object.assign({}, SB.DEFAULT_KEYS, SB.settings.keys || {});
SB.saveSettings = () => SB.ls.set('sb_settings', SB.settings);
SB.key = a => SB.settings.keys[a];

/* ---------- i18n ---------- */
SB.STR = SB.STR || {};
SB.t = function (k, v) {
  const e = SB.STR[k];
  let s = e ? (e[SB.settings.lang === 'en' ? 0 : 1] || e[0]) : k;
  if (v) for (const x in v) s = s.split('{' + x + '}').join(v[x]);
  return s;
};
SB.n = o => o == null ? '' : (typeof o === 'string' ? o : (o[SB.settings.lang] || o.en || ''));

/* ---------- storage: IndexedDB with memory fallback ---------- */
SB.Save = (function () {
  let db = null, mem = {}, useMem = false;
  const api = {
    get persistent() { return !useMem; },
    init() {
      return new Promise(res => {
        let done = false; const fin = () => { if (!done) { done = true; res(); } };
        try {
          const rq = indexedDB.open('sinbound', 1);
          rq.onupgradeneeded = () => { rq.result.createObjectStore('chars', { keyPath: 'id' }); };
          rq.onsuccess = () => { db = rq.result; fin(); };
          rq.onerror = () => { useMem = true; fin(); };
          rq.onblocked = () => { useMem = true; fin(); };
          setTimeout(() => { if (!db) { useMem = true; } fin(); }, 1500);
        } catch (e) { useMem = true; fin(); }
      });
    },
    _all() {
      if (useMem) return Promise.resolve(Object.values(mem).map(x => JSON.parse(x)));
      return new Promise(res => {
        try {
          const rq = db.transaction('chars', 'readonly').objectStore('chars').getAll();
          rq.onsuccess = () => res(rq.result || []); rq.onerror = () => res([]);
        } catch (e) { res([]); }
      });
    },
    _put(rec) {
      if (useMem) { mem[rec.id] = JSON.stringify(rec); return Promise.resolve(); }
      return new Promise(res => {
        try {
          const tx = db.transaction('chars', 'readwrite'); tx.objectStore('chars').put(rec);
          tx.oncomplete = () => res(); tx.onerror = () => res(); tx.onabort = () => res();
        } catch (e) { res(); }
      });
    },
    _del(id) {
      if (useMem) { delete mem[id]; return Promise.resolve(); }
      return new Promise(res => {
        try { const tx = db.transaction('chars', 'readwrite'); tx.objectStore('chars').delete(id); tx.oncomplete = () => res(); tx.onerror = () => res(); } catch (e) { res(); }
      });
    },
    async list() {
      const all = await this._all();
      const out = [];
      for (const r of all) {
        if (String(r.id).startsWith('bak:')) continue;
        let c = r;
        if (!SB.validateChar(c)) { const b = all.find(x => x.id === 'bak:' + r.id); if (b && SB.validateChar(b.data)) c = b.data; else continue; }
        out.push(c);
      }
      return out.sort((a, b) => (b.saved || 0) - (a.saved || 0));
    },
    async put(c) {
      c.saved = Date.now(); c.v = SB.SAVE_VERSION;
      const prev = (await this._all()).find(x => x.id === c.id);
      if (prev && SB.validateChar(prev)) await this._put({ id: 'bak:' + c.id, data: prev });
      await this._put(JSON.parse(JSON.stringify(c)));
    },
    async del(id) { await this._del(id); await this._del('bak:' + id); }
  };
  return api;
})();
SB.SAVE_VERSION = 1;
SB.validateChar = function (c) {
  return !!(c && typeof c === 'object' && c.id && typeof c.name === 'string' && c.cls && SB.DATA.CLASSES && SB.DATA.CLASSES[c.cls] &&
    c.sin && SB.DATA.SINS[c.sin] && typeof c.lv === 'number' && c.attr && Array.isArray(c.inv) && c.equip && typeof c.equip === 'object');
};
SB.migrate = function (c) { // future versions convert here
  c.v = c.v || 1;
  c.stash = c.stash || []; c.buffs = c.buffs || []; c.skillLv = c.skillLv || {}; c.passives = c.passives || {};
  c.q = c.q || { active: {}, done: {} }; c.stats = c.stats || {}; c.codex = c.codex || { mon: {}, boss: {}, item: {}, zone: {} };
  c.ach = c.ach || {}; c.presets = c.presets || []; c.mastery = c.mastery || {}; c.pity = c.pity || { boss: 0, leg: 0 };
  c.guild = c.guild || { xp: 0, perks: {} }; c.rewards = c.rewards || {}; c.unlock = c.unlock || { plains: 1, ruins: 1, diff: { dungeon: 0, world: 0 } };
  c.hotbar = c.hotbar || new Array(10).fill(null); c.para = c.para || { lv: 0, xp: 0, pts: {} }; c.tut = c.tut || 0;
  return c;
};

/* ---------- input ---------- */
const I = SB.input = { pad: {}, padP: {}, padPrev: {}, touch: { mx: 0, my: 0, btn: {}, on: false }, down: {}, pressed: {}, mouse: { x: 0, y: 0, l: false, r: false, lp: false, rp: false }, blocked: false, _rebind: null };
SB.keyDown = a => !!I.pad[a] || !!I.down[SB.key(a)] || (a === 'up' && I.down.ArrowUp) || (a === 'down' && I.down.ArrowDown) || (a === 'left' && I.down.ArrowLeft) || (a === 'right' && I.down.ArrowRight);
SB.keyPressed = a => !!I.padP[a] || !!I.pressed[SB.key(a)];
SB.endFrameInput = () => { I.pressed = {}; I.padP = {}; I.mouse.lp = false; I.mouse.rp = false; };
SB.initInput = function (canvas) {
  window.addEventListener('keydown', e => {
    if (I._rebind) { e.preventDefault(); const cb = I._rebind; I._rebind = null; cb(e.code); return; }
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!I.down[e.code]) I.pressed[e.code] = true;
    I.down[e.code] = true;
  });
  window.addEventListener('keyup', e => { I.down[e.code] = false; });
  window.addEventListener('blur', () => { I.down = {}; I.mouse.l = false; I.mouse.r = false; });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => {
    e.preventDefault();
    if (e.button === 0) { I.mouse.l = true; I.mouse.lp = true; } else if (e.button === 2) { I.mouse.r = true; I.mouse.rp = true; }
  });
  window.addEventListener('mouseup', e => { if (e.button === 0) I.mouse.l = false; else if (e.button === 2) I.mouse.r = false; });
  const mm = e => {
    const r = canvas.getBoundingClientRect();
    I.mouse.x = (e.clientX - r.left) / r.width * canvas.width; I.mouse.y = (e.clientY - r.top) / r.height * canvas.height;
  };
  canvas.addEventListener('mousemove', mm); canvas.addEventListener('mousedown', mm);
};

/* ---------- gamepad + touch (both feed I.pad / I.padP, so the game logic is unchanged) ---------- */
const PADMAP = SB.PADMAP = { attack: [0, 7], dodge: [1], interact: [2], inv: [3], h0: [4], h1: [5], h2: [14], h3: [15], h4: [10], h5: [11], h8: [12], h9: [13], menu: [9], map: [8] }; // layout documented in kbnav.js (LT held: LB/RB = slots 7/8)
SB.padAim = null; SB.padConnected = false;
SB.pollPad = function () {
  let g = null; try { const gp = navigator.getGamepads ? navigator.getGamepads() : []; for (const x of gp) if (x && x.connected) { g = x; break; } } catch (e) { }
  SB.padConnected = !!g; const t = I.touch, now = {}; let ax = 0, ay = 0, rx = 0, ry = 0;
  if (g) { ax = g.axes[0] || 0; ay = g.axes[1] || 0; rx = g.axes[2] || 0; ry = g.axes[3] || 0; for (const a in PADMAP) for (const b of PADMAP[a]) { const bt = g.buttons[b]; if (bt && (bt.pressed || bt.value > 0.5)) now[a] = true; } }
  if (t.on && (t.mx || t.my)) { ax = t.mx; ay = t.my; }
  for (const a in t.btn) if (t.btn[a]) now[a] = true;
  const dz = 0.3; if (ax < -dz) now.left = true; if (ax > dz) now.right = true; if (ay < -dz) now.up = true; if (ay > dz) now.down = true;
  for (const a in now) if (!I.padPrev[a]) I.padP[a] = true; I.pad = now; I.padPrev = now;
  const hasR = Math.hypot(rx, ry) > 0.35, hasL = Math.hypot(ax, ay) > 0.35;
  if (hasR) SB.padAim = { x: rx, y: ry }; else if (hasL && (g || t.on)) SB.padAim = { x: ax, y: ay };
  if ((g || t.on) && SB.padAim && SB.G && SB.G.p) { const G = SB.G; I.mouse.x = G.p.x - G.cam.x + SB.padAim.x * 70; I.mouse.y = G.p.y - G.cam.y + SB.padAim.y * 70; }
};
SB.keyLabel = code => { if (!code) return '-'; return code.replace('Key', '').replace('Digit', '').replace('Arrow', '↑').replace('ShiftLeft', 'Shift').replace('Escape', 'Esc').replace('Space', 'Spc'); };
})();
