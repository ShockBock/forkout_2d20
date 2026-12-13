/**
 * Game Settings lists a package's menu buttons first and its settings after,
 * each in registration order. This lists the system's tab by theme instead:
 * each section (under its heading) in the order given; anything unlisted
 * follows as Foundry lists it.
 */
export const SETTINGS_SECTIONS = [
	{ title: "language", keys: ["language"] },
	{ title: "time", keys: ["dateTime", "clockPaused", "nightDarkening", "nightDarkness"] },
	{
		title: "conditions",
		keys: ["syncConditionsWithWorldClock", "maxConditionCheckTimeJump", "conditionsSkipMissingPlayers"],
	},
	{ title: "ap", keys: ["gmMomentumShowToPlayers", "maxAppShowToPlayers"] },
	{
		title: "combat",
		keys: [
			"useVariableInitiative", "automaticAmmunitionCalculation",
			"applyWearAndTearToWeaponDamage", "combatSoundVolume",
		],
	},
	{
		title: "carry",
		keys: [
			"carryUnit", "carryBase", "carryBaseRobot", "baseSettlementStorage",
			"deleteExhaustedConsumables",
		],
	},
	{ title: "manual", keys: ["disableAutoXpTarget", "disableAutoDerivedStats", "disableAutoXpReward"] },
	{ title: "content", keys: ["scavenging", "sources", "moduleArtConfiguration"] },
	{ title: "controlPanel", keys: ["pipBoyLightColor", "pipBoyLightOpacity"] },
	{ title: "floatSpeech", keys: ["floatSpeechFontSize", "floatSpeechHeight", "floatSpeechDuration"] },
	{ title: "debug", keys: ["debugEnabled"] },
];
const SECTION_KEYS = SETTINGS_SECTIONS.flatMap(s => s.keys);

export function orderSystemSettings() {
	const SettingsConfig = foundry.applications.settings.SettingsConfig;
	const prepare = SettingsConfig.prototype._prepareCategoryData;
	SettingsConfig.prototype._prepareCategoryData = function(...args) {
		const categories = prepare.apply(this, args);
		const system = categories.system;
		if (!system) {
			return categories;
		}
		const keyOf = e => (e.menu ? e.key : e.field?.name)?.replace(`${SYSTEM_ID}.`, "");
		const rank = e => {
			const j = SECTION_KEYS.indexOf(keyOf(e));
			return j < 0 ? SECTION_KEYS.length : j;
		};
		// stable sort: unlisted entries keep Foundry's order
		system.entries = system.entries
			.map((e, i) => [e, i])
			.sort(([a, i], [b, j]) => (rank(a) - rank(b)) || (i - j))
			.map(([e]) => e);
		return categories;
	};
}

/** Section headings above the first entry of each SETTINGS_SECTIONS group. */
export function addSettingsSections(app, element) {
	for (const { title, keys } of SETTINGS_SECTIONS) {
		const id = `${SYSTEM_ID}.${keys[0]}`;
		const input = element.querySelector(`[name="${id}"], [data-key="${id}"]`);
		const group = input?.closest(".form-group");
		if (!group || group.previousElementSibling?.classList.contains("fallout-settings-section")) {
			continue;
		}
		const heading = document.createElement("h3");
		heading.className = "fallout-settings-section";
		heading.textContent = game.i18n.localize(`FALLOUT.SETTINGS.Section.${title}`);
		group.before(heading);
	}
}
