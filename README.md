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

- Classic green-screen sheets for characters, robots, NPCs, creatures and settlements, the only actor sheets:
	* Two green CRT screens on a Fallout-style backdrop, with a button row for the tabs (click sounds; blank buttons buzz).
	* Shift+wheel zooms a screen; right-drag pans it.
	* The character sheet shows the game date and time.
- Classic windows for item sheets and the other small windows: riveted metal plate, Vault-Tec logo, white text, a plain black title strip.
- A game clock: it starts on 28 June 2162 and runs while the game is unpaused and outside combat.
	* The Date and Time window (the "Date and Time (GM)" macro, or Game Settings > Forkout 2d20 > Set Date and Time) sets the date, time, clock speed and weather.
	* **Pause In-game Time** stops the clock while the game runs; "In-game time paused" shows at the top of the screen.
	* Hunger, Thirst and Sleep follow the clock (core rules pp. 190-192). Hot and cold weather speed up Thirst and Hunger.
- Daylight follows the game clock: every scene's Global Illumination (Foundry's scene lighting setting) is on from 06:00 to 19:30 and off at night, so at night characters see only as far as their sight range and the lights around them.
	* Tick **Interior/Underground** for a scene that gets no daylight: its Global Illumination stays off, day or night. The checkbox is for the scene you're viewing, in the Date and Time window (the "Date and Time" macro, or Game Settings > Forkout 2d20 > Set Date and Time) and under Pause In-game Time in Game Settings > Forkout 2d20.
	* Only the GM's game sets it: when day turns to night or back, when a scene is made or its Interior/Underground box changes, and when the world loads. A Global Illumination change made by hand in a scene's configuration lasts until the next of those.
	* This includes Foundout map scenes, which otherwise keep Global Illumination always on.
	* Scenes darken at night, smoothly over dawn (05:00 to 07:00) and dusk (18:00 to 21:00): the scene you're viewing and the active scene. **Darken Scenes at Night** and **Darkness at Night** (0 as bright as day, 1 pitch black) are under Game Settings > Forkout 2d20 > Day and Night. Lights you place still shine.
	* Interior/Underground scenes, and scenes whose darkness is locked in their configuration, keep the darkness you set.
	* Worlds that used Foundout's own day-and-night settings keep their values.
- Roll panels built on control-panel artwork:
	* 2d20 rolls: rotary counters for Attribute, Skill and Complication, a lit Tag switch, and d20 hexagons.
	* Damage for weapons with a Fire Rate: a two-drum damage counter, Fire Rate limited by the ammunition carried, and extra dice. Only fire-rate shots spend ammo.
- Chat roll reports restyled; attack cards have a Roll Damage button; combat dice are spelled CD throughout.
- A control panel along the bottom of the screen, in place of Foundry's macro bar and the old AP windows:
	* The green screen lists the favorite weapons of the token you control (or your own character's): click a weapon to make an attack roll, or its CD number to roll damage. The arrow keys beside it page through them, four at a time. When the GM selects an NPC or creature, the screen lists all its attacks, as on its ABILITIES tab, favorite or not.
	* The red key switches the token's Pip-Boy light on and off: a 60° beam, bright to the end of Close range and dim to the end of Medium. The zone width is the Foundout module's "Range zone width (hexes)" (a hex on a Foundout scene is 32 pixels; on other scenes one grid space); without Foundout a zone is 3 grid spaces. The light's color and opacity are under Game Settings > Forkout 2d20 > Control Panel. Opacity is Foundry's Color Intensity: how strongly the light tints what it falls on (default 100%); it doesn't change what any token can see. Lights already on follow a change of color, opacity or zone width. Switching off gives the token back its own light color, beam and intensity.
	* Ten macro keys show the current page of Foundry's macro bar. They work like Foundry's slots: click to run, right-click to edit, remove or delete, drag to move, drop a macro or document onto a key. The PAGE counter and its keys (or the mouse wheel over the counter) change page, 1 to 5; the number keys still run the macros as before.
	* PLAYER AP and OVERSEER AP counters with up and down keys. Only the GM changes Overseer AP. The gear on the PLAYER AP tape switches the counter to the party's maximum AP and back; it shows for the GM, and for players when "Players Can Setup Max AP" is on. Players see REDACTED instead of Overseer AP unless "Show Overseer AP To Players" is on.
	* The panel scales with Foundry's interface scale, and shrinks to fit when the window is narrow.
	* Hover over its top right corner for a resize handle: drag it to resize the panel, keeping its shape, with the bottom left corner staying put. Double-click the handle for the normal size. Each user's size is kept on their own computer.
	* When the chat input moves out beside the sidebar (the sidebar open on any tab but Chat) and would cover the panel, the panel slides left to make room, and slides back when the chat input returns to the sidebar.
- Combat sounds from Fallout 2, on every scene: one sound when combat starts, one each time a combatant's turn ends, another when the last turn of a round ends, and one when a started combat is deleted.
	* Each client plays them itself on Foundry's Interface channel, so every player's own Interface volume (in the Playlists sidebar) still applies. Nothing is broadcast.
	* The GM sets the overall level under Game Settings > Forkout 2d20 > Sound > Interface volume (default 80%; 0% turns them off). Moving the slider plays the turn sound once at the new level, for the GM who moved it.
- Float speech: in-character chat appears over the speaker's token, colored by disposition. Font size, height and duration are under Game Settings > Forkout 2d20 > Float Speech.
- A looping "Game Paused" video in place of Foundry's pause banner.
- Actor and token names follow each other: sheet, prototype token, linked tokens, and unlinked tokens with their own actors.
- New icons, dice faces, token art and fonts, shipped with the system.
- English only.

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
