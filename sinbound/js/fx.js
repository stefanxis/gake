/* SINBOUND — visual effects: sprite-sheet FX (assets/fx, baked from pixelfx, MIT), particles, pixel damage numbers,
   status auras, loot beams, telegraph styling, level-up / portal / lightning procedurals. Visual only. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, G = SB.G = SB.G || {};
const FX = SB.FX = { list: [], imgs: {}, loaded: 0, failed: 0, total: 0 };
const PALNAME = { phys: 'phys', fire: 'fire', ice: 'ice', lightning: 'electric', dark: 'shadow', light: 'holy', poison: 'poison' };
const BURSTNAME = { phys: 'arcane', fire: 'fire', ice: 'ice', lightning: 'electric', dark: 'shadow', light: 'holy', poison: 'poison' };
const ELEC = { phys: '#e8e8f0', fire: '#ff8a3d', ice: '#8fe3ff', lightning: '#ffe94d', dark: '#b06cff', light: '#fff3b0', poison: '#8ee05a' };
const RCOL = ['', '#bdbdbd', '#5ec26a', '#4aa3ff', '#b05cff', '#ff9d2e', '#ff4d6d', '#ffe066'];
FX.RCOL = RCOL;

/* ---------- quality ---------- */
// 0 = low (no sheets except big ones), 1 = medium, 2 = high
FX.q = () => { const s = SB.settings; if (s.particles === false) return 0; const q = s.quality; return q === 'low' ? 0 : q === 'med' ? 1 : 2; };

/* ---------- preload sheets (never throws; a failed image just disables that effect) ---------- */
FX.load = function () {
  const man = SB.FXMAN || {}; FX.total = Object.keys(man).length;
  for (const k in man) {
    const im = new Image();
    im.onload = () => { FX.loaded++; };
    im.onerror = () => { FX.failed++; delete FX.imgs[k]; };
    im.src = 'assets/fx/' + k + '.png';
    FX.imgs[k] = im;
  }
};
const ready = k => { const im = FX.imgs[k]; return im && im.complete && im.naturalWidth > 0 && SB.FXMAN && SB.FXMAN[k]; };

/* ---------- sheet effects ---------- */
// o: {flip, add (default true), speed, delay, follow (entity), ox, oy, hold (loop for N sec), alpha}
FX.sheet = function (name, x, y, o) {
  o = o || {}; if (!ready(name)) return null;
  if (FX.list.length > 28) FX.list.shift();
  const m = SB.FXMAN[name], f = { name, m, x, y, t: -(o.delay || 0), flip: !!o.flip, add: o.add !== false, speed: o.speed || 1, follow: o.follow, ox: o.ox || 0, oy: o.oy || 0, hold: o.hold || 0, alpha: o.alpha == null ? 1 : o.alpha, layer: o.layer || 'top', scale: o.scale || 1, rot: o.rot || 0 };
  FX.list.push(f); return f;
};
FX.update = function (dt) {
  for (let i = FX.list.length - 1; i >= 0; i--) {
    const f = FX.list[i]; f.t += dt * f.speed;
    if (f.follow) { if (f.follow.dead && !f.hold) f.t = 99; f.x = f.follow.x + f.ox; f.y = f.follow.y + f.oy; }
    const dur = f.m.n / f.m.fps;
    if (f.m.loop ? (f.hold ? f.t > f.hold : f.t > dur * 2) : f.t > dur) FX.list.splice(i, 1);
  }
  for (let i = FX.corpses.length - 1; i >= 0; i--) { const c = FX.corpses[i]; c.t += dt; if (c.t > c.life) FX.corpses.splice(i, 1); }
  FX.ambient(dt);
};
FX.drawSheets = function (ctx, layer) {
  for (const f of FX.list) {
    if (f.t < 0 || f.layer !== (layer || 'top')) continue;
    const m = f.m, im = FX.imgs[f.name]; let fr = Math.floor(f.t * m.fps); if (m.loop) fr %= m.n; else fr = Math.min(m.n - 1, fr);
    const sx = (fr % m.cols) * m.w, sy = Math.floor(fr / m.cols) * m.h;
    ctx.save(); if (f.add) ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = f.alpha;
    ctx.translate(Math.round(f.x), Math.round(f.y)); if (f.rot) ctx.rotate(f.rot); else if (f.flip) ctx.scale(-1, 1);
    const sc = f.scale; ctx.drawImage(im, sx, sy, m.w, m.h, -m.px * sc, -m.py * sc, m.w * sc, m.h * sc);
    ctx.restore();
  }
};

