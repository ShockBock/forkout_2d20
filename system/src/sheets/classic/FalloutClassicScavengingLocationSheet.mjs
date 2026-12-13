import FalloutScavengingLocationSheet from "../FalloutScavengingLocationSheet.mjs";
import { ClassicSheetMixin } from "./ClassicSheetMixin.mjs";
import { YIELD_SKILLS } from "../../system/FalloutYield.mjs";
import {
	HAZARD_WHEN, OBSTACLE_TYPES, TRAP_SKILLS, hazardsOf, newHazard, newObstacle, obstaclesOf,
	postDisarmCheck, postObstacleCheck, rollHazardDamage,
} from "../../system/FalloutHazards.mjs";
import {
	INHABITANT_TYPES_OF, inhabitantsOf, inhabitantsView,
} from "../../system/FalloutInhabitants.mjs";
import { formatMinutes, searchOf } from "../../system/FalloutScavenging.mjs";

/** The loot category an item's type suggests (items not rolled from a table). */
function categoryOf(item) {
	const s = item.system ?? {};
	if (s.isJunk) {
		return "junk";
	}
	switch (item.type) {
		case "ammo": return "ammunition";
		case "weapon":
			if (["meleeWeapons", "unarmed"].includes(s.weaponType)) {
				return "weaponsMelee";
			}
			return ["explosives", "throwing"].includes(s.weaponType) ? "weaponsThrown" : "weapons";
		case "robot_armor": return "armor";
		case "apparel": return ["armor", "powerArmor"].includes(s.apparelType) ? "armor" : "clothing";
		case "consumable":
			return { food: "food", beverage: "beverages", chem: "chems" }[s.consumableType] ?? "other";
		default: return "other";
	}
}

