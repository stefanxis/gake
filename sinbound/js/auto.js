/* SINBOUND auto: TARGET LOCK + AUTO-BATTLE (owned by the AUTO agent).
   Everything here goes through the normal input path: a wrapper around SB.pollPad() runs once per frame BEFORE the game update,
   builds a synthetic input state (I.pad / I.padP / I.mouse) and the unchanged player code (cast times, MP, cooldowns, stagger,
   iframes, potion cooldowns...) does the rest.  Hooks (all wrappers, no source edits): SB.pollPad, SB.UI.frame, SB.endFrameInput,
   SB.FX.drawSkill (reticle layers).  API: SB.Auto = { on(), toggle(), setOn(b), lock(ent), unlock(), target(), settings, state() }. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, U = SB.U, TS = SB.TS || 16, G = SB.G, C = SB.Combat;
const Auto = SB.Auto = {};
/* BUILD agent hooks (both null = original behaviour): Auto.overlay() -> {ult,hpPot,mpPot,mpReserve,kite} | null ; Auto.rotationHook(id, def, score, ctx) -> new score (<=0 vetoes) | null */
Auto.overlay = null; Auto.rotationHook = null;
const OV = () => { try { return Auto.overlay ? Auto.overlay() : null; } catch (e) { return null; } };
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const $ = id => document.getElementById(id);

/* ================================================================= strings */
const S_ = (k, en, th) => { SB.STR[k] = [en, th]; };
S_('au_auto', 'AUTO', 'ออโต้'); S_('au_title', 'Auto-battle', 'ต่อสู้อัตโนมัติ');
S_('au_on', 'Auto-battle ON', 'เปิดต่อสู้อัตโนมัติ'); S_('au_off', 'Auto-battle OFF', 'ปิดต่อสู้อัตโนมัติ');
S_('au_town', 'Auto-battle is disabled in town', 'ใช้ต่อสู้อัตโนมัติในเมืองไม่ได้');
S_('au_dead', 'Auto-battle stopped (defeated)', 'หยุดต่อสู้อัตโนมัติ (พ่ายแพ้)');
S_('au_mpause', 'Manual control: auto resumes in a moment', 'ควบคุมเอง: ออโต้จะกลับมาทำงานเอง');
S_('au_mcancel', 'Auto-battle cancelled by manual input', 'ยกเลิกออโต้เพราะควบคุมเอง');
S_('au_bossdoor', 'Boss door ahead: press {key} again to go in', 'ประตูบอสอยู่ข้างหน้า: กด {key} อีกครั้งเพื่อเข้า');
S_('au_far', 'Target is too far to lock', 'เป้าหมายไกลเกินจะล็อก');
S_('au_locked', 'Locked: {n}', 'ล็อกเป้า: {n}');
S_('au_unlocked', 'Lock cleared', 'ยกเลิกการล็อก');
S_('au_lockbtn', 'Target lock (click an enemy / Tab / Shift+Tab, {k} clears)', 'ล็อกเป้า (คลิกศัตรู / Tab / Shift+Tab, {k} ยกเลิก)');
S_('au_btn', 'Auto-battle [{k}] · right-click or gear for settings', 'ต่อสู้อัตโนมัติ [{k}] · คลิกขวาหรือเฟืองเพื่อตั้งค่า');
S_('au_gear', 'Auto-battle settings', 'ตั้งค่าต่อสู้อัตโนมัติ');
S_('au_s_fight', 'fighting', 'สู้'); S_('au_s_chase', 'chasing', 'ไล่ล่า'); S_('au_s_loot', 'looting', 'เก็บของ'); S_('au_s_move', 'moving', 'เดิน');
S_('au_s_idle', 'idle', 'ว่าง'); S_('au_s_dodge', 'dodging', 'หลบ'); S_('au_s_pause', 'paused', 'พัก'); S_('au_s_door', 'to door', 'ไปประตู');
S_('au_s_wait', 'boss door', 'หน้าประตูบอส'); S_('au_s_town', 'town', 'ในเมือง'); S_('au_s_flee', 'retreat', 'ถอย'); S_('au_s_kite', 'kiting', 'ถอยยิง');
S_('au_mode', 'Mode', 'โหมด'); S_('au_m_aggr', 'Aggressive (hunt)', 'บุก (ล่า)'); S_('au_m_def', 'Defensive (hold spot)', 'ตั้งรับ (ยึดจุด)');
S_('au_acq', 'Acquire radius', 'รัศมีหาเป้าหมาย'); S_('au_skills', 'Use skills', 'ใช้สกิล');
S_('au_ult', 'Ultimates', 'สกิลอัลติเมท'); S_('au_u_boss', 'Boss / elite / packs only', 'เฉพาะบอส/อีลีท/ฝูง'); S_('au_u_always', 'Whenever ready', 'ใช้ทันทีที่พร้อม'); S_('au_u_never', 'Never', 'ไม่ใช้');
S_('au_hp', 'Drink HP potion below', 'ดื่มยา HP เมื่อต่ำกว่า'); S_('au_mp', 'Drink MP potion below', 'ดื่มยา MP เมื่อต่ำกว่า'); S_('au_res', 'MP reserve for skills', 'กัน MP ไว้ไม่ให้สกิลใช้');
S_('au_dodge', 'Dodge telegraphs & shots', 'หลบวงอันตรายและกระสุน'); S_('au_loot', 'Pick up loot / chests', 'เก็บของ / เปิดหีบ'); S_('au_roam', 'Hunt monsters when idle', 'ออกล่าเมื่อไม่มีเป้า');
S_('au_adv', 'Auto-advance dungeon rooms', 'ไปห้องถัดไปในดันเจี้ยนเอง'); S_('au_boss', 'Stop at the boss door', 'หยุดหน้าประตูบอส');
S_('au_man', 'Manual input', 'เมื่อกดควบคุมเอง'); S_('au_man_p', 'Pause 1.5s then resume', 'พัก 1.5 วิ แล้วทำต่อ'); S_('au_man_c', 'Cancel auto-battle', 'ยกเลิกออโต้');
S_('au_lockr', 'Lock breaks beyond', 'ล็อกหลุดเมื่อไกลกว่า'); S_('au_lockn', 'Lock next target after a kill (auto)', 'ล็อกเป้าถัดไปหลังฆ่า (ออโต้)'); S_('au_recall', 'Return scroll at low HP without potions', 'ใช้ม้วนกลับเมืองเมื่อ HP ต่ำและไม่มียา');
S_('au_reset', 'Reset', 'คืนค่าเริ่มต้น'); S_('au_keys', 'Keys: {a} auto · Tab/{p} next/prev target · {u} clear lock', 'ปุ่ม: {a} ออโต้ · Tab/{p} เป้าถัดไป/ก่อนหน้า · {u} ยกเลิกล็อก');
S_('au_px', 'px', 'px');
S_('k_auto', 'Auto-battle', 'ต่อสู้อัตโนมัติ'); S_('k_lock', 'Lock target (next)', 'ล็อกเป้า (ถัดไป)'); S_('k_lockprev', 'Lock target (previous)', 'ล็อกเป้า (ก่อนหน้า)'); S_('k_unlock', 'Clear target lock', 'ยกเลิกล็อกเป้า');
S_('au_lv', 'Lv', 'เลเวล');

/* ================================================================= settings + keys */
const DEF = { mode: 'aggr', acquire: 200, skills: true, ult: 'boss', hpPot: 45, mpPot: 20, mpReserve: 20, dodge: true, loot: true, roam: true, advance: true, bossStop: true, manual: 'pause', lockRange: 320, lockNext: true, recall: true };
const RNG = { acquire: [80, 420], hpPot: [0, 90], mpPot: [0, 80], mpReserve: [0, 70], lockRange: [120, 700] };
function sanitize(o) {
  const s = Object.assign({}, DEF, (o && typeof o === 'object') ? o : {});
  for (const k in DEF) { if (typeof s[k] !== typeof DEF[k]) s[k] = DEF[k]; }
  for (const k in RNG) s[k] = U.clamp(+s[k] || DEF[k], RNG[k][0], RNG[k][1]);
  if (!['aggr', 'def'].includes(s.mode)) s.mode = 'aggr'; if (!['boss', 'always', 'never'].includes(s.ult)) s.ult = 'boss'; if (!['pause', 'cancel'].includes(s.manual)) s.manual = 'pause';
  return s;
}
SB.settings.auto = sanitize(SB.settings.auto);
const AS = () => SB.settings.auto;
Auto.settings = SB.settings.auto;
const NEWKEYS = { auto: 'KeyF', unlock: 'KeyG', lockprev: 'KeyR' };
for (const k in NEWKEYS) { SB.DEFAULT_KEYS[k] = NEWKEYS[k]; if (!SB.settings.keys[k]) SB.settings.keys[k] = NEWKEYS[k]; }
const save = () => { Auto.settings = SB.settings.auto; SB.saveSettings(); };

/* ================================================================= state */
let on = false;                // user switch
let lock = null, lockMap = null;        // hard (user) target lock
let autoTgt = null;            // soft target picked by auto-battle
let pausedUntil = -1, anchor = null, lastGT = 0, mode = 'idle', modeT = 0;
let brain = { castUntil: 0, castPress: -9, pend: null, avoidT: 0, stuckT: 0, stuckPos: null, stuckN: [], jig: null, jigT: 0, lootBL: new Map(), tgtBL: new Map(), fleeing: false };
let navS = { path: null, idx: 0, gx: 0, gy: 0, t: -9, force: false, failT: -9 };
let realM = { x: -1, y: -1, inside: false }, hover = null, mouseTouched = false, bossWait = null;
const Z = () => D.ZONES[G.zone] || {};
const safeZone = () => { const z = Z(); return !!(G.map && (G.map.id === 'town' || z.kind === 'town' || z.safe)); };
const playing = () => G.state === 'play' && G.p && G.map && G.c;
const isFoe = e => !!e && !e.dead && e.team === 1 && !e.nohit && (e.kind === 'enemy' || e.kind === 'boss' || e.kind === 'bot');
const lockable = e => isFoe(e) || (!!e && e.kind === 'dummy' && !e.dead);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const toast = (m, c) => SB.UI && SB.UI.toast(m, c);

