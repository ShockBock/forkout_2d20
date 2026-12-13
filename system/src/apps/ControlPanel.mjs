import { SYSTEM_ID } from "../config.mjs";
import { BUTTON_SOUND, LIMIT_SOUND, RollerPanel, playSound } from "../roller/RollerPanel.mjs";

/**
 * The control panel along the bottom of the screen (assets/ui/control_panel.webp),
 * in place of Foundry's macro hotbar and the old AP tracker windows:
 * - a green screen of the current actor's favorite weapons, with page keys
 * - a red key for the token's Pip-Boy light
 * - ten macro keys and a page counter (Foundry's hotbar pages 1-5)
 * - Player AP and Overseer AP counters with up / down keys
 *
 * Foundry's hotbar stays rendered but hidden, so its page, its number keys and
 * its macro context menu keep working; this panel shows what it holds.
 * Positions are artwork pixels (3528 x 766); the panel is scaled by --cp-s.
 */

const ART_WIDTH = 3528;
const ART_HEIGHT = 766;
const MAX_SCALE = 0.29;
const MIN_SCALE = 0.1;
const CHAT_GAP = 8;
const WEAPON_ROWS = 4;
const PRESS_MS = 500;
const MACRO_PRESS_MS = 250; // macro keys spring back sooner

// Pip-Boy light: bright to the end of Close range, dim to the end of Medium.
// Zone width comes from the Foundout module's "Range zone width (hexes)"; a
// hex on a Foundout scene is 32 pixels across, elsewhere one grid space.
const FOUNDOUT = "fo2-maps";
const DEFAULT_ZONE_HEXES = 3;
const LIGHT_FLAG = "pipBoyLight";
const LIGHT_OFF = { dim: 0, bright: 0 };

const loc = key => game.i18n.localize(`FALLOUT.CONTROL_PANEL.${key}`);

const esc = text => foundry.utils.escapeHTML(String(text ?? ""));

export default class ControlPanel {

	static #instance;

	element;

	dials;

	weaponPage = 0;

	maxMode = false;

	#refreshQueued = false;


	static get instance() {
		return ControlPanel.#instance;
	}


	/** Build the panel (once, on ready) and keep it up to date. */
	static initialise() {
		if (ControlPanel.#instance) {
			return;
		}
		ControlPanel.#instance = new ControlPanel();
		ControlPanel.#instance.#build();
		ControlPanel.#registerHooks();
	}


	static refresh() {
		ControlPanel.#instance?.queueRefresh();
	}


	static registerSettings() {
		game.settings.register(SYSTEM_ID, "pipBoyLightColor", {
			name: "FALLOUT.SETTINGS.pipBoyLightColor.name",
			hint: "FALLOUT.SETTINGS.pipBoyLightColor.hint",
			scope: "world",
			config: true,
			type: new foundry.data.fields.ColorField({ nullable: false, initial: "#9effa8" }),
			default: "#9effa8",
		});
		// Foundry's Color Intensity: how strongly the light tints what it falls
		// on. It changes nothing about what tokens can see.
		game.settings.register(SYSTEM_ID, "pipBoyLightOpacity", {
			name: "FALLOUT.SETTINGS.pipBoyLightOpacity.name",
			hint: "FALLOUT.SETTINGS.pipBoyLightOpacity.hint",
			scope: "world",
			config: true,
			type: new foundry.data.fields.NumberField({
				nullable: false, min: 0, max: 1, step: 0.05, initial: 1,
			}),
			default: 1,
		});
		// the panel's size, as dragged by its corner handle (0: the normal size)
		game.settings.register(SYSTEM_ID, "controlPanelScale", {
			scope: "client",
			config: false,
			type: Number,
			default: 0,
		});
	}


	/** Zone width in hexes, and scene distance units per hex. */
	static zoneUnits(scene) {
		const key = `${FOUNDOUT}.zoneWidth`;
		const width = game.settings.settings.has(key)
			? Math.max(1, Number(game.settings.get(FOUNDOUT, "zoneWidth")) || 1)
			: DEFAULT_ZONE_HEXES;
		const g = scene.grid;
		const hexPixels = scene.flags?.[FOUNDOUT]?.lattice ? 32 : g.size;
		return { width, unit: (hexPixels * g.distance) / g.size };
	}


