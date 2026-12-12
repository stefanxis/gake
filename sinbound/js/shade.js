/* SINBOUND shade (system 22, V1 visual fidelity): material shading applied when art is baked.
   - Shade.frame: every sprite frame gets a top-left rim light, a bottom-right occlusion shade, a soft top-to-bottom gradient and fine grain.
   - Shade.tile: floors get mottling + grain + speckle; walls / objects / buildings also get rim light and occlusion.
   All of it is deterministic (hash noise, no Math.random) and runs once per baked canvas. */
(function () {
'use strict';
const SB = window.SB = window.SB || {}, Sh = SB.Shade = {};
Sh.on = !window.__noshade;
const hs = (x, y, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vn = (x, y, s, cell) => { const gx = Math.floor(x / cell), gy = Math.floor(y / cell), fx = x / cell - gx, fy = y / cell - gy, a = hs(gx, gy, s), b = hs(gx + 1, gy, s), c = hs(gx, gy + 1, s), d = hs(gx + 1, gy + 1, s), u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const cl = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
const lumOf = v => ((v & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + ((v >> 16) & 255) * 0.11);
let seedN = 11;
/* d: Uint32Array of RGBA pixels (little endian), w x h. */
Sh.frame = function (d, w, h, seed) {
  if (!Sh.on) return;
  seed = seed | 0; let top = h, bot = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[y * w + x] >>> 24) { if (y < top) top = y; if (y > bot) bot = y; }
  if (bot < 0) return; const span = Math.max(1, bot - top);
  const src = d.slice(), op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (src[y * w + x] >>> 24) > 0 && lumOf(src[y * w + x]) > 34;
  for (let y = top; y <= bot; y++) for (let x = 0; x < w; x++) {
    const v = src[y * w + x], a = v >>> 24; if (!a) continue; const L = lumOf(v); if (L <= 34) continue;   /* leave the outline alone */
    let r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255, k = 1;
    const lite = (!op(x, y - 1) ? 1 : 0) + (!op(x - 1, y) ? 1 : 0) + (!op(x - 1, y - 1) ? 0.5 : 0), shd = (!op(x, y + 1) ? 1 : 0) + (!op(x + 1, y) ? 1 : 0) + (!op(x + 1, y + 1) ? 0.5 : 0);
    k += lite * 0.075 - shd * 0.085;
    k += 0.045 - 0.1 * ((y - top) / span);                     /* soft vertical light fall-off */
    k += (hs(x, y, seed + 7) - 0.5) * 0.07;                       /* fine grain */
    if (lite > 0.9 && L > 70) { r += 8 * lite; g += 6 * lite; }   /* warm rim */
    if (shd > 0.9) { b += 7 * shd; }                              /* cool occlusion */
    d[y * w + x] = (a << 24 | cl(b * k) << 16 | cl(g * k) << 8 | cl(r * k)) >>> 0;
  }
};
/* kind: 'floor' | 'wall' | 'obj' */
Sh.tile = function (cv, kind, key, fw) {
  if (!Sh.on || !cv || !cv.width || !cv.getContext) return cv; if (cv._sh) return cv; cv._sh = 1;
  const w = cv.width, h = cv.height; if (w * h > 1024 * 1024) return cv;
  const g = cv.getContext('2d'), im = g.getImageData(0, 0, w, h), d = new Uint32Array(im.data.buffer), seed = (seedN = (seedN * 31 + 7) | 0) + (key ? String(key).length : 0);
  const src = kind === 'floor' ? null : d.slice(), fwid = fw || w;
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && (src[y * w + x] >>> 24) > 0 && lumOf(src[y * w + x]) > 30;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = d[y * w + x], a = v >>> 24; if (!a) continue;
    let r = v & 255, gg = (v >> 8) & 255, b = (v >> 16) & 255, k = 1;
    const px = x % fwid;
    if (kind === 'floor') {
      k += (vn(px + 1000, y + 1000, seed, 6) - 0.5) * 0.12 + (hs(px, y, seed) - 0.5) * 0.06;   /* mottling + grain, periodic with the tile so it still repeats */
      const sp = hs(px, y, seed + 3); if (sp > 0.985) k += 0.14; else if (sp < 0.012) k -= 0.13;      /* speckles */
    } else {
      if (lumOf(v) <= 30) continue;
      const lite = (!op(x, y - 1) ? 1 : 0) + (!op(x - 1, y) ? 1 : 0), shd = (!op(x, y + 1) ? 1 : 0) + (!op(x + 1, y) ? 1 : 0);
      k += lite * 0.07 - shd * 0.08 + (hs(x, y, seed) - 0.5) * 0.07 + (vn(x, y, seed, 5) - 0.5) * 0.06;
      if (kind === 'wall') k += 0.03 - 0.07 * (y / h);
    }
    d[y * w + x] = (a << 24 | cl(b * k) << 16 | cl(gg * k) << 8 | cl(r * k)) >>> 0;
  }
  g.putImageData(im, 0, 0); return cv;
};
/* wrap the tile API once it exists */
Sh.hook = function () {
  const T = SB.Tiles; if (!T || T._shaded) return; T._shaded = true;
  const wrap = (name, kind) => { const f = T[name]; if (typeof f !== 'function') return; T[name] = function () { const r = f.apply(this, arguments); try { if (r && r.getContext) Sh.tile(r, kind, name + arguments[0]); else if (r && r.cv && r.cv.getContext && !r.cv._sh) Sh.tile(r.cv, kind, name + arguments[0], r.w); } catch (e) { console.error('[shade]', e); } return r; }; };
  wrap('floor', 'floor'); wrap('wall', 'wall'); wrap('door', 'obj'); wrap('hazard', 'floor'); wrap('building', 'obj'); wrap('obj', 'obj');
};

/* ---------- screen-space layer: world-locked grain, zone colour grade, light pool around the player ---------- */
const GRADE = [[/volcano|lava|forge|magma|ash|ember|fire/, '255,110,50', 0.10], [/ice|snow|frost|glacier|tundra|sky2/, '120,170,255', 0.10], [/crypt|catacomb|tomb|grave|undead|void|abyss|shadow|dungeon/, '90,70,170', 0.12], [/desert|sand|canyon|dune|pyramid|oasis/, '255,200,110', 0.09], [/swamp|marsh|bog|jungle|forest|wood/, '90,170,90', 0.07], [/sunken|ocean|coast|sea|reef|cove/, '70,150,200', 0.09], [/clockwork|steam|factory|gear/, '210,160,90', 0.08], [/town|village|city/, '255,225,170', 0.05]];
let noise = null;
function mkNoise() { const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = hs(x, y, 91) * 255, i = (y * n + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } g.putImageData(im, 0, 0); return c; }
SB.postDraw = SB.postDraw || [];
SB.postDraw.push(function (ctx, W, H, cx, cy, T) {
  if (!Sh.on || Sh.post === false) return; const G = SB.G, m = G.map, p = G.p; if (!m || !p) return;
  const id = String(m.id || ''), gr = GRADE.find(g => g[0].test(id));
  ctx.save();
  if (gr) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(' + gr[1] + ',' + (gr[2] * 2.2) + ')'; ctx.fillRect(0, 0, W, H); }
  if (!noise) noise = mkNoise();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.085; const n = noise.width, ox = -(cx % n + n) % n, oy = -(cy % n + n) % n;
  for (let y = oy; y < H; y += n) for (let x = ox; x < W; x += n) ctx.drawImage(noise, x, y);
  const dark = /dungeon|crypt|cave|tomb|void|abyss|volcano|lair|keep|ruin/.test(id) || (G.run && G.run.zone === 'dungeon');
  const px = p.x - cx, py = p.y - cy - 6; if (!isFinite(px) || !isFinite(py)) { ctx.restore(); return; } const R = dark ? 150 : 110, f = 1 + Math.sin(T * 5) * 0.03;
  ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createRadialGradient(px, py, 4, px, py, R * f); lg.addColorStop(0, 'rgba(255,196,120,' + (dark ? 0.16 : 0.06) + ')'); lg.addColorStop(1, 'rgba(255,196,120,0)'); ctx.fillStyle = lg; ctx.fillRect(px - R, py - R, R * 2, R * 2);
  ctx.restore();
});
Sh.hook();
})();
