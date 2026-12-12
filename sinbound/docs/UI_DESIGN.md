# SINBOUND UI / HUD / UX design guide ("Gilded Obsidian")

Status: the shared skin (`js/skin.js`) and the forge altar window are implemented. Other systems follow the
specs below; items marked **(todo)** are specified but not yet redesigned.

## 1. What the research said (and how much weight it deserves)

Method: web searches only (result summaries, not full-page reads). Treat the findings as common conventions,
not authoritative studies. Gaps are listed honestly at the end.

| Topic | Convention found | Source |
|---|---|---|
| Refine / upgrade window | One central item box, materials near it, **success rate shown before committing**, cost shown **on the button**; some games show a bar that fills with failures (Lost Ark honing) | [Ragnarok Revival refine wiki](https://wiki.ragnarevival.com/crafting/npc_enhancement/updated_refinement_system), [Maxroll honing](https://maxroll.gg/lost-ark/resources/gear-honing-system), [MassivelyOP on enhance systems](https://massivelyop.com/2022/10/20/four-winds-lost-ark-and-the-refinement-of-mmo-item-enhance-systems/) |
| HUD layout | Keep the centre clear; globes + action bar + minimap at the edges (Diablo lineage); numbers on hover or always (PoE2); presets/scaling for accessibility | [Diablo 4 interface](https://www.gamepressure.com/diablo-iv/interface/z0109a5), [PoE2 UI guide](https://mobalytics.gg/poe-2/guides/user-interface), [Unity UI/UX basics](https://unity.com/blog/video-game-ui-ux-basics) |
| Inventory | Show value clearly; comparison pop-ups against the equipped item; grid that reinforces theme | [UI/UX in game design (Medium)](https://medium.com/@brdelfino.work/ux-and-ui-in-game-design-exploring-hud-inventory-and-menus-5d8c189deb65) |
| Skill tree | Selected node shows name, description, cost **and prerequisites**; entry / mid / capstone node roles; fewer meaningful choices beat a huge tree | [Talent-tree primer](https://code.tutsplus.com/lets-spec-into-talent-trees-a-primer-for-game-designers--gamedev-6691a), [Unity skill tree tutorial](https://www.wayline.io/blog/unity-skill-tree-scriptable-objects) |
| Guild window | Sortable roster with search + online filter, columns for level/rank/last seen/war status; WoW's redesign was criticised for losing sort and rank customisation | [Guild Wars 2 guild panel](https://wiki.guildwars2.com/wiki/Guild_panel), [FO2 guild window](https://blog.fantasyonline2.com/blog/devlog-77-pxguildwindow), [WoW guild UI complaints](https://blizzardwatch.com/2018/07/30/wow-guild-and-communities-tab-not-helpful-to-the-overall-community) |
| PvP lobby | Keep ranked and casual screens visually consistent; show per-mode queue population; rank/trophies + recent results on the entry screen | [Guild Wars 2 PvP panel](https://wiki.guildwars2.com/wiki/PvP_panel), [AoE forum threads on ranked UI](https://forums.ageofempires.com/t/the-same-matchmaking-ui-for-ranked-as-the-quickplay-system/108855) |
| World map / minimap | Minimaps show POIs, allies (blue) and enemies (red); fog of war reveals what you have not visited; zoom out to see how zones connect without dropdown navigation | [Game Developer: minimap placement](https://www.gamedeveloper.com/disciplines/-where-should-we-place-the-mini-map-), [MassivelyOP map ranking](https://massivelyop.com/2023/02/15/perfect-ten-ranking-10-mmorpg-map-designs-from-worst-to-best/) |

**Gaps (no usable sources found):** level-range / danger colouring on maps, Lineage/MapleStory guild windows,
Torchlight HUD. Those parts are my own design judgement, not researched facts.

The reference image supplied by the user (an item-upgrade window: ornate frame, title bar, a success-percent
plaque, an arched altar with a flame spirit and the item slot, an upgrade button with its cost, a cancel button)
was used for **structure only**. All art here is original and generated in code: a dark obsidian arch with
runes, our own "sin wisp" flame spirit, bronze/gold trim and a per-system accent colour.

## 2. Design language

* **Palette**: obsidian/umber panels (`#211a17 → #120d0b`), bronze trim, one accent colour per system (`--ac`).
* **Frame**: 2px black outline, accent hairline, corner brackets (mask-coloured by `--ac`), centred title plaque
  with diamond studs, round close gem top-right, footer bar with hint (left) and Close/Cancel (right).
* **Accent per system**: forge `#ff8a3a`, bag `#d2a95c`, hero `#e0bd6a`, arcane/skills `#a283ff`, quests `#8ec86b`,
  codex `#6fbfe0`, shop `#e6bd4a`, portal/dungeon `#4fd6c8`, map `#cfa96a`, guild `#d8a93e`, PvP `#e4493c`,
  gems `#53d8ff`, daily `#f4c24e`, menu `#9fb0c2`, death `#c03030`. Windows from other modules get an accent from
  their id (`guild*`, `pvp*|duel|war|arena`, `dun|rift|tower|raid|vault|trial`) or the default bronze.
* **Components**: primary button (accent gradient, cost line under the label), secondary button, tab pill
  (`.b.act` glows), slot (rarity-coloured border), chip (gold/material cost; turns red when unaffordable),
  ribbon heading (`h4`), inset panel (`.tipbox/.quest/.skill`), meter (thin bar under a plaque).
* **Rules**: windows never pause the game; windows sit above the hotbar (never covered by the HUD); toasts move to
  the right column while a window is open; looping animations use a phase offset so a re-render does not restart them.

## 3. Per-system spec

| System | Layout | Key UX rules | Status |
|---|---|---|---|
| **HUD** | HP/MP orbs flank a framed hotbar bottom-centre; portrait + XP top-left; minimap + quest tracker top-right; menu buttons bottom-right; boss crest top-centre | Centre stays clear; orb rims tinted (red / blue); minimap has an `Lv` tint toggle with legend; tooltips on hover | skinned |
| **Forge (upgrade)** | Title → tabs → success plaque with meter → arch altar (wisp + item) → item name → cost chips → big CTA with cost → gear strip → footer | Success % visible before committing; cost on the button; button disabled while channelling (0.7 s) so the result cannot be double-fired; result states: success (gold burst), fail (grey wisp, shake), downgrade; risk note from +7 | **done** |
| **Inventory / equipment** | Paper-doll left, grid centre, item detail right with comparison | Compare with equipped; lock/sell/salvage in the detail panel; rarity borders | skinned; layout rework **(todo)** |
| **Character** | Stats left (attributes + reset), secondary stats right in two columns | Group stats (offence / defence / utility) **(todo)**; paragon block when applicable | skinned |
| **Skills (K)** | Two trees side by side, hotbar assignment strip at the bottom | Selected node shows name, cost, prerequisites, level; respec price visible | skinned |
| **Quests / Codex** | List with state chips, detail pane | Claim button is the only primary action | skinned |
| **Shop / Smith tabs** | Tab strip; rows with icon, name, price chip, buy button | Row hover highlight, price red if unaffordable **(todo for row buttons)** | skinned |
| **Gems** | Socket diagram + gem strip | Accent cyan; combine preview | skinned |
| **World map (M)** | Parchment map left, info card + zone list right | Fog for unexplored; level-coloured markers; route shown, walk-only | done (separate module) |
| **Guild** (new) | Header banner (name, level, emblem) → tabs: Roster · Quests · Ranking · War · Chat | Roster sortable by name/level/rank/online with search + online filter; bots labelled `BOT` | spec for guild module |
| **PvP** (new) | Mode cards (1v1, 3v3, FFA, Hill, Ranked) → detail → queue/start; rating + recent results on the same screen | Ranked and casual look identical except the badge; show the rating change preview | spec for pvp module |
| **Dungeon NPCs** | One window per NPC with a mode card, difficulty selector, rewards preview | Show recommended level and last clear | spec for dungeon module |

## 4. How to build a new window in this style

Return `{ title, html }` from `UI.panels.<name>` as usual. The skin adds the frame, accent and footer
automatically. Use `h4`, `.tipbox`, `.shopitem`, `.b`, `.b.act`, `.slot` and the `.chip` pattern in
`js/skin.js`. For a custom accent add the panel id to `SYS` in `skin.js`.

## Book theme (round 2, `js/book.js`)
Reference: owner-supplied mockups (open parchment books on a leather/wood cover, winged brass title banner, red bookmark ribbon, pill tabs, coin counter top-left, round close top-right, dashed stitching).
- `data-theme=book` (parchment two pages): char, skills, quest, codex, vendor, gems, portals/dungeons, arena, mercenary broker. `data-cols=2` flows lists across both pages (vendor, quest, codex).
- `data-theme=chest` (dark leather): inventory, stash (leather bag panel over iron-bound chest), guild, blacksmith non-altar tabs, daily check-in (7 chest cards).
- Forge altar, world map, death and menu keep their own look. New windows only need `UI.panels.<name>`; pick the theme by adding the `sys` key in `skin.js` `SYS` and `BOOK` in `book.js`.
- Title / character creation is a 4-step wizard in `main.js` (classes come from `D.CLASSES`, so new classes appear automatically).