/* ---------- particles (G.parts) ---------- */
// kinds: spark (fast, short), ember (rises), shard (falls), bubble (rises slow), dust, blood, glow
FX.spawn = function (x, y, col, n, spd, life, kind, size) {
  if (!SB.settings.particles) return; const cap = FX.q() === 2 ? 260 : FX.q() === 1 ? 140 : 60;
  for (let i = 0; i < n && G.parts.length < cap; i++) {
    const a = Math.random() * 6.283, s = (0.3 + Math.random() * 0.7) * (spd || 60);
    const q = { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: (0.5 + Math.random() * 0.5) * (life || 0.5), c: col, k: kind || 'spark', sz: size || (Math.random() < 0.25 ? 3 : 2), g: 0, d: 0.94 };
    if (q.k === 'ember') { q.g = -70; q.d = 0.96; q.vy -= 20; } else if (q.k === 'shard') { q.g = 160; q.d = 0.95; q.vy -= 40; }
    else if (q.k === 'bubble') { q.g = -30; q.d = 0.9; q.sz = 2; } else if (q.k === 'dust') { q.d = 0.9; q.sz = 3; q.a0 = 0.45; } else if (q.k === 'blood') { q.g = 220; q.d = 0.97; }
    G.parts.push(q);
  }
};
FX.updateParts = function (dt) {
  for (let i = G.parts.length - 1; i >= 0; i--) { const q = G.parts[i]; q.t -= dt; q.vy += (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; const d = Math.pow(q.d || 0.94, dt * 60); q.vx *= d; q.vy *= d; q.life0 = q.life0 || q.t; if (q.t <= 0) G.parts.splice(i, 1); }
};
FX.drawParts = function (ctx) {
  for (const q of G.parts) {
    const a = Math.min(1, q.t * 2.5) * (q.a0 || 1); ctx.globalAlpha = a; const x = Math.round(q.x), y = Math.round(q.y), s = q.sz;
    if (q.k === 'spark') { ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 1, 1); ctx.fillStyle = q.c; ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
    else if (q.k === 'dust') { ctx.fillStyle = q.c; ctx.fillRect(x, y, s, s - 1); }
    else if (q.k === 'bubble') { ctx.fillStyle = q.c; ctx.fillRect(x, y, 2, 2); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, 1, 1); }
    else { ctx.fillStyle = q.c; ctx.fillRect(x, y, s, s); if (s > 2) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(x, y, 1, 1); } }
  }
  ctx.globalAlpha = 1;
};

