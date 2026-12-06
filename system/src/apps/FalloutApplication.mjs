const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
const { FormDataExtended } = foundry.applications.ux;

/**
 * Base for the system's small windows, on Foundry's ApplicationV2.
 *
 * Subclasses keep the shape they had as old-style (V1) Applications:
 * - a `template` getter (or static TEMPLATE) naming one Handlebars template;
 * - getData() building its context;
 * - activateListeners(html), with html a jQuery of the window;
 * - for forms (DEFAULT_OPTIONS.tag "form"): _updateObject(event, formData) with
 *   the flat form data, and optionally _onChangeInput(event) on each change.
 * The constructor takes (object, options) as before; `object` is kept.
 */
export default class FalloutApplication extends HandlebarsApplicationMixin(ApplicationV2) {

	constructor(object = {}, options = {}) {
		super(options);
		this.object = object;
	}

	static DEFAULT_OPTIONS = {
		classes: ["fallout"],
		window: { resizable: false },
		position: { width: "auto", height: "auto" },
		form: {
			handler: FalloutApplication.#onSubmit,
			submitOnChange: false,
			closeOnSubmit: false,
		},
	};

	/** The template, when a subclass names it statically. */
	static TEMPLATE = "";

	get template() {
		return this.constructor.TEMPLATE;
	}

	/** One part: the subclass's template. */
	_configureRenderParts(options) {
		return { main: { template: this.template } };
	}

	getData(options = {}) {
		return {
			cssClass: this.options.classes.join(" "),
			object: this.object,
			options: this.options,
			title: this.title,
		};
	}

	async _prepareContext(options) {
		return this.getData(options);
	}

	_onRender(context, options) {
		super._onRender(context, options);
		this.activateListeners($(this.element));
	}

	activateListeners(html) {}

	/** The form element (forms only). */
	get form() {
		return this.element?.tagName === "FORM" ? this.element : null;
	}

	/** The form's data, flat (dotted keys), as the old forms had it. */
	_getSubmitData() {
		return this.form ? new FormDataExtended(this.form).object : {};
	}

	_onChangeForm(formConfig, event) {
		this._onChangeInput?.(event);
		super._onChangeForm(formConfig, event);
	}

	static async #onSubmit(event, form, formData) {
		return this._updateObject?.(event, formData.object);
	}
}
