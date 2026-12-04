import { classicWindowsHook } from "../hooks/classicWindowsHook.mjs";
import { conditionTrackerHook } from "../hooks/conditionTrackerHook.mjs";
import { diceSoNiceReadyHook } from "../hooks/diceSoNiceReadyHook.mjs";
import { getChatLogEntryContextHook } from "../hooks/getChatLogEntryContextHook.mjs";
import { hotbarDropHook } from "../hooks/hotbarDropHook.mjs";
import { initiativeHooks } from "../hooks/initiativeHooks.mjs";
import { itemPilesReadyHook } from "../hooks/itemPilesReadyHook.mjs";
import { preCreateItemHook } from "../hooks/preCreateItemHook.mjs";
import { readyHook } from "../hooks/readyHook.mjs";
import { renderChatMessageHTMLHook } from "../hooks/renderChatMessageHTMLHook.mjs";
import { renderGamePauseHook } from "../hooks/renderGamePauseHook.mjs";
import { settlementActorUpdateHooks } from "../hooks/settlementActorUpdateHooks.mjs";
import { setupHook } from "../hooks/setupHook.mjs";
import { tokenNameSyncHooks } from "../hooks/tokenNameSyncHooks.mjs";
import { registerCombatSoundHooks } from "./FalloutCombatSounds.mjs";

export const FalloutHooks = {
	attach: () => {
		fallout.debug("Attaching hooks");

		const listeners = [
			classicWindowsHook,
			conditionTrackerHook,
			diceSoNiceReadyHook,
			getChatLogEntryContextHook,
			hotbarDropHook,
			initiativeHooks,
			itemPilesReadyHook,
			preCreateItemHook,
			readyHook,
			renderChatMessageHTMLHook,
			renderGamePauseHook,
			settlementActorUpdateHooks,
			setupHook,
			tokenNameSyncHooks,
		];

		for (const listener of listeners) {
			listener.attach();
		}

		registerCombatSoundHooks();
	},
};