/* ================================================================= target lock */
function entName(e) {
  if (e.kind === 'boss') { const b = D.BOSSES[e.bid]; return b ? N(b.name) : 'Boss'; }
  if (e.kind === 'enemy') return N(e.def.name);
  if (e.kind === 'bot') return T('arena');
  if (e.kind === 'dummy') return T('dummy');
  return '?';
}
function lockValid() {
  if (!lock) return false;
  if (lockMap !== G.map || lock.dead || !lockable(lock) || G.ents.indexOf(lock) < 0) return false;
  if (dist(lock, G.p) > AS().lockRange) return false;
  return true;
}
Auto.lock = function (e, quiet) {
  if (!playing() || !lockable(e) || G.ents.indexOf(e) < 0) return false;
  if (dist(e, G.p) > AS().lockRange) { if (!quiet) toast(T('au_far'), '#f88'); return false; }
  if (lock !== e) { lock = e; lockMap = G.map; if (!quiet) { SB.FX && 0; } uiDirty = true; }
  return true;
};
Auto.unlock = function (quiet) { if (lock && !quiet) toast(T('au_unlocked'), '#aaa'); lock = null; lockMap = null; uiDirty = true; };
Auto.target = function () { return lockValid() ? lock : null; };
Auto.on = () => on;
Auto.state = () => ({ on, mode, paused: G.time < pausedUntil, lock: lockValid() ? lock : null, target: autoTgt, bossWait: !!bossWait });
let uiDirty = true;

function visibleFoes() { // enemies in view, nearest first
  const p = G.p, out = [], cx = G.cam.x, cy = G.cam.y;
  for (const e of G.ents) { if (!isFoe(e)) continue; if (e.x < cx - 10 || e.x > cx + G.W + 10 || e.y < cy - 10 || e.y > cy + G.H + 10) continue; if (dist(e, p) > AS().lockRange) continue; out.push(e); }
  return out.sort((a, b) => dist(a, p) - dist(b, p));
}
function cycleLock(dir) {
  const list = visibleFoes(); if (!list.length) return;
  let i = lockValid() ? list.indexOf(lock) : -1; i = i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length;
  Auto.lock(list[i]);
}
function hitTest(wx, wy) { // click -> enemy (generous padding)
  let best = null, bd = 1e9;
  for (const e of G.ents) {
    if (!lockable(e)) continue;
    const cy = e.y - e.r * 0.7, rr = e.r * 1.5 + 7; const d = Math.hypot(e.x - wx, cy - wy), d2 = Math.hypot(e.x - wx, e.y - wy);
    const m = Math.min(d, d2); if (m <= rr) { const s = m - (e.kind === 'boss' ? 6 : 0); if (s < bd) { bd = s; best = e; } }
  }
  return best;
}
const cvEl = document.getElementById('cv');
const worldOf = (clientX, clientY) => { const r = cvEl.getBoundingClientRect(); return { x: (clientX - r.left) / r.width * cvEl.width + G.cam.x, y: (clientY - r.top) / r.height * cvEl.height + G.cam.y }; };
cvEl.addEventListener('mousemove', e => { const r = cvEl.getBoundingClientRect(); realM.x = (e.clientX - r.left) / r.width * cvEl.width; realM.y = (e.clientY - r.top) / r.height * cvEl.height; realM.inside = true; });
cvEl.addEventListener('mouseleave', () => { realM.inside = false; });
cvEl.addEventListener('mousedown', e => {
  if (e.button !== 0 || !playing() || (SB.UI && SB.UI.modal)) return;
  const w = worldOf(e.clientX, e.clientY), t = hitTest(w.x, w.y);
  if (t) { if (Auto.lock(t)) { /* attack proceeds through the normal mouse path */ } }
});

/* ================================================================= helpers: tiles, LOS, paths */
function freeAt(x, y, r) { r = r == null ? 4 : r; const m = G.map; const f = (a, b) => { const t = SB.tileAt(m, a, b); return t !== 1 && t !== 3 && t !== 2; }; return f(x - r, y - r) && f(x + r, y - r) && f(x - r, y + r) && f(x + r, y + r); }
function portalList() { // walk-in gates the auto-battle must never touch (edge / instance gates); `rad` = keep-out radius
  const out = [], m = G.map, p = G.p;
  for (const pt of (m.portals || []).concat(m.gates || [])) {
    if (pt.hidden) continue; const rad = (pt.kind === 'edge' || pt.kind === 'inst') ? (pt.r || 15) + 9 : 15;
    if (p && Math.hypot(pt.x - p.x, pt.y - p.y) < rad - 2 && !pt._escapeOk) { out.push({ x: pt.x, y: pt.y, rad, inside: true }); continue; }
    out.push({ x: pt.x, y: pt.y, rad });
  }
  return out;
}
function nearPortal(x, y, rad) { for (const pt of portalList()) if (Math.hypot(pt.x - x, pt.y - y) < Math.max(rad || 0, pt.rad)) return true; return false; }
function segClear(x1, y1, x2, y2, r) {
  const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(d / 3)); r = r || 3.8;
  const pl = portalList();
  for (let i = 1; i <= n; i++) { const x = x1 + (x2 - x1) * i / n, y = y1 + (y2 - y1) * i / n; if (!freeAt(x, y, r)) return false; for (const pt of pl) if (!pt.inside && Math.hypot(pt.x - x, pt.y - y) < pt.rad) return false; }
  return true;
}
function losShot(x1, y1, x2, y2) { // projectile line of sight: only walls matter
  const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(d / 4)); for (let i = 1; i < n; i++) { if (SB.solidAt(G.map, x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n)) return false; } return true;
}
/* A* on the tile grid; 8-neighbours without corner cutting; hazards (2), walls (1,3), closed/open door tiles and portal surroundings are blocked */
let pfCache = { n: 0, g: null, par: null, st: null, stamp: 0 };
function findPath(sx, sy, gx, gy, allowDoor) {
  const m = G.map, w = m.w, h = m.h, n = w * h;
  if (pfCache.n !== n) pfCache = { n, g: new Float32Array(n), par: new Int32Array(n), st: new Uint32Array(n), stamp: 0 };
  const pf = pfCache; pf.stamp++; const stamp = pf.stamp, g = pf.g, par = pf.par, st = pf.st;
  const blockedPortal = new Set(); for (const pt of portalList()) { const cx = Math.floor(pt.x / TS), cy = Math.floor(pt.y / TS); for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const tx = cx + dx, ty = cy + dy; if (!pt.inside && Math.hypot((tx + 0.5) * TS - pt.x, (ty + 0.5) * TS - pt.y) < pt.rad + 4) blockedPortal.add(ty * w + tx); } }
  const ok = (i) => { const t = m.t[i]; if (t === 1 || t === 3 || t === 2) return false; if (t === 4 && !allowDoor) return false; return !blockedPortal.has(i); };
  const tx0 = U.clamp(Math.floor(sx / TS), 0, w - 1), ty0 = U.clamp(Math.floor(sy / TS), 0, h - 1);
  let gtx = U.clamp(Math.floor(gx / TS), 0, w - 1), gty = U.clamp(Math.floor(gy / TS), 0, h - 1);
  if (!ok(gty * w + gtx)) { let found = false; for (let r = 1; r <= 4 && !found; r++) for (let dy = -r; dy <= r && !found; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = gtx + dx, y = gty + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue; if (ok(y * w + x)) { gtx = x; gty = y; found = true; break; } } if (!found) return null; }
  const si = ty0 * w + tx0, gi = gty * w + gtx;
  const hf = (i) => { const dx = Math.abs((i % w) - gtx), dy = Math.abs(((i / w) | 0) - gty); return (dx + dy) + (1.4142 - 2) * Math.min(dx, dy); };
  const heap = []; // [f,i]
  const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; const t = heap[p]; heap[p] = heap[k]; heap[k] = t; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, s = k; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === k) break; const t = heap[s]; heap[s] = heap[k]; heap[k] = t; k = s; } } return top; };
  g[si] = 0; st[si] = stamp; par[si] = -1; push(hf(si), si);
  const closed = new Set(); let iter = 0, found = false;
  while (heap.length && iter++ < 9000) {
    const [, cur] = pop(); if (closed.has(cur)) continue; closed.add(cur); if (cur === gi) { found = true; break; }
    const cx = cur % w, cy = (cur / w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue; const nx = cx + dx, ny = cy + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const ni = ny * w + nx;
      if (!ok(ni)) continue; if (dx && dy && (!ok(cy * w + nx) || !ok(ny * w + cx))) continue;
      const ng = g[cur] + (dx && dy ? 1.4142 : 1); if (st[ni] === stamp && ng >= g[ni]) continue;
      st[ni] = stamp; g[ni] = ng; par[ni] = cur; push(ng + hf(ni), ni);
    }
  }
  if (!found) return null;
  const pts = []; for (let i = gi; i !== -1 && i !== si; i = par[i]) pts.push({ x: (i % w + 0.5) * TS, y: (((i / w) | 0) + 0.5) * TS });
  pts.reverse(); return pts;
}
/* returns a unit direction towards (gx,gy) around obstacles, or null if already within tol / unreachable (navS.fail set) */
function navTo(gx, gy, tol, allowDoor) {
  const p = G.p; const dx = gx - p.x, dy = gy - p.y, d = Math.hypot(dx, dy); navS.fail = false;
  if (d <= tol) return null;
  if (d < 360 && segClear(p.x, p.y, gx, gy)) { navS.path = null; return { x: dx / d, y: dy / d }; }
  const stale = !navS.path || navS.force || Math.hypot(navS.gx - gx, navS.gy - gy) > 18 || G.time - navS.t > 0.8;
  if (stale) {
    if (navS.path === false && G.time - navS.failT < 1.5 && Math.hypot(navS.gx - gx, navS.gy - gy) < 18) { navS.fail = true; return null; }
    navS.path = findPath(p.x, p.y, gx, gy, allowDoor) || false; navS.idx = 0; navS.gx = gx; navS.gy = gy; navS.t = G.time; navS.force = false;
    if (!navS.path) { navS.failT = G.time; navS.fail = true; return null; }
  }
  const path = navS.path; if (!path || !path.length) { if (path === false) navS.fail = true; return null; }
  while (navS.idx < path.length - 1 && Math.hypot(path[navS.idx].x - p.x, path[navS.idx].y - p.y) < 5) navS.idx++;
  let j = Math.min(path.length - 1, navS.idx + 8); for (; j > navS.idx; j--) if (segClear(p.x, p.y, path[j].x, path[j].y)) break;
  const w = path[j], ww = Math.hypot(w.x - p.x, w.y - p.y);
  if (ww < 1.5) return { x: dx / d, y: dy / d };
  return { x: (w.x - p.x) / ww, y: (w.y - p.y) / ww };
}

