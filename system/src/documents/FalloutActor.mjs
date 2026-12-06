import ActorDerivedData from "./actor/ActorDerivedData.mjs";
import ActorItemUse from "./actor/ActorItemUse.mjs";
import ActorSurvival from "./actor/ActorSurvival.mjs";
import FalloutPerkManager from "../system/FalloutPerkManager.mjs";

/**
 * The system's Actor. Its methods are split by job: derived data, survival
 * and item use are mixed in from documents/actor/.
 */
export default class FalloutActor extends ActorItemUse(ActorSurvival(ActorDerivedData(Actor))) {

	isSleeping = false;

	constructor(object, options = {}) {
		super(object, options);
	}

	/**
	 * Update any settlement sheets that may be linked to the deleted Actor
	 *
	 * @static
	 * @param {*} actor
	 * @param {*} options
	 * @param {*} userId
	 */
	static async updateLinkedSettlementSheets(actor, options, userId) {
		if (!game.user.isGM) {
			return;
		}
		if (actor.type !== "npc") {
			return;
		}

		const settlementUuid = actor.system.settlement.uuid;

		if (settlementUuid === "") {
			return;
		}

		const settlement = await fromUuid(settlementUuid);
		if (settlement) {
			if (settlement.system.leader === actor.uuid) {
				await settlement.update({ "system.leader": "" });
				settlement.sheet.render(false);
			}
		}
	}

	get attributeTotals() {
		const totals = {
			bonus: 0,
			max: CONFIG.FALLOUT.DEFAULT_ATTRIBUTES_TOTAL,
			total: 0,
		};

		for (const key in this.system.attributes) {
			const attribute = this.system.attributes[key];

			totals.bonus += attribute.bonus;
			totals.max += attribute.bonus;
			totals.total += attribute.value + attribute.bonus;
		}

		totals.diff = totals.max - totals.total;

		return totals;
	}

	get deleteExhaustedConsumables() {
		return game.settings.get(SYSTEM_ID, "deleteExhaustedConsumables");
	}

	get isAlcoholic() {
		return this.system.conditions.alcoholic;
	}

	get isCreature() {
		return this.type === "creature";
	}

	get isNotCreature() {
		return !this.isCreature;
	}

	get isVehicle() {
		return this.type === "vehicle";
	}

	get isNotVehicle() {
		return !this.isVehicle;
	}

	get isNotRobot() {
		return !this.isRobot;
	}

	get isNotWellRested() {
		return !this.isWellRested;
	}

	get isPlayerCharacter() {
		return ["character", "robot"].includes(this.type);
	}

	get isRobot() {
		return this.type === "robot";
	}

	get isTinkeredWith() {
		return this.type === "robot" && this.system.conditions.tinkeredWith;
	}

	get isWellRested() {
		return this.type === "character" && this.system.conditions.wellRested;
	}

	get overriddenFields() {
		return Object.keys(
			foundry.utils.flattenObject(this.overrides)
		);
	}

	get ownerIsOffline() {
		return !this.ownerIsOnline;
	}

	get ownerIsOnline() {
		const onlineUsers = game.users.filter(
			user => !user.isGM && user.active
		);

		let hasActiveOwner = false;

		for (const user of onlineUsers) {
			if (this.ownership[user._id] === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
				|| this.ownership.default === CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER
			) {
				hasActiveOwner = true;
				break;
			}
		}

		return hasActiveOwner;
	}

	get shouldHaveSkillsAdded() {
		return ["character", "npc", "robot"].includes(this.type);
	}

	get useKgs() {
		return game.settings.get(SYSTEM_ID, "carryUnit") === "kgs";
	}

	// _initializeSource(source, options={}) {
	// 	source = super._initializeSource(source, options);
	// }

	incrementJunk() {
		const newJunk = this.system.materials.junk + 1;
		this.update({ "system.materials.junk": newJunk });
	}

