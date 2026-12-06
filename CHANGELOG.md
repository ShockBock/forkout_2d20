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
