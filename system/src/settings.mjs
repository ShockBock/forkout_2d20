import { FalloutModuleArtConfig } from "./apps/FalloutModuleArtConfig.mjs";
import { registerClockSettings } from "./system/FalloutClock.mjs";
import { registerDaylightSettings } from "./system/FalloutDaylight.mjs";
import { registerCombatSoundSettings } from "./system/FalloutCombatSounds.mjs";
import ControlPanel from "./apps/ControlPanel.mjs";

export default function registerSettings() {
	// Forkout's language in this browser: mirrors Foundry's own Language
	// setting, which it sets (and reloads) when changed here
	game.settings.register(SYSTEM_ID, "language", {
		name: "FALLOUT.SETTINGS.language.name",
		hint: "FALLOUT.SETTINGS.language.hint",
		scope: "client",
		config: true,
		type: String,
		choices: Object.fromEntries(
			[...game.system.languages].map(l => [l.lang, l.name])
		),
		default: "en",
		onChange: async value => {
			if (value !== game.settings.get("core", "language")) {
				await game.settings.set("core", "language", value);
				foundry.utils.debouncedReload();
			}
		},
	});

	// -------------------
	//  INTERNAL SETTINGS
	// -------------------
	//
	game.settings.register(SYSTEM_ID, "partyAP", {
		name: "Party AP",
		scope: "world",
		config: false,
		default: 0,
		type: Number,
	});

	game.settings.register(SYSTEM_ID, "gmAP", {
		name: "GM AP",
		scope: "world",
		config: false,
		default: 0,
		type: Number,
	});

	game.settings.register(SYSTEM_ID, "maxAP", {
		name: "Max AP",
		scope: "world",
		config: false,
		default: 6,
		type: Number,
	});

	// ====================
	//  SETTINGS SUB-MENUS
	// ====================

	// -----------------
	//  DYNAMIC ARTWORK
	// -----------------
	//
	registerClockSettings();
	registerDaylightSettings();
	game.settings.register(SYSTEM_ID, "weather", {
		name: "Weather",
		scope: "world",
		config: false,
		type: String,
		default: "normal",
		choices: { normal: "Normal", hot: "Hot", cold: "Cold" },
	});
	game.settings.registerMenu(SYSTEM_ID, "dateTime", {
		name: "FALLOUT.SETTINGS.dateTime.name",
		label: "FALLOUT.SETTINGS.dateTime.label",
		hint: "FALLOUT.SETTINGS.dateTime.hint",
		icon: "fa-solid fa-clock",
		type: fallout.apps.FalloutDateTime,
		restricted: true,
	});

	game.settings.registerMenu(SYSTEM_ID, "moduleArtConfiguration", {
		name: "FALLOUT.SETTINGS.moduleArtConfiguration.name",
		label: "FALLOUT.SETTINGS.moduleArtConfiguration.label",
		hint: "FALLOUT.SETTINGS.moduleArtConfiguration.hint",
		icon: "fa-solid fa-palette",
		type: FalloutModuleArtConfig,
		restricted: true,
	});

	game.settings.register(SYSTEM_ID, "moduleArtConfiguration", {
		name: "Module Art Configuration",
		scope: "world",
		config: false,
		type: Object,
		default: {
			fallout: {
				items: true,
			},
		},
	});

	// ---------------------
	//  SCAVENGING SETTINGS
	// ---------------------
	//
	game.settings.registerMenu(SYSTEM_ID, "scavenging", {
		name: "FALLOUT.SETTINGS.scavenging.name",
		hint: "FALLOUT.SETTINGS.scavenging.hint",
		label: "FALLOUT.SETTINGS.scavenging.label",
		icon: "fa-solid fa-magnifying-glass",
		type: fallout.apps.ScavengingTableSettings,
		restricted: true,
	});
	fallout.apps.ScavengingTableSettings.registerSetting();

	// ----------------
	//  SOURCE FILTERS
	// ----------------
	//
	game.settings.registerMenu(SYSTEM_ID, "sources", {
		name: "FALLOUT.SETTINGS.sources.name",
		hint: "FALLOUT.SETTINGS.sources.hint",
		label: "FALLOUT.SETTINGS.sources.label",
		icon: "fa-solid fa-book",
		type: fallout.apps.SourceFilterSettings,
		restricted: true,
	});
	fallout.apps.SourceFilterSettings.registerSetting();

	// -----------------
	//  PUBLIC SETTINGS
	// -----------------
	//
	game.settings.register(SYSTEM_ID, "gmMomentumShowToPlayers", {
		name: "FALLOUT.SETTINGS.gmMomentumShowToPlayers.name",
		hint: "FALLOUT.SETTINGS.gmMomentumShowToPlayers.hint",
		scope: "world",
		config: true,
		default: false,
		type: Boolean,
	});

	game.settings.register(SYSTEM_ID, "maxAppShowToPlayers", {
		name: "FALLOUT.SETTINGS.maxAppShowToPlayers.name",
		hint: "FALLOUT.SETTINGS.maxAppShowToPlayers.hint",
		scope: "world",
		config: true,
		default: false,
		type: Boolean,
	});

	game.settings.register(SYSTEM_ID, "automaticAmmunitionCalculation", {
		name: "FALLOUT.SETTINGS.automaticAmmunitionCalculation.name",
		hint: "FALLOUT.SETTINGS.automaticAmmunitionCalculation.hint",
		scope: "world",
		config: true,
		default: true,
		type: Boolean,
	});

	game.settings.register(SYSTEM_ID, "applyWearAndTearToWeaponDamage", {
		name: "FALLOUT.SETTINGS.applyWearAndTearToWeaponDamage.name",
		hint: "FALLOUT.SETTINGS.applyWearAndTearToWeaponDamage.hint",
		scope: "world",
		config: true,
		default: true,
		type: Boolean,
	});

	game.settings.register(SYSTEM_ID, "syncConditionsWithWorldClock", {
		name: "FALLOUT.SETTINGS.syncConditionsWithWorldClock.name",
		hint: "FALLOUT.SETTINGS.syncConditionsWithWorldClock.hint",
		scope: "world",
		config: true,
		default: true,
		type: Boolean,
	});

	game.settings.register(SYSTEM_ID, "maxConditionCheckTimeJump", {
		name: "FALLOUT.SETTINGS.maxConditionCheckTimeJump.name",
		hint: "FALLOUT.SETTINGS.maxConditionCheckTimeJump.hint",
		scope: "world",
		config: true,
		default: 168,
		type: Number,
	});

	game.settings.register(SYSTEM_ID, "conditionsSkipMissingPlayers", {
		name: "FALLOUT.SETTINGS.conditionsSkipMissingPlayers.name",
		hint: "FALLOUT.SETTINGS.conditionsSkipMissingPlayers.hint",
		scope: "world",
		config: true,
		default: true,
		type: Boolean,
	});

	registerCombatSoundSettings();
	ControlPanel.registerSettings();

	// Float speech: in-character chat over a token's head (FalloutChatBubbles)
	game.settings.register(SYSTEM_ID, "floatSpeechFontSize", {
		name: "FALLOUT.SETTINGS.floatSpeechFontSize.name",
		hint: "FALLOUT.SETTINGS.floatSpeechFontSize.hint",
		scope: "world",
		config: true,
		default: 16,
		type: Number,
		range: { min: 10, max: 40, step: 1 },
		onChange: () => applyFloatSpeechSettings(),
	});

	game.settings.register(SYSTEM_ID, "floatSpeechHeight", {
		name: "FALLOUT.SETTINGS.floatSpeechHeight.name",
		hint: "FALLOUT.SETTINGS.floatSpeechHeight.hint",
		scope: "world",
		config: true,
		default: 8,
		type: Number,
		range: { min: -50, max: 100, step: 1 },
	});

	game.settings.register(SYSTEM_ID, "floatSpeechDuration", {
		name: "FALLOUT.SETTINGS.floatSpeechDuration.name",
		hint: "FALLOUT.SETTINGS.floatSpeechDuration.hint",
		scope: "world",
		config: true,
		default: 5,
		type: Number,
		range: { min: 0, max: 10, step: 0.5 },
	});

	game.settings.register(SYSTEM_ID, "useVariableInitiative", {
		name: "FALLOUT.SETTINGS.useVariableInitiative.name",
		hint: "FALLOUT.SETTINGS.useVariableInitiative.hint",
		scope: "world",
		config: true,
		default: false,
		type: Boolean,
		requiresReload: true,
	});


	// -----------------------------------
	//  HOMEBREW / CUSTOMISATION SETTINGS
	// -----------------------------------
	//
	game.settings.register(SYSTEM_ID, "carryUnit", {
		name: "FALLOUT.SETTINGS.carryUnit.name",
		hint: "FALLOUT.SETTINGS.carryUnit.hint",
		scope: "world",
		config: true,
		default: "lbs",
		type: String,
		choices: {
			lbs: "FALLOUT.SETTINGS.carryUnit.lbs",
			kgs: "FALLOUT.SETTINGS.carryUnit.kgs",
		},
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "carryBase", {
		name: "FALLOUT.SETTINGS.carryBase.name",
		hint: "FALLOUT.SETTINGS.carryBase.hint",
		scope: "world",
		config: true,
		default: 150,
		type: Number,
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "carryBaseRobot", {
		name: "FALLOUT.SETTINGS.carryBaseRobot.name",
		hint: "FALLOUT.SETTINGS.carryBaseRobot.hint",
		scope: "world",
		config: true,
		default: 150,
		type: Number,
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "baseSettlementStorage", {
		name: "FALLOUT.SETTINGS.baseSettlementStorage.name",
		hint: "FALLOUT.SETTINGS.baseSettlementStorage.hint",
		scope: "world",
		config: true,
		default: 300,
		type: Number,
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "deleteExhaustedConsumables", {
		name: "FALLOUT.SETTINGS.deleteExhaustedConsumables.name",
		hint: "FALLOUT.SETTINGS.deleteExhaustedConsumables.hint",
		scope: "world",
		type: Boolean,
		config: true,
		default: false,
		requiresReload: false,
	});

	game.settings.register(SYSTEM_ID, "disableAutoXpTarget", {
		name: "FALLOUT.SETTINGS.disableAutoXpTarget.name",
		hint: "FALLOUT.SETTINGS.disableAutoXpTarget.hint",
		scope: "world",
		type: Boolean,
		config: true,
		default: false,
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "disableAutoDerivedStats", {
		name: "FALLOUT.SETTINGS.disableAutoDerivedStats.name",
		hint: "FALLOUT.SETTINGS.disableAutoDerivedStats.hint",
		scope: "world",
		type: Boolean,
		config: true,
		default: false,
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "disableAutoXpReward", {
		name: "FALLOUT.SETTINGS.disableAutoXpReward.name",
		hint: "FALLOUT.SETTINGS.disableAutoXpReward.hint",
		scope: "world",
		type: Boolean,
		config: true,
		default: false,
		requiresReload: true,
	});

	// ------------------
	// GENERAL SETTINGS
	// ------------------

	// TODO Implement sourceFilters fully once background items and character
	// creation are implemented
	//
	game.settings.register(SYSTEM_ID, "sourceFilters", {
		name: game.i18n.localize("FALLOUT.SETTINGS.sourceFilters.title"),
		hint: game.i18n.localize("FALLOUT.SETTINGS.sourceFilters.hint"),
		config: false,
		scope: "world",
		type: Array,
		requiresReload: true,
		default: [],
	});

	// ----------------
	//  DEBUG SETTINGS
	// ----------------
	//
	game.settings.register(SYSTEM_ID, "debugEnabled", {
		name: "FALLOUT.SETTINGS.debugEnabled.name",
		hint: "FALLOUT.SETTINGS.debugEnabled.hint",
		scope: "world",
		type: Boolean,
		config: true,
		default: false,
		requiresReload: true,
	});

	game.settings.register(SYSTEM_ID, "worldSchemaVersion", {
		name: "Schema Version",
		hint: "Records the current schema version for the Fallout RPG system data. (don't modify this unless you know what you are doing)",
		scope: "world",
		config: game.settings.get(SYSTEM_ID, "debugEnabled"),
		default: -1,
		type: Number,
	});

	game.settings.register(SYSTEM_ID, "systemVersion", {
		name: "System Version",
		hint: "Records the current Fallout RPG system version number (don't modify this unless you know what you are doing)",
		scope: "world",
		config: game.settings.get(SYSTEM_ID, "debugEnabled"),
		default: "",
		type: String,
	});

	game.settings.register(SYSTEM_ID, "migrateSystemCompendiums", {
		name: "Migrate System Compendiums",
		hint: "Perform data migration on the built in Fallout RPG system compendiums (don't modify this unless you know what you are doing)",
		scope: "world",
		type: Boolean,
		config: game.settings.get(SYSTEM_ID, "debugEnabled"),
		default: false,
		requiresReload: true,
	});
}

/** Push the float speech font size to the stylesheet. */
export function applyFloatSpeechSettings() {
	const size = game.settings.get(SYSTEM_ID, "floatSpeechFontSize");
	document.documentElement.style.setProperty("--float-speech-size", `${size}px`);
}