/* ================================================================= velocity tracking (for target leading) */
function track() {
  const t = G.time;
  for (const e of G.ents) {
    if (!isFoe(e)) continue; let r = e._av; if (!r) { r = e._av = { x: e.x, y: e.y, vx: 0, vy: 0, t }; continue; }
    const dt = t - r.t; if (dt <= 0.0001) continue;
    const vx = (e.x - r.x) / dt, vy = (e.y - r.y) / dt, a = Math.min(1, dt * 7);
    r.vx += (U.clamp(vx, -140, 140) - r.vx) * a; r.vy += (U.clamp(vy, -140, 140) - r.vy) * a; r.x = e.x; r.y = e.y; r.t = t;
  }
}
function lead(e, speed, extra) {
  const r = e._av; if (!r || !speed) return { x: e.x, y: e.y };
  const d = dist(e, G.p); let tm = (extra || 0) + d / speed;
  for (let i = 0; i < 2; i++) { const px = e.x + r.vx * tm, py = e.y + r.vy * tm; tm = (extra || 0) + Math.hypot(px - G.p.x, py - G.p.y) / speed; }
  let px = e.x + U.clamp(r.vx * tm, -45, 45), py = e.y + U.clamp(r.vy * tm, -45, 45);
  if (!freeAt(px, py, 2)) { px = e.x; py = e.y; }
  return { x: px, y: py };
}

/* ================================================================= danger: telegraphs, projectiles, hazards */
function zoneHit(tl, x, y, pr) {
  if (tl.shape === 'circle') return Math.hypot(x - tl.x, y - tl.y) <= tl.r + pr;
  if (tl.shape === 'cone') return C.inCone({ x: tl.x, y: tl.y }, { x, y, r: pr }, tl.ang, tl.arc, tl.r);
  const ax = Math.cos(tl.ang), ay = Math.sin(tl.ang), px = x - tl.x, py = y - tl.y, al = U.clamp(px * ax + py * ay, 0, tl.r);
  return Math.hypot(px - ax * al, py - ay * al) <= (tl.w || 8) + pr;
}
const teleWeight = tl => (!tl.noHit || tl.onDone || (tl.own && tl.own.kind === 'boss')) ? 1 : 0.35;
function activeTeles(horizon) {
  const out = [];
  for (const tl of G.tele) { if (!tl.own || tl.own.team !== 1 || tl.own.dead) continue; if (tl.team === 0) continue; if (tl.t > horizon) continue; out.push(tl); }
  return out;
}
function projThreat(horizon) { // earliest eta of an enemy projectile that will hit the player, + its heading
  const p = G.p; let best = null;
  for (const q of G.proj) {
    if (q.team !== 1) continue; const sp = Math.hypot(q.vx, q.vy); if (sp < 1) continue;
    const rx = p.x - q.x, ry = p.y - q.y, tc = (rx * q.vx + ry * q.vy) / (sp * sp); if (tc < -0.02 || tc > horizon || tc > q.life + 0.05) continue;
    const cx = rx - q.vx * tc, cy = ry - q.vy * tc, miss = Math.hypot(cx, cy), need = p.r + q.r + 2.5;
    if (miss < need) { const eta = Math.max(0, tc - (need - miss * 0.5) / sp); if (!best || eta < best.eta) best = { eta, q, ux: q.vx / sp, uy: q.vy / sp }; }
  }
  return best;
}
const DIRS = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; DIRS.push({ x: Math.cos(a), y: Math.sin(a), a }); }
function dangerScoreAt(x, y, horizon, teles) {
  let s = 0; for (const tl of teles) if (tl.t <= horizon && zoneHit(tl, x, y, 5.5)) s += 10 * teleWeight(tl);
  return s;
}
/* choose an escape direction. len: how far we will travel; desire: optional point we would like to stay close to */
function escapeDir(len, teles, horizon, desire, pt) {
  const p = G.p; let best = null, bs = 1e9;
  for (const d of DIRS) {
    let valid = true; for (let s = 6; s <= len; s += 6) if (!freeAt(p.x + d.x * s, p.y + d.y * s, 3.8)) { valid = false; break; }
    if (!valid) continue; const lx = p.x + d.x * len, ly = p.y + d.y * len;
    if (nearPortal(lx, ly, 14)) continue;
    let sc = dangerScoreAt(lx, ly, horizon, teles) + dangerScoreAt(p.x + d.x * len * 0.5, p.y + d.y * len * 0.5, horizon * 0.5, teles) * 0.4;
    if (pt) { const sp = Math.hypot(pt.q.vx, pt.q.vy), side = Math.abs(d.x * pt.uy - d.y * pt.ux); sc += (1 - side) * 6; } // sidestep perpendicular to the shot
    if (desire) sc += Math.hypot(lx - desire.x, ly - desire.y) * 0.02;
    if (sc < bs) { bs = sc; best = d; }
  }
  return best;
}
/* free-ish retreat direction away from threats */
function retreatDir(threats, len) {
  const p = G.p; let best = null, bs = -1e9;
  for (const d of DIRS) {
    let valid = true; for (let s = 6; s <= len; s += 6) if (!freeAt(p.x + d.x * s, p.y + d.y * s, 3.8)) { valid = false; break; }
    if (!valid) continue; const lx = p.x + d.x * len, ly = p.y + d.y * len; if (nearPortal(lx, ly, 14)) continue;
    let sc = 0; for (const t of threats) { sc += Math.hypot(t.x - lx, t.y - ly) - Math.hypot(t.x - p.x, t.y - p.y); }
    // open space ahead is good
    for (let s = len + 8; s <= len + 32; s += 8) if (freeAt(p.x + d.x * s, p.y + d.y * s, 3.8)) sc += 1.5;
    if (sc > bs) { bs = sc; best = d; }
  }
  return best;
}
function portalEscape() { // inside a gate's trigger zone: walk straight out
  const p = G.p; for (const pt of portalList()) if (pt.inside) { const d = Math.hypot(p.x - pt.x, p.y - pt.y) || 1; const v = { x: (p.x - pt.x) / d, y: (p.y - pt.y) / d }; if (freeAt(p.x + v.x * 8, p.y + v.y * 8, 3.5)) return v; for (const dd of DIRS) { if (freeAt(p.x + dd.x * 8, p.y + dd.y * 8, 3.5) && (dd.x * v.x + dd.y * v.y) > 0.1) return dd; } }
  return null;
}
function hazardEscape() { // standing on a hazard tile: nearest free tile centre
  const p = G.p, m = G.map; if (SB.tileAt(m, p.x, p.y) !== 2) return null;
  let best = null, bd = 1e9; const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
  for (let r = 1; r <= 5; r++) { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = (tx + dx + 0.5) * TS, y = (ty + dy + 0.5) * TS; if (!freeAt(x, y, 3.8)) continue; const d = Math.hypot(x - p.x, y - p.y); if (d < bd) { bd = d; best = { x, y }; } } if (best) break; }
  if (!best) return null; const d = Math.hypot(best.x - p.x, best.y - p.y) || 1; return { x: (best.x - p.x) / d, y: (best.y - p.y) / d };
}