/* ---------- pixel damage numbers ---------- */
const GL = { '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001001010010', '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '-': '000000111000000', '!': '010010010000010', '%': '101001010100101', 'k': '101101110101101', 'g': '011101011001110' };
const nc = new Map();
function numSprite(txt, col, s) {
  const key = txt + '|' + col + '|' + s; let c = nc.get(key); if (c) return c;
  const w = txt.length * 4 * s + 2 + 2 * s, h = 5 * s + 2 + 2 * s; c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  const o = s; // outline thickness
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < txt.length; i++) {
      const gl = GL[txt[i]]; if (!gl) continue;
      for (let k = 0; k < 15; k++) if (gl[k] === '1') {
        const px = o + 1 + i * 4 * s + (k % 3) * s, py = o + 1 + Math.floor(k / 3) * s;
        if (pass === 0) { g.fillStyle = '#000'; for (let dx = -o; dx <= o; dx += o) for (let dy = -o; dy <= o; dy += o) g.fillRect(px + dx, py + dy, s, s); }
        else if (pass === 1) { g.fillStyle = col; g.fillRect(px, py, s, s); }
        else { g.fillStyle = 'rgba(255,255,255,.55)'; if (Math.floor(k / 3) === 0) g.fillRect(px, py, s, Math.max(1, s >> 1)); }
      }
    }
  }
  if (nc.size > 400) nc.clear(); nc.set(key, c); return c;
}
const isNum = t => /^[0-9+\-!%kg]+$/.test(t);
FX.drawTexts = function (ctx) {
  ctx.textAlign = 'center';
  for (const t of G.texts) {
    const age = (t.max || 0.9) - t.t, pop = age < 0.12 ? 1 + (0.12 - age) * 5 : 1, a = Math.min(1, t.t * 2.5);
    ctx.globalAlpha = a; const x = Math.round(t.x), y = Math.round(t.y);
    if (isNum(t.txt)) {
      const s = t.big ? 2 : 1, sp = numSprite(t.txt, t.col, s), w = Math.round(sp.width * pop), h = Math.round(sp.height * pop);
      ctx.drawImage(sp, x - (w >> 1), y - h, w, h);
    } else {
      ctx.font = (t.big ? 'bold 9px' : 'bold 8px') + ' sans-serif'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5; ctx.strokeText(t.txt, x, y); ctx.fillStyle = t.col; ctx.fillText(t.txt, x, y);
    }
  }
  ctx.globalAlpha = 1;
};

/* ---------- hit / kill / skill hooks (called from combat.js) ---------- */
FX.onHit = function (att, tgt, ele, crit, reaction, d, sk) {
  const q = FX.q(); if (!q) return;
  if (sk && FX.skillHit) FX.skillHit(att, tgt, ele, crit, sk);
  const pl = tgt.kind === 'player';
  const nm = pl ? 'hit_phys' : 'hit_' + (PALNAME[ele] || 'phys');
  const flip = att && att.x > tgt.x;
  if (crit && !pl && att && att.kind === 'player') FX.sheet('crit', tgt.x, tgt.y + 6, { flip });
  else if (q >= 1 || d > 0) FX.sheet(nm, tgt.x, tgt.y + 6, { flip });
  if (reaction) FX.sheet('burst_' + (BURSTNAME[ele] || 'arcane'), tgt.x, tgt.y + 22, { speed: 1.5 });
  if (q === 2) FX.spawn(tgt.x, tgt.y, pl ? '#c33' : (ELEC[ele] || '#fff'), crit ? 8 : 4, 70, 0.5, pl || ele === 'phys' ? 'blood' : (ele === 'fire' ? 'ember' : ele === 'ice' ? 'shard' : 'spark'));
};
FX.onKill = function (e, boss) {
  const q = FX.q();
  if (q) FX.sheet(boss ? 'boom_dark' : 'poof', e.x, e.y + (boss ? 24 : 10), { speed: boss ? 0.8 : 1.4 });
  if (q === 2) FX.spawn(e.x, e.y, (e.def && e.def.pal && e.def.pal[0]) || '#aaa', boss ? 30 : 8, 90, 0.7, 'dust');
};
FX.skill = function (a, kind, ele, x, y, ang, r, id) {
  const q = FX.q(), pn = BURSTNAME[ele] || 'arcane';
  if (kind === 'nova') { FX.sheet('burst_' + pn, x, y + 30, { speed: 1.9 }); }
  else if (kind === 'ground') {
    const nm = ele === 'fire' ? 'boom_fire' : ele === 'dark' ? 'boom_dark' : ele === 'ice' ? 'shatter' : ele === 'light' ? 'smite' : ele === 'poison' ? 'acid' : ele === 'lightning' ? 'zap' : 'burst_' + pn;
    FX.sheet(nm, x, y + 26, { speed: 1.5, delay: 0.05 });
  }
  else if (kind === 'buff') { FX.sheet('heal', x, y + 16, { speed: 1.8 }); }
  if (id && /^sin_/.test(id)) FX.sheet('burst_' + pn, x, y + 30, { speed: 1.6 });
};
// procedural lightning bolt between two points (world coords), lasts t seconds
FX.bolt = function (x1, y1, x2, y2, col, t) { FX.bolts.push({ x1, y1, x2, y2, col: col || '#ffe94d', t: t || 0.2, max: t || 0.2, seed: (Math.random() * 1000) | 0 }); };
FX.bolts = [];
FX.drawBolts = function (ctx, dt) {
  for (let i = FX.bolts.length - 1; i >= 0; i--) {
    const b = FX.bolts[i]; b.t -= dt; if (b.t <= 0) { FX.bolts.splice(i, 1); continue; }
    const n = Math.max(3, Math.round(Math.hypot(b.x2 - b.x1, b.y2 - b.y1) / 8)); let px = b.x1, py = b.y1; const pts = [[px, py]];
    for (let k = 1; k <= n; k++) { const f = k / n, j = k === n ? 0 : (Math.sin((b.seed + k * 37 + Math.floor(G.time * 40) * 13)) * 5); pts.push([b.x1 + (b.x2 - b.x1) * f + j * (b.y2 - b.y1) / 40, b.y1 + (b.y2 - b.y1) * f - j * (b.x2 - b.x1) / 40]); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, b.t / b.max * 1.5);
    for (let pass = 0; pass < 3; pass++) {
      ctx.strokeStyle = pass === 0 ? b.col : pass === 1 ? '#fff' : b.col; ctx.lineWidth = pass === 0 ? 4 : pass === 1 ? 1 : 2; ctx.globalAlpha *= pass === 0 ? 0.35 : 1;
      ctx.beginPath(); ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1])); for (let k = 1; k < pts.length; k++) ctx.lineTo(Math.round(pts[k][0]), Math.round(pts[k][1])); ctx.stroke();
    }
    ctx.restore();
  }
};

