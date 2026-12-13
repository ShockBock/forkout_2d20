import FalloutVehicleSheet from "../FalloutVehicleSheet.mjs";
import { ClassicSheetMixin } from "./ClassicSheetMixin.mjs";
import { allSettlementMissions } from "../../system/FalloutMissions.mjs";

/** Classic green-screen sheet for vehicles; the info screen shows the game date. */
export default class FalloutClassicVehicleSheet extends ClassicSheetMixin(FalloutVehicleSheet) {

	/** @override */
	get template() {
		return "systems/fallout/templates/actor/classic/vehicle-sheet.hbs";
	}

	/** @override */
	get classicButtons() {
		return [
			{ tab: "abilities", label: "FALLOUT.TEMPLATES.Abilities" },
			{ tab: "weapons", label: "FALLOUT.TEMPLATES.Weapons" },
			{ tab: "cargo", label: "FALLOUT.VEHICLE.vehicleQuality.cargo_x" },
			{ tab: "data", label: "FALLOUT.TEMPLATES.Data" },
			null,
			null,
		];
	}

	/** Data tab lists every settlement's missions (refreshed with the character sheets'). */
	get showsMissions() {
		return true;
	}

	/** @override */
	async getData(options) {
		const context = await super.getData(options);
		context.settlements = allSettlementMissions();
		context.bioLabel = "FALLOUT.UI.VehicleBio";
		return context;
	}
}
