# SINBOUND — Progress & Resume Notes

> Single source of truth for "where did we stop". Update this file at the end of every system and whenever a rate limit is about to hit.
> **Rule from the owner: work one system at a time; after each system finishes, publish the artifact and send screenshots for testing. Keep going without waiting for a command.**
> Artifact slug `0022aeab-fb47-4879-8557-d2fe27aa2468` (publish with `publish_files`, base_version = latest). Branch `claude/adoring-tesla-w6sn4s`.

Last updated: 2026-12-12 (system 3 items shipped for testing; next = system 4 monsters)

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
| 3 | Item overhaul >= 1,400, unique icons, random affixes/drops, monster drop info on map panel | SHIPPED for testing (see section below) |
| 4 | 300 themed monsters w/ animation, 10 new bosses (5 world + 5), per-level balance, finish level cap 250 | not started |
| 5 | Realistic bots (behaviour/gear/chat/life-cycle), then PvP 1v1..10v10 with many maps + strong bots | not started (bots.js half-written by a killed agent) |
| 6 | Guild system (create/join/roster/ranking/war) | not started (stubs guild.js / pvp.js) |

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
- [ ] Town/world bots (`bots.js` CLS list) still spawn only the original 3 classes -> redone in system 5.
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
- LEVELS agent work half-applied (level cap 250: wide level bands, exp curve, GM level setter) — finish in system 4.
- BOTS agent work half-applied (`js/bots.js`, `lang_bots.js`) — redo in system 5.
- Slumbering Wyrm trial still uses the crimson-palace dungeon theme (ice theme would fit).
- Keyboard nav for tutorial/auto popups; gamepad zoom; sparse swamp/marsh/volcano3 maps.
- Honesty notes to repeat to the user: monsters/icons are procedural compositions, not hand-drawn art; third-party concept images could not be fetched.

## How to resume after a rate limit
1. `git status` / `git log -3`, read this file, find the first unchecked item of the first not-DONE system.
2. Run smoke (`lead/smoke.js`, `lead/t7b.js` in the scratchpad if it still exists; otherwise a Playwright load of `index.html` with no console errors).
3. Continue, commit, push `git push -q origin claude/adoring-tesla-w6sn4s`, publish artifact, send screenshots, update this file.