/* ---------- crescents (melee arcs) drawn as stepped pixel bands ---------- */
FX.drawArc = function (ctx, f) {
  const a = f.t / f.max, prog = 1 - a, half = f.arc * Math.PI / 360, N = 14, r0 = f.r * 0.55, r1 = f.r * (0.9 + 0.15 * prog);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(Math.round(f.x), Math.round(f.y));
  const sweep = Math.min(1, prog * 2.4 + 0.15);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1); if (u > sweep) break; const ang = f.ang - half + u * half * 2, w = Math.sin(u * Math.PI), tail = 1 - Math.max(0, (sweep - u)) * 1.4;
    if (tail <= 0) continue; ctx.globalAlpha = Math.min(1, a * 1.6) * tail;
    const rr0 = r0 + (r1 - r0) * 0.35 * (1 - w), rr1 = r1 - (r1 - r0) * 0.12 * (1 - w);
    for (let rr = rr0; rr <= rr1; rr += 2) { ctx.fillStyle = rr > rr1 - 3 ? '#fff' : f.col; ctx.fillRect(Math.round(Math.cos(ang) * rr), Math.round(Math.sin(ang) * rr), 2, 2); }
  }
  ctx.restore();
};

/* ---------- corpses: visual-only death animation (never part of G.ents, so room-clear logic is unaffected) ---------- */
FX.corpses = [];
FX.addCorpse = function (e, boss) {
  if (!SB.Sprites || !SB.Sprites.info(e.key || (e.def && e.def.id) || e.id)) return;
  FX.corpses.push({ key: e.key || (e.def && e.def.id) || e.id, x: e.x, y: e.y, flip: e.face != null && Math.cos(e.face) < 0, t: 0, life: boss ? 3.2 : 1.6 });
};
FX.drawCorpses = function (ctx) {
  for (const c of FX.corpses) { const a = c.t > c.life - 0.6 ? Math.max(0, (c.life - c.t) / 0.6) : 1; ctx.globalAlpha = a; SB.Sprites.draw(ctx, c.key, 'death', c.t, c.x, c.y, c.flip, false); }
  ctx.globalAlpha = 1;
};

