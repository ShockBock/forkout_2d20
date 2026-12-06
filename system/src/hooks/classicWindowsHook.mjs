/** Classic windows (styles/classic-windows.css): the old system windows. */
const CLASSIC_WINDOW = ":is(.app.window-app, .application).fallout:not(.classic-actor)";

/**
 * Keep a classic window marked "cw-scrolls" while its contents are taller
 * than it, so the scroll bar's black gutter (and the width it adds) appears
 * only with the scroll bar. Follows resizes and re-rendered contents.
 */
function watch(el) {
	const content = el.querySelector(":scope > .window-content");
	if (!content || el._cwWatch) {
		return;
	}
	const check = () => {
		el.classList.toggle("cw-scrolls", content.scrollHeight > content.clientHeight + 1);
	};
	const sizes = new ResizeObserver(check);
	const observeAll = () => {
		sizes.disconnect();
		sizes.observe(content);
		for (const child of content.children) {
			sizes.observe(child);
		}
		check();
	};
	const children = new MutationObserver(observeAll);
	children.observe(content, { childList: true });
	el._cwWatch = { sizes, children };
	observeAll();
}

export const classicWindowsHook = {
	attach: () => {
		fallout.debug("Attaching classicWindows hook");

		// Windows (old V1 and new V2 alike) are added straight to the page body
		Hooks.once("ready", () => {
			document.querySelectorAll(CLASSIC_WINDOW).forEach(watch);
			new MutationObserver(records => {
				for (const record of records) {
					for (const node of record.addedNodes) {
						if (node.nodeType === Node.ELEMENT_NODE && node.matches(CLASSIC_WINDOW)) {
							watch(node);
						}
					}
				}
			}).observe(document.body, { childList: true });
		});
	},
};
