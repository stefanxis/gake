/* SINBOUND bots v2 (roadmap R1): daily routines, personalities/chat styles, guild ties, event reactions and much more varied world chat.
   Everything is LOCAL SIMULATION (no server, no real people); every bot stays labelled BOT.
   Overrides (all additive): Bots.activity / Bots.where / Bots.zoneOnline / Bots.population, Bots.postChat / Bots.chatLine, Bots.detailHtml.
   New API: Bots.routine(rec,t) -> {act, zone, goal:{k,a}, sync}, Bots.traits(rec), Bots.react(kind, ctx), Bots.goalText(rec,t) */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.Bots || !SB.UI) return;
const Bots = SB.Bots, UI = SB.UI, D = SB.DATA, U = SB.U, T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const TH = () => SB.settings && SB.settings.lang === 'th';
function h32(a) { a = (a ^ 61) ^ (a >>> 16); a = (a + (a << 3)) | 0; a = a ^ (a >>> 4); a = Math.imul(a, 0x27d4eb2d); a = a ^ (a >>> 15); return (a >>> 0) / 4294967296; }
const hs = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };
const rpick = a => a[Math.floor(Math.random() * a.length)];
const SLOT = 25 * 60000, ACTS = ['grind', 'boss', 'dungeon', 'social', 'pvp'];
const MAIN = { grinder: 'grind', boss: 'boss', dungeon: 'dungeon', social: 'social', pvper: 'pvp' };
const fieldIds = () => Object.keys(D.ZONES).filter(z => D.ZONES[z].kind === 'field' && D.ZONES[z].lv).sort((a, b) => D.ZONES[a].lv[0] - D.ZONES[b].lv[0]);
const nameOf = o => (o && o.en) ? [o.en, o.th || o.en] : [String(o), String(o)];

/* ---------- traits ---------- */
const TONES = ['polite', 'casual', 'hype', 'dry', 'shy'], QUIRK = ['none', 'none', 'emoji', 'lower', 'caps', 'dots', 'laugh'];
const trCache = new Map();
Bots.traits = function (rec) {
  let t = trCache.get(rec.id); if (t) return t; const s = hs(rec.id + rec.name);
  t = { th: /[฀-๿]/.test(rec.name), tone: TONES[Math.floor(h32(s) * TONES.length)], quirk: QUIRK[Math.floor(h32(s + 1) * QUIRK.length)], talk: 0.5 + h32(s + 2) * 1.2 };
  trCache.set(rec.id, t); return t;
};