/* ================================================================= skills */
const isUlt = def => !!(def.ult || def.ultimate || def.tier === 'ult' || def.tier === 'ultimate' || def.slot === 'ult' || def.role === 'ult' || def.type === 'ult' || def.type === 'ultimate' || def.kind === 'ultimate' || def.cat === 'ultimate' || def.cat === 'ult' || def.cd >= 60);
function countNear(x, y, r, foes) { let n = 0; for (const e of foes) if (Math.hypot(e.x - x, e.y - y) <= r + e.r) n++; return n; }
function lineCount(p, ang, len, wid, foes) { const ax = Math.cos(ang), ay = Math.sin(ang); let n = 0; for (const e of foes) { const px = e.x - p.x, py = e.y - p.y, al = px * ax + py * ay; if (al < -4 || al > len + e.r) continue; if (Math.abs(px * ay - py * ax) <= wid + e.r) n++; } return n; }
const SELFBUFF = new Set(['buff', 'banner', 'avatar', 'orbit', 'thorns', 'guard', 'summon', 'aura', 'vanish']);
const PROJ_KINDS = new Set(['proj', 'volley', 'ball']);
const GROUND_KINDS = new Set(['ground', 'trap', 'storm', 'field', 'gravity', 'prison', 'swarm', 'wall', 'detonate']);
const LINE_LEN = { thrust: q => q.len, wave: q => q.len, beam: q => q.len, snipe: q => q.len, sunpiercer: q => q.len, stampede: q => q.len, spikes: q => 14 + (q.n || 5) * (q.sp || 17), boomerang: q => q.range };
const SELF_R = { nova: q => q.r, spin: q => q.r, rings: q => q.r, abszero: q => q.r, taunt: q => q.r, counter: q => q.r };
const TGT_RNG = { flurry: 1, bladedance: 1, siphon: 1, mark: 1, cone: 1 };
const activeFlag = (p, k) => !!(p.sk && p.sk[k] && (p.sk[k].t == null || p.sk[k].t > 0.3));
/* returns the best {slot,id,aim,score} the player could cast now (all gating mirrors Game.castSkill), or null.  Unknown kinds fall back to range/radius fields. */
function pickSkill(tgt, foes, ctx) {
  const c = G.c, p = G.p, a = AS(); if (!a.skills) return null;
  const d0 = dist(tgt, p), ang = Math.atan2(tgt.y - p.y, tgt.x - p.x), bossy = tgt.kind === 'boss' || !!tgt.elite;
  const near = foes.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 230), melee = near.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 70);
  const hpf = p.hp / p.maxHp; let best = null; const ov = OV();
  for (let i = 0; i < 10; i++) {
    const h = c.hotbar[i]; if (!h || h.t !== 'skill') continue; const id = h.id, def = D.SKILLS[id], lv = c.skillLv[id] || 0; if (!def || !lv) continue;
    if ((p.cd[id] || 0) > 0) continue; const cost = def.mp * (c.sin === 'sloth' ? 0.85 : 1); if (p.mp < cost) continue;
    if (def.hpCost && p.hp <= p.maxHp * (def.hpCost + 0.35)) continue;
    let q; try { q = C.skillParams(def, lv); } catch (e) { continue; }
    const ult = isUlt(def) || !!q.ult, kind = q.kind, mul = q.mulL || q.mul || 0;
    const ultPol = (ov && ov.ult) || a.ult, mpRes = ov && ov.mpReserve != null ? ov.mpReserve : a.mpReserve;
    if (ult && (ultPol === 'never')) continue;
    if (ult && ultPol === 'boss' && !(bossy || near.length >= 4)) continue;
    const reserve = p.st.maxMp * mpRes / 100 * ((bossy || hpf < 0.5) ? 0.25 : 1);
    let sc = 0, aim = tgt, n = 1, ground = false, needAim = false;
    if (SELFBUFF.has(kind)) {
      if (d0 > 210) continue;
      if (kind === 'buff') { if (p.tbuf.some(b => b.id === id)) continue; sc = 90; }
      else if (kind === 'avatar') { if (activeFlag(p, 'avatar') || p.tbuf.some(b => b.id === id)) continue; sc = 95; }
      else if (kind === 'banner') { if (!near.length) continue; sc = 80; }
      else if (kind === 'guard') { if (activeFlag(p, 'guard') || hpf > 0.8 || !near.length) continue; sc = 70 + (1 - hpf) * 30; }
      else if (kind === 'thorns') { if (activeFlag(p, 'thorns') || !melee.length) continue; sc = 60; }
      else if (kind === 'orbit') { if (d0 > 120) continue; sc = 55; }
      else if (kind === 'summon') { if (d0 > 190) continue; sc = 65; }
      else if (kind === 'aura') { if (countNear(p.x, p.y, q.r || 46, foes) < 2) continue; sc = 55; }
      else if (kind === 'vanish') { if (hpf > 0.35 || !melee.length) continue; sc = 100; }
      if (p.mp - cost < reserve * 0.5 && kind !== 'buff') continue;
    } else if (kind === 'heal' || kind === 'barrier') {
      if (hpf > 0.55) continue; sc = 120 + (1 - hpf) * 40;
    } else if (kind === 'blink') {
      if (!(melee.length && (hpf < 0.7 || melee.length >= 2)) || !(p.st.wprof === 'staff' || p.st.wprof === 'bow')) continue; sc = 50; aim = { x: p.x - Math.cos(ang) * 60, y: p.y - Math.sin(ang) * 60 }; ground = true; // retreat blink
    } else if (kind === 'taunt') {
      if (countNear(p.x, p.y, q.r || 90, foes) < 2) continue; sc = 45;
    } else if (kind === 'counter') {
      if (!melee.length || !melee.some(e => e.act || (e.ai && e.ai.state === 'chase'))) continue; if (p.mp - cost < reserve * 0.5) continue; sc = 60 + mul * 3;
    } else if (kind === 'mark') {
      if (!(bossy || foes.length <= 2) || tgt.status.mark || d0 > (q.rng || 190)) continue; if (p.mp - cost < reserve) continue; sc = 50 + (tgt.kind === 'boss' ? 40 : 0);
    } else {
      if (p.mp - cost < reserve) continue;
      let rad = q.r || q.radius || q.area || q.tr || 0, aoe = false;
      if (SELF_R[kind]) { const R = SELF_R[kind](q); if (d0 > R + tgt.r - 2) continue; n = countNear(p.x, p.y, R, foes); rad = R; aoe = R >= 40; }
      else if (kind === 'arc' || kind === 'xslash') { const R = q.r; if (d0 > R + tgt.r - 4) continue; n = foes.filter(e => C.inCone(p, e, ang, q.arc, R)).length; rad = 0; }
      else if (LINE_LEN[kind]) {
        const len = LINE_LEN[kind](q) || 80, w = q.w || (kind === 'spikes' ? 14 : 8); if (d0 > len * 0.88) continue;
        const lp = (kind === 'boomerang' || kind === 'snipe' || kind === 'sunpiercer' || kind === 'stampede') ? lead(tgt, q.speed || 260, q.cast || 0.3) : tgt; if (!losShot(p.x, p.y, lp.x, lp.y)) continue; aim = lp;
        n = Math.max(1, lineCount(p, Math.atan2(lp.y - p.y, lp.x - p.x), len, w, foes)); needAim = true;
      }
      else if (PROJ_KINDS.has(kind)) {
        const sp = q.speed || 150, reach = kind === 'ball' ? 150 : (kind === 'volley' ? 190 : sp * 0.95); if (d0 > reach) continue;
        const lp = lead(tgt, sp, q.cast || 0.25); if (!losShot(p.x, p.y, lp.x, lp.y)) continue; aim = lp; const a2 = Math.atan2(lp.y - p.y, lp.x - p.x);
        if (kind === 'proj') n = q.explode ? countNear(tgt.x, tgt.y, q.explode, foes) : Math.max(1, (q.n || 1) > 1 ? Math.min(q.n, countNear(tgt.x, tgt.y, 90, foes)) : 1 + (q.pierce ? Math.max(0, lineCount(p, a2, reach, 8, foes) - 1) : 0));
        else if (kind === 'ball') n = Math.max(1, countNear(tgt.x, tgt.y, q.r || 56, foes)); else n = Math.max(2, Math.min(q.n || 8, countNear(tgt.x, tgt.y, 70, foes) * 2));
        if (kind === 'proj' && (q.n || 1) > 1 && d0 > reach * 0.8) continue; ground = true; needAim = true;
      }
      else if (kind === 'chain') { if (d0 > 135 || !losShot(p.x, p.y, tgt.x, tgt.y)) continue; n = Math.min(q.n || 3, Math.max(1, countNear(tgt.x, tgt.y, q.range || 70, foes))); }
      else if (kind === 'dash' || kind === 'leap') { const dd = q.dist || 80; if (d0 < 48 || d0 > dd + (q.r || 0) + 20 || !segClear(p.x, p.y, tgt.x, tgt.y) || (bossy && d0 < 64)) continue; sc = 26 + (mul || 1) * 5; n = 1; ground = kind === 'leap'; }
      else if (GROUND_KINDS.has(kind)) {
        const rng = q.rng || 100; const lp2 = lead(tgt, rng * 3, (q.cast || 0.25) + (q.delay || (kind === 'trap' ? 0.6 : 0.4)));
        if (d0 > rng + (rad || 20) * 0.4) continue; aim = (kind === 'detonate' || kind === 'trap') ? tgt : lp2; const R = rad || (kind === 'wall' ? (q.len || 90) / 2 : 40);
        n = countNear(aim.x, aim.y, R, foes); if (kind === 'detonate' && !(['burn', 'shock', 'poison', 'bleed', 'freeze', 'curse', 'mark'].some(k => tgt.status[k]))) continue; ground = true; needAim = true; aoe = R >= 40;
        if (kind === 'trap') sc = (mul || 2) * 0.8;
      }
      else if (TGT_RNG[kind]) { const R = q.rng || q.r || 120; if (d0 > R * 0.9 || !losShot(p.x, p.y, tgt.x, tgt.y)) continue; n = Math.max(1, countNear(tgt.x, tgt.y, 70, foes)); needAim = true; }
      else { const R = q.rng || q.range || q.len || q.dist || q.r || 70; if (d0 > R + tgt.r) continue; n = Math.max(1, countNear(tgt.x, tgt.y, rad || 40, foes)); } // unknown kind: generic
      if (kind !== 'dash' && kind !== 'leap') {
        if (aoe && !(n >= 3 || (n >= 2 && (bossy || p.mp > p.st.maxMp * 0.6)) || bossy)) continue;
        if (!aoe && mul >= 2.2 && !bossy && p.mp < p.st.maxMp * 0.45 && near.length < 3) continue;
        sc = Math.max(sc, (mul || 1.2) * Math.pow(n, 0.85) * (q.stag || q.stun ? 1.15 : 1) * (q.status ? 1.1 : 1) * (bossy ? 1.25 : 1));
        if (kind === 'ground' && tgt.kind !== 'boss') sc *= 0.85;
        if (kind === 'beam' || kind === 'cone' || kind === 'siphon') sc *= 1.5; // channels deal damage over time
      }
      if (ult) sc *= 1.2;
    }
    if (Auto.rotationHook) { let h = null; try { h = Auto.rotationHook(id, def, sc, { bossy, near: near.length, melee: melee.length, hpf, mpf: p.mp / p.st.maxMp, ult, kind, tgt }); } catch (e) { h = null; } if (h != null) { if (!(h > 0)) continue; sc = h; } }
    if (!best || sc > best.score) best = { slot: i, id, aim, score: sc, kind, ground: ground || needAim };
  }
  return best;
}

/* ================================================================= potions */
function pickPotion(kind) {
  const c = G.c; for (let i = 0; i < 10; i++) { const h = c.hotbar[i]; if (h && h.t === 'item') { const d = D.CONS[h.id]; if (d && d[kind] && SB.countOf(c, h.kind, h.id) > 0) return { slot: i, id: h.id, k: h.kind }; } }
  let best = null; for (const it of c.inv) if (it && it.kind === 'cons') { const d = D.CONS[it.id]; if (d && d[kind] && (!best || d[kind] < D.CONS[best.id][kind])) best = { slot: -1, id: it.id, k: 'cons' }; }
  return best;
}

/* ================================================================= the brain */
function weapon() { const p = G.p, wp = p.st.wprof || (({ archer: 'bow', mage: 'staff', priest: 'mace', assassin: 'katar', monk: 'fist' })[p.cls] || 'sword'); return D.WTYPE[wp] || D.WTYPE.sword; }
function candidates() {
  const p = G.p, a = AS(), out = [], acq = a.mode === 'def' ? Math.min(a.acquire, 150) : a.acquire;
  for (const e of G.ents) {
    if (!isFoe(e)) continue; const bl = brain.tgtBL.get(e); if (bl && bl > G.time) continue; const d = dist(e, p);
    if (e.kind === 'boss' && d > 460) continue;
    if (d > acq && e.kind !== 'boss') continue; if (a.mode === 'def' && anchor && Math.hypot(e.x - anchor.x, e.y - anchor.y) > 220 && d > 70) continue;
    out.push(e);
  }
  return out;
}
function scoreTgt(e) {
  const p = G.p, d = dist(e, p); let s = d;
  if (e.kind === 'boss') s -= 150; else if (e.elite) s -= 70;
  const ar = e.def && e.def.ar; if (ar === 'ranged' || ar === 'caster' || ar === 'support') s -= 35;
  if (e.hp < e.maxHp) s -= 18 * (1 - e.hp / e.maxHp);
  if (e === autoTgt) s -= 30; return s;
}
function chooseTarget(list) { let best = null, bs = 1e9; for (const e of list) { const s = scoreTgt(e); if (s < bs) { bs = s; best = e; } } return best; }

