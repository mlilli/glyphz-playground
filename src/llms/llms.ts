/**
 * src/llms/llms.ts
 *
 * The site's files for language models (https://llmstxt.org): `llms.txt`, a short index of every page with its
 * summary, and `llms-full.txt`, every documentation page's text in sidebar order. Both are built from the same content
 * as the pages, so they cannot drift from the site.
 */
import type { NavGroup } from '../navigation.js';

/** A documentation page as the content collection gives it. */
export interface DocPage {
	readonly body: string;
	readonly description: string | undefined;
	/** The page's slug: `guides/lighting`, or `index` for the home page. */
	readonly id: string;
	readonly title: string;
}

/** What the files say about the site as a whole. */
export interface SiteInfo {
	readonly description: string;
	readonly name: string;
	readonly npm: string;
	readonly repository: string;
	readonly url: string;
}

/** Pages that are not documentation entries, described here. */
const OTHER_PAGES: Readonly<Record<string, string>> = {
	'/playground/': 'Try every presentation and rendering setting on a live scene, inspect single cells and share a setup as a link.',
	'/reference/api/': 'Every export of the npm packages, generated from their TypeScript declarations.',
};

const pageUrl = (site: SiteInfo, id: string): string => (id === 'index' ? `${site.url}/` : `${site.url}/${id}/`);

/**
 * Turn the home page's MDX into plain Markdown: imports go, cards become headings with their text, link cards become
 * links, images become Markdown images, and grid wrappers disappear.
 */
export const mdxToMarkdown = (body: string): string =>
	body
		.replaceAll(/^import .*$/gmu, '')
		.replaceAll(/<\/?CardGrid>/gu, '')
		.replaceAll(/<img src="([^"]*)" alt="([^"]*)"[^>]*>/gu, '![$2]($1)')
		.replaceAll(/<LinkCard title="([^"]*)" href="([^"]*)" description="([^"]*)" \/>/gu, '- [$1]($2): $3')
		.replaceAll(/[ \t]*<Card title="([^"]*)"[^>]*>([\s\S]*?)<\/Card>/gu, (_match, title: string, text: string) => `\n### ${title}\n\n${text.replaceAll(/\s+/gu, ' ').trim()}\n`)
		.replaceAll(/^ {2}(?=- \[)/gmu, '')
		.replaceAll(/\n{3,}/gu, '\n\n')
		.trim();

/** Makes a site-relative link in page text absolute, so the text works outside the site. */
const absoluteLinks = (text: string, site: SiteInfo): string => text.replaceAll(/\]\(\//gu, `](${site.url}/`);

/** `llms.txt`: the site's summary, then every page in sidebar order as a link with its summary. */
export const llmsIndex = (site: SiteInfo, groups: readonly NavGroup[], pages: readonly DocPage[]): string => {
	const byId = new Map(pages.map((page) => [page.id, page]));
	const lines = [`# ${site.name}`, '', `> ${site.description}`, ''];

	lines.push(
		`GlyphZ is published on npm as \`@glyphz/schema\`, \`@glyphz/core\`, \`@glyphz/worker\` and \`@glyphz/browser\`, under the Apache License 2.0. The full text of every page is in [llms-full.txt](${site.url}/llms-full.txt).`,
		'',
	);

	for (const group of groups) {
		lines.push(`## ${group.label}`, '');

		for (const item of group.items) {
			if (item.slug === undefined) {
				const link = item.link ?? '/';
				const summary = OTHER_PAGES[link];

				lines.push(`- [${item.label}](${site.url}${link})${summary === undefined ? '' : `: ${summary}`}`);
				continue;
			}

			const page = byId.get(item.slug);
			const summary = page?.description;

			lines.push(`- [${item.label}](${pageUrl(site, item.slug)})${summary === undefined ? '' : `: ${summary}`}`);
		}

		lines.push('');
	}

	lines.push('## Source', '', `- [GitHub repository](${site.repository}): source, issues and releases.`, `- [npm packages](${site.npm}): the published packages.`, '');

	return lines.join('\n');
};

/** `llms-full.txt`: the home page, then every documentation page in sidebar order, each with its address. */
export const llmsFull = (site: SiteInfo, groups: readonly NavGroup[], pages: readonly DocPage[]): string => {
	const byId = new Map(pages.map((page) => [page.id, page]));
	const ids = ['index', ...groups.flatMap((group) => group.items.flatMap((item) => (item.slug === undefined ? [] : [item.slug])))];
	const sections = ids.flatMap((id) => {
		const page = byId.get(id);

		if (page === undefined) {
			return [];
		}

		const header = [`# ${page.title}`, '', `Source: ${pageUrl(site, id)}`, ...(page.description === undefined ? [] : ['', `> ${page.description}`])];

		return [[...header, '', absoluteLinks(mdxToMarkdown(page.body), site)].join('\n')];
	});

	return `${[`# ${site.name}: full documentation`, '', `> ${site.description}`].join('\n')}\n\n---\n\n${sections.join('\n\n---\n\n')}\n`;
};
