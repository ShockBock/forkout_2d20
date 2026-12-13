import { RollerPanel } from "./RollerPanel.mjs";

/** Highest Damage and Extra Dice the panels' counters reach. */
const MAX_DAMAGE = 99;
const MAX_EXTRA_DICE = 9;

/** Width of the dice panels on screen (their artwork is 1024 px wide). */
const PANEL_WIDTH = 560;

/** The actor a dialog's actor UUID points at (an Actor, or a Scene token's actor). */
function actorOf(uuid) {
	if (!uuid) {
		return null;
	}
	if (uuid.startsWith("Actor")) {
		return fromUuidSync(uuid);
	}
	if (uuid.startsWith("Scene")) {
		return fromUuidSync(uuid)?.actor ?? null;
	}
	return null;
}

const { DialogV2 } = foundry.applications.api;

/**
 * The CD roll, on a panel: the gun panel (weapons with a Fire Rate), the
 * damage panel (other weapons), or the combat dice panel (plain dice).
 */
export class DialogD6 extends DialogV2 {

	constructor({ rollName, diceNum, actor, weapon, falloutRoll, content, width, panelLimits }) {
		super({
			window: { title: rollName },
			classes: panelLimits ? ["dice-icon", "forkout-roller-app"] : ["dice-icon"],
			position: { width },
			content,
			buttons: [{
				action: "roll",
				label: "ROLL",
				icon: "fas fa-check",
				default: !!panelLimits,
				callback: () => this.roll(),
			}],
		});
		this.rollName = rollName;
		this.diceNum = diceNum;
		this.actor = actor;
		this.weapon = weapon;
		this.falloutRoll = falloutRoll;
		this.panelLimits = panelLimits;
	}

	/**
	 * How far a weapon's Fire Rate dial can go: the weapon's Fire Rate (with
	 * its mods), and no more extra shots than the ammo carried pays for
	 * (ammo per shot each; a Gatling burst of +2 CD costs one shot's worth).
	 * @returns {{max: number, weapon: number, ammo: number|null}}
	 */
	static fireRateLimit(weapon, actorUuid) {
		const rate = Math.max(0, parseInt(weapon?.system?.fireRate) || 0);
		const result = { max: rate, weapon: rate, ammo: null };
		if (!game.settings.get(SYSTEM_ID, "automaticAmmunitionCalculation") || !weapon?.system?.ammo) {
			return result;
		}
		const actor = actorOf(actorUuid);
		if (!actor || !["character", "robot", "vehicle"].includes(actor.type)) {
			return result;
		}
		const [ammoItems, shotsAvailable] = actor._getAvailableAmmoType(weapon.system.ammo);
		const perStep = Math.max(1, parseInt(weapon.system.ammoPerShot) || 1);
		result.ammo = ammoItems ? Math.floor((shotsAvailable ?? 0) / perStep) : 0;
		result.max = Math.min(rate, result.ammo);
		return result;
	}

	_onRender(context, options) {
		super._onRender(context, options);
		if (this.panelLimits) {
			new RollerPanel($(this.element), this.panelLimits).activate();
			$(this.element).on("click", ".fr-roll", () => {
				this.element.querySelector('button[data-action="roll"]')?.click();
			});
		}
	}

	async roll() {
		const me = this;
		const html = $(this.element);
		const panelLimits = this.panelLimits;
		{
			let extraDiceNum = parseInt(html.find(".extra-dice")[0]?.value ?? 0);
			let fireRate = parseInt(html.find(".fire-rate")[0]?.value ?? 0);
			let diceNum = parseInt(html.find(".damage-dice")[0]?.value ?? 1);

			me.weapon = me.weapon?.constructor.name === "Object"
				? await fromUuid(me.weapon.uuid)
				: me.weapon;

			const gatlingWeapon = me.weapon?.hasWeaponQuality("gatling") ?? false;
			let multiplier = gatlingWeapon ? 2 : 1;

			if (!diceNum) {
				diceNum = me.diceNum;
			}

			if (fireRate && fireRate > 0) {
				diceNum += (fireRate * multiplier);
			}

			let additionalAmmo = 0;
			// CHECK IF THERE IS ENOUGH AMMO TO TRIGGER THE ROLL
			if (game.settings.get(SYSTEM_ID, "automaticAmmunitionCalculation")) {
				if (me.weapon?.system.ammo) {
					// the gun panel: only Fire Rate shots cost ammo, whatever
					// the Damage dial was turned to
					let initDmg = me.falloutRoll
						? 0
						: (panelLimits
							? parseInt(html.find(".damage-dice")[0]?.value ?? 0)
							: me.weapon.system.damage.rating);

					additionalAmmo = await me.checkAmmo(diceNum, initDmg);

					if (additionalAmmo < 0) {
						return;
					}
				}
			}

			if (!me.falloutRoll) {
				fallout.Roller2D20.rollD6({
					rollname: me.rollName,
					dicenum: diceNum + extraDiceNum,
					weapon: me.weapon,
					actor: me.actor,
				});
			}
			else {
				fallout.Roller2D20.addD6({
					rollname: me.rollName,
					dicenum: diceNum + extraDiceNum,
					weapon: me.weapon,
					actor: me.actor,
					falloutRoll: me.falloutRoll,
				});
			}

			// REDUCE AMMO FOR CHARACTER AND ROBOT
			if (game.settings.get(SYSTEM_ID, "automaticAmmunitionCalculation")) {
				if (!me.actor) {
					return;
				}

				let _actor;
				if (me.actor.startsWith("Actor")) {
					_actor = fromUuidSync(me.actor);
				}
				else if (me.actor.startsWith("Scene")) {
					_actor = fromUuidSync(me.actor).actor;
				}

				if (["character", "robot", "vehicle"].includes(_actor.type)) {
					if (additionalAmmo > 0) {
						await _actor.reduceAmmo(me.weapon.system.ammo, additionalAmmo);
					}
				}
			}
		}
	}

