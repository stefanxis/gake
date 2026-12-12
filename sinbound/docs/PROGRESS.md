# SINBOUND — Progress & Resume Notes

> Single source of truth for "where did we stop". Update this file at the end of every system and whenever a rate limit is about to hit.
> **Rule from the owner: work one system at a time; after each system finishes, publish the artifact and send screenshots for testing. Keep going without waiting for a command.**
> Artifact slug `0022aeab-fb47-4879-8557-d2fe27aa2468` (publish with `publish_files`, base_version = latest). Branch `claude/adoring-tesla-w6sn4s`.

Last updated: 2026-12-12 (systems 10-15 done; 10-14 + visual layer 1 SHIPPED v1797076262-319d; 16-21 being split to sub-agents)

## Owner decisions (latest)
- New map-themed monsters: **300** (was 1,000). Still procedural (recombined parts/palettes) with sprite animation.
- Bots (latest word): **no 10,000 bots**. In normal gameplay build **500 realistic bots** first (behave like real players, spread across the world). **Spawning extra realistic bots is an Admin-menu feature only** (GM menu), and the owner also said "ทาวน์เฮ้าส์ ไม่จำกัดจำนวน" — interpreted as: the Admin menu can spawn an unlimited number in town / a townhouse area. Owner clarified: **there is no townhouse/housing feature**; just keep admin bot-spawning as an admin-menu option. Must stay labelled `BOT` in the UI (local simulation, no server).
- Items: >= 1,400 with unique procedural icons, fully random affixes/drops. 5 world bosses + 5 bosses. 3 new classes (nun/priest, assassin, fist monk).
- UI must look like the reference mockups (zip `hud_ui_book_style_latest.zip`, extracted for viewing under the session scratchpad `ref_zip/`).

## Queue (one system at a time)
| # | System | State |
|---|--------|-------|
| 0 | Quick fixes: stash deposit, bag 500 (+100 x10 = 1500), Slumbering Wyrm sprite (`pow` bug) | DONE, published |
| 1 | **Book-style UI** (windows + 4-step character creation screen) | SHIPPED for testing (polish items below remain) |
| 2 | 3 new classes (nun, assassin, fist monk) + skills + class items + sprites | SHIPPED (v1797041481-cdf4) |
| 3 | Item overhaul >= 1,400, unique icons, random affixes/drops, monster drop info on map panel | SHIPPED (v1797042381-9a99) |
| 4 | 300 themed monsters w/ animation, 10 new bosses (5 world + 5), per-level balance, finish level cap 250 | SHIPPED (v1797044314-b4e1) |
| 5 | Realistic bots (behaviour/gear/chat/life-cycle), then PvP 1v1..10v10 with many maps + strong bots | 5a bots DONE (500 bots, 6 classes, unique names, activity/zone population/world chat, paged roster, GM extras); 5b PvP 1v1..10v10 + 12 maps + ladder DONE; system 5 SHIPPED (v1797046804-0ef8) |
| 6 | Guild system (create/join/roster/ranking/war) | DONE (6a), SHIPPED (v1797047248-eb6c); see System 6 section |