/* ---------- routine ---------- */
const PERIOD = h => h >= 6 && h < 10 ? 0 : h >= 10 && h < 17 ? 1 : h >= 17 && h < 23 ? 2 : 3;
const TOD = [{ grind: 1, boss: .4, dungeon: .6, social: 1.6, pvp: .3 }, { grind: 1.5, boss: .7, dungeon: .9, social: .6, pvp: .5 }, { grind: .8, boss: 1.3, dungeon: 1.3, social: 1, pvp: 1.4 }, { grind: 1.2, boss: .5, dungeon: .5, social: .8, pvp: .6 }];
const rcache = new Map();
function bossFor(rec, k) { const ids = Object.keys(D.BOSSES).filter(b => { const l = D.BOSSES[b].lv; return !l || l[0] <= rec.lv + 10; }); const pool = ids.length ? ids : Object.keys(D.BOSSES); return pool[Math.floor(h32(k) * pool.length)]; }
function zoneFor(rec, k) {
  const f = fieldIds(); if (!f.length) return rec.zone;
  let c = f.filter(z => D.ZONES[z].lv[0] <= rec.lv + 2 && D.ZONES[z].lv[1] >= rec.lv - 8);
  if (!c.length) { let best = f[0], bd = 1e9; for (const z of f) { const d = Math.abs((D.ZONES[z].lv[0] + D.ZONES[z].lv[1]) / 2 - rec.lv); if (d < bd) { bd = d; best = z; } } c = [best]; }
  if (rec.home && c.includes(rec.home) && h32(k + 7) < 0.5) return rec.home; return c[Math.floor(h32(k + 3) * c.length)];
}
Bots.routine = function (rec, t) {
  t = t || Date.now(); const slot = Math.floor(t / SLOT), ck = rcache.get(rec.id);
  if (ck && ck.slot === slot && ck.lv === rec.lv && ck.on === (Bots.allOnline ? 1 : 0)) return ck.r;
  const on = Bots.isOnline(rec, t), res = { act: 'offline', zone: null, goal: null, sync: false };
  if (on) {
    const k = (rec.rs ^ Math.imul(slot, 2654435761)) | 0, h = new Date(t).getHours() + new Date(t).getMinutes() / 60, W = TOD[PERIOD(h)], main = MAIN[rec.pers] || 'grind';
    let tot = 0; const ws = ACTS.map(a => { const w = W[a] * (a === main ? 2.4 : 1); tot += w; return w; });
    let x = h32(k) * tot, act = ACTS[0]; for (let i = 0; i < ACTS.length; i++) { if ((x -= ws[i]) < 0) { act = ACTS[i]; break; } }
    if (rec.guildTag) { const gk = (hs(rec.guildTag) ^ Math.imul(slot, 40503)) | 0; if (h32(gk) < 0.28) { act = ACTS[Math.floor(h32(gk + 9) * ACTS.length)]; res.sync = true; res.gk = gk; } }
    res.act = act;
    const kz = res.sync ? res.gk : k;
    if (act === 'social') res.zone = 'town'; else if (act === 'pvp') res.zone = 'arena'; else if (act === 'dungeon') res.zone = 'dungeon'; else res.zone = zoneFor(rec, kz);
    const g = Math.floor(h32(k + 11) * 3) + 1;
    if (act === 'grind') res.goal = { k: 'b2_g_grind' + g, a: { zone: res.zone, lv: rec.lv, item: rec.lv > 0 ? Object.keys(D.MATS || {})[Math.floor(h32(k + 5) * Object.keys(D.MATS || {}).length)] : null } };
    else if (act === 'boss') res.goal = { k: 'b2_g_boss' + (1 + (g % 2)), a: { boss: bossFor(rec, kz + 21) } };
    else if (act === 'dungeon') res.goal = { k: 'b2_g_dungeon' + (1 + (g % 2)), a: { boss: bossFor(rec, kz + 33) } };
    else if (act === 'pvp') res.goal = { k: 'b2_g_pvp' + (1 + (g % 2)), a: { r: rec.rating } };
    else res.goal = { k: 'b2_g_social' + g, a: {} };
    if (res.zone && res.zone !== 'town' && res.zone !== 'arena' && res.zone !== 'dungeon' && !D.ZONES[res.zone]) res.zone = rec.zone;
  }
  rcache.set(rec.id, { slot, lv: rec.lv, on: Bots.allOnline ? 1 : 0, r: res }); return res;
};
Bots.activity = (rec, t) => Bots.routine(rec, t).act;
Bots.where = (rec, t) => { const r = Bots.routine(rec, t); return r.act === 'offline' ? rec.zone : r.zone; };
Bots.zoneOnline = function (zid, t) { t = t || Date.now(); let n = 0; for (const r of Bots.roster) { const q = Bots.routine(r, t); if (q.act !== 'offline' && q.zone === zid) n++; } return n; };
Bots.population = function (t) {
  t = t || Date.now(); const out = { total: Bots.roster.length, online: 0, zones: {}, acts: {} };
  for (const r of Bots.roster) { const q = Bots.routine(r, t); if (q.act === 'offline') continue; out.online++; out.acts[q.act] = (out.acts[q.act] || 0) + 1; if (q.zone) out.zones[q.zone] = (out.zones[q.zone] || 0) + 1; }
  return out;
};
Bots.goalText = function (rec, t) {
  const q = Bots.routine(rec, t); if (!q.goal) return ''; const a = q.goal.a || {};
  return T(q.goal.k, { zone: a.zone && D.ZONES[a.zone] ? N(D.ZONES[a.zone].name) : '', lv: a.lv, lv1: (a.lv || 0) + 1, item: a.item && D.MATS[a.item] ? N(D.MATS[a.item]) : '', boss: a.boss && D.BOSSES[a.boss] ? N(D.BOSSES[a.boss].name) : '', r: a.r });
};

