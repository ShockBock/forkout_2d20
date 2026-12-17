![Latest Release](https://img.shields.io/github/v/release/ShockBock/forkout_2d20)
![Release Date](https://img.shields.io/github/release-date/ShockBock/forkout_2d20)
![Downloads](https://img.shields.io/github/downloads/ShockBock/forkout_2d20/total)

# Forkout 2d20

Forkout 2d20 is a fork of Muttley's [Fallout: The Roleplaying Game system for Foundry VTT](https://github.com/Muttley/foundryvtt-fallout), with a classic Fallout look. The rules, actor and item types, compendiums, roll commands and journal symbols are the original system's: see [its README](https://github.com/Muttley/foundryvtt-fallout#readme). This page covers only what Forkout adds or changes. [CHANGELOG.md](CHANGELOG.md) lists every change by release; the GM also sees it as Release Notes the first time a new version loads.

## Installing Forkout 2d20

To install it, open Foundry's **Game Systems** tab, click **Install System**, paste this manifest URL into the **Manifest URL** box at the bottom, and click **Install**:

```
https://github.com/ShockBock/forkout_2d20/releases/latest/download/system.json
```

The URL always points at the newest release, so Foundry offers updates as they come out.

Forkout uses the same system ID (`fallout`) as the original system, so the two can't be installed side by side: installing one replaces the other.

## What Forkout adds

### Sheets and windows

- Classic green-screen sheets for every actor type (characters, robots, NPCs, creatures, settlements, vehicles, scavenging locations), the only actor sheets:
	* Two green CRT screens on a Fallout-style backdrop, with a column of bevelled keys for the tabs (click sounds; blank keys buzz).
	* Shift+wheel zooms a screen; right-drag pans it.
	* Lists fold away when their header is clicked (gear, weapons, apparel, missions).
	* Resizing a sheet from its corner keeps the artwork's shape.
- Classic windows for item sheets and the other small windows: riveted metal plate, Vault-Tec logo, white text, a plain black title strip.
- Actor and token names follow each other: sheet, prototype token, linked tokens, and unlinked tokens with their own actors.

#### Characters and robots

- The sheet shows the game date and time.
- Data tab: **Missions** shows every settlement's missions, read-only, one folding block per settlement (hidden settlements too), and updates on every open sheet when the GM changes them. **Character bio** follows; its edit button shows at its top right while the pointer is over it.

#### Settlements

- The sheet shows the game date and time.
- Settlers: drop NPCs, characters or robots on the sheet. Robots (and robot-bodied NPCs) need no food, water or bed.
- A **Missions** tab, where the GM writes, ticks off (struck through) and deletes the settlement's missions.

#### Creatures

- One **Butchery** tab (**Salvage** for robot body types). Drop items on it or click ADD. Each item has its own test: pick the attribute and skill, type the difficulty.
- The dice beside an item posts a check card to chat for the selected character (the GM) or your own character (players). Everyone sees it; the character's owners and the GM can click **Roll skill** on it, as often as needed.

#### Vehicles

- The info screen shows the day, date and time large.
- Data has Missions and a Vehicle bio, as on character sheets; Vehicle Qualities the vehicle has are lit.

### Scavenging

Scavenging location sheets show the day, date and time large on their info screen, and draw their results from the world's Rollable Tables (the sidebar), not from compendiums.

#### Loot tables

- The loot categories are Ammunition, Armor, Beverages, Chems, Clothing, Food, Junk, Random, and Weapons (Ranged, Melee, and Exp./Thrown). ROLL TABLES sets each category's table and its minimum and maximum rolls.
- An Ammunition table row in plain text ("10mm (8 + 4CD)") becomes the matching ammo item with its quantity rolled; other plain-text rows are listed on the card for the GM to hand out.
- FOUND ITEMS lists the finds under one folding heading per category (items added by hand go by their type), with Clear Results at the bottom. ADD makes any item by hand.

#### Searching

- **Search** (ROLL TABLES tab) posts a check card for the selected character (GM) or the player's own: PER + Survival, difficulty by Degree (Untouched 0 to Heavily Searched 3), time by Scale (Tiny 1 minute, Small 10, Average 30, Large 2 hours). Roll skill opens the 2d20 roll.
- The searching character's player (or the GM) rolls, re-rolls, and settles the search once with **Take loot** on the roll's card (**Spend the time** on a failure). A success gives each category's minimum rolls, plus extra rolls bought with party AP (1 AP each, up to the category's maximum); **Halve the time** costs 2 AP and can't be ticked with less left. A failure finds nothing.
- The time taken is set by the Scale. Take loot moves the game clock on by it (halved if ticked), which also runs the party's Hunger, Thirst and Sleep. A GM must be logged in.
- The search posts a card listing what was found. Re-rolls of one search share it: once one card takes the loot, all of them show it taken.

#### Complications

The GM's **Complications** button on the roll's card (GM only) gives each complication rolled a choice, and posts a card naming them:

- **Fewer supplies** marks the location SEARCHED OUT on its small screen; Search refuses until the GM clicks that notice.
- **Took longer** moves the clock on by half the search's time each.
- **Inhabitants interrupt**, **Hazard triggered** and **Item locked away** are noted on the result card for the GM to play out.

#### Hazards, obstacles and inhabitants

The HAZARDS ETC. tab lists the location's inhabitants (GM only), obstacles and hazards, each folding away.

- **Inhabitants**: drop NPCs or creatures on the tab (dropping one again adds one to its count), and tick Lead for a leader. A line above them shows the location's scale, its capacity (the usual number for that scale: Small 1-3, Average 3-6, Large 5-10, none at Tiny; halved if the first with a size ability is Big, doubled if Little) and how many are present. The list flags any level outside the location's range: up to two below it, or up to two above for a leader.
- **Obstacles** (Lock: PER + Lockpick, Terminal: INT + Science, Collapse: PER + Survival, or Other) post their check from the dice and take ten minutes per point of difficulty. Tick Done once one is overcome: Search refuses until all are.
- **Hazards** deal their CD of the chosen damage type per minute, per 10 minutes, or occasionally; the burst rolls it. Choosing a Trap skill makes one a trap with a Disarm check (AGI + that skill, difficulty 2).
- On Take loot, ongoing hazards roll their damage for the time spent. In the Complications window, a Hazard complication or a failed search picks which occasional hazard goes off, and its damage is rolled.

### Game clock and daylight

#### Game clock

- It starts on 28 June 2162 and runs while the game is unpaused and outside combat.
- The Date and Time window (the "Date and Time (GM)" macro, or Game Settings > Forkout 2d20 > Time and Daylight > Set Date and Time) sets the date, time, clock speed and weather.
- **Pause Game Clock** stops the clock while the game runs; "Game clock paused" shows at the top of the screen.
- Hunger, Thirst and Sleep follow the clock (core rules pp. 190-192). Hot and cold weather speed up Thirst and Hunger.

#### Daylight

- Every scene's Global Illumination (Foundry's scene lighting setting) is on from 06:00 to 19:30 and off at night, so at night characters see only as far as their sight range and the lights around them. This includes Foundout map scenes, which otherwise keep Global Illumination always on.
- Scenes darken at night, smoothly over dawn (05:00 to 07:00) and dusk (18:00 to 21:00): the scene you're viewing and the active scene. **Darken Scenes at Night** and **Darkness at Night** (0 as bright as day, 1 pitch black) are under Game Settings > Forkout 2d20 > Time and Daylight. Lights you place still shine.
- Tick **Interior/Underground** for a scene that gets no daylight: its Global Illumination stays off, day or night, and it keeps the darkness you set (as do scenes whose darkness is locked in their configuration). The checkbox is for the scene you're viewing, in the Date and Time window and under Pause Game Clock in Game Settings > Forkout 2d20.
- Only the GM's game sets it: when day turns to night or back, when a scene is made or its Interior/Underground box changes, and when the world loads. A Global Illumination change made by hand in a scene's configuration lasts until the next of those.
- Worlds that used Foundout's own day-and-night settings keep their values.

### Rolls and combat

- Roll panels built on control-panel artwork:
	* 2d20 rolls: rotary counters for Attribute (two drums, up to 20), Skill and Complication, a lit Tag switch, and d20 hexagons.
	* Damage for weapons with a Fire Rate: a two-drum damage counter, Fire Rate limited by the ammunition carried, and extra dice. Only fire-rate shots spend ammo.
- Chat roll reports restyled; attack cards have a Roll Damage button; combat dice are spelled CD throughout.
- Injuries: hover an injury box on a character or robot sheet, a body part on an NPC or creature's ABILITIES tab, or an attack card's Hit Location to read what that injury does. A robot's arms, and a quadruped's or flying insect's limbs, take the matching arm or leg injury; the attack card lists each body type's where they differ.
- Combat sounds from Fallout 2, on every scene: one sound when combat starts, one each time a combatant's turn ends, another when the last turn of a round ends, and one when a started combat is deleted.
	* Each client plays them itself on Foundry's Interface channel, so every player's own Interface volume (in the Playlists sidebar) still applies. Nothing is broadcast.
	* The GM sets the overall level under Game Settings > Forkout 2d20 > Combat > Combat Sound Volume (default 80%; 0% turns them off). Moving the slider plays the turn sound once at the new level, for the GM who moved it.

### Control panel

A control panel along the bottom of the screen, in place of Foundry's macro bar and the old AP windows.

- **Weapons**: the green screen lists the favorite weapons of the token you control (or your own character's): click a weapon to make an attack roll, or its CD number to roll damage. The arrow keys beside it page through them, four at a time. When the GM selects an NPC or creature, the screen lists all its attacks, as on its ABILITIES tab, favorite or not.
- **Pip-Boy light**: the red key switches the token's light on and off: a 60° beam, bright to the end of Close range and dim to the end of Medium.
	* The zone width is the Foundout module's "Range zone width (hexes)" (a hex on a Foundout scene is 32 pixels; on other scenes one grid space); without Foundout a zone is 3 grid spaces.
	* The light's color and opacity are under Game Settings > Forkout 2d20 > Control Panel. Opacity is Foundry's Color Intensity: how strongly the light tints what it falls on (default 100%); it doesn't change what any token can see.
	* Lights already on follow a change of color, opacity or zone width. Switching off gives the token back its own light color, beam and intensity.
- **Macros**: ten keys show the current page of Foundry's macro bar. They work like Foundry's slots: click to run, right-click to edit, remove or delete, drag to move, drop a macro or document onto a key. The PAGE counter and its keys (or the mouse wheel over the counter) change page, 1 to 5; the number keys still run the macros as before.
- **Action Points**: PLAYER AP and OVERSEER AP counters with up and down keys. Only the GM changes Overseer AP. The gear on the PLAYER AP tape switches the counter to the party's maximum AP and back; it shows for the GM, and for players when "Players Can Set Max AP" is on. Players see REDACTED instead of Overseer AP unless "Show Overseer AP to Players" is on (both under Game Settings > Forkout 2d20 > Action Points).
- **Size**: the panel scales with Foundry's interface scale, and shrinks to fit when the window is narrow. Hover over its top right corner for a resize handle: drag it to resize the panel, keeping its shape, with the bottom left corner staying put. Double-click the handle for the normal size. Each user's size is kept on their own computer.
- When the chat input moves out beside the sidebar (the sidebar open on any tab but Chat) and would cover the panel, the panel slides left to make room, and slides back when the chat input returns to the sidebar.

### Look and feel

- Float speech: in-character chat appears over the speaker's token, colored by disposition. Font size, height and duration are under Game Settings > Forkout 2d20 > Float Speech.
- A looping "Game Paused" video in place of Foundry's pause banner.
- New icons, dice faces, token art and fonts, shipped with the system.

### Settings and languages

- Game Settings > Forkout 2d20 groups the system's settings under headings: Language, Time and Daylight, Hunger, Thirst and Sleep, Action Points, Combat, Carrying and Storage, Automation, Content, Control Panel, Float Speech and Debug.
- Forkout's own text is available in English, French, Spanish, German, Italian, Czech, Polish, Ukrainian, Chinese (Simplified), Japanese and Russian. **Language** at the top of Game Settings > Forkout 2d20 picks one for this browser and reloads; it is the same choice as Foundry's own Language setting.
	* The translations are machine-made; corrections from native speakers are welcome.
	* Foundry's own interface is translated only if a translation module for it is installed.
	* SPECIAL abbreviations, hit-location codes and book titles stay in English, as do item names and descriptions from the compendiums.
	* The classic fonts have no Cyrillic, Chinese or Japanese characters, and some lack Czech and Polish accents; the browser fills those in from a fallback font.

## License

This community contributed and maintained system for playing [Fallout: The Roleplaying Game][1] with the [Foundry VTT][2] virtual tabletop software has been produced with the explicit consent of [Modiphius Entertainment][3]. All copyright assets included in the system are used with the explicit consent of [Modiphius Entertainment][3]. The system developers hold no claims to these underlying copyrighted assets.

Foundry VTT: Limited License Agreement for module development.

## Thanks to

- Muttley and the contributors to the [original system](https://github.com/Muttley/foundryvtt-fallout).
- @e4g13 for the location die images.
- Icons from [Game-icons.net](https://game-icons.net/), including icons created by **Caro Asercion**, [Delapouite](https://delapouite.com/), [Lorc](https://lorcblog.blogspot.com/) and **Skoll**.

[1]: https://www.modiphius.net/pages/fallout-the-roleplaying-game
[2]: https://foundryvtt.com
[3]: https://www.modiphius.net