	isFieldOverridden(fieldName) {
		return this.overriddenFields.includes(fieldName);
	}

	// Returns the current perk level, or zero if the player doesn't have the
	// perk (or can't have perks)
	//
	perkLevel(perkName) {
		if (!["character", "robot", "npc"].includes(this.type)) {
			return 0;
		}

		const perk = this.items.find(i => {
			const hasBabeleTranslation = i.flags?.babele?.hasTranslation === true;
			const nameToCompare = hasBabeleTranslation ? i.flags.babele.originalName : i.name;
			return i.type === "perk" && nameToCompare.toLowerCase() === perkName.toLowerCase();
		});

		return perk?.system?.rank?.value ?? 0;
	}

	prepareData() {
		super.prepareData();

		if (this.isPlayerCharacter) {
			this._preparePerkManager();
		}

		this.system.currency.caps = Math.round(this.system.currency.caps);
	}

	/**
	* @override
	* Augment the basic actor data with additional dynamic data. Typically,
	* you'll want to handle most of your calculated/derived data in this step.
	* Data calculated in this step should generally not exist in template.json
	* (such as ability modifiers rather than ability scores) and should be
	* available both inside and outside of character sheets (such as if an actor
	* is queried and has a roll executed directly from it).
	*/
	prepareDerivedData() {
		// Make separate methods for each Actor type (character, npc, etc.) to keep
		// things organized.
		const disableAutoDerivedStats = game.settings.get(
			SYSTEM_ID, "disableAutoDerivedStats"
		);

		if (!disableAutoDerivedStats && (this.type === "character" || this.type === "robot")) {
			this._calculateDefense();
			this._calculateInitiative();
			this._calculateMaxHp();
			this._calculateMeleeDamage();
			this._calculateNextLevelXp();
		}

		this._prepareCharacterData();
		this._prepareNpcData();
		this._prepareRobotData();
		this._prepareSettlementData();

		if (["character", "npc", "robot"].includes(this.type)) {
			const athletics = this.items.find(
				i => i.name.toLowerCase() === "athletics" && i.type === "skill"
			);

			const athleticsValue = athletics !== undefined
				? athletics.system.value
				: 0;

			this.system.unofficalSpeed =
				this.system.attributes.agi.value + athleticsValue;
		}
		else if (this.type === "creature") {
			this.system.unofficalSpeed =
				this.system.body.value + this.system.body.mod;
		}
	}

	/**
   * Override getRollData() that's supplied to rolls.
   */
	getRollData() {
		const data = super.getRollData();

		if (this.type === "character" || this.type === "robot") {
			this._getCharacterRollData(data);
		}

		if (this.type === "npc") {
			this._getNpcRollData(data);
		}

		return data;
	}

	/**
   * Prepare character roll data.
   */
	_getCharacterRollData(data) {
		// Copy the ability scores to the top level, so that rolls can use
		// formulas like `@str.mod + 4`.
		if (data.attributes) {
			for (let [k, v] of Object.entries(data.attributes)) {
				data[k] = foundry.utils.deepClone(v);
			}
		}

		// Add level for easier access, or fall back to 0.
		if (data.level) {
			data.lvl = data.level.value ?? 0;
		}
	}

	/**
   * Prepare NPC roll data.
   */
	_getNpcRollData(data) { }