/* ---------- status auras (procedural, time-based, cheap) ---------- */
const SC = { burn: '#ff8a3d', freeze: '#8fe3ff', shock: '#ffe94d', poison: '#8ee05a', curse: '#b06cff', slow: '#7fb4ff', stun: '#ffe066' };
FX.aura = function (ctx, e, T) {
  if (!e.status || e.dead) return; const r = e.r || 6, top = (e.sh || r * 2.2) ;
  for (const s in e.status) {
    const c = SC[s]; if (!c) continue;
    if (s === 'burn') { for (let i = 0; i < 3; i++) { const ph = (T * 1.8 + i * 0.33) % 1, x = e.x + Math.sin(i * 7 + ph * 5) * r * 0.6, y = e.y - ph * top; ctx.globalAlpha = 1 - ph; ctx.fillStyle = ph < 0.4 ? '#ffe9a0' : c; ctx.fillRect(Math.round(x), Math.round(y), 2, 3 - (ph > 0.6 ? 1 : 0)); } }
    else if (s === 'freeze') { ctx.globalAlpha = 0.5; ctx.fillStyle = '#bfefff'; ctx.fillRect(Math.round(e.x - r), Math.round(e.y - top * 0.8), Math.round(r * 2), Math.round(top)); ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(e.x - r), Math.round(e.y - top * 0.8), Math.round(r * 2), 1); ctx.fillRect(Math.round(e.x - r), Math.round(e.y - top * 0.8), 1, Math.round(top)); ctx.fillStyle = c; ctx.fillRect(Math.round(e.x + r - 1), Math.round(e.y - top * 0.8), 1, Math.round(top)); }
    else if (s === 'shock') { if (Math.floor(T * 14) % 3 === 0) { const a = T * 50; ctx.globalAlpha = 1; ctx.fillStyle = c; for (let i = 0; i < 3; i++) { ctx.fillRect(Math.round(e.x + Math.sin(a + i * 2.1) * r), Math.round(e.y - top * 0.5 + Math.cos(a * 1.3 + i) * top * 0.4), 1, 3); ctx.fillRect(Math.round(e.x + Math.sin(a + i * 2.1) * r) - 1, Math.round(e.y - top * 0.5 + Math.cos(a * 1.3 + i) * top * 0.4) + 1, 3, 1); } } }
    else if (s === 'poison') { for (let i = 0; i < 3; i++) { const ph = (T * 0.9 + i * 0.37) % 1, x = e.x + Math.sin(i * 3 + ph * 4) * r * 0.7, y = e.y - ph * top; ctx.globalAlpha = 1 - ph; ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); ctx.fillStyle = '#d6ffb0'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1); } }
    else if (s === 'curse') { for (let i = 0; i < 4; i++) { const a = T * 2.5 + i * 1.571; ctx.globalAlpha = 0.9; ctx.fillStyle = i % 2 ? c : '#e0b0ff'; ctx.fillRect(Math.round(e.x + Math.cos(a) * (r + 3)), Math.round(e.y - top * 0.4 + Math.sin(a) * 3), 2, 2); } }
    else if (s === 'slow') { ctx.globalAlpha = 0.6; ctx.strokeStyle = c; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.6, r + 2 + Math.sin(T * 4) * 1.5, 3, 0, 0, 6.283); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (e.stun > 0 || e.broken > 0) { for (let i = 0; i < 3; i++) { const a = T * 6 + i * 2.094; ctx.fillStyle = '#ffe066'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 6), Math.round(e.y - top - 2 + Math.sin(a) * 2), 2, 2); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(e.x + Math.cos(a) * 6), Math.round(e.y - top - 2 + Math.sin(a) * 2), 1, 1); } }
};

