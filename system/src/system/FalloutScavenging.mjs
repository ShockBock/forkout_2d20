import { postYieldCheck } from "./FalloutYield.mjs";
import { hazardName, hazardsOf, obstaclesOf, ongoingDice, rollHazardDamage } from "./FalloutHazards.mjs";

/**
 * Scavenging searches (core rules pp. 195-196).
 *
 * Search on a scavenging location's sheet posts a check card, like butchery:
 * the location, the searching character, PER + Survival against the
 * location's degree, and the time its scale takes. Its Roll skill opens the
 * 2d20 roll; that roll's card carries the search, and its Take loot button
 * (GM only) settles it: on a success the minimum rolls on each category's
 * table plus any bought with the party's AP (1 AP a roll, up to the
 * category's maximum; 2 AP halves the time), on a failure nothing. Either
 * way the game clock moves on by the time taken.
 */

/**
 * What a complication on a search can mean (core rules p. 196); the GM
 * picks one for each. "locked" only applies when something was found.
 */
const COMPLICATIONS = ["fewer", "longer", "interrupt", "hazard", "locked"];

const SEARCH_ATTRIBUTE = "per";
const SEARCH_SKILL = "Survival";

/** "1 minute", "30 minutes", "2 hours", "1 h 30 min" */
export function formatMinutes(minutes) {
	minutes = Math.max(0, Math.round(minutes));
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	if (!h) {
		return game.i18n.format(m === 1 ? "FALLOUT.UI.Minute" : "FALLOUT.UI.Minutes", { n: m });
	}
	if (!m) {
		return game.i18n.format(h === 1 ? "FALLOUT.UI.Hour" : "FALLOUT.UI.Hours", { n: h });
	}
	return game.i18n.format("FALLOUT.UI.HoursMinutes", { h, m });
}

/** The search's difficulty and minutes for a location. */
export function searchOf(location) {
	const { degree, scale } = location.system;
	return {
		locationUuid: location.uuid,
		difficulty: CONFIG.FALLOUT.SEARCHED_DEGREE_DIFFICULTY[degree] ?? 0,
		minutes: CONFIG.FALLOUT.LOCATION_SEARCH_MINUTES[scale] ?? 30,
	};
}

/** Post the search check card for a location (not once it's searched out). */
export async function postSearchCheck(location) {
	if (location.getFlag(SYSTEM_ID, "searchedOut")) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.UI.SearchedOutWarn"));
	}
	// core rules p. 198: no searching until its obstacles are overcome
	if (obstaclesOf(location).some(o => !o.overcome)) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.UI.ObstaclesFirst"));
	}
	const search = searchOf(location);
	return postYieldCheck(
		location,
		{ attribute: SEARCH_ATTRIBUTE, skill: SEARCH_SKILL, difficulty: search.difficulty },
		false,
		{
			kind: game.i18n.localize("FALLOUT.UI.Search"),
			note: formatMinutes(search.minutes),
			search,
		}
	);
}

/**
 * Post what a search (or the GM's Roll loot) found at a location: lines of
 * "item ×n", or "Nothing found." time: how long it took, if it was a search.
 */
export async function postSearchResult(location, lines = [], time = null, notes = []) {
	const kind = game.i18n.localize("FALLOUT.UI.YieldScavenging");
	const content = await foundry.applications.handlebars.renderTemplate(
		"systems/fallout/templates/chat/search-result.hbs",
		{
			kind,
			location: location.name,
			time,
			lines,
			notes,
			lens: { kind: Math.max(6, kind.length), item: Math.max(6, location.name.length) },
		}
	);
	return ChatMessage.create({
		speaker: ChatMessage.getSpeaker({ actor: location }),
		content,
	});
}

/**
 * "10mm (8 + 4CD)", ".45 rounds", "Mini nuke (1 + 1CD)": the name compared
 * loosely (case, hyphens, and words like "ammo", "round", "shells" ignored).
 */
