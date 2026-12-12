/* SINBOUND skin: shared UI design system ("Gilded Obsidian") + the forge altar window.
   Pure presentation layer: wraps UI.render (decorates every window, whoever made it) and
   wraps panels.npc_smith for the upgrade tab. No gameplay rules live here. */
(function () {
'use strict';
const SB = window.SB, UI = SB.UI, D = SB.DATA, G = SB.G;
if (!UI) return;
const S = SB.STR = SB.STR || {};
Object.assign(S, {
  sk_close: ['Close', 'ปิด'], sk_cancel: ['Cancel', 'ยกเลิก'], sk_esc: ['Esc to close', 'กด Esc เพื่อปิด'],
  sk_success: ['Success', 'สำเร็จ'], sk_place: ['Place a piece of gear on the altar', 'วางอุปกรณ์บนแท่นบูชา'],
  sk_pick: ['Choose gear', 'เลือกอุปกรณ์'], sk_nogear: ['You have no gear to refine.', 'ยังไม่มีอุปกรณ์ให้ตีบวก'],
  sk_max: ['Maximum refinement reached', 'ตีบวกสูงสุดแล้ว'], sk_cost: ['Cost', 'ค่าใช้จ่าย'],
  sk_ok: ['The altar accepts the offering!', 'แท่นบูชายอมรับ!'], sk_fail: ['The flame sputters out…', 'เปลวไฟมอดลง…'],
  sk_down: ['The item cracks — one level lost', 'ไอเทมร้าว — ลดลงหนึ่งระดับ'], sk_charge: ['Channeling…', 'กำลังรวบรวมพลัง…'],
  sk_chance: ['Success rate', 'อัตราสำเร็จ'], sk_safe_note: ['Safe: a failure only costs materials.', 'ปลอดภัย: ถ้าพลาดเสียแค่วัตถุดิบ'],
  sk_enh: ['Upgrade', 'อัพเกรด'], sk_need: ['Not enough', 'ไม่พอ'],
  bag_cap: ['Bag', 'กระเป๋า'], bag_buy: ['+{n} slots ({g}g)', 'ซื้อช่องเพิ่ม +{n} ({g}g)'], bag_max: ['Bag at maximum', 'กระเป๋าเต็มความจุสูงสุด'], bag_ok: ['Bag expanded to {n} slots', 'ขยายกระเป๋าเป็น {n} ช่อง']
});
const T = (k, v) => SB.t(k, v), E = SB.U.esc, $ = id => document.getElementById(id);
const C0 = () => G.c;

/* ---------- per-system accent + label ---------- */
const SYS = {
  inv: ['bag', '#d2a95c'], npc_stash: ['bag', '#d2a95c'], stash: ['bag', '#d2a95c'],
  char: ['hero', '#e0bd6a'], skills: ['arcane', '#a283ff'], quest: ['quest', '#8ec86b'], npc_quest: ['quest', '#8ec86b'],
  codex: ['codex', '#6fbfe0'], npc_vendor: ['shop', '#e6bd4a'], npc_rewards: ['shop', '#e6bd4a'],
  npc_smith: ['forge', '#ff8a3a'], dummy: ['forge', '#ff8a3a'], gate: ['portal', '#4fd6c8'], npc_portal: ['portal', '#4fd6c8'],
  worldmap: ['map', '#cfa96a'], npc_guild: ['guild', '#d8a93e'], npc_merc: ['guild', '#d8a93e'], npc_arena: ['pvp', '#e4493c'],
  npc_awaken: ['arcane', '#a283ff'], death: ['death', '#c03030'], menu: ['steel', '#9fb0c2'], gems: ['gem', '#53d8ff'], daily: ['daily', '#f4c24e']
};
function sysOf(m) {
  if (SYS[m]) return SYS[m];
  if (/guild/i.test(m)) return ['guild', '#d8a93e'];
  if (/pvp|duel|war|arena/i.test(m)) return ['pvp', '#e4493c'];
  if (/dun|rift|tower|raid|vault|trial/i.test(m)) return ['portal', '#4fd6c8'];
  return ['bronze', '#c9a45c'];
}

/* ---------- ornaments (generated, no image files) ---------- */
const uri = svg => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
const cornerSvg = rot => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g transform="${rot}"><path d="M1.5 23V7l5.5-5.5H23" fill="none" stroke="#000" stroke-width="2"/><path d="M5.5 19V9l3.5-3.5H19" fill="none" stroke="#000" stroke-width="1"/><path d="M1 1h8L1 9z"/><circle cx="12" cy="12" r="0"/></g></svg>`;
const CORNERS = [cornerSvg(''), cornerSvg('translate(24 0) scale(-1 1)'), cornerSvg('translate(0 24) scale(1 -1)'), cornerSvg('translate(24 24) scale(-1 -1)')].map(uri);

const GLYPHS = ['M-3 -4V4M-3 0L3 -4', 'M-3 -4V4M-3 -4L3 0L-3 2', 'M0 -4V4M-3 -1L3 1', 'M-3 4L0 -4L3 4', 'M-3 -4L3 4M3 -4L-3 4', 'M-3 -4H3V4H-3Z', 'M-3 4V-4L3 4V-4', 'M-3 -3L3 -3M0 -3V4M-3 1L3 1'];
function archSvg() {
  const cx = 120, cy = 134, R1 = 106, R2 = 72, n = 9; let blocks = '', gl = '';
  const P = (r, a) => [(cx + r * Math.cos(a)).toFixed(1), (cy + r * Math.sin(a)).toFixed(1)];
  for (let i = 0; i < n; i++) {
    const a0 = Math.PI + i * Math.PI / n, a1 = Math.PI + (i + 1) * Math.PI / n, o0 = P(R1, a0), o1 = P(R1, a1), i1 = P(R2, a1), i0 = P(R2, a0);
    blocks += `<path d="M${o0} A${R1} ${R1} 0 0 1 ${o1} L${i1} A${R2} ${R2} 0 0 0 ${i0}Z" fill="url(#st)" stroke="#07050a" stroke-width="2"/>`;
    const am = (a0 + a1) / 2, g = P((R1 + R2) / 2, am);
    gl += `<g transform="translate(${g}) rotate(${(am * 180 / Math.PI + 90).toFixed(0)}) scale(1.5)"><path d="${GLYPHS[(i * 3 + 1) % GLYPHS.length]}" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></g>`;
  }
  let pil = '';
  for (let y = cy, k = 0; y < 240; y += 26, k++) for (const x of [cx - R1, cx + R2]) {
    pil += `<rect x="${x}" y="${y}" width="${R1 - R2}" height="26" fill="url(#st)" stroke="#07050a" stroke-width="2"/>`;
    if (k % 2 === 0) pil += `<path d="M${x + 8} ${y + 9}h${R1 - R2 - 16}M${x + 8} ${y + 17}h${(R1 - R2 - 16) * 0.6}" stroke="#0007" stroke-width="1.5"/>`;
  }
  return `<svg class="arch" viewBox="0 0 240 262" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d5668"/><stop offset=".55" stop-color="#3a3444"/><stop offset="1" stop-color="#262130"/></linearGradient>
  <radialGradient id="gl" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="currentColor" stop-opacity=".45"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
  <path d="M${cx - R2} ${cy}A${R2} ${R2} 0 0 1 ${cx + R2} ${cy}V252H${cx - R2}Z" fill="#0a0710"/><path d="M${cx - R2} ${cy}A${R2} ${R2} 0 0 1 ${cx + R2} ${cy}V252H${cx - R2}Z" fill="url(#gl)"/>
  ${pil}${blocks}<g class="runes">${gl}</g>
  <rect x="4" y="240" width="232" height="18" rx="2" fill="url(#st)" stroke="#07050a" stroke-width="2"/><rect x="14" y="238" width="212" height="4" fill="currentColor" opacity=".55"/></svg>`;
}
const wispSvg = `<svg class="wisp" viewBox="0 0 100 124" xmlns="http://www.w3.org/2000/svg"><defs><radialGradient id="wg" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#fff6d6"/><stop offset=".35" stop-color="var(--wc,#ffb04a)"/><stop offset="1" stop-color="var(--wd,#7a1d5e)"/></radialGradient></defs>
  <path class="w1" d="M50 3C58 25 84 38 84 70 86 98 70 116 50 116 30 116 14 98 16 70 16 52 27 44 33 28 38 40 42 42 45 39 43 26 46 14 50 3Z" fill="url(#wg)"/>
  <path class="w2" d="M50 42C58 56 71 64 71 82 71 98 62 108 50 108 38 108 29 98 29 82 29 66 42 56 50 42Z" fill="#fff3cf" opacity=".8"/>
  <path d="M33 28C27 20 29 11 35 5 34 15 36 22 40 27ZM67 28C73 20 71 11 65 5 66 15 64 22 60 27Z" fill="var(--wc,#ffb04a)" opacity=".9"/>
  <g class="eyes"><path d="M34 72Q41 66 48 73Q41 79 34 72Z" fill="#1b0a1c"/><path d="M52 73Q59 66 66 72Q59 79 52 73Z" fill="#1b0a1c"/><circle cx="42" cy="72.5" r="2.3" fill="#fff"/><circle cx="58" cy="72.5" r="2.3" fill="#fff"/></g>
  <path d="M43 90Q50 95 57 90" fill="none" stroke="#1b0a1c" stroke-width="2" stroke-linecap="round"/></svg>`;
const chainSvg = `<svg class="chain" viewBox="0 0 16 120" xmlns="http://www.w3.org/2000/svg">${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${i % 2 ? 5 : 3}" y="${i * 17}" width="${i % 2 ? 6 : 10}" height="22" rx="${i % 2 ? 3 : 5}" fill="none" stroke="#6d6577" stroke-width="3"/>`).join('')}</svg>`;

/* ---------- stylesheet ---------- */
const css = `
#win{--ac:#c9a45c;--ac2:color-mix(in srgb,var(--ac) 42%,#000);position:relative;border-radius:7px;border:2px solid #07050a;
 background:radial-gradient(ellipse at 50% -10%,color-mix(in srgb,var(--ac) 16%,transparent),transparent 62%),repeating-linear-gradient(0deg,rgba(255,255,255,.014) 0 2px,transparent 2px 4px),linear-gradient(#211a17,#120d0b)!important;
 box-shadow:0 0 0 1px var(--ac2),0 0 0 3px #07050a,0 0 0 4px color-mix(in srgb,var(--ac) 60%,#000),inset 0 0 0 1px rgba(255,255,255,.07),inset 0 0 46px #000a,0 14px 60px #000d!important;
 animation:skwin .16s ease-out}
@keyframes skwin{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}
#win:before{content:"";position:absolute;inset:-7px;pointer-events:none;z-index:3;background:var(--ac);
 -webkit-mask:${CORNERS[0]} top left/26px 26px no-repeat,${CORNERS[1]} top right/26px 26px no-repeat,${CORNERS[2]} bottom left/26px 26px no-repeat,${CORNERS[3]} bottom right/26px 26px no-repeat;
 mask:${CORNERS[0]} top left/26px 26px no-repeat,${CORNERS[1]} top right/26px 26px no-repeat,${CORNERS[2]} bottom left/26px 26px no-repeat,${CORNERS[3]} bottom right/26px 26px no-repeat}
#win .hd{position:relative;justify-content:center;padding:.55em 3.4em;border-radius:5px 5px 0 0;background:linear-gradient(color-mix(in srgb,var(--ac) 20%,#241a14),#150f0c)!important;border-bottom:2px solid #07050a!important;box-shadow:0 1px 0 var(--ac2)!important}
#win .hd span:first-child{flex:none!important;position:relative;padding:.12em 1.7em;font-size:1.02em;letter-spacing:.07em;text-shadow:0 1px 0 #000,0 0 10px color-mix(in srgb,var(--ac) 60%,transparent);
 background:linear-gradient(color-mix(in srgb,var(--ac) 34%,#2a1e16),color-mix(in srgb,var(--ac) 10%,#110c09));border:1px solid var(--ac);border-radius:3px;box-shadow:inset 0 1px 0 #fff2,0 2px 0 #000}
#win .hd span:first-child:before,#win .hd span:first-child:after{content:"";position:absolute;top:50%;width:.55em;height:.55em;background:var(--ac);transform:translateY(-50%) rotate(45deg);box-shadow:0 0 0 2px #07050a}
#win .hd span:first-child:before{left:-.3em}#win .hd span:first-child:after{right:-.3em}
#win .hd .gold{position:absolute;left:.8em;top:50%;transform:translateY(-50%);background:#0c0806;border:1px solid #000;box-shadow:inset 0 0 0 1px #3d2f1f;padding:.05em .55em;border-radius:10px;font-size:.88em}
#win .hd button{position:absolute;right:.55em;top:50%;transform:translateY(-50%);width:1.8em;height:1.8em;border-radius:50%;border:1px solid var(--ac)!important;background:radial-gradient(#3b2a22,#17100d)!important;color:#f3e7cc;font-size:.95em!important;line-height:1;padding:0;box-shadow:0 0 0 2px #07050a}
#win .hd button:hover{background:radial-gradient(color-mix(in srgb,var(--ac) 50%,#3b2a22),#2a1a12)!important;box-shadow:0 0 0 2px #07050a,0 0 10px var(--ac)}
#win .body{padding:.8em 1em;scrollbar-color:color-mix(in srgb,var(--ac) 55%,#000) #0d0907}
#win .body::-webkit-scrollbar,#win ::-webkit-scrollbar{width:.65em;height:.65em}#win ::-webkit-scrollbar-track{background:#0d0907}#win ::-webkit-scrollbar-thumb{background:color-mix(in srgb,var(--ac) 50%,#241a14);border:1px solid #000;border-radius:3px}
#win .ft{display:flex;align-items:center;gap:.8em;padding:.4em .8em;background:linear-gradient(#150f0c,#0d0907);border-top:2px solid #07050a;box-shadow:0 -1px 0 var(--ac2);border-radius:0 0 5px 5px}
#win .ft .hint{flex:1;color:#8b7e6a;font-size:.78em}#win .ft .b{min-width:6.5em;padding:.4em 1.2em}
#win h4{display:flex;align-items:center;gap:.5em;margin:.9em 0 .4em;padding:.15em .6em;color:color-mix(in srgb,var(--ac) 80%,#fff);border:0;background:linear-gradient(90deg,color-mix(in srgb,var(--ac) 24%,transparent),transparent 80%);border-left:3px solid var(--ac);letter-spacing:.05em}
#win .b,.b{border-radius:4px;background:linear-gradient(#41342a,#241b15);border:1px solid #07050a;box-shadow:0 0 0 1px #6f5d46,inset 0 1px 0 #6a5540,0 2px 0 #000;text-shadow:0 1px 0 #000;transition:filter .1s,box-shadow .1s}
#win .b:hover{filter:brightness(1.18);box-shadow:0 0 0 1px var(--ac),inset 0 1px 0 #7a6448,0 2px 0 #000,0 0 10px color-mix(in srgb,var(--ac) 45%,transparent)}
#win .b:active{transform:translateY(1px);box-shadow:0 0 0 1px var(--ac),inset 0 2px 4px #000}
#win .b.act,#win .b.on{background:linear-gradient(color-mix(in srgb,var(--ac) 62%,#3a2c20),color-mix(in srgb,var(--ac) 28%,#1a120d));box-shadow:0 0 0 1px var(--ac),inset 0 1px 0 #fff4,0 0 10px color-mix(in srgb,var(--ac) 40%,transparent);color:#fff}
#win .bar{padding:.3em .4em;background:#0c0806;border:1px solid #000;box-shadow:inset 0 0 0 1px #2f241a;border-radius:4px}
#win .slot{border-radius:4px;border:2px solid #3a2d20;background:radial-gradient(#241a14,#0b0706);box-shadow:inset 0 0 0 1px #000,inset 0 3px 8px #000c}
#win .slot.sel{outline:2px solid var(--ac);box-shadow:0 0 10px var(--ac)}
#win .slot:hover:not(.empty){filter:brightness(1.25)}
#win .tipbox,#win .quest,#win .skill,#win .cslot{background:linear-gradient(#17110e,#0f0a08);border:1px solid #000;box-shadow:inset 0 0 0 1px #34281d;border-radius:4px}
#win .quest:hover,#win .skill:hover{box-shadow:inset 0 0 0 1px var(--ac2)}
#win .shopitem{padding:.35em .5em;border-radius:3px;border-bottom:1px solid #2a2018}#win .shopitem:hover{background:color-mix(in srgb,var(--ac) 9%,transparent)}
#win .paper,#win .col>.paper{border:1px solid #000;border-radius:4px;box-shadow:inset 0 0 0 1px #34281d,inset 0 0 30px #000a}
#win select,#win input{border-radius:4px;border-color:#5c4b37}#win input:focus,#win select:focus{outline:0;border-color:var(--ac);box-shadow:0 0 6px var(--ac2)}
#win .warn{border-radius:4px}
/* ---- forge altar ---- */
#win[data-sys=forge]{width:min(28em,95vw)!important;max-height:min(calc(100vh - 8.4em),46em)!important}
#win[data-sys=forge] .body{padding:0 0 .6em;overflow-x:hidden}
.forge{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;--ph:0}
.forge .bar{align-self:stretch;margin:.5em .7em 0;justify-content:center}
.forge .chain{position:absolute;top:0;width:1.1em;height:6.5em;opacity:.75;pointer-events:none}.forge .chain.l{left:1.6em}.forge .chain.r{right:1.6em}
.forge .plaque{position:relative;margin:.55em 0 .1em;min-width:11em;padding:.35em 1.8em .55em;border:1px solid var(--ac);border-radius:4px;background:linear-gradient(#2c2018,#150e0b);box-shadow:0 0 0 2px #07050a,inset 0 1px 0 #fff2,0 0 18px color-mix(in srgb,var(--ac) 30%,transparent);font-weight:700;font-size:1.05em;letter-spacing:.04em}
.forge .plaque b{font-size:1.1em}.forge .plaque .meter{position:absolute;left:.5em;right:.5em;bottom:.2em;height:.28em;background:#000;border-radius:2px;box-shadow:inset 0 0 0 1px #3a2d20}.forge .plaque .meter i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#d8473a,#e8b13a 55%,#6fdc6f)}
.forge .stage{position:relative;width:min(15.5em,76%);aspect-ratio:240/262;color:var(--ac);margin-top:.2em}
.forge .arch{position:absolute;inset:0;width:100%;height:100%}.forge .arch .runes{animation:runeglow 3.2s ease-in-out infinite;animation-delay:calc(var(--ph)*-1s)}
@keyframes runeglow{0%,100%{opacity:.45}50%{opacity:1;filter:drop-shadow(0 0 3px currentColor)}}
.forge .wisp{position:absolute;left:30%;width:40%;top:25%;filter:drop-shadow(0 0 10px var(--wc,#ffb04a));animation:wfloat 3s ease-in-out infinite;animation-delay:calc(var(--ph)*-1s);transform-origin:50% 90%;overflow:visible}
.forge .wisp .w1{transform-origin:50% 90%;animation:wflick .9s ease-in-out infinite;animation-delay:calc(var(--ph)*-1s)}.forge .wisp .w2{transform-origin:50% 90%;animation:wflick .62s ease-in-out infinite reverse;animation-delay:calc(var(--ph)*-1s)}
.forge .wisp .eyes{animation:blink 4.2s infinite;animation-delay:calc(var(--ph)*-1s);transform-origin:50% 72px}
@keyframes wfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4%)}}@keyframes wflick{0%,100%{transform:scale(1,1) skewX(0)}30%{transform:scale(.97,1.05) skewX(2deg)}65%{transform:scale(1.03,.97) skewX(-2deg)}}
@keyframes blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.forge .stage.charge .wisp{--wc:#fff0a0;--wd:#e0601e;animation-duration:.5s;filter:drop-shadow(0 0 18px #fff0a0) brightness(1.3)}.forge .stage.charge .runes{animation-duration:.5s}
.forge .stage.ok .wisp{--wc:#ffe27a;--wd:#e6a020;animation:wrise .9s ease-out;filter:drop-shadow(0 0 22px #ffe27a) brightness(1.4)}
.forge .stage.fail .wisp,.forge .stage.down .wisp{--wc:#6a6478;--wd:#26202e;animation:wshake .5s;filter:drop-shadow(0 0 4px #000) saturate(.4)}
@keyframes wrise{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-14%) scale(1.22)}100%{transform:translateY(0) scale(1)}}@keyframes wshake{0%,100%{transform:translateX(0)}20%{transform:translateX(-6%)}40%{transform:translateX(5%)}60%{transform:translateX(-4%)}80%{transform:translateX(2%)}}
.forge .burst{position:absolute;left:50%;top:60%;width:6em;height:6em;margin:-3em 0 0 -3em;border-radius:50%;pointer-events:none;border:3px solid #ffe27a;opacity:0}.forge .stage.ok .burst{animation:burst .9s ease-out}.forge .stage.fail .burst,.forge .stage.down .burst{border-color:#a03040;animation:burst .7s ease-out}
@keyframes burst{0%{opacity:.9;transform:scale(.3)}100%{opacity:0;transform:scale(2.6)}}
.forge .spark{position:absolute;bottom:34%;width:.28em;height:.28em;background:var(--ac);border-radius:50%;box-shadow:0 0 6px var(--ac);animation:spk 2.6s linear infinite;animation-delay:calc(var(--ph)*-1s + var(--d,0s));opacity:0}
@keyframes spk{0%{opacity:0;transform:translateY(0)}15%{opacity:1}100%{opacity:0;transform:translateY(-6em) translateX(var(--x,0))}}
.forge .altar{position:absolute;left:50%;bottom:11.5%;transform:translateX(-50%);width:3.7em;height:3.7em;border:3px solid var(--rc,#6f5d46);border-radius:6px;background:radial-gradient(#2a2030,#0d0810);box-shadow:0 0 0 2px #07050a,0 0 16px color-mix(in srgb,var(--rc,#6f5d46) 70%,transparent),inset 0 3px 10px #000;display:flex;align-items:center;justify-content:center}
.forge .altar.empty{border-style:dashed;border-color:#5b4d3e;color:#6d5f4d;font-size:.7em;line-height:1.1;padding:.3em;box-shadow:0 0 0 2px #07050a,inset 0 3px 10px #000}
.forge .altar img.ico{width:2.5em;height:2.5em}.forge .altar .pl{position:absolute;right:-.5em;top:-.7em;background:#07050a;border:1px solid var(--ac);color:#ffe9a8;font-weight:700;font-size:.8em;padding:0 .4em;border-radius:8px}
.forge .anvil{position:absolute;left:3%;bottom:6%;opacity:.8;filter:drop-shadow(0 2px 0 #000)}.forge .anvil img.ico{width:2em;height:2em}
.forge .iname{margin-top:-.2em;font-weight:700;text-shadow:0 1px 0 #000}.forge .sub{color:#9c8f7a;font-size:.82em}
.forge .gstrip{align-self:stretch;margin:.5em .8em 0;display:flex;gap:3px;flex-wrap:wrap;justify-content:center;max-height:4.4em;overflow:auto;padding:.3em;background:#0b0706;border:1px solid #000;box-shadow:inset 0 0 0 1px #2f241a;border-radius:4px}
.forge .gstrip .slot{width:2.6em;height:2.6em}.forge .gstrip .slot .up{position:absolute;right:1px;bottom:0;font-size:.62em;color:#ffe9a8;text-shadow:0 0 2px #000}
.forge .costrow{display:flex;gap:.5em;justify-content:center;margin-top:.5em;font-size:.9em}.forge .chip{display:flex;align-items:center;gap:.3em;padding:.12em .7em;background:#0c0806;border:1px solid #000;box-shadow:inset 0 0 0 1px #3a2d20;border-radius:10px}.forge .chip.no{color:#ff7a7a;box-shadow:inset 0 0 0 1px #7a2a2a}
.forge .note{margin:.4em .8em 0;font-size:.82em;color:#a99c86}.forge .note.risk{color:#ffcf6b}
.forge .cta{margin-top:.4em;min-width:14em;padding:.4em 1.2em .3em!important;font-size:1.08em;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:.15em;background:linear-gradient(color-mix(in srgb,var(--ac) 70%,#3a2c20),color-mix(in srgb,var(--ac) 30%,#1a120d))!important;box-shadow:0 0 0 1px var(--ac),0 0 0 3px #07050a,inset 0 1px 0 #fff5,0 0 16px color-mix(in srgb,var(--ac) 40%,transparent)!important}
.forge .cta small{display:flex;gap:.6em;align-items:center;font-size:.72em;font-weight:400;background:#0007;padding:0 .8em;border-radius:8px}.forge .cta[disabled]{filter:grayscale(.8) brightness(.7);cursor:not-allowed}
`;
const st = document.createElement('style'); st.id = 'skin-css'; st.textContent = css; document.head.appendChild(st);

/* ---------- HUD + global chrome (non-window) ---------- */
const hud = document.createElement('style'); hud.id = 'skin-hud'; hud.textContent = `
.pf{border-radius:5px;background:radial-gradient(ellipse at 50% -20%,#3a2c20,transparent 70%),linear-gradient(#251c16,#130d0a)!important;box-shadow:0 0 0 1px #8a7048,0 0 0 3px #07050a,inset 0 0 0 1px #4a3a28,inset 0 1px 0 #6a5540,0 4px 12px #000b!important;border-color:#07050a!important}
#portrait .pbox{border-radius:50%;box-shadow:0 0 0 2px #8a7048,0 0 0 3px #000,inset 0 0 10px #000!important}
.orb{border:0!important;box-shadow:0 0 0 3px #07050a,0 0 0 5px #8a7048,0 0 0 6px #07050a,inset 0 0 16px #000,0 0 18px rgba(0,0,0,.7)!important}
.orb.hp{box-shadow:0 0 0 3px #07050a,0 0 0 5px #9a5a4a,0 0 0 6px #07050a,inset 0 0 16px #000,0 0 16px #a2221a55!important}.orb.mp{box-shadow:0 0 0 3px #07050a,0 0 0 5px #4a6a9a,0 0 0 6px #07050a,inset 0 0 16px #000,0 0 16px #2a50c055!important}
#hotbar{border-radius:5px;background:linear-gradient(#251c16,#120c09);box-shadow:0 0 0 1px #8a7048,0 0 0 3px #07050a,inset 0 1px 0 #6a5540,0 4px 12px #000b}
.hs{border-radius:3px;background:radial-gradient(#1d1510,#0a0605)!important;box-shadow:inset 0 0 0 1px #4a3a28,inset 0 3px 6px #000b!important}.hs:hover{box-shadow:inset 0 0 0 1px #e0bd6a,0 0 8px #e0bd6a66!important}
#xpbar{border-radius:2px;box-shadow:0 0 0 1px #8a7048,0 0 0 2px #07050a!important}
#menubtns button{border-radius:5px;background:linear-gradient(#3d3027,#1d1611)!important;box-shadow:0 0 0 1px #8a7048,0 0 0 2px #07050a,inset 0 1px 0 #6a5540!important;transition:transform .1s,filter .1s}
#menubtns button:hover{filter:brightness(1.25);transform:translateY(-2px);box-shadow:0 0 0 1px #e0bd6a,0 0 0 2px #07050a,0 0 12px #e0bd6a77!important}
#minibox canvas{border-radius:3px;box-shadow:0 0 0 1px #8a7048,inset 0 0 14px #000a!important}
#bossbar .pf{box-shadow:0 0 0 1px #b05a4a,0 0 0 3px #07050a,inset 0 0 0 1px #5a2a20,0 0 22px #a0201a66!important}
#tip{border-radius:5px;border:2px solid #07050a;box-shadow:0 0 0 1px #8a7048,0 6px 18px #000!important;background:linear-gradient(#1d1612f6,#0f0a08f6)!important}
.toast{border-radius:4px}
body:has(#modal.on) #prompt{display:none!important}
body:has(#modal.on) #toasts{top:13.8em!important;left:auto!important;right:.6em;transform:none!important;text-align:right}
#modal.on{padding:0 0 6.8em}#win{max-height:calc(100vh - 8.4em)!important}
`;
document.head.appendChild(hud);

/* ---------- decorate every window after it renders ---------- */
const prevRender = UI.render;
UI.render = function () {
  prevRender.apply(this, arguments);
  try {
    const w = $('win'), m = UI.modal; if (!w || !m) return;
    const [sys, ac] = sysOf(m); w.dataset.sys = sys; w.style.setProperty('--ac', ac);
    if (m !== 'death' && !w.querySelector('.ft')) w.insertAdjacentHTML('beforeend', `<div class="ft"><span class="hint">${T('sk_esc')}</span><button class="b" data-a="close">${T('sk_close')}</button></div>`);
  } catch (e) { console.error('skin', e); }
};

/* ---------- forge altar (upgrade tab of the Smith) ---------- */
const P = UI.panels, acts = UI.acts;
const origSmith = P.npc_smith;
function gearUids() {
  const c = C0(), out = []; c.inv.forEach(it => { if (it && it.kind === 'gear') out.push(it); });
  for (const k in c.equip) if (c.equip[k]) out.push(c.equip[k]); return out;
}
P.npc_smith = function (arg) {
  const o = origSmith.call(this, arg), tab = UI.tab.sm || 'up'; if (tab !== 'up' || !UI.findItem || !UI.upgInfo) return o;
  const c = C0(), bm = /^<div class="bar">[\s\S]*?<\/div>/.exec(o.html), bar = bm ? bm[0] : '';
  const gears = gearUids(), cur = UI.st.smSel && UI.findItem(UI.st.smSel), it = cur && cur.kind === 'gear' ? cur : null;
  const fx = UI.st.forgeFx || '', ph = ((performance.now() / 1000) % 600).toFixed(2);
  let pct = 0, chance = '', altar, name = '', foot = '', note = '', cta = '', boost = '';
  if (it) {
    const rc = D.RARITY[it.rar].color; altar = `<div class="altar" style="--rc:${rc}" data-uid="${it.uid}">${UI.IC(UI.itemKey(it), 'l')}${it.up ? `<i class="pl">+${it.up}</i>` : ''}</div>`;
    name = `<div class="iname" style="color:${rc}">${E(SB.itemName(it))}</div>`;
    if (it.up >= 10) { note = `<div class="note">${T('sk_max')}</div>`; pct = 100; chance = T('sk_max'); }
    else {
      const f = UI.upgInfo(it), have = SB.countOf(c, 'mat', 'essence'), okG = c.gold >= f.cost, okE = have >= f.es; pct = Math.round(f.ch * 100); chance = T('sk_success') + ' ' + pct + '%';
      foot = `<div class="costrow"><span class="chip ${okG ? '' : 'no'}">${UI.IC('ui:gold', 's')} ${SB.U.fmt(f.cost)}</span><span class="chip ${okE ? '' : 'no'}">${UI.IC('mat:essence', 's')} ${have}/${f.es}</span></div>`;
      if (UI.upBoostHtml && D.tierOfLv) { const t = D.tierOfLv(it.ilvl), ore = 'ore_' + t, rn = 'rune_' + t, ho = SB.countOf(c, 'mat', ore), hr = SB.countOf(c, 'mat', rn), nd = 1 + it.up;
        const on = UI.st.upOre && ho >= nd; if (on) { pct = Math.min(100, pct + 12); chance = T('sk_success') + ' ' + pct + '%'; }
        boost = `<div class="costrow"><button class="chip ${UI.st.upOre ? '' : 'no'}" data-a="upore" style="cursor:pointer">${UI.st.upOre ? '☑' : '☐'} ${UI.IC('mat:' + ore, 's')} ${ho}/${nd} +12%</button><button class="chip ${UI.st.upRune ? '' : 'no'}" data-a="uprune" style="cursor:pointer" title="${E(T('upg_rune'))}">${UI.st.upRune ? '☑' : '☐'} ${UI.IC('mat:' + rn, 's')} ${hr}/1 ${it.up >= 7 ? '🛡' : ''}</button></div>`; }
      note = it.up >= 6 ? `<div class="note risk">${T('upg_risk')}</div>` : '';
      cta = `<button class="b cta" data-a="doup" ${UI.st.forgeBusy ? 'disabled' : ''}><span>${UI.st.forgeBusy ? T('sk_charge') : T('sk_enh') + ' +' + it.up + ' → +' + (it.up + 1)}</span><small>${UI.IC('ui:gold', 's')} ${SB.U.fmt(f.cost)} · ${UI.IC('mat:essence', 's')} ${f.es}</small></button>`;
    }
  } else { altar = `<div class="altar empty">${T('sk_place')}</div>`; chance = T('sk_success') + ' —'; }
  const strip = gears.length ? gears.map(g => { const col = D.RARITY[g.rar].color; return `<div class="slot ${UI.st.smSel === g.uid ? 'sel' : ''}" style="border-color:${col};box-shadow:inset 0 0 8px ${col}66" data-a="smsel" data-u="${g.uid}" data-uid="${g.uid}">${UI.IC(UI.itemKey(g), 'm')}${g.up ? `<i class="up">+${g.up}</i>` : ''}</div>`; }).join('') : `<div class="dim">${T('sk_nogear')}</div>`;
  const sp = [8, 21, 36, 52, 66, 78].map((x, i) => `<i class="spark" style="left:${x + 6}%;--x:${(i % 2 ? 1 : -1) * 1.2}em;--d:${i * -.43}s"></i>`).join('');
  const html = `${bar}<div class="forge" style="--ph:${ph}">${chainSvg.replace('class="chain"', 'class="chain l"')}${chainSvg.replace('class="chain"', 'class="chain r"')}
    <div class="plaque">${chance}<span class="meter"><i style="width:${pct}%"></i></span></div>
    <div class="stage ${fx}">${archSvg()}${wispSvg}<i class="burst"></i>${sp}<div class="anvil">${UI.IC('ui:anvil', 'l')}</div>${altar}</div>
    ${name}${foot}${boost}${note}${cta}
    <div class="gstrip" title="${T('sk_pick')}">${strip}</div></div>`;
  return { title: o.title, html };
};
acts.smsel = (function (orig) { return function (d, e) { if (UI.st.forgeBusy) return; return orig(d, e); }; })(acts.smsel);
acts.smt = (function (orig) { return function (d, e) { if (UI.st.forgeBusy) return; return orig(d, e); }; })(acts.smt);
const origDoup = acts.doup;
acts.doup = function () {
  if (UI.st.forgeBusy) return;
  const it = UI.st.smSel && UI.findItem && UI.findItem(UI.st.smSel); if (!it || it.up >= 10 || !UI.upgInfo) return origDoup();
  const f = UI.upgInfo(it), c = C0();
  if (c.gold < f.cost || SB.countOf(c, 'mat', 'essence') < f.es) return origDoup(); // original code shows the "not enough" toast
  UI.st.forgeBusy = true; UI.st.forgeFx = 'charge'; UI.render();
  setTimeout(() => {
    UI.st.forgeBusy = false;
    if (UI.modal !== 'npc_smith') { UI.st.forgeFx = ''; return; }
    const before = it.up; origDoup(); const after = it.up;
    UI.st.forgeFx = after > before ? 'ok' : after < before ? 'down' : 'fail'; UI.render();
    setTimeout(() => { UI.st.forgeFx = ''; if (UI.modal === 'npc_smith') UI.render(); }, 1300);
  }, 720);
};
SB.Skin = { sysOf, accent: m => sysOf(m)[1] };
})();
