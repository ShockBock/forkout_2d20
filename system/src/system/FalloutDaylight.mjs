/**
 * Daylight: Foundry's global illumination (each scene's environment.globalLight.enabled)
 * follows the game clock. It is on by day and off by night, and always off in a scene
 * flagged interior/underground (flags.fallout.interior).
 *
 * Only the active GM writes the scenes. They are written when day turns to night or back,
 * when a scene is made or its interior flag changes, and once when the world loads.
 * A change made by hand in a scene's configuration lasts until the next of those.
 *
 * The Foundout module (fo2-maps) leaves the global light of its scenes to this module
 * while fallout.daylight exists.
 */
import { dateOf } from "./FalloutClock.mjs";

/** The sun is up from SUNRISE to SUNSET (hours; the middle of Foundout's dawn and dusk). */
export const SUNRISE = 6;
export const SUNSET = 19.5;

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

/* -------------------------------- Game Settings -------------------------------- */

/**
 * An Interior/Underground checkbox for the viewed scene, under Pause In-game Time.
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
		<label for="fallout-settings-interior">Interior/Underground</label>
		<div class="form-fields"><input type="checkbox" id="fallout-settings-interior"></div>
		<p class="hint"></p>`;
	const box = group.querySelector("input");
	box.checked = isInterior(scene);
	group.querySelector(".hint").textContent = `${scene.name}: no global illumination, even by day.`;
	box.addEventListener("change", () => setInterior(scene, box.checked));
	after.after(group);
}

/* ------------------------------------ hooks ------------------------------------ */

export function initDaylight() {
	let wasDay = null;
	Hooks.on("updateWorldTime", () => {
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
		}
	});
	Hooks.on("renderSettingsConfig", addInteriorToggle);
	Hooks.once("ready", () => {
		wasDay = isDay();
		syncGlobalLight();
	});
}