const intent = () => ({ mx: 0, my: 0, attack: false, skill: null, dodge: false, potion: null, interact: false, town: false, aim: null, mode: 'idle', sp: 1 });
function cancelIn(p) { const a = p.act; if (!a) return 0; if (a.type === 'dodge') return 99; if (a.type === 'attack') return Math.max(0, (a.hit ? 0 : a.hitAt - a.t)); if (a.type === 'skill') return Math.max(0, (a.hit ? 0 : a.at - a.t)); return 0.2; }
function think(dt) {
  const p = G.p, c = G.c, a = AS(), I = intent(); const wt = weapon(), ranged = !!wt.proj;
  const foesAll = []; for (const e of G.ents) if (isFoe(e)) foesAll.push(e);
  track();
  // ---- bookkeeping
  if (!anchor) anchor = { x: p.x, y: p.y };
  for (const [k, v] of brain.tgtBL) if (v < G.time) brain.tgtBL.delete(k); for (const [k, v] of brain.lootBL) if (v < G.time) brain.lootBL.delete(k);
  const challenge = !!(G.run && G.run.challenge); const tgt0 = lockValid() ? lock : (autoTgt && !autoTgt.dead ? autoTgt : null);
  // ---- survival: potions / scroll
  if (p.potCd <= 0 && !challenge) {
    let want = null;
    const ov = OV();
    if (p.hp < p.maxHp * ((ov && ov.hpPot != null ? ov.hpPot : a.hpPot) + (a.mode === 'def' ? 5 : 0) + (tgt0 && tgt0.kind === 'boss' ? 15 : 0)) / 100) want = pickPotion('heal');
    else if (p.mp < p.st.maxMp * (ov && ov.mpPot != null ? ov.mpPot : a.mpPot) / 100) want = pickPotion('mana');
    if (want) I.potion = want;
  }
  if (a.recall && p.hp < p.maxHp * 0.22 && !G.recall && G.map.id !== 'town' && SB.countOf(c, 'cons', 'scroll') > 0 && !pickPotion('heal') && !safeZone()) I.town = true;
  // ---- danger
  let teles = [], pthr = null, esc = null, inZone = null, minT = 9, holdOff = false;
  if (a.dodge) {
    teles = activeTeles(0.75); pthr = projThreat(0.5);
    for (const tl of teles) if (zoneHit(tl, p.x, p.y, p.r + 0.5)) { const w = teleWeight(tl); if (w >= 1 || tl.t < 0.3) { if (!inZone || tl.t < minT) { inZone = tl; minT = tl.t; } } }
  }
  const hz = hazardEscape() || portalEscape();
  // boss ring bursts have no telegraph: the boss `act` (at=99) without a telegraph is the tell; orbs spawn on the boss body at 0.5/sp (and 1.0/sp later phases)
  let ring = null;
  if (a.dodge) for (const e of foesAll) {
    if (e.kind !== 'boss' || !e.act || e.act.at !== 99 || G.tele.some(t => t.own === e)) continue;
    const b = D.BOSSES[e.bid], ph = (b && b.phases && b.phases[e.ai.phase]) || {}, sp = ph.spd || 1, T1 = 0.5 / sp, T2 = (e.ai.phase >= 1 ? 1.0 : 0.5) / sp, dB = Math.hypot(p.x - e.x, p.y - e.y);
    if (e.act.t > T2 + 0.3 || dB > 44) continue;
    const next = e.act.t <= T1 + 0.05 ? T1 : T2; ring = { b: e, fire: next - e.act.t, d: dB }; break;
  }
  // ---- target
  let tgt = null, locked = false;
  if (lockValid()) { tgt = lock; locked = true; } else if (lock) { const was = lock, wasDead = lock.dead; Auto.unlock(true); if (wasDead && a.lockNext) { const nx = chooseTarget(candidates()); if (nx) Auto.lock(nx, true); if (lockValid()) { tgt = lock; locked = true; } } }
  if (!tgt) { const list = candidates(); if (autoTgt && (autoTgt.dead || list.indexOf(autoTgt) < 0)) autoTgt = null; tgt = chooseTarget(list); autoTgt = tgt; } else autoTgt = tgt;
  const foes = foesAll.filter(e => !brain.tgtBL.has(e));
  // ---- movement intents (priority: hazard > danger > combat > idle)
  let mv = null, desire = null;
  const setMv = (v, md, sp) => { if (v) { I.mx = v.x; I.my = v.y; I.mode = md || I.mode; } };
  if (hz) { setMv(hz, 'move'); }
  else if (inZone || pthr || ring) {
    const len = (minT < 0.2 || ring ? 54 : 34);
    const tpos = tgt ? { x: tgt.x, y: tgt.y } : null;
    let dir = escapeDir(len, teles, 0.9, tpos && !ranged ? tpos : null, pthr);
    if (ring && !inZone && !pthr) { // boss ring burst spawns on the boss: leave its body radially
      const rb = ring.b, dd = Math.hypot(p.x - rb.x, p.y - rb.y) || 1, v = { x: (p.x - rb.x) / dd, y: (p.y - rb.y) / dd };
      dir = freeAt(p.x + v.x * 24, p.y + v.y * 24, 3.8) ? v : (retreatDir([rb], 26) || dir);
    }
    const threatened = (inZone && minT < 0.55) || (pthr && pthr.eta < 0.45) || !!ring;
    if (dir && threatened) { I.mx = dir.x; I.my = dir.y; I.mode = 'dodge'; }
    const ci = cancelIn(p);
    const imminent = (inZone && minT <= 0.15 + dt + ci) || (pthr && pthr.eta <= 0.12 + dt + ci) || (ring && ring.fire <= 0.1 + dt + ci && ring.fire >= -0.04);
    if (imminent && p.dodgeCd <= 0 && dir && ci < 90) { I.dodge = true; I.mx = dir.x; I.my = dir.y; I.mode = 'dodge'; }
    if (p.dodgeCd <= 0 && ((inZone && minT < 0.5) || (pthr && pthr.eta < 0.42) || (ring && ring.fire < 0.4))) holdOff = true; // keep the action slot free so the dodge can fire on time
  }
  if (tgt && !hz) {
    const d = dist(tgt, p);
    const lp = ranged ? lead(tgt, wt.speed, (wt.dur / (p.st.aspd || 1)) * 0.38) : { x: tgt.x, y: tgt.y };
    I.aim = lp;
    const reachM = wt.reach + tgt.r - 3;
    if (!ranged) {
      const stand = wt.reach * 0.8 + tgt.r * 0.4;
      if (I.mode !== 'dodge') {
        if (d > stand) { const v = navTo(tgt.x, tgt.y, stand); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'chase'; } else if (navS.fail) { brain.tgtBL.set(tgt, G.time + 5); if (locked && lockValid()) Auto.unlock(true); autoTgt = null; } }
        else I.mode = 'fight';
      }
      if (d <= reachM) { I.attack = true; if (I.mode === 'chase') I.mode = 'fight'; if (!I.mode || I.mode === 'idle') I.mode = 'fight'; }
    } else {
      const ovK = OV(), kiteMul = ovK && ovK.kite != null ? ovK.kite : 1; const rng = wt.range, hold = U.clamp(rng * 0.55, 66, 95), hi = rng * 0.82, thr = foesAll.filter(e => Math.hypot(e.x - p.x, e.y - p.y) - e.r < (e.kind === 'boss' ? 42 : 44) * kiteMul);
      const los = losShot(p.x, p.y, lp.x, lp.y);
      let kite = false;
      if (thr.length && I.mode !== 'dodge') { const rd = retreatDir(thr, 30); if (rd) { I.mx = rd.x; I.my = rd.y; I.mode = 'kite'; kite = true; brain.kiteT = G.time; } }
      if (!kite && I.mode !== 'dodge') {
        if (d > hi || !los) { const v = navTo(tgt.x, tgt.y, los ? hold : 6); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'chase'; } else if (navS.fail && !los) { brain.tgtBL.set(tgt, G.time + 5); if (locked && lockValid()) Auto.unlock(true); autoTgt = null; } else I.mode = 'fight'; }
        else I.mode = 'fight';
      }
      if (d <= hi && los && !(kite && thr.some(e => dist(e, p) < 30))) I.attack = true;
    }
    // skills
    if (!I.dodge && !holdOff) {
      const ps = pickSkill(tgt, foes, {});
      if (ps && G.time - brain.castPress > 0.14) { I.skill = ps; if (ps.ground || ps.kind === 'proj' || ps.kind === 'chain') I.aim = ps.aim; I.attack = false; if (ps.score >= 28 && I.mode === 'idle') I.mode = 'fight'; }
    }
    anchor = a.mode === 'aggr' ? { x: p.x, y: p.y } : anchor;
  } else if (!hz && I.mode !== 'dodge') idleBrain(I, dt, foesAll);
  if (holdOff && !I.dodge) I.attack = false;
  // pending ground-skill aim sticks until the cast really started
  if (brain.pend && G.time < brain.pend.until) { I.aim = brain.pend.aim; I.attack = false; }
  // low hp flee (no potion, no heal skill): kite away from foes while recall is going / try to survive
  if (!I.dodge && p.hp < p.maxHp * 0.25 && !pickPotion('heal') && foesAll.length && !challenge) {
    const thr = foesAll.filter(e => dist(e, p) < 110); if (thr.length && G.recall > 0) { const rd = retreatDir(thr, 34); if (rd) { I.mx = rd.x; I.my = rd.y; I.mode = 'flee'; I.attack = false; } }
  }
  return I;
}
/* nothing to fight: loot, chests, doors, roam, return */
function idleBrain(I, dt, foesAll) {
  const p = G.p, a = AS(), m = G.map, run = G.run; bossWait = null;
  const lootR = 320;
  if (a.loot) {
    let best = null, bd = 1e9; for (const l of G.loot) { const bl = brain.lootBL.get(l); if (bl && bl > G.time) continue; const d = dist(l, p); if (d < lootR && d < bd) { bd = d; best = l; } }
    if (best) {
      const v = navTo(best.x, best.y, 5); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'loot'; I.aim = { x: p.x + v.x * 70, y: p.y + v.y * 70 };
        if (bd < 14) { const k = brain.lootStay; if (!k || k.l !== best) brain.lootStay = { l: best, t: G.time }; else if (G.time - k.t > 1.4) { brain.lootBL.set(best, G.time + 40); brain.lootStay = null; } } return; }
      else if (bd <= 14) { const k = brain.lootStay; if (!k || k.l !== best) brain.lootStay = { l: best, t: G.time }; else if (G.time - k.t > 1.0) { brain.lootBL.set(best, G.time + 40); brain.lootStay = null; } I.mode = 'loot'; return; }
      else if (navS.fail) brain.lootBL.set(best, G.time + 20);
    }
    for (const ch of m.chests || []) { if (ch.open) continue; const d = Math.hypot(ch.x - p.x, ch.y - p.y); if (d > 400) continue; const v = navTo(ch.x, ch.y, 14); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'loot'; } else if (d <= 16) { I.interact = true; I.mode = 'loot'; } return; }
  }
  if (run && run.zone === 'dungeon' && m.doors && m.doors.length && m.doors[0].open && a.advance) {
    const door = nearestDoorTile(); if (door) {
      const nextKind = run.rooms[run.room + 1];
      if (nextKind === 'boss' && a.bossStop && !(run._autoBossOk)) {
        const sx = door.x - TS * 3, sy = door.y; const d = Math.hypot(sx - p.x, sy - p.y);
        bossWait = { x: sx, y: sy };
        if (d > 18) { const v = navTo(sx, sy, 14); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'door'; } } else I.mode = 'wait';
        return;
      }
      const v = navTo(door.x, door.y, 3, true); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'door'; I.aim = { x: p.x + v.x * 70, y: p.y + v.y * 70 }; } else if (!navS.fail) { I.mx = 1; I.mode = 'door'; } return;
    }
  }
  if (a.mode === 'aggr' && a.roam && foesAll.length) {
    let best = null, bd = 1e9; for (const e of foesAll) { if (brain.tgtBL.has(e)) continue; const d = dist(e, p); if (d < bd) { bd = d; best = e; } }
    if (best) { const v = navTo(best.x, best.y, 40); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'move'; I.aim = { x: p.x + v.x * 70, y: p.y + v.y * 70 }; return; } else if (navS.fail) brain.tgtBL.set(best, G.time + 6); }
  }
  if (anchor) { const v = navTo(anchor.x, anchor.y, a.mode === 'def' ? 14 : 26); if (v) { I.mx = v.x; I.my = v.y; I.mode = 'move'; I.aim = { x: p.x + v.x * 70, y: p.y + v.y * 70 }; return; } }
  I.mode = 'idle';
}
function nearestDoorTile() {
  const m = G.map, p = G.p; let best = null, bd = 1e9;
  for (const d of m.doors) for (let y = 0; y < m.h; y++) for (let x = d.tx - 1; x <= d.tx; x++) { if (x < 0 || x >= m.w) continue; if (m.t[y * m.w + x] === 4) { const px = (x + 0.5) * TS, py = (y + 0.5) * TS, dd = Math.hypot(px - p.x, py - p.y); if (dd < bd) { bd = dd; best = { x: px, y: py }; } } }
  return best;
}

