import FalloutMigrationRunner from "../migrations/FalloutMigrationRunner.mjs";
import { initSearchRequests } from "../system/FalloutScavenging.mjs";

export const readyHook = {
	attach: () => {
		fallout.debug("Attaching ready hook");

		Hooks.once("ready", async () => {
			fallout.debug("Running ready hook");

			if (game.user.isGM) {
				await new FalloutMigrationRunner().run();
			}

			fallout.PartyAP.initialise();
			initSearchRequests();
			fallout.ControlPanel.initialise();
			fallout.utils.showNewReleaseNotes();
		});
	},
};
