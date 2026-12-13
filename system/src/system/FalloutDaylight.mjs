/**
 * Day and night, by the game clock.
 *
 * Daylight: Foundry's global illumination (each scene's environment.globalLight.enabled)
 * is on by day and off by night, and always off in a scene flagged interior/underground
 * (flags.fallout.interior). It is written when day turns to night or back, when a scene
 * is made or its interior flag changes, and once when the world loads. A change made by
 * hand in a scene's configuration lasts until the next of those.
 *
 * Darkness: the viewed and the active scene darken at night (world setting
 * "nightDarkness"), smoothly over dawn and dusk, while "nightDarkening" is on. Interior
 * scenes and scenes whose darkness is locked in their configuration are left alone.
 *
 * Only the active GM writes the scenes. Both moved here from the Foundout module
 * (fo2-maps), whose old darkness settings are carried over once.
 */
import { dateOf } from "./FalloutClock.mjs";

/** Hours of dawn and dusk: night until DAWN[0], day from DAWN[1] to DUSK[0], night after DUSK[1]. */
export const DAWN = [5, 7];
export const DUSK = [18, 21];

/** The sun is up from SUNRISE to SUNSET (hours; the middle of dawn and dusk). */
export const SUNRISE = 6;
export const SUNSET = 19.5;

export function registerDaylightSettings() {
	game.settings.register(SYSTEM_ID, "nightDarkening", {
		name: "FALLOUT.SETTINGS.nightDarkening.name",
		hint: "FALLOUT.SETTINGS.nightDarkening.hint",
		scope: "world",
		config: true,
		type: Boolean,
		default: true,
		onChange: () => syncDarkness(),
	});
	game.settings.register(SYSTEM_ID, "nightDarkness", {
		name: "FALLOUT.SETTINGS.nightDarkness.name",
		hint: "FALLOUT.SETTINGS.nightDarkness.hint",
		scope: "world",
		config: true,
		type: Number,
		range: { min: 0, max: 1, step: 0.05 },
		default: 0.7,
		onChange: () => syncDarkness(),
	});
}

const FLAG = "interior";

/** Whether the sun is up at a date (default: now). */
export function isDay(d = dateOf()) {
	const h = d.hour + (d.minute / 60);
	return (h >= SUNRISE) && (h < SUNSET);
}

export const isInterior = scene => !!scene?.getFlag(SYSTEM_ID, FLAG);

/** Mark a scene interior/underground (no global illumination) or not. */
export async function setInterior(scene, on) {
	if (!scene || !game.user.isGM || (isInterior(scene) === !!on)) {
		return;
	}
	await scene.setFlag(SYSTEM_ID, FLAG, !!on);
}

/** The one GM that writes the scenes (so two GMs don't both update them). */
const writer = () => game.user.isGM && (game.users.activeGM ?? game.user) === game.user;

let queue = Promise.resolve();

/** Set the global light of these scenes (default: all) for the current time. */
export function syncGlobalLight(scenes = game.scenes) {
	const list = [...scenes];
	queue = queue.then(() => writeGlobalLight(list))
		.catch(err => console.warn(`${SYSTEM_ID} | daylight`, err));
	return queue;
}

async function writeGlobalLight(scenes) {
	if (!writer()) {
		return;
	}
	const day = isDay();
	const updates = [];
	for (const scene of scenes) {
		const want = day && !isInterior(scene);
		if ((scene._source.environment?.globalLight?.enabled ?? false) !== want) {
			updates.push({ "_id": scene.id, "environment.globalLight.enabled": want });
		}
	}
	if (updates.length) {
		await Scene.updateDocuments(updates);
	}
}

/* ----------------------------------- darkness ----------------------------------- */

/**
 * Scene darkness (0 by day, up to nightDarkness at night) at an hour of the day,
 * with minutes as a fraction: smooth over dawn and dusk.
 */
export function darknessAt(h, night = game.settings.get(SYSTEM_ID, "nightDarkness")) {
	const ease = t => (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, t)))) / 2;
	if ((h >= DAWN[1]) && (h <= DUSK[0])) {
		return 0;
	}
	if ((h > DAWN[0]) && (h < DAWN[1])) {
		return night * (1 - ease((h - DAWN[0]) / (DAWN[1] - DAWN[0])));
	}
	if ((h > DUSK[0]) && (h < DUSK[1])) {
		return night * ease((h - DUSK[0]) / (DUSK[1] - DUSK[0]));
	}
	return night;
}

