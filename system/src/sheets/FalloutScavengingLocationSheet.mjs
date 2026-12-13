import FalloutBaseActorSheet from "./FalloutBaseActorSheet.mjs";
import { findAmmoItem, postSearchCheck, postSearchResult } from "../system/FalloutScavenging.mjs";

export default class FalloutScavengingLocationSheet extends FalloutBaseActorSheet {

	drawItemsLut;

	/** @override */
	get initialTab() {
		return "details";
	}

	activateListeners(html) {
		super.activateListeners(html);

		// -------------------------------------------------------------
		// ! Everything below here is only needed if the sheet is editable
		if (!this.isEditable) {
			return;
		}

		html.find("#clearScavengingResults").click(event => {
			event.preventDefault();
			this._clearResults();
		});

		// searched out (a complication): the GM clicks the notice to lift it
		html.find(".scav-searched-out").click(event => {
			event.preventDefault();
			if (game.user.isGM) {
				this.actor.unsetFlag(SYSTEM_ID, "searchedOut");
			}
		});

		html.find(".scav-search").click(event => {
			event.preventDefault();
			postSearchCheck(this.actor);
		});

	}

	/** @override */
	async getData(options) {
		const context = await super.getData(options);

		context.isGM = game.user.isGM;
		context.searchedOut = !!this.actor.getFlag(SYSTEM_ID, "searchedOut");

		// const rollTables = await fallout.compendiums.rolltables();
		const rollTables = await fallout.compendiums.scavengingRolltables();

		context.itemTables = {};
		for (const rollTable of rollTables) {
			context.itemTables[rollTable.uuid] = rollTable.name;
		}

		context.notesHTML = await foundry.applications.ux.TextEditor.enrichHTML(
			context.system.notes, {
				secrets: this.actor.isOwner,
				rollData: context.rollData,
				async: true,
			}
		);

		return context;
	}


	async _prepareMaterials(context) {
		context.simpleItems = [];

		context.simpleItems.push({
			label: game.i18n.localize("FALLOUT.UI.CAPS"),
			key: "system.currency.caps",
			value: this.actor.system.currency.caps ?? 0,
		});

		for (const material of ["common", "uncommon", "rare"]) {
			context.simpleItems.push({
				label: game.i18n.localize(`FALLOUT.actor.inventory.materials.${material}`),
				key: `system.materials.${material}`,
				value: this.actor.system.materials[material] ?? 0,
			});
		}
	}


	async _clearResults() {
		const content = await foundry.applications.handlebars.renderTemplate(
			"systems/fallout/templates/dialogs/are-you-sure.hbs"
		);

		const yes = await foundry.applications.api.DialogV2.confirm({
			window: { title: game.i18n.localize("FALLOUT.SCAVENGING_LOCATION.ClearResults.title") },
			content,
			yes: { label: game.i18n.localize("FALLOUT.UI.Yes"), icon: "fa fa-check", default: true },
			no: { label: game.i18n.localize("FALLOUT.UI.Cancel"), icon: "fa fa-times" },
		});

		if (!yes) {
			return;
		}

		const ids = this.actor.items.map(i => i._id);
		Item.deleteDocuments(ids, {parent: this.actor});

		this.actor.update({
			"system.currency.caps": 0,
			"system.materials.common": 0,
			"system.materials.rare": 0,
			"system.materials.uncommon": 0,
		});

		ui.notifications.notify(
			game.i18n.localize("FALLOUT.SCAVENGING_LOCATION.ClearResults.notify")
		);
	}


	async _rollLocationItemsForCategory(category, count, tableUuid) {
		const table = await fromUuid(tableUuid);

		if (!table) {
			const message = game.i18n.format(
				"FALLOUT.SCAVENGING_LOCATION.Error.MissingTable",
				{ category, tableUuid }
			);

			fallout.error(message);
			ui.notifications.error(message);
		}

		const items = [];

		if (table) {
			for (let i = 0; i < count; i++) {
				const draw = await table.draw({displayChat: false});
				const result = draw.results.find(r => r.type === "document");

				if (!result) {
					// a plain text result: ammunition rows ("10mm (8 + 4CD)") become
					// that ammo item, others are listed on the result card
					const text = draw.results.find(r => r.type === "text");
					const label = text ? (text.name || text.description || text.text) : "";
					const ammo = category === "ammunition" ? await findAmmoItem(label) : null;
					if (ammo) {
						const itemData = ammo.toObject();
						itemData._stats.compendiumSource = ammo.uuid;
						foundry.utils.setProperty(itemData, "flags.fallout.scavCategory", category);
						items.push(itemData);
					}
					else if (label) {
						this.textFinds.push(label);
					}
					continue;
				}

				let itemUuid = result.documentUuid;

				this.drawItemsLut[itemUuid] = true;

				const item = await fromUuid(itemUuid);

				if (item) {
					const itemData = item.toObject();
					itemData._stats.compendiumSource = itemUuid;
					foundry.utils.setProperty(itemData, "flags.fallout.scavCategory", category);
					items.push(itemData);
				}
				else {
					const message = game.i18n.format(
						"FALLOUT.SCAVENGING_LOCATION.Error.MissingItem",
						{
							itemUuid,
							name: result.text,
						}
					);

					fallout.error(message);
					ui.notifications.error(message);
				}
			}
		}

		return this.actor.createEmbeddedDocuments("Item", items);
	}

