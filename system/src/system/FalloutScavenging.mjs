import { postYieldCheck } from "./FalloutYield.mjs";
import { hazardName, hazardsOf, obstaclesOf, ongoingDice, rollHazardDamage } from "./FalloutHazards.mjs";

/**
 * Scavenging searches (core rules pp. 195-196).
 *
 * Search on a scavenging location's sheet posts a check card, like butchery:
 * the location, the searching character, PER + Survival against the
 * location's degree, and the time its scale takes. Its Roll skill opens the
 * 2d20 roll; that roll's card carries the search. Its Take loot button (the
 * searcher's owners and the GM) settles it on the GM's game: on a success the
 * minimum rolls on each category's table plus any bought with the party's AP
 * (1 AP a roll, up to the category's maximum; 2 AP halves the time), on a
 * failure nothing. Either way the game clock moves on by the time taken.
 * Its Complications button (GM only) settles what complications mean.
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
		// one search: re-rolls carry it on, and only one of them can take the loot
		id: foundry.utils.randomID(),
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
export async function postSearchResult(
	location, lines = [], time = null, notes = [], notesOnly = false
) {
	const kind = game.i18n.localize(notesOnly ? "FALLOUT.TEMPLATES.Complications" : "FALLOUT.UI.YieldScavenging");
	const content = await foundry.applications.handlebars.renderTemplate(
		"systems/fallout/templates/chat/search-result.hbs",
		{
			kind,
			location: location.name,
			time,
			lines,
			notes,
			notesOnly,
			lens: {
				kind: Math.max(6, kind.length),
				item: Math.max(6, location.name.length),
				time: Math.max(6, String(time ?? "").length),
			},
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

/** The buzz of a key that won't go down (the classic sheets' blank key). */
const BUZZ = "systems/fallout/assets/sounds/classic/iisxxxx1.ogg";
const buzz = () => foundry.audio.AudioHelper.play(
	{ src: BUZZ, volume: 0.8, loop: false, channel: "interface" }, false
);

/** Whether a search (on any of its roll cards, re-rolls included) is taken. */
const searchTaken = message => {
	const id = message.flags.falloutroll.search.id;
	return message.getFlag(SYSTEM_ID, "searchTaken") || (!!id && game.messages.some(m =>
		(m.flags?.falloutroll?.search?.id === id) && m.getFlag(SYSTEM_ID, "searchTaken")));
};

/** The searching character of a search roll's card. */
const searcherOf = message => game.actors.get(message.speaker?.actor) ?? null;

/** Whether this user may take the loot: the GM, or an owner of the searcher. */
const mayTakeLoot = message => game.user.isGM || !!searcherOf(message)?.isOwner;

/** The categories a search can buy extra rolls in (max above min). */
function extraCategories(location) {
	return Object.keys(CONFIG.FALLOUT.SCAVENGING_ITEM_TYPES)
		.map(key => [key, location.system.item_types[key]])
		.filter(([, c]) => (c?.max ?? 0) > (c?.min ?? 0))
		.map(([key, c]) => ({
			key,
			label: game.i18n.localize(`FALLOUT.SCAVENGING_ITEM_TYPE.${key}`),
			min: c.min,
			room: c.max - c.min,
		}));
}

/** Minutes a search takes: the location's, halved for 2 AP on a success. */
const searchMinutes = (search, passed, halve) =>
	((passed && halve) ? Math.round(search.minutes / 2) : search.minutes);

/**
 * Take loot (the searcher's owners and the GM): extra rolls bought with party
 * AP, Halve the time for 2 AP, and the time taken, which the scale sets.
 * The GM's game carries it out (players can't change the location, the
 * party's AP or the clock).
 */
async function takeLoot(message) {
	const search = message.flags.falloutroll.search;
	const location = await fromUuid(search.locationUuid);
	if (!location) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.UI.SearchLocationGone"));
	}
	const { successes } = rollResult(message);
	const passed = successes >= search.difficulty;
	const ap = game.settings.get(SYSTEM_ID, "partyAP");
	const categories = passed ? extraCategories(location) : [];

	const content = await foundry.applications.handlebars.renderTemplate(
		"systems/fallout/templates/dialogs/search-loot.hbs",
		{ passed, successes, difficulty: search.difficulty, ap, categories }
	);

	const form = await foundry.applications.api.DialogV2.prompt({
		window: { title: location.name },
		classes: ["fallout", "search-loot-dialog"],
		position: { width: 420 },
		content,
		ok: {
			label: game.i18n.localize(passed ? "FALLOUT.UI.TakeLoot" : "FALLOUT.UI.SpendTime"),
			callback: (event, button) =>
				new foundry.applications.ux.FormDataExtended(button.form).object,
		},
		rejectClose: false,
		render: (event, dialog) => {
			// the time taken follows the choices
			const root = dialog.element;
			const total = root.querySelector(".search-time-total");
			const halve = root.querySelector("input[name=halve]");
			const extraCost = () => [...root.querySelectorAll("input[name^=extra]")]
				.reduce((n, input) => n + Math.max(0, parseInt(input.value) || 0), 0);
			const update = () => {
				total.textContent = formatMinutes(searchMinutes(search, passed, halve?.checked));
			};
			// Halve the time only with 2 AP to spare
			halve?.addEventListener("click", event => {
				if (halve.checked && (ap - extraCost() < 2)) {
					event.preventDefault();
					buzz();
				}
			});
			root.addEventListener("input", update);
			root.addEventListener("change", update);
			update();
		},
	});
	if (!form) {
		return;
	}

	const spend = {};
	let cost = 0;
	for (const c of categories) {
		const n = Math.min(c.room, Math.max(0, parseInt(form[`extra.${c.key}`] ?? form.extra?.[c.key]) || 0));
		spend[c.key] = n;
		cost += n;
	}
	const halve = passed && !!form.halve;
	cost += halve ? 2 : 0;
	if (cost > ap) {
		buzz();
		return ui.notifications.warn(game.i18n.format("FALLOUT.UI.SearchNotEnoughAP", { ap }));
	}
	return requestAsGM("searchTakeLoot", { messageId: message.id, spend, halve });
}

