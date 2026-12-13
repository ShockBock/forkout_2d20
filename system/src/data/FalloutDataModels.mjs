/**
 * System data models: the fields and defaults of every Actor and Item type
 * (these replace template.json, which Foundry V16 no longer reads).
 *
 * Each type's schema is listed in full below, built from small field
 * helpers. Defaults are those template.json gave. A few fields that are not
 * in those defaults are kept too, because older documents or the code still
 * store them (a data model drops any field its schema does not list):
 * those are opt(), marked "not in the old defaults".
 *
 * Fields whose stored values come in more than one type (e.g. weapon
 * quality values that are sometimes numbers, sometimes true/false) use
 * AnyField, so nothing is converted. Objects keyed by id (chem doses,
 * installed mods) are free-form ObjectFields.
 */
const fields = foundry.data.fields;

const copy = value => () => foundry.utils.deepClone(value);

const OPEN = { required: true, nullable: true };
const TEXT = { ...OPEN, blank: true };

const num = initial => new fields.NumberField({ ...OPEN, initial });
const str = initial => new fields.StringField({ ...TEXT, initial });
const html = initial => new fields.HTMLField({ ...TEXT, initial });
const bool = initial => new fields.BooleanField({ ...OPEN, initial });
const any = initial => new fields.AnyField({ ...OPEN, initial: copy(initial) });
const obj = (initial = {}) => new fields.ObjectField({ ...OPEN, initial: copy(initial) });
const arr = (initial = []) => new fields.ArrayField(
	new fields.AnyField({ nullable: true }),
	{ required: true, nullable: true, initial: copy(initial) }
);

/**
 * A field not in the old defaults, kept when a document has it: no default
 * and no conversion, so documents without it stay without it.
 */
const opt = () => new fields.AnyField({ required: false, nullable: true });

/** A plain nested object of fields -> schema fields (inner objects become SchemaFields). */
function toFields(spec) {
	return Object.fromEntries(Object.entries(spec).map(([key, value]) => [
		key,
		value instanceof fields.DataField ? value : new fields.SchemaField(toFields(value)),
	]));
}

/** One TypeDataModel class per type. */
function models(builders, documentName) {
	return Object.fromEntries(Object.entries(builders).map(([type, build]) => {
		const model = class extends foundry.abstract.TypeDataModel {
			static defineSchema() {
				return toFields(build());
			}
		};
		Object.defineProperty(model, "name", { value: `Fallout${documentName}Data_${type}` });
		return [type, model];
	}));
}

/* -------------------------------------------- */
/*  Actors                                      */
/* -------------------------------------------- */