## ROUND 2 QUEUE — everything in `docs/ROADMAP.md` (owner request: "ทำให้ครบทุกระบบที่อยู่ในไฟล์ MD", no waiting for commands)
Housing and Life Skills are EXCLUDED (owner). One system at a time; after each: smoke tests, commit+push, publish, screenshots, update this table. Order = roadmap section 5 first, then the rest.
| # | Roadmap id | System | State |
|---|---|---|---|
| 7 | A1 | World Event (random map events, town invasion, rift, rewards) | DONE + SHIPPED (v1797071575-95ec); see System 7 section |
| 8 | R1 | Bots v2 (routines/personality/chat variety/guild ties) | DONE + SHIPPED (v1797072083-f05e); see System 8 section |
| 9 | A2 | Endless Dungeon | DONE + SHIPPED (v1797072426-29e4); existing Endless Tower extended, see System 9 |
| 10 | R6 | Boss rework | DONE + SHIPPED (v1797075480-5669): 120 boss uniques (15 bosses x 2 class sets x 4 pieces) + Break mechanic + berserk warning + balance sweeps; see System 10 |
| 11 | B4 | Pet & Companion | DONE + SHIPPED (v1797075480-5669), see System 11 |
| 12 | R7 | Items/crafting (recipes with new mats, special mat uses, Rebase) | DONE (v-next), see System 12 |
| 13 | B1 | Awakening | DONE (v-next), see System 13 |
| 14 | L1 | Seven Sin Story | DONE (v-next), see System 14 |
| 15 | L3 | Endgame after Lv250 | DONE, see System 15 |
| 16 | R8,R11 | Class quests / quest system | TODO |
| 17 | R2,R3,R4,C2 | Guild applications+hall, war v2, PvP AI | TODO |
| 18 | A3,A4,A6 | Treasure hunt, Bounty, Raid boss | TODO |
| 19 | B2,B3,B5,B6 | Adv. skill tree, Transmog, Titles/Reputation, Runes | TODO |
| 20 | C3,C4,C5,C6,L2,L4 | Auction (simulated), Party AI, Faction war (AI), Dynamic world, World progression, Weapon evolution | TODO |
| 21 | R5,R9,R10,R12,R13,R14,R15 | Monsters/maps/dungeons/auto/UI/save/mobile polish | TODO |
| 22 | V1 (user request) | Visual fidelity pass: more detail/texture/realism in code-drawn sprites, tilesets, assets | IN PROGRESS: layer 1 shipped (shade.js: baked rim light/occlusion/grain on every sprite frame + tile/object/building, zone colour grade, world-locked grain, player light pool). TODO: per-tileset detail upgrades, props, item icons, boss/monster hand detail |
Honesty notes for the owner: R15 (mobile/low-end) can only be checked with emulation here, not real devices; every "multiplayer" feature (C3,C5, bots, guilds) stays a labelled local simulation; balance stays validated only vs auto-battle bots.

## System 4 — Monsters + bosses: status (SHIPPED for testing)
All art drawn by code. Files: `js/data_mon2.js`, `js/sprites_mon2.js`, `js/data_boss2.js`, `js/sprites_boss2.js` (+ small edits in sprites.js `SP._x`, game.js boss AI/world entry, ui.js gate panel, world.js `o.theme`, lang.js `worldb`).
- **300 new monsters** `mz_<zone>_<n>`: 36 field maps x 8-9 monsters (28 theme vocab tables, 110 body presets on 7 animated body plans: biped / quad / crawler / blobby / floater / flyer / plant), each with idle/walk/attack/cast/hurt/death animation, own name EN+TH, element, drops (`SB.monsterMats` hash tiers). They are appended to each map's spawn pool (pool ~ 13-17 per map; spawn rank weighting puts tougher ones in outer rings).
- **Balance:** per-map average HP / ATK / DEF of the new monsters is normalised to the map's original monsters (clamped x0.6..2.2; sky/jungle/void3 def a bit lower because of the clamp); all scaling by level still goes through `D.enemyMul(lv)` (unchanged, Lv1..250).
- **10 new bosses** (5 World Bosses + 5 Trial Bosses), each a bespoke code-drawn 128x128 sprite, 3 phases, 3 difficulties, drops: boss mats + 6 special mats + generic unique roll:
  - World (entered from a stone gate on a field map; own themed arena): World-Tree Warden (jungle, Lv18/70/140), Abyssal Leviathan (sunken, 30/95/170), Thunder Roc (canyon2, 42/120/200), Ignarok Cinder Drake (volcano3, 55/140/225), Voidforged Colossus (voidend, 70/170/250). Pride Archon keeps its Sky gate. Gate panel lists all world bosses; `Game.enterZone('world',{diff,boss})`.
  - Trials (dungeon run): Brass Overseer (clockwork 22/75/165), Sandbound Pharaoh (desert 26/88/178), Forge Tyrant (volcano2 30/100/192), Brood Queen (void2 34/115/208), Rime Matriarch (sky2 38/130/225).
  - 4 new boss attacks in `bossAI`: `fan` (arc volley), `rain` (blast trail), `beam` (long lance), `nova` (nested bursts).
- **Boss balance:** measured with the duel harness (`scratchpad/auto/duel2.js`, auto-battle bot, tier gear): HP/ATK base values calibrated so boss HP / player damage and boss damage / player HP at the Normal level match the first seven bosses (hp/P ~ 560-620, P/hp ~ .12-.13). Higher difficulties follow the same `hpMul` / level curve as the old bosses.
- **Level cap 250:** verified: exp curve, enemy/boss multipliers, paragon after 250, zone bands up to Lv250, GM level setter all work (no NaN).
Honest limits: monsters are procedural compositions (body preset x palette x flags) - silhouettes inside one body plan are similar; boss balance above Lv42 is by the shared level curve (harness gear model is only validated to ~Lv40); new bosses have no boss-specific unique sets yet (they use the generic unique roll + special mats).