/**
 * Carry out a search (the GM's game): spend the AP, roll the loot (or post
 * that nothing was found), roll ongoing hazards for the time, move the clock.
 */
async function settleSearch(message, { spend = {}, halve = false } = {}) {
	if (!message || searchTaken(message)) {
		return;
	}
	const search = message.flags.falloutroll.search;
	const location = await fromUuid(search.locationUuid);
	if (!location) {
		return;
	}
	const { successes } = rollResult(message);
	const passed = successes >= search.difficulty;
	const ap = game.settings.get(SYSTEM_ID, "partyAP");
	let cost = 0;
	const rolls = {};
	if (passed) {
		for (const c of extraCategories(location)) {
			rolls[c.key] = Math.min(c.room, Math.max(0, parseInt(spend[c.key]) || 0));
			cost += rolls[c.key];
		}
	}
	halve = passed && halve;
	cost += halve ? 2 : 0;
	if (cost > ap) {
		return ui.notifications.warn(game.i18n.format("FALLOUT.UI.SearchNotEnoughAP", { ap }));
	}
	// marked first, so a second click can't take it twice
	await message.setFlag(SYSTEM_ID, "searchTaken", true);
	// the search's other roll cards (before a re-roll) show it taken too
	for (const m of game.messages.filter(m => m !== message
		&& search.id && m.flags?.falloutroll?.search?.id === search.id)) {
		await m.setFlag(SYSTEM_ID, "searchTaken", true);
	}
	const minutes = searchMinutes(search, passed, halve);
	await message.setFlag(SYSTEM_ID, "searchMinutes", minutes);
	if (cost) {
		await fallout.PartyAP.adjustAP("partyAP", -cost);
	}
	if (passed) {
		await location.sheet._scavengeLocation({ spend: rolls, time: formatMinutes(minutes) });
	}
	else {
		await postSearchResult(location, [], formatMinutes(minutes));
	}
	for (const h of hazardsOf(location).filter(h => Number(h.when) > 0)) {
		const dice = ongoingDice(h, minutes);
		if (dice) {
			await rollHazardDamage(location, h, dice);
		}
	}
	if (minutes) {
		await game.time.advance(minutes * 60);
	}
}

/** Whether a search roll leaves the GM something to decide. */
function hasComplications(message, location) {
	const { successes, complications } = rollResult(message);
	const passed = successes >= message.flags.falloutroll.search.difficulty;
	return complications > 0
		|| (!passed && hazardsOf(location).some(h => h.when === "occasional"));
}

/**
 * The GM's Complications window: what each complication rolled means, and on
 * a failed search which occasional hazard (if any) goes off. Posts the notes
 * and carries them out: fewer supplies marks the location searched out, took
 * longer moves the clock on by half the time each, hazards roll their damage.
 */
