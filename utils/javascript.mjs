import eslint from "gulp-eslint-new";
import gulp from "gulp";
import gulpIf from "gulp-if";
import mergeStream from "merge-stream";

const LINT_SRC_PATHS = ["./system/fallout.mjs", "./system/src/"];

// Use eslint to check for formatting issues
//
function lintJavascript() {
	const tasks = LINT_SRC_PATHS.map(path => {
		const src = path.endsWith("/")
			? `${path}**/*.mjs`
			: path;

		const dest = path.endsWith("/")
			? path
			: `${path.split("/").slice(0, -1).join("/")}/`;

		return gulp
			.src(src)
			.pipe(eslint({ fix: true }))
			.pipe(eslint.format())
			.pipe(
				gulpIf(
					file => file.eslint != null && file.eslint.fixed,
					gulp.dest(dest)
				)
			);
	});

	return mergeStream(tasks);
}
export const lint = lintJavascript;

// Watch for file changes and lint when they do
//
export async function watchJavascriptUpdates() {
	gulp.watch(LINT_SRC_PATHS, lint);
}
export const watchUpdates = watchJavascriptUpdates;