/* ---------- ambient fx timers (portals, loot motes) ---------- */
FX.ambient = function () { };

/* ---------- loot beam + ground item (uses icons when available) ---------- */
FX.drawLoot = function (ctx, l, T) {
  const it = l.it, bob = Math.round(Math.sin(T * 4 + l.x) * 1.5);
  let col = '#8fd', ikey = null, rar = 0;
  if (it.kind === 'gear') { rar = it.rar; col = RCOL[rar]; ikey = (it.uid_unique || it.uniq) ? 'unique:' + (it.uniq || it.uid_unique) : 'item:' + it.base; }
  else if (it.kind === 'mat') { ikey = 'mat:' + it.id; col = '#8fd'; }
  else { ikey = 'con:' + it.id; col = (D.CONS[it.id] && D.CONS[it.id].col) || '#fff'; }
  // beam
  if (rar >= 3 || it.kind === 'gear' && rar >= 2) {
    const h = 14 + rar * 6, w = rar >= 5 ? 4 : 2; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, l.y - h, 0, l.y); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); ctx.globalAlpha = 0.55 + 0.15 * Math.sin(T * 5 + l.x); ctx.fillStyle = g; ctx.fillRect(Math.round(l.x - w / 2), Math.round(l.y - h), w, h);
    ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(l.x), Math.round(l.y - h * 0.6), 1, Math.round(h * 0.6));
    for (let i = 0; i < 3; i++) { const ph = (T * 0.8 + i * 0.33 + l.x * 0.1) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = col; ctx.fillRect(Math.round(l.x + Math.sin(i * 5 + ph * 6) * 5), Math.round(l.y - ph * h), 1, 2); }
    ctx.restore();
  }
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(Math.round(l.x - 4), Math.round(l.y + 3), 8, 2);
  const ic = SB.Icons && SB.Icons.get(ikey);
  if (ic && it.kind === 'gear') { ctx.drawImage(ic, Math.round(l.x - 8), Math.round(l.y - 14 + bob)); if (rar >= 2) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.2 * Math.sin(T * 6 + l.x); ctx.fillStyle = col; ctx.fillRect(Math.round(l.x - 8), Math.round(l.y - 14 + bob), 16, 1); ctx.restore(); } }
  else if (ic) { ctx.drawImage(ic, 0, 0, 16, 16, Math.round(l.x - 5), Math.round(l.y - 9 + bob), 10, 10); }
  else { ctx.fillStyle = col; ctx.fillRect(Math.round(l.x - 3), Math.round(l.y - 3 + bob), 6, 6); }
};

/* ---------- portals / chests ---------- */
FX.drawPortal = function (ctx, pt, T) {
  const x = Math.round(pt.x), y = Math.round(pt.y);
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x - 12, y + 10, 24, 3);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { const rr = 14 - i * 2.5, a = 0.18 + i * 0.07; ctx.fillStyle = i % 2 ? 'rgba(120,90,255,' + a + ')' : 'rgba(190,150,255,' + a + ')'; ctx.beginPath(); ctx.ellipse(x, y - 2, rr * 0.62, rr, 0, 0, 6.283); ctx.fill(); }
  for (let i = 0; i < 10; i++) { const a = T * 2.4 + i * 0.628, rr = 4 + (i % 3) * 3 + Math.sin(T * 3 + i) * 1.5; ctx.fillStyle = i % 2 ? '#d9c8ff' : '#9a7bff'; ctx.fillRect(Math.round(x + Math.cos(a) * rr * 0.62), Math.round(y - 2 + Math.sin(a) * rr), 1, 2); }
  ctx.globalAlpha = 0.9; ctx.strokeStyle = '#e8dcff'; ctx.beginPath(); ctx.ellipse(x, y - 2, 9, 14, 0, 0, 6.283); ctx.stroke();
  ctx.restore();
};
FX.drawChest = function (ctx, ch, T) {
  const x = Math.round(ch.x), y = Math.round(ch.y), o = ch.open;
  ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x - 8, y + 4, 16, 3);
  ctx.fillStyle = '#12100e'; ctx.fillRect(x - 8, y - 8, 16, 13);
  ctx.fillStyle = o ? '#4a3a1c' : '#8a5a22'; ctx.fillRect(x - 7, y - 7, 14, 11);
  ctx.fillStyle = o ? '#2a1f0e' : '#a8702c'; ctx.fillRect(x - 7, y - 7, 14, 4);
  ctx.fillStyle = o ? '#6a5528' : '#c9a227'; ctx.fillRect(x - 7, y - 4, 14, 1); ctx.fillRect(x - 1, y - 6, 2, 8);
  ctx.fillStyle = '#fff3b0'; if (!o) { ctx.fillRect(x - 6, y - 7, 2, 1); ctx.fillRect(x - 1, y - 2, 2, 2); } else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.3 * Math.sin(T * 3); ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x - 6, y - 12, 12, 3); ctx.restore(); }
};

