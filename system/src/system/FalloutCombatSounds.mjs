/**
 * Fallout 2's combat interface sounds. Every client plays them itself on its
 * Interface channel (nothing is sent to other clients), so each player's own
 * Interface volume still applies on top of the world setting.
 */
const { AudioHelper } = foundry.audio;

const SOUNDS = "systems/fallout/assets/sounds/combat";
const CUES = {
	combatStart: `${SOUNDS}/icibcxx1.ogg`,
	combatEnd: `${SOUNDS}/iciboxx1.ogg`,
	combatTurn: `${SOUNDS}/icombat1.ogg`,
	combatRound: `${SOUNDS}/icombat2.ogg`,
};

const SETTING = "combatSoundVolume";

/** A 0-1 slider value as a gain (Foundry's own volume curve). */
const gain = v => AudioHelper.inputToVolume(Math.max(0, Math.min(1, Number(v) || 0)));

export function playCombatCue(name) {
	const volume = game.settings.get(SYSTEM_ID, SETTING);
	if (!(volume > 0) || !CUES[name]) {
		return;
	}
	AudioHelper.play({ src: CUES[name], volume: gain(volume), channel: "interface" }, false);
}

const pct = v => `${Math.round(Number(v) * 100)}%`;

/**
 * A range input stored as 0-1 and labelled in percent. Foundry renders it to
 * HTML text, so only attributes survive; the label follows the slider through
 * the renderSettingsConfig hook below.
 */
function percentSlider(field, config) {
	const value = config.value ?? field.initial;
	const wrap = document.createElement("div");
	wrap.className = "form-fields";
	const input = document.createElement("input");
	for (const [k, v] of Object.entries({
		type: "range", name: config.name, min: 0, max: 1, step: 0.01, value,
	})) {
		input.setAttribute(k, String(v));
	}
	const label = document.createElement("span");
	label.className = "range-value";
	label.textContent = pct(value);
	wrap.append(input, label);
	return wrap;
}

export function registerCombatSoundSettings() {
	const fields = foundry.data.fields;
	game.settings.register(SYSTEM_ID, SETTING, {
		name: "FALLOUT.SETTINGS.combatSoundVolume.name",
		hint: "FALLOUT.SETTINGS.combatSoundVolume.hint",
		scope: "world",
		config: true,
		type: new fields.NumberField({ required: true, min: 0, max: 1, step: 0.01, initial: 0.8 }),
		default: 0.8,
		input: percentSlider,
		// the GM who moved the slider hears the new level once
		onChange: (value, options, userId) => {
			if (userId === game.user.id) {
				playCombatCue("combatTurn");
			}
		},
	});
}

export function registerCombatSoundHooks() {
	Hooks.on("renderSettingsConfig", (app, element) => {
		const input = element.querySelector(`input[name="${SYSTEM_ID}.${SETTING}"]`);
		const label = input?.nextElementSibling;
		input?.addEventListener("input", () => {
			label.textContent = pct(input.value);
		});
	});

	// round 0 -> 1 is the start of combat; a higher round means the last turn of a round ended
	Hooks.on("combatTurnChange", (combat, prior, current) => {
		const before = prior?.round ?? 0;
		const now = current?.round ?? 0;
		if (before === 0 && now > 0) {
			playCombatCue("combatStart");
		}
		else if (now > before) {
			playCombatCue("combatRound");
		}
		else {
			playCombatCue("combatTurn");
		}
	});
	Hooks.on("deleteCombat", combat => {
		if (combat.started) {
			playCombatCue("combatEnd");
		}
	});
}
