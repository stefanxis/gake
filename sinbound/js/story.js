/* SINBOUND Seven Sin Story (system 14, roadmap L1): seven parallel chapters (one per sin), each with a prologue, a kill task,
   a world-changing choice (Mercy or Power), a sin-boss trial and an epilogue; the seven choices decide one of three endings.
   Key U. Text is bilingual. State: c.story. Everything local. */
(function () {
'use strict';
const SB = window.SB, D = SB.DATA, C = SB.Combat, UI = SB.UI, Game = SB.Game, T = (k, v) => SB.t(k, v), N = SB.n;
if (!C || !UI || !Game) return;
const L = (en, th) => ({ en, th }), E = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), St = SB.Story = {};
/* per chapter: boss, kills needed, prologue, task text, choice prompt, A (mercy) / B (power) = [label, outcome, world echo], victory line */
const CH = {
  wrath: { boss: 'wrath_titan', n: 30,
    pro: L('Ash falls across the forge-fields. The Wrath Titan beats a drum no one can hear, and every village that hears it starts burning its own roofs.', 'เถ้าถ่านโปรยเหนือทุ่งหลอม ไททันโทสะตีกลองที่ไม่มีใครได้ยิน และหมู่บ้านที่ได้ยินเสียงก็เริ่มเผาหลังคาของตัวเอง'),
    task: L('Calm the embers: defeat {n} monsters.', 'ดับถ่านร้อน: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('A one-armed smith shows you the Titan\'s last chain. "Break it and he may weep. Forge it and you hold his fury."', 'ช่างตีเหล็กแขนเดียวชี้ไปที่โซ่เส้นสุดท้ายของไททัน "หักมันแล้วเขาอาจร้องไห้ ตีมันเป็นอาวุธแล้วเจ้าจะถือโทสะของเขา"'),
    A: [L('Break the chain', 'หักโซ่'), L('The chain snaps. Somewhere, a very large man sits down in the ashes.', 'โซ่ขาด ที่ไหนสักแห่ง ชายร่างใหญ่ทรุดนั่งลงบนกองเถ้า'), L('The burnt villages are rebuilt; smiths sell at fair prices.', 'หมู่บ้านที่ถูกเผาถูกสร้างใหม่ ช่างตีเหล็กขายราคาเป็นธรรม')],
    B: [L('Forge it into a weapon', 'ตีโซ่เป็นอาวุธ'), L('The chain glows like a vein. The drum is now yours to beat.', 'โซ่เรืองรองเหมือนเส้นเลือด ตอนนี้กลองเป็นของเจ้า'), L('The forge-fields burn colder and weapons grow cheap but sharp.', 'ทุ่งหลอมเย็นลง อาวุธถูกลงแต่คมกว่าเดิม')],
    win: L('The Titan falls. The drum stops, and the silence is the loudest thing you have ever heard.', 'ไททันล้มลง กลองหยุด และความเงียบดังที่สุดเท่าที่เจ้าเคยได้ยิน') },
  pride: { boss: 'pride_archon', n: 40,
    pro: L('A throne hangs in the sky for whoever looks down on everyone. The Archon has sat there so long that it has forgotten there is a ground.', 'บัลลังก์ลอยอยู่บนฟ้าเพื่อผู้ที่มองทุกคนต่ำกว่า อาร์คอนนั่งอยู่ที่นั่นนานจนลืมว่ามีพื้นดิน'),
    task: L('Climb the ranks: defeat {n} monsters.', 'ไต่ขั้น: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('The Archon\'s mirror shows you crowned. "Kneel to it and be honest about what you want. Or shatter it and be no one\'s reflection."', 'กระจกของอาร์คอนสะท้อนเจ้าสวมมงกุฎ "คุกเข่าให้มันและยอมรับสิ่งที่เจ้าต้องการ หรือทุบมันแล้วไม่เป็นเงาสะท้อนของใคร"'),
    A: [L('Shatter the mirror', 'ทุบกระจก'), L('A thousand little crowns fall like rain. The Archon looks down at last.', 'มงกุฎเล็ก ๆ นับพันร่วงเหมือนสายฝน อาร์คอนมองลงมาเสียที'), L('Nobles in the capital start to listen to commoners.', 'ขุนนางในเมืองหลวงเริ่มฟังสามัญชน')],
    B: [L('Kneel and take the crown', 'คุกเข่าและรับมงกุฎ'), L('It fits terribly well.', 'มันพอดีตัวอย่างน่ากลัว'), L('Banners with your sign appear above every gate.', 'ธงที่มีตราของเจ้าปรากฏเหนือทุกประตู')],
    win: L('The Archon lands. He is shorter than his shadow.', 'อาร์คอนลงสู่พื้น เขาเตี้ยกว่าเงาของตัวเอง') },
  lust: { boss: 'lust_siren', n: 30,
    pro: L('Fishermen walk into the sea smiling. The Siren sings a name to each of them, and each hears the name of someone they lost.', 'ชาวประมงเดินเข้าทะเลทั้งรอยยิ้ม ไซเรนร้องชื่อให้ทุกคน และทุกคนได้ยินชื่อของคนที่เสียไป'),
    task: L('Follow the song: defeat {n} monsters.', 'ตามเสียงเพลง: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('Her captives sleep in nets of pearl. "Cut them free and the song ends," says a drowned voice. "Keep it and I will sing only for you."', 'เชลยของนางหลับในตาข่ายไข่มุก "ตัดให้เป็นอิสระแล้วเพลงจะจบ" เสียงจมน้ำกล่าว "เก็บไว้แล้วข้าจะร้องให้เจ้าคนเดียว"'),
    A: [L('Cut the captives free', 'ตัดเชลยให้เป็นอิสระ'), L('They wake, confused, wet, and alive.', 'พวกเขาตื่น งงงัน เปียกโชก และยังมีชีวิต'), L('Fishing villages recover; the harbour fills with boats.', 'หมู่บ้านชาวประมงฟื้นตัว ท่าเรือเต็มไปด้วยเรือ')],
    B: [L('Keep the song', 'เก็บเพลงไว้'), L('The melody settles in your ear like a second heartbeat.', 'ทำนองฝังอยู่ในหูเจ้าเหมือนหัวใจดวงที่สอง'), L('Sailors avoid the coast; the sea grows quiet and strange.', 'กะลาสีเลี่ยงชายฝั่ง ทะเลเงียบและแปลกประหลาด')],
    win: L('The Siren sings one last note. It is not a name.', 'ไซเรนร้องโน้ตสุดท้าย มันไม่ใช่ชื่อใคร') },
  envy: { boss: 'envy_mirage', n: 35,
    pro: L('Everyone in the border town wants someone else\'s life, and the Mirage is happy to lend one: faces, voices, even debts.', 'ทุกคนในเมืองชายแดนอยากได้ชีวิตของคนอื่น และมิราจยินดีให้ยืม ทั้งใบหน้า เสียง และแม้แต่หนี้สิน'),
    task: L('Find the original: defeat {n} monsters.', 'ตามหาตัวจริง: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('The Mirage offers you your own face, perfected. "Tear it off the people it fooled, or wear it. The mask is lighter than the truth."', 'มิราจยื่นใบหน้าของเจ้าที่สมบูรณ์แบบมาให้ "ดึงมันออกจากคนที่ถูกหลอก หรือสวมมันเสีย หน้ากากเบากว่าความจริง"'),
    A: [L('Reveal the true faces', 'เปิดเผยใบหน้าที่แท้จริง'), L('The town gasps, then, slowly, laughs.', 'ทั้งเมืองสะอึก แล้วค่อย ๆ หัวเราะ'), L('Rumours calm down; neighbours trust each other more.', 'ข่าวลือสงบ เพื่อนบ้านไว้ใจกันมากขึ้น')],
    B: [L('Wear the borrowed face', 'สวมใบหน้าที่ยืมมา'), L('For a moment you cannot remember which face was first.', 'ชั่วขณะหนึ่งเจ้าจำไม่ได้ว่าหน้าไหนมาก่อน'), L('Strangers greet you like an old friend, and mean it.', 'คนแปลกหน้าทักเจ้าเหมือนเพื่อนเก่า และจริงใจด้วย')],
    win: L('The Mirage shatters into a hundred reflections, each one a little different from yours.', 'มิราจแตกเป็นเงาร้อยบาน แต่ละบานต่างจากเจ้าเพียงเล็กน้อย') },
  gluttony: { boss: 'gluttony_maw', n: 35,
    pro: L('The granaries are empty and the Maw is not hungry. It eats because there is a hole where wanting should be.', 'ยุ้งฉางว่างเปล่าและมอว์ไม่ได้หิว มันกินเพราะตรงที่ควรมีความอยากมีเพียงหลุม'),
    task: L('Fill the larder: defeat {n} monsters.', 'เติมคลังอาหาร: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('Inside the Maw\'s larder are crops for three winters. "Hand them out and the village lives. Seal the Maw and nobody ever starves again—including it."', 'ในคลังของมอว์มีผลผลิตพอสามฤดูหนาว "แจกจ่ายแล้วหมู่บ้านรอด หรือผนึกมอว์แล้วไม่มีใครอดอีก รวมทั้งมัน"'),
    A: [L('Feed the village', 'เลี้ยงหมู่บ้าน'), L('Every table has bread tonight. Nobody asks where it came from.', 'คืนนี้ทุกโต๊ะมีขนมปัง ไม่มีใครถามว่ามาจากไหน'), L('Markets reopen; food is cheap for a season.', 'ตลาดเปิดอีกครั้ง อาหารราคาถูกตลอดหนึ่งฤดู')],
    B: [L('Seal the Maw and its stores', 'ผนึกมอว์พร้อมคลัง'), L('The stone door closes with a satisfied sound.', 'ประตูหินปิดลงพร้อมเสียงพึงพอใจ'), L('The guild controls the grain, and it pays in favours.', 'กิลด์ควบคุมธัญพืชและตอบแทนด้วยบุญคุณ')],
    win: L('The Maw closes. For the first time it has nothing to chew but silence.', 'มอว์หุบปาก เป็นครั้งแรกที่มันไม่มีอะไรให้เคี้ยวนอกจากความเงียบ') },
  greed: { boss: 'greed_hoarder', n: 40,
    pro: L('The Hoarder\'s hill is made of coins, and under the coins, of people who counted them for too long.', 'เนินของฮอร์เดอร์สร้างจากเหรียญ และใต้เหรียญคือผู้คนที่นับมันนานเกินไป'),
    task: L('Count the cost: defeat {n} monsters.', 'นับต้นทุน: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('A cracked chest holds the town\'s stolen savings. "Return every coin," the clerk whispers, "or take your share. Honestly, you earned it."', 'หีบร้าวใบหนึ่งบรรจุเงินออมที่ถูกขโมยของเมือง "คืนทุกเหรียญ" เสมียนกระซิบ "หรือเอาส่วนแบ่งของเจ้า ตามตรงเจ้าสมควรได้"'),
    A: [L('Return every coin', 'คืนทุกเหรียญ'), L('A widow cries. A child counts the coins out loud.', 'หญิงม่ายร้องไห้ เด็กน้อยนับเหรียญเสียงดัง'), L('The bank reopens; prices settle.', 'ธนาคารเปิดใหม่ ราคาสินค้าคงที่')],
    B: [L('Take a generous share', 'เก็บส่วนแบ่งอย่างใจกว้าง'), L('The coins are warm, as if they remember hands.', 'เหรียญอุ่น ราวกับจำมือคนได้'), L('Merchants court you; everything has a price, and you know it.', 'พ่อค้าเอาใจเจ้า ทุกอย่างมีราคา และเจ้ารู้ดี')],
    win: L('The Hoarder collapses into a heap of coins that, for once, are only coins.', 'ฮอร์เดอร์ยุบเป็นกองเหรียญที่ครั้งนี้เป็นเพียงเหรียญ') },
  sloth: { boss: 'sloth_wyrm', n: 30,
    pro: L('Snow has been falling for a hundred years on the Wyrm\'s mountain, and the valley below has stopped asking when it will end.', 'หิมะตกบนภูเขาของไวร์มมาร้อยปี และหุบเขาข้างล่างเลิกถามว่ามันจะหยุดเมื่อไร'),
    task: L('Break the stillness: defeat {n} monsters.', 'ทำลายความนิ่ง: ปราบมอนสเตอร์ {n} ตัว'),
    ask: L('The Wyrm dreams of a spring that never came. "Wake it gently and the thaw begins. Or let it sleep, and harvest the frost heart under its ribs."', 'ไวร์มฝันถึงฤดูใบไม้ผลิที่ไม่เคยมา "ปลุกอย่างเบามือแล้วหิมะจะละลาย หรือปล่อยให้หลับต่อและเก็บหัวใจน้ำแข็งใต้ซี่โครงมัน"'),
    A: [L('Wake it gently', 'ปลุกอย่างอ่อนโยน'), L('A long, slow breath. Water begins to run.', 'ลมหายใจยาวช้า น้ำเริ่มไหล'), L('The valley thaws; orchards bloom out of season.', 'หุบเขาละลาย สวนผลไม้ออกดอกนอกฤดู')],
    B: [L('Let it sleep, take the frost heart', 'ปล่อยให้หลับและเอาหัวใจน้ำแข็ง'), L('The heart is cold enough to feel like certainty.', 'หัวใจเย็นจนให้ความรู้สึกเหมือนความแน่ใจ'), L('The snow stays; trade routes pay for safe passage.', 'หิมะยังอยู่ เส้นทางการค้าจ่ายค่าผ่านทางปลอดภัย')],
    win: L('The Wyrm exhales once, and goes back to dreaming.', 'ไวร์มถอนหายใจครั้งหนึ่งแล้วกลับไปฝันต่อ') }
};
const ORDER = ['wrath', 'pride', 'lust', 'envy', 'gluttony', 'greed', 'sloth'];
const END = {
  mercy: { name: L('Ending: Redemption', 'ฉากจบ: การไถ่บาป'), txt: L('The Seven do not rise to kill you. One by one they sit at your table. The world does not forgive itself, but it learns to say please.', 'ทั้งเจ็ดไม่ลุกขึ้นมาสังหารเจ้า พวกเขามานั่งที่โต๊ะของเจ้าทีละคน โลกไม่ได้ให้อภัยตัวเอง แต่เรียนรู้ที่จะพูดว่าขอร้อง'), title: L('The Redeemer', 'ผู้ไถ่บาป'), stats: { maxHp: 500, def: 40, mdef: 40, leech: 1.5 } },
  power: { name: L('Ending: Dominion', 'ฉากจบ: ผู้ครองบัลลังก์'), txt: L('Seven chains, seven crowns, seven drums. The world obeys, and the obedience is very quiet. You hope that is peace.', 'โซ่เจ็ดเส้น มงกุฎเจ็ดใบ กลองเจ็ดใบ โลกเชื่อฟัง และการเชื่อฟังนั้นเงียบมาก เจ้าหวังว่ามันคือสันติภาพ'), title: L('The Sovereign', 'ผู้ครองบัลลังก์'), stats: { allDmg: 12, crit: 5, critDmg: 30 } },
  balance: { name: L('Ending: The Quiet Ledger', 'ฉากจบ: บัญชีที่เงียบงัน'), txt: L('You gave some things back and kept some things. The Seven watch from their ruins, unsure whether to thank you or fear you. So does the world.', 'เจ้าคืนบางสิ่งและเก็บบางสิ่งไว้ ทั้งเจ็ดมองจากซากปรักหักพังโดยไม่แน่ใจว่าจะขอบคุณหรือกลัวเจ้า โลกก็เช่นกัน'), title: L('The Arbiter', 'ผู้ชี้ขาด'), stats: { allDmg: 6, maxHp: 250, cdr: 6, gold: 15 } }
};
St.CH = CH; St.END = END;
const S = () => { const c = SB.G && SB.G.c; if (!c) return null; const s = c.story = c.story || {}; s.ch = s.ch || {}; s.mercy = s.mercy || 0; s.power = s.power || 0; s.titles = s.titles || []; return s; };
const ch = id => { const s = S(); return s.ch[id] = s.ch[id] || { st: 0, n: 0, ch: null }; };
const need = id => Math.max(5, D.BOSSES[CH[id].boss].lv[0] - 2);
/* permanent echoes of choices: each Mercy +50 HP +4 DEF, each Power +1.5% damage +0.5 crit; ending adds its own */
const _cs = SB.calcStats;
SB.calcStats = function (c, extra) {
  const s = c && c.story; if (s && (s.mercy || s.power || s.ending)) { const ex = Object.assign({}, extra || {}), add = (k, v) => ex[k] = (ex[k] || 0) + v; add('maxHp', s.mercy * 50); add('def', s.mercy * 4); add('allDmg', s.power * 1.5); add('crit', s.power * 0.5); if (s.ending && END[s.ending]) for (const k in END[s.ending].stats) add(k, END[s.ending].stats[k]); extra = ex; }
  return _cs.call(this, c, extra);
};
St.start = function (id) { const s = S(), c = SB.G.c, h = ch(id); if (h.st !== 0 || c.lv < need(id)) return false; h.st = 1; h.n = 0; UI.toast(N(D.SINS[id].name) + ': ' + N(CH[id].pro).slice(0, 40) + '…', D.SINS[id].color); return true; };
St.choose = function (id, k) { const h = ch(id), s = S(); if (h.st !== 2) return false; h.ch = k; h.st = 3; if (k === 'A') s.mercy++; else s.power++; Game.recalc(); return true; };
St.finish = function (id) {
  const s = S(), c = SB.G.c, h = ch(id), d = D.SINS[id], b = D.BOSSES[CH[id].boss], own = c.sin === id; h.st = 4;
  const g = Math.round((400 + c.lv * 120) * (own ? 1.5 : 1)); C.gold(g); C.xp(Math.round((300 + c.lv * 90) * (own ? 1.5 : 1)));
  const it = own && SB.rollUnique ? SB.rollUnique(c.lv + 2, 1) : SB.genItem(c.lv + 2, { min: 5, bonus: 1 }); if (it) SB.addItem(c, it);
  if (h.ch === 'A') { SB.addItem(c, SB.mat('blessed', 1)); s.titles.push(id + '_A'); } else { SB.addItem(c, SB.mat('whet', 1)); s.titles.push(id + '_B'); }
  UI.toast(N(d.name) + ' ✓ ' + N(CH[id].win), d.color); Game.recalc();
  if (ORDER.every(k => S().ch[k] && S().ch[k].st === 4) && !s.ending) { s.ending = s.mercy >= 5 ? 'mercy' : s.power >= 5 ? 'power' : 'balance'; s.titles.push('end_' + s.ending); UI.toast(N(END[s.ending].name), '#ffd23f'); Game.recalc(); }
};
{ const k0 = C.killEnemy; C.killEnemy = function (e) { const r = k0.apply(this, arguments); try {
  const s = S(); if (s && e && !e.pb && e.kind !== 'bot' && e.kind !== 'dummy' && !(SB.G.run && SB.G.run.pvp)) for (const id of ORDER) { const h = s.ch[id]; if (!h) continue;
    if (h.st === 1 && e.kind !== 'boss') { h.n++; if (h.n >= CH[id].n) { h.st = 2; UI.toast(N(D.SINS[id].name) + ': ' + T('st_choice_now'), D.SINS[id].color); } }
    else if (h.st === 3 && e.kind === 'boss' && e.bid === CH[id].boss) St.finish(id); }
} catch (er) { console.error('[story]', er); } return r; }; }
/* ---- panel ---- */
const A = UI.acts;
UI.panels.story = function () {
  const s = S(), c = SB.G.c; if (!s) return { title: T('st_title'), html: '' }; const sel = UI.st.stSel || 'wrath';
  let h = '<div class="bar" style="flex-wrap:wrap;gap:.3em">' + ORDER.map(id => { const d = D.SINS[id], hh = s.ch[id] || { st: 0 }; return '<button class="b sm ' + (sel === id ? 'act' : '') + '" style="border-color:' + d.color + '" data-a="st_sel" data-id="' + id + '">' + (hh.st === 4 ? '✓ ' : '') + E(N(d.name)) + '</button>'; }).join('') + '</div>';
  h += '<div class="dim" style="margin:.3em 0">' + E(T('st_tally', { a: s.mercy, b: s.power })) + (s.ending ? ' · <b style="color:#ffd23f">' + E(N(END[s.ending].name)) + '</b>' : '') + '</div>';
  const d = D.SINS[sel], cc = CH[sel], hh = ch(sel), bn = N(D.BOSSES[cc.boss].name), own = c.sin === sel;
  h += '<div class="card" style="padding:.5em .7em;border:1px solid ' + d.color + '77;border-left:4px solid ' + d.color + ';border-radius:6px"><b style="color:' + d.color + ';font-size:1.1em">' + E(N(d.name)) + '</b> <span class="dim">— ' + E(bn) + (own ? ' · ' + E(T('st_yours')) : '') + '</span><p style="font-style:italic">' + E(N(cc.pro)) + '</p>';
  if (hh.st === 0) h += c.lv >= need(sel) ? '<button class="b sm act" data-a="st_start" data-id="' + sel + '">' + E(T('st_begin')) + '</button>' : '<span class="bad">' + E(T('st_lvreq', { n: need(sel) })) + '</span>';
  if (hh.st === 1) h += '<div>' + E(N(cc.task).replace('{n}', cc.n)) + ' <b>' + hh.n + '/' + cc.n + '</b></div>';
  if (hh.st === 2) h += '<p>' + E(N(cc.ask)) + '</p>' + ['A', 'B'].map(k => '<div style="margin:.25em 0"><button class="b sm act" data-a="st_choose" data-id="' + sel + '" data-k="' + k + '">' + E(N(cc[k][0])) + '</button> <span class="dim">' + E(T(k === 'A' ? 'st_mercy' : 'st_power')) + '</span></div>').join('');
  if (hh.st === 3) h += '<p>' + E(N(cc[hh.ch][1])) + '</p><div class="dim">' + E(T('st_boss', { b: bn })) + '</div><button class="b sm act" data-a="st_boss" data-id="' + sel + '">' + E(T('st_go')) + '</button>';
  if (hh.st === 4) h += '<p>' + E(N(cc[hh.ch][1])) + '</p><p><b>' + E(T('st_world')) + ':</b> ' + E(N(cc[hh.ch][2])) + '</p><p class="dim">' + E(N(cc.win)) + '</p>';
  h += '</div>';
  if (s.ending) h += '<div class="card" style="margin-top:.5em;padding:.5em .7em;border:1px solid #ffd23f77;border-radius:6px"><b style="color:#ffd23f">' + E(N(END[s.ending].name)) + '</b> — ' + E(N(END[s.ending].title)) + '<p>' + E(N(END[s.ending].txt)) + '</p></div>';
  else h += '<div class="dim" style="margin-top:.5em">' + E(T('st_endhint')) + '</div>';
  return { title: T('st_title'), html: '<div style="padding:.2em .1em">' + h + '<div class="dim" style="margin-top:.5em;font-size:.85em">' + E(T('st_note')) + '</div></div>' };
};
A.st_sel = d => { UI.st.stSel = d.id; UI.render(); };
A.st_start = d => { St.start(d.id); UI.render(); };
A.st_choose = d => { St.choose(d.id, d.k); UI.render(); };
A.st_boss = d => { const id = d.id; UI.close(); try { Game.enterZone('dungeon', { diff: 0, boss: CH[id].boss }); } catch (e) { console.error(e); } };
Object.assign(SB.STR, {
  st_title: ['Seven Sin Story', 'เนื้อเรื่องเจ็ดบาป'], st_btn: ['Story ({k})', 'เนื้อเรื่อง ({k})'], k_story: ['Story panel', 'หน้าเนื้อเรื่อง'], st_begin: ['Begin this chapter', 'เริ่มบทนี้'], st_lvreq: ['Needs Lv {n}.', 'ต้องเลเวล {n}'],
  st_choice_now: ['a choice awaits (U)', 'มีทางเลือกรออยู่ (U)'], st_tally: ['Mercy {a} · Power {b}  (5+ of either decides the ending)', 'เมตตา {a} · อำนาจ {b}  (ครบ 5 ฝั่งใดฝั่งหนึ่งจะกำหนดฉากจบ)'], st_yours: ['your sin', 'บาปของคุณ'],
  st_mercy: ['Mercy: +50 max HP, +4 DEF forever', 'เมตตา: HP สูงสุด +50 DEF +4 ถาวร'], st_power: ['Power: +1.5% damage, +0.5% crit forever', 'อำนาจ: ดาเมจ +1.5% คริ +0.5% ถาวร'], st_boss: ['Face {b} in its trial dungeon.', 'เผชิญหน้า {b} ในดันเจี้ยนทดสอบ'], st_go: ['Enter', 'เข้าไป'], st_world: ['The world', 'ผลต่อโลก'],
  st_endhint: ['Finish all seven chapters to see your ending (Redemption, Dominion or the Quiet Ledger).', 'จบทั้งเจ็ดบทเพื่อดูฉากจบ (ไถ่บาป, ผู้ครองบัลลังก์ หรือบัญชีที่เงียบงัน)'], st_note: ['Chapters can be played in any order. Your own sin gives x1.5 rewards and a unique. Story text is hand-written; the world echoes are text only.', 'เล่นบทไหนก่อนก็ได้ บาปของคุณให้รางวัล x1.5 และยูนีค ข้อความเขียนด้วยมือ ผลต่อโลกเป็นข้อความเท่านั้น']
});
St.open = () => UI.open('story');
SB.DEFAULT_KEYS.story = 'KeyU'; if (SB.settings && SB.settings.keys && !SB.settings.keys.story) SB.settings.keys.story = 'KeyU';
{ const _hk = UI.hotkeys; UI.hotkeys = function () {
  try { const G = SB.G; if (SB.input && !SB.input._rebind && G.c && G.state === 'play' && SB.keyPressed('story') && !(SB.GM && (SB.GM.chatOpen || (SB.GM.open && !SB.GM.min) || SB.GM.picking))) { if (UI.modal === 'story') { UI.close(); return; } if (!UI.modal && !(G.p && G.p.dead) && !(G.run && G.run.pvp)) { St.open(); return; } } } catch (e) { console.error(e); }
  return _hk.apply(this, arguments); }; }
function btnIcon() { const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.fillStyle = '#5a2a2a'; x.fillRect(2, 2, 12, 12); x.fillStyle = '#c0392b'; x.fillRect(3, 3, 5, 10); x.fillStyle = '#e8d8b0'; x.fillRect(8, 3, 5, 10); x.fillStyle = '#7a6a48'; for (let i = 0; i < 4; i++) x.fillRect(9, 5 + i * 2, 3, 1); x.fillStyle = '#ffd23f'; x.fillRect(4, 5, 3, 1); x.fillRect(5, 4, 1, 3); return cv.toDataURL(); }
{ const _bh = UI.buildHud; UI.buildHud = function () { const r = _bh.apply(this, arguments); try { const mb = document.getElementById('menubtns'); if (mb && !mb.querySelector('[data-open=story]')) { const b = document.createElement('button'); b.className = 'pf'; b.dataset.open = 'story'; b.title = T('st_btn', { k: SB.keyLabel(SB.key('story')) }); b.innerHTML = '<img class="ico" src="' + btnIcon() + '" style="image-rendering:pixelated;height:1.7em;width:auto" alt=""><i>' + SB.keyLabel(SB.key('story')) + '</i>'; const q = mb.querySelector('[data-open=quest]'); if (q) mb.insertBefore(b, q); else mb.insertBefore(b, mb.lastElementChild); } } catch (e) { console.error(e); } return r; }; }
})();