	async _preCreate(data, options, user) {
		await super._preCreate(data, options, user);

		// If prototypeToken already exists in data then we are copying an
		// actor and really shouldn't mess with any values
		//
		if (data.prototypeToken) {
			return;
		}

		const update = {};

		const prototypeToken = {
			actorLink: false,
			disposition: CONST.TOKEN_DISPOSITIONS.HOSTILE,
			name: data.name, // Set token name to actor name
			sight: {
				enabled: true,
			},
			texture: foundry.utils.duplicate(this.prototypeToken.texture),
		};

		if (["character", "robot", "settlement"].includes(data.type)) {
			prototypeToken.actorLink = true;
			prototypeToken.disposition = CONST.TOKEN_DISPOSITIONS.FRIENDLY;
		}

		if (data.type === "scavenging_location") {
			prototypeToken.disposition = CONST.TOKEN_DISPOSITIONS.NEUTRAL;
		}

		update.prototypeToken = prototypeToken;

		if (!data.img) {
			const image = CONFIG.FALLOUT.DEFAULT_TOKENS[data.type] ?? undefined;

			if (image) {
				update.img = image;
				update.prototypeToken.texture = {
					src: image,
				};
			}
		}

		// Add Skills to Characters, NPCs and Robots
		if (this.shouldHaveSkillsAdded) {
			// If the Actor data already contains skill items then this is an
			// Actor being duplicated and we don't want to touch their
			// items at all
			//
			const alreadyHasSkills = Array.isArray(data.items)
				&& data.items.filter(i => i.type === "skill").length > 0;

			if (!alreadyHasSkills) {
				let packSkills =
					await game.packs.get("fallout.skills").getDocuments();

				update.items = this.items.map(i => i.toObject());

				packSkills.forEach(s => {
					update.items.push(s.toObject());
				});
			}
		}

		await this.updateSource(update);

		// Seed the lastUsed timestamp for consumables
		if (this.type === "character") {
			const currentWorldTime = game.time.worldTime;

			await this.updateSource({
				"system.conditions.lastChanged.hunger": currentWorldTime,
				"system.conditions.lastChanged.sleep": currentWorldTime,
				"system.conditions.lastChanged.thirst": currentWorldTime,
			});
		}

		if (this.type === "scavenging_location") {
			const categoryTableDefaults = game.settings.get(
				SYSTEM_ID, "scavengingCategoryTables"
			) ?? {};

			const scavengingLocationUpdate = {};

			for (const category of Object.keys(categoryTableDefaults)) {
				const key = `system.item_types.${category}.table`;
				scavengingLocationUpdate[key] = categoryTableDefaults[category];
			}

			await this.updateSource(scavengingLocationUpdate);
		}

	}

	_preparePerkManager() {
		this.perkManager = new FalloutPerkManager(this);

		// this.perkManager.setActorAttributes(
		// 	foundry.utils.duplicate(this.system.attributes)
		// );

		// const knownPerks = [];

		// for (const item of this.items) {
		// 	if (item.type === "perk") {
		// 		knownPerks.push({
		// 			identifier: item.name.slugify(),
		// 			rank: item.system.rank.value,
		// 		});
		// 	}
		// }

		// this.perkManager.setKnownPerks(knownPerks);

		// this.perkManager.setActorReadMagazines(
		// 	foundry.utils.duplicate(this.system.readMagazines)
		// );
	}

	async _toggleImmunity(type) {
		if (!["poison", "radiation"].includes(type)) {
			return;
		}

		const currentValue = this.system.immunities[type];
		const updateData = {};
		updateData[`system.immunities.${type}`] = !currentValue;
		this.update(updateData);
	}

	async rollAvailabilityCheck() {
		const luckDice = this.system.attributes?.luc?.value ?? 1;

		const formula = `${luckDice}dccs>=5`;
		let roll = new Roll(formula);

		let availabilityRoll = await roll.evaluate();

		fallout.Roller2D20.showDiceSoNice(availabilityRoll);

		const rarity = parseInt(roll.result);

		fallout.chat.renderGeneralMessage(
			this,
			{
				title: game.i18n.localize("FALLOUT.AvailabilityRoll.result.title"),
				body: game.i18n.format("FALLOUT.AvailabilityRoll.result.body", { rarity }),
			},
			"gm"
		);
	}

}

/** Settlement sheets drop an actor that is deleted. */
export function registerSettlementHooks() {
	Hooks.on("deleteActor", (actor, options, userId) => {
		FalloutActor.updateLinkedSettlementSheets(actor, options, userId);
	});
}
