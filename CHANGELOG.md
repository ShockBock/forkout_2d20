# v12.13.0 (17 December 2026)

#### Enhancements
- Injury rules on hover: a character or robot sheet's injury boxes, a body part on an NPC or creature's ABILITIES tab, and the Hit Location on an attack card (for everyone) show that injury's effect, titled in Gothic.
- Scavenging is player-facing: the searching character's player rolls, re-rolls and takes the loot. The Take loot window is a classic riveted plate: no complications, minutes or clock box. Halve the time (2 AP) buzzes when the party has under 2 AP. Time taken follows the location's Scale, and the clock always advances by it (halved if ticked).
- Scavenging: the GM settles complications from a new Complications button on the roll's card; a hazard set off rolls its damage, and ongoing hazards roll on Take loot.
- Scavenging: re-rolls of one search share it, so only one of its cards can take the loot.
- Scavenging results card: found items in larger type, one bullet each; the time taken fills the card's width. The Take loot window drops the Party AP left line (the control panel shows it).
- New 2d20 roll panel artwork: the Attribute counter has two drums and goes up to 20.

#### Fixes
- A robot's sixth body part is labelled Thruster (was Main Body) in the Body Type labels.
- Classic dialogs showed the Vault-Tec logo twice.
- Attack cards with a weapon: the injury hover sits on the Hit Location line (it had landed on the Qualities block).

# v12.12.0 (13 December 2026)

#### Enhancements
- Translations: French, Spanish, German, Italian, Czech, Polish, Ukrainian, Chinese (Simplified), Japanese and Russian (machine-made). A Language setting at the top of Game Settings > Forkout 2d20 picks one for this browser and reloads; it follows Foundry's own Language setting.
- The last hard-coded English is localized: setting names and hints, the Date and Time window, the "Game clock paused" banner, sheet tooltips and placeholders, the scavenging category headers, and ammo and mod warnings. Weekday and month names follow the language.
- Game Settings > Forkout 2d20: every setting sits under a heading (Language, Time and Daylight, Hunger, Thirst and Sleep, Action Points, Combat, Carrying and Storage, Automation, Content, Control Panel, Float Speech, Debug), and names and hints are shorter (e.g. Pause Game Clock, Players Can Set Max AP, Combat Sound Volume).
- Classic sheet tab keys shrink their label to fit on one line.
- Dates follow the language's own order and grammar (e.g. "8 июля 2162 г.", "2162年7月8日").
- README: What Forkout adds is split into headed sections.
- Character and robot Abilities tab: Trait, then Perks, in one list across the whole screen.
- New gun damage panel artwork; its labels, + and - keys and ROLL are now lettered at run time.
- Weapons without a Fire Rate (melee, unarmed and the like) get their own damage panel: Damage and Extra Dice counters.
- Plain combat dice (the D6 Roller macro, adding dice to a roll) get a panel too: a NUMBER OF DICE tape, a two-drum counter and a Vault Boy.
- Control panel: when the GM selects a token, its name heads the favorite weapons screen.
- The D6 Roller's window is titled "CD Roll" (was "DC Roll").
- New D6 Roller artwork.
- Dice panel lettering and Vault Boy in the control panel's brighter yellow.
- New classic sheet backdrop; the tab keys are now drawn at run time, bevelled like the control panel's macro keys. The open tab's key sits pressed into the housing.
- Square portrait screen; portraits fill it, trimmed from the top.
- Settlement sheet:
	* New Missions tab: the GM writes, ticks off (struck through) and deletes the settlement's missions there.
	* Status and Stockpile tabs in one column; the stockpile's storage sum on one line.
