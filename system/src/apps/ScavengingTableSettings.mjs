import FalloutApplication from "./FalloutApplication.mjs";

export default class ScavengingTableSettings extends FalloutApplication {
	constructor(object, options) {
		super(object, options);

		this.selectedTables = game.settings.get(SYSTEM_ID, "scavengingCategoryTables") ?? {};
	}

	static DEFAULT_OPTIONS = {
		tag: "form",
		window: { title: "FALLOUT.Form.ScavengingSettings.title" },
		position: { width: 450 },
	};

	static TEMPLATE = "systems/fallout/templates/apps/scavenging-settings.hbs";

	static registerSetting() {
		// no longer used (tables come from the Rollable Tables sidebar);
		// kept registered so worlds that set it still load cleanly
		game.settings.register(SYSTEM_ID, "scavengingCompendium", {
			name: game.i18n.localize("FALLOUT.Form.ScavengingCompendium.title"),
			hint: game.i18n.localize("FALLOUT.Form.ScavengingCompendium.hint"),
			config: false,
			scope: "world",
			type: String,
			default: "",
		});
		game.settings.register(SYSTEM_ID, "scavengingCategoryTables", {
			name: game.i18n.localize("FALLOUT.Form.ScavengingCategoryTables.title"),
			hint: game.i18n.localize("FALLOUT.Form.ScavengingCategoryTables.hint"),
			config: false,
			scope: "world",
			type: Object,
			default: {
				ammunition: "",
				armor: "",
				beverages: "",
				chems: "",
				clothing: "",
				food: "",
				junk: "",
				other: "",
				weapons: "",
				weaponsMelee: "",
				weaponsThrown: "",
			},
		});
	}

	async getData() {
		const data = await super.getData();

		data.FALLOUT = CONFIG.FALLOUT;

		const tables = await fallout.compendiums.scavengingRolltables();

		data.tables = {};

		for (const table of tables) {
			data.tables[table.uuid] = table.name;
		}

		data.selectedTables = this.selectedTables;

		return data;
	}

	async _onChangeInput(event) {
		const currentTarget = event.target;
		const name = currentTarget.name;
		const value = currentTarget.value;

		fallout.debug(`${name} :: ${value}`);
		this.selectedTables[name] = value;
		await game.settings.set(
			SYSTEM_ID, "scavengingCategoryTables", this.selectedTables
		);

		return this.render(true);
	}

	async _updateObject(event, data) {}
}