async function resolveComplications(message) {
	const search = message.flags.falloutroll.search;
	const location = await fromUuid(search.locationUuid);
	if (!location) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.UI.SearchLocationGone"));
	}
	const { successes, complications } = rollResult(message);
	const passed = successes >= search.difficulty;
	const hazards = hazardsOf(location);
	const occasional = hazards.filter(h => h.when === "occasional");
	const hazardLabel = h => game.i18n.format("FALLOUT.UI.HazardChoice", { name: hazardName(h) });

	const content = await foundry.applications.handlebars.renderTemplate(
		"systems/fallout/templates/dialogs/search-complications.hbs",
		{
			passed,
			successes,
			difficulty: search.difficulty,
			complications,
			complicationSlots: Array.from({ length: complications }, (_, i) => i),
			// "hazard" names each of the location's occasional hazards, if it has any
			complicationChoices: Object.fromEntries(COMPLICATIONS
				.filter(c => passed || c !== "locked")
				.flatMap(c => ((c === "hazard") && occasional.length
					? occasional.map(h => [`hazard:${h.id}`, hazardLabel(h)])
					: [[c, `FALLOUT.UI.Complication.${c}`]]))),
			failHazards: Object.fromEntries(occasional.map(h => [h.id, hazardName(h)])),
			hasFailHazards: !passed && occasional.length > 0,
		}
	);
	const form = await foundry.applications.api.DialogV2.prompt({
		window: { title: `${location.name}: ${game.i18n.localize("FALLOUT.TEMPLATES.Complications")}` },
		classes: ["fallout", "search-loot-dialog"],
		position: { width: 420 },
		content,
		ok: {
			label: game.i18n.localize("FALLOUT.UI.Apply"),
			callback: (event, button) =>
				new foundry.applications.ux.FormDataExtended(button.form).object,
		},
		rejectClose: false,
	});
	if (!form) {
		return;
	}
	const chosen = Object.entries(foundry.utils.flattenObject(form))
		.filter(([k, v]) => k.startsWith("complication.") && v)
		.map(([, v]) => v);
	const byId = id => hazards.find(h => h.id === id);
	const notes = chosen.map(c => (c.startsWith("hazard:")
		? game.i18n.format("FALLOUT.UI.HazardNote", { name: hazardName(byId(c.slice(7)) ?? {}) })
		: game.i18n.localize(`FALLOUT.UI.ComplicationNote.${c}`)));
	const setOff = chosen.filter(c => c.startsWith("hazard:")).map(c => byId(c.slice(7)));
	if (form.failHazard && byId(form.failHazard)) {
		setOff.push(byId(form.failHazard));
		notes.push(game.i18n.format("FALLOUT.UI.HazardNote", { name: hazardName(byId(form.failHazard)) }));
	}
	await message.setFlag(SYSTEM_ID, "complicationsDone", true);
	if (notes.length) {
		await postSearchResult(location, [], null, notes, true);
	}
	for (const h of setOff.filter(Boolean)) {
		await rollHazardDamage(location, h);
	}
	// half the time taken (or the location's time, before the loot is taken) per "took longer"
	const longer = chosen.filter(c => c === "longer").length;
	const base = message.getFlag(SYSTEM_ID, "searchMinutes") ?? search.minutes;
	if (longer && base) {
		await game.time.advance(longer * Math.round(base / 2) * 60);
	}
	if (chosen.includes("fewer")) {
		await location.setFlag(SYSTEM_ID, "searchedOut", true);
	}
}

/* --------------------------------- GM requests --------------------------------- */

const socketName = () => `system.${SYSTEM_ID}`;

/** Run a search operation on the active GM's game (here, if this is it). */
function requestAsGM(operation, data) {
	if (game.users.activeGM?.isSelf) {
		return handleRequest({ operation, data });
	}
	if (!game.users.activeGM) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.UI.NeedGM"));
	}
	game.socket.emit(socketName(), { operation, data, userId: game.user.id });
}

async function handleRequest({ operation, data, userId = game.user.id }) {
	if (operation !== "searchTakeLoot") {
		return;
	}
	const message = game.messages.get(data.messageId);
	const user = game.users.get(userId);
	const searcher = message && searcherOf(message);
	// only the GM or the searcher's owners may take it
	if (!message?.flags?.falloutroll?.search || !(user?.isGM || searcher?.testUserPermission(user, "OWNER"))) {
		return;
	}
	return settleSearch(message, data);
}

/** Listen for players' Take loot (once, at ready). */
export function initSearchRequests() {
	game.socket.on(socketName(), ev => {
		if (ev?.operation === "searchTakeLoot" && game.users.activeGM?.isSelf) {
			handleRequest(ev);
		}
	});
}

/* ------------------------------------ chat ------------------------------------ */

/**
 * Chat hook on a search roll's card: Take loot for the searcher's owners and
 * the GM, once; Complications for the GM, once, when there are any.
 */
export function activateSearchRoll(message, html) {
	const button = html.querySelector(".search-loot-button");
	if (!button) {
		return;
	}
	const search = message.flags.falloutroll.search;
	const { successes } = rollResult(message);
	const passed = successes >= search.difficulty;

	if (game.user.isGM) {
		const location = fromUuidSync(search.locationUuid);
		if (location && hasComplications(message, location)) {
			const comp = document.createElement("button");
			comp.type = "button";
			comp.className = "search-loot-button search-complications-button";
			comp.textContent = game.i18n.localize("FALLOUT.TEMPLATES.Complications");
			if (message.getFlag(SYSTEM_ID, "complicationsDone")) {
				comp.disabled = true;
			}
			else {
				comp.addEventListener("click", event => {
					event.preventDefault();
					resolveComplications(message);
				});
			}
			button.after(comp);
		}
	}

	if (!mayTakeLoot(message)) {
		button.remove();
		return;
	}
	if (searchTaken(message)) {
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
