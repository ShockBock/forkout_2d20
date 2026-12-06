import FalloutApplication from "./FalloutApplication.mjs";

const { DialogV2 } = foundry.applications.api;

export default class FalloutChemDoses extends FalloutApplication {

	constructor(object, options={}) {
		super(object, options);

		this.actor = object;
	}

	static DEFAULT_OPTIONS = {
		tag: "form",
		classes: ["chem-doses"],
		window: { resizable: true },
		position: { width: 333 },
		form: { submitOnChange: true },
	};

	static TEMPLATE = "systems/fallout/templates/apps/chem-doses.hbs";

	/** @inheritdoc */
	get title() {
		const title = game.i18n.localize("FALLOUT.APP.ChemDoseManager.title");
		return `${title}: ${this.actor.name}`;
	}

	getData() {
		const context = super.getData();

		context.chemDoses = this.actor.system.chemDoses;

		return context;
	}

	activateListeners(html) {
		html.find(".chem-delete").click(
			event => this._onDeleteChem(event)
		);

		html.find(".reset-all-button").click(
			async event => this._onResetAllDoses(event)
		);
	}

	async _onDeleteChem(event) {
		event.preventDefault();
		const chemId = $(event.currentTarget).data("chemId");

		const updateData = {};
		updateData[`system.chemDoses.${chemId}`] = _del;

		this.actor.update(updateData);
	}

	async _updateObject(event, formData) {
		const updateData = {};

		for (const chemId in formData) {
			updateData[`system.chemDoses.${chemId}.doses`] = formData[chemId];
		}

		this.actor.update(updateData);
	}

	async _onResetAllDoses(event) {
		event.preventDefault();

		const html = await foundry.applications.handlebars.renderTemplate(
			"systems/fallout/templates/dialogs/are-you-sure.hbs"
		);

		const yes = await DialogV2.confirm({
			window: { title: game.i18n.localize("FALLOUT.UI.ChemDoses.ConfirmReset") },
			content: html,
			yes: { label: game.i18n.localize("FALLOUT.UI.Yes"), icon: "fa fa-check", default: true },
			no: { label: game.i18n.localize("FALLOUT.UI.Cancel"), icon: "fa fa-times" },
		});

		if (yes) {
			this.actor.resetChemDoses();
		}
	}

}
