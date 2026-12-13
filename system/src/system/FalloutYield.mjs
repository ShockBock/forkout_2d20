/**
 * Butchery and salvage checks.
 *
 * The dice beside an item on a creature's Butchery/Salvage tab posts a check
 * card to chat for the selected character (the GM) or the player's own: the
 * item, the character, and the test (attribute + skill, difficulty). Everyone
 * can read it; the character's owners and the GM get a Roll skill button,
 * usable as often as they like, which opens the 2d20 roll for that character.
 */

const FLAG = "yieldCheck";

/** Skills a check can use (the characters' skill items). */
export const YIELD_SKILLS = [
	"Athletics", "Barter", "Big Guns", "Energy Weapons", "Explosives",
	"Lockpick", "Medicine", "Melee Weapons", "Pilot", "Repair", "Science",
	"Small Guns", "Sneak", "Speech", "Survival", "Throwing", "Unarmed",
];

/** "Butchery" or "Scavenging" (salvage: robots). */
const kindLabel = salvage => game.i18n.localize(
	salvage ? "FALLOUT.UI.YieldScavenging" : "FALLOUT.TEMPLATES.Butchery"
);

/** "END + Survival, Difficulty 2" */
const testLine = check => game.i18n.format("FALLOUT.UI.YieldTest", {
	attribute: check.attribute.toUpperCase(),
	skill: check.skill,
	difficulty: check.difficulty,
});

/** Post the check card for item (test = { attribute, skill, difficulty }). */
export async function postYieldCheck(item, test, salvage = false, { kind, note, search } = {}) {
	const actor = await fallout.utils.getActorForUser();
	if (!actor) {
		return;
	}
	if (!["character", "robot"].includes(actor.type)) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.ERRORS.NoUsableCharacterFound"));
	}
	const check = {
		actorUuid: actor.uuid,
		kind: kind ?? kindLabel(salvage),
		item: item.name,
		attribute: test.attribute,
		skill: test.skill,
		difficulty: Number(test.difficulty) || 0,
		search: search ?? null,
	};
	const content = await foundry.applications.handlebars.renderTemplate(
		"systems/fallout/templates/chat/yield-check.hbs",
		{
			...check,
			character: actor.name,
			test: testLine(check),
			note,
			// character counts: the card sizes each line to fill its width
			lens: {
				kind: Math.max(6, check.kind.length),
				item: Math.max(6, check.item.length),
				character: Math.max(6, actor.name.length),
			},
		}
	);
	return ChatMessage.create({
		user: game.user.id,
		speaker: ChatMessage.getSpeaker({ actor }),
		content,
		flags: { [SYSTEM_ID]: { [FLAG]: check } },
	});
}

/** Open the 2d20 roll for a posted check. */
export async function rollYieldCheck(check) {
	const actor = await fromUuid(check.actorUuid);
	if (!actor) {
		return ui.notifications.warn(game.i18n.localize("FALLOUT.ERRORS.NoUsableCharacterFound"));
	}
	const attribute = actor.system.attributes?.[check.attribute]?.value ?? 0;
	const skill = actor.items.find(i => i.type === "skill" && i.name === check.skill)?.system
		?? { value: 0, tag: false };
	fallout.Dialog2d20.createDialog({
		// kind, item and test on their own lines: the roll card lays them
		// out like the check card (Roller2D20.parseD20Roll)
		rollName: [
			check.kind ?? kindLabel(false),
			check.item,
			testLine(check),
		].join("\n"),
		diceNum: 2,
		attribute,
		skill: skill.value ?? 0,
		tag: skill.tag ?? false,
		complication: parseInt(actor.system.complication) || 20,
		actor,
		search: check.search ?? null,
	});
}

/**
 * Shrink a card line that runs past the card's width (its font size comes
 * from its character count, which can't allow for every name's letters).
 * Rechecked whenever the line's size changes: chat resized, or shown at last.
 */
const fitObserver = new ResizeObserver(entries => {
	for (const { target } of entries) {
		fitLine(target);
	}
});
function fitLine(el) {
	if (!el.clientWidth) {
		return;
	}
	el.style.fontSize = "";
	const over = el.scrollWidth / el.clientWidth;
	if (over > 1) {
		const size = parseFloat(getComputedStyle(el).fontSize);
		el.style.fontSize = `${Math.floor(size / over * 0.98)}px`;
	}
}

/** Chat hook: fit the card lines; Roll skill for the character's owners and the GM only. */
export function activateYieldCheck(message, html) {
	for (const line of html.querySelectorAll(
		".yield-check :is(.yield-check-kind, .yield-check-title, .yield-check-plaq)"
	)) {
		fitObserver.observe(line);
	}
	const check = message.flags?.[SYSTEM_ID]?.[FLAG];
	const button = html.querySelector(".yield-check-roll");
	if (!check || !button) {
		return;
	}
	const actor = fromUuidSync(check.actorUuid);
	if (!(game.user.isGM || actor?.isOwner)) {
		button.remove();
		return;
	}
	button.addEventListener("click", event => {
		event.preventDefault();
		rollYieldCheck(check);
	});
}