- Character and robot Data tab: Missions (every settlement's missions, read-only, one folding block per settlement headed like the Gear lists, updated on every open sheet) above the Character bio. The two headings are in Michroma.
- Weapons, Ammo and each Apparel type fold away when their header is clicked, like the Gear lists.
- Data tabs, every sheet (vehicles included): no encumbrance bar; the bio's edit button shows at its top right only while the pointer is over it, and no longer covers the editing toolbar.
- Chat: Re-roll and Add turn plaque yellow under the pointer; Roll Damage turns deep red.
- Control panel macro keys spring back twice as fast.
- Vehicle and scavenging location sheets: the name is titled like an item's.
- Vehicle sheet: Abilities and Cargo in one column; Scale, Cover, Impact and Passengers line up, with white combat dice icons beside their values.
- Vehicles and scavenging locations get classic green-screen sheets too. Their info screen shows the game day, date and time in large type.
- Settlement sheet: the game date and time head the info screen.
- NPC Gear tab in one column.
- Creature sheet: Butchery and Salvage are one tab, titled SALVAGE for robot body types and BUTCHERY for the rest.
	* ADD works (it made a plain consumable that landed on the wrong list); items can also be dropped onto the tab.
	* Each item has its own test: attribute and skill dropdowns and a difficulty box (default END + Survival, or INT + Science for robots, at the creature's old butchery/salvage difficulty).
	* The dice beside an item posts a check card to chat for the selected character (or the player's own): Butchery or Scavenging and the item (Gothic), the character on a light blue plaque, and the test (Michroma). The roll's result card has the same title, item and test. Everyone can read it; the character's owners and the GM get a Roll skill button, which opens the 2d20 roll as often as needed.
	* The tab's key changes between BUTCHERY and SALVAGE as soon as the body type changes.
- Vehicle sheet: Vehicle Qualities under a Michroma heading with a rule above, the ones the vehicle has lit; every list folds; the Data tab has Missions and a Vehicle bio, like the character sheet.
- Scavenging location sheet: Found Items lists fold, and ADD makes any item by hand.
- Classic sheets keep the artwork's shape when resized from the corner, smoothly, like the control panel.
- Every list on the classic sheets folds from its header (settlement and creature lists too).
- Butchery and scavenging chat cards: the title, item and character's name are sized to fill the card.
- Settlement sheet:
	* Characters and robots can be dropped on the sheet as settlers. Robots (and robot-bodied NPCs) don't add to food, water or beds needed.
	* A job's dropdown is as wide as the job's name; the job icons sit centred over their counts.
	* A settler renamed (or given a job, moved or deleted) from its own sheet shows at once on open settlement sheets.
- Scavenging location sheet: NOTES is now DATA, without a heading. DETAILS is now ROLL TABLES, with Search only (in Michroma); Clear Results moves to the bottom of FOUND ITEMS, which lists one folding section per loot category (from the table each item was rolled on, or by item type for ones added by hand).
- Scavenging: Ammunition table rows (plain text such as "10mm (8 + 4CD)") become the matching ammo item, with its rolled quantity; earlier finds no longer have their quantities re-rolled by a new search. The result card lists finds in Foundry's own font. Category, Scale, Degree and Level move to the small screen, under the game date, in larger type; the Caps and Pre-War Money rolls are gone from the classic sheet.
- Scavenging loot categories: Junk draws from a table like the others (no longer its own 2d20 roll), Other is now Random, and Weapons splits into Weapons (Ranged), Weapons (Melee) and Weapons (Exp./Thrown), each with its own table, minimum and maximum. FOUND ITEMS lists the same categories (weapons added by hand go by weapon type, items marked as junk under Junk) and no longer shows Materials.
- Scavenging searches (core rules p. 196): Search on a location's Details posts a check card (PER + Survival, difficulty from Degree, time from Scale). The roll's card has Take loot for the GM: on a success, the minimum rolls plus extra rolls bought with party AP (1 AP each, up to each category's maximum; 2 AP halves the time); on a failure, nothing. Either way it can advance the game clock.
- Scavenging location sheet: the AP Spend column is gone (extra rolls are bought on Take loot, from party AP). Scavenge Location is gone (Search replaces it). Searches post a card listing what was found (items, caps, and plain-text table results such as ammunition) in place of the old "has been scavenged" message.
- Search complications (core rules p. 196): Take loot offers a choice for each complication rolled: fewer supplies (the location is marked SEARCHED OUT and Search refuses until the GM clicks the notice), took longer (+half the time each), inhabitants interrupt, hazard triggered, item locked away. The choices are listed on the result card.
- Scavenging location HAZARDS ETC. tab (core rules pp. 197-199). Inhabitants (GM only) fold away at the top, above obstacles and hazards, under a line giving the location's scale, its inhabitant capacity and how many are present. Obstacles (lock, terminal, collapse, other) have an attribute, skill and difficulty; their dice posts a check card (ten minutes per difficulty), and Search refuses until every obstacle is ticked Done. Each obstacle and hazard takes two lines. Hazards have CD damage, a damage type and a timing (per minute, per 10 minutes or occasional); their burst icon rolls the damage, and a trap (a disarm skill picked) gets a Disarm check (AGI + skill, difficulty 2). On Take loot, ongoing hazards roll their damage for the time spent, and a complication or a failed search can set off a named occasional hazard.
- Scavenging location inhabitants, GM only (core rules pp. 197-198): NPCs and creatures dropped on the HAZARDS ETC. tab, each with a count and a Lead tick; present against the usual number for the scale (halved for Big, doubled for Little); and a warning on levels outside the location's range (leaders up to two above, the rest up to two below).
- Scavenging small screen: a search summary under the date (PER + Survival, difficulty and time).
- Fixed: "Yes" buttons (Clear Results, chem doses, macros) showed FALLOUT.UI.Yes.
- Scavenging tables come only from the world's Rollable Tables (the sidebar), on the sheets and in Scavenging Settings; the scavenging compendium choice is gone.
- New 2d20 roll panel artwork; its labels, + and - keys, dice numbers and ROLL are lettered at run time in the sheet keys' yellow.
- Character and robot small screen: Level, Luck, Current XP and Next XP in one column, larger.
- Butchery and scavenging chat cards: a line too long for the card shrinks to fit.

#### Bug fixes
- Settlement jobs: "Unassigned" was misspelled.
- Classic sheets: a folding list header could stop folding after the sheet had redrawn an even number of times.
- The last of the old blue-and-yellow look is gone: buttons on the scavenging location sheet and in other windows, list dividers, combat dice badges, and open dropdown lists (now green on the classic sheets, cream elsewhere).

---

# v12.11.0 (6 December 2026)

#### Enhancements
- Scenes darken at night by the game clock, smoothly over dawn and dusk (moved from Foundout, now for every scene). Interior/Underground and darkness-locked scenes are left alone. Settings under Game Settings > Day and Night; Foundout's old values carry over.

#### Chores
- Smaller download: art sources, unused images and the unused compiled bundle are no longer shipped; the dial font carries only its digits.
- Removed leftovers: the unfinished Origin item type, the old AP tracker window (its AP rules live on as `fallout.PartyAP`; `fallout.APTrackerV2` still works), unused templates and tooltip code.
- English only: the German, Spanish, French, Polish and Portuguese translations (upstream's, never updated for Forkout) are removed.
- Upstream's Crowdin, contributing and code of conduct files removed; README and release notes are Forkout's own.
- One styling system: upstream's SCSS is gone; plain CSS in `system/styles/`, one file per feature.
- Hooks live with the features they serve; `SYSTEM_ID` replaces the literal system id.
- The actor document is split by job: derived data, item use, survival.
- The "(original)" actor sheets are retired; the classic green-screen sheets are the only ones.
- Editor workspace files (`.vscode/`) and a stray icon-editor session file are no longer in the repository.
- Every window runs on Foundry's ApplicationV2 (sheets, dialogs and small apps), ahead of the old window classes' removal. Looks and behavior are unchanged.

#### Fixes
- The scavenging-location count loop can no longer run forever and freeze the page.

---

# v12.10.0 (5 December 2026)

#### Enhancements
- Every scene's Global Illumination follows the game clock: on by day (06:00 to 19:30), off at night.
- Interior/Underground toggle for the viewed scene, in the Date and Time window and Game Settings: no Global Illumination, even by day.

---

# v12.9.1 (5 December 2026)

#### Enhancements
- When the GM selects an NPC or creature, the control panel's green screen lists all its attacks, as on its Abilities tab.

---

# v12.9.0 (5 December 2026)

#### Enhancements
- A control panel replaces Foundry's macro bar and the AP windows: favorite weapons, Pip-Boy light, ten macro keys with pages, and Player and Overseer AP counters.
- The Pip-Boy light reaches Close (bright) and Medium (dim) range; its color and opacity are under Game Settings > Control Panel.
- The panel can be resized and slides aside for the chat input.
- CD damage dice show in balanced rows of up to six; chat titles are centered.

---

# v12.8.0 (4 December 2026)

#### Enhancements
- Fallout 2 combat sounds (start, turn, round, end), with an Interface volume slider under Game Settings > Sound.
- Actor and token names follow each other: sheet, prototype token, linked tokens, and unlinked tokens with their own actors.
- Description and effect editors fill the window on every item sheet and the vehicle and scavenging-location notes.

---

# v12.7.0 (2 December 2026)

#### Enhancements
- Attack cards: full-width Re-roll plus a red-tinted Roll Damage button that opens the weapon's damage dialog.
- Damage cards: Re-roll and Add stacked, with the Vault Boy die icon.
- New grey chat d6 faces.

#### Chores
- System data models for every actor and item type replace the deprecated template.json (no data changes).

---

# v12.6.0 (29 November 2026)

#### Enhancements
- Classic windows for item sheets and the other old blue windows: riveted metal plate, embossed Vault-Tec logo, white text, a plain black title strip.
- Item sheets: type icon beside a centred name in Gothic 821, tabs that click like the character sheets; the Effects tab is removed.
- Description editors fill the window; in-game links are white on translucent black; the NPC Skills list fills its screen.
- Journals: no coloured title plaques; names in Gothic 821.
- Combat dice spelled CD throughout ("14+7 CD"); Quantity Roll fields roll as combat dice.

#### Bugs
- Fixed the 5mm Round and Plasma Cartridge quantity formulas.

---

# v12.5.0 (28 November 2026)

#### Enhancements
- Pause screen: a looping "Game Paused" video instead of Foundry's bar.
- Float speech: in-character chat appears over the speaker's token, coloured by disposition; font size, height and duration under Game Settings > Float Speech.
- Pause In-game Time stops the game clock while the game runs, with "In-game time paused" shown at the top of the screen.
- New token, hit-location, chat-die and icon art; the D6 Roller and New Session macros get new icons.

---

# v12.4.0 (25 November 2026)

#### Enhancements
- Classic green-screen sheets for characters, robots, NPCs, creatures and settlements; the original sheets stay selectable.
- New character sheet artwork, reworked Status, Gear, Apparel and Weapons tabs.
- README: how to install Forkout 2d20 from its manifest URL.

---

# v12.3.0 (23 November 2026)

#### Enhancements
- Damage panel for weapons with a Fire Rate: two-drum damage counter, Fire Rate limited by ammunition, extra dice; only fire-rate shots spend ammo.
- Chat roll reports restyled: Michroma for results, Gothic 821 for titles, larger d20 results.
- New character sheet, gun panel and 2d20 roller artwork.

---

# v12.2.0 (22 November 2026)

#### Enhancements
- 2d20 roll dialog rebuilt on the control-panel artwork: rotary counters, lit Tag switch, d20 hexagons, Van Buren key clicks.
- White condition, item and macro icons; new chat and Dice So Nice dice faces.
- The sheet and dial fonts ship with the system.

---

# v12.1.0 (21 November 2026)

#### Enhancements
- Green-screen AP boxes.
- "Date and Time (GM)" macro in the Fallout Macros compendium.

---

# v12.0.0 (21 November 2026)

#### Enhancements
- First Forkout 2d20 release, forked from Fallout 2d20 11.17.1.
- Classic green-screen character sheet (default for characters and robots): two CRT screens, a button row with click sounds, Shift+wheel zoom and right-drag pan per screen, and the game date and time.
- Game clock: starts 28 June 2162, runs while the game is unpaused and outside combat; Date and Time window for the date, time, clock speed and weather.
- Hunger, Thirst and Sleep follow the clock (core rules pp. 190-192); hot and cold weather speed up Thirst and Hunger; a short sleep stops at Tired; time jumps of up to a week count.
- Updates come from this repository's releases.

---

# v11.17.1 and earlier

Fallout 2d20 by Muttley: see its [changelog](https://github.com/Muttley/foundryvtt-fallout/blob/main/CHANGELOG.md).
