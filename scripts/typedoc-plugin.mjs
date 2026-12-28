/**
 * scripts/typedoc-plugin.mjs
 *
 * A TypeDoc plugin for the API reference, which is generated from the installed packages' declaration files.
 *
 * It names each module by the import a reader writes (`@glyphz/core/behaviors`) rather than by its path
 * (`core/dist/behaviors`), and gives each page a description of its own from the export's doc comment, for search
 * results and link previews.
 */
import { Converter, PageEvent, ReflectionKind } from 'typedoc';

const MAX_DESCRIPTION = 200;

/** Runs after the listener in starlight-typedoc that writes the page's frontmatter. */
const AFTER_FRONTMATTER = -100;

/** A doc comment's summary as one line of plain text. */
const summaryOf = (reflection) => {
	const comment = reflection.comment ?? reflection.signatures?.[0]?.comment;
	const text = (comment?.summary ?? []).map((part) => part.text).join('');

	return text.replaceAll('`', '').replaceAll(/\s+/gu, ' ').trim();
};

/** Cuts text at a word, if it is too long for a description. */
const shorten = (text) => (text.length <= MAX_DESCRIPTION ? text : `${text.slice(0, text.lastIndexOf(' ', MAX_DESCRIPTION - 1)).replace(/[,;:.]$/u, '')}…`);

/** The import a reflection is exported from. */
const moduleOf = (reflection) => {
	let current = reflection;

	while (current !== undefined && current.kind !== ReflectionKind.Module) {
		current = current.parent;
	}

	return current?.name;
};

/** What a page's description says. */
const describe = (reflection) => {
	if (reflection.kind === ReflectionKind.Project) {
		return 'Every export of the GlyphZ packages on npm, generated from their TypeScript declarations: functions, classes, interfaces, types and constants.';
	}

	const summary = summaryOf(reflection);

	if (reflection.kind === ReflectionKind.Module) {
		return shorten(summary === '' ? `Every export of ${reflection.name}.` : summary);
	}

	const kind = reflection.kind === ReflectionKind.Variable ? 'constant' : ReflectionKind.singularString(reflection.kind).toLowerCase();

	return shorten(`${reflection.name}, a GlyphZ ${kind} from ${moduleOf(reflection)}${summary === '' ? '.' : `: ${summary}`}`);
};

/**
 * @param {import('typedoc').Application} app - The TypeDoc application
 */
export function load(app) {
	app.converter.on(Converter.EVENT_RESOLVE_BEGIN, (context) => {
		for (const module of context.project.getReflectionsByKind(ReflectionKind.Module)) {
			module.name = module.name.replace(/^(\w+)\/dist(?=\/|$)/u, '@glyphz/$1');
		}
	});

	app.renderer.on(
		PageEvent.END,
		(page) => {
			page.contents = page.contents?.replace(/^---\n/u, () => `---\ndescription: ${JSON.stringify(describe(page.model))}\n`);
		},
		AFTER_FRONTMATTER,
	);
}