	static async createDialog({
		rollName = "CD Roll",
		diceNum = 2,
		falloutRoll = null,
		actor = null,
		weapon = null,
	} = {}) {
		let dialogData = {};

		dialogData.rollName = rollName;
		dialogData.diceNum = diceNum;
		dialogData.falloutRoll = falloutRoll;
		dialogData.weapon = weapon;
		dialogData.actor = actor;

		// every case gets a panel: weapons with a Fire Rate the gun panel,
		// other weapons the damage panel, plain dice (the D6 Roller macro,
		// adding dice to a roll) the combat dice panel
		const weaponDoc = (weapon?.constructor?.name === "Object" && weapon.uuid)
			? await fromUuid(weapon.uuid)
			: weapon;
		const rate = parseInt(weaponDoc?.system?.fireRate) || 0;
		const clampDice = min => Math.max(min, Math.min(MAX_DAMAGE, parseInt(diceNum) || 0));

		let template;
		let panelLimits;
		if (weaponDoc && !falloutRoll && (rate > 0)) {
			const limit = DialogD6.fireRateLimit(weaponDoc, actor);
			dialogData.diceNum = clampDice(0);
			dialogData.fireRateTip = `${game.i18n.localize("FALLOUT.TEMPLATES.Fire_Rate")}: ${limit.max}`
				+ ((limit.ammo !== null && limit.ammo < limit.weapon)
					? ` (${limit.weapon}, ammo for ${limit.ammo})`
					: "");
			panelLimits = {
				damage: [0, MAX_DAMAGE],
				fireRate: [0, limit.max],
				extraDice: [0, MAX_EXTRA_DICE],
			};
			template = "dialogd6-guns";
		}
		else if (weapon && !falloutRoll) {
			dialogData.diceNum = clampDice(0);
			panelLimits = { damage: [0, MAX_DAMAGE], extraDice: [0, MAX_EXTRA_DICE] };
			template = "dialogd6-melee";
		}
		else {
			dialogData.diceNum = clampDice(1);
			panelLimits = { damage: [1, MAX_DAMAGE] };
			template = "dialogd6-dice";
		}
		const html = await foundry.applications.handlebars.renderTemplate(
			`systems/fallout/templates/dialogs/${template}.hbs`, dialogData
		);

		new DialogD6({
			rollName, diceNum, actor, weapon, falloutRoll,
			content: html, width: PANEL_WIDTH, panelLimits,
		}).render({ force: true });
	}

	async checkAmmo(diceNum, initDmg) {
		if (!game.settings.get(SYSTEM_ID, "automaticAmmunitionCalculation")) {
			return 0;
		}

		if (!this.actor) {
			return 0;
		}

		if (!this.weapon) {
			return 0;
		}

		if (this.weapon.system.ammo === "") {
			return 0;
		}

		// Check if there is ammo at all
		let _actor;
		if (this.actor.startsWith("Actor")) {
			_actor = fromUuidSync(this.actor);
		}
		else if (this.actor.startsWith("Scene")) {
			_actor = fromUuidSync(this.actor).actor;
		}

		if (!_actor) {
			return 0;
		}

		if (!["character", "robot", "vehicle"].includes(_actor.type)) {
			return 0;
		}

		const [ammoItems, shotsAvailable] =
			_actor._getAvailableAmmoType(
				this.weapon.system.ammo
			);

		if (!ammoItems) {
			ui.notifications.warn(game.i18n.format("FALLOUT.WARN.AmmoNotFound", { ammo: this.weapon.system.ammo }));
			return -1;
		}

		const weaponType = this.weapon?.system?.weaponType ?? "";

		// Check if there is enough ammo
		const totalDice = parseInt(diceNum);
		const weaponDmg = parseInt(initDmg);

		// Don't include bonus melee damage dice in the calculation
		const bonusDamage = ["meleeWeapons", "unarmed"].includes(weaponType)
			? _actor.system.meleeDamage.value
			: 0;

		let additionalAmmo = Math.max(0, totalDice - weaponDmg - bonusDamage)
			* this.weapon.system.ammoPerShot;

		// Gatling weird shit where you need to add 2DC and spend 10 ammmo...
		if (this.weapon && this.weapon.hasWeaponQuality("gatling")) {
			additionalAmmo = Math.floor(additionalAmmo * 0.5);
		}

		if (shotsAvailable < additionalAmmo) {
			ui.notifications.warn(game.i18n.format("FALLOUT.WARN.NotEnoughAmmo", { ammo: this.weapon.system.ammo }));
			return -1;
		}

		return additionalAmmo;
	}
}
