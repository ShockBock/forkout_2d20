import { SYSTEM_ID } from "../config.mjs";
import ControlPanel from "../apps/ControlPanel.mjs";

/**
 * Action Points: the party's AP, its maximum and the Overseer's (GM's) AP,
 * kept in the world settings "partyAP", "maxAP" and "gmAP". Only a GM can
 * write world settings, so a player's change goes to the GM over the
 * system socket. The control panel shows and changes them.
 *
 * Was the AP tracker window (APTrackerV2) before the control panel; world
 * macros may still call fallout.APTrackerV2, which points here.
 */
export default class PartyAP {

	static initialise() {
		fallout.debug("Registering AP socket events");

		game.socket.on(`system.${SYSTEM_ID}`, ev => {
			if (ev.operation === "adjustAP") {
				if (game.user.isGM) {
					PartyAP.adjustAP(ev.data.type, ev.data.diff);
				}
			}

			if (ev.operation === "setAP") {
				if (game.user.isGM) {
					PartyAP.setAP(ev.data.type, ev.data.value);
				}
			}

			if (ev.operation === "updateAP") {
				ControlPanel.refresh();
			}
		});
	}


	/** Add `diff` to the AP pool `type` ("partyAP", "maxAP" or "gmAP"). */
	static async adjustAP(type, diff) {
		if (!game.user.isGM) {
			game.socket.emit(`system.${SYSTEM_ID}`, {
				operation: "adjustAP",
				data: { diff, type },
			});
			return;
		}

		const value = game.settings.get(SYSTEM_ID, type) + Math.round(diff);
		return PartyAP.setAP(type, value);
	}


	/** Set the AP pool `type`: never below 0, and party AP never above the maximum. */
	static async setAP(type, value) {
		if (!game.user.isGM) {
			game.socket.emit(`system.${SYSTEM_ID}`, {
				operation: "setAP",
				data: { value, type },
			});
			return;
		}

		value = Math.max(0, Math.round(value));

		if (type === "partyAP") {
			value = Math.min(value, game.settings.get(SYSTEM_ID, "maxAP"));
		}

		if (type === "maxAP") {
			const partyAP = game.settings.get(SYSTEM_ID, "partyAP");
			await game.settings.set(SYSTEM_ID, "partyAP", Math.min(value, partyAP));
		}

		await game.settings.set(SYSTEM_ID, type, value);

		ControlPanel.refresh();

		// the players' panels follow
		game.socket.emit(`system.${SYSTEM_ID}`, { operation: "updateAP" });
	}
}
