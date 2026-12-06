import gulp from "gulp";

import * as lang from "./utils/lang.mjs";
import * as javascript from "./utils/javascript.mjs";
import * as packs from "./utils/packs.mjs";
import * as docs from "./utils/docs.mjs";

export default gulp.series(
	gulp.parallel(
		lang.compile,
		javascript.lint
	),

	gulp.parallel(
		lang.watchUpdates,
		javascript.watchUpdates
	)
);

export const build = gulp.parallel(
	lang.compile,
	javascript.lint,
	packs.compile
);

export const clean = gulp.parallel(
	lang.clean,
	packs.clean
);

export const compileLang = gulp.series(lang.compile);
export const compileDocs = gulp.series(docs.compile);
export const compilePacks = gulp.series(packs.compile);
export const lintJs = gulp.series(javascript.lint);
