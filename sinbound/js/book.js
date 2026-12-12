/* SINBOUND book skin: parchment "open book" windows + wood/brass frames + the 4-step title / character creation screen.
   Presentation only. Loaded after skin.js (re-skins what skin.js decorated) and before main.js. */
(function () {
'use strict';
const SB = window.SB, UI = SB.UI; if (!UI) return;
const S = SB.STR = SB.STR || {};
Object.assign(S, {
  tt_slogan: ['BOUND BY SIN · FORGED BY CHOICE', 'BOUND BY SIN · FORGED BY CHOICE'],
  tt_s1: ['Create Character', 'สร้างตัวละคร'], tt_s2: ['Select Class', 'เลือกอาชีพ'], tt_s3: ['Customize', 'ปรับแต่ง'], tt_s4: ['Confirm', 'ยืนยัน'],
  tt_sub1: ['Pick a slot, or forge a new sinner', 'เลือกตัวละครที่คุณต้องการเล่น หรือสร้างตัวละครใหม่'],
  tt_sub4: ['Check everything before the journey begins', 'ตรวจสอบทุกอย่างก่อนออกเดินทาง'],
  tt_locked: ['Locked slot', 'ล็อคสลอต'], tt_unlock: ['Unlocks when a hero reaches', 'ปลดล็อคเมื่อถึงเลเวล'],
  tt_info: ['Character info', 'ข้อมูลตัวละคร'], tt_start_sk: ['Starting skills', 'สกิลเริ่มต้น'],
  tt_start: ['Create a character', 'เริ่มสร้างตัวละคร'], tt_next: ['Next', 'ถัดไป'], tt_begin: ['Begin the journey', 'เริ่มผจญภัย'],
  tt_name: ['Character name', 'ชื่อตัวละคร'], tt_hint: ['Arrow keys / D-pad: move · Enter: select', 'ลูกศร / D-pad: เลื่อน · Enter: เลือก'],
  bk_page: ['Page', 'หน้า']
});

/* ---------- ornaments ---------- */
const uri = svg => 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
const wing = flip => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><g ${flip ? 'transform="translate(120 0) scale(-1 1)"' : ''}><path d="M118 28C100 30 84 26 70 18 56 10 40 8 22 12c8 2 14 6 18 10-8-2-16-2-24 1 8 1 14 4 18 8-6 0-11 1-16 4 14 2 30 2 46-2 14-4 28-6 54-5z" fill="#c8963e" stroke="#2a170a" stroke-width="2" stroke-linejoin="round"/><path d="M100 28C86 26 74 22 64 17M92 31C78 29 66 26 54 22M84 34C70 33 58 31 46 28" stroke="#7a521c" stroke-width="1.6" fill="none"/><path d="M110 27C96 25 84 20 74 14" stroke="#f0cf86" stroke-width="1.4" fill="none"/></g></svg>`;
const WING_L = uri(wing(false)), WING_R = uri(wing(true));
const noise = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 0 0 .55 0"/></filter><rect width="160" height="160" filter="url(#n)" opacity=".5"/></svg>`);
const woodGrain = uri(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><filter id="w"><feTurbulence type="fractalNoise" baseFrequency=".02 .5" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 .1  0 0 0 0 .05  0 0 0 0 .02  0 0 0 .9 0"/></filter><rect width="120" height="120" filter="url(#w)" opacity=".55"/></svg>`);
const castle = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200" preserveAspectRatio="xMaxYMax slice"><g fill="#0b0712"><path d="M0 200V150l10-6 6-30 6 30 14 4v-30l8-18 8 18v30l16-4 8-40 8 40 20 6v-24l10-22 10 22v24h24v-60l12-24 12 24v60h40v-36l14-14 14 14v36h30l8-70 8-70 8 70 8 70h22l8-44 8 44h30V120l18-18 18 18v80z"/><path d="M280 200v-60l14-30 14 30v60zM330 200v-90l10-34 10 34v90z"/></g><g fill="#ffb15a" opacity=".9"><rect x="292" y="140" width="3" height="5"/><rect x="338" y="120" width="3" height="5"/><rect x="62" y="150" width="3" height="5"/></g></svg>`);

const CHEST_G = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 42"><path d="M4 18C4 8 12 3 24 3s20 5 20 15z" fill="#b8762c" stroke="#1a0e06" stroke-width="2"/><rect x="4" y="18" width="40" height="21" rx="2" fill="#8a521c" stroke="#1a0e06" stroke-width="2"/><path d="M4 18h40" stroke="#1a0e06" stroke-width="2"/><rect x="19" y="14" width="10" height="12" rx="2" fill="#ffd96a" stroke="#1a0e06" stroke-width="2"/><circle cx="24" cy="20" r="2" fill="#1a0e06"/><path d="M12 5v34M36 5v34" stroke="#ffd96a" stroke-width="3" opacity=".8"/></svg>`), CHEST_P = uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 42"><path d="M4 18C4 8 12 3 24 3s20 5 20 15z" fill="#8a4ac0" stroke="#1a0e06" stroke-width="2"/><rect x="4" y="18" width="40" height="21" rx="2" fill="#5a2a8a" stroke="#1a0e06" stroke-width="2"/><path d="M4 18h40" stroke="#1a0e06" stroke-width="2"/><rect x="19" y="14" width="10" height="12" rx="2" fill="#ffd96a" stroke="#1a0e06" stroke-width="2"/><circle cx="24" cy="20" r="2" fill="#1a0e06"/><path d="M12 5v34M36 5v34" stroke="#ffd96a" stroke-width="3" opacity=".8"/></svg>`);
const css = `
/* ================= window shell: wood + brass ================= */
#win[data-theme]{--wood1:#5a3a20;--wood2:#3b2413;--brass:#d0a04a;--brass2:#7d5a22;--ink:#3a2512;--pg1:#ecdcb0;--pg2:#dcc794;--pgd:#7a6240;
 margin-top:1.7em;padding:.55em .6em .45em;border:3px solid #1a0e06!important;border-radius:9px!important;
 background:var(--woodGrain),repeating-linear-gradient(90deg,rgba(0,0,0,.09) 0 2px,transparent 2px 7px),linear-gradient(#5d3c21,#3a2312)!important;
 box-shadow:0 0 0 2px var(--brass2),0 0 0 4px #1a0e06,inset 0 0 0 2px #7a5430,inset 0 2px 0 #8d6538,0 18px 60px #000d!important}
#win[data-theme]:before{inset:-9px!important;background:var(--brass)!important}
#win[data-theme] .hd{position:relative;margin:-1.55em 0 .35em;padding:.2em 0!important;background:none!important;border:0!important;box-shadow:none!important;min-height:2.6em;z-index:4;justify-content:center}
#win[data-theme] .hd:before,#win[data-theme] .hd:after{content:"";position:absolute;top:-.55em;width:min(11em,28%);height:3.6em;pointer-events:none;background:no-repeat center/contain;filter:drop-shadow(0 2px 0 #000a)}
#win[data-theme] .hd:before{right:calc(50% + 4.6em);background-image:${WING_L}}
#win[data-theme] .hd:after{left:calc(50% + 4.6em);background-image:${WING_R}}
#win[data-theme] .hd span:first-child{position:relative;z-index:2;padding:.28em 2.2em!important;font-size:1.12em!important;letter-spacing:.06em;color:#f7e6b6;
 background:linear-gradient(#7d5230,#4a2c16 55%,#3a2210)!important;border:2px solid var(--brass)!important;border-radius:6px!important;
 box-shadow:0 0 0 2px #1a0e06,inset 0 1px 0 #d9a45e88,inset 0 -3px 6px #0006,0 3px 0 #0008!important;text-shadow:0 2px 0 #000,0 0 10px #ffd27a55}
#win[data-theme] .hd span:first-child:before,#win[data-theme] .hd span:first-child:after{width:.6em;height:.6em;background:var(--brass);box-shadow:0 0 0 2px #1a0e06}
#win[data-theme] .hd .gold{left:.2em;top:calc(50% + .35em);background:linear-gradient(#2a1a0e,#150c06)!important;border:2px solid var(--brass2)!important;box-shadow:0 0 0 2px #1a0e06,inset 0 0 8px #000!important;color:#ffd96a;padding:.12em .8em .12em .5em;z-index:5}
#win[data-theme] .hd button{right:.1em;top:calc(50% + .35em);background:radial-gradient(#8a4a30,#4a1e14)!important;border:2px solid var(--brass)!important;color:#fbe9bd;box-shadow:0 0 0 2px #1a0e06,0 2px 0 #000;z-index:5}
#win[data-theme] .body{padding:1em 1.4em;border-radius:5px;color:var(--ink);scrollbar-color:#7a5430 #d6bf8a}
#win[data-theme] .ft{margin-top:.35em;background:none!important;border:0!important;box-shadow:none!important;padding:.1em .3em 0}
#win[data-theme] .ft .hint{color:#d7bd8c;text-shadow:0 1px 0 #000}
#win[data-theme] .ft .b{min-width:7.5em;padding:.35em 1.8em .35em 1.5em;color:#fff1d0;background:linear-gradient(#b04030,#6c1a12)!important;border:2px solid var(--brass)!important;border-radius:3px!important;
 clip-path:polygon(0 0,100% 0,calc(100% - .7em) 50%,100% 100%,0 100%);box-shadow:none!important;text-shadow:0 1px 0 #000}
/* ================= parchment book ================= */
#win[data-theme=book] .body{background:var(--noise),
 linear-gradient(90deg,transparent calc(50% - 2.2em),rgba(110,70,30,.18) calc(50% - .5em),rgba(40,20,8,.55) 50%,rgba(110,70,30,.18) calc(50% + .5em),transparent calc(50% + 2.2em)),
 linear-gradient(90deg,var(--pg2),var(--pg1) 18%,var(--pg1) 50%,var(--pg1) 82%,var(--pg2))!important;
 box-shadow:0 0 0 2px #7a5430,0 0 0 4px #1a0e06,0 4px 0 2px #cdb682,0 7px 0 2px #b79c66,0 9px 0 2px #1a0e06,inset 0 0 40px #8a6a3a77}
#win[data-theme=book] .dim{color:var(--pgd)}#win[data-theme=book] .good{color:#2c7a30}#win[data-theme=book] .bad{color:#a8281f}
#win[data-theme=book] .warn{background:#f3e1b0;color:#7a4a08;border-color:#c79a3a}
#win[data-theme=book] h4{display:block;width:max-content;max-width:100%;margin:.9em auto .55em;padding:.12em 1.9em;color:#f7e6b6;text-align:center;border:0;letter-spacing:.06em;
 background:linear-gradient(#7d5230,#4a2c16);clip-path:polygon(0 0,100% 0,calc(100% - .75em) 50%,100% 100%,0 100%,.75em 50%);text-shadow:0 1px 0 #000;break-inside:avoid;column-span:none}
#win[data-theme=book] .tipbox,#win[data-theme=book] .quest,#win[data-theme=book] .skill,#win[data-theme=book] .cslot,#win[data-theme=book] .paper{
 background:linear-gradient(#f5e8c2,#e2cd9a)!important;border:1px solid #a48044!important;color:var(--ink);box-shadow:inset 0 0 0 1px #fff7,0 1px 0 #8a6a35,0 2px 4px #4a2e1044!important;border-radius:5px!important;break-inside:avoid}
#win[data-theme=book] .quest:hover,#win[data-theme=book] .skill:hover{box-shadow:inset 0 0 0 2px var(--brass),0 1px 0 #8a6a35!important}
#win[data-theme=book] .shopitem{background:linear-gradient(#f5e8c2,#e4cf9e);border:1px solid #a48044;border-radius:5px;margin:.3em 0;padding:.35em .55em;box-shadow:inset 0 0 0 1px #fff7,0 1px 0 #8a6a35;break-inside:avoid}
#win[data-theme=book] .shopitem:hover{background:linear-gradient(#fbf0cf,#ead7a6)}
#win[data-theme=book] .slot{border:2px solid #6a4a28;background:radial-gradient(#3a2818,#150c06);box-shadow:inset 0 0 0 1px #000,inset 0 3px 8px #000c,0 1px 0 #fff6}
#win[data-theme=book] .sic{background:radial-gradient(#3a2818,#150c06)!important;border-color:#6a4a28!important}
#win[data-theme=book] .bar{background:none;border:0;box-shadow:none;padding:0 0 .3em;margin-bottom:.5em;border-bottom:2px solid #a48044;border-radius:0}
#win[data-theme=book] .bar .b{background:linear-gradient(#a58a5a,#7e6438)!important;color:#fff3d4;border:1px solid #3a2410!important;border-radius:6px 6px 0 0!important;box-shadow:inset 0 1px 0 #fff4!important}
#win[data-theme=book] .bar .b.act,#win[data-theme=book] .bar .b.on{background:linear-gradient(#fbe9b4,#e8cd8a)!important;color:#4a2c16;box-shadow:0 0 0 1px var(--brass),inset 0 1px 0 #fff!important}
#win[data-theme=book] .b{background:linear-gradient(#7d5230,#4a2c16)!important;color:#fbe9bd;border:1px solid #1a0e06!important;box-shadow:0 0 0 1px #c79a50,inset 0 1px 0 #b98a58,0 2px 0 #1a0e06!important;border-radius:4px}
#win[data-theme=book] .b:hover{filter:brightness(1.15)}
#win[data-theme=book] .b.act,#win[data-theme=book] .b.on{background:linear-gradient(#c99a45,#8a621f)!important;color:#fff8e0}
#win[data-theme=book] .b[disabled]{filter:grayscale(.8) brightness(.8)}
#win[data-theme=book] input,#win[data-theme=book] select{background:#f6ead0;color:var(--ink);border:1px solid #a48044;box-shadow:inset 0 1px 3px #6a4a2855}
#win[data-theme=book] .body [style*="color:#"]{text-shadow:0 0 1px #000,0 1px 1px #000b}
#win[data-theme=book] .hd .gold,#win[data-theme=book] .hd span{text-shadow:none}
#win[data-theme=book][data-cols="2"] .body{column-count:2;column-gap:3.6em;column-fill:balance}
#win[data-theme=book][data-cols="2"] .body>.bar{column-span:all}
#win[data-theme=book][data-cols="2"] .body>*{break-inside:avoid-column}

#win[data-theme=book] .arow span{color:#6a5230}#win[data-theme=book] .stgrid div{border-bottom:1px solid #b79c66}#win[data-theme=book] .stgrid span,#win[data-theme=book] .rn{color:#5a4428}
#win[data-theme=book] .sinbox{background:linear-gradient(#f5e8c2,#e2cd9a)!important;border-radius:5px}
#win[data-theme=book] .sktr{background:linear-gradient(#f5e8c2,#e4cf9e)!important;border:1px solid #a48044!important;box-shadow:inset 0 0 0 1px #fff7,0 1px 0 #8a6a35!important;border-radius:6px}
#win[data-theme=book] .sktr h3{text-shadow:0 1px 0 #000a;color:#fff6dc;background:linear-gradient(color-mix(in srgb,var(--tc,#7d5230) 70%,#2a170a),color-mix(in srgb,var(--tc,#7d5230) 35%,#1a0e06));padding:.2em .6em;border-radius:4px;border:1px solid #1a0e06}
#win[data-theme=book] .sktr .sub,#win[data-theme=book] .skspent,#win[data-theme=book] .skcap,#win[data-theme=book] .skhint{color:#6a5230}
#win[data-theme=book] .skhead,#win[data-theme=book] .skfoot{border-color:#a48044}
#win[data-theme=book] .skbtn{background:linear-gradient(#7d5230,#4a2c16);color:#fbe9bd;border-color:#1a0e06}
#win[data-theme=book] .dly-day{background:linear-gradient(#f5e8c2,#e2cd9a);border:2px solid #a48044;color:var(--ink)}#win[data-theme=book] .dly-day .dn{color:#6a3e12;border-color:#b79c66}
#win[data-theme=book] .dly .dly-note,#win[data-theme=book] .dly-bar{background:#f3e3b6;color:#5a4428;border-color:#a48044;box-shadow:none}
#win[data-theme=book] .dly-bar span{color:#3a2512}
.tt-main{margin-top:1.6em}

/* ---- leather cover, stitching, bookmark ribbon, pill tabs (closer to the reference books) ---- */
#win[data-theme]{background:var(--woodGrain),radial-gradient(ellipse at 50% 0,#7a4e2c,transparent 70%),linear-gradient(#6a4528,#4a2d18 60%,#3a2212)!important;padding:.8em .9em .6em!important}
#win[data-theme]:after{content:"";position:absolute;inset:.32em;border:1.5px dashed #d2a76a88;border-radius:7px;pointer-events:none;z-index:1}
#win[data-theme=book] .ft{position:relative}
#win[data-theme=book] .ft:before{content:"";position:absolute;left:50%;bottom:calc(100% - .2em);width:.9em;height:2.1em;margin-left:-.45em;background:linear-gradient(90deg,#c0392b,#8a1f16);clip-path:polygon(0 0,100% 0,100% 100%,50% 78%,0 100%);filter:drop-shadow(0 2px 1px #0008);z-index:3}
#win[data-theme=book] .bar .b{border-radius:12px!important;padding:.25em 1em;background:linear-gradient(#5a3a22,#33200f)!important;color:#f3dfae;border:1px solid #1a0e06!important;box-shadow:0 0 0 1px #b88a48,inset 0 1px 0 #8a6038!important}
#win[data-theme=book] .bar .b.act,#win[data-theme=book] .bar .b.on{background:linear-gradient(#ffe08a,#e0a83a)!important;color:#3a1f06;box-shadow:0 0 0 1px #fff0b0,0 0 10px #ffc54a99,inset 0 1px 0 #fff!important}
#win[data-theme=book] .bar{border-bottom:0;padding-bottom:.1em}
#portrait .bars{display:grid;gap:2px;margin-top:.3em}#portrait .bars i{display:block;height:.38em;background:#000;border:1px solid #000;box-shadow:0 0 0 1px #5a4630;border-radius:2px;overflow:hidden}#portrait .bars b{display:block;height:100%}

.mc-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(11em,1fr));gap:.9em;margin:.4em 0 .8em}
.mc-card{display:flex;flex-direction:column;align-items:center;gap:.3em;padding:.7em .6em .6em;text-align:center;border:2px solid #a48044;border-radius:8px;background:linear-gradient(#f7ebc8,#e0c994);box-shadow:inset 0 0 0 1px #fff7,0 2px 0 #8a6a35}
.mc-art{width:100%;height:9em;display:flex;align-items:flex-end;justify-content:center;border-radius:6px;background:radial-gradient(ellipse at 50% 75%,color-mix(in srgb,var(--mc) 55%,#f2e2b4),#cdb582 80%);border:1px solid #a48044}.mc-art img{max-height:8.4em}
.mc-nm{font-size:1.05em;color:#4a2c16}.mc-role{font-size:.8em;color:#6a5230;min-height:2.4em}.mc-fee{position:relative;margin-top:.2em;padding:.18em 1.9em .18em .8em;border:1px solid #a48044;border-radius:12px;background:#2a1a0e;color:#ffd96a;font-size:.85em}
.seal{position:absolute;right:-.5em;top:50%;width:1.5em;height:1.5em;margin-top:-.75em;border-radius:50%;background:radial-gradient(#e0554a,#8a1f16);box-shadow:0 0 0 2px #5a1008,inset 0 1px 0 #fff6}
.mc-have{display:flex;gap:.8em;align-items:center;padding:.5em;margin-bottom:.4em;border:1px solid #a48044;border-radius:6px;background:#f1e1b3}
.cr{display:grid;grid-template-columns:11em 1fr;gap:1.2em}.cr-img{display:flex;flex-direction:column;gap:.5em;text-align:center;color:#4a2c16}
.cr-yard{height:12em;border-radius:6px;border:2px solid #a48044;background:linear-gradient(#bfe0ee 0 38%,transparent 38%),radial-gradient(ellipse at 30% 90%,#5f9a3a,transparent 60%),linear-gradient(#a88a58 38%,#7a5a30);box-shadow:inset 0 0 14px #0006}
.cr-bn{display:flex;gap:.7em;justify-content:center;flex-wrap:wrap}.bnr{position:relative;width:6.2em;padding:.7em .3em 1.4em;text-align:center;cursor:pointer;color:#fff3d4;background:linear-gradient(color-mix(in srgb,var(--bc) 65%,#1a2a4a),color-mix(in srgb,var(--bc) 30%,#101a30));clip-path:polygon(0 0,100% 0,100% 88%,50% 100%,0 88%);border-top:3px solid #c9a24a;filter:drop-shadow(0 3px 2px #0007);transition:transform .12s}
.bnr:hover{transform:translateY(-2px)}.bnr.on{filter:drop-shadow(0 0 8px #ffc54a) brightness(1.15)}.bnr i{display:block;margin-bottom:.2em}.bnr span{font-size:.82em;font-weight:700;text-shadow:0 1px 0 #000}
.cr-sl{display:flex;gap:1.4em;justify-content:center}.sealb{text-align:center;cursor:pointer;color:#4a2c16;font-size:.85em;font-weight:700}.sealb i{display:block;width:3em;height:3em;margin:0 auto .2em;border-radius:50%;background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--sc) 50%,#fff),var(--sc) 55%,color-mix(in srgb,var(--sc) 40%,#000));box-shadow:0 0 0 3px #7a5a22,0 0 0 5px #1a0e06,0 3px 4px #0006;transition:transform .12s}
.sealb:hover i{transform:scale(1.08)}.sealb.on i{box-shadow:0 0 0 3px #ffd96a,0 0 0 5px #1a0e06,0 0 16px #ffc54a}
.cr-go{margin-top:.8em;padding:.5em 3em!important;font-size:1.15em;background:linear-gradient(#e0554a,#8a1f16)!important;box-shadow:0 0 0 2px #ffd96a,0 0 0 4px #1a0e06,0 0 16px #ff8a2a99!important;font-weight:700}
/* daily check-in: brown cover + chest cards */
#win[data-sys=daily] .dly-cal{display:grid;grid-template-columns:repeat(7,1fr);gap:.5em}
#win[data-sys=daily] .dly-day{min-height:11.5em;padding-top:3.4em;border:2px solid #b88a48;border-radius:8px;background:linear-gradient(#6a4528,#3f2614);color:#f3dfae;box-shadow:inset 0 0 0 1px #0006,0 2px 0 #1a0e06}
#win[data-sys=daily] .dly-day:before{content:"";position:absolute;left:50%;top:.5em;width:3em;height:2.6em;transform:translateX(-50%);background:no-repeat center/contain ${CHEST_G}}
#win[data-sys=daily] .dly-day.big{background:linear-gradient(#5a2a78,#2a1040);border-color:#c88aff}#win[data-sys=daily] .dly-day.big:before{background-image:${CHEST_P}}
#win[data-sys=daily] .dly-day .dn{position:absolute;left:0;right:0;top:-.8em;margin:0 .4em;text-align:center;border:1px solid #b88a48;border-radius:8px;background:#2a1a0e;color:#ffe3a6;padding:0}
#win[data-sys=daily] .dly-day.today{border-color:#ffe08a;box-shadow:0 0 14px #ffc54acc,inset 0 0 0 1px #0006}
#win[data-sys=daily] .dly-note,#win[data-sys=daily] .dly-bar{background:#2a1a0e;color:#e0cfa0;border-color:#b88a48}

/* storage: leather bag panel over an iron-bound chest */
#win[data-theme=chest][data-sys=bag] .body{display:flex;flex-direction:column;align-items:center;gap:.4em}
#win[data-theme=chest][data-sys=bag] .body h4{display:block;width:max-content;margin:.3em auto;padding:.1em 1.8em;background:linear-gradient(#7d5230,#4a2c16);color:#f7e6b6;border:1px solid #1a0e06;clip-path:polygon(0 0,100% 0,calc(100% - .7em) 50%,100% 100%,0 100%,.7em 50%)}
#win[data-theme=chest][data-sys=bag] .body .grid{padding:.7em;gap:4px;justify-content:center;grid-template-columns:repeat(10,3.2em)!important}
#win[data-theme=chest][data-sys=bag] .body .grid:nth-of-type(1){background:var(--woodGrain),linear-gradient(#8a5a30,#5a3a1e);border:3px solid #b98a52;border-radius:12px;box-shadow:0 0 0 2px #1a0e06,inset 0 0 0 2px #3a2312,inset 0 0 22px #0008}
#win[data-theme=chest][data-sys=bag] .body .grid:nth-of-type(2){background:linear-gradient(#3a3d46,#23252c);border:4px solid #8a8f9c;border-radius:6px;box-shadow:0 0 0 2px #0a0a10,inset 0 0 0 2px #14161c,inset 0 0 22px #000b;position:relative}
#win[data-theme=chest][data-sys=bag] .body .grid .slot{background:radial-gradient(#2a1a10,#0c0604);border-color:#4a3320}
/* ================= leather/chest windows ================= */
#win[data-theme=chest] .body{background:var(--grain2),linear-gradient(#2b1c12,#1a100a)!important;box-shadow:0 0 0 2px #7a5430,0 0 0 4px #1a0e06,inset 0 0 36px #000b;border:1px dashed #6b4a2a55}
#win[data-sys=forge][data-theme=chest]{width:min(36em,95vw)!important}
#win[data-theme=chest] .body{color:#ecdcb8}#win[data-theme=chest] .dim{color:#c3b08c}#win[data-theme=chest] .shopitem,#win[data-theme=chest] .quest{color:#ecdcb8;opacity:1}
#win[data-theme=chest] .hd .gold{color:#ffd96a}
/* ================= title screen / character creation ================= */
#title.tt-on{align-items:stretch;justify-content:stretch;padding:0;overflow:auto;background:
 ${castle} right bottom/min(60em,80vw) auto no-repeat,radial-gradient(circle at 78% 14%,transparent 0 3.4em,#c4611a 3.5em,#ff9a3a 3.8em,transparent 5.6em),radial-gradient(ellipse at 20% 100%,#2a0f22 0,transparent 55%),radial-gradient(ellipse at 50% 0,#1b1030,#07050c 70%)}
.tt{position:relative;display:flex;flex-direction:column;width:100%;max-width:92em;margin:0 auto;padding:.8em 1.4em .9em;min-height:100%;box-sizing:border-box;text-align:left}
.tt-top{display:flex;align-items:center;gap:1.6em;flex-wrap:wrap}
.tt-logo h1{margin:0;font-size:2.35em;line-height:1;letter-spacing:.06em;color:#f0c46a;text-shadow:0 2px 0 #7a2a10,0 0 18px #ff8a2a99,0 4px 0 #000}.tt-logo div{font-size:.58em;letter-spacing:.3em;color:#cfa86a;margin-top:.3em}
.tt-steps{display:flex;align-items:flex-start;gap:.4em;flex:1;justify-content:center;min-width:24em}
.tt-st{display:flex;flex-direction:column;align-items:center;gap:.25em;color:#8a7a68;width:6.4em}.tt-st em{font-style:normal;font-size:.78em;text-align:center}
.tt-st .dia{width:2.7em;height:2.7em;display:flex;align-items:center;justify-content:center;transform:rotate(45deg);border:2px solid #6f5a3e;background:#120c0c;box-shadow:0 0 0 2px #000}
.tt-st .dia svg{width:1.4em;height:1.4em;transform:rotate(-45deg)}
.tt-st.on{color:#ffe0a0}.tt-st.on .dia{border-color:#ffb14a;box-shadow:0 0 0 2px #000,0 0 14px #ff9a3a,inset 0 0 8px #ff9a3a77;background:#2a1408}.tt-st.done{color:#c9a96a}.tt-st.done .dia{border-color:#c9a45c}
.tt-steps u{flex:none;align-self:center;width:2.4em;height:1px;background:linear-gradient(90deg,#6f5a3e,#3a2d20);margin-top:-1.2em}
.tt-tools{display:flex;gap:.3em;margin-right:3.2em}.tt-warn{margin:.4em 0}
.tt-main{flex:1;display:grid;grid-template-columns:17em 1fr;gap:1.2em;margin-top:.8em;align-items:start}
.tt-card{position:relative;padding:1.2em .9em .9em;text-align:center;border:2px solid #8a5a2a;border-radius:10px;background:radial-gradient(ellipse at 50% 22%,color-mix(in srgb,var(--sc) 28%,#14080c),#0a0508 70%);box-shadow:0 0 0 2px #000,0 0 0 4px #5a3a1a,inset 0 0 30px #000,0 0 30px #0009}
.tt-sigil{position:absolute;left:50%;top:-1.5em;transform:translateX(-50%);width:3em;height:3em;display:flex;align-items:center;justify-content:center;background:#0a0508;border:2px solid #b8843a;border-radius:8px;box-shadow:0 0 0 2px #000,0 0 14px color-mix(in srgb,var(--sc) 80%,#000)}
.tt-hero{position:relative;height:11em;margin:.9em 0 .4em;display:flex;align-items:flex-end;justify-content:center}.tt-hero img{position:relative;z-index:2;max-height:100%;filter:drop-shadow(0 4px 0 #000a)}
.tt-aura{position:absolute;inset:-1em -.4em 0;background:radial-gradient(ellipse at 50% 60%,color-mix(in srgb,var(--sc) 60%,transparent),transparent 65%);animation:ttpulse 3.2s ease-in-out infinite}
.tt-ring{position:absolute;left:50%;bottom:-.5em;width:9em;height:2.4em;transform:translateX(-50%);border-radius:50%;border:2px solid var(--sc);box-shadow:0 0 14px var(--sc),inset 0 0 14px var(--sc);opacity:.85}
@keyframes ttpulse{0%,100%{opacity:.65}50%{opacity:1}}
.tt-nm{font-size:1.45em;font-weight:700;color:#f6e6c0;text-shadow:0 2px 0 #000;word-break:break-all}
.tt-lv{display:inline-block;margin:.25em 0;padding:.05em 1.4em;border:1px solid #b8843a;border-radius:3px;background:#120a0a;color:#f0d08a;font-weight:700;box-shadow:0 0 0 2px #000}
.tt-tag{font-weight:700;margin:.2em 0}.tt-ds{font-size:.78em;color:#bfae92;line-height:1.35;min-height:3.8em;margin:.3em 0 .6em}
.tt-bars{display:grid;gap:.35em;text-align:left}.tt-br{display:grid;grid-template-columns:3.2em 1fr;align-items:center;gap:.4em;font-size:.78em}.tt-bi{font-weight:700}
.tt-br i{display:block;height:.55em;background:#000;border:1px solid #2a2018;border-radius:3px;overflow:hidden}.tt-br b{display:block;height:100%;border-radius:2px;box-shadow:inset 0 1px 0 #fff5}
.tt-acts{display:flex;gap:.4em;justify-content:center;margin-top:.8em}
.tt-right{display:flex;flex-direction:column;gap:1em;min-width:0}
.tt-panel{position:relative;padding:1.6em 1.2em 1.2em;border:2px solid #6a4a28;border-radius:6px;background:linear-gradient(#10090d,#0a0608e8);box-shadow:0 0 0 2px #000,inset 0 0 30px #000}
.tt-ph{position:absolute;left:50%;top:-1.1em;transform:translateX(-50%);padding:.25em 2.6em;color:#ffe3a6;font-weight:700;font-size:1.1em;letter-spacing:.05em;white-space:nowrap;background:linear-gradient(#2a140c,#120808);border:2px solid #b8843a;clip-path:polygon(0 50%,1em 0,calc(100% - 1em) 0,100% 50%,calc(100% - 1em) 100%,1em 100%)}
.tt-psub{text-align:center;font-size:.82em;color:#b8a888;margin:.1em 0 1em}
.tt-slots{display:grid;grid-template-columns:repeat(4,1fr);gap:1em}
.tt-slot{position:relative;min-height:15em;padding:.9em .6em;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25em;text-align:center;border:2px solid #4a3a2c;border-radius:8px;background:linear-gradient(#150c10,#0c0709);color:#cdbb9c;cursor:pointer;transition:transform .12s,box-shadow .12s}
.tt-slot.lock,.tt-slot.empty{cursor:default;opacity:.8}.tt-slot:hover:not(.lock):not(.empty){transform:translateY(-2px)}
.tt-slot.sel,.tt-slot.new.sel{border-color:#ff9a3a;box-shadow:0 0 0 2px #000,0 0 18px #ff8a2a99,inset 0 0 22px #ff7a1a44;background:linear-gradient(#25100a,#120808)}
.tt-slot.new{border-color:#ff9a3a66}.tt-slot.new .tt-sn{color:#ffe3a6;font-size:1.05em}
.tt-plus{position:relative;width:3.4em;height:3.4em;margin-bottom:.4em}.tt-plus:before,.tt-plus:after{content:"";position:absolute;left:50%;top:50%;background:#ffe3a6;border-radius:2px;box-shadow:0 0 10px #ff9a3a}.tt-plus:before{width:.4em;height:100%;transform:translate(-50%,-50%)}.tt-plus:after{height:.4em;width:100%;transform:translate(-50%,-50%)}
.tt-lk{width:2.4em;color:#8a8a98;margin-bottom:.3em}.tt-need{color:#f0b24a;font-weight:700}
.tt-slot.has .tt-sp img,.tt-opt .tt-sp img{filter:drop-shadow(0 3px 0 #000a)}.tt-sn{font-weight:700;font-size:1.05em;color:#f6e6c0;word-break:break-all}.tt-sl{color:#f0d08a;font-weight:700}.tt-ss{font-size:.82em}
.tt-cls{display:grid;grid-template-columns:repeat(auto-fit,minmax(11em,1fr));gap:1em}
.tt-opt{display:flex;flex-direction:column;align-items:center;gap:.3em;padding:.8em .6em;text-align:center;min-height:13em;border:2px solid #4a3a2c;border-radius:8px;background:linear-gradient(#150c10,#0c0709);cursor:pointer;transition:transform .12s}
.tt-opt:hover{transform:translateY(-2px);border-color:var(--sc)}.tt-opt.on{border-color:var(--sc);box-shadow:0 0 0 2px #000,0 0 18px color-mix(in srgb,var(--sc) 70%,transparent),inset 0 0 22px color-mix(in srgb,var(--sc) 22%,transparent)}
.tt-od{font-size:.78em;color:#a8987c;line-height:1.35}.tt-ok{font-size:.78em;color:#e0c890;margin-top:auto}
.tt-sins{display:grid;grid-template-columns:repeat(auto-fit,minmax(12.5em,1fr));gap:.8em;margin-top:.8em}.tt-opt.sin{min-height:0;align-items:flex-start;text-align:left}
.tt-name{display:flex;align-items:center;justify-content:center;gap:.8em;color:#d9c8a0}.tt-name input{width:16em;padding:.45em .7em;background:#0a0608;border:2px solid #8a5a2a;border-radius:4px;color:#fff1d0;font:inherit;box-shadow:inset 0 0 10px #000}.tt-name input:focus{outline:0;border-color:#ffb14a;box-shadow:0 0 12px #ff9a3a77,inset 0 0 10px #000}
.tt-sum{display:grid;gap:.5em;max-width:26em;margin:0 auto}.tt-sum div{display:flex;justify-content:space-between;padding:.5em .8em;background:#0c0709;border:1px solid #3a2d20;border-radius:4px}.tt-sum em{font-style:normal;color:#9c8f7a}
.tt-info{position:relative;padding:1.4em 1em .8em;border:2px solid #6a4a28;border-radius:6px;background:linear-gradient(#10090d,#0a0608e8);box-shadow:0 0 0 2px #000,inset 0 0 30px #000}
.tt-ihd{position:absolute;left:50%;top:-.95em;transform:translateX(-50%);display:flex;gap:.6em;align-items:center;padding:.15em 1.6em;font-weight:700;font-size:.92em;color:#ffe3a6;background:#14090a;border:2px solid #b8843a;clip-path:polygon(0 50%,.8em 0,calc(100% - .8em) 0,100% 50%,calc(100% - .8em) 100%,.8em 100%);white-space:nowrap}.tt-ihd i{width:.5em;height:.5em;background:#ffb14a;transform:rotate(45deg)}
.tt-ib{display:grid;grid-template-columns:1fr 15em;gap:1em;align-items:stretch}.tt-it{font-size:.88em;line-height:1.5;color:#cbbba0;display:flex;flex-direction:column;gap:.6em;justify-content:space-between}
.tt-chips{display:flex;flex-wrap:wrap;gap:.4em;align-items:center}.tt-chip{padding:.2em .8em;border:1px solid #8a5a2a;border-radius:3px;background:#1a0d0a;color:#f0d9a8;font-size:.92em}
.tt-art{position:relative;min-height:8.5em;display:flex;align-items:flex-end;justify-content:center;border:2px solid #6a4a28;border-radius:3px;overflow:hidden;background:radial-gradient(ellipse at 50% 70%,color-mix(in srgb,var(--sc) 50%,#1a0810),#07040a 75%)}
.tt-art i{position:absolute;left:50%;bottom:1.7em;width:10em;height:2.2em;transform:translateX(-50%);border-radius:50%;border:2px solid var(--sc);box-shadow:0 0 16px var(--sc);opacity:.8}.tt-art img{position:relative;max-height:6em;margin-bottom:1.9em}.tt-art span{position:absolute;bottom:.2em;left:0;right:0;text-align:center;font-size:.78em;color:#e8d4a8;text-shadow:0 1px 0 #000}
.tt-foot{display:flex;align-items:center;gap:1em;margin-top:1.1em;padding-top:.7em;border-top:1px solid #5a3a1a}
.tt-esc{display:flex;gap:.6em;align-items:center;background:none;border:0;color:#c9b89a;font:inherit;cursor:pointer;padding:.2em;flex:1;justify-content:flex-start}.tt-esc[disabled]{opacity:.0;pointer-events:none}.tt-esc kbd{padding:.1em .6em;border:1px solid #8a7a68;border-radius:4px;background:#14100c;font:inherit;font-size:.82em;color:#f0e6d0}
.tt-cta{flex:none;min-width:18em;padding:.55em 2.6em;font:inherit;font-size:1.12em;font-weight:700;color:#3a1a04;cursor:pointer;border:2px solid #fff0b0;
 background:linear-gradient(#ffcf6a,#f08a1c 55%,#c85a0c);clip-path:polygon(1.1em 0,calc(100% - 1.1em) 0,100% 50%,calc(100% - 1.1em) 100%,1.1em 100%,0 50%);box-shadow:0 0 18px #ff9a3a;filter:drop-shadow(0 0 10px #ff8a2a99);text-shadow:0 1px 0 #ffe9a8;transition:filter .12s}
.tt-cta:hover{filter:drop-shadow(0 0 16px #ffaa3a) brightness(1.1)}.tt-cta i{font-style:normal;margin-left:.5em}
.tt-hint{flex:1;text-align:right;font-size:.78em;color:#9c8f7a}
@media(max-width:900px){.tt-main{grid-template-columns:1fr}.tt-slots{grid-template-columns:1fr 1fr}.tt-ib{grid-template-columns:1fr}.tt-steps{min-width:0}.tt-st em{display:none}.tt-card{margin-top:1.5em}.tt-cta{min-width:12em}.tt-hint{display:none}}
`;
const st = document.createElement('style'); st.id = 'book-css';
st.textContent = css.replace(/var\(--noise\)/g, noise).replace(/var\(--woodGrain\)/g, woodGrain).replace(/var\(--grain2\)/g, woodGrain);
document.head.appendChild(st);

/* ---------- apply per-system theme after every render ---------- */
const BOOK = new Set(['hero', 'arcane', 'quest', 'codex', 'shop', 'gem', 'portal', 'pvp']);
const TWO = new Set(['shop', 'quest', 'daily', 'codex']);
const NONE = new Set(['forge', 'death', 'steel', 'map']);
const prev = UI.render;
UI.render = function () {
  prev.apply(this, arguments);
  try {
    const w = document.getElementById('win'); if (!w || !UI.modal) return;
    const sys = w.dataset.sys;
    if (sys === 'forge' && !w.querySelector('.forge')) { w.dataset.theme = 'chest'; delete w.dataset.cols; return; }
    if (NONE.has(sys)) { delete w.dataset.theme; delete w.dataset.cols; return; }
    w.dataset.theme = (BOOK.has(sys) || UI.modal === 'npc_merc') ? 'book' : 'chest';
    if (TWO.has(sys)) w.dataset.cols = '2'; else delete w.dataset.cols;
  } catch (e) { console.error('book', e); }
};

/* ================= panel layouts that follow the reference books ================= */
const P = UI.panels, D = SB.DATA, N = SB.n, E = SB.U.esc, T = (k, v) => SB.t(k, v), C0 = () => SB.G.c;
const IC = (k, c) => UI.IC(k, c);
Object.assign(S, { bk_hire: ['Hire', 'จ้าง'], bk_hired: ['Your companion', 'ผู้ร่วมทางของคุณ'], bk_cls: ['Class', 'คลาสเรียน'], bk_diff: ['Difficulty', 'ความยาก'], bk_enter: ['Enter classroom', 'เข้าห้องเรียน'], bk_train: ['Practice and test your skills against a bot', 'ฝึกฝนทักษะและประลองฝีมือกับบอท'], bk_cost: ['Cost', 'ค่าจ้าง'] });
if (P.npc_merc) P.npc_merc = function () {
  const c = C0(), m = c.merc, cost = 120 + c.lv * 60; let h = '';
  if (m) h += `<div class="mc-have"><img class="por" src="${UI.portrait('merc_' + m.type, 3)}" alt=""><div><b>${N(D.MERCS[m.type].name)}</b> Lv ${c.lv} ${m.down ? '<span class="bad">(' + T('down') + ')</span>' : ''}<div class="dim">${N(D.MERCS[m.type].role)}</div><div class="btns">${['follow', 'attack', 'defend', 'focus', 'retreat'].map(s => `<button class="b sm ${(m.stance || 'follow') === s ? 'act' : ''}" data-a="mstance" data-s="${s}">${T('st_' + s)}</button>`).join('')}<button class="b sm" data-a="mdis">${T('dismiss')}</button></div></div></div>`;
  h += `<h4>${T('bk_hire')}</h4><div class="mc-row">${Object.keys(D.MERCS).map(k => { const d = D.MERCS[k]; return `<div class="mc-card" style="--mc:${d.color}"><div class="mc-art"><img class="por" src="${UI.portrait('merc_' + k, 6)}" alt=""></div><b class="mc-nm">${N(d.name)}</b><div class="mc-role">${N(d.role)}</div><button class="b sm" data-a="hire" data-k="${k}">${T('bk_hire')}</button><div class="mc-fee">${T('bk_cost')}: ${SB.U.fmt(cost)}g<i class="seal"></i></div></div>`; }).join('')}</div><div class="dim center sm">${T('merc_note')}</div>`;
  return { title: T('npc_merc'), html: h };
};
if (P.npc_arena) P.npc_arena = function () {
  const s = UI.st.ar = UI.st.ar || { cls: 'swordsman', d: 0 }, seal = ['#4fae4f', '#d9a42a', '#c0392b'];
  const cl = Object.keys(D.CLASSES).map(k => `<div class="bnr ${s.cls === k ? 'on' : ''}" data-a="arc" data-k="${k}" style="--bc:${D.CLASSES[k].color}"><i>${IC('class:' + k, 'l')}</i><span>${N(D.CLASSES[k].name)}</span></div>`).join('');
  const df = ['Easy', 'Medium', 'Hard'].map((x, i) => `<div class="sealb ${s.d === i ? 'on' : ''}" data-a="ard" data-v="${i}"><i style="--sc:${seal[i]}"></i><span>${T('bot_' + i)}</span></div>`).join('');
  return { title: T('npc_arena'), html: `<div class="cr"><div class="cr-img"><div class="cr-yard"></div><b>${T('bk_train')}</b></div><div class="cr-main"><div class="dim center">${T('arena_desc')}</div><h4>${T('bk_cls')}</h4><div class="cr-bn">${cl}</div><h4>${T('bk_diff')}</h4><div class="cr-sl">${df}</div></div></div><div class="center"><button class="b cr-go" data-a="fight">${T('bk_enter')}</button></div>` };
};
SB.Book = { BOOK, TWO };
/* thin HP/MP bars in the portrait plate (reference HUD) */
(function () {
  const pi = document.querySelector('#portrait .pinfo'); if (!pi) return;
  pi.insertAdjacentHTML('beforeend', '<div class="bars"><i><b id="bk-hp" style="background:linear-gradient(#ff6a5a,#b02018)"></b></i><i><b id="bk-mp" style="background:linear-gradient(#6aa0ff,#2a50c0)"></b></i></div>');
  const hp = document.getElementById('bk-hp'), mp = document.getElementById('bk-mp');
  setInterval(() => { const p = SB.G && SB.G.p; if (!p || !p.maxHp || !hp) return; hp.style.width = Math.max(0, Math.min(100, p.hp / p.maxHp * 100)) + '%'; mp.style.width = Math.max(0, Math.min(100, p.mp / (p.st ? p.st.maxMp : 1) * 100)) + '%'; }, 150);
})();
})();
