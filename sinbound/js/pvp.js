/* SINBOUND pvp: team battles 1v1 .. 10v10 against / alongside simulated bots (BOT). Everything local, no server.
   - 12 arena maps (symmetric layouts + themes), sizes grow with team size
   - modes: Elimination (no respawn) and Team Deathmatch (respawn, kill target)
   - 4 opponent skill tiers (bot stats + reactions), Elo-style rating, ladder over the 500 bots, history
   Hooks (all small): enterZone('arena',{pvp}) -> PVP.enter, update -> PVP.tick, playerDied -> PVP.playerDown, HUD -> PVP.hudHtml, camera -> run.spec */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.Bots) return;
const D = SB.DATA, G = SB.G, C = SB.Combat, U = SB.U, TS = SB.TS || 16, Bots = SB.Bots, UI = SB.UI;
const T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const PVP = SB.PVP = {};
const clamp = U.clamp, hyp = Math.hypot;

/* ================= maps ================= */
const MAPS = [
  { id: 'colosseum', theme: 'arena', lay: 'colosseum', name: ['Colosseum', 'โคลอสเซียม'] },
  { id: 'ruins', theme: 'ruin', lay: 'pillars', name: ['Fallen Pillars', 'เสาหักพัง'] },
  { id: 'keep', theme: 'keep', lay: 'cross', name: ['Red Keep', 'ป้อมแดง'] },
  { id: 'lair', theme: 'lair', lay: 'ring', name: ['Gilded Ring', 'วงแหวนทองคำ'] },
  { id: 'mine', theme: 'mine', lay: 'lanes', name: ['Deep Lanes', 'อุโมงค์สามเลน'] },
  { id: 'forge', theme: 'volcano', lay: 'fort', name: ['Magma Fort', 'ป้อมลาวา'] },
  { id: 'sunken', theme: 'sunken', lay: 'islands', name: ['Drowned Isles', 'เกาะจมน้ำ'] },
  { id: 'crystal', theme: 'crystal', lay: 'diag', name: ['Crystal Slant', 'ผลึกเฉียง'] },
  { id: 'void', theme: 'void', lay: 'maze', name: ['Void Labyrinth', 'เขาวงกตว่างเปล่า'] },
  { id: 'snow', theme: 'snow', lay: 'bowl', name: ['Frozen Bowl', 'แอ่งน้ำแข็ง'] },
  { id: 'canyon', theme: 'canyon', lay: 'bridge', name: ['Split Canyon', 'หุบเขาแยก'] },
  { id: 'grove', theme: 'forest', lay: 'grove', name: ['Whispering Grove', 'ดงกระซิบ'] }
];
PVP.MAPS = MAPS;
const mapDef = id => MAPS.find(m => m.id === id) || MAPS[0];
const sizeFor = n => ({ w: clamp(34 + n * 3, 36, 66) & ~1, h: clamp(22 + n * 2, 24, 42) & ~1 });

