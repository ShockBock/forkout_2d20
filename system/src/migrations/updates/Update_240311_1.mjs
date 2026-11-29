import { FalloutUpdateBase } from "../FalloutUpdateBase.mjs";

export default class Update_240311_1 extends FalloutUpdateBase {

	static version = 240311.1;

	async updateItem(itemData, actorData) {
		if (itemData.type !== "ammo") {
			return;
		}
		if (itemData.system.quantityRoll !== "") {
			return;
		}

		const ammoMap = {
			".308 Round": "6+3 CD",
			".38 Round": "10+5 CD",
			".44 Magnum Round": "4+2 CD",
			".45 Round": "8+4 CD",
			".50 Round": "4+2 CD",
			"10mm Round": "8+4 CD",
			"2mm Electromagnetic Cartridge": "6+3 CD",
			"5.56mm Round": "8+4 CD",
			"5mm Round": "10*(12+6 CD)",
			"Baseball Grenade": "1",
			"Bottlecap Mine": "1",
			"Flamer Fuel": "12+6 CD",
			"Flare": "2+1 CD",
			"Frag Grenade": "1",
			"Frag Mine": "1",
			"Fusion Cell": "14+7 CD",
			"Fusion Core": "1",
			"Gamma Round": "4+2 CD",
			"Javelin": "1",
			"Mini-Nuke": "1+1 CD",
			"Missile": "2+1 CD",
			"Molotov Cocktail": "1",
			"Nuka Grenade": "1",
			"Nuke Mine": "1",
			"Plasma Cartridge": "10+5 CD",
			"Plasma Grenade": "1",
			"Plasma Mine": "1",
			"Pulse Grenade": "1",
			"Pulse Mine": "1",
			"Railway Spike": "6+3 CD",
			"Shotgun Shell": "6+3 CD",
			"Syringer Ammo": "4+2 CD",
			"Throwing Knife": "1",
			"Tomahawk": "1",
		};

		const updateData = {};

		const newFormula = ammoMap[itemData.name];

		if (newFormula) {
			updateData["system.quantityRoll"] = newFormula;
		}

		return updateData;
	}
}