/* ---------- telegraphs: pixel-hatched warning fields ---------- */
FX.drawTele = function (ctx, tl, T) {
  const pr = 1 - tl.t / tl.dur, foe = tl.own.team === 1;
  const fill = foe ? 'rgba(255,50,30,' + (0.10 + pr * 0.22) + ')' : 'rgba(255,255,255,' + (0.05 + pr * 0.12) + ')';
  const edge = foe ? (pr > 0.75 && Math.floor(T * 14) % 2 ? '#fff' : '#ff6a4a') : (tl.trap ? '#9f6' : '#e8e8f0');
  ctx.fillStyle = fill; ctx.strokeStyle = edge;
  const hatch = (clip) => { ctx.save(); clip(); ctx.clip(); ctx.globalAlpha = 0.5; ctx.strokeStyle = foe ? 'rgba(255,120,90,.6)' : 'rgba(255,255,255,.35)'; ctx.beginPath(); const R = (tl.r || 60) + 8; for (let i = -R; i < R; i += 5) { ctx.moveTo(tl.x + i, tl.y - R); ctx.lineTo(tl.x + i + R, tl.y + R); } ctx.stroke(); ctx.restore(); };
  if (tl.shape === 'circle') {
    ctx.beginPath(); ctx.arc(tl.x, tl.y, tl.r, 0, 6.283); ctx.fill(); hatch(() => { ctx.beginPath(); ctx.arc(tl.x, tl.y, tl.r * pr, 0, 6.283); }); ctx.beginPath(); ctx.arc(tl.x, tl.y, tl.r, 0, 6.283); ctx.setLineDash([3, 2]); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(tl.x, tl.y, Math.max(1, tl.r * pr), 0, 6.283); ctx.stroke();
    if (tl.trap) { ctx.fillStyle = '#9f6'; ctx.fillRect(Math.round(tl.x) - 2, Math.round(tl.y) - 2, 4, 4); ctx.fillStyle = '#12100e'; ctx.fillRect(Math.round(tl.x) - 1, Math.round(tl.y) - 1, 2, 2); }
  } else if (tl.shape === 'cone') {
    ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.arc(tl.x, tl.y, tl.r, tl.ang - tl.arc * Math.PI / 360, tl.ang + tl.arc * Math.PI / 360); ctx.closePath(); ctx.fill(); ctx.setLineDash([3, 2]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(tl.x, tl.y); ctx.arc(tl.x, tl.y, tl.r * pr, tl.ang - tl.arc * Math.PI / 360, tl.ang + tl.arc * Math.PI / 360); ctx.closePath(); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  } else {
    ctx.save(); ctx.translate(tl.x, tl.y); ctx.rotate(tl.ang); const w = tl.w || 6; ctx.fillRect(0, -w, tl.r, w * 2); ctx.setLineDash([3, 2]); ctx.strokeRect(0, -w, tl.r, w * 2); ctx.setLineDash([]); ctx.globalAlpha = 0.35; ctx.fillRect(0, -w, tl.r * pr, w * 2); ctx.restore(); ctx.globalAlpha = 1;
  }
};

/* ---------- projectiles ---------- */
FX.drawProj = function (ctx, q, T) {
  const foe = q.team === 1, x = Math.round(q.x), y = Math.round(q.y);
  if (q.kind === 'arrow') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(q.ang);
    ctx.globalAlpha = 0.35; ctx.fillStyle = q.col; ctx.fillRect(-14, 0, 9, 1);
    ctx.globalAlpha = 1; ctx.fillStyle = '#8a6a3a'; ctx.fillRect(-6, 0, 9, 1); ctx.fillStyle = '#d8dde2'; ctx.fillRect(3, -1, 3, 3); ctx.fillRect(6, 0, 1, 1);
    ctx.fillStyle = foe ? '#e44' : '#e8e8f0'; ctx.fillRect(-7, -1, 2, 1); ctx.fillRect(-7, 1, 2, 1); ctx.restore(); return;
  }
  const ele = (q.o && q.o.ele) || 'phys', R = q.r + (foe ? 1 : 0);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.25; ctx.fillStyle = q.col; ctx.beginPath(); ctx.arc(x, y, R + 3, 0, 6.283); ctx.fill();
  ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
  ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2);
  // trail
  for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 0.5 - i * 0.12; ctx.fillStyle = q.col; ctx.fillRect(Math.round(x - Math.cos(q.ang) * i * 3 - 1), Math.round(y - Math.sin(q.ang) * i * 3 - 1), 2, 2); }
  ctx.restore();
};