/* layouts: stamp walls symmetrically (4-fold) so neither team has an edge */
const LAY = {
  colosseum(L) { const { S, cx, cy } = L; S(cx - 4, cy - 4, cx - 3, cy - 3); S(cx - 13, cy - 8, cx - 12, cy - 7); },
  pillars(L) { const { S, cx, cy } = L; for (let x = 12; x < cx - 1; x += 5) for (let y = 4; y < cy - 2; y += 5) S(x, y, x + 1, y + 1); },
  cross(L) { const { S, cx, cy } = L; S(cx - 10, cy - 5, cx - 4, cy - 5); S(cx - 4, 3, cx - 4, cy - 9); S(cx - 16, cy - 2, cx - 14, cy - 2); },
  ring(L) { const { k, w, h, cx, cy } = L; const R = Math.min(w / 2 - 12, h / 2 - 3); for (let y = 2; y < h - 2; y++) for (let x = 10; x < w - 10; x++) { const d = hyp(x + 0.5 - w / 2, y + 0.5 - h / 2); if (d > R - 1.1 && d <= R + 0.4 && Math.abs(x + 0.5 - w / 2) > 2.2 && Math.abs(y + 0.5 - h / 2) > 2.2) k.set(x, y, 1); } L.S(cx - 1, cy - 1, cx, cy); },
  lanes(L) { const { S, cx, cy, w } = L; for (const dy of [3, 7]) S(11, cy - dy, cx - 6, cy - dy); S(cx - 2, cy - 11, cx - 2, cy - 8); },
  fort(L) { const { k, cx, cy } = L; k.rect(cx - 5, cy - 3, cx + 4, cy + 2, 1); k.rect(cx - 4, cy - 2, cx + 3, cy + 1, 0); k.rect(cx - 6, cy - 1, cx + 5, cy, 0); k.rect(cx - 1, cy - 4, cx, cy + 3, 0); L.S(cx - 12, cy - 8, cx - 11, cy - 7); },
  islands(L) { const { S, cx, cy } = L; S(cx - 7, cy - 6, cx - 5, cy - 5); S(cx - 14, cy - 3, cx - 13, cy - 1); S(cx - 3, cy - 10, cx - 1, cy - 9); S(cx - 2, cy - 2, cx - 1, cy - 1); },
  diag(L) { const { S, cx, cy } = L; for (let i = 0; i < 6; i++) S(cx - 14 + i * 2, cy - 9 + i, cx - 13 + i * 2, cy - 9 + i); S(cx - 3, cy - 3, cx - 2, cy - 2); },
  maze(L) { const { S, cx, cy } = L; S(11, cy - 7, cx - 8, cy - 7); S(cx - 8, cy - 7, cx - 8, cy - 3); S(cx - 14, cy - 3, cx - 8, cy - 3); S(cx - 3, 3, cx - 3, cy - 10); S(cx - 3, cy - 5, cx - 1, cy - 5); },
  bowl(L) { const { S, cx, cy } = L; S(cx - 12, cy - 9, cx - 11, cy - 8); S(cx - 6, cy - 10, cx - 5, cy - 10); S(cx - 16, cy - 5, cx - 15, cy - 4); S(cx - 9, cy - 4, cx - 8, cy - 3); },
  bridge(L) { const { k, w, h, cx, cy } = L; k.rect(cx - 1, 2, cx, h - 3, 1); for (const gy of [cy - 1, cy, 5, h - 6, cy - 7, cy + 6]) { k.rect(cx - 1, gy, cx, gy + 1, 0); } L.S(cx - 9, cy - 5, cx - 8, cy - 4); },
  grove(L) { const { k, S, cx, cy } = L; const r = k.rr; for (let i = 0; i < 7; i++) { const x = r(11, cx - 3), y = r(3, cy - 3), bw = r(1, 2), bh = r(1, 2); S(x, y, x + bw, y + bh); } }
};
/* called from world.js buildInstance for arena maps */
PVP.layout = function (k, o) {
  const { w, h, m } = k, cx = w >> 1, cy = h >> 1, def = mapDef(o.layout), size = o.size || 1;
  const S = (x0, y0, x1, y1) => { const X = [[x0, x1], [w - 1 - x1, w - 1 - x0]], Y = [[y0, y1], [h - 1 - y1, h - 1 - y0]]; for (const a of X) for (const b of Y) { if (a[1] < 9 || a[0] > w - 10) continue; k.rect(Math.max(a[0], 9), b[0], Math.min(a[1], w - 10), b[1], 1); } };
  const L = { k, w, h, cx, cy, S };
  const build = id => { k.rect(2, 2, w - 3, h - 3, 0); k.border(2); (LAY[id] || LAY.colosseum)(L); /* spawn lanes stay clear */ };
  build(def.lay);
  // spawn slots: team 0 on the left, team 1 on the right
  const slots = [[], []];
  const cols = size > 5 ? 2 : 1, rows = Math.ceil(size / cols), step = Math.min(3.2, (h - 8) / Math.max(1, rows));
  for (let t = 0; t < 2; t++) for (let i = 0; i < size; i++) {
    const col = i % cols, row = Math.floor(i / cols), x = t === 0 ? 5 + col * 2.2 : w - 6 - col * 2.2, y = cy + (row - (rows - 1) / 2) * step + (col ? 0.8 : 0);
    slots[t].push({ x: Math.round(x * TS) + 8, y: Math.round(y * TS) + 8 }); k.carve(Math.round(x), Math.round(y), 1.9, 0);
  }
  k.carve(5, cy, 3.5, 0); k.carve(w - 6, cy, 3.5, 0);
  // make sure the two sides are connected; otherwise fall back to the open colosseum layout
  const sx = Math.floor(slots[0][0].x / TS), sy = Math.floor(slots[0][0].y / TS), ex = Math.floor(slots[1][0].x / TS), ey = Math.floor(slots[1][0].y / TS);
  if (!connected(m.t, w, h, sx, sy, ex, ey)) { build('colosseum'); for (let t = 0; t < 2; t++) for (const s of slots[t]) k.carve(Math.floor(s.x / TS), Math.floor(s.y / TS), 1.9, 0); k.carve(5, cy, 3.5, 0); k.carve(w - 6, cy, 3.5, 0); m.pvpFallback = true; }
  m.teamSpawn = slots; m.pvpMap = def.id; m.botSpawn = slots[1][0];
};
function connected(t, w, h, sx, sy, ex, ey) {
  const seen = new Uint8Array(w * h), q = [sy * w + sx]; seen[q[0]] = 1;
  for (let i = 0; i < q.length; i++) { const c = q[i], x = c % w, y = (c / w) | 0; if (x === ex && y === ey) return true; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const j = ny * w + nx; if (!seen[j] && (t[j] === 0 || t[j] === 4)) { seen[j] = 1; q.push(j); } } }
  return false;
}

