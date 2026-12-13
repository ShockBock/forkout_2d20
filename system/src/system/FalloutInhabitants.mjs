/**
 * Inhabitants of a scavenging location (core rules pp. 197-198), kept on the
 * location: flags.fallout.inhabitants = { members: [{ uuid, count, leader }] }.
 *
 * Their usual number comes from the location's scale (none at Tiny), halved
 * if they are Big and doubled if Little (the NPC special abilities). Their
 * levels should be up to two below the location's; a leader's, up to two
 * above.
 */

/** Inhabitants present, by scale. */
const COUNT_BY_SCALE = { tiny: [0, 0], small: [1, 3], average: [3, 6], large: [5, 10] };

export const INHABITANT_TYPES_OF = ["npc", "creature", "character", "robot"];

export function inhabitantsOf(location) {
	const data = location.getFlag(SYSTEM_ID, "inhabitants") ?? {};
	return { members: data.members ?? [] };
}

/** "Big", "Little" or null: the actor's size special ability. */
function sizeOf(actor) {
	const names = actor?.items
		.filter(i => i.type === "special_ability")
		.map(i => i.name.trim().toLowerCase()) ?? [];
	return names.includes("big") ? "big" : names.includes("little") ? "little" : null;
}

/**
 * The rows the tab shows: each member's actor, level and whether that level
 * suits the location; and the expected head count against the present one.
 */
export function inhabitantsView(location) {
	const { members } = inhabitantsOf(location);
	const level = Number(location.system.level) || 0;
	const rows = members.map(m => {
		const actor = fromUuidSync(m.uuid);
		const lvl = actor?.system?.level?.value ?? null;
		const [lo, hi] = m.leader ? [level, level + 2] : [level - 2, level];
		const offLevel = lvl !== null && level > 0 && (lvl < lo || lvl > hi);
		return {
			...m,
			name: actor?.name ?? game.i18n.localize("FALLOUT.UI.InhabitantGone"),
			img: actor?.img,
			level: lvl,
			missing: !actor,
			offLevel,
			levelHint: offLevel
				? game.i18n.format("FALLOUT.UI.InhabitantLevelHint", { lo: Math.max(0, lo), hi })
				: "",
			size: sizeOf(actor),
		};
	});

	let [min, max] = COUNT_BY_SCALE[location.system.scale] ?? [0, 0];
	// Big halves the numbers, Little doubles them (going by the first member)
	const size = rows.find(r => r.size)?.size;
	if (size === "big") {
		[min, max] = [Math.max(1, Math.floor(min / 2)), Math.max(1, Math.floor(max / 2))];
	}
	else if (size === "little") {
		[min, max] = [min * 2, max * 2];
	}
	const present = rows.reduce((n, r) => n + (Number(r.count) || 0), 0);
	return {
		rows,
		tiny: location.system.scale === "tiny",
		expected: max ? `${min}–${max}` : "0",
		present,
		offCount: max > 0 && rows.length > 0 && (present < min || present > max),
	};
}