const ACTOR = {
	character: () => ({
		biography: html(""),
		// Forkout: a character or robot can be a settlement's settler
		settlement: {
			action: str("unnasigned"),
			uuid: str(""),
		},
		complication: num(20),
		description: str(""),
		level: {
			currentXP: num(0),
			nextLevelXP: num(0),
			rewardXP: num(0),
			value: num(1),
		},
		origin: str(""),
		trait: str(""),
		body_parts: {
			armL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			armR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			head: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			torso: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
		},
		bodyType: str("humanoid"),
		immunities: {
			poison: bool(false),
			radiation: bool(false),
		},
		conditions: {
			alcoholic: bool(false),
			fatigue: num(0),
			hunger: num(0),
			lastChanged: {
				hunger: num(0),
				sleep: num(0),
				thirst: num(0),
			},
			intoxication: num(0),
			sleep: num(0),
			thirst: num(0),
			wellRested: bool(false),
			lastChange: {
				hunger: opt(), // not in the old defaults; kept when present
				sleep: opt(), // not in the old defaults; kept when present
				thirst: opt(), // not in the old defaults; kept when present
			},
		},
		defense: {
			bonus: num(0),
			value: num(0),
		},
		health: {
			bonus: num(0),
			max: num(0),
			value: num(0),
		},
		initiative: {
			bonus: num(0),
			value: num(0),
		},
		luckPoints: num(0),
		meleeDamage: {
			bonus: num(0),
			value: num(0),
		},
		radiation: num(0),
		resistance: {
			energy: num(0),
			physical: num(0),
			poison: num(0),
			radiation: num(0),
		},
		carryWeight: {
			base: num(0),
			encumbranceLevel: num(0),
			mod: num(0),
			total: num(0),
			value: num(0),
		},
		readMagazines: arr([]),
		attributes: {
			agi: {
				value: num(5),
			},
			cha: {
				value: num(5),
			},
			end: {
				value: num(5),
			},
			int: {
				value: num(5),
			},
			luc: {
				value: num(5),
			},
			per: {
				value: num(5),
			},
			str: {
				value: num(5),
			},
		},
		skill: {
			tags: {
				additionalTags: arr([]),
				bonus: num(0),
				max: num(3),
			},
		},
		currency: {
			caps: num(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		chemDoses: obj(),
	}),
	creature: () => ({
		biography: html(""),
		complication: num(20),
		description: str(""),
		level: {
			currentXP: num(0),
			nextLevelXP: num(0),
			rewardXP: num(0),
			value: num(1),
		},
		origin: str(""),
		trait: str(""),
		carryWeight: {
			base: num(0),
			encumbranceLevel: num(0),
			mod: num(0),
			total: num(0),
			value: num(0),
		},
		currency: {
			caps: any(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		body_parts: {
			armL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			armR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			head: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			torso: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
		},
		bodyType: str("humanoid"),
		immunities: {
			poison: bool(false),
			radiation: bool(false),
		},
		category: str("normal"),
		body: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		butchery: {
			common: num(0),
			rare: num(0),
			tn: num(0),
			uncommon: num(0),
		},
		defense: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		guns: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		health: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		initiative: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		injuries: str(""),
		locations: arr([]),
		melee: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		mind: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		other: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		resistance: {
			energy: {
				locations: str(""),
				value: num(0),
			},
			physical: {
				locations: str(""),
				value: num(0),
			},
			poison: {
				locations: str(""),
				value: num(0),
			},
			radiation: {
				locations: str(""),
				value: num(0),
			},
		},
		salvage: {
			tn: num(0),
		},
		wealth: opt(), // not in the old defaults; kept when present
		luckPoints: opt(), // not in the old defaults; kept when present
	}),
	npc: () => ({
		biography: html(""),
		complication: num(20),
		description: str(""),
		level: {
			currentXP: num(0),
			nextLevelXP: num(0),
			rewardXP: num(0),
			value: num(1),
		},
		origin: str(""),
		trait: str(""),
		conditions: {
			alcoholic: bool(false),
			fatigue: num(0),
			hunger: num(0),
			lastChanged: {
				hunger: num(0),
				sleep: num(0),
				thirst: num(0),
			},
			intoxication: num(0),
			sleep: num(0),
			thirst: num(0),
			wellRested: bool(false),
		},
		defense: {
			bonus: num(0),
			value: num(0),
		},
		health: {
			bonus: num(0),
			max: num(0),
			value: num(0),
		},
		initiative: {
			bonus: num(0),
			value: num(0),
		},
		luckPoints: num(0),
		meleeDamage: {
			bonus: num(0),
			value: num(0),
		},
		radiation: num(0),
		resistance: {
			energy: num(0),
			physical: num(0),
			poison: num(0),
			radiation: num(0),
		},
		carryWeight: {
			base: num(0),
			encumbranceLevel: num(0),
			mod: num(0),
			total: num(0),
			value: num(0),
		},
		settlement: {
			action: str("unnasigned"),
			uuid: str(""),
		},
		attributes: {
			agi: {
				value: num(5),
			},
			cha: {
				value: num(5),
			},
			end: {
				value: num(5),
			},
			int: {
				value: num(5),
			},
			luc: {
				value: num(5),
			},
			per: {
				value: num(5),
			},
			str: {
				value: num(5),
			},
		},
		skill: {
			tags: {
				additionalTags: arr([]),
				bonus: num(0),
				max: num(3),
			},
		},
		currency: {
			caps: any(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		body_parts: {
			armL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			armR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			head: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			torso: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
		},
		bodyType: str("humanoid"),
		immunities: {
			poison: bool(false),
			radiation: bool(false),
		},
		category: str("normal"),
		wealth: any(1),
		butchery: opt(), // not in the old defaults; kept when present
	}),
	robot: () => ({
		biography: html(""),
		// Forkout: a character or robot can be a settlement's settler
		settlement: {
			action: str("unnasigned"),
			uuid: str(""),
		},
		complication: num(20),
		description: str(""),
		level: {
			currentXP: num(0),
			nextLevelXP: num(0),
			rewardXP: num(0),
			value: num(1),
		},
		origin: str(""),
		trait: str(""),
		body_parts: {
			armL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			armR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			head: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			legR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			torso: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
		},
		bodyType: str("humanoid"),
		immunities: {
			poison: bool(false),
			radiation: bool(false),
		},
		conditions: {
			alcoholic: bool(false),
			fatigue: num(0),
			hunger: num(0),
			lastChanged: {
				hunger: num(0),
				sleep: num(0),
				thirst: num(0),
			},
			intoxication: num(0),
			sleep: num(0),
			thirst: num(0),
			wellRested: bool(false),
			tinkeredWith: bool(false),
			lastChange: {
				hunger: opt(), // not in the old defaults; kept when present
				sleep: opt(), // not in the old defaults; kept when present
				thirst: opt(), // not in the old defaults; kept when present
			},
		},
		defense: {
			bonus: num(0),
			value: num(0),
		},
		health: {
			bonus: num(0),
			max: num(0),
			value: num(0),
		},
		initiative: {
			bonus: num(0),
			value: num(0),
		},
		luckPoints: num(0),
		meleeDamage: {
			bonus: num(0),
			value: num(0),
		},
		radiation: num(0),
		resistance: {
			energy: num(0),
			physical: num(0),
			poison: num(0),
			radiation: num(0),
		},
		carryWeight: {
			base: num(0),
			encumbranceLevel: num(0),
			mod: num(0),
			total: num(0),
			value: num(0),
		},
		readMagazines: arr([]),
		attributes: {
			agi: {
				value: num(5),
			},
			cha: {
				value: num(5),
			},
			end: {
				value: num(5),
			},
			int: {
				value: num(5),
			},
			luc: {
				value: num(5),
			},
			per: {
				value: num(5),
			},
			str: {
				value: num(5),
			},
		},
		skill: {
			tags: {
				additionalTags: arr([]),
				bonus: num(0),
				max: num(3),
			},
		},
		currency: {
			caps: num(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		tinkeredWith: opt(), // not in the old defaults; kept when present
	}),
	scavenging_location: () => ({
		currency: {
			caps: num(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		caps_roll: str(""),
		category: str(""),
		complications: str(""),
		degree: str("untouched"),
		hazards: str(""),
		inhabitants: str(""),
		item_types: {
			ammunition: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			armor: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			beverages: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			chems: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			clothing: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			food: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			junk: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			other: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			weapons: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			weaponsMelee: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
			weaponsThrown: {
				max: num(0),
				maxSpend: num(0),
				min: num(0),
				spend: num(0),
				table: str(""),
			},
		},
		level: num(0),
		notes: str(""),
		obstacles: str(""),
		prewar_roll: str(""),
		scale: str("tiny"),
	}),
	settlement: () => ({
		currency: {
			caps: num(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		beds: {
			value: num(0),
		},
		defense: {
			value: num(0),
		},
		food: {
			value: num(0),
		},
		happiness: {
			mod: num(0),
			total: num(0),
			value: num(0),
		},
		income: {
			value: num(0),
		},
		leader: str(""),
		people: {
			mod: num(0),
			value: num(0),
		},
		power: {
			min: num(0),
			value: num(0),
		},
		water: {
			value: num(0),
		},
		storage: {
			base: num(0),
			mod: num(0),
			total: num(0),
			value: num(0),
		},
	}),
	vehicle: () => ({
		biography: str(""),
		complication: num(20),
		description: str(""),
		level: {
			currentXP: num(0),
			nextLevelXP: num(0),
			rewardXP: num(0),
			value: num(1),
		},
		origin: str(""),
		trait: str(""),
		carryWeight: {
			base: num(0),
			encumbranceLevel: num(0),
			mod: num(0),
			total: num(0),
			value: num(0),
		},
		currency: {
			caps: num(0),
			other: str(""),
		},
		materials: {
			junk: num(0),
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		body_parts: {
			chassis: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			engine: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			engineL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			engineR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelF: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelFL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelFR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
				wheelFR: {
					injuries: arr([0, 0, 0, 0, 0]),
					injuryOpenCount: num(0),
					injuryTreatedCount: num(0),
					resistance: {
						energy: num(0),
						physical: num(0),
					},
					status: str("healthy"),
				},
			},
			wheelML: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelMR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelRL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelRR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelRL1: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelRR1: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelRL2: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wheelRR2: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wingL: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			wingR: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			weaponNG: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
			weaponDG: {
				injuries: arr([0, 0, 0, 0, 0]),
				injuryOpenCount: num(0),
				injuryTreatedCount: num(0),
				resistance: {
					energy: num(0),
					physical: num(0),
					poison: num(0),
					radiation: num(0),
				},
				status: str("healthy"),
			},
		},
		bodyType: str("carTruck"),
		immunities: {
			poison: bool(true),
			radiation: bool(true),
		},
		category: str("normal"),
		cover: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		fuel: num(0),
		health: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		impact: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		injuries: str(""),
		locations: arr([]),
		passengers: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		resistance: {
			energy: {
				locations: str(""),
				value: num(0),
			},
			physical: {
				locations: str(""),
				value: num(0),
			},
		},
		salvage: {
			tn: num(0),
		},
		scale: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		travel_speed: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		vehicleQuality: {
			cargo_x: {
				rank: num(25),
				value: bool(false),
			},
			cumbersome: {
				rank: num(0),
				value: bool(false),
			},
			enclosed: {
				rank: num(0),
				value: bool(false),
			},
			exposed: {
				rank: num(0),
				value: bool(false),
			},
			high_performance: {
				rank: num(0),
				value: bool(false),
			},
			rugged: {
				rank: num(0),
				value: bool(false),
			},
			single_seat: {
				rank: num(0),
				value: bool(false),
			},
			flying: {
				rank: num(1),
				value: bool(false),
			},
			watercraft: {
				rank: num(0),
				value: bool(false),
			},
		},
		zone_speed: {
			max: num(1),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
	}),
};

/* -------------------------------------------- */
/*  Items                                       */
/* -------------------------------------------- */

const ITEM = {
	addiction: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
	}),
	ammo: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		charges: {
			current: num(0),
			max: num(0),
		},
		effect: str(""),
		fusionCore: bool(false),
		shots: {
			current: num(1),
			max: num(1),
		},
		quantityRoll: str(""),
		type: opt(), // not in the old defaults; kept when present
		multishot: opt(), // not in the old defaults; kept when present
	}),
	apparel: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		equippable: bool(true),
		equipped: bool(false),
		canBeScrapped: bool(true),
		isJunk: bool(false),
		apparelType: str("armor"),
		health: {
			max: num(0),
			min: num(0),
			mod: num(0),
			value: num(0),
		},
		location: {
			armL: bool(false),
			armR: bool(false),
			head: bool(false),
			legL: bool(false),
			legR: bool(false),
			torso: bool(false),
		},
		mods: obj({current: 0, installedMods: "", list: "", max: 0, modded: false}),
		powerArmor: {
			frameId: str(""),
			isFrame: bool(false),
			powered: bool(false),
		},
		resistance: {
			energy: num(0),
			physical: num(0),
			radiation: num(0),
		},
		shadowed: bool(false),
	}),
	apparel_mod: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		attachable: bool(true),
		attached: bool(false),
		canBeScrapped: bool(true),
		isJunk: bool(false),
		apparelType: str(""),
		effect: html(""),
		health: {
			value: num(0),
		},
		location: str(""),
		modType: str("material"),
		perks: str(""),
		resistance: {
			energy: num(0),
			physical: num(0),
			radiation: num(0),
		},
		shadowed: bool(false),
		summary: str(""),
	}),
	books_and_magz: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		effect: html(""),
		publication: str(""),
		read: bool(false),
		uses: {
			max: num(1),
			value: num(0),
		},
	}),
	consumable: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		addiction: num(0),
		addictive: any(false),
		alcoholic: bool(false),
		butchery: bool(false),
		group: str(""),
		consumableType: str("food"),
		duration: str("instant"),
		effect: html(""),
		hp: num(0),
		irradiated: bool(false),
		prepared: bool(false),
		providesCap: bool(false),
		quantityRoll: str(""),
		radiation: num(0),
		radiationDamage: num(1),
		thirstReduction: num(0),
		consumableGroup: opt(), // not in the old defaults; kept when present
	}),
	disease: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		daysInfected: any(0),
		duration: any(1),
		infectionActive: bool(false),
	}),
	miscellany: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		canBeScrapped: bool(true),
		isJunk: bool(false),
		effect: html(""),
		quantityRoll: str(""),
		equipped: opt(), // not in the old defaults; kept when present
	}),
	object_or_structure: () => ({
		description: str(""),
		favorite: bool(false),
		source: str(""),
		constructionTime: num(0),
		effect: str(""),
		itemType: str("crafting_table"),
		materials: {
			common: num(0),
			rare: num(0),
			uncommon: num(0),
		},
		parentItem: str(""),
		perks: str(""),
		rarity: str("common"),
		skills: str(""),
	}),
	perk: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		rank: {
			max: num(1),
			value: num(0),
			levelIncrease: opt(), // not in the old defaults; kept when present
			levelStart: opt(), // not in the old defaults; kept when present
		},
		requirements: str(""),
		requirementsEx: {
			level: num(1),
			levelIncrease: num(0),
			attributes: {
				str: {
					value: num(0),
				},
				per: {
					value: num(0),
				},
				end: {
					value: num(0),
				},
				cha: {
					value: num(0),
				},
				int: {
					value: num(0),
				},
				agi: {
					value: num(0),
				},
				luc: {
					value: num(0),
				},
			},
			isCompanion: bool(false),
			magazineUuids: arr([]),
			notGhoul: bool(false),
			notHuman: bool(false),
			notRadiationImmune: bool(false),
			notRobot: bool(false),
			notSupermutant: bool(false),
		},
	}),
	robot_armor: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		equippable: bool(true),
		equipped: bool(false),
		canBeScrapped: bool(true),
		isJunk: bool(false),
		apparelType: str(""),
		carry: num(0),
		location: {
			armL: bool(false),
			armR: bool(false),
			head: bool(false),
			legL: bool(false),
			legR: bool(false),
			torso: bool(false),
		},
		perks: str(""),
		resistance: {
			energy: num(0),
			physical: num(0),
			radiation: num(0),
		},
		mods: opt(), // not in the old defaults; kept when present
	}),
	robot_mod: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		equippable: bool(true),
		equipped: bool(false),
		canBeScrapped: bool(true),
		isJunk: bool(false),
		effect: html(""),
		perks: str(""),
	}),
	skill: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		defaultAttribute: str("str"),
		summary: str(""),
		tag: bool(false),
		value: num(0),
	}),
	special_ability: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
	}),
	trait: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
	}),
	weapon: () => ({
		description: html(""),
		favorite: bool(false),
		source: str(""),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		equippable: bool(true),
		equipped: bool(false),
		canBeScrapped: bool(true),
		isJunk: bool(false),
		ammo: str(""),
		ammoPerShot: num(1),
		attribute: str(""),
		condition: str(""),
		consumedOnUse: bool(false),
		creatureAttribute: str(""),
		creatureSkill: str(""),
		damage: {
			damageEffect: {
				arc: {
					rank: num(0),
					value: any(0),
				},
				breaking: {
					rank: num(0),
					value: any(0),
				},
				burst: {
					rank: num(0),
					value: any(0),
				},
				freeze: {
					rank: num(0),
					value: any(0),
				},
				persistent: {
					rank: num(0),
					value: any(0),
				},
				piercing_x: {
					rank: num(1),
					value: any(0),
				},
				radioactive: {
					rank: num(0),
					value: any(0),
				},
				spread: {
					rank: num(0),
					value: any(0),
				},
				stun: {
					rank: num(0),
					value: any(0),
				},
				tranquilize_x: {
					rank: num(1),
					value: any(0),
				},
				vicious: {
					rank: num(0),
					value: any(0),
				},
			},
			damageType: {
				energy: bool(false),
				physical: bool(false),
				poison: bool(false),
				radiation: bool(false),
			},
			originalDamageType: {
				energy: bool(false),
				physical: bool(false),
				poison: bool(false),
				radiation: bool(false),
			},
			originalRating: num(0),
			rating: num(1),
			weaponQuality: {
				accurate: {
					rank: num(0),
					value: any(0),
				},
				aquatic: {
					rank: num(0),
					value: any(0),
				},
				ammo_hungry_x: {
					rank: num(1),
					value: any(0),
				},
				blast: {
					rank: num(0),
					value: any(0),
				},
				bombard: {
					rank: num(0),
					value: any(0),
				},
				close_quarters: {
					rank: num(0),
					value: any(0),
				},
				concealed: {
					rank: num(0),
					value: any(0),
				},
				debilitating: {
					rank: num(0),
					value: any(0),
				},
				delay_x: {
					rank: num(1),
					value: any(0),
				},
				gatling: {
					rank: num(0),
					value: any(0),
				},
				fuel_x: {
					rank: num(1),
					value: num(0),
				},
				inaccurate: {
					rank: num(0),
					value: any(0),
				},
				limited: {
					rank: num(0),
					value: any(0),
				},
				mine: {
					rank: num(0),
					value: any(0),
				},
				night_vision: {
					rank: num(0),
					value: any(0),
				},
				parry: {
					rank: num(0),
					value: any(0),
				},
				placed: {
					rank: num(0),
					value: any(0),
				},
				recoil_x: {
					rank: num(1),
					value: any(0),
				},
				recon: {
					rank: num(0),
					value: any(0),
				},
				reliable: {
					rank: num(0),
					value: any(0),
				},
				slow_load: {
					rank: num(0),
					value: any(0),
				},
				suppressed: {
					rank: num(0),
					value: any(0),
				},
				surge: {
					rank: num(0),
					value: any(0),
				},
				thrown: {
					rank: num(0),
					value: any(0),
				},
				two_handed: {
					rank: num(0),
					value: any(0),
				},
				unreliable: {
					rank: num(0),
					value: any(0),
				},
				unstable_radiation: {
					rank: num(0),
					value: any(0),
				},
				wrangle: {
					rank: num(0),
					value: any(0),
				},
			},
		},
		fireRate: num(0),
		melee: bool(false),
		mods: obj({current: 0, installedMods: "", list: "", max: 0, modded: false}),
		naturalWeapon: bool(false),
		originalAmmoPerShot: num(0),
		quantityRoll: str(""),
		range: str(""),
		skill: str(""),
		tear: num(0),
		weaponType: str(""),
	}),
	weapon_mod: () => ({
		description: str(""),
		favorite: bool(false),
		source: str(""),
		attachable: bool(true),
		attached: bool(false),
		cost: num(0),
		quantity: num(1),
		rarity: num(0),
		stashed: bool(false),
		weight: num(0),
		modEffects: {
			ammo: str(""),
			ammoPerShot: num(0),
			damage: {
				damageEffect: {
					arc: {
						rank: num(0),
						value: num(0),
					},
					breaking: {
						rank: num(0),
						value: num(0),
					},
					burst: {
						rank: num(0),
						value: num(0),
					},
					freeze: {
						rank: num(0),
						value: num(0),
					},
					persistent: {
						rank: num(0),
						value: num(0),
					},
					piercing_x: {
						rank: num(0),
						value: num(0),
					},
					radioactive: {
						rank: num(0),
						value: num(0),
					},
					spread: {
						rank: num(0),
						value: num(0),
					},
					stun: {
						rank: num(0),
						value: num(0),
					},
					tranquilize_x: {
						rank: num(0),
						value: num(0),
					},
					vicious: {
						rank: num(0),
						value: num(0),
					},
				},
				damageType: {
					energy: bool(false),
					physical: bool(false),
					poison: bool(false),
					radiation: bool(false),
				},
				overrideDamage: str("modify"),
				rating: num(0),
				weaponQuality: {
					accurate: {
						rank: num(0),
						value: num(0),
					},
					aquatic: {
						rank: num(0),
						value: num(0),
					},
					ammo_hungry_x: {
						rank: num(0),
						value: num(0),
					},
					blast: {
						rank: num(0),
						value: num(0),
					},
					bombard: {
						rank: num(0),
						value: num(0),
					},
					close_quarters: {
						rank: num(0),
						value: num(0),
					},
					concealed: {
						rank: num(0),
						value: num(0),
					},
					debilitating: {
						rank: num(0),
						value: num(0),
					},
					delay_x: {
						rank: num(0),
						value: num(0),
					},
					fuel_x: {
						rank: num(1),
						value: num(0),
					},
					gatling: {
						rank: num(0),
						value: num(0),
					},
					inaccurate: {
						rank: num(0),
						value: num(0),
					},
					limited: {
						rank: num(0),
						value: num(0),
					},
					mine: {
						rank: num(0),
						value: num(0),
					},
					night_vision: {
						rank: num(0),
						value: num(0),
					},
					parry: {
						rank: num(0),
						value: num(0),
					},
					placed: {
						rank: num(0),
						value: num(0),
					},
					recoil_x: {
						rank: num(0),
						value: num(0),
					},
					recon: {
						rank: num(0),
						value: num(0),
					},
					reliable: {
						rank: num(0),
						value: num(0),
					},
					slow_load: {
						rank: num(0),
						value: num(0),
					},
					suppressed: {
						rank: num(0),
						value: num(0),
					},
					surge: {
						rank: num(0),
						value: num(0),
					},
					thrown: {
						rank: num(0),
						value: num(0),
					},
					two_handed: {
						rank: num(0),
						value: num(0),
					},
					unreliable: {
						rank: num(0),
						value: num(0),
					},
					unstable_radiation: {
						rank: num(0),
						value: num(0),
					},
					wrangle: {
						rank: num(0),
						value: num(0),
					},
				},
			},
			effect: html(""),
			fireRate: num(0),
			info: str(""),
			range: num(0),
			summary: str(""),
			damageEffect: opt(), // not in the old defaults; kept when present
			damageRating: opt(), // not in the old defaults; kept when present
		},
		modType: str(""),
		namePrefix: str(""),
		perks: str(""),
		weaponType: str(""),
		qualities: opt(), // not in the old defaults; kept when present
	}),
};

export const ActorDataModels = models(ACTOR, "Actor");
export const ItemDataModels = models(ITEM, "Item");