/* ================= rating / profile ================= */
const SKILL = [ // opponent tiers: multipliers of YOUR main stat / defence / HP (bots.js applyStats 'mirror'), reaction skill 0..1, rating offset, rewards
  { pw: 0.5, df: 0.6, hp: 0.8, sk: 0.15, off: -220, rw: 0.8 },
  { pw: 0.8, df: 0.9, hp: 1.1, sk: 0.45, off: 0, rw: 1 },
  { pw: 1.0, df: 1.05, hp: 1.25, sk: 0.75, off: 200, rw: 1.35 },
  { pw: 1.2, df: 1.2, hp: 1.5, sk: 1, off: 420, rw: 1.8 }
];
PVP.SKILL = SKILL;
const TIERS = [0, 1000, 1150, 1300, 1480, 1700, 1950];
PVP.tier = r => { let t = 0; for (let i = 0; i < TIERS.length; i++) if (r >= TIERS[i]) t = i; return t; };
PVP.tierName = r => T('pv_t' + PVP.tier(r));
const prof = () => { const c = G.c; if (!c) return null; return c.pvp = Object.assign({ r: 1000, w: 0, l: 0, d: 0, st: 0, best: 1000, hist: [], cfg: { size: 3, skill: 1, mode: 'elim', map: 'random', ranked: true } }, c.pvp || {}); };
PVP.profile = prof;
PVP.ladder = function (n) {
  const me = prof(), list = Bots.roster.filter(r => !r.extra || true).map(r => ({ rec: r, r: r.rating })); list.push({ me: true, r: me.r });
  list.sort((a, b) => b.r - a.r); const out = list.slice(0, n || 40); const idx = list.findIndex(x => x.me); return { list: out, rank: idx + 1, total: list.length };
};

