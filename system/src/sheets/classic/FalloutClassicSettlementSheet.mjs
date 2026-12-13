import FalloutSettlementSheet from "../FalloutSettlementSheet.mjs";
import { ClassicSheetMixin } from "./ClassicSheetMixin.mjs";
import { activateMissionControls, getMissions } from "../../system/FalloutMissions.mjs";

/** Classic green-screen sheet for settlements (no Effects tab). */
export default class FalloutClassicSettlementSheet extends ClassicSheetMixin(FalloutSettlementSheet) {

	/** Mission whose text box takes the focus after the next render. */
	_focusMission = null;

	/** @override */
	get template() {
		return "systems/fallout/templates/actor/classic/settlement-sheet.hbs";
	}

	/** @override */
	get classicButtons() {
		return [
			{ tab: "status", label: "FALLOUT.TEMPLATES.Status" },
			{ tab: "stockpile", label: "FALLOUT.TEMPLATES.Stockpile" },
			{ tab: "missions", label: "FALLOUT.UI.Missions" },
			{ tab: "data", label: "FALLOUT.TEMPLATES.Data" },
			null,
			null,
		];
	}

	/** @override */
	async getData(options) {
		const context = await super.getData(options);
		context.isGM = game.user.isGM;
		context.missions = getMissions(this.actor);
		return context;
	}

	/** @override */
	activateListeners(html) {
		super.activateListeners(html);
		if (!game.user.isGM) {
			return;
		}
		const root = html[0];
		activateMissionControls(root, this.actor, id => (this._focusMission = id));
		if (this._focusMission) {
			root.querySelector(`[data-mission-id="${this._focusMission}"] textarea`)?.focus();
			this._focusMission = null;
		}
	}
}