/* ---------- chat corpus: [en, th] ---------- */
const C = {
  greet_m: [['good morning everyone', 'อรุณสวัสดิ์ทุกคน'], ['morning! coffee first, then grind', 'เช้าแล้ว กาแฟก่อนค่อยไปฟาร์ม'], ['up early, anyone around?', 'ตื่นเช้าจัง มีใครอยู่บ้าง'], ['new day new drops', 'วันใหม่ ดรอปใหม่']],
  greet_d: [['hi all, back from lunch', 'สวัสดี กลับมาจากกินข้าวแล้ว'], ['afternoon grind time', 'บ่ายแล้ว ได้เวลาฟาร์ม'], ['it is so quiet right now', 'ตอนนี้เงียบจัง'], ['working on my daily list', 'กำลังเคลียร์เควสรายวัน']],
  greet_e: [['evening everyone', 'สวัสดีตอนเย็นทุกคน'], ['prime time, bosses should be busy', 'ช่วงไพรม์ไทม์ บอสน่าจะคนเยอะ'], ['just got home, who is up for a run?', 'เพิ่งกลับบ้าน ใครไปรันบ้าง'], ['dinner then dungeon', 'กินข้าวแล้วลงดันเจี้ยนต่อ']],
  greet_n: [['one more run then sleep', 'อีกรอบเดียวแล้วนอน'], ['night owls unite', 'สายนอนดึกรวมตัว'], ['so sleepy but the drop rate calls', 'ง่วงมากแต่ดรอปมันเรียก'], ['late night farming, nobody around', 'ฟาร์มดึก ไม่มีใครเลย']],
  zone: [['{zone} is packed today', '{zone} คนเยอะวันนี้'], ['anyone farming {zone}? the mobs there are tanky', 'ใครฟาร์ม {zone} บ้าง มอนเหนียวมาก'], ['{zone} elites keep ambushing me', 'อีลีทใน {zone} ซุ่มโจมตีตลอด'], ['best XP per minute is in {zone}', 'ที่ {zone} เก็บ EXP ได้เร็วสุด'], ['careful in {zone}, I died twice already', 'ระวังที่ {zone} นะ ตายไปสองรอบแล้ว'], ['finally got used to {zone}', 'เริ่มชินกับ {zone} แล้ว'], ['{zone} sunset looks great btw', '{zone} ตอนเย็นสวยดีนะ']],
  newbie: [['how do I beat {boss}? I keep dying', 'ทำไงให้ผ่าน {boss} ได้ ตายซ้ำๆ'], ['what should I spend my stat points on?', 'แต้มสเตตัสควรลงอะไรดี'], ['is the {zone} quest worth doing?', 'เควสที่ {zone} คุ้มทำไหม'], ['just started, any tips?', 'เพิ่งเริ่มเล่น มีเคล็ดลับไหม'], ['where do I find {item}?', '{item} หาได้จากไหนครับ'], ['what does perfect dodge do again?', 'หลบแบบ perfect ได้อะไรนะ']],
  vet: [['tip: dodge on the glow, not before it', 'เทคนิค: หลบตอนมันเรืองแสง ไม่ใช่ก่อนหน้านั้น'], ['gear beats levels past the 100s', 'เลย 100 ไปเกียร์สำคัญกว่าเลเวล'], ['do not forget potions before bosses', 'อย่าลืมพกยาก่อนสู้บอส'], ['elemental weakness is worth a swap', 'เปลี่ยนมาใช้ธาตุที่บอสแพ้คุ้มมาก'], ['nightmare mode is no joke', 'โหมด Nightmare ไม่ธรรมดานะ'], ['stash your mats before you die with them', 'ฝากวัสดุก่อนตายนะ เดี๋ยวหาย']],
  gz: [['gz {who}!', 'ยินดีด้วย {who}!'], ['nice one {who}', 'เก่งมาก {who}'], ['gratz {who}, keep going', 'ยินดีด้วย {who} ไปต่อเลย'], ['{who} is flying up the ranks', '{who} ไต่เร็วมาก']],
  guild: [['[{tag}] guild night, who is joining?', '[{tag}] คืนนี้กิลด์รวมตัว ใครมาบ้าง'], ['[{tag}] donate to {gname} when you can', '[{tag}] ใครว่างบริจาคให้ {gname} หน่อย'], ['{gname} wars are no joke', 'สงครามของ {gname} ไม่ธรรมดา'], ['proud to wear [{tag}]', 'ภูมิใจที่ได้ใส่ [{tag}]'], ['[{tag}] meet up in {zone}', '[{tag}] นัดเจอกันที่ {zone}'], ['[{tag}] recruiting active players', '[{tag}] เปิดรับสมาชิกที่เล่นประจำ']],
  item: [['finally dropped {item}', 'ในที่สุด {item} ก็ดรอป'], ['{item} again, my bag is full of it', '{item} อีกแล้ว ของเต็มกระเป๋า'], ['who needs {item}? have extras', 'ใครต้องการ {item} บ้าง มีเหลือ'], ['{item} prices must be crazy', '{item} ราคาน่าจะแรงมาก']],
  boss: [['{boss} down, loot was meh', 'ล้ม {boss} แล้ว ของดรอปเฉยๆ'], ['{boss} on Hard is brutal', '{boss} โหมด Hard โหดมาก'], ['one more try on {boss}', 'ลอง {boss} อีกรอบ'], ['{boss} pattern finally clicked for me', 'เริ่มจับทาง {boss} ได้แล้ว'], ['LFG {boss}, Lv {lv}+', 'หาปาร์ตี้ {boss} เลเวล {lv} ขึ้นไป']],
  pvp: [['anyone up for a 3v3?', 'ใครเล่น 3v3 บ้าง'], ['Legend tier bots are too fast for me', 'บอท Legend เร็วเกินไปแล้ว'], ['finally climbed to {r} rating', 'ในที่สุดแรงค์ถึง {r}'], ['ranked streak ended, back to practice', 'สตรีคแรงค์จบแล้ว กลับไปซ้อม']],
  rant: [['lost 3 in a row, I am done tonight', 'แพ้ 3 รอบติด พอแล้วคืนนี้'], ['why is this elite so tanky', 'อีลีทตัวนี้ทำไมเหนียวขนาดนี้'], ['respawn timers are cruel', 'เวลารีสปอว์นโหดไปหน่อย'], ['my potions ran out again', 'ยาหมดอีกแล้ว']],
  joke: [['I came for the loot, stayed for the dodge rolls', 'มาเพราะของดรอป อยู่เพราะกลิ้งหลบ'], ['one more run is a lie', 'อีกรอบเดียวคือคำโกหก'], ['my wallet and the forge are not friends', 'กระเป๋าตังค์กับเตาตีเหล็กไม่ถูกกัน'], ['+7 or bust, see you at the smithy', '+7 หรือไม่ก็แตก เจอกันที่เตาตี']],
  ev_rift: [['a rift just opened near {zone}!', 'ประตูมิติเพิ่งเปิดแถว {zone}!'], ['rift at {zone}, grab the crystal quick', 'มีประตูมิติที่ {zone} รีบทำลายผลึก'], ['purple swirl in {zone}, heading there', 'มีวงวนสีม่วงที่ {zone} กำลังไป']],
  ev_raid: [['village is under attack in {zone}!', 'หมู่บ้านถูกโจมตีที่ {zone}!'], ['raiders at {zone}, who can help?', 'โจรบุกที่ {zone} ใครช่วยได้บ้าง'], ['defend the village at {zone}!', 'ช่วยกันปกป้องหมู่บ้านที่ {zone}!']],
  ev_surge: [['monster surge at {zone}, wave after wave', 'ฝูงมอนสเตอร์ทะลักที่ {zone} มาเป็นระลอก'], ['{zone} is flooded with monsters', '{zone} เต็มไปด้วยมอนสเตอร์']],
  ev_champ: [['a warlord is hunting people in {zone}', 'จอมทัพตามล่าคนที่ {zone}'], ['elite warlord at {zone}, careful', 'มีจอมทัพอีลีทที่ {zone} ระวังด้วย']],
  ev_invade: [['town is under attack!!', 'เมืองโดนบุก!!'], ['monsters at the gates, defend!', 'มอนสเตอร์ที่ประตูเมือง ช่วยกันป้องกัน!'], ['invasion! everyone to the town square', 'มีการบุก! ทุกคนมาที่ลานเมือง']],
  ev_win: [['event cleared, gg', 'เคลียร์เหตุการณ์แล้ว gg'], ['that was close but we did it', 'เฉียดมากแต่ทำได้'], ['nice clear everyone', 'เคลียร์ได้สวย ขอบคุณทุกคน']],
  ev_fail: [['we lost that one, next time', 'พลาดครั้งนี้ ไว้คราวหน้า'], ['too slow, the event faded', 'ช้าไปหน่อย เหตุการณ์สลายแล้ว']]
};
const WEIGHTS = [['greet', 7], ['zone', 12], ['newbie', 8], ['vet', 8], ['gz', 10], ['guild', 12], ['item', 9], ['boss', 9], ['pvp', 6], ['rant', 7], ['joke', 6]];
const recent = []; const RECENT_N = 70;
function ctxFor(rec) {
  const q = Bots.routine(rec), z = q.zone && D.ZONES[q.zone] ? q.zone : rec.zone, bs = Object.keys(D.BOSSES).filter(b => { const l = D.BOSSES[b].lv; return !l || l[0] <= rec.lv + 12; }), ms = Object.keys(D.MATS || {});
  const g = rec.guildTag && SB.Guilds && SB.Guilds.list ? SB.Guilds.list.find(x => x.tag === rec.guildTag) : null;
  const bid = rpick(bs.length ? bs : Object.keys(D.BOSSES)), bl = D.BOSSES[bid].lv, zone = nameOf(D.ZONES[z] ? D.ZONES[z].name : 'town'), boss = nameOf(D.BOSSES[bid].name), item = ms.length ? nameOf(D.MATS[rpick(ms)]) : ['loot', 'ของ'];
  return { zone, boss, item, tag: rec.guildTag || '', gname: g ? nameOf(typeof g.name === 'string' ? { en: g.name, th: g.name } : g.name) : ['my guild', 'กิลด์ของเรา'], lv: Math.max(1, bl ? bl[0] - 2 : rec.lv - 3), r: rec.rating, who: '' };
}
const fill = (s, c, li) => s.replace(/\{(\w+)\}/g, (_, k) => { const v = c[k]; return v == null ? '' : Array.isArray(v) ? v[li] : v; });
function style(rec, s, li) {
  const tr = Bots.traits(rec); let o = s;
  if (tr.quirk === 'lower' && li === 0) o = o.toLowerCase(); else if (tr.quirk === 'caps' && li === 0 && Math.random() < 0.5) o = o.toUpperCase();
  if (tr.quirk === 'dots') o += '...'; else if (tr.quirk === 'emoji') o += rpick([' :)', ' xD', ' 😄', ' 👍', ' ^^']); else if (tr.quirk === 'laugh') o += li ? ' 555' : ' lol';
  if (tr.tone === 'polite' && li === 1 && Math.random() < 0.6) o += rpick(['ครับ', 'ค่ะ', 'นะ']); else if (tr.tone === 'polite' && li === 0 && Math.random() < 0.35) o = 'pls ' + o.replace(/^./, c => c.toLowerCase());
  if (tr.tone === 'hype' && Math.random() < 0.6) o += li ? '!!' : '!!'; if (tr.tone === 'shy' && li === 0 && Math.random() < 0.5) o = 'um, ' + o.replace(/^./, c => c.toLowerCase());
  if (tr.tone === 'dry' && li === 0 && Math.random() < 0.3) o += '. anyway.';
  return o;
}
const lastSaid = new Map();
function pickTopic(rec, t) {
  const h = new Date(t).getHours(); const gr = h >= 6 && h < 10 ? 'greet_m' : h >= 10 && h < 17 ? 'greet_d' : h >= 17 && h < 23 ? 'greet_e' : 'greet_n';
  const feed = (Bots.feed || []).filter(f => f.k === 'lv' && f.id !== rec.id && t - f.t < 8 * 60000);
  const ws = WEIGHTS.map(([k, w]) => { let x = w; if (k === 'newbie') x *= rec.lv < 40 ? 2.5 : 0.15; if (k === 'vet') x *= rec.lv > 120 ? 2.5 : 0.2; if (k === 'guild') x *= rec.guildTag ? 3 : 0; if (k === 'gz') x *= feed.length ? 4 : 0; if (k === 'pvp') x *= rec.pers === 'pvper' ? 3 : 0.6; if (k === 'boss') x *= rec.pers === 'boss' ? 2.5 : 1; return [k === 'greet' ? gr : k, x]; });
  let tot = ws.reduce((a, w) => a + w[1], 0), x = Math.random() * tot, top = 'greet_e'; for (const w of ws) { if ((x -= w[1]) < 0) { top = w[0]; break; } }
  return { top, feed };
}
function compose(rec, t, forced, who) {
  const tr = Bots.traits(rec); let top, feed = [];
  if (forced) top = forced; else { const p = pickTopic(rec, t); top = p.top; feed = p.feed; }
  const lines = C[top]; if (!lines) return null;
  let idx = -1; for (let k = 0; k < 8; k++) { const i = Math.floor(Math.random() * lines.length); if (!recent.includes(top + ':' + i)) { idx = i; break; } }
  if (idx < 0) idx = Math.floor(Math.random() * lines.length);
  const key = top + ':' + idx; recent.push(key); if (recent.length > RECENT_N) recent.shift();
  const c = ctxFor(rec); if (who) c.who = who; else if (top === 'gz' && feed.length) { const f = rpick(feed), w = Bots.get(f.id); c.who = w ? w.name : ''; }
  if (forced && forced.startsWith('ev_') && rec._evz) c.zone = rec._evz;
  const L = lines[idx], en = style(rec, fill(L[0], c, 0), 0), th = style(rec, fill(L[1], c, 1), 1);
  return { t, id: rec.id, top: 'v2', i: 0, a: {}, tx: [en, th], k: key };
}
const echo = (rec, m, p) => { try { if (UI.log && SB.G && SB.G.state === 'play' && Math.random() < (p == null ? 0.28 : p)) UI.log('[' + T('bw_world') + '] ' + (rec.guildTag ? '[' + rec.guildTag + '] ' : '') + rec.name + ' (BOT): ' + Bots.chatLine(m), '#8fb4e8'); if (UI.modal === 'bots' && UI.st.bots && UI.st.bots.tab === 'chat' && UI.render) UI.render(); } catch (e) { } };
const _post = Bots.postChat;
Bots.postChat = function (rec, t) {
  t = t || Date.now(); const last = lastSaid.get(rec.id) || 0; const tr = Bots.traits(rec);
  if (Math.random() < 0.7 && t - last > 90000 / tr.talk) { const m = compose(rec, t); if (m) { lastSaid.set(rec.id, t); Bots.chat.push(m); if (Bots.chat.length > 120) Bots.chat.shift(); echo(rec, m); return m; } }
  return _post.call(this, rec, t);
};
const _line = Bots.chatLine; Bots.chatLine = function (m) { if (m && m.tx) return m.tx[TH() ? 1 : 0] || m.tx[0]; return _line.apply(this, arguments); };
/* reactions to things that happen (world events, boss kills): a few online bots speak up after a short delay */
Bots.react = function (kind, ctx) {
  try {
    const key = 'ev_' + kind; if (!C[key]) return; const on = Bots.roster.filter(r => Bots.isOnline(r)); if (!on.length) return;
    const n = kind === 'win' || kind === 'fail' ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) { const rec = rpick(on); setTimeout(() => { try { rec._evz = ctx && ctx.zone ? ctx.zone : null; const m = compose(rec, Date.now(), key); rec._evz = null; if (!m) return; Bots.chat.push(m); if (Bots.chat.length > 120) Bots.chat.shift(); echo(rec, m, 0.9); } catch (e) { } }, 1500 + Math.random() * 12000); }
  } catch (e) { console.error('[bots2:react]', e); }
};
Bots.on && Bots.on('levelup', rec => { try { if (!SB.G || SB.G.state !== 'play' || Math.random() > 0.12) return; const on = Bots.roster.filter(r => r !== rec && Bots.isOnline(r)); if (!on.length) return; const w = rpick(on); setTimeout(() => { const m = compose(w, Date.now(), 'gz', rec.name); if (m) { Bots.chat.push(m); if (Bots.chat.length > 120) Bots.chat.shift(); echo(w, m, 0.4); } }, 3000 + Math.random() * 9000); } catch (e) { } });