/** Classic green-screen sheet for scavenging locations; the info screen shows the game date. */
export default class FalloutClassicScavengingLocationSheet
	extends ClassicSheetMixin(FalloutScavengingLocationSheet) {

	/** @override */
	get template() {
		return "systems/fallout/templates/actor/classic/scavenging-sheet.hbs";
	}

	/** @override */
	get classicButtons() {
		return [
			{ tab: "details", label: "FALLOUT.UI.RollTables" },
			{ tab: "items", label: "FALLOUT.TEMPLATES.FoundItems" },
			{ tab: "hazards", label: "FALLOUT.UI.HazardsEtc" },
			{ tab: "notes", label: "FALLOUT.TEMPLATES.Data" },
			null,
			null,
		];
	}

	/** @override */
	async getData(options) {
		const context = await super.getData(options);
		context.obstacles = obstaclesOf(this.actor);
		context.hazards = hazardsOf(this.actor);
		context.obstacleTypes = OBSTACLE_TYPES;
		context.hazardWhen = HAZARD_WHEN;
		context.trapSkills = TRAP_SKILLS;
		context.damageTypes = CONFIG.FALLOUT.DAMAGE_TYPES;
		context.yieldAttributes = Object.fromEntries(
			Object.keys(CONFIG.FALLOUT.ATTRIBUTES).map(k => [k, k.toUpperCase()])
		);
		context.yieldSkills = YIELD_SKILLS;
		context.inhabitants = inhabitantsView(this.actor);
		context.foundGroups = this._foundGroups();
		const search = searchOf(this.actor);
		context.searchSummary = game.i18n.format("FALLOUT.UI.SearchSummary", {
			difficulty: search.difficulty,
			time: formatMinutes(search.minutes),
		});
		return context;
	}

	/** @override */
	activateListeners(html) {
		super.activateListeners(html);
		this._activateHazards(html[0]);
		this._activateInhabitants(html[0]);
		if (!this.isEditable) {
			return;
		}
		// Found Items ADD: any item type, named in Foundry's create dialog
		html[0].querySelector(".scav-item-create")?.addEventListener("click", event => {
			event.preventDefault();
			Item.implementation.createDialog({ type: "miscellany" }, { parent: this.actor });
		});
	}

	/** Hazards tab: obstacle and hazard rows (saved on the location's flags). */
	_activateHazards(root) {
		const tab = root.querySelector(".tab.hazards");
		if (!tab) {
			return;
		}
		const rowOf = el => {
			const li = el.closest("li[data-id]");
			const list = li?.dataset.list;
			// a copy: changing the stored rows in place would leave nothing to save
			const rows = foundry.utils.deepClone(
				list === "obstacles" ? obstaclesOf(this.actor) : hazardsOf(this.actor)
			);
			return { list, rows, row: rows.find(r => r.id === li?.dataset.id) };
		};
		const on = (selector, handler) => {
			for (const el of tab.querySelectorAll(selector)) {
				el.addEventListener("click", event => {
					event.preventDefault();
					event.stopPropagation();
					handler(el);
				});
			}
		};

		on(".hz-check-roll", el => {
			const { row } = rowOf(el);
			if (row) {
				postObstacleCheck(this.actor, row);
			}
		});
		on(".hz-damage", el => {
			const { row } = rowOf(el);
			if (row) {
				rollHazardDamage(this.actor, row);
			}
		});
		on(".hz-disarm", el => {
			const { row } = rowOf(el);
			if (row) {
				postDisarmCheck(this.actor, row);
			}
		});

		if (!this.isEditable) {
			return;
		}
		on(".hz-create", el => {
			const list = el.dataset.list;
			const rows = list === "obstacles" ? obstaclesOf(this.actor) : hazardsOf(this.actor);
			const row = list === "obstacles" ? newObstacle() : newHazard();
			this.actor.setFlag(SYSTEM_ID, list, [...rows, row]);
		});
		on(".hz-delete", el => {
			const { list, rows, row } = rowOf(el);
			if (row) {
				this.actor.setFlag(SYSTEM_ID, list, rows.filter(r => r !== row));
			}
		});
		// fields save to the flags, not through the sheet's form
		for (const el of tab.querySelectorAll(".hz-field")) {
			el.addEventListener("change", event => {
				event.stopPropagation();
				const { list, rows, row } = rowOf(el);
				if (!row) {
					return;
				}
				const key = el.dataset.key;
				let value = el.value;
				if (el.type === "checkbox") {
					value = el.checked;
				}
				else if (["difficulty", "damage"].includes(key)) {
					value = Math.max(key === "damage" ? 1 : 0, parseInt(value) || 0);
				}
				row[key] = value;
				// a new obstacle kind brings its usual test
				if (list === "obstacles" && key === "type" && OBSTACLE_TYPES[value]) {
					row.attribute = OBSTACLE_TYPES[value].attribute;
					row.skill = OBSTACLE_TYPES[value].skill;
				}
				this.actor.setFlag(SYSTEM_ID, list, rows);
			});
		}
	}

	/** Inhabitants (Hazards etc. tab, GM only): members (count, leader). */
	_activateInhabitants(root) {
		const tab = root.querySelector(".inhabitant-list");
		if (!tab) {
			return;
		}
		const save = data => this.actor.setFlag(SYSTEM_ID, "inhabitants", data);
		const current = () => foundry.utils.deepClone(inhabitantsOf(this.actor));
		const memberOf = (data, el) =>
			data.members.find(m => m.uuid === el.closest("li[data-uuid]")?.dataset.uuid);

		for (const a of tab.querySelectorAll(".inh-open")) {
			a.addEventListener("click", async event => {
				event.preventDefault();
				const uuid = a.closest("li[data-uuid]")?.dataset.uuid;
				(await fromUuid(uuid))?.sheet.render(true);
			});
		}
		if (!this.isEditable) {
			return;
		}
		for (const el of tab.querySelectorAll(".inh-field")) {
			el.addEventListener("change", event => {
				event.stopPropagation();
				const data = current();
				const m = memberOf(data, el);
				if (!m) {
					return;
				}
				m[el.dataset.key] = el.type === "checkbox"
					? el.checked
					: Math.max(0, parseInt(el.value) || 0);
				save(data);
			});
		}
		for (const el of tab.querySelectorAll(".inh-delete")) {
			el.addEventListener("click", event => {
				event.preventDefault();
				const data = current();
				const m = memberOf(data, el);
				data.members = data.members.filter(x => x !== m);
				save(data);
			});
		}
	}

	/**
	 * Found Items by loot category (in the Roll Tables order): the category an
	 * item was rolled from, or for items added by hand, the one its type
	 * suggests. Every category is listed, empty or not.
	 */
	_foundGroups() {
		const groups = Object.entries(CONFIG.FALLOUT.SCAVENGING_ITEM_TYPES)
			.map(([key, label]) => ({ key, label: game.i18n.localize(label), items: [] }));
		const byKey = Object.fromEntries(groups.map(g => [g.key, g]));
		for (const item of this.actor.items) {
			const key = item.getFlag(SYSTEM_ID, "scavCategory") ?? categoryOf(item);
			(byKey[key] ?? byKey.other).items.push(item);
		}
		for (const g of groups) {
			g.items.sort((a, b) => a.name.localeCompare(b.name));
		}
		return groups;
	}

	/** An NPC or creature dropped on the Hazards etc. tab (GM) joins the inhabitants. */
	async _onDropActor(event, actor) {
		if (!event.target?.closest?.(".tab.hazards") || !game.user.isGM) {
			return super._onDropActor?.(event, actor);
		}
		if (!INHABITANT_TYPES_OF.includes(actor?.type)) {
			return;
		}
		const data = foundry.utils.deepClone(inhabitantsOf(this.actor));
		const known = data.members.find(m => m.uuid === actor.uuid);
		if (known) {
			known.count = (Number(known.count) || 0) + 1;
		}
		else {
			data.members.push({ uuid: actor.uuid, count: 1, leader: false });
		}
		return this.actor.setFlag(SYSTEM_ID, "inhabitants", data);
	}
}