/* ================================================================= apply intent to the real input state */
function applyIntent(I, int, dt) {
  const p = G.p, pad = Object.assign({}, I.pad), padP = I.padP; // new objects: never mutate padPrev
  let mx = int.mx, my = int.my;
  // stuck detector: we want to move but the position does not change
  const want = Math.hypot(mx, my) > 0.1 && int.mode !== 'wait';
  if (jig(mx, my, want, dt)) { const j = brain.jig; mx = j.x; my = j.y; }
  { // never walk onto hazard tiles voluntarily: slide along the edge, or stop (unless already standing on one)
    const l0 = Math.hypot(mx, my), m = G.map;
    if (l0 > 0.05 && m && SB.tileAt(m, p.x, p.y) !== 2) {
      const ux = mx / l0, uy = my / l0, haz = (dx, dy) => SB.tileAt(m, p.x + dx * 8, p.y + dy * 8) === 2;
      if (haz(ux, uy)) { if (!haz(ux, 0) && Math.abs(ux) > 0.2) { mx = ux; my = 0; } else if (!haz(0, uy) && Math.abs(uy) > 0.2) { mx = 0; my = uy; } else { mx = 0; my = 0; } }
    }
  }
  const l = Math.hypot(mx, my);
  if (l > 0.05) { const ux = mx / l, uy = my / l, th = 0.38; if (ux > th) pad.right = true; if (ux < -th) pad.left = true; if (uy > th) pad.down = true; if (uy < -th) pad.up = true; }
  const upd = G.hitstop <= 0;
  const can = !p.act || (p.act.type !== 'dodge' && p.act.hit);
  if (int.attack) pad.attack = true;
  if (int.dodge && upd && p.dodgeCd <= 0) padP.dodge = true;
  if (int.interact && upd) padP.interact = true;
  if (int.town && upd && !brain.townT || (int.town && upd && G.time - brain.townT > 4)) { padP.town = true; brain.townT = G.time; }
  if (upd && !int.dodge && C.canAct(p)) {
    if (int.potion && p.gcd <= 0 && (can || p.hp < p.maxHp * 0.3)) {
      if (int.potion.slot >= 0) padP['h' + int.potion.slot] = true; else SB.Game.useItem(int.potion.k, int.potion.id);
    } else if (int.skill && can && p.gcd <= 0) {
      padP['h' + int.skill.slot] = true; brain.castPress = G.time; brain.pend = int.skill.ground || int.skill.kind === 'proj' ? { aim: int.skill.aim, until: G.time + 0.32 } : null;
    }
  }
  if (brain.pend && p.act && p.act.type === 'skill') brain.pend = null;
  I.pad = pad;
  mode = int.mode; modeT = G.time;
}
function jig(mx, my, want, dt) {
  const p = G.p;
  if (brain.jig && G.time < brain.jig.until) return true; brain.jig = null;
  if (!want) { brain.stuckT = 0; brain.stuckPos = null; return false; }
  if (!brain.stuckPos) { brain.stuckPos = { x: p.x, y: p.y }; brain.stuckT = 0; return false; }
  brain.stuckT += dt;
  if (brain.stuckT >= 0.7) {
    const moved = Math.hypot(p.x - brain.stuckPos.x, p.y - brain.stuckPos.y); brain.stuckPos = { x: p.x, y: p.y }; brain.stuckT = 0;
    if (moved < 3 && !(p.act && p.act.type === 'attack')) {
      brain.stuckN = brain.stuckN.filter(t => G.time - t < 9); brain.stuckN.push(G.time); navS.force = true; Auto.stats.stuck++;
      const side = Math.random() < 0.5 ? 1 : -1, ang = Math.atan2(my, mx) + side * (Math.PI / 2 + Math.random() * 0.8);
      brain.jig = { x: Math.cos(ang), y: Math.sin(ang), until: G.time + 0.5 + Math.min(1, brain.stuckN.length * 0.25) };
      if (brain.stuckN.length >= 4) { if (autoTgt) brain.tgtBL.set(autoTgt, G.time + 8); if (lock && lockValid() && brain.stuckN.length >= 6) Auto.unlock(true); }
      return true;
    }
  }
  return false;
}
Auto.stats = { stuck: 0, casts: 0, dodges: 0 };

/* ================================================================= the per-frame hook (wraps SB.pollPad) */
function manualMoveKeys(I) { return !!(I.pad.left || I.pad.right || I.pad.up || I.pad.down || ['left', 'right', 'up', 'down'].some(a => I.down[SB.key(a)]) || I.down.ArrowUp || I.down.ArrowDown || I.down.ArrowLeft || I.down.ArrowRight); }
function setMouseWorld(I, pt) { I.mouse.x = pt.x - G.cam.x; I.mouse.y = pt.y - G.cam.y; mouseTouched = true; }
function frameHook() {
  const I = SB.input; if (!playing()) { return; }
  if (on && G.p.dead) setOn(false, 'dead');
  const ui = SB.UI, modal = ui && ui.modal, gmPause = SB.GM && SB.GM.isPaused && SB.GM.isPaused();
  if (modal === 'death' || gmPause || I._rebind) return; // auto-battle keeps fighting while windows are open
  const p = G.p;
  // dt (game time since the last hook run)
  let dt = G.time - lastGT; lastGT = G.time; if (!(dt >= 0)) dt = 0; dt = Math.min(dt, 0.05);
  // ---- hotkeys
  if (SB.keyPressed('auto')) Auto.toggle();
  if (SB.keyPressed('unlock')) { if (lock) Auto.unlock(); }
  const tabP = SB.keyPressed('lock');
  if (tabP) { const shift = I.down.ShiftLeft || I.down.ShiftRight; if (shift) { cycleLock(-1); delete I.pressed[SB.key('dodge')]; } else cycleLock(1); }
  if (SB.keyPressed('lockprev')) cycleLock(-1);
  if ((I.pressed.Escape || SB.keyPressed('menu')) && lock) { Auto.unlock(); delete I.pressed.Escape; delete I.pressed[SB.key('menu')]; }
  // ---- lock maintenance (dies / leaves / too far)
  if (lock && !lockValid()) { const wasDead = lock.dead; Auto.unlock(true); if (wasDead && on && AS().lockNext && !p.dead) { const nx = chooseTarget(candidates()); if (nx) Auto.lock(nx, true); } }
  // ---- hover (for the reticle) from the real mouse
  hover = null; if (realM.inside && !(modal)) { const w = { x: realM.x + G.cam.x, y: realM.y + G.cam.y }; hover = hitTest(w.x, w.y); }
  // ---- auto state transitions
  if (on) {
    if (p.dead) { setOn(false, 'dead'); }
    else if (safeZone()) { /* suspended in town */ mode = 'town'; }
  }
  const active = on && !p.dead && !safeZone();
  if (active) {
    if (manualMoveKeys(I)) {
      if (AS().manual === 'cancel') { setOn(false, 'manual'); }
      else { if (G.time >= pausedUntil) { toast(T('au_mpause'), '#cdb98e'); } pausedUntil = G.time + 1.5; anchor = { x: p.x, y: p.y }; navS.path = null; }
    }
  }
  const running = on && !p.dead && !safeZone() && G.time >= pausedUntil;
  if (on && !p.dead && !safeZone() && G.time < pausedUntil) { mode = 'pause'; }
  if (running) {
    let int; try { int = think(dt); } catch (err) { console.error('auto think', err); int = intent(); Auto.stats.errs = (Auto.stats.errs || 0) + 1; if (Auto.stats.errs > 40) setOn(false, 'err'); }
    applyIntent(I, int, dt); Auto.last = int;
    // mouse = aim point
    let aim = int.aim || (autoTgt ? { x: autoTgt.x, y: autoTgt.y } : null);
    if (lockValid() && !int.aim) aim = { x: lock.x, y: lock.y };
    if (aim) setMouseWorld(I, aim);
  } else if (lockValid()) {
    setMouseWorld(I, { x: lock.x, y: lock.y });
  }
}
const _poll = SB.pollPad;
SB.pollPad = function () { const r = _poll.apply(this, arguments); try { frameHook(); } catch (e) { console.error('auto hook', e); } return r; };
const _endFrame = SB.endFrameInput;
SB.endFrameInput = function () {
  if (mouseTouched) { mouseTouched = false; if (realM.inside) { SB.input.mouse.x = realM.x; SB.input.mouse.y = realM.y; } }
  return _endFrame.apply(this, arguments);
};

function setOn(v, why) {
  if (v === on) return on;
  if (v) {
    if (!playing() || G.p.dead) return false;
    if (safeZone()) { toast(T('au_town'), '#f88'); return false; }
    on = true; anchor = { x: G.p.x, y: G.p.y }; navS.path = null; pausedUntil = -1; brain.pend = null; bossWait = null;
    if (G.run && G.run.zone === 'dungeon' && G.run.rooms && G.run.rooms[G.run.room + 1] === 'boss') G.run._autoBossOk = true; // toggling again at the boss door = go in
    toast(T('au_on'), '#7f7');
  } else {
    on = false; autoTgt = null; brain.pend = null; bossWait = null; mode = 'idle';
    if (why === 'dead') toast(T('au_dead'), '#f88'); else if (why === 'manual') toast(T('au_mcancel'), '#cdb98e'); else if (playing()) toast(T('au_off'), '#ccc');
  }
  uiDirty = true; return on;
}
Auto.setOn = b => setOn(!!b);
Auto.toggle = () => setOn(!on);

