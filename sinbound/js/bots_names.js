/* SINBOUND bots_names: deterministic generator of realistic, unique player-style names (EN + TH mix) for the simulated adventurers.
   SB.botNames(n, seed) -> array of n unique names. Styles: plain fantasy, "First Epithet", gamer handles with digits, Thai nicknames, Thai-English mixes. */
(function () {
'use strict';
const SB = window.SB; if (!SB) return;
const FIRST = 'Kaelith Brannoch Ysolde Thorvald Mirabel Seraphine Orrin Lyra Garrick Nyx Falkor Isolde Rowan Tamsin Varek Elowen Hobb Zephyra Corvin Marrow Sable Quill Aldric Bryn Cassia Dorian Eira Fenwick Galen Hestia Ivor Jorah Kestrel Lucan Maeve Neron Odessa Perrin Quinn Rhea Soren Talia Ulric Vesper Wynn Xander Yara Zane Alaric Bellamy Caelum Darian Emrys Fiora Gideon Halvard Ilya Jasper Kira Leif Morrigan Niall Oriel Pax Rurik Selene Tobin Una Valen Wren Yuri Zora Ansel Brisa Cyrus Dara Eamon Freya Gwen Harlan Inara Joss Kellan Linnea Mikael Nadia Osric Petra Roan Sigrid Teodor Ursa Viktor Willa Xena Yvain Zelda'.split(' ');
const EPI = 'Ironhide Dawnveil Ashe Stormcaller Nightbloom Oakenshield Emberfall Frostmantle Duskwalker Brightblade Thornwood Stonefist Silverleaf Blackwater Goldmane Redfang Moonwhisper Starfall Hollowmere Windrider Gravewood Sunstrider Deepdelver Wolfsbane Ravenscar Lightbringer Shadowmend Boneharrow Highcastle Wildheart'.split(' ');
const WORD = 'shadow fox wolf dragon ninja storm blade frost fire star moon night dark light iron gold silver crow raven tiger bear viper hawk ghost reaper hunter slayer knight mage rogue druid monk saint demon angel zero neo nova pixel cyber turbo mega ultra kuma neko sushi ramen toast mochi panda noodle potato cookie waffle pickle muffin'.split(' ');
const TH = 'ชาดา พายุทมิฬ ราตรี ขุนศึกเงา จันทร์เสี้ยว เสือเหล็ก กระบี่เพลิง หมาป่าเดียวดาย ฟ้าใส มังกรทอง นักรบแสง อัศวินดำ ดาบสายฟ้า พิฆาตมาร ศิษย์เอก จอมยุทธ์ เทพบุตร นางพญา ไอ้โจ้ น้องมิ้นท์ พี่บอส ลุงแมว ป้าแจ๋ว หนุ่มเหนือ สาวใต้ บังฟ้า พ่อครัว เจ้าหนูจ๋า ตาสว่าง แมวส้ม หมูกรอบ ข้าวเหนียว ส้มตำ ลาบหมู ปลาทู น้ำพริก มะพร้าว กล้วยหอม ทุเรียน มังคุด ลำไย ไผ่ขาว ภูผา สายลม วารี อัคคี ปฐพี ราชสีห์ ครุฑ นาคา หงส์ฟ้า'.split(' ');
const THEN = 'Bank Mint Boss Fon Pond Ploy Nine Tong Beam Gun Ice Pat Tum Aun Max Nook Jay Mook Fah Tar Ohm Pang Ning Palm Toey Mei Kan Best Film Ploy Ink'.split(' ');
SB.botNames = function (n, seed) {
  let s = (seed >>> 0) || 7; const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pk = a => a[Math.floor(rnd() * a.length)], cap = w => w[0].toUpperCase() + w.slice(1), seen = new Set(), out = [];
  const make = () => {
    const r = rnd();
    if (r < .20) return pk(FIRST);
    if (r < .34) return pk(FIRST) + ' ' + pk(EPI);
    if (r < .52) return pk(WORD) + pk(WORD) + (rnd() < .6 ? Math.floor(rnd() * 99) : '');
    if (r < .62) return pk(WORD) + '_' + pk(WORD) + (rnd() < .4 ? Math.floor(rnd() * 999) : '');
    if (r < .68) return 'xX' + cap(pk(WORD)) + 'Xx';
    if (r < .72) return pk(FIRST).toLowerCase() + (1990 + Math.floor(rnd() * 30));
    if (r < .86) return pk(TH) + (rnd() < .3 ? Math.floor(rnd() * 99) : '');
    if (r < .94) return pk(THEN) + (rnd() < .5 ? '_' : '') + (rnd() < .5 ? pk(WORD) : Math.floor(rnd() * 99));
    return pk(TH) + ' ' + pk(THEN);
  };
  for (let guard = 0; out.length < n && guard < n * 40; guard++) { const nm = make().slice(0, 20); const k = nm.toLowerCase(); if (seen.has(k)) continue; seen.add(k); out.push(nm); }
  for (let i = 0; out.length < n; i++) out.push(pk(FIRST) + i);
  return out;
};
})();
