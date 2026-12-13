import { classicWindowsHook } from "../hooks/classicWindowsHook.mjs";
import { diceSoNiceReadyHook } from "../hooks/diceSoNiceReadyHook.mjs";
import { getChatLogEntryContextHook } from "../hooks/getChatLogEntryContextHook.mjs";
import { initiativeHooks } from "../hooks/initiativeHooks.mjs";
import { itemPilesReadyHook } from "../hooks/itemPilesReadyHook.mjs";
import { preCreateItemHook } from "../hooks/preCreateItemHook.mjs";
import { readyHook } from "../hooks/readyHook.mjs";
import { renderGamePauseHook } from "../hooks/renderGamePauseHook.mjs";
import { setupHook } from "../hooks/setupHook.mjs";
import { tokenNameSyncHooks } from "../hooks/tokenNameSyncHooks.mjs";
import * as FalloutClock from "./FalloutClock.mjs";
import * as FalloutDaylight from "./FalloutDaylight.mjs";
import { addSettingsSections } from "./FalloutSettingsOrder.mjs";
import { applyFloatSpeechSettings } from "../settings.mjs";
import { registerChatHooks } from "./FalloutChat.mjs";
import { registerCombatSoundHooks } from "./FalloutCombatSounds.mjs";
import { registerConditionTrackerHooks } from "./FalloutConditionTracker.mjs";
import { registerMacroHooks } from "./FalloutMacros.mjs";
import { registerSettlementHooks } from "../documents/FalloutActor.mjs";

/**
 * Every hook the system listens to is registered from here: the listener
 * objects in hooks/ and the features' own register functions.
 * (The control panel and party AP add theirs when they start, on ready.)
 */
export const FalloutHooks = {
	attach: () => {
		fallout.debug("Attaching hooks");

		const listeners = [
			classicWindowsHook,
			diceSoNiceReadyHook,
			getChatLogEntryContextHook,
			initiativeHooks,
			itemPilesReadyHook,
			preCreateItemHook,
			readyHook,
			renderGamePauseHook,
			setupHook,
			tokenNameSyncHooks,
		];

		for (const listener of listeners) {
			listener.attach();
		}

		FalloutClock.initClock();
		FalloutDaylight.initDaylight();
		registerChatHooks();
		registerCombatSoundHooks();
		registerConditionTrackerHooks();
		registerMacroHooks();
		registerSettlementHooks();
		Hooks.on("renderSettingsConfig", addSettingsSections);
		// the Language setting shows the language Foundry actually runs in
		Hooks.once("ready", () => {
			const lang = game.settings.get("core", "language");
			const choices = game.settings.settings.get(`${SYSTEM_ID}.language`)?.choices ?? {};
			if (lang in choices && game.settings.get(SYSTEM_ID, "language") !== lang) {
				game.settings.set(SYSTEM_ID, "language", lang);
			}
		});
		Hooks.once("setup", applyFloatSpeechSettings);
	},
};
