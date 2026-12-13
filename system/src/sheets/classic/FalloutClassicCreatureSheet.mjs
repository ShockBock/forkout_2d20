import FalloutCreatureSheet from "../FalloutCreatureSheet.mjs";
import { ClassicSheetMixin } from "./ClassicSheetMixin.mjs";
import { YIELD_SKILLS, postYieldCheck } from "../../system/FalloutYield.mjs";


/**
 * Classic green-screen sheet for creatures.
 *
 * Butchery and salvage are one tab: SALVAGE for robots, BUTCHERY for the
 * rest. Each item there carries the test that gets it
 * (flags.fallout.yield = { attribute, skill, difficulty }); the dice beside
 * it rolls that test for the selected character.
 */
export default class FalloutClassicCreatureSheet extends ClassicSheetMixin(FalloutCreatureSheet) {

	/** @override */
	get template() {
		return "systems/fallout/templates/actor/classic/creature-sheet.hbs";
	}

	/** Robots are salvaged, everything else butchered. */
	get isSalvage() {
		return this.actor.system.bodyType === "robot";
	}

	/** @override */
	get classicButtons() {
		return [
			{ tab: "abilities", label: "FALLOUT.TEMPLATES.Abilities" },
			{
				tab: "butchery",
				label: this.isSalvage ? "FALLOUT.TEMPLATES.Salvage" : "FALLOUT.TEMPLATES.Butchery",
			},
			{ tab: "data", label: "FALLOUT.TEMPLATES.Data" },
			null,
			null,
			null,
		];
	}

	/** The test a new item starts with. */
	get defaultYieldTest() {
		return this.isSalvage
			? { attribute: "int", skill: "Science", difficulty: this.actor.system.salvage?.tn ?? 0 }
			: { attribute: "end", skill: "Survival", difficulty: this.actor.system.butchery?.tn ?? 0 };
	}

	/** @override */
	async getData(options) {
		const context = await super.getData(options);
		const defaults = this.defaultYieldTest;
		// butchery consumables and the rest of the creature's gear, one list
		const items = [...(context.butcheryItems ?? []), ...(context.inventory ?? [])]
			.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
		context.yieldItems = items.map(item => ({
			item,
			test: { ...defaults, ...(item.flags?.fallout?.yield ?? {}) },
		}));
		context.yieldTitle = this.isSalvage ? "FALLOUT.TEMPLATES.Salvage" : "FALLOUT.TEMPLATES.Butchery";
		context.yieldMaterials = this.isSalvage
			? context.inventoryMaterials
			: context.butcheryMaterials;
		context.yieldAttributes = Object.fromEntries(
			Object.keys(CONFIG.FALLOUT.ATTRIBUTES).map(k => [k, k.toUpperCase()])
		);
		context.yieldSkills = YIELD_SKILLS;
		return context;
	}

	/** @override */
	activateListeners(html) {
		super.activateListeners(html);
		const root = html[0];
		const itemOf = el => this.actor.items.get(el.closest("[data-item-id]")?.dataset.itemId);

		for (const roll of root.querySelectorAll(".tab.yield .yield-roll")) {
			roll.addEventListener("click", event => {
				event.preventDefault();
				event.stopPropagation();
				const item = itemOf(roll);
				if (item) {
					this._rollYield(item);
				}
			});
		}

		if (!this.isEditable) {
			return;
		}

		root.querySelector(".tab.yield .yield-create")?.addEventListener("click", event => {
			event.preventDefault();
			event.stopPropagation();
			this._createYieldItem();
		});

		// the test fields save to the item, not through the sheet's form
		const fields = { "yield-attribute": "attribute", "yield-skill": "skill", "yield-difficulty": "difficulty" };
		for (const [cls, key] of Object.entries(fields)) {
			for (const el of root.querySelectorAll(`.tab.yield .${cls}`)) {
				el.addEventListener("change", event => {
					event.stopPropagation();
					const item = itemOf(el);
					if (!item) {
						return;
					}
					const value = key === "difficulty" ? Math.max(0, parseInt(el.value) || 0) : el.value;
					item.update({ [`flags.fallout.yield.${key}`]: value });
				});
			}
		}
	}

	/** New item for the list: butchered meat, or a salvaged part. */
	async _createYieldItem() {
		const salvage = this.isSalvage;
		const data = {
			name: game.i18n.localize(salvage ? "FALLOUT.UI.NewSalvage" : "FALLOUT.UI.NewButchery"),
			type: salvage ? "miscellany" : "consumable",
			flags: { fallout: { yield: this.defaultYieldTest } },
		};
		if (!salvage) {
			data.system = { butchery: true, consumableType: "food" };
		}
		const [item] = await this.actor.createEmbeddedDocuments("Item", [data]);
		item?.sheet.render(true);
	}

	/** Items dropped on the butchery/salvage tab join its list with a test. */
	async _onDropItem(event, item) {
		const onYield = event.target?.closest?.(".tab.yield");
		if (!onYield || !this.actor.isOwner || item.parent?.uuid === this.actor.uuid) {
			return super._onDropItem(event, item);
		}
		const data = item.toObject();
		delete data._id;
		foundry.utils.setProperty(data, "flags.fallout.yield", this.defaultYieldTest);
		if (data.type === "consumable" && !this.isSalvage) {
			data.system.butchery = true;
		}
		return this.actor.createEmbeddedDocuments("Item", [data]);
	}

	/** Post the item's check to chat for the selected (GM) or own (player) character. */
	async _rollYield(item) {
		const test = { ...this.defaultYieldTest, ...(item.flags?.fallout?.yield ?? {}) };
		return postYieldCheck(item, test, this.isSalvage);
	}
}
