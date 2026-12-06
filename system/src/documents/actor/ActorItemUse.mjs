/**
 * Using items: consuming food, drink and chems (addictions, chem doses),
 * dirty water, reading magazines and spending ammunition.
 * Mixed into FalloutActor (documents/FalloutActor.mjs).
 */
export default Base => class ActorItemUse extends Base {
	async consumeItem(item) {
		if (this.type !== "character") {
			return false;
		}

		if (item.system.quantity <= 0) {
			ui.notifications.warn(
				game.i18n.format(
					"FALLOUT.CHAT_MESSAGE.consumed.warn_none_available",
					{ itemName: item.name }
				)
			);

			return false;
		}

		let consumed = true;

		const consumableType = item.system.consumableType;

		const newQuantity = item.system.quantity - 1;

		const allUsed = newQuantity <= 0 ? true : false;

		const isFull = this.system.conditions.hunger === 0;

		if (consumableType === "food" && isFull) {
			ui.notifications.warn(
				game.i18n.localize("FALLOUT.CHAT_MESSAGE.consumed.food.warn_full")
			);

			return false;
		}

		const currentWorldTime = game.time.worldTime;

		const actorUpdateData = {};

		if (consumableType !== "other") {
			// Heal HP
			const hpHeal = item.system.hp ?? 0;

			if (hpHeal > 0) {
				let newHp = this.system.health.value + hpHeal;
				const cappedHp = Math.min(newHp, this.system.health.max);

				actorUpdateData["system.health.value"] = cappedHp;
			}

			// Heal Radiation
			const radiationHeal = item.system.radiation ?? 0;

			if (radiationHeal > 0) {
				let newRadiation = this.system.radiation - radiationHeal;
				const cappedRadiation = Math.max(newRadiation, 0);

				actorUpdateData["system.radiation"] = cappedRadiation;
			}

			if (consumableType === "beverage" && item.system.alcoholic) {

				let newIntoxication = this.system.conditions.intoxication + 1;
				actorUpdateData["system.conditions.intoxication"] = newIntoxication;

				// We don't need to roll for alcoholism if we are already an
				// alcoholic.
				//
				// Also, no need to roll a check unless we've had at least two
				// drinks this session, as that's the minimum possible dice that
				// can roll the required 2 effects.
				//
				if (!this.system.conditions.alcoholic && newIntoxication >= 2) {
					let formula = `${newIntoxication}dccs>=5`;
					let roll = new Roll(formula);

					let alcoholicRoll = await roll.evaluate();

					fallout.Roller2D20.showDiceSoNice(alcoholicRoll);

					if (parseInt(roll.result) >= 2) {
						actorUpdateData["system.conditions.alcoholic"] = true;
						actorUpdateData["system.conditions.intoxication"] = 1;

						fallout.chat.renderGeneralMessage(
							this,
							{
								title: game.i18n.localize("FALLOUT.CHAT_MESSAGE.alcoholic.title"),
								body: game.i18n.format("FALLOUT.CHAT_MESSAGE.alcoholic.body",
									{
										actorName: this.name,
										itemName: item.name,
									}
								),
							},
							"gm"
						);
					}
				}
			}

			if (consumableType !== "chem" && item.system.irradiated) {
				if (!(consumableType === "food" && isFull)) {
					const radDice = item.system.radiationDamage
						?? CONFIG.FALLOUT.DEFAULT_CONSUMABLE_RAD_DICE;

					let formula = `${radDice}dccs>=5`;
					let roll = new Roll(formula);

					let radiationDamageRoll = await roll.evaluate();

					fallout.Roller2D20.showDiceSoNice(radiationDamageRoll);

					const baseRadDamage = parseInt(roll.result);
					if (baseRadDamage > 0) {
						const radResistance = this.system.resistance?.radiation ?? 0;
						const radsTaken = Math.max(0, baseRadDamage - radResistance);

						const newRadiation = this.system.immunities.radiation
							? 0
							: this.system.radiation + radsTaken;

						if (newRadiation > 0) {
							actorUpdateData["system.radiation"] = newRadiation;

							fallout.chat.renderGeneralMessage(
								this,
								{
									title: game.i18n.localize("FALLOUT.CHAT_MESSAGE.radiation_from_consumable.title"),
									body: game.i18n.format("FALLOUT.CHAT_MESSAGE.radiation_from_consumable.body",
										{
											actorName: this.name,
											itemName: item.name,
											radsTaken,
										}
									),
								},
								"gm"
							);
						}
						else {
							fallout.chat.renderGeneralMessage(
								this,
								{
									title: game.i18n.localize("FALLOUT.CHAT_MESSAGE.radiation_from_consumable_resisted.title"),
									body: game.i18n.format("FALLOUT.CHAT_MESSAGE.radiation_from_consumable_resisted.body",
										{
											actorName: this.name,
											baseRadDamage,
											itemName: item.name,
										}
									),
								},
								"gm"
							);
						}
					}
				}
			}

			if (consumableType === "chem" && item.system.addictive) {
				const addictionName = item.system.consumableGroup !== ""
					? item.system.consumableGroup
					: item.name;

				const alreadyAddicted = await this.isAddictedToChem(addictionName);

				const chemId = item.name.slugify();
				const dosageKey = `system.chemDoses.${chemId}`;

				let scenes = item.system.duration === "lasting" ? 2 : 1;

				let newDosage = this.system.chemDoses[chemId]?.doses ?? 0;
				newDosage = alreadyAddicted ? 1 : newDosage + 1;

				const addictionNumberExceeded =
					newDosage >= item.system.addiction;

				if (addictionNumberExceeded && !alreadyAddicted) {
					let formula = `${newDosage}dccs>=5`;
					let roll = new Roll(formula);

					let addictedRoll = await roll.evaluate();

					fallout.Roller2D20.showDiceSoNice(addictedRoll);

					if (parseInt(roll.result) >= item.system.addiction) {
						newDosage = 1;

						// Automatically add Addiction item of the correct type
						// to the character
						//
						const addiction = (
							await fallout.compendiums.addictions()
						).find(
							a => a.name === addictionName
						);

						if (addiction) {
							this.createEmbeddedDocuments("Item", [addiction]);
						}
						else {
							fallout.warn(`Unable to fund addiction with the name ${addictionName}`);
						}

						fallout.chat.renderGeneralMessage(
							this,
							{
								title: game.i18n.localize("FALLOUT.CHAT_MESSAGE.addiction.title"),
								body: game.i18n.format(
									"FALLOUT.CHAT_MESSAGE.addiction.body",
									{
										actorName: this.name,
										itemName: addictionName,
									}
								),
							},
							"gm"
						);
					}
				}

				actorUpdateData[dosageKey] = {
					addiction: item.system.addiction,
					addictionName,
					doses: newDosage,
					id: chemId,
					name: item.name,
					scenes,
				};

			}
		}

		if (["beverage", "food"].includes(consumableType)) {
			if (!(consumableType === "food" && isFull)) {
				const currentThirst = parseInt(this.system.conditions.thirst) ?? 0;
				const thirstReduction = item.system.thirstReduction ?? 0;

				if (thirstReduction > 0) {
					actorUpdateData["system.conditions.lastChanged.thirst"] =
						currentWorldTime;
				}

				actorUpdateData["system.conditions.thirst"] =
					Math.max(currentThirst - thirstReduction, 0);

				if (item.system.providesCap) {
					actorUpdateData["system.currency.caps"] =
						this.system.currency.caps + 1;
				}
			}
		}

		if (consumableType === "food") {
			const currentHunger = parseInt(this.system.conditions.hunger) ?? 0;
			const hungerReduction = item.system.prepared ? 2 : 1;

			actorUpdateData["system.conditions.lastChanged.hunger"] =
				currentWorldTime;

			actorUpdateData["system.conditions.hunger"] =
				Math.max(currentHunger - hungerReduction, 0);
		}

		await this.update(actorUpdateData);

		if (consumed) {
			fallout.chat.renderConsumptionMessage(
				this,
				{
					title: game.i18n.localize(
						`FALLOUT.CHAT_MESSAGE.consumed.${consumableType}.title`
					),
					body: game.i18n.format("FALLOUT.CHAT_MESSAGE.consumed.body",
						{
							actorName: this.name,
							itemName: item.name,
						}
					),
					effect: item.system.effect,
					gainedCap: item.system.providesCap,
					showHungerAndThirst: ["beverage", "food"].includes(consumableType),
					hunger: this.system.conditions.hunger,
					thirst: this.system.conditions.thirst,
				}
			);

			if (allUsed && this.deleteExhaustedConsumables) {
				await item.delete();
			}
			else {
				await item.update({
					"system.quantity": Math.max(0, newQuantity),
				});
			}

			return allUsed;
		}
		else {
			return false;
		}
	}

	async drinkDirtyWater() {
		if (this.type !== "character") {
			return false;
		}

		const currentWorldTime = game.time.worldTime;

		const actorUpdateData = {};

		let newHp = this.system.health.value + 2;
		const cappedHp = Math.min(newHp, this.system.health.max);

		actorUpdateData["system.health.value"] = cappedHp;

		const currentThirst = parseInt(this.system.conditions.thirst) ?? 0;
		const thirstReduction = 1;

		actorUpdateData["system.conditions.lastChanged.thirst"] =
			currentWorldTime;

		actorUpdateData["system.conditions.thirst"] =
			Math.max(currentThirst - thirstReduction, 0);

		let formula = "1dccs>=5";
		let roll = new Roll(formula);

		let radiationDamageRoll = await roll.evaluate();

		fallout.Roller2D20.showDiceSoNice(radiationDamageRoll);

		const baseRadDamage = parseInt(roll.result);
		if (baseRadDamage > 0) {
			const radResistance = this.system.resistance?.radiation ?? 0;
			const radsTaken = Math.max(0, baseRadDamage - radResistance);

			const newRadiation = this.system.immunities.radiation
				? 0
				: this.system.radiation + radsTaken;

			if (radsTaken > 0) {
				actorUpdateData["system.radiation"] = newRadiation;

				fallout.chat.renderGeneralMessage(
					this,
					{
						title: game.i18n.localize("FALLOUT.CHAT_MESSAGE.radiation_from_consumable.title"),
						body: game.i18n.format("FALLOUT.CHAT_MESSAGE.radiation_from_dirty_water.body",
							{
								actorName: this.name,
								radsTaken,
							}
						),
					},
					"gm"
				);
			}
			else {
				fallout.chat.renderGeneralMessage(
					this,
					{
						title: game.i18n.localize("FALLOUT.CHAT_MESSAGE.radiation_from_consumable_resisted.title"),
						body: game.i18n.format("FALLOUT.CHAT_MESSAGE.radiation_from_dirty_water_resisted.body",
							{
								actorName: this.name,
								baseRadDamage,
							}
						),
					},
					"gm"
				);
			}
		}

		await this.update(actorUpdateData);

		fallout.chat.renderConsumptionMessage(
			this,
			{
				title: game.i18n.localize(
					"FALLOUT.CHAT_MESSAGE.consumed.beverage.title"
				),
				body: game.i18n.format("FALLOUT.CHAT_MESSAGE.consumed_dirty_water.body",
					{
						actorName: this.name,
					}
				),
				showHungerAndThirst: true,
				hunger: this.system.conditions.hunger,
				thirst: this.system.conditions.thirst,
			}
		);
	}

	async isAddictedToChem(addictionName) {
		const addiction = this.items.filter(
			i => i.type === "addiction"
		).find(
			i => i.name === addictionName
		);

		return addiction ? true : false;
	}


	async readMagazine(item) {
		if (!this.isPlayerCharacter) {
			return;
		}

		const compendiumVersion =
			(await fallout.compendiums.books_and_magz(false)).find(
				i => i.name.slugify() === item.name.slugify()
			);

		if (!compendiumVersion) {
			return ui.notifications.error(
				game.i18n.format(
					"FALLOUT.ERRORS.UnableToFindCompendiumVersionOfItem",
					{
						itemType: item.type,
						name: item.name,
					}
				)
			);
		}

		if (item.system.uses.value >= item.system.uses.max) {
			return ui.notifications.warn(
				game.i18n.localize("FALLOUT.ERRORS.MagazineUsedMaximumTimes")
			);
		}

		const itemUpdate = {
			"system.uses.value": item.system.uses.value + 1,
			"system.read": true,
		};

		// Roll to see if this benefit can be used one extra time if the
		// character has the Comprehension perk
		//
		const comprehensionLevel = this.perkLevel("comprehension");
		let comprehensionSuccess = false;
		if (comprehensionLevel > 0
			&& item.system.uses.max < CONFIG.FALLOUT.DEFAULT_MAX_MAGAZINE_USES
		) {
			const comprehensionDice = CONFIG.FALLOUT.DEFAULT_COMPREHENSION_DICE;

			let formula = `${comprehensionDice}dccs>=5`;
			let roll = new Roll(formula);

			let comprehensionRoll = await roll.evaluate();

			fallout.Roller2D20.showDiceSoNice(comprehensionRoll);

			const result = parseInt(roll.result);
			if (result > 0) {
				comprehensionSuccess = true;
				itemUpdate["system.uses.max"] = item.system.uses.max + 1;
			}
		}

		item.update(itemUpdate);

		const readMagazines = this.system.readMagazines ?? [];

		if (!readMagazines.includes(compendiumVersion.uuid)) {
			readMagazines.push(compendiumVersion.uuid);
		}

		fallout.chat.renderReadMagazineMessage(
			this,
			{
				title: game.i18n.localize(
					"FALLOUT.CHAT_MESSAGE.readMagazine.title"
				),
				body: game.i18n.format("FALLOUT.CHAT_MESSAGE.readMagazine.body",
					{
						actorName: this.name,
						itemName: item.name,
					}
				),
				benefit: item.system.effect,
				comprehensionSuccess,
			}
		);

		this.update({"system.readMagazines": readMagazines});
	}

	// Reduce Ammo
	async reduceAmmo(ammoName = "", roundsToUse = 0) {
		const [ammoItems, shotsAvailable] = this._getAvailableAmmoType(ammoName);

		if (shotsAvailable <= 0) {
			return;
		}

		for (const ammoItem of ammoItems) {
			if (roundsToUse === 0) {
				break;
			}

			const currentShots = ammoItem.system.shots.current;
			const currentCharges = ammoItem.system.charges.current;
			const quantity = ammoItem.system.quantity;

			const max = ammoItem.system.shots.max > 0
				? ammoItem.system.shots.max
				: 1;

			const shotsAvailable = ((quantity - 1) * max) + currentShots;

			let newCurrentShots = currentShots;
			let newCurrentCharges = currentCharges;
			let newQuantity = ammoItem.system.quantity;

			if (roundsToUse >= shotsAvailable) {
				roundsToUse -= shotsAvailable;

				this.deleteEmbeddedDocuments("Item", [ammoItem._id]);
				continue;
			}
			else {
				newCurrentShots -= roundsToUse;

				if (newCurrentShots <= 0) {
					const overflow = Math.abs(newCurrentShots);
					const usedQuantity = Math.floor(overflow / max) + 1;

					newQuantity -= usedQuantity;
					newCurrentShots = max - (overflow % max);

					if (ammoItem.system.fusionCore) {
						newCurrentCharges = Math.min(
							ammoItem.system.charges.max,
							Math.ceil(newCurrentShots / 50)
						);
					}
				}

				roundsToUse = 0;
			}

			await this.updateEmbeddedDocuments("Item", [{
				"_id": ammoItem._id,
				"system.charges.current": newCurrentCharges,
				"system.shots.current": newCurrentShots,
				"system.quantity": newQuantity,
			}]);
		}
	}

	async updateAddictions() {
		const updateData = {};

		if (this.isAlcoholic) {
			updateData["system.conditions.intoxication"] = 0;
		}

		for (const doseKey in this.system.chemDoses) {
			const dose = this.system.chemDoses[doseKey];

			const isAddicted = await this.isAddictedToChem(
				dose.addictionName
			);

			const scenesRemaining = dose.scenes - 1;

			if (isAddicted) {
				if (scenesRemaining <= 0) {
					updateData[`system.chemDoses.${doseKey}`] = _del;
				}
				else {
					dose.scenes = scenesRemaining;
					updateData[`system.chemDoses.${doseKey}`] = dose;
				}
			}
			else {
				updateData[`system.chemDoses.${doseKey}`] = dose;
			}
		}

		this.update(updateData);
	}

	async resetChemDoses() {
		const updateData = {};

		for (const chemId in this.system.chemDoses) {
			updateData[`system.chemDoses.${chemId}`] = _del;
		}

		this.update(updateData);
	}
};