/* ---------- roster detail: routine block ---------- */
const _det = Bots.detailHtml;
Bots.detailHtml = function (r) {
  let h = _det.apply(this, arguments); try {
    const t = Date.now(), q = Bots.routine(r, t), tr = Bots.traits(r); const lbl = a => T('bw_a_' + a);
    let tl = ''; for (let i = 0; i < 6; i++) { const q2 = Bots.routine(r, t + i * SLOT); tl += '<span style="display:inline-block;margin:0 .25em .15em 0;padding:0 .35em;border-radius:3px;background:#0006;color:' + (q2.act === 'offline' ? '#777' : '#cde') + '">' + E(lbl(q2.act)) + '</span>'; }
    const add = `<div style="grid-column:1/-1;margin-top:.2em" class="sm"><div><span class="dim">${E(T('b2_goal'))}</span> <b>${E(Bots.goalText(r, t) || lbl(q.act))}</b>${q.sync ? ' <span class="dim">(' + E(T('b2_sync')) + ')</span>' : ''}</div><div><span class="dim">${E(T('b2_tone'))}</span> <b>${E(T('b2_t_' + tr.tone))}</b></div><div><span class="dim">${E(T('b2_next'))}</span> ${tl}</div></div>`;
    const i = h.lastIndexOf('</div>'); if (i > 0) h = h.slice(0, i) + add + h.slice(i);
  } catch (e) { console.error('[bots2:detail]', e); } return h;
};
})();
