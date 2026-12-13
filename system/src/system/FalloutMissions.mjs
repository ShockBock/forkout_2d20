/**
 * Settlement missions: short write-ups kept on each settlement actor
 * (flags.fallout.missions = [{ id, text, done }]). The GM writes them on
 * the settlement sheet's Missions tab; every character and robot sheet
 * shows them read-only on its Data tab.
 */

export const MISSION_FLAG = "missions";

/** A settlement's missions, oldest first. */
export function getMissions(settlement) {
	const missions = settlement?.getFlag("fallout", MISSION_FLAG);
	return Array.isArray(missions) ? missions : [];
}

/** Every settlement (hidden or not) with its missions, by name. */
export function allSettlementMissions() {
	return game.actors
		.filter(a => a.type === "settlement")
		.sort((a, b) => a.name.localeCompare(b.name))
		.map(a => ({ id: a.id, name: a.name, missions: getMissions(a) }));
}

// Writes run one after another, each on the list as the last one left it
// (a text edit saved on blur, then a click straight after).
let writes = Promise.resolve();

/** Apply change(list) -> new list to a settlement's missions. */
export function changeMissions(settlement, change) {
	writes = writes
		.then(() => settlement.setFlag("fallout", MISSION_FLAG, change(getMissions(settlement))))
		.catch(err => console.error(err));
	return writes;
}

/**
 * Mission controls on a settlement sheet (GM only): add, edit, tick off,
 * delete. `onAdd(id)` is told the new mission's id so its box can take the
 * focus after the re-render.
 */
export function activateMissionControls(root, settlement, onAdd) {
	const missionId = el => el.closest("[data-mission-id]")?.dataset.missionId;
	const controls = {
		"a.mission-add": () => {
			const id = foundry.utils.randomID();
			onAdd?.(id);
			return list => [...list, { id, text: "", done: false }];
		},
		"a.mission-done": id => list => list.map(m => (m.id === id ? { ...m, done: !m.done } : m)),
		"a.mission-delete": id => list => list.filter(m => m.id !== id),
	};
	for (const [selector, change] of Object.entries(controls)) {
		for (const el of root.querySelectorAll(`.tab.missions ${selector}`)) {
			el.addEventListener("click", event => {
				event.preventDefault();
				changeMissions(settlement, change(missionId(el)));
			});
		}
	}
	for (const box of root.querySelectorAll(".tab.missions textarea.mission-text")) {
		// Saved to the flag, not through the sheet's submit-on-change.
		box.addEventListener("change", event => {
			event.stopPropagation();
			const id = missionId(box);
			const text = box.value.trim();
			changeMissions(settlement, list => list.map(m => (m.id === id ? { ...m, text } : m)));
		});
	}
}
