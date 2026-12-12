/* SINBOUND bots_world: the "living world" layer on top of the 500 simulated adventurers (bots).
   - what each bot is doing right now (activity), per-zone population, simulated world chat (EN + TH)
   - the roster panel (tabs: players / zones / world chat, paging, class filter, search)
   Everything here is LOCAL SIMULATION (no server, no real people) and every bot is labelled BOT. */
(function () {
'use strict';
const SB = window.SB; if (!SB || !SB.Bots || !SB.UI) return;
const Bots = SB.Bots, UI = SB.UI, D = SB.DATA, U = SB.U, T = (k, v) => SB.t(k, v), N = o => SB.n(o), E = U.esc;
const S = SB.STR = SB.STR || {};
Object.assign(S, {
  bw_tab_players: ['Players', 'ผู้เล่น'], bw_tab_zones: ['Zones', 'แผนที่'], bw_tab_chat: ['World chat', 'แชทโลก'],
  bw_online_now: ['online now', 'ออนไลน์ตอนนี้'], bw_total: ['adventurers', 'นักผจญภัย'], bw_all_cls: ['All classes', 'ทุกอาชีพ'],
  bw_search: ['Search name…', 'ค้นหาชื่อ…'], bw_page: ['Page', 'หน้า'], bw_prev: ['‹ Prev', '‹ ก่อนหน้า'], bw_next: ['Next ›', 'ถัดไป ›'],
  bw_act: ['Doing', 'กำลังทำ'],
  bw_a_grind: ['farming monsters', 'ฟาร์มมอนสเตอร์'], bw_a_boss: ['hunting a boss', 'ล่าบอส'], bw_a_dungeon: ['running a dungeon', 'ลงดันเจี้ยน'],
  bw_a_social: ['chatting in town', 'คุยอยู่ในเมือง'], bw_a_pvp: ['practicing PvP', 'ซ้อม PvP'], bw_a_offline: ['offline', 'ออฟไลน์'],
  bw_zone_town: ['Town', 'เมือง'], bw_zone_hint: ['Bots are spread across the world by level band; busier maps show more of them around you.', 'บอทกระจายอยู่ตามช่วงเลเวลของแต่ละแมพ แมพที่คนแน่นจะเจอบอทรอบตัวมากขึ้น'],
  bw_chat_hint: ['Simulated chatter between bots. No real players, no server.', 'บทสนทนาจำลองระหว่างบอท ไม่มีผู้เล่นจริงและไม่มีเซิร์ฟเวอร์'],
  bw_world: ['World', 'โลก'], bw_empty: ['No match.', 'ไม่พบ'], bw_pop: ['Population', 'ประชากร'],
  gm_b_find: ['Find', 'ค้นหา'], gm_b_xadd: ['Add extra bots', 'เพิ่มบอทเสริม'], gm_b_xdel: ['Remove extras', 'ลบบอทเสริม']
});

/* ---------- activity (deterministic per bot per 25-minute slot) ---------- */
function h32(a) { a = (a ^ 61) ^ (a >>> 16); a = (a + (a << 3)) | 0; a = a ^ (a >>> 4); a = Math.imul(a, 0x27d4eb2d); a = a ^ (a >>> 15); return (a >>> 0) / 4294967296; }
const ACTS = ['grind', 'boss', 'dungeon', 'social', 'pvp'];
const MAIN = { grinder: 'grind', boss: 'boss', dungeon: 'dungeon', social: 'social', pvper: 'pvp' };
Bots.activity = function (rec, t) {
  t = t || Date.now(); if (!Bots.isOnline(rec, t)) return 'offline';
  const slot = Math.floor(t / (25 * 60000)), r = h32((rec.rs ^ (slot * 2654435761)) | 0);
  if (r < 0.52) return MAIN[rec.pers] || 'grind';
  return ACTS[Math.floor(h32((r * 4294967296) | 0) * ACTS.length)];
};
/* where a bot is right now (social bots idle in town) */
Bots.where = function (rec, t) { const a = Bots.activity(rec, t); return a === 'social' ? 'town' : rec.zone; };
Bots.population = function (t) {
  t = t || Date.now(); const out = { total: Bots.roster.length, online: 0, zones: {}, acts: {} };
  for (const r of Bots.roster) { const a = Bots.activity(r, t); if (a === 'offline') continue; out.online++; out.acts[a] = (out.acts[a] || 0) + 1; const z = a === 'social' ? 'town' : r.zone; if (z) out.zones[z] = (out.zones[z] || 0) + 1; }
  return out;
};

/* ---------- world chat ---------- */
const CH = {
  lfg: [['LFG {boss} — need 1 more, Lv {lv}+ please', 'หาปาร์ตี้ {boss} ขาดอีก 1 คน เลเวล {lv} ขึ้นไป'], ['LF2M {boss}, I can tank', 'ขาด 2 คน {boss} ผมรับแทงค์เอง'], ['anyone doing {boss}? inv me', 'ใครไป {boss} บ้าง เชิญเราด้วย'], ['{boss} run in 5 min, join!', 'อีก 5 นาทีไป {boss} มาเลย!']],
  boss: [['{boss} is up!! who is joining?', '{boss} เกิดแล้ว!! ใครไปบ้าง'], ['just killed {boss} 😮‍💨 so close', 'เพิ่งล้ม {boss} ได้ เฉียดมาก'], ['{boss} one-shot me again lol', '{boss} ตบทีเดียวตายอีกแล้ว 555'], ['tips for {boss}? keep dying on phase 2', 'มีเทคนิคสู้ {boss} ไหม ตายเฟส 2 ตลอด']],
  brag: [['finally Lv {lv}!!', 'ในที่สุดก็เลเวล {lv} แล้ว!!'], ['Lv {lv} done, grinding {zone} next', 'เลเวล {lv} แล้ว ไปฟาร์ม {zone} ต่อ'], ['{lv} at last, my legs hurt', 'ถึง {lv} สักที เมื่อยมือมาก']],
  trade: [['WTS {item} x10, 1k each, pm me', 'ขาย {item} 10 ชิ้น ชิ้นละ 1k ทักมา'], ['WTB {item} paying well', 'รับซื้อ {item} ให้ราคาดี'], ['anyone selling {item}?', 'ใครมี {item} ขายบ้าง']],
  zone: [['{zone} is so crowded today', '{zone} คนเยอะมากวันนี้'], ['best spot to farm in {zone}?', 'จุดฟาร์มใน {zone} ตรงไหนดี'], ['{zone} mobs hit way harder than I expected', 'มอนใน {zone} แรงกว่าที่คิด'], ['quiet in {zone} right now, come farm', '{zone} ตอนนี้เงียบ มาฟาร์มกัน']],
  chat: [['gm everyone', 'สวัสดีทุกคน'], ['anyone else lagging?', 'ใครแลคบ้างไหม'], ['this game eats my whole evening', 'เกมนี้กินเวลาทั้งเย็นเลย'], ['need a coffee break brb', 'ขอพักกินกาแฟแป๊บ เดี๋ยวมา'], ['lol my drop luck is cursed', 'ดวงดรอปผมโดนสาป 555'], ['nice build btw, what skills?', 'บิลด์สวยนะ ใช้สกิลอะไรบ้าง'], ['gg all', 'gg ทุกคน'], ['wait, you can dodge that?', 'เดี๋ยวนะ หลบท่านั้นได้เหรอ'], ['pvp 1v1 anyone? friendly', 'ใครว่างดวล 1v1 บ้าง เอาเบาๆ'], ['night shift crew where you at', 'สายดึกอยู่ไหนกัน'], ['I swear that crit was mine', 'สาบานว่าคริอันนั้นของผม'], ['sin skills are op', 'สกิลบาปแรงจัด'], ['why does my potion always run out at the boss', 'ทำไมยาหมดตอนสู้บอสทุกที'], ['good morning, grind time', 'อรุณสวัสดิ์ เริ่มฟาร์มกัน']],
  guild: [['recruiting active players for our guild, pm me', 'กิลด์เปิดรับสมาชิกที่เล่นประจำ ทักมาได้'], ['looking for a chill guild', 'หากิลด์สบายๆ เข้าอยู่']]
};
const WEIGHT = [['lfg', 22], ['boss', 14], ['brag', 8], ['trade', 14], ['zone', 12], ['chat', 24], ['guild', 6]];
const TOT = WEIGHT.reduce((a, w) => a + w[1], 0);
const rpick = a => a[Math.floor(Math.random() * a.length)];
const bossIds = () => Object.keys(D.BOSSES || {});
const matIds = () => Object.keys(D.MATS || {});
const fieldIds = () => Object.keys(D.ZONES || {}).filter(z => D.ZONES[z].kind === 'field' && D.ZONES[z].lv);
Bots.chat = [];
function mkMsg(rec, t) {
  let r = Math.random() * TOT, top = 'chat'; for (const w of WEIGHT) { if ((r -= w[1]) < 0) { top = w[0]; break; } }
  const i = Math.floor(Math.random() * CH[top].length), a = {};
  const bs = bossIds().filter(b => { const bl = D.BOSSES[b].lv; return !bl || bl[0] <= rec.lv + 12; }); a.boss = rpick(bs.length ? bs : bossIds());
  a.item = rpick(matIds()); a.zone = rec.zone || rpick(fieldIds()); a.lv = top === 'lfg' ? Math.max(1, rec.lv - 3) : rec.lv;
  return { t, id: rec.id, top, i, a };
}
Bots.chatLine = function (m) {
  const L = CH[m.top][m.i] || CH.chat[0], th = SB.settings && SB.settings.lang === 'th'; let s = L[th ? 1 : 0] || L[0];
  const A = m.a || {};
  return s.replace(/\{(\w+)\}/g, (_, k) => {
    if (k === 'boss') return D.BOSSES[A.boss] ? N(D.BOSSES[A.boss].name) : '?';
    if (k === 'item') return D.MATS[A.item] ? N(D.MATS[A.item]) : '?';
    if (k === 'zone') return D.ZONES[A.zone] ? N(D.ZONES[A.zone].name) : '?';
    return A[k] != null ? A[k] : '';
  });
};
Bots.postChat = function (rec, t) {
  const m = mkMsg(rec, t || Date.now()); Bots.chat.push(m); if (Bots.chat.length > 120) Bots.chat.shift();
  if (UI.log && SB.G && SB.G.state === 'play' && Math.random() < 0.28) UI.log('[' + T('bw_world') + '] ' + (rec.guildTag ? '[' + rec.guildTag + '] ' : '') + rec.name + ' (BOT): ' + Bots.chatLine(m), '#8fb4e8');
  if (UI.modal === 'bots' && UI.st.bots && UI.st.bots.tab === 'chat' && UI.render) UI.render();
  return m;
};
function chatTick() {
  if (document.hidden) return; const on = Bots.roster.filter(r => Bots.isOnline(r)); if (!on.length) return;
  if (Math.random() < Math.min(0.9, on.length / 220)) Bots.postChat(rpick(on));
}
/* seed with some earlier chatter so the panel is not empty on first open */
function seedChat() {
  const on = Bots.roster.filter(r => Bots.isOnline(r)); const pool = on.length ? on : Bots.roster; if (!pool.length) return;
  const now = Date.now(); for (let k = 14; k > 0; k--) { const m = mkMsg(rpick(pool), now - k * 37000 - Math.random() * 20000); Bots.chat.push(m); }
}
let lastBoss = 0;
Bots.on('bossdown', rec => { const now = Date.now(); if (now - lastBoss > 20000 && Math.random() < 0.35) { lastBoss = now; const m = mkMsg(rec, Date.now()); m.top = 'boss'; m.i = 1; Bots.chat.push(m); if (Bots.chat.length > 120) Bots.chat.shift(); } });

/* ---------- roster panel ---------- */
const PAGE = 20;
const pst = () => (UI.st.bots = Object.assign({ tab: 'players', f: 'all', s: 'lv', cls: '', q: '', pg: 0, sel: null }, UI.st.bots || {}));
const clsName = c => N((D.CLASSES[c] || {}).name || c);
const zoneName = z => z === 'town' ? T('bw_zone_town') : (z && D.ZONES[z] ? N(D.ZONES[z].name) : '—');
const timeStr = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
function tabsHtml(s) { return `<div class="bar">` + [['players', 'bw_tab_players'], ['zones', 'bw_tab_zones'], ['chat', 'bw_tab_chat']].map(([k, l]) => `<button class="b sm ${s.tab === k ? 'act' : ''}" data-a="bottab" data-k="${k}">${E(T(l))}</button>`).join('') + `</div>`; }
function playersHtml(s) {
  const t = Date.now(); let list = Bots.roster.slice();
  if (s.f === 'on') list = list.filter(r => Bots.isOnline(r, t));
  if (s.cls) list = list.filter(r => r.cls === s.cls);
  if (s.q) { const q = s.q.toLowerCase(); list = list.filter(r => r.name.toLowerCase().includes(q)); }
  const key = { lv: r => r.lv * 1e3 + r.para, power: Bots.power, boss: r => r.stats.boss, rating: r => r.rating }[s.s] || Bots.power; list.sort((a, b) => key(b) - key(a));
  const pages = Math.max(1, Math.ceil(list.length / PAGE)); if (s.pg >= pages) s.pg = pages - 1; if (s.pg < 0) s.pg = 0;
  let h = `<div class="bar">`;
  for (const [k, l] of [['all', 'bot_filter_all'], ['on', 'bot_filter_on']]) h += `<button class="b sm ${s.f === k ? 'act' : ''}" data-a="botf" data-k="${k}">${E(T(l))}</button>`;
  h += ` <select data-c="botcls"><option value="">${E(T('bw_all_cls'))}</option>${Object.keys(D.CLASSES).map(c => `<option value="${c}" ${s.cls === c ? 'selected' : ''}>${E(clsName(c))}</option>`).join('')}</select>`;
  h += ` <input placeholder="${E(T('bw_search'))}" data-i="botq" value="${E(s.q)}" style="width:9em">`;
  h += ` <span class="dim">${E(T('bot_sort'))}:</span> `; for (const [k, l] of [['lv', 'bot_s_lv'], ['power', 'bot_s_power'], ['boss', 'bot_s_boss'], ['rating', 'bot_s_rating']]) h += `<button class="b sm ${s.s === k ? 'act' : ''}" data-a="bots_" data-k="${k}">${E(T(l))}</button>`;
  h += `</div><div class="botlist">`;
  const slice = list.slice(s.pg * PAGE, s.pg * PAGE + PAGE);
  if (!slice.length) h += `<div class="dim">${E(T('bw_empty'))}</div>`;
  for (const r of slice) { const on = Bots.isOnline(r, t); h += `<div class="botrow ${s.sel === r.id ? 'sel' : ''}" data-a="botsel" data-id="${r.id}"><span class="od ${on ? 'on' : ''}"></span>${Bots.markHtml()}<b>${E(Bots.label(r))}</b><span class="dim">${E(clsName(r.cls))}</span><span>${E(T('bot_lv'))} ${r.lv}${r.para ? '+' + r.para : ''}</span><span>${U.fmt(Bots.power(r))}</span><span class="dim">${E(zoneName(Bots.where(r, t)))}</span></div>${s.sel === r.id ? Bots.detailHtml(r).replace('</div></div>', `</div><div style="grid-column:1/-1" class="dim">${E(T('bw_act'))}: ${E(T('bw_a_' + Bots.activity(r, t)))}</div></div>`) : ''}`; }
  h += `</div><div class="bar" style="margin-top:.4em;justify-content:center"><button class="b sm" data-a="botpg" data-d="-1" ${s.pg <= 0 ? 'disabled' : ''}>${E(T('bw_prev'))}</button><span class="dim">${E(T('bw_page'))} ${s.pg + 1}/${pages} · ${list.length}</span><button class="b sm" data-a="botpg" data-d="1" ${s.pg >= pages - 1 ? 'disabled' : ''}>${E(T('bw_next'))}</button></div>`;
  return h;
}
function zonesHtml() {
  const pop = Bots.population(), z = D.ZONES; let ids = fieldIds().sort((a, b) => z[a].lv[0] - z[b].lv[0]); const mx = Math.max(1, ...ids.map(i => pop.zones[i] || 0), pop.zones.town || 0);
  const row = (id, nm, lvs) => { const n = pop.zones[id] || 0; return `<div class="botrow" style="grid-template-columns:minmax(8em,1.5fr) 5em 1fr 3em;cursor:default"><b>${E(nm)}</b><span class="dim">${lvs}</span><span style="display:block;height:.55em;background:#2a2018;align-self:center"><i style="display:block;height:100%;width:${Math.round(n / mx * 100)}%;background:#5c8a5c"></i></span><span style="text-align:right">${n}</span></div>`; };
  let h = `<div class="dim sm" style="margin:.3em 0">${E(T('bw_pop'))}: <b>${pop.online}</b> ${E(T('bw_online_now'))} / ${pop.total} ${E(T('bw_total'))} · ${['grind', 'boss', 'dungeon', 'social', 'pvp'].map(a => E(T('bw_a_' + a)) + ' ' + (pop.acts[a] || 0)).join(' · ')}</div><div class="botlist">`;
  h += row('town', T('bw_zone_town'), '');
  for (const id of ids) h += row(id, N(z[id].name), 'Lv ' + z[id].lv[0] + '–' + z[id].lv[1]);
  return h + `</div><div class="dim sm" style="margin-top:.5em">${E(T('bw_zone_hint'))}</div>`;
}
function chatHtml() {
  let h = `<div class="dim sm" style="margin:.3em 0">${E(T('bw_chat_hint'))}</div><div class="botlist" style="font-size:.88em">`;
  for (const m of Bots.chat.slice(-40).reverse()) { const r = Bots.get(m.id); if (!r) continue; h += `<div class="botrow" style="grid-template-columns:3em 3.2em minmax(7em,1.2fr) 4fr;cursor:default"><span class="dim">${timeStr(m.t)}</span>${Bots.markHtml()}<b>${E(Bots.label(r))}</b><span>${E(Bots.chatLine(m))}</span></div>`; }
  return h + `</div>`;
}
UI.panels.bots = function () {
  const s = pst(); UI.st.bots = s;
  let h = `<div class="warn">${Bots.markHtml()} ${E(T('bot_note'))}</div><div class="dim sm" style="margin:.3em 0">${E(T('bot_rule'))}</div>` + tabsHtml(s);
  h += s.tab === 'zones' ? zonesHtml() : s.tab === 'chat' ? chatHtml() : playersHtml(s);
  h += `<div class="dim sm" style="margin-top:.5em">${E(T('bot_panel_hint'))}</div>`;
  return { title: T('bot_title') + ' · ' + Bots.onlineCount() + '/' + Bots.roster.length, html: h };
};
const A = UI.acts;
A.bottab = d => { pst().tab = d.k; UI.render(); };
A.botf = d => { const s = pst(); s.f = d.k; s.pg = 0; UI.render(); };
A.bots_ = d => { const s = pst(); s.s = d.k; s.pg = 0; UI.render(); };
A.botsel = d => { const s = pst(); s.sel = s.sel === d.id ? null : d.id; UI.render(); };
A.botpg = d => { const s = pst(); s.pg += +d.d; UI.render(); };
A.botcls = (d, e, v) => { const s = pst(); s.cls = v || ''; s.pg = 0; UI.render(); };
A.botq = (d, e, v) => { const s = pst(); s.q = v; s.pg = 0; const pos = e.target.selectionStart; UI.render(); const inp = document.querySelector('#win input[data-i="botq"]'); if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); } };

/* ---------- boot ---------- */
seedChat(); setInterval(chatTick, 7000);
})();