let darknessQueue = Promise.resolve();

/**
 * Set the darkness of the viewed and the active scene for the current time.
 * @param {number} [animate=0]  Milliseconds to fade over
 */
export function syncDarkness(animate = 0) {
	// one update at a time: each compares with the darkness the one before it wrote
	darknessQueue = darknessQueue.then(() => writeDarkness(animate))
		.catch(err => console.warn(`${SYSTEM_ID} | darkness`, err));
	return darknessQueue;
}

async function writeDarkness(animate) {
	if (!writer() || !game.settings.get(SYSTEM_ID, "nightDarkening")) {
		return;
	}
	const d = dateOf();
	const target = Math.round(darknessAt(d.hour + (d.minute / 60)) * 1000) / 1000;
	for (const scene of new Set([canvas?.scene, game.scenes.active].filter(s => s))) {
		if (isInterior(scene) || scene.environment.darknessLock) {
			continue;
		}
		if (Math.abs(scene.environment.darknessLevel - target) < 0.002) {
			continue;
		}
		await scene.update({ "environment.darknessLevel": target }, { animateDarkness: animate });
	}
}

/** Carry the Foundout module's old darkness settings over, once. */
async function adoptFoundoutSettings() {
	const stored = game.settings.storage.get("world");
	const mine = key => stored.getSetting(`${SYSTEM_ID}.${key}`);
	const theirs = key => stored.getSetting(`fo2-maps.${key}`);
	for (const [old, key] of [["dayNight", "nightDarkening"], ["nightDarkness", "nightDarkness"]]) {
		const from = theirs(old);
		if (from && !mine(key)) {
			await game.settings.set(SYSTEM_ID, key, JSON.parse(from.value));
		}
	}
}

/* -------------------------------- Game Settings -------------------------------- */

/**
 * An Interior/Underground checkbox for the viewed scene, under Pause Game Clock.
 * It has no name, so the settings form doesn't save it; it sets the scene flag itself.
 */
export function addInteriorToggle(app, element) {
	const scene = canvas?.scene;
	const after = element.querySelector(`[name="${SYSTEM_ID}.clockPaused"]`)?.closest(".form-group");
	if (!game.user.isGM || !scene || !after || element.querySelector(".fallout-interior-setting")) {
		return;
	}
	const group = document.createElement("div");
	group.className = "form-group fallout-interior-setting";
	group.innerHTML = `
		<label for="fallout-settings-interior">${game.i18n.localize("FALLOUT.Clock.Interior")}</label>
		<div class="form-fields"><input type="checkbox" id="fallout-settings-interior"></div>
		<p class="hint"></p>`;
	const box = group.querySelector("input");
	box.checked = isInterior(scene);
	group.querySelector(".hint").textContent = game.i18n.format("FALLOUT.Clock.InteriorHint", { scene: scene.name });
	box.addEventListener("change", () => setInterior(scene, box.checked));
	after.after(group);
}

/* ------------------------------------ hooks ------------------------------------ */

export function initDaylight() {
	let wasDay = null;
	Hooks.on("updateWorldTime", (time, dt) => {
		// a big jump (setting the date) fades quickly; small steps follow smoothly
		syncDarkness(Math.abs(dt) > 3600 ? 1000 : 400);
		const day = isDay();
		if (day !== wasDay) {
			wasDay = day;
			syncGlobalLight();
		}
	});
	Hooks.on("createScene", scene => syncGlobalLight([scene]));
	Hooks.on("updateScene", (scene, changes) => {
		if (foundry.utils.hasProperty(changes, `flags.${SYSTEM_ID}.${FLAG}`)) {
			syncGlobalLight([scene]);
			syncDarkness(0);
		}
	});
	Hooks.on("renderSettingsConfig", addInteriorToggle);
	Hooks.on("canvasReady", () => syncDarkness(0));
	Hooks.once("ready", async () => {
		wasDay = isDay();
		syncGlobalLight();
		if (writer()) {
			await adoptFoundoutSettings();
		}
		syncDarkness(0);
	});
}