	/**
	 * Roll the location's loot: each category's minimum, plus the extra rolls
	 * bought with AP on a search's Take loot (spend). Posts what was found;
	 * time: the search's time, for that card.
	 */
	async _scavengeLocation({ spend = null, time = null, notes = [] } = {}) {
		this.drawItemsLut = {};
		this.textFinds = [];
		const found = [];
		let caps = 0;

		for (const category of Object.keys(CONFIG.FALLOUT.SCAVENGING_ITEM_TYPES)) {
			const categoryDetails = this.actor.system.item_types[category];
			if (!categoryDetails) {
				continue;
			}

			const rollCount = categoryDetails.min + (spend?.[category] ?? 0);

			if (rollCount <= 0) {
				continue;
			}

			if (categoryDetails.table === "") {
				const message = game.i18n.format(
					"FALLOUT.SCAVENGING_LOCATION.Warn.NoItemTableSet",
					{ category }
				);

				fallout.warn(message);
				ui.notifications.warn(message);
			}
			else {
				found.push(...await this._rollLocationItemsForCategory(
					category,
					rollCount,
					categoryDetails.table
				));
			}
		}

		// roll the quantities of what was just found (ammunition and the like);
		// earlier finds keep theirs
		for (const doc of found) {
			const item = this.actor.items.get(doc.id);
			if (item?.system.quantityRoll && item.system.quantityRoll !== "") {
				await item.rollQuantity("update");
			}
		}

		// Roll for caps if necessary
		//
		const capsRollFormula = this.actor.system.caps_roll ?? "";
		if (capsRollFormula !== "") {
			const roll = new Roll(capsRollFormula);
			try {
				await roll.evaluate();

				caps = parseInt(roll.result) || 0;
				await this.actor.update({ "system.currency.caps": caps });
			}
			catch(e) {
				fallout.error(e);
			}
		}

		// Roll for pre-war money if necessary
		//
		const prewarRollFormula = this.actor.system.prewar_roll ?? "";
		if (prewarRollFormula !== "") {
			const roll = new Roll(prewarRollFormula);
			try {
				await roll.evaluate();

				const item = await fromUuid(CONFIG.FALLOUT.ITEM_UUIDS.prewar_money);

				if (item) {
					const itemData = item.toObject();
					itemData._stats.compendiumSource = CONFIG.FALLOUT.ITEM_UUIDS.prewar_money;
					itemData.system.quantity = parseInt(roll.result);

					found.push(...await this.actor.createEmbeddedDocuments("Item", [itemData]));
				}
			}
			catch(e) {
				fallout.error(e);
			}
		}

		// quantities as they are now (ammunition rolled its own above)
		const lines = found.map(item => {
			const qty = this.actor.items.get(item.id)?.system.quantity ?? 1;
			return qty > 1 ? `${item.name} \u00d7${qty}` : item.name;
		});
		lines.push(...this.textFinds.filter(Boolean));
		if (caps) {
			lines.push(game.i18n.format("FALLOUT.UI.FoundCaps", { n: caps }));
		}
		await postSearchResult(this.actor, lines, time, notes);
	}


	async _updateObject(event, formData) {

		if (formData["system.category"] === "") {
			// We won't automatically updated min/max values ever for custom
			// category scavenging locations
			//
			return await super._updateObject(event, formData);
		}

		const categoryChanged = formData["system.category"] !== this.actor.system.category;
		const degreeChanged = formData["system.degree"] !== this.actor.system.degree;
		const scaleChanged = formData["system.scale"] !== this.actor.system.scale;

		if (categoryChanged || degreeChanged || scaleChanged) {
			// Only recalculate min/max values if one of these changed

			const locationData = CONFIG.FALLOUT.SCAVENGING_LOCATION_DATA[
				formData["system.category"]
			] ?? {};

			const sizeMultiplier = CONFIG.FALLOUT.LOCATION_SCALE_MULTIPLIER[
				formData["system.scale"]
			] ?? 1;

			for (const category of Object.keys(CONFIG.FALLOUT.SCAVENGING_ITEM_TYPES)) {
				const baseline = (locationData[category] ?? 0) * sizeMultiplier;

				formData[`system.item_types.${category}.min`] = baseline;
				formData[`system.item_types.${category}.max`] = baseline;
			}

			let reduction = (CONFIG.FALLOUT.SEARCHED_DEGREE_REDUCTION[
				formData["system.degree"]
			] ?? 1) * sizeMultiplier;

			// stop once nothing is left to take away (or the counts are not
			// numbers), else the loop never ends and freezes the page
			let reduced = true;
			while (reduction > 0 && reduced) {
				reduced = false;
				for (const category of Object.keys(CONFIG.FALLOUT.SCAVENGING_ITEM_TYPES)) {
					let min = formData[`system.item_types.${category}.min`];

					if (min > 0) {
						min--;
						reduction--;
						reduced = true;

						formData[`system.item_types.${category}.min`] = min;
					}

					if (reduction === 0) {
						break;
					}
				}
			}

		}

		return await super._updateObject(event, formData);
	}


}
