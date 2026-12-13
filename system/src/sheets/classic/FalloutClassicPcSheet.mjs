import FalloutPcSheet from "../FalloutPcSheet.mjs";
import { ClassicSheetMixin } from "./ClassicSheetMixin.mjs";
import { allSettlementMissions } from "../../system/FalloutMissions.mjs";

/** Classic green-screen sheet for characters and robots. */
export default class FalloutClassicPcSheet extends ClassicSheetMixin(FalloutPcSheet) {

	static CLASSIC_CLASSES = ["classic-actor", "classic-pc"];

	/** @override */
	get template() {
		return "systems/fallout/templates/actor/classic/pc-sheet.hbs";
	}

	/** @override */
	get classicButtons() {
		return [
			{ tab: "status", label: "FALLOUT.TEMPLATES.Status" },
			{ tab: "abilities", label: "FALLOUT.TEMPLATES.Abilities" },
			{ tab: "weapons", label: "FALLOUT.TEMPLATES.Weapons" },
			{ tab: "apparel", label: "FALLOUT.TEMPLATES.Apparel" },
			{ tab: "inventory", label: "FALLOUT.TEMPLATES.Gear" },
			{ tab: "data", label: "FALLOUT.TEMPLATES.Data" },
		];
	}

	/** @override */
	async getData(options) {
		const context = await super.getData(options);
		context.settlements = allSettlementMissions();
		return context;
	}

	/** This sheet lists every settlement's missions on its Data tab. */
	get showsMissions() {
		return true;
	}

	/** Re-render every open sheet that lists settlement missions. */
	static refreshAll() {
		const apps = new Set([
			...(foundry.applications.instances?.values() ?? []),
			...Object.values(ui.windows ?? {}),
		]);
		for (const app of apps) {
			if (app.showsMissions && app.rendered) {
				app.render();
			}
		}
	}
}

// Settlement missions show on every character, robot and vehicle sheet.
for (const hook of ["createActor", "updateActor", "deleteActor"]) {
	Hooks.on(hook, actor => {
		if (actor.type === "settlement") {
			FalloutClassicPcSheet.refreshAll();
		}
	});
}
