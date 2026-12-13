/**
 * Derived data for each actor type: encumbrance, body resistances, defense,
 * initiative, HP, melee damage, next-level XP, robot and settlement data.
 * Mixed into FalloutActor (documents/FalloutActor.mjs).
 */
export default Base => class ActorDerivedData extends Base {
	/**
   * Prepare Character type specific data
   */

	// CHARACTER
	_prepareCharacterData() {
		if (!["character"].includes(this.type)) {
			return;
		}

		this._calculateCharacterBodyResistance();
		this._calculateEncumbrance();
	}

	_calculateEncumbrance() {
		let strWeight = parseInt(this.system.attributes.str.value) * 10;
		if (this.useKgs) {
			strWeight = Math.round(fallout.utils.lbsToKgs(strWeight));
		}

		this.system.carryWeight.base = strWeight + parseInt(
			game.settings.get(SYSTEM_ID, "carryBase")
		);

		this.system.carryWeight.value =
			this.system.carryWeight.base + parseInt(this.system.carryWeight.mod);

		this.system.carryWeight.total = this._getItemsTotalWeight();

		this.system.encumbranceLevel = 0;
		if (this.system.carryWeight.total > this.system.carryWeight.value) {
			let dif = this.system.carryWeight.total - this.system.carryWeight.value;
			this.system.encumbranceLevel = Math.ceil(dif / 50);
		}
	}

	_calculateCharacterBodyResistance() {
		//  ! CHECK for the OUTFIT
		// Prep Body Locations
		let outfittedLocations = {};
		for (let [k] of Object.entries(
			this.system.body_parts
		)) {
			outfittedLocations[k] = false;
		}

		// ! CHECK POWER ARMOR PIECES
		for (let [k, v] of Object.entries(outfittedLocations)) {
			if (!v) {
				let pow = this.items.find(
					i => i.type === "apparel"
						&& i.system.apparelType === "powerArmor"
						&& i.system.equipped
						&& i.system.powerArmor.powered
						&& i.system.powerArmor.isFrame === false
						&& i.system.location[k] === true
						&& i.system.stashed === false
				);
				if (pow && !outfittedLocations[k]) {
					outfittedLocations[k] = foundry.utils.duplicate(pow.toObject());
				}
			}
		}

		// ! CHECK ARMOR PIECES
		for (let [k, v] of Object.entries(outfittedLocations)) {
			if (!v) {
				let armor = this.items.find(
					i => i.type === "apparel"
						&& i.system.apparelType === "armor"
						&& i.system.equipped
						&& i.system.location[k] === true
						&& i.system.stashed === false
				);
				if (armor && !outfittedLocations[k]) {
					outfittedLocations[k] = foundry.utils.duplicate(armor.toObject());
				}
			}
		}

		// ! CHECK OUTFIT
		if (!outfittedLocations.torso
			&& !outfittedLocations.armR
			&& !outfittedLocations.armL
			&& !outfittedLocations.legL
			&& !outfittedLocations.legR
		) {
			let outfit = this.items.find(
				i =>
					i.type === "apparel"
					&& i.system.apparelType === "outfit"
					&& i.system.equipped
			);
			if (outfit) {
				for (let [k, v] of Object.entries(outfit.system.location)) {
					if (v) {
						outfittedLocations[k] = foundry.utils.duplicate(outfit.toObject());
					}
				}
			}
		}

		// ! CHECK HEADGEAR
		if (!outfittedLocations.head) {
			let headgear = this.items.find(i => i.type === "apparel"
				&& i.system.apparelType === "headgear"
				&& i.system.equipped
			);

			if (headgear) {
				outfittedLocations.head = foundry.utils.duplicate(headgear.toObject());
			}
		}

		// ! ADD CLOTHING VALUES
		let clothing = this.items.find(
			i =>
				i.type === "apparel"
				&& i.system.apparelType === "clothing"
				&& i.system.equipped
		);

		if (clothing) {
			for (let [k, v] of Object.entries(clothing.system.location)) {
				if (outfittedLocations[k] && v) {
					outfittedLocations[k].name += ` over ${clothing.name}`;
					outfittedLocations[k].system.resistance.physical = Math.max(
						parseInt(outfittedLocations[k].system.resistance.physical),
						parseInt(clothing.system.resistance.physical)
					);
					outfittedLocations[k].system.resistance.energy = Math.max(
						parseInt(outfittedLocations[k].system.resistance.energy),
						parseInt(clothing.system.resistance.energy)
					);
					outfittedLocations[k].system.resistance.radiation = Math.max(
						parseInt(outfittedLocations[k].system.resistance.radiation),
						parseInt(clothing.system.resistance.radiation)
					);
				}
				else if (!outfittedLocations[k] && v) {
					outfittedLocations[k] = foundry.utils.duplicate(clothing.toObject());
				}
			}
		}

		// ! SET BODY PARTS TO OUTFIT ADD CHARACTER BONUSES
		for (let [k, bodyPart] of Object.entries(this.system.body_parts)) {
			// Armor can't provide poison resistance, so this should always be
			// set to the base character resistance
			//
			bodyPart.resistance.poison = parseInt(this.system.resistance.poison);

			if (outfittedLocations[k]) {
				bodyPart.resistance.physical =
					parseInt(outfittedLocations[k].system.resistance.physical)
					+ parseInt(this.system.resistance.physical);
				bodyPart.resistance.energy =
					parseInt(outfittedLocations[k].system.resistance.energy)
					+ parseInt(this.system.resistance.energy);
				bodyPart.resistance.radiation =
					parseInt(outfittedLocations[k].system.resistance.radiation)
					+ parseInt(this.system.resistance.radiation);
			}
			else {
				bodyPart.resistance.physical = parseInt(this.system.resistance.physical);
				bodyPart.resistance.energy = parseInt(this.system.resistance.energy);
				bodyPart.resistance.radiation = parseInt(this.system.resistance.radiation);
			}
		}
		// ADD OUTFITED LIST FOR DISPLAY
		this.system.outfittedLocations = outfittedLocations;
	}

	_calculateDefense() {
		const defense = this.system.attributes.agi.value <= 8 ? 1 : 2;

		this.system.defense.value = defense + this.system.defense.bonus;
	}

	_calculateInitiative() {
		this.system.initiative.value = this.system.attributes.per.value
			+ this.system.attributes.agi.value
			+ this.system.initiative.bonus;
	}

	_calculateMaxHp() {
		const currentLevel = parseInt(this.system.level.value);

		this.system.health.max = this.system.attributes.end.value
			+ this.system.attributes.luc.value
			+ currentLevel - 1
			- this.system.radiation
			+ this.system.health.bonus;

		if (this.isWellRested || this.isTinkeredWith) {
			this.system.health.max += 2;
		}

		this.system.health.value = Math.min(
			this.system.health.value,
			this.system.health.max
		);
	}

	_calculateMeleeDamage() {
		const strength = this.system.attributes.str.value;

		let meleeDamage = 0;

		if (strength <= 8 && strength >= 7) {
			meleeDamage = 1;
		}
		else if (strength <= 10 && strength >= 9) {
			meleeDamage = 2;
		}
		else if (strength >= 11) {
			meleeDamage = 3;
		}

		this.system.meleeDamage.value =
			meleeDamage + this.system.meleeDamage.bonus;
	}

	_calculateNextLevelXp() {
		const disableAutoXpTarget = game.settings.get(
			SYSTEM_ID, "disableAutoXpTarget"
		);

		if (disableAutoXpTarget) {
			return;
		}

		const currentLevel = parseInt(this.system.level.value);

		let nextLevelXp = 0;
		if (currentLevel > 0) {
			const nextLevel = currentLevel + 1;

			nextLevelXp = nextLevel * currentLevel / 2 * 100;
		}

		this.system.level.nextLevelXP = nextLevelXp;
	}

	_prepareRobotData() {
		if (this.type !== "robot") {
			return;
		}

		this._calculateRobotBodyResistance();

		this.system.favoriteWeapons = this.items.filter(
			i => i.type === "weapon" && i.system.favorite
		);

		this.system.equippedRobotMods = this.items.filter(
			i => i.type === "robot_mod" && i.system.equipped
		).slice(0, 3);

		let robotArmors = this.items.filter(i => {
			return i.type === "robot_armor";
		});

		let _robotArmorsCarryModifier = 0;
		for (let i of robotArmors) {
			if (i.system.equipped && !i.system.stashed) {
				_robotArmorsCarryModifier += parseInt(i.system.carry);
			}
		}
		this.system.carryWeight.base +=
			parseInt(game.settings.get(SYSTEM_ID, "carryBaseRobot")) + _robotArmorsCarryModifier;

		this.system.carryWeight.value =
			parseInt(this.system.carryWeight.base) + parseInt(this.system.carryWeight.mod);

		this.system.carryWeight.total = this._getItemsTotalWeight();
		this.system.encumbranceLevel = 0;
		if (this.system.carryWeight.total > this.system.carryWeight.value) {
			let diff = this.system.carryWeight.total - this.system.carryWeight.value;
			this.system.encumbranceLevel = Math.ceil(diff / 50);
		}
	}

	_prepareSettlementData() {
		if (this.type !== "settlement") {
			return;
		}

		this.system.storage.base =
			parseInt(game.settings.get(SYSTEM_ID, "baseSettlementStorage"));

		this.system.storage.value =
			parseInt(this.system.storage.base) + parseInt(this.system.storage.mod);

		this.system.people.max = 0;
		if (this.system.leader !== "") {
			const leader = fromUuidSync(this.system.leader);

			this.system.people.max = parseInt(leader.system.attributes.cha.value) + 10;
		}

		const settlers = game.actors.filter(a => CONFIG.FALLOUT.SETTLER_TYPES.includes(a.type)
			&& a.system.settlement?.uuid === this.uuid
		);

		const people = this.system.people.value =
			settlers.length + this.system.people.mod;

		// robots need no food, water or bed (they still count for defense)
		const robots = settlers.filter(
			a => a.type === "robot" || a.system.bodyType === "robot"
		).length;

		let happiness = 10;
		for (const attribute of ["beds", "defense", "food", "water"]) {
			this.system[attribute].min = attribute === "defense"
				? people
				: Math.max(0, people - robots);
			if (this.system[attribute].value < people) {
				happiness--;
			}
		}

		this.system.happiness.value = happiness;
		this.system.happiness.total = this.system.happiness.value + this.system.happiness.mod;

		if (this.system.happiness.total < 1) {
			this.system.happiness.total = 1;
		}
		if (this.system.happiness.total > 20) {
			this.system.happiness.total = 20;
		}

		this.system.storage.total = this._getItemsTotalWeight();
	}

	_calculateRobotBodyResistance() {
		let outfittedLocations = {};
		for (let [k] of Object.entries(
			this.system.body_parts
		)) {
			outfittedLocations[k] = false;
		}

		// ADD ROBOT ARMOR
		for (let [k, v] of Object.entries(outfittedLocations)) {
			if (!v) {
				let armor = this.items.find(i => i.type === "robot_armor"
					&& i.system.apparelType === "armor"
					&& i.system.equipped
					&& i.system.location[k] === true
				);

				if (armor && !outfittedLocations[k]) {
					outfittedLocations[k] = foundry.utils.duplicate(armor.toObject());
				}
			}
		}
		// ADD PLATING AND RESISTANCE BONUSES
		let plating = this.items.find(i => i.type === "robot_armor"
			&& i.system.apparelType === "plating"
			&& i.system.equipped
		);

		if (plating) {
			for (let [k, v] of Object.entries(plating.system.location)) {
				if (outfittedLocations[k] && v) {
					outfittedLocations[k].name += ` over ${plating.name}`;
					outfittedLocations[k].system.resistance.physical =
						parseInt(outfittedLocations[k].system.resistance.physical)
						+ parseInt(plating.system.resistance.physical);
					outfittedLocations[k].system.resistance.energy =
						parseInt(outfittedLocations[k].system.resistance.energy)
						+ parseInt(plating.system.resistance.energy);
					outfittedLocations[k].system.resistance.radiation =
						parseInt(outfittedLocations[k].system.resistance.radiation)
						+ parseInt(plating.system.resistance.radiation);
				}
				else if (!outfittedLocations[k] && v) {
					outfittedLocations[k] = foundry.utils.duplicate(plating.toObject());
				}
			}
		}

		// ! SET BODY PARTS TO OUTFIT AND ADD CHARACTER BONUSES
		for (let [k, bodyPart] of Object.entries(this.system.body_parts)) {
			if (outfittedLocations[k]) {
				bodyPart.resistance.physical =
					parseInt(outfittedLocations[k].system.resistance.physical)
					+ parseInt(this.system.resistance.physical);
				bodyPart.resistance.energy =
					parseInt(outfittedLocations[k].system.resistance.energy)
					+ parseInt(this.system.resistance.energy);
				bodyPart.resistance.radiation =
					parseInt(outfittedLocations[k].system.resistance.radiation)
					+ parseInt(this.system.resistance.radiation);
			}
			else {
				bodyPart.resistance.physical = parseInt(this.system.resistance.physical);
				bodyPart.resistance.energy = parseInt(this.system.resistance.energy);
				bodyPart.resistance.radiation = parseInt(this.system.resistance.radiation);
			}
		}
		// ADD OUTFITED LIST FOR DISPLAY
		this.system.outfittedLocations = outfittedLocations;
	}

	_getAvailableAmmoType(name) {
		const ammoItems = this.items.filter(
			i => i.name === name && i.type === "ammo"
		);

		// Ensure we always use the ammo item with the least amount of shots
		// remaining first.
		ammoItems.sort((a, b) => {
			const aTotalShots =
				((a.system.quantity - 1) * a.system.shots.max) + a.system.shots.current;

			const bTotalShots =
				((b.system.quantity - 1) * b.system.shots.max) + b.system.shots.current;

			if (aTotalShots > bTotalShots) {
				return 1;
			}
			else if (bTotalShots > aTotalShots) {
				return -1;
			}
			else {
				return 0;
			}
		});

		let shotsAvailable = 0;

		if (ammoItems) {
			shotsAvailable = ammoItems.reduce(
				(accumulator, ammoItem) => {
					const maxShots = ammoItem.system.shots.max;
					const currentShots = ammoItem.system.shots.current;
					const reserveQuantity = ammoItem.system.quantity - 1;

					const shots = currentShots + (reserveQuantity * maxShots);

					return accumulator + shots;
				},
				0
			);
		}

		return [ammoItems, shotsAvailable];
	}

	// Calculate Total Weight Of Items
	_getItemsTotalWeight() {
		let physicalItems = this.items.filter(i => {
			return !i.system.stashed && i.system.weight != null;
		});
		// remove powered powerArmor pieces for characters
		if (this.type === "character") {
			physicalItems = physicalItems.filter(i => {
				if (i.system.apparelType === "powerArmor") {
					return !i.system.powerArmor.powered;
				}
				else {
					return true;
				}
			});
		}
		else if (this.isCreature) {
			// remove butchery items from calculation
			physicalItems = physicalItems.filter(i => {
				if (i.type === "consumable") {
					return !i.system.butchery;
				}
				else {
					return true;
				}
			});
		}

		let physicalItemsMap = physicalItems.map(i => i.toObject());

		let junkWeight = this.system.materials.junk * 2;
		let materialWeight = 0;
		for (const material of ["common", "uncommon", "rare"]) {
			materialWeight += this.system.materials[material] ?? 0;
		}

		if (this.useKgs) {
			junkWeight = fallout.utils.lbsToKgs(junkWeight);
			materialWeight = fallout.utils.lbsToKgs(materialWeight);
		}

		let itemsWeight = 0;

		for (let i of physicalItemsMap) {
			let itemWeight = parseFloat(i.system.weight);
			itemWeight = isNaN(itemWeight) ? 0 : itemWeight;

			let itemQuantity = parseFloat(i.system.quantity);
			itemQuantity = isNaN(itemQuantity) ? 0 : itemQuantity;

			if (i.system.isJunk) {
				junkWeight += itemWeight * itemQuantity;
			}
			else {
				itemsWeight += itemWeight * itemQuantity;
			}
		}

		if (this.perkLevel("Pack Rat") > 0) {
			// Junk counts as half weight for players with the "Pack Rat"
			// perk
			junkWeight /= 2;
		}

		const totalWeight = itemsWeight + junkWeight + materialWeight;

		return parseFloat(totalWeight.toFixed(2));
	}

	/**
   * Prepare NPC type specific data.
   */
	_prepareNpcData() {
		if (!["creature", "npc", "vehicle"].includes(this.type)) {
			return;
		}

		const disableAutoXpReward = game.settings.get(
			SYSTEM_ID, "disableAutoXpReward"
		);

		if (disableAutoXpReward) {
			return;
		}

		this.system.level.rewardXP = fallout.utils.calculateXpReward(
			this.system.level.value,
			this.system.category
		);

		if (this.isCreature || this.isVehicle) {
			this.system.carryWeight.total = this._getItemsTotalWeight();
		}
		else {
			this._calculateEncumbrance();
		}

		if (this.isVehicle) {
			if (this.system.vehicleQuality.cargo_x.value) {
				this.system.carryWeight.base = this.system.vehicleQuality.cargo_x.rank;
			}
			else {
				this.system.carryWeight.base = 0;
			}
		}

	}
};