/* ================= match setup ================= */
const rnd = (a, b) => a + Math.random() * (b - a);
function pickBots(n, target, exclude) {
  const used = new Set((exclude || []).map(r => r.id)), cls = {};
  const cand = Bots.roster.filter(r => !used.has(r.id)).map(r => ({ r, s: Math.abs(r.rating - target) + Math.random() * 160 })).sort((a, b) => a.s - b.s);
  const out = [];
  for (const c of cand) { if (out.length >= n) break; const k = c.r.cls; if ((cls[k] || 0) >= Math.ceil(n / 3) + 1) continue; cls[k] = (cls[k] || 0) + 1; out.push(c.r); }
  for (const c of cand) { if (out.length >= n) break; if (!out.includes(c.r)) out.push(c.r); }
  return out;
}
PVP.enter = function (cfg, p) { // called from Game.enterZone('arena', {pvp})
  const c = G.c, me = prof(), size = clamp(Math.floor(cfg.size) || 1, 1, 10), sk = SKILL[clamp(cfg.skill | 0, 0, 3)];
  const md = cfg.map && cfg.map !== 'random' ? mapDef(cfg.map) : MAPS[Math.floor(Math.random() * MAPS.length)], dim = sizeFor(size);
  const mode = size === 1 ? 'elim' : (cfg.mode === 'tdm' ? 'tdm' : 'elim');
  G.map = SB.makeMap('arena', { seed: (Date.now() & 0xffff) + size * 977, theme: md.theme, layout: md.id, size, w: dim.w, h: dim.h }); G.ents.push(p);
  const mir = { P: p.st.P, M: p.st.M, def: p.st.def, mdef: p.st.mdef, maxHp: p.st.maxHp };
  p.hp = p.maxHp; p.mp = p.st.maxMp;
  const war = cfg.war && SB.Guilds ? cfg.war : null; const wr = ids => (ids || []).map(id => Bots.get(id)).filter(Boolean);
  const ally = war ? wr(war.allies).slice(0, size - 1) : pickBots(size - 1, me.r + SKILL[1].off, []), foe = war ? wr(war.foes).slice(0, size) : pickBots(size, me.r + sk.off, ally);
  const slots = G.map.teamSpawn, pslot = Math.floor(size / 2);
  const run = G.run = { zone: 'arena', pvp: true, cfg: { size, skill: cfg.skill | 0, mode, map: md.id, ranked: cfg.ranked !== false && !war, war }, mapId: md.id, mode, size, diff: cfg.skill | 0, cd: 3, t: 0, over: false, limit: mode === 'tdm' ? 240 : 90 + 30 * size, target: mode === 'tdm' ? 5 * size : 0, score: [0, 0], team: [[], []], sb: new Map(), respawns: [], spec: null, started: Date.now(), pRespawn: 0, pOut: false };
  const mkE = (rec, team, slot) => { const q = team === 0 ? SKILL[Math.min(cfg.skill | 0, 2)] : sk; const o = { team, ai: 'field', pvp: true, lv: c.lv, aggro: 9999, mirror: mir, pw: q.pw, df: q.df, hpMul: q.hp, skill: Math.max(0.4, q.sk), slot, onDeath: (e, att) => onFighterDeath(e, att) }; const s = slots[team][slot]; o.x = s.x; o.y = s.y; const e = Bots.makeFighter(rec, o); if (e) { e.managed = true; run.team[team].push(e); } return e; };
  const row = (id, name, cls, lv, team, rec) => { run.sb.set(id, { id, name, cls, lv, team, k: 0, d: 0, rec, you: !rec }); };
  let ai = 0; for (let i = 0; i < size; i++) { if (i === pslot) continue; const rec = ally[ai++]; if (!rec) continue; mkE(rec, 0, i); row(rec.id, Bots.label(rec), rec.cls, c.lv, 0, rec); }
  foe.forEach((rec, i) => { mkE(rec, 1, i); row(rec.id, Bots.label(rec), rec.cls, c.lv, 1, rec); });
  row('you', c.name, c.cls, c.lv, 0, null);
  G.map.spawn = { x: slots[0][pslot].x, y: slots[0][pslot].y }; run.pSlot = pslot; run.r0 = me.r;
  run.foeRating = foe.length ? foe.reduce((a, r) => a + r.rating, 0) / foe.length : me.r; run.allyBots = ally; run.foeBots = foe;
  for (const e of run.team[0].concat(run.team[1])) e.face = e.team === 0 ? 0 : Math.PI;
  p.face = 0; p.nohit = false; p.ghost = false;
  C.text && 0;
};
function aliveOf(team) { return G.run.team[team].filter(e => !e.dead).length + G.run.respawns.filter(r => r.team === team).length; }
function onFighterDeath(e, att) {
  const run = G.run; if (!run || !run.pvp || run.over) return;
  const sb = run.sb.get(e.rec.id); if (sb) sb.d++;
  const killer = att && (att.kind === 'player' ? run.sb.get('you') : att.rec ? run.sb.get(att.rec.id) : null); if (killer && att.team !== e.team) killer.k++;
  if (run.mode === 'tdm') { run.score[e.team === 0 ? 1 : 0]++; run.respawns.push({ rec: e.rec, team: e.team, o: e.opts, t: G.time + rnd(6, 9) }); }
  checkEnd();
}
PVP.playerDown = function (att) {
  const run = G.run, p = G.p; const sb = run.sb.get('you'); if (sb) sb.d++;
  const kb = att && att.rec ? run.sb.get(att.rec.id) : null; if (kb) kb.k++;
  p.dead = false; p.hp = p.maxHp; p.status = {}; p.act = null; p.dash = null; p.nohit = true; p.ghost = true; p.stun = 99999; p.vx = p.vy = 0;
  if (run.mode === 'tdm') { run.score[1]++; run.pRespawn = G.time + 8; } else run.pOut = true;
  run.spec = null; checkEnd();
};
function specTarget() { const run = G.run; let best = null, bd = 1e9; for (const e of run.team[0]) if (!e.dead) { const d = hyp(e.x - G.p.x, e.y - G.p.y); if (d < bd) { bd = d; best = e; } } if (!best) for (const e of run.team[1]) if (!e.dead) { best = e; break; } return best; }
function playerAlive() { const run = G.run; return !run.pOut && !(G.p.ghost); }
function teamAlive(team) { const run = G.run; if (team === 0) return run.team[0].filter(e => !e.dead).length + (playerAlive() || run.pRespawn ? 1 : 0); return run.team[1].filter(e => !e.dead).length; }
function checkEnd() {
  const run = G.run; if (!run || run.over || run.cd > 0) return;
  if (run.mode === 'elim') { const a = teamAlive(0), b = teamAlive(1); if (a === 0 && b === 0) endMatch(0); else if (b === 0) endMatch(1); else if (a === 0) endMatch(-1); }
  else if (run.score[0] >= run.target || run.score[1] >= run.target) endMatch(run.score[0] === run.score[1] ? 0 : run.score[0] > run.score[1] ? 1 : -1);
}
PVP.tick = function (dt) {
  const run = G.run, p = G.p; if (!run || !run.pvp) return;
  if (run.cd > 0) { run.cd -= dt; if (run.cd <= 0) { C.text(p.x, p.y - 20, T('pv_fight'), '#fff', true); for (const e of run.team[0].concat(run.team[1])) if (!e.dead && Math.random() < 0.3 && Bots.say) Bots.say(e, 'greet'); } return; }
  if (run.over) { run.exitT -= dt; if (run.exitT <= 0 && !UI.modal) SB.Game.leaveInstance(); return; }
  run.t += dt;
  if (!p.ghost) { run.pAct = (run.pAct || 0) + (p.act ? dt : 0); run.pDist = (run.pDist || 0) + (run.lx != null ? hyp(p.x - run.lx, p.y - run.ly) : 0); run.lx = p.x; run.ly = p.y; } else run.lx = null;
  // respawns
  for (let i = run.respawns.length - 1; i >= 0; i--) { const r = run.respawns[i]; if (G.time >= r.t) { run.respawns.splice(i, 1); const s = G.map.teamSpawn[r.team][r.o.slot || 0]; const o = Object.assign({}, r.o, { x: s.x, y: s.y }); const e = Bots.makeFighter(r.rec, o); if (e) { e.managed = true; e.iframes = 1.5; run.team[r.team].push(e); } } }
  run.team[0] = run.team[0].filter(e => !e.dead || G.ents.includes(e)); run.team[1] = run.team[1].filter(e => !e.dead || G.ents.includes(e));
  // player ghost / respawn
  if (p.ghost) {
    if (run.mode === 'tdm' && run.pRespawn && G.time >= run.pRespawn) { run.pRespawn = 0; p.ghost = false; p.nohit = false; p.stun = 0; p.iframes = 2; const s = G.map.teamSpawn[0][run.pSlot]; p.x = s.x; p.y = s.y; p.hp = p.maxHp; p.mp = p.st.maxMp; run.spec = null; }
    else { if (!run.spec || run.spec.dead) run.spec = specTarget(); p.stun = 99999; }
  }
  // time limit
  if (run.t >= run.limit) {
    const hpf = t => G.run.team[t].reduce((a, e) => a + (e.dead ? 0 : e.hp / e.maxHp), 0) + (t === 0 && !p.ghost ? p.hp / p.maxHp : 0);
    const a = run.mode === 'tdm' ? run.score[0] : hpf(0), b = run.mode === 'tdm' ? run.score[1] : hpf(1);
    endMatch(Math.abs(a - b) < 0.01 ? 0 : a > b ? 1 : -1, true); return;
  }
  if (run.mode === 'tdm') checkEnd();
};
function endMatch(res, timeout) { // res: 1 win, 0 draw, -1 loss
  const run = G.run; if (!run || run.over) return; run.over = true; run.exitT = 60; run.res = res;
  const c = G.c, me = prof(), size = run.size, sk = SKILL[run.diff];
  // freeze the fighting: nobody is attackable any more
  for (const e of run.team[0].concat(run.team[1])) e.nohit = true; G.p.nohit = true;
  // rating
  const afk = (run.pAct || 0) < 4 && (run.pDist || 0) < 120; /* standing still the whole match: no rating gain, small rewards */
  const ranked = run.cfg.ranked, r0 = me.r; let dr = 0;
  const score = res === 1 ? 1 : res === 0 ? 0.5 : 0, ex = 1 / (1 + Math.pow(10, (run.foeRating - r0) / 400));
  if (ranked) { const K = 30 * (0.7 + 0.08 * size); dr = Math.round(K * (score - ex)); if (res === -1 && dr > -6) dr = -6; if (res === 1 && dr < 6) dr = 6; if (afk && dr > 0) dr = 0; me.r = Math.max(100, me.r + dr); me.best = Math.max(me.best, me.r); }
  if (res === 1) { me.w++; me.st++; } else if (res === -1) { me.l++; me.st = 0; } else me.d++;
  // bots: results + rating + stats
  const upd = (recs, win, opp, foeAvg) => { for (const rec of recs) { const s = win === 1 ? 1 : win === 0 ? 0.5 : 0, e2 = 1 / (1 + Math.pow(10, (opp - rec.rating) / 400)); if (ranked) rec.rating = Math.round(clamp(rec.rating + 22 * (s - e2), 100, 4000)); if (win === 1) rec.stats.pvpW++; else if (win === -1) rec.stats.pvpL++; } };
  upd(run.allyBots, res, run.foeRating); upd(run.foeBots, -res, run.r0);
  Bots.save && Bots.save(true);
  // rewards
  const mult = (res === 1 ? 1 : res === 0 ? 0.5 : 0.35) * (afk ? 0.2 : 1), lvf = 50 + c.lv * 10;
  const gold = Math.round(lvf * (0.6 + 0.4 * size) * sk.rw * mult * (ranked ? 1 : 0.5));
  const xp = Math.round(SB.expNeed(Math.min(c.lv, D.MAX_LV - 1)) * 0.012 * Math.sqrt(size) * sk.rw * mult * (c.lv >= D.MAX_LV ? 0.2 : 1));
  C.gold(gold); if (xp > 0) C.xp(xp); let item = null;
  if (res === 1 && ranked && Math.random() < 0.18 + 0.1 * run.diff) { item = SB.genItem(c.lv, { min: run.diff >= 2 ? 4 : 3 }); if (item && !SB.addItem(c, item)) { C.dropItem(G.p.x, G.p.y, item); } }
  const sbArr = [...run.sb.values()];
  const rec = { d: Date.now(), size, map: run.mapId, mode: run.mode, skill: run.diff, res, dr: ranked ? dr : null, ranked, k: (run.sb.get('you') || {}).k || 0, dd: (run.sb.get('you') || {}).d || 0 };
  me.hist.unshift(rec); me.hist.length = Math.min(me.hist.length, 30); SB.stat && SB.stat('pvp' + (res === 1 ? 'Wins' : 'Games'));
  const warRes = run.cfg.war && SB.Guilds ? SB.Guilds.onWarEnd(run, res) : null;
  run.result = { war: warRes, afk, res, timeout: !!timeout, dr, r0, r1: me.r, gold, xp, item, ranked, sb: sbArr, t: run.t };
  if (G.p.ghost) { G.p.ghost = false; G.p.stun = 0; }
  G.p.stun = 0; G.p.hp = G.p.maxHp; run.spec = null;
  SB.Game.persist();
  setTimeout(() => { if (G.run === run) UI.open('pvp_result'); }, 900);
}
PVP.leave = function () { UI.close(); SB.Game.leaveInstance(); };
PVP.again = function () { const cfg = Object.assign({}, G.run.cfg); UI.close(); PVP.start(cfg); };
PVP.start = function (cfg, oneShot) { const me = prof(); let use; if (oneShot) use = Object.assign({}, me.cfg, cfg); else { if (cfg) me.cfg = Object.assign({}, me.cfg, cfg); use = me.cfg; } SB.Game.enterZone('arena', { pvp: use, diff: use.skill }); };

