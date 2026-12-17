import { RollerPanel } from "./RollerPanel.mjs";

/** Value limits of the roll panel's counters. */
const LIMITS = {
	attribute: [0, 20],
	skill: [0, 9],
	complication: [1, 20],
};

/** Highest number of d20s the panel offers. */
const MAX_DICE = 6;

const { DialogV2 } = foundry.applications.api;

/**
 * The 2d20 roll panel: the control-panel artwork with its dials, tag switch
 * and d20 hexagons. createDialog() opens it and resolves with the roll (or
 * null when the window is closed without rolling).
 */
export class Dialog2d20 extends DialogV2 {

	constructor({
		rollName, diceNum, attribute, skill, tag, complication, rollLocation, actor, item, content,
		search = null,
	}) {
		// butchery / salvage checks ("kind\nitem\ntest"): titled "item: test"
		const title = String(rollName).split("\n").slice(1).join(": ") || rollName;
		super({
			window: { title },
			classes: ["dice-icon", "forkout-roller-app", "themed", "themed-light"],
			position: { width: 640 },
			content,
			buttons: [{
				action: "roll",
				label: "ROLL",
				icon: "fas fa-check",
				default: true,
				callback: () => this.rollButton(),
			}],
		});
		this.rollName = rollName;
		this.search = search;
		this.diceNum = diceNum;
		this.attribute = attribute;
		this.skill = skill;
		this.tag = tag;
		this.complication = complication;
		this.rollLocation = rollLocation;
		this.actor = actor;
		this.item = item;
		this.deferred = new Deferred();
	}

	_onRender(context, options) {
		super._onRender(context, options);
		const html = $(this.element);

		this.markDiceNumber(html);

		html.on("click", ".dice-icon", e => {
			this.diceNum = parseInt(e.currentTarget.dataset.index);
			this.markDiceNumber(html);
		});

		new RollerPanel(html, LIMITS).activate();

		html.on("click", ".fr-tag", e => {
			const box = html.find('[name="tag"]');
			box.prop("checked", !box.is(":checked"));
			$(e.currentTarget).toggleClass("lit", box.is(":checked"));
		});

		html.on("click", ".fr-roll", () => {
			this.element.querySelector('button[data-action="roll"]')?.click();
		});
	}

	rollButton() {
		const field = name => this.element.querySelector(`[name="${name}"]`);
		const attr = field("attribute").value;
		const skill = field("skill").value;
		const complication = field("complication").value;
		const isTag = field("tag").checked;

		this.rolling = true;
		fallout.Roller2D20.rollD20({
			rollname: this.rollName,
			dicenum: this.diceNum,
			attribute: attr,
			skill: skill,
			tag: isTag,
			complication: complication,
			rollLocation: this.rollLocation,
			item: this.item,
			actor: this.actor,
			search: this.search,
		}).then(result => this.deferred.resolve(result));

		if (this.actor && game.settings.get(SYSTEM_ID, "automaticAmmunitionCalculation")) {
			const actorType = this.actor?.type;
			if (actorType !== "character" && actorType !== "robot" && actorType !== "vehicle") {
				return;
			}

			// REDUCE AMMO
			if (this.item?.system?.ammo !== "") {
				try {
					this.actor.reduceAmmo(
						this.item.system.ammo,
						this.item.system.ammoPerShot
					);
				}
				catch(er) {
					console.warn(er);
				}
			}
			else if (this.item?.system?.consumedOnUse) {
				const newQuantity = parseInt(this.item.system.quantity) - 1;

				this.item.update({
					"system.quantity": newQuantity,
				});
			}
		}
	}

	_onClose(options) {
		super._onClose(options);
		if (!this.rolling) {
			this.deferred.resolve(null);
		}
	}

	markDiceNumber(html) {
		html.find(".dice-icon").removeClass("marked");
		html.find(`[data-index="${this.diceNum}"]`).addClass("marked");
	}

	static async createDialog({ rollName = "Roll D20", diceNum = 2, attribute = 0, skill = 0, tag = false, complication = 20, rollLocation=false, actor=null, item=null, search=null } = {}) {
		diceNum = Math.max(1, Math.min(MAX_DICE, parseInt(diceNum) || 2));
		const data = { rollName, diceNum, attribute, skill, tag, complication, rollLocation, actor, item, search };

		const content = await foundry.applications.handlebars.renderTemplate("systems/fallout/templates/dialogs/dialog2d20.hbs", data);

		const d = new Dialog2d20({ ...data, content });
		d.render({ force: true });
		return d.deferred.promise;
	}
}

class Deferred {
	constructor() {
		this.promise = new Promise((resolve, reject) => {
			this.reject = reject;
			this.resolve = resolve;
		});
	}
}