function ammoKey(name) {
	return String(name)
		.replace(/\(.*$/, "")
		.toLowerCase()
		.replace(/-/g, " ")
		.split(/\s+/)
		.map(w => w.replace(/s$/, ""))
		.filter(w => w && !["ammo", "amm", "round", "shell", "cartridge"].includes(w))
		.join(" ");
}

let ammoIndex = null;

/**
 * The ammo item an Ammunition table row names: a world item, else one from
 * the compendiums. Exact (loose) name first, else the only one whose first
 * word matches ("2mm EC" -> 2mm Electromagnetic Cartridge).
 */
export async function findAmmoItem(label) {
	const key = ammoKey(label);
	if (!key) {
		return null;
	}
	if (!ammoIndex) {
		ammoIndex = [];
		for (const pack of game.packs.filter(p => p.documentName === "Item")) {
			const index = await pack.getIndex({ fields: ["type"] });
			for (const entry of index) {
				if (entry.type === "ammo") {
					ammoIndex.push({ name: entry.name, uuid: entry.uuid });
				}
			}
		}
	}
	const candidates = [
		...game.items.filter(i => i.type === "ammo").map(i => ({ name: i.name, uuid: i.uuid })),
		...ammoIndex,
	];
	let match = candidates.find(c => ammoKey(c.name) === key);
	if (!match) {
		const first = key.split(" ")[0];
		const byFirst = candidates.filter(c => ammoKey(c.name).split(" ")[0] === first);
		const names = new Set(byFirst.map(c => c.name));
		match = names.size === 1 ? byFirst[0] : null;
	}
	return match ? fromUuid(match.uuid) : null;
}

/** Successes and complications of a roll message. */
function rollResult(message) {
	const dice = message.flags?.falloutroll?.dicesRolled ?? [];
	return {
		successes: dice.reduce((n, d) => n + (d.success ?? 0), 0),
		complications: dice.reduce((n, d) => n + (d.complication ?? 0), 0),
	};
}

/** The loot window's fields as an object (also while it's open). */
const readForm = root => new foundry.applications.ux.FormDataExtended(
	root.querySelector("form") ?? root
).object;

/** The complications the GM picked (blank choices left out). */
const complicationsOf = form => Object.entries(foundry.utils.flattenObject(form))
	.filter(([k, v]) => k.startsWith("complication.") && v)
	.map(([, v]) => v);

/**
 * Minutes the search took: the minutes given, plus half the original per
 * "took longer", then halved if 2 AP were spent on it (a success only).
 */
function searchMinutes(form, passed = true) {
	const base = Math.max(0, parseInt(form.minutes) || 0);
	const longer = complicationsOf(form).filter(c => c === "longer").length;
	let minutes = base + (longer * Math.round(base / 2));
	if (passed && form.halve) {
		minutes = Math.round(minutes / 2);
	}
	return minutes;
}

/** The GM's Take loot window: extra rolls, halved time, complications, clock. */
async function takeLoot(message) {
	const search = message.flags.falloutroll.search;
	const location = await fromUuid(search.locationUuid);
	if (!location) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.UI.SearchLocationGone"));
	}
	const { successes, complications } = rollResult(message);
	const passed = successes >= search.difficulty;
	const ap = game.settings.get(SYSTEM_ID, "partyAP");
	const hazards = hazardsOf(location);
	const occasional = hazards.filter(h => h.when === "occasional");
	const ongoing = hazards.filter(h => Number(h.when) > 0);
	const hazardLabel = h =>
		game.i18n.format("FALLOUT.UI.HazardChoice", { name: hazardName(h) });
	const categories = Object.keys(CONFIG.FALLOUT.SCAVENGING_ITEM_TYPES)
		.map(key => [key, location.system.item_types[key]])
		.filter(([, c]) => (c?.max ?? 0) > (c?.min ?? 0))
		.map(([key, c]) => ({
			key,
			label: game.i18n.localize(`FALLOUT.SCAVENGING_ITEM_TYPE.${key}`),
			min: c.min,
			room: c.max - c.min,
		}));

	const content = await foundry.applications.handlebars.renderTemplate(
		"systems/fallout/templates/dialogs/search-loot.hbs",
		{
			passed,
			successes,
			difficulty: search.difficulty,
			complications,
			ap,
			categories,
			minutes: search.minutes,
			// one choice per complication rolled
			complicationSlots: Array.from({ length: complications }, (_, i) => i),
			// "hazard" names each of the location's occasional hazards, if it has any
			complicationChoices: Object.fromEntries(COMPLICATIONS
				.filter(c => passed || c !== "locked")
				.flatMap(c => ((c === "hazard") && occasional.length
					? occasional.map(h => [`hazard:${h.id}`, hazardLabel(h)])
					: [[c, `FALLOUT.UI.Complication.${c}`]]))),
			// a failed search may set off an occasional hazard
			failHazards: Object.fromEntries(occasional.map(h => [h.id, hazardName(h)])),
			hasFailHazards: !passed && occasional.length > 0,
			ongoing: ongoing.map(hazardName).join(", "),
		}
	);

	const form = await foundry.applications.api.DialogV2.prompt({
		window: { title: location.name },
		classes: ["search-loot-dialog"],
		position: { width: 400 },
		content,
		ok: {
			label: game.i18n.localize(passed ? "FALLOUT.UI.TakeLoot" : "FALLOUT.UI.SpendTime"),
			callback: (event, button) =>
				new foundry.applications.ux.FormDataExtended(button.form).object,
		},
		rejectClose: false,
		render: (event, dialog) => {
			// AP left and the time taken follow the choices
			const root = dialog.element;
			const left = root.querySelector(".search-ap-left");
			const total = root.querySelector(".search-time-total");
			const update = () => {
				if (total) {
					total.textContent = formatMinutes(searchMinutes(readForm(root)));
				}
				let cost = 0;
				for (const input of root.querySelectorAll("input[name^=extra]")) {
					cost += Math.max(0, parseInt(input.value) || 0);
				}
				if (root.querySelector("input[name=halve]")?.checked) {
					cost += 2;
				}
				if (left) {
					left.textContent = ap - cost;
					left.classList.toggle("search-ap-short", cost > ap);
				}
			};
			root.addEventListener("input", update);
			root.addEventListener("change", update);
			update();
		},
	});
	if (!form) {
		return;
	}

	let cost = 0;
	const spend = {};
	if (passed) {
		for (const c of categories) {
			const n = Math.min(c.room, Math.max(0, parseInt(form[`extra.${c.key}`] ?? form.extra?.[c.key]) || 0));
			spend[c.key] = n;
			cost += n;
		}
		if (form.halve) {
			cost += 2;
		}
		if (cost > ap) {
			return ui.notifications.warn(game.i18n.format("FALLOUT.UI.SearchNotEnoughAP", { ap }));
		}
	}
	const minutes = searchMinutes(form, passed);
	const chosen = complicationsOf(form);
	const byId = id => hazards.find(h => h.id === id);
	const notes = chosen.map(c => (c.startsWith("hazard:")
		? game.i18n.format("FALLOUT.UI.HazardNote", { name: hazardName(byId(c.slice(7)) ?? {}) })
		: game.i18n.localize(`FALLOUT.UI.ComplicationNote.${c}`)));
	const setOff = chosen.filter(c => c.startsWith("hazard:")).map(c => byId(c.slice(7)));
	if (form.failHazard && byId(form.failHazard)) {
		setOff.push(byId(form.failHazard));
		notes.push(game.i18n.format("FALLOUT.UI.HazardNote", { name: hazardName(byId(form.failHazard)) }));
	}

	if (cost) {
		await fallout.PartyAP.adjustAP("partyAP", -cost);
	}
	if (passed) {
		await location.sheet._scavengeLocation({ spend, time: formatMinutes(minutes), notes });
	}
	else {
		await postSearchResult(location, [], formatMinutes(minutes), notes);
	}
	// hazard damage: ongoing ones for the time spent, then any set off
	if (form.ongoing) {
		for (const h of ongoing) {
			const dice = ongoingDice(h, minutes);
			if (dice) {
				await rollHazardDamage(location, h, dice);
			}
		}
	}
	for (const h of setOff.filter(Boolean)) {
		await rollHazardDamage(location, h);
	}
	if (form.advance && minutes) {
		await game.time.advance(minutes * 60);
	}
	if (chosen.includes("fewer")) {
		await location.setFlag(SYSTEM_ID, "searchedOut", true);
	}
	await message.setFlag(SYSTEM_ID, "searchTaken", true);
}

/** Chat hook: Take loot on a search roll's card, for the GM, once. */
export function activateSearchRoll(message, html) {
	const button = html.querySelector(".search-loot-button");
	if (!button) {
		return;
	}
	if (!game.user.isGM) {
		button.remove();
		return;
	}
	const { successes } = rollResult(message);
	const passed = successes >= message.flags.falloutroll.search.difficulty;
	if (message.getFlag(SYSTEM_ID, "searchTaken")) {
		button.disabled = true;
		button.textContent = game.i18n.localize(passed ? "FALLOUT.UI.LootTaken" : "FALLOUT.UI.TimeSpent");
		return;
	}
	if (!passed) {
		button.textContent = game.i18n.localize("FALLOUT.UI.SpendTime");
	}
	button.addEventListener("click", event => {
		event.preventDefault();
		takeLoot(message);
	});
}
