/**
 * Survival: Hunger, Thirst and Sleep following the game clock (core rules
 * pp. 190-192), condition checks over time jumps, and sleeping.
 * Mixed into FalloutActor (documents/FalloutActor.mjs).
 */
export default Base => class ActorSurvival extends Base {
	getLastConditionChanges() {
		return {
			hunger: this.system.conditions.lastChange.hunger,
			sleep: this.system.conditions.lastChange.sleep,
			thirst: this.system.conditions.lastChange.thirst,
		};
	}

	setLastConditionChanges(lastChanges) {
		this.updateSource({
			"system.conditions.lastChange.hunger": lastChanges.hunger,
			"system.conditions.lastChange.sleep": lastChanges.sleep,
			"system.conditions.lastChange.thirst": lastChanges.thirst,
		});
	}


	async _updateHunger(currentWorldTime) {
		// Cold weather halves the time of each Hunger step (core p.191-192).
		const pace = game.settings.get(SYSTEM_ID, "weather") === "cold" ? 0.5 : 1;
		let lastChange = this.system.conditions?.lastChanged?.hunger;

		let timeElapsed = currentWorldTime - Math.abs(lastChange);
		let changed = false;

		if (lastChange < 0 || timeElapsed <= 0) {
			return changed;
		}

		let hunger = this.system.conditions.hunger;
		let fatigue = this.system.conditions.fatigue;

		let keepChecking = true;
		while (keepChecking) {
			switch (hunger) {
				case CONFIG.FALLOUT.CONDITIONS.hunger.full:
					if (timeElapsed >= (CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Hunger] ${this.name} Full > Sated`);
						hunger = CONFIG.FALLOUT.CONDITIONS.hunger.sated;
						lastChange += (CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.hunger.sated:
					if (timeElapsed >= (CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Hunger] ${this.name} Sated > Peckish`);
						hunger = CONFIG.FALLOUT.CONDITIONS.hunger.peckish;
						lastChange += (CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.hunger.peckish:
					if (timeElapsed >= (CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Hunger] ${this.name} Peckish > Hungry`);
						hunger = CONFIG.FALLOUT.CONDITIONS.hunger.hungry;
						lastChange += (CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.hunger.hungry:
					if (timeElapsed >= (CONFIG.FALLOUT.SIXTEEN_HOURS_IN_SECONDS * pace)) {
						hunger = CONFIG.FALLOUT.CONDITIONS.hunger.starving;
						fallout.debug(`Condition Tracker: [Hunger] ${this.name} Hungry > Starving`);
						if (!this.isSleeping) {
							fallout.debug(
								`Condition Tracker: [Hunger] ${this.name} Fatigue ${fatigue} > ${fatigue + 1}`
							);
							fatigue++;
						}
						lastChange += (CONFIG.FALLOUT.SIXTEEN_HOURS_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.SIXTEEN_HOURS_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.hunger.starving:
					if (timeElapsed >= (CONFIG.FALLOUT.ONE_DAY_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Hunger] ${this.name} Starving`);
						if (!this.isSleeping) {
							fallout.debug(
								`Condition Tracker: [Hunger] ${this.name} Fatigue ${fatigue} > ${fatigue + 1}`
							);
							fatigue++;
						}
						lastChange += (CONFIG.FALLOUT.ONE_DAY_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.ONE_DAY_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				default:
					keepChecking = false;
			}
		}

		if (changed) {
			await this.update({
				"system.conditions.lastChanged.hunger": lastChange,
				"system.conditions.hunger": hunger,
				"system.conditions.fatigue": fatigue,

			});
		}

		return changed;
	}

	async _updateThirst(currentWorldTime) {
		// Hot weather halves the time of each Thirst step (core p.191-192).
		const pace = game.settings.get(SYSTEM_ID, "weather") === "hot" ? 0.5 : 1;
		let lastChange = this.system.conditions?.lastChanged?.thirst;

		let timeElapsed = currentWorldTime - Math.abs(lastChange);
		let changed = false;

		if (timeElapsed <= 0) {
			return changed;
		}

		let thirst = this.system.conditions.thirst;
		let fatigue = this.system.conditions.fatigue;

		let keepChecking = true;
		while (keepChecking) {
			switch (thirst) {
				case CONFIG.FALLOUT.CONDITIONS.thirst.quenched:
					if (timeElapsed >= (CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Thirst] ${this.name} Quenched > Hydrated`);
						thirst = CONFIG.FALLOUT.CONDITIONS.thirst.hydrated;
						lastChange += (CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.thirst.hydrated:
					if (timeElapsed >= (CONFIG.FALLOUT.TWO_HOURS_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Thirst] ${this.name} Hydrated > Thirsty`);
						thirst = CONFIG.FALLOUT.CONDITIONS.thirst.thirsty;
						lastChange += (CONFIG.FALLOUT.TWO_HOURS_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.TWO_HOURS_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.thirst.thirsty:
					if (timeElapsed >= (CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Thirst] ${this.name} Thirsty > Dehydrated`);
						thirst = CONFIG.FALLOUT.CONDITIONS.thirst.dehydrated;
						if (!this.isSleeping) {
							fallout.debug(
								`Condition Tracker: [Thirst] ${this.name} Fatigue ${fatigue} > ${fatigue + 1}`
							);
							fatigue++;
						}
						lastChange += (CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.thirst.dehydrated:
					if (timeElapsed >= (CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS * pace)) {
						fallout.debug(`Condition Tracker: [Thirst] ${this.name} Dehydrated`);
						if (!this.isSleeping) {
							fallout.debug(
								`Condition Tracker: [Thirst] ${this.name} Fatigue ${fatigue} > ${fatigue + 1}`
							);
							fatigue++;
						}
						lastChange += (CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS * pace);
						changed = true;
						timeElapsed -= (CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS * pace);
					}
					else {
						keepChecking = false;
					}
					break;
				default:
					keepChecking = false;
			}
		}

		if (changed) {
			await this.update({
				"system.conditions.lastChanged.thirst": lastChange,
				"system.conditions.thirst": thirst,
				"system.conditions.fatigue": fatigue,

			});
		}

		return changed;
	}

	async _updateSleep(currentWorldTime) {
		let lastChange = this.system.conditions?.lastChanged?.sleep;

		let timeElapsed = currentWorldTime - Math.abs(lastChange);
		let changed = false;

		if (timeElapsed <= 0) {
			return changed;
		}

		let sleep = this.system.conditions.sleep;
		let fatigue = this.system.conditions.fatigue;

		let keepChecking = true;
		const maxIterations = 100; // enough for a week of exhaustion steps (maxConditionCheckTimeJump)
		let iterations = 0;
		while (keepChecking) {
			iterations++;
			if (iterations > maxIterations) {
				fallout.error(`Condition Tracker: [Sleep] Actor ${this.name} exceeded maximum iterations.`);
				console.log(`currentWorldTime: ${currentWorldTime}`);
				console.log(`timeElapsed: ${timeElapsed}`);
				fallout.error(this.system.conditions);
				break;
			}
			switch (sleep) {
				case CONFIG.FALLOUT.CONDITIONS.sleep.rested:
					if (timeElapsed >= CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS) {
						fallout.debug(`Condition Tracker: [Sleep] ${this.name} Rested > Tired`);
						sleep = CONFIG.FALLOUT.CONDITIONS.sleep.tired;
						lastChange += CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS;
						changed = true;
						timeElapsed -= CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS;
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.sleep.tired:
					if (timeElapsed >= CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS) {
						fallout.debug(`Condition Tracker: [Sleep] ${this.name} Tired > Weary`);
						sleep = CONFIG.FALLOUT.CONDITIONS.sleep.weary;
						if (!this.isSleeping) {
							fatigue++;
						}
						lastChange += CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS;
						changed = true;
						timeElapsed -= CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS;
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.sleep.weary:
					if (timeElapsed >= CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS) {
						fallout.debug(`Condition Tracker: [Sleep] ${this.name} Weary > Exhausted`);
						sleep = CONFIG.FALLOUT.CONDITIONS.sleep.exhausted;
						if (!this.isSleeping) {
							fallout.debug(
								`Condition Tracker: [Sleep] ${this.name} Fatigue ${fatigue} > ${fatigue + 1}`
							);
							fatigue++;
						}
						lastChange += CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS;
						changed = true;
						timeElapsed -= CONFIG.FALLOUT.EIGHT_HOURS_IN_SECONDS;
					}
					else {
						keepChecking = false;
					}
					break;
				case CONFIG.FALLOUT.CONDITIONS.sleep.exhausted:
					if (timeElapsed >= CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS) {
						fallout.debug(`Condition Tracker: [Sleep] ${this.name} Exhausted`);
						if (!this.isSleeping) {
							fallout.debug(
								`Condition Tracker: [Sleep] ${this.name} Fatigue ${fatigue} > ${fatigue + 1}`
							);
							fatigue++;
						}
						lastChange += CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS;
						changed = true;
						timeElapsed -= CONFIG.FALLOUT.FOUR_HOURS_IN_SECONDS;
					}
					else {
						keepChecking = false;
					}
					break;
				default:
					keepChecking = false;
			}
		}

		if (changed) {
			await this.update({
				"system.conditions.lastChanged.sleep": lastChange,
				"system.conditions.sleep": sleep,
				"system.conditions.fatigue": fatigue,

			});
		}

		return changed;
	}

	/**
	 * @param {number} currentWorldTime
	 * @param {number} [delta]  How far the clock just moved (seconds)
	 */
	async checkConditions(currentWorldTime, delta = 0) {
		await this._checkForConditionTimeJumps(currentWorldTime, delta);

		let currentFatigue = this.system.conditions.fatigue;
		const hungerChanged = await this._updateHunger(currentWorldTime);
		const hungerFatigueChange = this.system.conditions.fatigue - currentFatigue;

		currentFatigue = this.system.conditions.fatigue;
		const thirstChanged = await this._updateThirst(currentWorldTime);
		const thirstFatigueChange = this.system.conditions.fatigue - currentFatigue;

		let sleepChanged = false;
		currentFatigue = this.system.conditions.fatigue;
		if (!this.isSleeping) {
			sleepChanged = await this._updateSleep(currentWorldTime);
		}
		const sleepFatigueChange = this.system.conditions.fatigue - currentFatigue;

		const fatigueChanged = hungerFatigueChange > 0 || thirstFatigueChange > 0;

		if (hungerChanged || thirstChanged || sleepChanged) {
			const chatData = {
				title: game.i18n.localize(
					"FALLOUT.CHAT_MESSAGE.condition-change.title"
				),
				body: game.i18n.format("FALLOUT.CHAT_MESSAGE.condition-change.body",
					{
						actorName: this.name,
						hungerLevel: CONFIG.FALLOUT.HUNGER_BY_NUMBER[this.system.conditions.hunger],
						thirstLevel: CONFIG.FALLOUT.THIRST_BY_NUMBER[this.system.conditions.thirst],
						sleepLevel: CONFIG.FALLOUT.SLEEP_BY_NUMBER[this.system.conditions.sleep],
					}
				),
				fatigue: this.system.conditions.fatigue,
				fatigueChanged,
				hungerFatigueChange,
				sleepFatigueChange,
				thirstFatigueChange,
			};

			fallout.chat.renderConditionChangeMessage(this, chatData);
		}
	}

	/**
	 * Hunger, Thirst and Sleep count time from their lastChanged stamps.
	 * A stamp never set (0) starts where this clock change started, so the
	 * change still counts. A single change bigger than the Max Time Jump
	 * setting (e.g. setting a new campaign date) is not counted: the stamps
	 * move to the new time.
	 */
	async _checkForConditionTimeJumps(currentWorldTime, delta = 0) {
		const maxJump = game.settings.get(SYSTEM_ID, "maxConditionCheckTimeJump")
			* CONFIG.FALLOUT.ONE_HOUR_IN_SECONDS;
		const tooBig = Math.abs(delta) > maxJump;
		const updateData = {};
		for (const condition of ["hunger", "sleep", "thirst"]) {
			const stamp = this.system.conditions.lastChanged?.[condition];
			const key = `system.conditions.lastChanged.${condition}`;
			if (tooBig) {
				fallout.log(`Condition Tracker: ${this.name} max time jump exceeded for ${condition}, updating lastChange value`);
				updateData[key] = currentWorldTime;
			}
			else if (!stamp) {
				updateData[key] = currentWorldTime - Math.max(0, delta);
			}
		}
		if (!foundry.utils.isEmpty(updateData)) {
			await this.update(updateData, { render: false });
		}
	}

	async sleep(hours, safe, hasActiveFatigue) {
		const currentSleepStatus = this.system.conditions?.sleep ?? 0;

		if (hasActiveFatigue) {
			fallout.debug(
				`Party Sleep: Actor ${this.name} has currently active fatigue sources`
			);
		}

		let currentFatigue = this.system.conditions?.fatigue ?? 0;
		let newFatigue = currentFatigue;

		let newSleepStatus = currentSleepStatus;
		let newWellRested = false;

		if (hours >= 8 && safe) {
			newWellRested = true;
		}

		if (hours >= 6) {
			newSleepStatus = CONFIG.FALLOUT.CONDITIONS.sleep.rested;

			// If there are active fatigue states we don't reset fatgue to zero
			newFatigue = hasActiveFatigue ? currentFatigue : 0;
		}
		else if (hours >= 1) {
			// One step back up, no further than tired (core p.192).
			if (newSleepStatus > CONFIG.FALLOUT.CONDITIONS.sleep.tired) {
				newSleepStatus--;
			}
		}

		const updateData = {
			"system.conditions.fatigue": newFatigue,
			"system.conditions.lastChanged.sleep": game.time.worldTime,
			"system.conditions.sleep": newSleepStatus,
			"system.conditions.wellRested": newWellRested,
		};

		await this.updateAddictions();

		if (newWellRested && this.isNotWellRested) {
			updateData["system.health.value"] = this.system.health.value + 2;
		}

		await this.update(updateData);
	}
};