/* ================= HUD ================= */
const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
PVP.hudHtml = function () {
  const run = G.run; if (!run) return '';
  const a = teamAlive(0), b = teamAlive(1), md = mapDef(run.mapId), th = SB.settings && SB.settings.lang === 'th' ? 1 : 0;
  const left = run.mode === 'tdm' ? `${run.score[0]} / ${run.target}` : `${a}`, right = run.mode === 'tdm' ? `${run.score[1]} / ${run.target}` : `${b}`;
  let h = `<div style="font-size:.78em;opacity:.85">${E(md.name[th])} · ${run.size}v${run.size} · ${E(T('pv_m_' + run.mode))} · ${E(T('pv_sk' + run.diff))}</div><div style="display:flex;gap:.8em;justify-content:center;align-items:center"><b style="color:#8fc0ff">${E(T('pv_ally'))} ${left}</b><span>${mmss(run.cd > 0 ? run.limit : run.limit - run.t)}</span><b style="color:#ff9b9b">${right} ${E(T('pv_enemy'))}</b></div>`;
  if (G.p.ghost) h += `<div style="font-size:.8em;color:#ffd9a0">${run.mode === 'tdm' && run.pRespawn ? E(T('pv_respawn_in', { n: Math.max(0, Math.ceil(run.pRespawn - G.time)) })) : E(T('pv_elim_you'))}</div>`;
  return h;
};