/* ================================================================= rendering (world layer) */
function drawReticle(ctx, e, T0, col, soft) {
  const cx = Math.round(e.x), cy = Math.round(e.y + e.r * 0.9 + 1), rx = Math.round(e.r + (soft ? 5 : 9) + (soft ? 0 : Math.sin(T0 * 5) * 1)), ry = Math.max(4, Math.round(rx * 0.5));
  ctx.save(); ctx.lineCap = 'butt';
  const arcs = soft ? 2 : 4, len = soft ? 0.7 : 0.95, rot = T0 * (soft ? -1.2 : 1.7);
  if (!soft) { ctx.globalAlpha = 0.22; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 0.7; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke(); }
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass ? col : 'rgba(0,0,0,.85)'; ctx.lineWidth = pass ? (soft ? 1 : 2) : (soft ? 3 : 4); ctx.globalAlpha = pass ? (soft ? 0.85 : 1) : 0.9;
    for (let k = 0; k < arcs; k++) { const th = rot + k * Math.PI * 2 / arcs; ctx.beginPath(); ctx.ellipse(cx, cy, rx + (soft ? 0 : 2), ry + (soft ? 0 : 1), 0, th - len / 2, th + len / 2); ctx.stroke(); }
  }
  ctx.restore();
}
function drawArrow(ctx, e, T0, col) {
  const x = Math.round(e.x), y = Math.round(e.y - e.r * 2.3 - 17 + Math.sin(T0 * 6) * 1.5);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.beginPath(); ctx.moveTo(x - 5, y - 1); ctx.lineTo(x + 5, y - 1); ctx.lineTo(x, y + 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x - 3, y, 3, 1); ctx.restore();
}
const lockCol = e => e.kind === 'boss' ? '#ff6a3a' : e.elite ? '#ffb030' : '#ffd23f';
function drawFloor(ctx) {
  const T0 = G.time, hv = hover; const lk = lockValid() ? lock : null;
  if (hv && hv !== lk && hv !== autoTgt) drawReticle(ctx, hv, T0, 'rgba(255,255,255,.7)', true);
  if (on && autoTgt && autoTgt !== lk && !autoTgt.dead && G.ents.indexOf(autoTgt) >= 0) drawReticle(ctx, autoTgt, T0, '#ff7a5a', true);
}
function drawTop(ctx) {
  const T0 = G.time, lk = lockValid() ? lock : null;
  if (lk) { drawReticle(ctx, lk, T0, lockCol(lk), false); drawArrow(ctx, lk, T0, lockCol(lk)); }
  if (on && playing() && !G.p.dead && !safeZone()) {
    const p = G.p, pa = G.time < pausedUntil, a = 0.65 + 0.35 * Math.sin(T0 * 5);
    ctx.save(); ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center'; ctx.globalAlpha = pa ? 0.5 : a; const txt = pa ? 'AUTO II' : 'AUTO', x = Math.round(p.x), y = Math.round(p.y - 22);
    ctx.fillStyle = '#000'; ctx.fillText(txt, x + 1, y + 1); ctx.fillText(txt, x - 1, y + 1); ctx.fillStyle = pa ? '#cdb98e' : '#ffd23f'; ctx.fillText(txt, x, y); ctx.restore();
  }
  if (bossWait && on) { ctx.save(); ctx.strokeStyle = '#ff6a3a'; ctx.globalAlpha = 0.5 + 0.4 * Math.sin(T0 * 4); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(Math.round(bossWait.x), Math.round(bossWait.y), 12, 0, 6.28); ctx.stroke(); ctx.restore(); }
}
if (SB.FX && SB.FX.drawSkill) {
  const _ds = SB.FX.drawSkill;
  SB.FX.drawSkill = function (ctx, layer) {
    const r = _ds.apply(this, arguments);
    try { if (playing()) { if (layer === 'floor') drawFloor(ctx); else if (layer === 'top') drawTop(ctx); } } catch (e) { console.error('auto draw', e); }
    return r;
  };
}