/* ---------- level-up / perfect-dodge / misc ---------- */
FX.levelUp = function (x, y) { FX.sheet('burst_holy', x, y + 30, { speed: 1.4 }); FX.spawn(x, y, '#ffe066', 30, 120, 1, 'ember'); G.pillar = { x, y, t: 1.2, max: 1.2 }; };
FX.drawPillar = function (ctx, dt) {
  const p = G.pillar; if (!p) return; p.t -= dt; if (p.t <= 0) { G.pillar = null; return; }
  const a = p.t / p.max, h = 120 * (1 - a * a * 0.3); ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createLinearGradient(0, p.y - h, 0, p.y + 4); g.addColorStop(0, 'rgba(255,224,102,0)'); g.addColorStop(1, 'rgba(255,224,102,' + (0.7 * a) + ')'); ctx.fillStyle = g; const w = Math.round(10 * a + 2); ctx.fillRect(Math.round(p.x - w / 2), Math.round(p.y - h), w, Math.round(h + 4));
  ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(p.x - 1), Math.round(p.y - h * 0.8), 2, Math.round(h * 0.8)); ctx.restore();
};
FX.perfectDodge = function (x, y) { FX.sheet('burst_ice', x, y + 26, { speed: 2.4 }); FX.spawn(x, y, '#9ff', 14, 90, 0.5, 'spark'); };
// afterimage trail for dash/dodge: caller pushes ghosts; they fade quickly
FX.ghosts = [];
FX.addGhost = function (key, state, t, x, y, flip, col) { if (FX.ghosts.length < 24) FX.ghosts.push({ key, state, t, x, y, flip, a: 0.55, col }); };
FX.drawGhosts = function (ctx, dt) {
  for (let i = FX.ghosts.length - 1; i >= 0; i--) { const g = FX.ghosts[i]; g.a -= dt * 2.6; if (g.a <= 0) { FX.ghosts.splice(i, 1); continue; } if (!SB.Sprites) continue; ctx.save(); ctx.globalAlpha = g.a; SB.Sprites.draw(ctx, g.key, g.state, g.t, g.x, g.y, g.flip, false, { noShadow: true }); ctx.restore(); }
};
FX.reset = function () { FX.list.length = 0; FX.corpses.length = 0; FX.bolts.length = 0; FX.ghosts.length = 0; G.pillar = null; };

FX.load();
})();