	/** The light the red key switches on, for a token's scene. */
	static lightData(scene) {
		const { width, unit } = ControlPanel.zoneUnits(scene);
		return {
			dim: 2 * width * unit,
			bright: width * unit,
			angle: 60,
			alpha: game.settings.get(SYSTEM_ID, "pipBoyLightOpacity") ?? 1,
			color: game.settings.get(SYSTEM_ID, "pipBoyLightColor") || "#9effa8",
		};
	}


	/** The active GM brings every lit Pip-Boy light up to date (color or zone width changed). */
	static async #resyncLights() {
		if (!game.users.activeGM?.isSelf) {
			return;
		}
		for (const scene of game.scenes) {
			const updates = scene.tokens
				.filter(t => t.getFlag(SYSTEM_ID, LIGHT_FLAG))
				.map(t => ({ _id: t.id, light: ControlPanel.lightData(scene) }));
			if (updates.length) {
				await scene.updateEmbeddedDocuments("Token", updates);
			}
		}
	}


	static #registerHooks() {
		const refresh = () => ControlPanel.refresh();
		const actorItem = item => {
			if (item.parent === ControlPanel.#instance?.actor) {
				refresh();
			}
		};

		Hooks.on("renderHotbar", refresh);
		const onSetting = setting => {
			if (setting.key?.startsWith(`${SYSTEM_ID}.`)) {
				refresh();
			}
			if ([
				`${SYSTEM_ID}.pipBoyLightColor`,
				`${SYSTEM_ID}.pipBoyLightOpacity`,
				`${FOUNDOUT}.zoneWidth`,
			].includes(setting.key)) {
				ControlPanel.#resyncLights();
			}
		};
		// a world setting changed for the first time is created, not updated
		Hooks.on("createSetting", onSetting);
		Hooks.on("updateSetting", onSetting);
		// keep clear of the chat input when it moves out beside the sidebar
		const place = () => ControlPanel.#instance?.queuePlace();
		Hooks.on("changeSidebarTab", place);
		Hooks.on("collapseSidebar", place);
		Hooks.on("renderChatLog", place);
		const observer = new ResizeObserver(place);
		for (const selector of ["#ui-right", "#ui-bottom", "#chat-notifications"]) {
			const node = document.querySelector(selector);
			if (node) {
				observer.observe(node);
			}
		}
		Hooks.on("controlToken", () => {
			ControlPanel.#instance.weaponPage = 0;
			refresh();
		});
		Hooks.on("canvasReady", refresh);
		Hooks.on("updateUser", refresh);
		Hooks.on("updateActor", refresh);
		Hooks.on("updateToken", refresh);
		Hooks.on("createItem", actorItem);
		Hooks.on("updateItem", actorItem);
		Hooks.on("deleteItem", actorItem);
		window.addEventListener("resize", () => ControlPanel.#instance?.fit());
		Hooks.on("clientSettingChanged", key => {
			if (key === "core.uiConfig") {
				ControlPanel.#instance?.fit();
			}
		});
	}


	/* ------------------------------ state ------------------------------ */

	/** The token the panel works for: the first one controlled, else the user's character's. */
	get token() {
		const controlled = canvas?.tokens?.controlled?.[0];
		if (controlled) {
			return controlled;
		}
		const character = game.user.character;
		return character?.getActiveTokens(true)?.[0] ?? null;
	}


	get actor() {
		return this.token?.actor ?? game.user.character ?? null;
	}


	/** For the GM, an NPC or creature lists every attack, as on its ABILITIES tab. */
	get showsAttacks() {
		return game.user.isGM && ["npc", "creature"].includes(this.actor?.type);
	}


	get favoriteWeapons() {
		const items = this.actor?.items ?? [];
		const all = this.showsAttacks;
		return items.filter(i => i.type === "weapon" && (all || i.system.favorite));
	}


	get page() {
		return ui.hotbar?.page ?? 1;
	}


	get canSeeOverseerAP() {
		return game.user.isGM || game.settings.get(SYSTEM_ID, "gmMomentumShowToPlayers");
	}


	get canSetMaxAP() {
		return game.user.isGM || game.settings.get(SYSTEM_ID, "maxAppShowToPlayers");
	}


	get lightOn() {
		const doc = this.token?.document;
		if (!doc) {
			return false;
		}
		const light = doc.light;
		return !!doc.getFlag(SYSTEM_ID, LIGHT_FLAG) || (light.dim > 0) || (light.bright > 0);
	}


	/* ------------------------------ build ------------------------------ */

	#build() {
		const el = document.createElement("div");
		el.id = "forkout-control-panel";
		el.className = "forkout-cp";
		el.innerHTML = this.#markup();
		this.element = el;

		const uiBottom = document.querySelector("#ui-bottom");
		const hotbar = uiBottom?.querySelector("#hotbar");
		if (hotbar) {
			uiBottom.insertBefore(el, hotbar);
		}
		else {
			(uiBottom ?? document.body).append(el);
		}
		document.body.classList.add("forkout-cp-active");

		const values = this.#values();
		for (const [field, value] of Object.entries(values)) {
			el.querySelector(`input[name="${field}"]`).value = value;
		}
		this.dials = new RollerPanel($(el), {
			page: [1, 5],
			party: [0, 99],
			gm: [0, 99],
		});
		this.dials.buildDials();

		this.#listen();
		this.#createContextMenu();
		this.fit();
		this.refresh();
	}


	#markup() {
		// the upper key of each pair shows an up triangle, the lower one a down triangle
		const key = (cls, action, delta, tip) => `<a class="cp-key ${cls}" data-action="${action}"`
			+ ` data-delta="${delta}" data-tooltip="${esc(loc(tip))}">`
			+ `<i class="cp-tri ${cls.endsWith("-up") ? "up" : "down"}"></i></a>`;
		const dials = field => `<input type="hidden" name="${field}" value="0">`
			+ `<div class="cp-dials cp-${field}-dials">`
			+ `<div class="fr-dial cp-tens" data-field="${field}" data-place="tens"></div>`
			+ `<div class="fr-dial cp-units" data-field="${field}" data-place="units"></div>`
			+ "</div>";
		const slots = Array.from({ length: 10 }, (v, i) => {
			const slot = i + 1;
			return `<li class="cp-slot slot open" data-slot="${slot}"><img alt=""></li>`;
		}).join("");

		return `<div class="cp-resize" data-tooltip="${esc(loc("Resize"))}">
			<i class="fa-solid fa-left-right fa-rotate-by"></i>
		</div>
		<div class="cp-panel">
			<div class="cp-screen"><div class="cp-who"></div><ol class="cp-weapons"></ol><div class="cp-message"></div></div>
			${key("cp-weapon-up", "weapons", -1, "PreviousWeapons")}
			${key("cp-weapon-down", "weapons", 1, "NextWeapons")}
			<a class="cp-light" data-action="light" data-tooltip="${esc(loc("Light"))}">
				<i class="fa-solid fa-lightbulb"></i>
			</a>
			<div class="cp-tape cp-macros-tape"><span>${esc(loc("Macros"))}</span></div>
			<div class="cp-page-label">${esc(loc("Page"))}</div>
			<input type="hidden" name="page" value="1">
			<div class="fr-dial cp-page-dial" data-field="page" data-place="all"></div>
			${key("cp-page-up", "page", 1, "NextPage")}
			${key("cp-page-down", "page", -1, "PreviousPage")}
			<ol class="cp-macros">${slots}</ol>
			<div class="cp-tape cp-party-tape">
				<span class="cp-party-label"></span>
				<a class="cp-gear" data-action="maxMode" data-tooltip="${esc(loc("MaxAPTip"))}">
					<i class="fa-solid fa-gear"></i>
				</a>
			</div>
			${dials("party")}
			${key("cp-party-up", "party", 1, "AddAP")}
			${key("cp-party-down", "party", -1, "RemoveAP")}
			<div class="cp-tape cp-gm-tape"><span class="cp-gm-label"></span></div>
			${dials("gm")}
			${key("cp-gm-up", "gm", 1, "AddAP")}
			${key("cp-gm-down", "gm", -1, "RemoveAP")}
		</div>`;
	}


	/**
	 * Size and place the panel. At its normal size it is centred under the
	 * canvas, as large as the room allows up to MAX_SCALE. A size dragged with
	 * the corner handle keeps that left edge (the bottom-left corner stays put)
	 * and is held to the room to the right of it.
	 */
	fit() {
		const room = this.element.parentElement?.clientWidth || window.innerWidth;
		const normal = Math.min(MAX_SCALE, room / ART_WIDTH);
		const left = Math.max(0, (room - (ART_WIDTH * normal)) / 2);
		const chosen = Number(game.settings.get(SYSTEM_ID, "controlPanelScale")) || normal;
		const most = Math.max(MIN_SCALE, (room - left) / ART_WIDTH);
		const scale = Math.max(MIN_SCALE, Math.min(most, chosen));
		this.element.style.setProperty("--cp-s", scale.toFixed(4));
		this.element.style.setProperty("--cp-left", `${left.toFixed(1)}px`);
		this.place();
	}


	queuePlace() {
		cancelAnimationFrame(this._placeFrame);
		this._placeFrame = requestAnimationFrame(() => this.place());
	}


	/**
	 * Slide left, out from under the chat input while it sits beside the
	 * sidebar (any tab but Chat open), and back once it has gone.
	 */
	place() {
		const el = this.element;
		// where the panel stands unslid (its slide may be part way through)
		const rect = el.getBoundingClientRect();
		const zoom = (rect.width / el.offsetWidth) || 1;
		const slid = parseFloat(getComputedStyle(el).translate) || 0;
		const homeLeft = rect.left - (slid * zoom);
		const homeRight = homeLeft + (el.offsetWidth * zoom);

		let slide = 0;
		const input = document.querySelector("#chat-message");
		const inSidebar = input?.closest("#sidebar");
		const box = (input && !inSidebar) ? input.getBoundingClientRect() : null;
		if (box?.width && (box.bottom > rect.top) && (box.top < rect.bottom)
			&& (box.left < homeRight) && (box.right > homeLeft)) {
			const players = document.querySelector("#players")?.getBoundingClientRect();
			const floor = players?.width ? players.right + CHAT_GAP : 0;
			const wanted = homeRight - box.left + CHAT_GAP;
			slide = Math.max(0, Math.min(wanted, homeLeft - floor)) / zoom;
		}
		el.dataset.slide = slide;
		el.style.setProperty("--cp-slide", `${-slide}px`);
	}


	/** Drag the top-right handle: resize about the bottom-left corner, keeping the shape. */
	#onResizeStart(event) {
		if (event.button !== 0) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const el = this.element;
		const handle = event.currentTarget;
		const start = el.getBoundingClientRect();
		const startScale = Number(el.style.getPropertyValue("--cp-s")) || MAX_SCALE;
		const aspect = ART_WIDTH / ART_HEIGHT;
		el.classList.add("resizing");
		handle.setPointerCapture(event.pointerId);

		const move = e => {
			// follow whichever of the pointer's moves (across or up) asks for more
			const across = e.clientX - start.left;
			const up = (start.bottom - e.clientY) * aspect;
			const width = Math.max(across, up, 1);
			const scale = startScale * (width / start.width);
			const room = el.parentElement?.clientWidth || window.innerWidth;
			const left = parseFloat(el.style.getPropertyValue("--cp-left")) || 0;
			const most = Math.max(MIN_SCALE, (room - left) / ART_WIDTH);
			el.style.setProperty("--cp-s", Math.max(MIN_SCALE, Math.min(most, scale)).toFixed(4));
		};
		const end = async e => {
			handle.removeEventListener("pointermove", move);
			handle.removeEventListener("pointerup", end);
			handle.removeEventListener("pointercancel", end);
			handle.releasePointerCapture?.(e.pointerId);
			el.classList.remove("resizing");
			const scale = Number(el.style.getPropertyValue("--cp-s"));
			await game.settings.set(SYSTEM_ID, "controlPanelScale", scale);
			this.place();
		};
		handle.addEventListener("pointermove", move);
		handle.addEventListener("pointerup", end);
		handle.addEventListener("pointercancel", end);
	}


	/** Double-click the handle: back to the normal size. */
	async #onResizeReset(event) {
		event.preventDefault();
		await game.settings.set(SYSTEM_ID, "controlPanelScale", 0);
		this.fit();
	}


	/* ------------------------------ refresh ------------------------------ */

	queueRefresh() {
		if (this.#refreshQueued) {
			return;
		}
		this.#refreshQueued = true;
		requestAnimationFrame(() => {
			this.#refreshQueued = false;
			this.refresh();
		});
	}


	#values() {
		const partyKey = this.maxMode ? "maxAP" : "partyAP";
		return {
			page: this.page,
			party: Math.min(99, game.settings.get(SYSTEM_ID, partyKey)),
			gm: this.canSeeOverseerAP ? Math.min(99, game.settings.get(SYSTEM_ID, "gmAP")) : 0,
		};
	}


	refresh() {
		const el = this.element;
		if (!el) {
			return;
		}
		if (!this.canSetMaxAP) {
			this.maxMode = false;
		}

		this.#refreshWeapons();
		this.#refreshMacros();

		// light key
		el.querySelector(".cp-light").classList.toggle("lit", this.lightOn);
		el.querySelector(".cp-light").classList.toggle("disabled", !this.token);

		// counters
		for (const [field, value] of Object.entries(this.#values())) {
			this.dials.setValue(field, value);
		}

		el.querySelector(".cp-party-label").textContent = loc(this.maxMode ? "MaxPlayerAP" : "PlayerAP");
		const gear = el.querySelector(".cp-gear");
		gear.hidden = !this.canSetMaxAP;
		gear.classList.toggle("active", this.maxMode);

		const redacted = !this.canSeeOverseerAP;
		el.querySelector(".cp-gm-label").textContent = loc(redacted ? "Redacted" : "OverseerAP");
		el.querySelector(".cp-gm-dials").classList.toggle("redacted", redacted);
		el.classList.toggle("cp-gm-locked", !game.user.isGM);
	}


	#refreshWeapons() {
		const el = this.element;
		const list = el.querySelector(".cp-weapons");
		const message = el.querySelector(".cp-message");
		const actor = this.actor;
		const weapons = this.favoriteWeapons;
		const pages = Math.max(1, Math.ceil(weapons.length / WEAPON_ROWS));
		this.weaponPage = Math.max(0, Math.min(pages - 1, this.weaponPage));

		const first = this.weaponPage * WEAPON_ROWS;
		const shown = weapons.slice(first, first + WEAPON_ROWS);
		list.innerHTML = shown.map(w => `<li class="cp-weapon" data-uuid="${w.uuid}">
			<a class="cp-attack" data-tooltip="${esc(loc("Attack"))}">
				<img src="${esc(w.img)}" alt="">
				<span class="cp-weapon-name">${esc(w.name)}</span>
			</a>
			<a class="cp-damage" data-tooltip="${esc(loc("Damage"))}">
				${esc(w.currentWeaponDamage)}<span class="fo-pip-boy"></span>
			</a>
		</li>`).join("");

		// the GM sees whose weapons they are, above the list, while a token is selected
		const selected = game.user.isGM ? canvas?.tokens?.controlled?.[0] : null;
		const who = selected ? (selected.document.name || actor?.name || "") : "";
		el.querySelector(".cp-who").textContent = who;
		el.querySelector(".cp-screen").classList.toggle("named", !!who);

		message.textContent = !actor ? loc("NoActor") : (weapons.length ? ""
			: loc(this.showsAttacks ? "NoAttacks" : "NoWeapons"));
		el.querySelector(".cp-weapon-up").classList.toggle("disabled", this.weaponPage <= 0);
		el.querySelector(".cp-weapon-down").classList.toggle("disabled", this.weaponPage >= pages - 1);
	}


	#refreshMacros() {
		const keys = this.element.querySelectorAll(".cp-slot");
		const slots = game.user.getHotbarMacros(this.page);
		for (const [i, { slot, macro }] of slots.entries()) {
			const li = keys[i];
			if (!li) {
				continue;
			}
			li.dataset.slot = slot;
			li.classList.toggle("full", !!macro);
			li.classList.toggle("open", !macro);
			li.draggable = !!macro;
			const img = li.querySelector("img");
			if (macro) {
				img.src = macro.img;
				img.hidden = false;
				li.dataset.tooltip = macro.name;
			}
			else {
				img.removeAttribute("src");
				img.hidden = true;
				delete li.dataset.tooltip;
			}
		}
	}


	/* ------------------------------ input ------------------------------ */

	#listen() {
		const el = this.element;
		const handle = el.querySelector(".cp-resize");
		handle.addEventListener("pointerdown", e => this.#onResizeStart(e));
		handle.addEventListener("dblclick", e => this.#onResizeReset(e));

		el.addEventListener("pointerdown", event => {
			if (event.button !== 0) {
				return;
			}
			const key = event.target.closest(".cp-key, .cp-light, .cp-slot, .cp-gear, .cp-weapon a");
			if (!key) {
				return;
			}
			playSound(this.#refused(key) ? LIMIT_SOUND : BUTTON_SOUND);
		});

		el.addEventListener("click", event => {
			const target = event.target;
			const slot = target.closest(".cp-slot");
			if (slot) {
				return this.#onMacro(slot);
			}
			const weapon = target.closest(".cp-weapon");
			if (weapon) {
				const item = fromUuidSync(weapon.dataset.uuid);
				if (target.closest(".cp-damage")) {
					return item?.rollWeaponDamage();
				}
				return item?.rollWeaponAttack();
			}
			const key = target.closest("[data-action]");
			if (!key || this.#refused(key)) {
				return;
			}
			const delta = Number(key.dataset.delta);
			switch (key.dataset.action) {
				case "weapons":
					this.weaponPage += delta;
					return this.refresh();
				case "page":
					return ui.hotbar.changePage(this.page + delta);
				case "light":
					return this.#toggleLight();
				case "maxMode":
					this.maxMode = !this.maxMode;
					return this.refresh();
				case "party":
					return fallout.PartyAP.adjustAP(this.maxMode ? "maxAP" : "partyAP", delta);
				case "gm":
					return fallout.PartyAP.adjustAP("gmAP", delta);
			}
		});

		el.addEventListener("wheel", event => {
			const dial = event.target.closest(".cp-page-dial");
			if (!dial || !event.deltaY) {
				return;
			}
			event.preventDefault();
			const delta = event.deltaY < 0 ? 1 : -1;
			const next = this.page + delta;
			if ((next >= 1) && (next <= 5)) {
				ui.hotbar.changePage(next);
			}
		}, { passive: false });

		// macros: drag between slots, drop documents onto them
		el.addEventListener("dragstart", event => this.#onDragStart(event));
		el.addEventListener("dragover", event => {
			if (event.target.closest(".cp-slot")) {
				event.preventDefault();
			}
		});
		el.addEventListener("drop", event => this.#onDrop(event));
	}


	/** Would this key do nothing (at a limit, or not this user's to press)? */
	#refused(key) {
		const action = key.dataset.action;
		const delta = Number(key.dataset.delta);
		if (key.classList.contains("disabled")) {
			return true;
		}
		if (action === "page") {
			const next = this.page + delta;
			return (next < 1) || (next > 5);
		}
		if (action === "party") {
			const field = this.maxMode ? "maxAP" : "partyAP";
			const value = game.settings.get(SYSTEM_ID, field);
			const max = this.maxMode ? 99 : game.settings.get(SYSTEM_ID, "maxAP");
			return (value + delta < 0) || (value + delta > max);
		}
		if (action === "gm") {
			const value = game.settings.get(SYSTEM_ID, "gmAP");
			return !game.user.isGM || (value + delta < 0) || (value + delta > 99);
		}
		return false;
	}


	/** Show a key pressed in for a moment. */
	static press(element, ms = PRESS_MS) {
		element.classList.add("pressed");
		clearTimeout(element._cpPress);
		element._cpPress = setTimeout(() => element.classList.remove("pressed"), ms);
	}


	async #onMacro(slot) {
		ControlPanel.press(slot, MACRO_PRESS_MS);
		const macro = game.macros.get(game.user.hotbar[slot.dataset.slot]);
		if (macro) {
			return macro.execute();
		}
		// an empty key: a new macro for it, as Foundry's hotbar does
		const cls = getDocumentClass("Macro");
		const created = new cls({ name: cls.defaultName({ type: "chat" }), type: "chat", scope: "global" });
		return created.sheet.render({ force: true, hotbarSlot: slot.dataset.slot });
	}


	async #toggleLight() {
		const token = this.token;
		if (!token?.document?.isOwner) {
			return;
		}
		const doc = token.document;
		if (this.lightOn) {
			// off, with the token's own color, beam and intensity back
			const saved = doc.getFlag(SYSTEM_ID, LIGHT_FLAG);
			const own = (typeof saved === "object") ? saved : {};
			await doc.update({
				light: { ...own, ...LIGHT_OFF },
				[`flags.${SYSTEM_ID}.-=${LIGHT_FLAG}`]: null,
			});
		}
		else {
			const { color, angle, alpha } = doc.light;
			await doc.update({
				light: ControlPanel.lightData(doc.parent),
				[`flags.${SYSTEM_ID}.${LIGHT_FLAG}`]: { color: color?.css ?? color ?? null, angle, alpha },
			});
		}
	}


	#createContextMenu() {
		const ContextMenu = foundry.applications.ux.ContextMenu.implementation;
		new ContextMenu(this.element, ".cp-slot.full", ui.hotbar._getContextMenuOptions(), {
			jQuery: false,
			fixed: true,
		});
	}


	#onDragStart(event) {
		const li = event.target.closest(".cp-slot.full");
		const macro = li ? game.macros.get(game.user.hotbar[li.dataset.slot]) : null;
		if (!macro || ui.hotbar.locked) {
			if (macro) {
				ui.notifications.warn("HOTBAR.IsLocked", { localize: true });
			}
			event.preventDefault();
			return;
		}
		const data = foundry.utils.mergeObject(macro.toDragData(), { slot: li.dataset.slot });
		event.dataTransfer.setData("text/plain", JSON.stringify(data));
	}


	/** Drop a macro or document onto a key, as onto Foundry's hotbar. */
	async #onDrop(event) {
		const li = event.target.closest(".cp-slot");
		if (!li) {
			return;
		}
		event.preventDefault();
		const dropSlot = li.dataset.slot;
		if (ui.hotbar.locked) {
			ui.notifications.warn("HOTBAR.IsLocked", { localize: true });
			return;
		}
		const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
		if (data.slot === dropSlot) {
			return;
		}
		if (Hooks.call("hotbarDrop", ui.hotbar, data, dropSlot) === false) {
			return;
		}
		const cls = getDocumentClass(data.type);
		const doc = await cls?.fromDropData(data);
		if (!doc) {
			return;
		}
		let macro;
		if (data.type === "Macro") {
			macro = game.macros.has(doc.id) ? doc : await cls.create(doc.toObject());
		}
		else if (data.type === "RollTable") {
			macro = await ui.hotbar._createRollTableRollMacro(doc);
		}
		else {
			macro = await ui.hotbar._createDocumentSheetToggle(doc);
		}
		if (macro) {
			await game.user.assignHotbarMacro(macro, dropSlot, { fromSlot: data.slot });
		}
	}
}