/* ================= panels ================= */
const pst = () => (UI.st.pv = Object.assign({ tab: 'battle', pg: 0 }, UI.st.pv || {}));
const mapName = id => { const m = mapDef(id), th = SB.settings && SB.settings.lang === 'th' ? 1 : 0; return m.name[th]; };
const tierChip = r => { const t = PVP.tier(r); return `<span style="color:${['#c98a55', '#c8d0d8', '#ffd45a', '#8fe0e8', '#7fb7ff', '#d58cff', '#ff8a5a'][t]};font-weight:700">${E(T('pv_t' + t))}</span>`; };
function tabs(s) { return `<div class="bar">${[['battle', 'pv_tab_battle'], ['ladder', 'pv_tab_ladder'], ['hist', 'pv_tab_hist']].map(([k, l]) => `<button class="b sm ${s.tab === k ? 'act' : ''}" data-a="pvtab" data-k="${k}">${E(T(l))}</button>`).join('')}</div>`; }
function battleHtml() {
  const me = prof(), cf = me.cfg, th = SB.settings && SB.settings.lang === 'th' ? 1 : 0; const btn = (a, k, v, on, lbl) => `<button class="b sm ${on ? 'act' : ''}" data-a="${a}" data-k="${k}" data-v="${v}">${lbl}</button>`;
  let h = `<h4>${E(T('pv_size'))}</h4><div>${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => btn('pvset', 'size', n, cf.size === n, n + 'v' + n)).join('')}</div>`;
  h += `<h4>${E(T('pv_skill'))}</h4><div>${[0, 1, 2, 3].map(i => btn('pvset', 'skill', i, cf.skill === i, E(T('pv_sk' + i)))).join('')}</div>`;
  h += `<h4>${E(T('pv_mode'))}</h4><div>${['elim', 'tdm'].map(m => btn('pvset', 'mode', m, (cf.size === 1 ? 'elim' : cf.mode) === m, E(T('pv_m_' + m)))).join('')}</div><div class="dim sm">${E(T('pv_m_' + (cf.size === 1 ? 'elim' : cf.mode) + '_d'))}</div>`;
  h += `<div style="margin-top:.4em">${btn('pvset', 'ranked', 1, cf.ranked, E(T('pv_ranked')))}${btn('pvset', 'ranked', 0, !cf.ranked, E(T('pv_unranked')))}</div>`;
  h += `<h4>${E(T('pv_map'))}</h4><div style="display:flex;flex-wrap:wrap;gap:.3em">${btn('pvset', 'map', 'random', cf.map === 'random', E(T('pv_random')))}${MAPS.map(m => { const ti = D.THEME_INFO[m.theme] || {}; return `<button class="b sm ${cf.map === m.id ? 'act' : ''}" data-a="pvset" data-k="map" data-v="${m.id}"><i style="display:inline-block;width:.7em;height:.7em;background:${ti.f || '#555'};border:1px solid ${ti.ac || '#aaa'};margin-right:.3em"></i>${E(m.name[th])}</button>`; }).join('')}</div>`;
  h += `<div class="dim" style="margin:.6em 0 .3em">${cf.size === 1 ? E(T('pv_vs_solo')) : E(T('pv_vs_d', { a: cf.size - 1, n: cf.size }))}</div><div class="btns"><button class="b" data-a="pvgo">${E(T('pv_start'))}</button> <button class="b sm" data-a="pvclassic">${E(T('pv_classic'))}</button></div><div class="dim sm" style="margin-top:.4em">${E(T('pv_note_ai'))}</div>`;
  return h;
}
function ladderHtml() {
  const L = PVP.ladder(40), me = prof(); let h = `<div class="dim sm" style="margin:.3em 0">${E(T('pv_ladder_note'))}</div><div class="botlist">`;
  L.list.forEach((x, i) => { const you = !!x.me; h += `<div class="botrow ${you ? 'sel' : ''}" style="grid-template-columns:2.6em 3.2em minmax(7em,1.6fr) 1fr 4em 8em;cursor:default"><span class="dim">#${i + 1}</span>${you ? '<span></span>' : Bots.markHtml()}<b>${you ? E(G.c.name) + ' (' + E(T('pv_you')) + ')' : E(Bots.label(x.rec))}</b><span>${tierChip(x.r)}</span><span>${x.r}</span><span class="dim">${you ? '' : E(N((D.CLASSES[x.rec.cls] || {}).name || x.rec.cls)) + ' ' + x.rec.lv}</span></div>`; });
  if (L.rank > 40) h += `<div class="botrow sel" style="grid-template-columns:2.6em 3.2em minmax(7em,1.6fr) 1fr 4em 8em;cursor:default"><span>#${L.rank}</span><span></span><b>${E(G.c.name)}</b><span>${tierChip(me.r)}</span><span>${me.r}</span><span></span></div>`;
  return h + '</div>';
}
function histHtml() {
  const me = prof(); if (!me.hist.length) return `<div class="dim">${E(T('pv_empty'))}</div>`;
  return `<div class="botlist">` + me.hist.slice(0, 20).map(x => { const d = new Date(x.d), col = x.res === 1 ? '#7f7' : x.res === 0 ? '#ccc' : '#f88'; return `<div class="botrow" style="grid-template-columns:6.5em 4em minmax(7em,1.5fr) 1fr 5em 5em;cursor:default"><span class="dim">${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}</span><b>${x.size}v${x.size}</b><span>${E(mapName(x.map))}</span><span class="dim">${E(T('pv_sk' + x.skill))} · ${E(T('pv_m_' + x.mode))}</span><span style="color:${col}">${E(T(x.res === 1 ? 'pv_win' : x.res === 0 ? 'pv_draw' : 'pv_lose'))}</span><span>${x.dr == null ? '—' : (x.dr > 0 ? '+' : '') + x.dr}</span></div>`; }).join('') + '</div>';
}
UI.panels.npc_arena = function () {
  const s = pst(), me = prof(), L = PVP.ladder(1);
  let h = `<div class="warn">${Bots.markHtml()} ${E(T('pv_note'))}</div><div class="botdet" style="margin:.4em 0"><div><span class="dim">${E(T('pv_rating'))}</span> <b>${me.r}</b> ${tierChip(me.r)}</div><div><span class="dim">${E(T('pv_record'))}</span> <b>${me.w}-${me.l}-${me.d}</b></div><div><span class="dim">${E(T('pv_streak'))}</span> <b>${me.st}</b></div><div><span class="dim">${E(T('pv_best'))}</span> <b>${me.best}</b></div><div><span class="dim">${E(T('pv_rank'))}</span> <b>#${L.rank}/${L.total}</b></div></div>` + tabs(s);
  h += s.tab === 'ladder' ? ladderHtml() : s.tab === 'hist' ? histHtml() : battleHtml();
  return { title: T('pv_title'), html: '<div class="pvx">' + h + '</div>' };
};
UI.panels.pvp_result = function () {
  const run = G.run, r = run && run.result; if (!r) return { title: T('pv_title'), html: '' };
  const col = r.res === 1 ? '#7f7' : r.res === 0 ? '#ccc' : '#f88', th = SB.settings && SB.settings.lang === 'th' ? 1 : 0;
  let h = `<div style="text-align:center;font-size:1.8em;font-weight:800;color:${col};margin:.2em 0">${E(T(r.res === 1 ? 'pv_win' : r.res === 0 ? 'pv_draw' : 'pv_lose'))}</div><div class="dim" style="text-align:center">${run.size}v${run.size} · ${E(mapName(run.mapId))} · ${E(T('pv_m_' + run.mode))} · ${E(T('pv_sk' + run.diff))} · ${mmss(r.t)}${r.timeout ? ' · ' + E(T('pv_timeout')) : ''}</div>`;
  h += `<h4>${E(T('pv_rewards'))}</h4><div class="botdet"><div><span class="dim">${E(T('pv_rate_chg'))}</span> <b>${r.ranked ? r.r0 + ' → ' + r.r1 + ' (' + (r.dr > 0 ? '+' : '') + r.dr + ')' : '—'}</b> ${tierChip(r.r1)}</div><div><span class="dim">${E(T('bot_gold'))}</span> <b>+${U.fmt(r.gold)}</b></div><div><span class="dim">XP</span> <b>+${U.fmt(r.xp)}</b></div>${r.item ? `<div><b>${E(SB.itemName(r.item))}</b></div>` : ''}</div>`;
  if (r.war) h += `<div class="botdet" style="margin-top:.4em"><div><b>[${E(r.war.tag)}] ${E(T('gd_war_res'))}</b> ${E(r.res === 1 ? T('gd_war_win', { p: '+' + r.war.pts }) : r.res === -1 ? T('gd_war_loss', { p: r.war.pts }) : T('gd_war_dr'))}${r.war.gxp ? ' · ' + E(T('gd_exp')) + ' +' + r.war.gxp : ''}</div></div>`;
  for (const team of [0, 1]) {
    h += `<h4 style="color:${team ? '#ff9b9b' : '#8fc0ff'}">${E(T(team ? 'pv_enemy' : 'pv_ally'))}</h4><div class="botlist">`;
    for (const x of r.sb.filter(x => x.team === team).sort((a, b) => b.k - a.k)) h += `<div class="botrow ${x.you ? 'sel' : ''}" style="grid-template-columns:3.2em minmax(7em,1.6fr) 1fr 4em 3em 3em;cursor:default">${x.you ? '<span></span>' : Bots.markHtml()}<b>${E(x.you ? x.name + ' (' + T('pv_you') + ')' : x.name)}</b><span class="dim">${E(N((D.CLASSES[x.cls] || {}).name || x.cls))}</span><span>${E(T('pv_lv'))} ${x.lv}</span><span>${E(T('pv_k'))} ${x.k}</span><span>${E(T('pv_d'))} ${x.d}</span></div>`;
    h += '</div>';
  }
  h += `<div class="btns" style="margin-top:.6em">${run.cfg.war ? '' : `<button class="b" data-a="pvagain">${E(T('pv_rematch'))}</button>`} <button class="b" data-a="pvleave">${E(T('pv_leave'))}</button></div>`;
  return { title: T('pv_title'), html: '<div class="pvx">' + h + '</div>' };
};
{ const st = document.createElement('style'); st.textContent = '.pvx .botrow,.pvx .botdet{color:#efe2c4}.pvx .botrow b,.pvx .botdet b{color:#fff3d4}.pvx .botrow .dim,.pvx .botdet .dim{color:#c2b293!important}.pvx .botrow.sel{background:#2b2012}.pvx .warn{color:#3a2a14}'; document.head.appendChild(st); }
const A = UI.acts;
A.pvtab = d => { pst().tab = d.k; UI.render(); };
A.pvset = d => { const me = prof(), k = d.k; let v = d.v; if (k === 'size' || k === 'skill') v = +v; else if (k === 'ranked') v = v === '1'; me.cfg[k] = v; UI.render(); };
A.pvgo = () => { UI.close(); PVP.start(); };
A.pvclassic = () => { UI.close(); SB.Game.startArena(G.c.cls === 'swordsman' ? 'archer' : 'swordsman', 0); };
A.pvagain = () => PVP.again(); A.pvleave = () => PVP.leave();
})();
