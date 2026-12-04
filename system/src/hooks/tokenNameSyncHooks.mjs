/**
 * An actor's name and its token names stay the same: renaming either renames
 * the other. Runs on the client that made the change; tokens that user may not
 * edit are left alone.
 *
 * - Actor renamed (sheet or sidebar): its prototype token, every linked token,
 *   and unlinked tokens still carrying the old name.
 * - Prototype token renamed: the actor.
 * - Linked token renamed: the actor (and so everything above).
 * - Unlinked token renamed: that token's own actor; and back again when its
 *   sheet is renamed.
 */
const { getProperty, setProperty } = foundry.utils;

/** Rename the placed tokens of a world actor, on every scene. */
async function renameSceneTokens(actor, oldName, name) {
	for (const scene of game.scenes) {
		const updates = scene.tokens
			.filter(t => t.actorId === actor.id)
			.filter(t => t.actorLink || (t.name === oldName && !t.delta?._source?.name))
			.filter(t => t.name !== name && t.canUserModify(game.user, "update"))
			.map(t => ({ _id: t.id, name }));
		if (updates.length) {
			await scene.updateEmbeddedDocuments("Token", updates, { falloutNameSync: true });
		}
	}
}

export const tokenNameSyncHooks = {
	attach: () => {
		fallout.debug("Attaching tokenNameSync hooks");

		// One update carries both names: the sheet's name sets the prototype
		// token's, and the prototype token's sets the actor's.
		Hooks.on("preUpdateActor", (actor, changes, options) => {
			if (actor.isToken) {
				return;
			}
			const name = changes.name;
			const tokenName = getProperty(changes, "prototypeToken.name");
			if (name !== undefined && tokenName === undefined) {
				setProperty(changes, "prototypeToken.name", name);
			}
			else if (tokenName !== undefined && name === undefined && tokenName) {
				changes.name = tokenName;
			}
			if (changes.name !== undefined && changes.name !== actor.name) {
				options.falloutOldName = actor.name;
			}
		});

		Hooks.on("updateActor", (actor, changed, options, userId) => {
			if (userId !== game.user.id || !("name" in changed)) {
				return;
			}
			if (actor.isToken) {
				const token = actor.token;
				if (token && token.name !== actor.name && token.canUserModify(game.user, "update")) {
					token.update({ name: actor.name }, { falloutNameSync: true });
				}
				return;
			}
			if (options.falloutOldName !== undefined) {
				renameSceneTokens(actor, options.falloutOldName, actor.name);
			}
		});

		Hooks.on("preUpdateToken", (token, changes, options) => {
			if (options.falloutNameSync || changes.name === undefined || !changes.name) {
				return;
			}
			// An unlinked token's own actor takes the name in the same update.
			if (!token.actorLink && token.actor) {
				setProperty(changes, "delta.name", changes.name);
			}
		});

		Hooks.on("updateToken", (token, changed, options, userId) => {
			if (userId !== game.user.id || options.falloutNameSync || !("name" in changed)) {
				return;
			}
			const actor = token.actorLink ? token.baseActor : null;
			if (actor && actor.name !== token.name && actor.canUserModify(game.user, "update")) {
				actor.update({ name: token.name });
			}
		});
	},
};