/* ================================================================= HUD: auto button, target frame, settings popover */
const css = document.createElement('style');
css.textContent = `
#hbwrap{position:relative}
#autobar{position:absolute;left:0;bottom:calc(100% + 3px);display:flex;gap:3px;align-items:center;pointer-events:auto;white-space:nowrap}
#autobar .b{display:flex;align-items:center;gap:.3em;padding:.12em .5em;font-size:.78em;line-height:1.2}
#autobar .b img.ico{width:1.25em;height:1.25em}
#autobtn i{font-style:normal;font-size:.8em;color:#cdb98e;opacity:.85}
#autobtn.on{background:#6b4a1f;border-color:#e0b050;animation:autop 1.1s infinite}
#autobtn.on.paused{animation:none;opacity:.7}#autobtn.off-town{opacity:.5}
#autost{font-size:.72em;color:#e0cfa6;text-shadow:0 0 2px #000,0 0 2px #000;padding:0 .3em;max-width:9em;overflow:hidden;text-overflow:ellipsis}
#autolockb{max-width:12em;overflow:hidden;text-overflow:ellipsis}
@keyframes autop{0%,100%{box-shadow:0 0 0 1px #8a6a30,0 0 3px #fb4}50%{box-shadow:0 0 0 1px #ffd23f,0 0 11px #fa3}}
#tgtf{display:none;margin-top:.35em;padding:.3em .45em .3em .3em;gap:.45em;align-items:center;pointer-events:auto;position:relative}
#tgtf.show{display:flex}
#tgtf .tpor{width:3em;height:3em;flex:none;background:#0c0806;border:1px solid #000;box-shadow:inset 0 0 0 1px #4a3a28;display:flex;align-items:center;justify-content:center;overflow:hidden}
#tgtf .tpor img{max-width:100%;max-height:100%}
#tgtf .ti{min-width:0;flex:1}
#tgtf .tn{display:flex;align-items:center;gap:.3em;font-weight:700;font-size:.8em;text-shadow:0 1px 0 #000;white-space:nowrap}
#tgtf .tn .nm{overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}
#tgtf .tn .lv{font-weight:400;font-size:.85em;color:#cdb98e}
#tgtf .tn .x{background:none;border:0;color:#9c8f7a;cursor:pointer;padding:0 .2em;font-size:1em}#tgtf .tn .x:hover{color:#fff}
#tgtf .bar1{margin:2px 0;min-width:0;height:.85em}#tgtf .bar1 i{background:linear-gradient(#e33,#8a1010)}
#tgtf .tph{font-size:.66em;color:#ffb36b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#tgtf .tst{display:flex;flex-wrap:wrap;gap:2px;font-size:.66em;align-items:center;min-height:1.1em}#tgtf .tst img.ico{width:1.3em;height:1.3em}
#tgtf .tst .em{padding:0 .3em;border:1px solid;border-radius:2px;font-size:.95em}
#autopop{position:fixed;z-index:35;width:21.5em;max-width:94vw;max-height:calc(100vh - 9em);overflow:auto;padding:.45em .6em;pointer-events:auto;font-size:.8em;display:none}
#autopop.show{display:block}
#autopop .hd{display:flex;align-items:center;gap:.5em;font-weight:700;letter-spacing:.04em;border-bottom:1px solid #3a2d20;padding-bottom:.25em;margin-bottom:.3em}
#autopop .hd span{flex:1}#autopop .hd button{background:none;border:0;color:#e8dfd0;cursor:pointer;font-size:1.1em}
#autopop .r{display:flex;align-items:center;gap:.5em;margin:.22em 0;min-height:1.7em}#autopop .r>label:first-child,#autopop .r>span:first-child{flex:1}
#autopop .r input[type=range]{width:8em;accent-color:#e0b050}#autopop .r b{min-width:3.2em;text-align:right;font-weight:400;color:#ffd23f}
#autopop select{max-width:11.5em}
#autopop .ft{margin-top:.4em;color:#9c8f7a;font-size:.9em}
`;
document.head.appendChild(css);
const swordIc = () => (SB.Icons ? SB.Icons.url('ui:sword') : '');
function buildBar() {
  const wrap = $('hbwrap'); if (!wrap || $('autobar')) return;
  const bar = document.createElement('div'); bar.id = 'autobar';
  bar.innerHTML = `<button class="b sm" id="autobtn"><img class="ico" alt="" src="${swordIc()}"><span id="autolbl">${T('au_auto')}</span><i id="autokey"></i></button><button class="b sm" id="autogear" title="">⚙</button><span id="autost"></span><button class="b sm" id="autolockb" style="display:none"></button>`;
  wrap.insertBefore(bar, wrap.firstChild);
  $('autobtn').addEventListener('click', () => Auto.toggle());
  $('autobtn').addEventListener('contextmenu', e => { e.preventDefault(); togglePop(); });
  $('autogear').addEventListener('click', () => togglePop());
  $('autolockb').addEventListener('click', () => Auto.unlock());
}
function buildFrame() {
  const tl = $('tl'); if (!tl || $('tgtf')) return;
  const f = document.createElement('div'); f.id = 'tgtf'; f.className = 'pf';
  f.innerHTML = `<div class="tpor"><img id="tgtimg" alt=""></div><div class="ti"><div class="tn"><span class="ele" id="tgtele"></span><span class="nm" id="tgtnm"></span><span class="lv" id="tgtlv"></span><button class="x" id="tgtx">✕</button></div><div class="bar1"><i id="tgthp"></i><span id="tgthpt"></span></div><div class="bar1" style="height:.3em"><i id="tgtpo" style="background:#ffd23f"></i></div><div class="tph" id="tgtph"></div><div class="tst" id="tgtst"></div></div>`;
  tl.appendChild(f); $('tgtx').addEventListener('click', () => Auto.unlock());
}
let popOpen = false;
function togglePop(force) {
  const pop = $('autopop'); popOpen = force != null ? force : !popOpen;
  if (!pop) return; if (!popOpen) { pop.classList.remove('show'); return; }
  renderPop(); pop.classList.add('show'); positionPop();
}
function positionPop() {
  const pop = $('autopop'), b = $('autobtn'); if (!pop || !b) return; const r = b.getBoundingClientRect(), pw = pop.offsetWidth;
  pop.style.left = Math.max(6, Math.min(innerWidth - pw - 6, r.left)) + 'px'; pop.style.bottom = Math.max(6, innerHeight - r.top + 6) + 'px';
}
function renderPop() {
  const a = AS(), pop = $('autopop'); if (!pop) return;
  const opt = (v, cur, lab) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${T(lab)}</option>`;
  const chk = (k, lab) => `<div class="r"><label for="au_${k}">${T(lab)}</label><input type="checkbox" id="au_${k}" data-k="${k}" ${a[k] ? 'checked' : ''}></div>`;
  const rng = (k, lab, step, unit) => `<div class="r"><span>${T(lab)}</span><input type="range" data-k="${k}" min="${RNG[k][0]}" max="${RNG[k][1]}" step="${step}" value="${a[k]}"><b data-v="${k}">${a[k]}${unit}</b></div>`;
  const kl = x => SB.keyLabel(SB.key(x));
  pop.innerHTML = `<div class="hd"><span>${T('au_title')}</span><button data-act="reset" class="b sm" style="font-size:.8em">${T('au_reset')}</button><button data-act="close">✕</button></div>
  <div class="r"><span>${T('au_mode')}</span><select data-k="mode">${opt('aggr', a.mode, 'au_m_aggr')}${opt('def', a.mode, 'au_m_def')}</select></div>
  ${rng('acquire', 'au_acq', 20, 'px')}${chk('skills', 'au_skills')}
  <div class="r"><span>${T('au_ult')}</span><select data-k="ult">${opt('boss', a.ult, 'au_u_boss')}${opt('always', a.ult, 'au_u_always')}${opt('never', a.ult, 'au_u_never')}</select></div>
  ${rng('mpReserve', 'au_res', 5, '%')}${rng('hpPot', 'au_hp', 5, '%')}${rng('mpPot', 'au_mp', 5, '%')}${chk('dodge', 'au_dodge')}${chk('loot', 'au_loot')}${chk('roam', 'au_roam')}${chk('advance', 'au_adv')}${chk('bossStop', 'au_boss')}${chk('recall', 'au_recall')}
  <div class="r"><span>${T('au_man')}</span><select data-k="manual">${opt('pause', a.manual, 'au_man_p')}${opt('cancel', a.manual, 'au_man_c')}</select></div>
  ${rng('lockRange', 'au_lockr', 20, 'px')}${chk('lockNext', 'au_lockn')}
  <div class="ft">${T('au_keys', { a: kl('auto'), p: kl('lockprev'), u: kl('unlock') })}</div>`;
}
function buildPop() {
  if ($('autopop')) return; const pop = document.createElement('div'); pop.id = 'autopop'; pop.className = 'pf'; $('hud').appendChild(pop);
  const apply = (el) => {
    const k = el.dataset.k; if (!k) return; const a = AS();
    if (el.type === 'checkbox') a[k] = el.checked; else if (el.type === 'range') { a[k] = +el.value; const b = pop.querySelector(`[data-v="${k}"]`); if (b) b.textContent = el.value + (k === 'acquire' || k === 'lockRange' ? 'px' : '%'); } else a[k] = el.value;
    Object.assign(a, sanitize(a)); save();
  };
  pop.addEventListener('input', e => { if (e.target.type === 'range') apply(e.target); });
  pop.addEventListener('change', e => { if (e.target.type !== 'range') apply(e.target); });
  pop.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; if (b.dataset.act === 'close') togglePop(false); else if (b.dataset.act === 'reset') { SB.settings.auto = Object.assign({}, DEF); save(); renderPop(); } });
  document.addEventListener('mousedown', e => { if (!popOpen) return; if (e.target.closest && (e.target.closest('#autopop') || e.target.closest('#autobar'))) return; togglePop(false); });
}
let hudLast = {};
function hudFrame() {
  if (!playing()) return;
  buildBar(); buildFrame(); buildPop();
  const btn = $('autobtn'), p = G.p, town = safeZone(), paused = on && G.time < pausedUntil;
  if (btn) {
    btn.classList.toggle('on', on && !town); btn.classList.toggle('paused', paused); btn.classList.toggle('off-town', town);
    const key = SB.keyLabel(SB.key('auto')); if (hudLast.key !== key) { hudLast.key = key; $('autokey').textContent = key; $('autobtn').title = T('au_btn', { k: key }); $('autogear').title = T('au_gear'); $('autolockb').title = T('au_lockbtn', { k: SB.keyLabel(SB.key('unlock')) }); }
    const lg = SB.settings.lang; if (hudLast.lang !== lg) { hudLast.lang = lg; $('autolbl').textContent = T('au_auto'); hudLast.st = null; hudLast.lk = null; if (popOpen) renderPop(); }
    const st = on ? (town ? T('au_s_town') : paused ? T('au_s_pause') : T('au_s_' + (['fight', 'chase', 'loot', 'move', 'idle', 'dodge', 'door', 'wait', 'flee', 'kite'].includes(mode) ? mode : 'idle'))) : '';
    if (hudLast.st !== st) { hudLast.st = st; $('autost').textContent = st; $('autost').style.display = st ? '' : 'none'; }
    const lk = lockValid() ? lock : null, lt = lk ? '◎ ' + entName(lk) + ' ✕' : ''; if (hudLast.lk !== lt) { hudLast.lk = lt; const b = $('autolockb'); b.textContent = lt; b.style.display = lt ? '' : 'none'; }
  }
  // target frame
  const f = $('tgtf'); if (!f) return;
  const t = lockValid() ? lock : (on && autoTgt && !autoTgt.dead && G.ents.indexOf(autoTgt) >= 0 && !safeZone() ? autoTgt : null);
  if (!t) { if (hudLast.tshow) { hudLast.tshow = false; f.classList.remove('show'); } return; }
  if (!hudLast.tshow) { hudLast.tshow = true; f.classList.add('show'); }
  const key = t.kind === 'boss' ? t.bid : t.kind === 'bot' ? 'player_' + t.cls : t.kind === 'dummy' ? 'dummy' : t.id0;
  if (hudLast.tkey !== key + SB.settings.lang) { hudLast.tkey = key + SB.settings.lang; const img = $('tgtimg'); const u = SB.UI && SB.UI.portrait ? SB.UI.portrait(key, 3) : ''; img.src = u; img.style.display = u ? '' : 'none'; }
  const nm = entName(t) + (t.elite ? '' : ''), lvl = t.kind === 'boss' || t.kind === 'enemy' ? T('au_lv') + ' ' + t.lv : t.kind === 'bot' ? T('au_lv') + ' ' + ((t.st && t.st.lv) || '') : '';
  const col = t === lock ? lockCol(t) : '#ff7a5a';
  if (hudLast.tnm !== nm + lvl + col) { hudLast.tnm = nm + lvl + col; $('tgtnm').textContent = nm; $('tgtnm').style.color = t.kind === 'boss' ? '#ff9d6a' : t.elite ? D.ELITE_MODS[t.elite[0]].color : '#f1e6cf'; $('tgtlv').textContent = lvl; }
  const ele = (t.def && t.def.ele) || 'phys'; if (hudLast.tele !== ele && SB.Icons) { hudLast.tele = ele; $('tgtele').innerHTML = `<img class="ico s" alt="" src="${SB.Icons.url('ele:' + ele)}">`; }
  const hp = Math.max(0, t.hp), inf = t.kind === 'dummy'; const hv = inf ? 1 : hp / t.maxHp;
  const hs = inf ? '∞' : Math.ceil(hp) + ' / ' + t.maxHp; if (hudLast.thp !== hs) { hudLast.thp = hs; $('tgthp').style.width = (Math.round(hv * 1000) / 10) + '%'; $('tgthpt').textContent = hs; }
  const po = t.poiseMax ? U.clamp(t.poise / t.poiseMax, 0, 1) : 0, pov = Math.round(po * 100); if (hudLast.tpo !== pov) { hudLast.tpo = pov; $('tgtpo').style.width = pov + '%'; $('tgtpo').parentNode.style.display = t.poiseMax ? '' : 'none'; }
  let ph = ''; if (t.kind === 'boss') { const b = D.BOSSES[t.bid]; if (b && b.phases && b.phases[t.ai.phase]) ph = '☠ ' + N(b.phases[t.ai.phase].name) + ' (' + (t.ai.phase + 1) + '/' + b.phases.length + ')'; }
  if (hudLast.tph !== ph) { hudLast.tph = ph; $('tgtph').textContent = ph; $('tgtph').style.display = ph ? '' : 'none'; }
  let sh = ''; if (SB.Icons) { for (const k in (t.status || {})) if (t.status[k]) sh += `<img class="ico" alt="" title="${k}" src="${SB.Icons.url('status:' + k)}">`; if (t.barrier > 0) sh += `<img class="ico" alt="" src="${SB.Icons.url('status:guard')}">`; if (t.broken > 0 || t.stun > 0) sh += `<img class="ico" alt="" src="${SB.Icons.url('status:stun')}">`; }
  if (t.elite) sh += t.elite.map(m => `<span class="em" style="color:${D.ELITE_MODS[m].color}">${E(N(D.ELITE_MODS[m].name))}</span>`).join('');
  if (hudLast.tst !== sh) { hudLast.tst = sh; $('tgtst').innerHTML = sh; $('tgtst').style.display = sh ? '' : 'none'; }
}
if (SB.UI) {
  const _uf = SB.UI.frame;
  SB.UI.frame = function (dt) { const r = _uf.apply(this, arguments); try { hudFrame(); } catch (e) { console.error('auto hud', e); } return r; };
}
window.addEventListener('resize', () => { if (popOpen) positionPop(); });

/* reset runtime state whenever a new character is loaded / zone entered */
if (SB.Game && SB.Game.enterZone) {
  const _ez = SB.Game.enterZone;
  SB.Game.enterZone = function () { lock = null; lockMap = null; autoTgt = null; navS = { path: null, idx: 0, gx: 0, gy: 0, t: -9, force: false, failT: -9 }; brain.pend = null; brain.tgtBL.clear(); brain.lootBL.clear(); bossWait = null; const r = _ez.apply(this, arguments); if (playing()) anchor = { x: G.p.x, y: G.p.y }; return r; };
}
if (SB.Game && SB.Game.nextRoom) {
  const _nr = SB.Game.nextRoom;
  SB.Game.nextRoom = function () { const r = _nr.apply(this, arguments); lock = null; lockMap = null; autoTgt = null; navS.path = null; brain.pend = null; bossWait = null; if (playing()) anchor = { x: G.p.x, y: G.p.y }; return r; };
}
if (SB.Game && SB.Game.start) {
  const _st = SB.Game.start;
  SB.Game.start = function () { on = false; lock = null; autoTgt = null; return _st.apply(this, arguments); };
}
})();
