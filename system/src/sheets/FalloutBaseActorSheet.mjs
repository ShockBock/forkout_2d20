import {
	onManageActiveEffect,
	prepareActiveEffectCategories,
} from "../effects.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;
const { FormDataExtended, Tabs } = foundry.applications.ux;

/**
 * Base of the actor sheets, on Foundry's ActorSheetV2.
 *
 * Subclasses keep the shape they had as old-style (V1) sheets:
 * - a `template` getter naming one Handlebars template;
 * - getData() building its context, and activateListeners(html) with html a
 *   jQuery of the window;
 * - _onSubmit(event) / _updateObject(event, formData) with the flat form data
 *   (dotted keys), from _getSubmitData();
 * - this._tabs[0], Foundry's Tabs helper over ".sheet-tabs" / ".sheet-body"
 *   (the active tab is kept across re-renders);
 * - SHEET_CLASSES, the classes the template's root gets as {{cssClass}}.
 */
export default class FalloutBaseActorSheet
	extends HandlebarsApplicationMixin(ActorSheetV2) {

	static DEFAULT_OPTIONS = {
		classes: ["fallout", "sheet", "actor"],
		position: { width: 865, height: 955 },
		window: { resizable: true },
		form: {
			handler: FalloutBaseActorSheet.#onSubmitForm,
			submitOnChange: true,
			closeOnSubmit: false,
		},
	};

	/** Classes of the template's root element ({{cssClass}}). */
	static SHEET_CLASSES = ["fallout", "sheet", "actor"];

	/** Elements whose scroll position is kept across re-renders. */
	static SCROLL_SELECTORS = [".window-content", ".sheet-body > .tab"];

	get sheetClasses() {
		return this.constructor.SHEET_CLASSES;
	}

	/**
	 * The window gets the sheet's own classes, not every parent class's (V2
	 * would merge them, and e.g. .fallout.sheet.actor sets a minimum width).
	 */
	_initializeApplicationOptions(options) {
		options = super._initializeApplicationOptions(options);
		const inherited = new Set(FalloutBaseActorSheet.SHEET_CLASSES);
		options.classes = [
			...options.classes.filter(c => !inherited.has(c)),
			...this.constructor.SHEET_CLASSES,
		];
		return options;
	}

	get initialTab() {
		return "status";
	}

	get ignoredInventoryItems() {
		return [];
	}

	get inventorySections() {
		return [];
	}

	get template() {
		return `systems/fallout/templates/actor/${this.actor.type}-sheet.hbs`;
	}

	_configureRenderParts(options) {
		return { main: { template: this.template } };
	}

	async _prepareContext(options) {
		return this.getData(options);
	}

	/** @inheritdoc */
	get title() {
		const type = game.i18n.localize(`TYPES.Actor.${this.actor.type}`);
		return `[${type}] ${this.actor.name}`;
	}

	/* -------------------------------------------- */

	/** @override */
	async getData(options) {

		// Use a safe clone of the actor data for further operations.
		const source = this.actor.toObject();
		const actorData = this.actor.toObject(false);

		// Sort all items alphabetically for display on the character sheet
		actorData.items.sort((a, b) => a.name.localeCompare(b.name));

		const context = {
			actor: actorData,
			document: this.actor,
			cssClass: [...this.sheetClasses, this.isEditable ? "editable" : "locked"].join(" "),
			editable: this.isEditable,
			effects: prepareActiveEffectCategories(this.actor.allApplicableEffects()),
			FALLOUT: CONFIG.FALLOUT,
			hasCategory: ["creature", "npc"].includes(this.actor.type),
			isPlayerCharacter: ["character", "robot"].includes(this.actor.type),
			isCharacter: this.actor.type === "character",
			isCreature: this.actor.type === "creature",
			isNPC: this.actor.type === "npc",
			isRobot: this.actor.type === "robot",
			isSettlement: this.actor.type === "settlement",
			isVehicle: this.actor.type === "vehicle",
			items: this.actor.items,
			limited: this.actor.limited,
			options: this.options,
			owner: this.actor.isOwner,
			rollData: this.actor.getRollData.bind(this.actor),
			source: source.system,
			system: actorData.system,
			type: this.actor.type,
			useKgs: this.actor.useKgs,
		};

		await this._prepareItems(context);
		await this._prepareMaterials(context);

		// Biography HTML enrichment
		if (context.system.biography) {
			context.biographyHTML = await foundry.applications.ux.TextEditor.enrichHTML(
				context.system.biography,
				{
					secrets: this.actor.isOwner,
					rollData: context.rollData,
					async: true,
				}
			);
		}

		return context;
	}

	/**
	 * Organize and classify Items for Character sheets.
	 *
	 * @param {Object} actorData The actor to prepare.
	 *
	 * @return {undefined}
	 */
	async _prepareItems(context) {
		context.itemsByType = {};

		if (this.actor.isCreature) {
			context.butcheryItems = [];
		}

		// Different Actor types require specific inventory sections which
		// are filtered from the full list of items
		//
		for (const inventorySection of this.inventorySections) {
			context.itemsByType[inventorySection] = [];
		}

		this._getFilteredApparelSections(context);

		// Build the inventory and its sections by processing each item,
		// decorating it where required and storing it in the correct inventory
		// location
		//
		context.inventory = [];

		for (const i of context.actor.items) {
			i.img = i.img || DEFAULT_TOKEN;

			// Make sure Robots can't equip Character armor, and vice-versa
			//
			i.canBeEquipped = i.system.equippable ?? false;
			if (i.type === "apparel" && this.actor.isRobot) {
				i.canBeEquipped = false;
			}

			if (i.type === "consumable" && this.actor.isCreature) {
				if (i.system.butchery) {
					context.butcheryItems.push(i);
					continue;
				}
			}

			if (i.type === "robot_armor" && this.actor.isNotRobot) {
				i.canBeEquipped = false;
			}
			if (i.type === "robot_mod" && this.actor.isNotRobot) {
				i.canBeEquipped = false;
			}

			if (i.type === "skill") {
				i.localizedName = fallout.utils.getLocalizedSkillName(i);
				i.localizedDefaultAttribute = fallout.utils.getLocalizedSkillAttribute(i);
			}

			if (i.type === "weapon") {
				const weapon = this.actor.items.find(item => item._id === i._id);
				i.currentWeaponDamage = weapon.currentWeaponDamage;
				i.shotsAvailable = weapon.shotsAvailable;

				i.damageTooltip = await foundry.applications.handlebars.renderTemplate(
					"systems/fallout/templates/ui/weapon-damage-tooltip.hbs",
					{
						actor: this.actor,
						item: i,
					}
				);
			}

			// Skip moving this into its own section if it's not going to be
			// separated into a specific inventory section
			//
			// Items that don't have their own section just go into the main
			// inventory to appear in the "Unsorted" section
			//
			// Some inventory items are completely ignored, for example apparel
			// and robot_armor as these are handled differently
			//
			if (this.inventorySections.includes(i.type)) {
				context.itemsByType[i.type].push(i);
			}
			else if (!this.ignoredInventoryItems.includes(i.type)) {
				context.inventory.push(i);
			}

		}

		// Sort skills by their localized name for convenience of non-English
		// speakers
		//
		if (context.itemsByType.skill) {
			context.itemsByType.skill.sort(
				(a, b) => a.localizedName.localeCompare(b.localizedName)
			);
		}
	}

	_getFilteredApparelSections(context) {}

	/* -------------------------------------------- */

	/** Remember the scroll positions before the contents are replaced. */
	async _preRender(context, options) {
		await super._preRender(context, options);
		this._scrollMemory = {};
		for (const selector of this.constructor.SCROLL_SELECTORS) {
			this.element?.querySelectorAll(selector).forEach((el, i) => {
				this._scrollMemory[`${selector}|${el.dataset.tab ?? i}`] = el.scrollTop;
			});
		}
	}

	async _onRender(context, options) {
		await super._onRender(context, options);

		this._tabs = [new Tabs({
			navSelector: ".sheet-tabs",
			contentSelector: ".sheet-body",
			initial: this._activeTab ?? this.initialTab,
			callback: (event, tabs, active) => {
				this._activeTab = active;
			},
		})];
		this._tabs[0].bind(this.element);

		for (const selector of this.constructor.SCROLL_SELECTORS) {
			this.element.querySelectorAll(selector).forEach((el, i) => {
				const top = this._scrollMemory?.[`${selector}|${el.dataset.tab ?? i}`];
				if (top) {
					el.scrollTop = top;
				}
			});
		}

		this.activateListeners($(this.element));
	}

	/* -------------------------------------------- */
	/*  Form submission, as the old sheets had it   */
	/* -------------------------------------------- */

	static async #onSubmitForm(event, form, formData) {
		return this._onSubmit(event);
	}

	async _onSubmit(event) {
		if (!this.isEditable) {
			return;
		}
		return this._updateObject(event, this._getSubmitData());
	}

	/** The form's data, flat (dotted keys), without fields Active Effects set. */
	_getSubmitData(updateData = {}) {
		// a plain spread: mergeObject would expand the dotted keys
		const data = { ...new FormDataExtended(this.form).object, ...updateData };
		for (const key of Object.keys(foundry.utils.flattenObject(this.actor.overrides))) {
			delete data[key];
		}
		return data;
	}

	async _updateObject(event, formData) {
		return this.actor.update(formData);
	}

	/* -------------------------------------------- */

	activateListeners(html) {
		// SWITCH TABS
		html.find(".tab-switch").click(evt => {
			evt.preventDefault();
			const el = evt.currentTarget;
			const tab = el.dataset.tab;
			this._activeTab = tab;
			this._tabs[0].activate(tab);
		});

		// Render the item sheet for viewing/editing prior to the editable check.
		html.find(".item-edit").click(ev => {
			const li = $(ev.currentTarget).parents(".item");
			const item = this.actor.items.get(li.data("itemId"));
			item.sheet.render(true);
		});

		// -------------------------------------------------------------
		// ! Everything below here is only needed if the sheet is editable
		if (!this.isEditable) {
			return;
		}

		// * SKILLS LISTENERS [clic, right-click, value change, tag ]
		// Click Skill Item
		html.find(".skill .item-name").click(ev => {
			const li = $(ev.currentTarget).parents(".item");
			const item = this.actor.items.get(li.data("itemId"));
			this._onRollSkill(
				item.localizedName,
				item.system.value,
				this.actor.system.attributes[item.system.defaultAttribute].value,
				item.system.tag
			);
		});

		// Change Skill Rank value
		html.find(".skill .item-skill-value input").change(async ev => {
			let newRank = parseInt($(ev.currentTarget).val());
			const li = $(ev.currentTarget).parents(".item");
			const item = this.actor.items.get(li.data("itemId"));
			let updatedItem = { _id: item.id, system: { value: newRank } };
			await this.actor.updateEmbeddedDocuments("Item", [updatedItem]);
		});

		// Toggle Tag value
		html.find(".skill .item-skill-tag").click(async ev => {
			const li = $(ev.currentTarget).parents(".item");
			const item = this.actor.items.get(li.data("itemId"));
			let updatedItem = { _id: item.id, system: { tag: !item.system.tag } };
			await this.actor.updateEmbeddedDocuments("Item", [updatedItem]);
		});

		// * AMMO COUNT UPDATE
		html.find(".item-quantity").change(async ev => {
			ev.preventDefault();
			let newQuantity = parseInt($(ev.currentTarget).val());
			const li = $(ev.currentTarget).parents(".item");
			const item = this.actor.items.get(li.data("itemId"));
			let updatedItem = { _id: item.id, system: { quantity: newQuantity } };
			await this.actor.updateEmbeddedDocuments("Item", [updatedItem]);
		});

		// * CLICK TO EXPAND
		html.find(".expandable-info").click(async event => this._onItemSummary(event));

		html.find(".immune-toggle").click(this._onImmunityToggle.bind(this));

		// * Add Inventory Item
		html.find(".item-create").click(this._onItemCreate.bind(this));

		html.find(
			".find-from-compendium"
		).each((i, el) => {
			el.title = game.i18n.localize("FALLOUT.Form.SelectCompendiumItem.tooltip");
		});

		html.find(".find-from-compendium").click(this._onFindFromCompendium.bind(this));

		html.find(".find-any-from-compendium").click(this._onFindAnyFromCompendium.bind(this));

		// * Delete Inventory Item
		html.find(".item-delete").click(async ev => {
			event.preventDefault();

			const me = this;

			const li = $(ev.currentTarget).parents(".item");
			const itemId = li.data("item-id") ?? "";
			const item = this.actor.items.get(itemId);

			if (item.system.canBeScrapped) {
				const html = await foundry.applications.handlebars.renderTemplate(
					"systems/fallout/templates/dialogs/delete-or-junk.hbs"
				);

				new foundry.applications.api.DialogV2({
					window: {
						title: `${game.i18n.localize("FALLOUT.UI.DeleteOrJunk.title")}`,
					},
					content: html,
					buttons: [{
						action: "delete",
						label: game.i18n.localize("FALLOUT.TEMPLATES.Delete"),
						icon: "fa fa-trash",
						default: true,
						callback: async () => {
							await me._onItemDelete(item);
							li.slideUp(200, () => me.render(false));
						},
					},
					{
						action: "junk",
						icon: "fa fa-screwdriver-wrench",
						label: game.i18n.localize("FALLOUT.TEMPLATES.Junk"),
						callback: async () => {
							me.actor.incrementJunk();
							await me._onItemDelete(item);
							li.slideUp(200, () => me.render(false));
						},
					}],
				}).render({force: true});
			}
			else {
				await this._onItemDelete(item);
				li.slideUp(200, () => this.render(false));
			}

		});

		// * Toggle Favorite Inventory Item
		html.find(".item-favorite").click(async ev => {
			const li = $(ev.currentTarget).parents(".item");
			const item = this.actor.items.get(li.data("item-id"));

			item.update({"system.favorite": !item.system.favorite});
		});

		// * Toggle Stash Inventory Item
		html.find(".item-stash").click(async ev => {
			const li = $(ev.currentTarget).parents(".item");
			const attachedToId = li.data("item-attached") ?? "";

			const itemId = li.data("item-id") ?? "";
			const item = this.actor.items.get(itemId);

			const newValue = !item.system.stashed;

			const isFrame = item.system.powerArmor?.isFrame ?? false;

			if (attachedToId !== "" || isFrame) {
				const myFrameId = isFrame ? itemId : attachedToId;

				const updateData = [{
					"_id": myFrameId,
					"system.stashed": newValue,
					"system.equipped": newValue ? false : item.system.equipped,
				}];

				const attachments = this.actor.items.filter(
					i => i.type === "apparel"
						&& i.system.powerArmor.frameId === myFrameId
				).map(i => i._id);

				for (const attachmentId of attachments) {
					updateData.push({
						"_id": attachmentId,
						"system.stashed": newValue,
						"system.equipped": newValue ? false : item.system.equipped,
					});
				}

				await Item.updateDocuments(updateData, {parent: this.actor});

				if (item.type === "apparel") {
					this.actor._calculateCharacterBodyResistance();
				}
			}
			else {
				item.update({
					"system.stashed": newValue,
					"system.equipped": newValue ? false : item.system.equipped,
				});
			}
		});

		// * Active Effect management
		html.find(".effect-control")
			.click(ev => onManageActiveEffect(ev, this.actor));

		// * ROLL WEAPON SKILL
		html.find(".weapon-roll").click(async event => this._onWeaponRoll(event));

		// * ROLL WEAPON DAMAGE
		html.find(".weapon-roll-damage").click(async event => this._onWeaponDamageRoll(event));

		// Drag events for macros.
		if (this.actor.isOwner) {
			let handler = ev => this._onDragStart(ev);
			html.find("li.item").each((i, li) => {
				if (li.classList.contains("inventory-header")) {
					return;
				}
				if (li.classList.contains("skill")) {
					return;
				}
				li.setAttribute("draggable", true);
				li.addEventListener("dragstart", handler, false);
			});
		}


		// ! DON'T LET NUMBER FIELDS EMPTY
		const numInputs = html[0].querySelectorAll("input[type=number]");
		numInputs.forEach(function(input) {
			input.addEventListener("change", function(e) {
				if (e.target.value === "") {
					e.target.value = 0;
				}
			});
		});

		// Disable any fields that have been overridden by Active Effects and
		// add a tooltip explaining why
		//
		for (const override of this.actor.overriddenFields) {
			html.find(
				`input[name="${override}"],select[name="${override}"]`
			).each((i, el) => {
				el.disabled = true;
				el.dataset.tooltip = "FALLOUT.Actor.Warnings.ActiveEffectOverride";
			});
		}

		let menuSkills = [
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Strength",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "str");
				},
			},
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Perception",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "per");
				},
			},
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Endurance",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "end");
				},
			},
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Charisma",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "cha");
				},
			},
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Intelligence",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "int");
				},
			},
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Agility",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "agi");
				},
			},
			{
				icon: '<i class="fas fa-dice"></i>',
				label: "FALLOUT.TEMPLATES.Use_Luck",
				onClick: (event, target) => {
					this._onRightClickSkill(target.dataset?.itemId, "luc");
				},
			},
			{
				icon: '<i class="fas fa-trash" style="color:red"></i>',
				label: "FALLOUT.TEMPLATES.Delete",
				onClick: (event, target) => {
					this._onRightClickDelete(target.dataset?.itemId);
				},
			},
		];

		new foundry.applications.ux.ContextMenu.implementation(
			html.get(0), ".skill", menuSkills, {jQuery: false}
		);
	}

	async _onImmunityToggle(event) {
		event.preventDefault();
		const immunityType = $(event.currentTarget).data("immunityType");
		this.actor._toggleImmunity(immunityType);
	}

	async _onFindAnyFromCompendium(event) {
		event.preventDefault();
		new fallout.apps.ItemTypeMenu(this.actor).render(true);
	}

	async _onFindFromCompendium(event) {
		event.preventDefault();
		const itemType = event.currentTarget.dataset.type;
		new fallout.apps.ItemSelector(this.actor, {itemType}).render(true);
	}

	/**
	 * Handle creating a new Owned Item for the actor using initial data defined
	 * in the HTML dataset
	 * @param {Event} event	 The originating click event
	 * @private
	 */
	async _onItemCreate(event) {
		event.preventDefault();
		const header = event.currentTarget;
		// Get the type of item to create.
		const type = header.dataset.type;
		// Grab any data associated with this control.
		const data = foundry.utils.duplicate(header.dataset);
		// Initialize a default name.
		const name = `New ${type.capitalize()}`;
		// Prepare the item object.
		const itemData = {
			name: name,
			type: type,
			system: data,
		};
		// Remove the type from the dataset since it's in the itemData.type prop.
		delete itemData.system.type;
		// Finally, create the item!
		const newItem = await Item.create(itemData, { parent: this.actor });
		if (newItem) {
			newItem.sheet.render(true);
		}
	}

	async _onItemDelete(item) {
		if (item.type === "apparel" && item.system.powerArmor.isFrame) {
			const attachedItems = this.actor.items.filter(
				i => i.type === "apparel"
						&& i.system.powerArmor.frameId === item.id
			);

			const updateData = [];

			for (const attachedItem of attachedItems) {
				updateData.push({
					"_id": attachedItem._id,
					"system.powerArmor.frameId": "",
				});
			}

			if (updateData.length > 0) {
				await Item.updateDocuments(updateData, {parent: this.actor});

				if (this.actor.type === "character") {
					this.actor._calculateCharacterBodyResistance();
				}
			}
		}

		await item.delete();

		const frames = this.actor.items.filter(i =>
			i.type === "apparel"
					&& i.system.apparelType === "powerArmor"
					&& i.system.powerArmor.isFrame
		);

		for (const frame of frames) {
			frame.sheet.render(false);
		}

	}

	async _onRightClickDelete(itemId) {
		const item = this.actor.items.get(itemId);
		await item.delete();
	}

	_onRightClickSkill(itemId, attribute) {
		const item = this.actor.items.get(itemId);
		this._onRollSkill(
			item.name,
			item.system.value,
			this.actor.system.attributes[attribute].value,
			item.system.tag
		);
	}

	_onRollSkill(skillName, rank, attribute, tag) {
		fallout.Dialog2d20.createDialog({
			rollName: skillName,
			diceNum: 2,
			attribute: attribute,
			skill: rank,
			tag: tag,
			complication: parseInt(this.actor.system.complication),
		});
	}

	async _onItemSummary(event) {
		event.preventDefault();
		let li = $(event.currentTarget).parents(".item");
		let item = this.actor.items.get(li.data("itemId"));
		let moreInfo = "";

		if (item.system.effect && item.system.effect !== "") {
			moreInfo = await foundry.applications.ux.TextEditor.enrichHTML(
				item.system.effect,
				{
					secrets: item.isOwner,
					async: true,
				}
			);
		}
		else {
			moreInfo = await foundry.applications.ux.TextEditor.enrichHTML(
				item.system.description,
				{
					secrets: item.isOwner,
					async: true,
				}
			);
		}
		// Toggle summary
		if (li.hasClass("expanded")) {
			let summary = li.children(".item-summary");
			summary.slideUp(200, () => {
				summary.remove();
			});
		}
		else {
			let div = $(
				`<div class="item-summary"><div class="item-summary-wrapper"><div>${moreInfo}</div></div></div>`
			);
			li.append(div.hide());
			div.slideDown(200);
		}
		li.toggleClass("expanded");
	}

	async _onWeaponDamageRoll(event) {
		const li = $(event.currentTarget).parents(".item");
		const item = this.actor.items.get(li.data("item-id"));
		return item?.rollWeaponDamage();
	}

	async _onWeaponRoll(event) {
		const li = $(event.currentTarget).parents(".item");
		const item = this.actor.items.get(li.data("item-id"));
		return item?.rollWeaponAttack();
	}

	async _prepareButcheryMaterials(context) {
		context.butcheryMaterials = [];

		for (const material of ["common", "uncommon", "rare"]) {
			context.butcheryMaterials.push({
				label: game.i18n.localize(`FALLOUT.actor.inventory.materials.${material}`),
				key: `system.butchery.${material}`,
				value: this.actor.system.butchery[material] ?? 0,
			});
		}
	}

	async _prepareMaterials(context) {
		context.inventoryMaterials = [];

		for (const material of ["junk", "common", "uncommon", "rare"]) {
			context.inventoryMaterials.push({
				label: game.i18n.localize(`FALLOUT.actor.inventory.materials.${material}`),
				key: `system.materials.${material}`,
				value: this.actor.system.materials[material] ?? 0,
			});
		}
	}
}
