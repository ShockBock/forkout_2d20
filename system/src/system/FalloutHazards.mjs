import { postYieldCheck } from "./FalloutYield.mjs";

/**
 * Obstacles and hazards of a scavenging location (core rules pp. 198-199),
 * kept on the location: flags.fallout.obstacles and flags.fallout.hazards.
 *
 * An obstacle (lock, terminal, collapsed structure) is a skill test; its
 * dice posts a check card, taking ten minutes per point of difficulty. The
 * location can't be searched until every obstacle is ticked as overcome.
 *
 * A hazard deals CD damage of a type: ongoing ones every minute or ten while
 * searching (rolled on Take loot), occasional ones when a search fails or a
 * complication sets them off. A trap is an occasional hazard that can be
 * disarmed: AGI + its skill, difficulty 2.
 */

/** Obstacle kinds and the test each starts with. */
export const OBSTACLE_TYPES = {
	lock: { label: "FALLOUT.UI.Obstacle.lock", attribute: "per", skill: "Lockpick" },
	terminal: { label: "FALLOUT.UI.Obstacle.terminal", attribute: "int", skill: "Science" },
	collapse: { label: "FALLOUT.UI.Obstacle.collapse", attribute: "per", skill: "Survival" },
	other: { label: "FALLOUT.UI.Obstacle.other", attribute: "per", skill: "Survival" },
};

/** When a hazard deals its damage: every minute, every ten, or occasionally. */
export const HAZARD_WHEN = {
	1: "FALLOUT.UI.HazardWhen.1",
	10: "FALLOUT.UI.HazardWhen.10",
	occasional: "FALLOUT.UI.HazardWhen.occasional",
};

/** Skills a trap can be disarmed with. */
export const TRAP_SKILLS = ["Small Guns", "Survival", "Explosives"];

export const obstaclesOf = location => location.getFlag(SYSTEM_ID, "obstacles") ?? [];
export const hazardsOf = location => location.getFlag(SYSTEM_ID, "hazards") ?? [];

export function newObstacle() {
	const { attribute, skill } = OBSTACLE_TYPES.lock;
	return {
		id: foundry.utils.randomID(), type: "lock", name: "",
		attribute, skill, difficulty: 1, overcome: false,
	};
}

export function newHazard() {
	return {
		id: foundry.utils.randomID(), name: "", damage: 1,
		type: "physical", when: "occasional", trap: "",
	};
}

const obstacleName = o => o.name || game.i18n.localize(OBSTACLE_TYPES[o.type]?.label ?? "");
export const hazardName = h => h.name || game.i18n.localize("FALLOUT.UI.Hazard");

/** Post an obstacle's check card (time: ten minutes per difficulty). */
export function postObstacleCheck(location, obstacle) {
	const minutes = 10 * (Number(obstacle.difficulty) || 0);
	return postYieldCheck(
		{ name: `${location.name}: ${obstacleName(obstacle)}` },
		obstacle,
		false,
		{
			kind: game.i18n.localize("FALLOUT.UI.ObstacleKind"),
			note: minutes
				? game.i18n.format("FALLOUT.UI.ObstacleTime", { n: minutes })
				: null,
		}
	);
}

/** Post a trap's Disarm check card: AGI + its skill, difficulty 2. */
export function postDisarmCheck(location, hazard) {
	return postYieldCheck(
		{ name: `${location.name}: ${hazardName(hazard)}` },
		{ attribute: "agi", skill: hazard.trap, difficulty: 2 },
		false,
		{ kind: game.i18n.localize("FALLOUT.UI.Disarm") }
	);
}

/** Roll a hazard's damage: dice CD (default its own damage). */
export function rollHazardDamage(location, hazard, dice = null) {
	const type = game.i18n.localize(CONFIG.FALLOUT.DAMAGE_TYPES[hazard.type] ?? "");
	return fallout.Roller2D20.rollD6({
		actor: location,
		dicenum: Math.max(1, dice ?? (Number(hazard.damage) || 1)),
		rollname: `${hazardName(hazard)} (${type})`,
	});
}

/** CD an ongoing hazard deals over a search of `minutes`. */
export function ongoingDice(hazard, minutes) {
	const per = Number(hazard.when) || 0;
	if (!per || !minutes) {
		return 0;
	}
	return (Number(hazard.damage) || 1) * Math.ceil(minutes / per);
}
