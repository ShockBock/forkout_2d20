import FalloutNpcSheet from "./FalloutNpcSheet.mjs";

export default class FalloutCreatureSheet extends FalloutNpcSheet {

	static DEFAULT_OPTIONS = {
		position: { width: 690, height: 635 },
	};

	static SHEET_CLASSES = ["fallout", "sheet", "creature"];
}