## System 3 — Item overhaul: status (SHIPPED for testing)
All art is drawn by code (`js/icons_items2.js` parametric painters; `js/items2.js`, `js/items3.js` generate the catalog deterministically at load).
- Gear bases: 285 -> **1,149** (864 new: 9 weapon kinds x 2 lines x 24 material tiers, 5 armour slots x 2 lines x 24, 8 accessory kinds x 24). The 240 old tier bases now have their own icons (no tinted copies).
- Uniques: 8 -> **169** (24 class sets x 4 pieces with 2/3/4-piece bonuses, 64 stand-alone uniques, all 6 classes). Level-gated drops: boss 30%, elite 1.5%, normal 0.12% (2/3 of rolls favour the player's class).
- Materials 52 -> 178 (ore / rune / pelt / dust / relic x 24 tiers + 6 specials), consumables 16 -> 40 (24 stat elixirs). Distinct icon keys in total: **1,536**, all pixel-different (checked by hashing).
- Affixes 30 -> 88; effects 6 -> 13 (freezeHit, shockHit, poisonHit, bleedHit, vampiric, manaKill, bulwark wired in combat.js).
- Per-monster drop table `SB.dropTable(id, lv, kind)` is used by `C.dropLoot` (tier ore/rune/pelt/dust/relic by monster hash) and by the World Map panel (expandable "Monster drops" list per zone).
- Smithy: optional tier ore (+12% success) and tier rune (no level loss on failure at +7..+10).
Honest limits: weapon silhouettes at 16px differ mostly by colour plus 4-11 shape variants per kind; ore/rune/etc. are only used as upgrade boosters (no crafting recipes with them yet); socket kit / rune ink / gold leaf / void thread / blessed stone / whetstone exist as drops but have no consumer yet; bosses' own mats/uniques unchanged.
Next in this system (optional polish): recipes using the new mats, a use for the 6 specials, boss-specific unique sets.

## System 2 — New classes: status (SHIPPED)
Files: `js/data_classes2.js` (classes `priest` Cloistered Nun, `assassin`, `monk` Fist Monk; weapon types `mace`/`katar`/`fist`; base weapons ilvl 1/10/20 + all tier families; 66 active skills = 22 per class incl. 2 ultimates each; 24 passives; trees; bot skill lists; TH/EN texts), `js/icons_classes2.js` (class emblems, weapon icons, 66 skill glyphs), `js/sprites.js` (`styleNun/styleAssassin/styleMonk`, weapon art `mace/katar/fist`), small edits in `build.js` (31 build-assistant archetype blocks for the new classes), `game.js/auto.js/audio.js/bots.js` weapon fallbacks, `skilltree.js/skillfx2.js/icons.js` class colours, `book.js` (class grid 3x2, inventory overlap fix).
Verified: every skill executes without console errors for each class (Playwright), creation wizard, skill tree, inventory, build assistant, classroom (arena bots of the new classes fight), smoke + t7b green.
Honest limits / not done:
- [ ] Class-specific uniques / sets / class armour for the 3 new classes -> goes into system 3 (items) together with the 1,400 item overhaul.
- [ ] Skill VFX are the shared executors' effects (arc/nova/beam/etc.) tinted by element; no bespoke animation per new skill.
- [ ] Balance is a first pass (stat table compared at Lv10/30/60); proper per-level balance is system 4.
- [x] Bots now use all 6 classes (system 5a).
- [ ] Class-specific quests/NPC dialogue not written.

## System 1 — Book UI: status
Done (files: `js/book.js` new, `js/main.js` title rewrite, `js/skin.js` base, `index.html` script tag):
- Parchment open-book theme (`data-theme=book`): wood+brass frame, winged brass title banner, spine, ribbon headings/close button; two-column flow for shop/quest/daily/codex.
- Leather/chest theme for inventory, stash, guild, merc etc. Forge/map/death/menu keep their own look.
- Title screen = 4-step wizard (Create Character -> Select Class -> Customize -> Confirm), hero card with stat bars, 4 save slots, NO level locks (owner said no locks), info panel, glowing CTA, ESC back.
- Test scripts were patched for the new creation flow via `ui/mk.js` in the scratchpad.

Still to do for system 1:
- [x] Mercenary broker (3 portrait cards), classroom/arena (class banners + difficulty seals), daily check-in (brown cover + chest cards) re-laid out (round 2).
- [x] Storage = leather bag over iron chest.
- [ ] Blacksmith non-forge tabs, guild, jeweler (gems) tab layouts (gem cards / socket altar), boss-raid two pages: still only re-coloured, not re-laid out.
- [ ] Encyclopedia/bestiary page layout (reference 19), jeweler tabs (20-22), storage leather-bag-over-chest (18), character stats grouping (10).
- [ ] HUD pass: round portrait + ADMIN button position like reference.
- [ ] Small-screen / English check; kbnav check on new title screen (gamepad).
- [ ] Update `docs/UI_DESIGN.md` with the book theme; publish + send screenshots.

## Leftovers from older rounds
- `full3` bench data not assembled into `js/build.js` (`node gen_bench.js full3` -> `./assemble.sh`, verify `SB.Build.bossSig()`).
- Level cap 250: DONE in system 4 (verified).
- BOTS agent work half-applied (`js/bots.js`, `lang_bots.js`) — redo in system 5.
- DONE: trial bosses now use their own room theme (`D.TRIAL_THEME` in data_zones.js; Wyrm = icecave, 5 new trials themed).
- Keyboard nav for tutorial/auto popups; gamepad zoom; sparse swamp/marsh/volcano3 maps.
- Honesty notes to repeat to the user: monsters/icons are procedural compositions, not hand-drawn art; third-party concept images could not be fetched.

## How to resume after a rate limit
1. `git status` / `git log -3`, read this file, find the first unchecked item of the first not-DONE system.
2. Run smoke (`lead/smoke.js`, `lead/t7b.js` in the scratchpad if it still exists; otherwise a Playwright load of `index.html` with no console errors).
3. Continue, commit, push `git push -q origin claude/adoring-tesla-w6sn4s`, publish artifact, send screenshots, update this file.


## System 5a — 500 realistic bots (DONE, local simulation, always labelled BOT)
- `js/bots_names.js`: `SB.botNames(n, seed)` unique realistic names (fantasy, gamer handles, Thai nicknames, mixes).
- `js/bots.js`: ROSTER_N 500, ids `b001..b500`, CLS from `D.CLASSES` (6 classes), save v2 (old 48-bot saves rebuilt), veterans spread over the top zones, presence count scales with online bots per zone (`Bots.zoneOnline/onlineCount`), GM extras `Bots.addExtra/removeExtras` (ids `x…`, flagged `extra`), GM bot tab has find box + 60-row cap.
- `js/bots_world.js`: `Bots.activity/where/population`, simulated world chat (`Bots.chat`, EN+TH templates, also echoed to the log at random), roster panel with tabs Players/Zones/World chat, paging (20), class filter, name search, sort.
- Perf: simulate 7 days for 500 bots ≈ 0.2 s; save ≈ 190 KB.
- Honest limits: chat is template-based (repetitive after a while); bots only appear as live entities in the map you are in (max ~10); no server.


## System 5b — PvP arena (DONE)
- `js/pvp.js` + `js/lang_pvp.js`: `SB.PVP`. Arena NPC/gate panel (`npc_arena`) is now the PvP lobby: team size 1v1..10v10, opponent skill (Rookie/Skilled/Elite/Legend), mode (Elimination / Team Deathmatch with respawn + kill target), ranked or practice, 12 maps (symmetric layouts, 12 themes, map grows with team size), Ladder tab (top 40 of the 500 bots + you), History tab, result screen (rating change, gold, XP, item chance, scoreboard K/D) with Rematch/Leave.
- Fighters are roster bots (`Bots.makeFighter({team, pvp, mirror, pw, df, hpMul, skill})`): opponents are picked by rating, allies are N-1 bots; bot stats mirror the PLAYER's own main stat / defence / HP times the tier multipliers so fights are fair at any gear level; `skill` scales dodge / skill use / retarget speed. Bots freeze during the 3 s countdown.
- Rating: Elo vs average opponent rating (K≈30·(0.7+0.08·size)), bots' ratings/W-L update too; AFK (no movement/attacks) gets no rating gain and 20% rewards.
- Hooks: game.js (enterZone arena pvp branch, tick, playerDied(att), spectator camera, ghost alpha), world.js buildInstance (PVP.layout), ui.js arenabox HUD, combat.js passes `att` to playerDied, bots.js (pvp goals/no rest, no throttling, onEnter guard).
- Calibration, re-measured after the final buff (auto-battle player lv40, 1v1, n=3 per class/tier, 18 per tier): player wins Rookie 18/18, Skilled 15/18, Elite 10/18, Legend 5/18 (Legend earlier measured ~1/18, so noise is large). Swordsman is the weakest class vs Skilled+ (1/3 at Skilled). Tuned ONLY against the auto-battle AI, not human players.
- Known limits: ally bots' play is simple (rush nearest foe, dodge, skills), no team roles/focus-fire, no per-map hazards, no spectator for the full match when eliminated (follows an ally), 10v10 only tested lightly.
- Next: **System 6 — Guild** (create/join/roster/ranking/war; stubs `guild.js`, `lang_guild.js`); guild war can reuse `SB.PVP.start`.


## System 6 — Player guilds (DONE, simulated: every other member is a BOT)
- `js/guild.js` + `js/lang_guild.js` (`SB.Guilds`; key `H` (G is "unlock target") or the menu button; also a button inside the Adventurers' Guild Hall NPC panel, which stays the old bounty/perk hall - EN "Guild Hall", TH "สมาคม"; player guilds are "Guild"/"กิลด์").
- 28 bot guilds generated deterministically (names EN/TH, unique tags, code-drawn shield emblems: 12 symbols x 10 colours), ~340 of the 500 bots are members and show `[TAG]` on nameplates / roster / PvP results. Saved in localStorage `sb_guilds`; offline catch-up (<=3 days).
- Simulation: guild EXP from online members, bots join/leave, bot guilds fight each other (war points), ranking.
- Player: find (search/open filter/paging) and join, or create (Lv 8, 3,000 gold, name 3-16, tag 2-4, emblem). Home (level/EXP bar, perks, motto, min level, open/closed, donate 20 gold = 1 EXP, news feed), Members (rank, promote/demote/kick/make master for master/officers), Chat (bots talk + reply), War, Ranking (war points / level / power).
- Perks (via `SB.calcStats` wrapper): per guild level +0.5% EXP, +0.5% gold, +0.3% drop, +0.25% damage (max Lv 20; member cap 20+2*Lv up to 60).
- Guild war: officers/master pick an enemy guild (closest power first), team size 2..10, skill tier, mode; runs as a PvP match (`PVP.start(cfg,true)` with `cfg.war`), allies = your guild's strongest BOT members, enemies = theirs; result moves war points / guild EXP (5 wars per day per character). Not ranked in the PvP rating.
- Honest limits: one guild per character; no real applications/invites (join is instant if you meet the level); guild chat is template-based; a deleted character stays as a ghost member; war does not use member availability (offline members still fight); master-less guilds are auto-fixed only when the player leaves.


## System 7 — World Events (roadmap A1) DONE
- `js/events.js` + `js/lang_events.js`; hooks added in `game.js`: `SB.tickHooks` (called each `update`) and `SB.worldDraw` (drawn after loot). Wraps `Combat.killEnemy` and `Game.enterZone` (leaving the zone cancels the event). Saved in `c.wev` (done/fail/3-star/marks/history/timers) — old saves get it lazily.
- Kinds: Monster Surge (3 waves), Village Under Attack (4 waves, village HP drains while raiders live; flag drawn on the map), Dimensional Rift (stationary Rift Crystal `ev_rift`, spawns monsters every 6-8 s, swirl drawn), Warlord Ambush (elite x2 mods, HP x2.2, +3 levels, 4 escorts), Town Invasion (3 waves at the town; BOTs help). Field maps: first event after ~50-100 s, then every 4-7 min (timer counts only while in a field map); town invasion every 9-15 min.
- Rewards: gold, XP, Event Marks (stars 1-3 from time left / village HP), gear on >=2 stars, mats on 3 stars. Marks exchange in the panel: Cache (30, gear rar>=4) / Relic (80, unique roll).
- UI: left HUD bar under the player frame (objective, progress, timer, direction + distance), panel `wevents` (key **V** / menu button, stats, history, exchange), BOT chatter lines in the log. Test buttons appear in the panel only when the GM module exists.
- Tested: all 5 kinds start/finish/reward, timer-driven start, town invasion with BOT helpers, no console errors; smoke/t7b/c2/bots/guild/pvp suites clean.
- Honest limits: event enemies use the zone's own monsters (no unique event monsters except the Rift Crystal, drawn with the legacy golem shape); balance of event rewards not measured over long play; waves ignore terrain pathing quality (monsters just chase); village is a marker, not a target enemies attack.


## System 8 — Bots v2 (roadmap R1) DONE
- `js/bots2.js` + `js/lang_bots2.js`, loaded after `bots_world.js`; additive overrides of `Bots.activity / where / zoneOnline / population`, `Bots.postChat / chatLine / detailHtml`; new API `Bots.routine(rec,t)`, `Bots.traits(rec)`, `Bots.goalText`, `Bots.react(kind, ctx)`.
- Routines: per 25-minute slot, activity weighted by time of day (morning social, daytime grind, evening boss/dungeon/PvP, night grind) x personality main activity (x2.4). Location follows the activity: grind = a field map that fits the bot's level (209/209 checked), social = town, PvP = arena, dungeon = dungeon. Each bot has a goal text (farming X in zone / levelling / hunting boss / ladder rating ...) and the detail row shows the goal, speaking style and the next 6 slots.
- Guild ties: ~28% of slots a guild shares one activity/zone ("guild activity" flag), so guildmates cluster; guild lines mention the real guild tag/name.
- Presence uses the routine: `zoneOnline` counts bots whose routine puts them in that map; town shows more bots when more are in town.
- Chat v2: 11 topic families (~90 EN+TH lines) with placeholders (zone/boss/item/guild/level/rating/names), time-of-day greetings, newbie vs veteran talk, congratulations to bots that levelled, rants/jokes, per-bot style (5 tones x 7 quirks, talk rate), anti-repeat memory (70 lines) and a per-bot cooldown. 120-line sample = 119 unique, 0 unresolved placeholders. Old templates are still used for 30% (lfg/trade/brag).
- Event reactions: world events (A1) now trigger BOT lines (rift/raid/surge/ambush/invasion start, win/fail) a few seconds later.
- Honest limits: chat is still template-based (just much larger); routine zone is deterministic per slot, not a simulated path; bots in the field are still spawned by the old presence manager (picked by level band + online), the routine only changes how many appear per map; no bot-to-bot conversations (replies) yet.


## System 9 — Endless Dungeon (roadmap A2) DONE
Audit first: an **Endless Tower already existed** (`dungeons.js` mode `tower`: floors ever stronger, boss every 5th floor, boon shrine every 5 floors, best-floor record, milestone chests). So A2 was done as an extension, not a second dungeon.
- `js/tower2.js` + `js/lang_tower2.js` (loaded after dungeons.js; wraps `Dungeons.H.tower.spawn/hud/reward`, the tower NPC panel and the result panel).
- **Floor traits** from floor 3 (one random per fight floor): Swarm (+50% foes, -20% HP), Brutal (+25% HP, +35% dmg), Swift (+30% speed), Elite squad (+3 elites), Glass (-45% HP, +40% dmg), Hoard (+10% gold, +15% marks per hoard floor). Toast + HUD line + tracker line.
- **Tower Marks** (`c.tw2.marks`): (floors x (1+0.5*diff) + 5 per boss floor) x hoard bonus x1.2 on a win; shown on the result panel; exchange in the tower NPC panel: Tower Cache (50, gear rarity >=5) and Tower Relic (120, unique roll).
- **Hall of fame** in the tower panel: you vs all 500 BOTs. BOT floors are SIMULATED (derived from level, gear, dungeon count, +-7 hash jitter) - they are not real attempts.
- Tested: traits appear on floors 3+ (swift, squad, brutal ... seen), marks 16-20 for 8 floors, shop spends marks and adds the item, all 7 dungeon modes still start/finish (elem/rift blocked by level gates at Lv70 as designed), no console errors; regression suites green.
- Honest limits: trait balance not measured with real play; hoard/marks rates unvalidated; the hall's BOT floors cap near 80 and are not tied to real tower difficulty; the "every 10 floors" boon rule in the roadmap is already stricter in the game (shrine every 5).


## System 10 — Boss rework (roadmap R6) DONE
- **Boss uniques** (`js/boss_uniques.js`, loaded after items3.js, which now exports `SB.ItemGen`): the 5 old bosses with empty drop lists + the 10 new bosses each drop **two four-piece class sets** (30 sets, 120 uniques, `bset_<boss>_<a|b>_<w|h|c|p>`), 2/3/4-piece bonuses in the boss's element + a sin bonus on 4 pieces, weapon/chest carry the boss element effect, icons drawn by code in the boss's own colour. `SB.bossUnique` makes 70% of the drops fit the player's class (when the boss has a set for it). Codex boss tab lists the sets and their class. Titan/Archon keep their original sets.
- **Break** (`js/boss_mech.js`): draining a boss's poise bar (it was a no-op before) opens a 2.2 s Break: +25% damage taken (hook existed in combat.js, never used), boss moves at 60% speed, stars over its head, 12 s lockout. **Berserk warning** at 5 min (the +50% damage already existed in game.js, but silently).
- Bug fixed: `wb_ignarok` name was a plain string (no Thai).
- Balance (tier-2 random gear, auto-battle bots, swordsman/mage/archer): Nightmare 42/51 wins with Break vs 37/51 before (Break makes bosses a bit easier, +~10 points; accepted). NOTE: an intermediate sweep that looked like 148/153 was run at gear TIER 3/4 by mistake, not comparable.
- Audited but unchanged: telegraphs (fill-progress + hatch + end flash) already read clearly; per-boss new mechanics beyond Break were not added. Six special mats (whet, blessed, goldleaf...) still have no recipe use -> system 12.

## System 11 — Pet & Companion (roadmap B4) DONE
- `js/pets.js`, `js/lang_pets.js`; key **P** + menu button; save field `c.pet`.
- 13 pets in 5 roles (attacker / healer / guardian / support / collector), 5 common + 5 rare + 3 legendary, all drawn by code (3 forms each: size, glow, orbiting sparks and crown grow with evolution; icons rendered from the same painter).
- 2 pets follow you at a time (both fight, both give an always-on aura via a wrapper on `SB.calcStats`); each has one auto-cast skill (bite, dive, hex bolt, bloom heal, dew heal+cleanse, shell barrier, stomp stun, mana light, echo sight crit buff, treasure dig, phoenix rekindle, shadow pounce x3, dragon breath). Damage goes through the player's own stats (`Combat.hit(player, ..., {pet:1})`).
- Levels to 30 (kills, benched pets get 25%), evolution at pet Lv10 and Lv20 (shards + gold). Eggs: drop from bosses (more from world bosses), elites, rarely normal mobs; sold in town (1.2k / 15k / 120k gold); they hatch after 40/90/180 kill-points (boss 15, elite 3); duplicates become pet shards.
- Tested: all 13 skills fire in a field with 6 foes; heal/barrier/buff/gold effects confirmed; hatch, evolve, shop, panel render (TH); no console errors; regression suites green.
- Honest limits: pet balance unmeasured against real players; BOTs have no pets; pets do not appear in PvP/arena; skill power is a guess.

## System 22 — Visual fidelity (user request) layer 1
- `js/shade.js`: sprite frames baked through `bakeDir` get rim light (top-left), occlusion (bottom-right), vertical fall-off and grain; tiles/walls/doors/objects/buildings get grain + mottling + speckle (floors keep tiling) and rim/occlusion (objects); screen-space layer adds zone colour grade, world-locked grain overlay and a warm light pool around the player. `Shade.on=false` (or `window.__noshade`) turns it off for A/B.
- Honest limit: this is shading on top of the existing 16px-grid pixel art, not higher resolution. Real extra detail needs per-asset redraws (planned next, tilesets first).


## System 12 — Workshop / crafting (roadmap R7) DONE
- `js/workshop.js` + `js/lang_workshop.js`; key **O** + menu button; panel works anywhere.
- **Forge gear**: pick a slot (9 weapon types, 5 armour slots, accessory) and pay tier materials (ore / rune / pelt / dust / relic of your level's tier) + gold -> a rare (Lv+2) piece in that slot; optional Gold Leaf guarantees Epic+.
- **Brew & charms**: Whetstone -> Sharpening Oil (+12% dmg, 15 min); Gold Leaf -> Gilded Charm (+30% gold, +12% drops, 20 min); Blessed Stone -> Ward Scroll (stackable to 5; consumed by a failed +7..+10 upgrade so it does not lose a level; hooked into `acts.doup` in ui.js).
- **Tune item**: Socket Punch adds a socket (to the same max as the gem cutter); Rune Ink polishes one affix (+2..8%, max 3 times per affix); Void Thread x3 + relics x3 -> guaranteed unique roll (Voidweave).
- **Rebase**: raises an old piece to Lv+2 (uniques re-roll their numbers at the new ilvl, normal gear scales affixes by (new+20)/(old+20)); upgrades, sockets, gems stay. Cost tier ore + runes + gold. Answers the roadmap's "options that do not make old items worthless".
- Tested: all actions, ward protected 3 of 3 failed +8 upgrades, rebase of Titan blade 54 -> 220 attack at iLv 62, panel renders (TH); no console errors.
- Honest limits: costs and buff strengths are untuned guesses; drop-rate / upgrade-value audit from R7 was not done (no real-play data).


## System 13 — Awakening (roadmap B1) DONE
- `js/awakening2.js` + `js/lang_awakening.js`; skill key **Z**; state `c.awk2 {path, trial, cd}`. The old NPC awakening (Fury/Swift/Bulwark, Lv30 + Wrath Titan) is kept and stacks.
- 6 classes x 3 paths = **18 awakenings** (names per class; path A Might / B Guardian / C Tempo). Stats scale with level (x(1+lv/250)). **Trial**: from the Awakening NPC press Begin trial -> a trial dungeon run vs Wrath Titan (A) / Slumbering Wyrm (B) / Siren of Lust (C); winning the boss grants the path. Changing path costs 5000g and a new trial.
- **Awakening skill** (45 s cooldown, not usable in town/PvP): A = big burst around you (5+Lv/40 x damage, radius 70, in the class element); B = 35% HP barrier + DEF/MDEF +60 for 8 s + stunning shockwave; C = 10 s of +35% aspd, +20% CDR, +15% move, 50% MP back. HUD pill above the hotbar shows the cooldown.
- **Appearance**: world-drawn aura pool, rising motes and additive wings in the path colour (flares when the skill fires). The character sprite itself is not redrawn.
- Tested for all 6 classes: trial -> path granted, stats change, skill fires (A damage 11-16k, B barrier 277 + buff, C buff); no console errors; smoke/t7b/c2/pets green.
- Honest limits: only 3 skill kernels (A/B/C) re-skinned per class, not 18 unique skills; no unique sprite/costume; stat/skill balance unmeasured.


## System 14 — Seven Sin Story (roadmap L1) DONE
- `js/story.js`; key **U** + menu button; state `c.story`. 7 parallel chapters (Wrath, Pride, Lust, Envy, Gluttony, Greed, Sloth), each: hand-written prologue -> kill task (30-40 monsters) -> a Mercy/Power choice with its own outcome text and "world echo" text -> trial dungeon vs that sin's boss -> epilogue. Level gate = boss level - 2.
- Choices have permanent effects: Mercy = +50 max HP, +4 DEF; Power = +1.5% damage, +0.5% crit (per choice). Finishing a chapter pays gold/XP/an item (+ Blessed Stone for Mercy, Whetstone for Power); your own sin gives x1.5 and a unique roll. All 7 done -> one of **3 endings** (Redemption if Mercy >= 5, Dominion if Power >= 5, else the Quiet Ledger) with a title and a permanent stat reward.
- Tested: all 7 chapters start -> kill -> choose -> boss -> done, ending computed, stats applied, panel renders (TH), real trial dungeon spawns the Archon; no console errors; regression green.
- Honest limits: story is text panels, not cutscenes/voiced scenes; "world echoes" are text only (the maps do not change - that is L2 World Progression); no sin-specific NPC dialogue in town yet; shop/price effects of choices are NOT implemented.

## System 15 — Endgame after Lv250 (roadmap L3) DONE
- `js/endgame.js`, key Y, `c.eg={rk,best,marks,spent,clears,mythic,ach,bestT}`. Needs Lv 250.
- Paragon Skills: 10 nodes x 5 ranks; points = paragon level + 1 per 2 Abyss tiers cleared; respec 50,000 g.
- Abyss Ladder: 30 tiers, sin bosses rotate; boss level = 240+3·tier (min), HP x(1+0.22(t-1)), ATK x(1+0.05(t-1)). Needs small `game.js` hook (`G.run.abyss` in makeBoss/buildRoom). Clear tier N to unlock N+1; first clear: Marks, gold, Mythic cache every 3rd tier; replays 8% Mythic.
- Abyss Marks shop (Mythic cache, Void Thread, Blessed Stone, Rune Ink, Paragon Tome), 13 endgame achievements (award Marks), simulated BOT ranking (BOT rows estimated from level/gear).
- Also: HUD menu button row now wraps (max-width) because there are too many buttons.
- Tested (`b6/g15.js`): points/buy/respec, enter tier 1, boss lv 243 / 1.07M HP, clear → best/marks/ach, Mythic (rar 6, iLv 255), shop, ranking; screenshots OK; smoke/t7b/c2/b5/e1 errs none.
- Honest limits: tier difficulty NOT balanced against real play (no sweep run); ranking is simulated; Mythic is rarity 6 gear with the normal affix generator (no special Mythic effects yet).

## HUD menu fold (user request) DONE
- `js/hudmenu.js`: all menu buttons fold into one ☰ toggle (bottom-right, remembered in localStorage `sinbound_menu_open`, default closed; picking a panel folds it again; red dot on the toggle when a hidden button has a notification dot). Hotkeys unaffected; other modules' buttons stay direct children of #menubtns so new ones work automatically. Test `b6/h1.js`: closed 1/17 visible, open 16/17 (1 = admin GM button hidden), panel opens, hotkey works while closed; smoke/t7b clean.
