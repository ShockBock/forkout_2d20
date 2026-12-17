/**
 * Injury rules as hover text (core rules: arm, leg, torso and head injuries).
 *
 * Body parts share the keys head, torso, armL, armR, legL and legR across body
 * types, but not their meaning: a robot's legL is Arm 3 and its legR the
 * Thruster; a quadruped's or flying insect's "arms" are front legs or wings
 * used as legs. Each body type maps its parts to one of the four injuries.
 */

const KINDS = {
	humanoid: { head: "head", torso: "torso", armL: "arm", armR: "arm", legL: "leg", legR: "leg" },
	robot: { head: "head", torso: "torso", armL: "arm", armR: "arm", legL: "arm", legR: "leg" },
	quadruped: { head: "head", torso: "torso", armL: "leg", armR: "leg", legL: "leg", legR: "leg" },
	flyingInsect: { head: "head", torso: "torso", armL: "leg", armR: "leg", legL: "leg", legR: "leg" },
};

/** The chat card's hit location labels (BODY_LOCATION_LABELS keys) by body part. */
const LABEL_PARTS = {
	Head_Optics_Head_Head: "head",
	Torso_MainBody_Torso_Torso: "torso",
	LeftArm_Arm1_LeftFrontLeg_LeftWingAsLeg: "armL",
	RightArm_Arm2_RightFrontLeg_RightWingAsLeg: "armR",
	LeftLeg_Arm3_LeftHindLeg_Legs: "legL",
	RightLeg_Thruster_RightHindLeg_Legs: "legR",
};

const esc = s => foundry.utils.escapeHTML(String(s ?? ""));

/** "humanoid", "robot", "quadruped" or "flyingInsect" for an actor. */
export function bodyTypeOf(actor) {
	if (actor?.type === "robot") {
		return "robot";
	}
	const type = actor?.system?.bodyType;
	return type in KINDS ? type : "humanoid";
}

/** "arm", "leg", "torso" or "head": the injury a body part takes. */
export const injuryKind = (bodyType, part) => (KINDS[bodyType] ?? KINDS.humanoid)[part];

/** The tooltip HTML for one kind of injury. */
export function injuryHtml(kind, heading = null) {
	if (!kind) {
		return "";
	}
	const title = heading ?? game.i18n.localize(`FALLOUT.Injury.${kind}.name`);
	return `<h4>${esc(title)}</h4><p>${esc(game.i18n.localize(`FALLOUT.Injury.${kind}.text`))}</p>`;
}

/** Tooltip HTML for an actor's body part. */
export const partInjuryHtml = (actor, part) => injuryHtml(injuryKind(bodyTypeOf(actor), part));

/**
 * Tooltip HTML for a chat card's hit location. The card doesn't know the
 * target's body type, so where body types differ each kind of injury is
 * headed with the body types it applies to.
 */
export function hitLocationInjuryHtml(label) {
	const part = LABEL_PARTS[label];
	if (!part) {
		return "";
	}
	const groups = new Map();
	for (const type of Object.keys(KINDS)) {
		const kind = injuryKind(type, part);
		if (!groups.has(kind)) {
			groups.set(kind, []);
		}
		groups.get(kind).push(game.i18n.localize(CONFIG.FALLOUT.BODY_TYPES[type]));
	}
	if (groups.size === 1) {
		return injuryHtml([...groups.keys()][0]);
	}
	return [...groups].map(([kind, types]) => injuryHtml(
		kind, `${types.join(", ")}: ${game.i18n.localize(`FALLOUT.Injury.${kind}.name`)}`
	)).join("");
}

/** Hover text on a rendered chat card's hit location. */
export function addHitLocationTooltip(message, html) {
	const label = message.flags?.falloutroll?.hitLocation;
	// cards from before the line had its own class: it was the last label
	const el = html.querySelector(".hit-location-roll")
		?? [...html.querySelectorAll(".hit-location-label")].at(-1);
	const tip = label ? hitLocationInjuryHtml(label) : "";
	if (el && tip) {
		el.dataset.tooltipHtml = tip;
		el.dataset.tooltipClass = "fallout-injury-tip";
		el.dataset.tooltipDirection = "LEFT";
	}
}
