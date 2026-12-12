/* SINBOUND boss mechanics layer (system 10, R6):
   - BREAK: draining a boss's poise bar no longer does nothing. The boss is not interrupted, but for 2.2 s it is "Broken"
     (+25% damage taken via combat.js, movement slowed to 60%, stars over its head); it cannot be broken again for 12 s.
   - BERSERK warning: game.js already makes a boss hit 50% harder after 5 minutes; the player now gets a loud warning at that moment. */
(function () {
'use strict';
const SB = window.SB, C = SB.Combat; if (!C) return;
SB.STR = SB.STR || {};
SB.STR.bm_berserk = ['{n} goes BERSERK!', '{n} คลั่ง!'];
SB.STR.bm_break = ['BREAK!', 'เสียหลัก!'];
const BREAK_T = 2.2, BREAK_CD = 12, BERSERK_AT = 300;
SB.bossBreak = function (e) {
  if (!e || e.dead || e.broken > 0 || (e.breakCd || 0) > 0) return;
  e.broken = BREAK_T; e.breakCd = BREAK_T + BREAK_CD;
  C.text(e.x, e.y - e.r - 14, SB.t('bm_break'), '#ffe066', true); C.burst(e.x, e.y, '#ffe066', 14, 90); C.shake(3);
  if (SB.Audio && SB.Audio.play) try { SB.Audio.play('break'); } catch (er) { }
};
const speedMul = C.speedMul;
C.speedMul = function (e) { if (e.kind === 'boss' && e.broken > 0) { let m = 0.6; const s = e.status; if (s && s.slow) m *= 1 - s.slow.p; return m; } return speedMul(e); };
SB.tickHooks = SB.tickHooks || [];
SB.tickHooks.push(function (dt) {
  const G = SB.G, e = G && G.boss; if (!e || e.dead) return;
  if (e.broken > 0) e.broken = Math.max(0, e.broken - dt);
  if (e.breakCd > 0) e.breakCd = Math.max(0, e.breakCd - dt);
  if (!e.berserk && G.time - e.t0 >= BERSERK_AT) {
    e.berserk = true;
    C.text(e.x, e.y - e.r - 14, SB.t('bm_berserk', { n: SB.n(SB.DATA.BOSSES[e.bid].name) }), '#ff5a3c', true);
    if (SB.UI && SB.UI.toast) SB.UI.toast(SB.t('bm_berserk', { n: SB.n(SB.DATA.BOSSES[e.bid].name) }), '#ff5a3c');
  }
});
})();
