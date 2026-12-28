/**
 * src/seo/seo.ts
 *
 * The search, social and structured-data tags for every page of the GlyphZ website, worked out from the page's path,
 * title and description. Starlight already writes the canonical link, `description`, the Open Graph title, URL,
 * description, locale and site name, and the sitemap link; this adds the rest: the social
 * card, Twitter tags, theme colors, the icons and web manifest, font preloads and a JSON-LD graph. `routeData.ts` applies it.
 */
import { faqEntries } from './faq.js';

/** One tag for Starlight's `<head>` list. */
export interface HeadTag {
	readonly attrs: Readonly<Record<string, string>>;
	readonly content: string;
	readonly tag: 'link' | 'meta' | 'script';
}

/** What the tags are worked out from. */
export interface PageInfo {
	/** The page's Markdown, which the FAQ's structured data is read from. */
	readonly body?: string | undefined;
	readonly description: string | undefined;
	/** The path from the site root, with leading and trailing slashes: `/guides/lighting/`. */
	readonly path: string;
	readonly title: string;
}

/** The kinds of page that get different tags. */
export type PageKind = 'doc' | 'faq' | 'home' | 'not-found' | 'playground';

export const SITE = {
	author: { name: 'Michael Lilli', url: 'https://github.com/mlilli' },
	description:
		'GlyphZ is a deterministic TypeScript engine for animated character-cell scenes: ANSI blocks, ASCII, Braille, pixel art and more, drawn to a canvas from a scene manifest.',
	name: 'GlyphZ',
	npm: 'https://www.npmjs.com/org/glyphz',
	repository: 'https://github.com/mlilli/glyphz-engine',
	socialCard: {
		alt: 'The GlyphZ logo: [GZ] in amber quadrant blocks beside the GlyphZ wordmark.',
		height: '630',
		path: '/glyphz-social-card.png',
		width: '1200',
	},
	url: 'https://glyphz.mikelilli.com',
} as const;

/** The API reference's front page: the one section with a page of its own for a breadcrumb to link to. */
const API_REFERENCE = { name: 'API reference', path: '/reference/api/' } as const;

const absolute = (path: string): string => `${SITE.url}${path}`;

/** Which kind of page a path is. */
export const pageKind = (path: string): PageKind => {
	if (path === '/') {
		return 'home';
	}

	if (path === '/playground/') {
		return 'playground';
	}

	if (path === '/faq/') {
		return 'faq';
	}

	return path === '/404/' || path === '/404.html' ? 'not-found' : 'doc';
};

const meta = (key: 'name' | 'property', value: string, content: string): HeadTag => ({
	attrs: { content, [key]: value },
	content: '',
	tag: 'meta',
});

const link = (attrs: Record<string, string>): HeadTag => ({ attrs, content: '', tag: 'link' });

/** The breadcrumb trail for a documentation page: the site, the API reference if the page is in it, then the page. */
const breadcrumbs = (page: PageInfo): object => {
	const trail: { name: string; url: string }[] = [{ name: SITE.name, url: absolute('/') }];

	if (page.path.startsWith(API_REFERENCE.path) && page.path !== API_REFERENCE.path) {
		trail.push({ name: API_REFERENCE.name, url: absolute(API_REFERENCE.path) });
	}

	trail.push({ name: page.title, url: absolute(page.path) });

	return {
		'@type': 'BreadcrumbList',
		itemListElement: trail.map((crumb, index) => ({ '@type': 'ListItem', item: crumb.url, name: crumb.name, position: index + 1 })),
	};
};

/** The links a page's own JSON-LD node makes to the rest of the graph. */
interface GraphLinks {
	readonly author: object;
	readonly software: string;
	readonly website: string;
}

/** The JSON-LD node for the page itself: a web page, the playground app, the FAQ, or a documentation article. */
const pageEntry = (kind: Exclude<PageKind, 'not-found'>, page: PageInfo, links: GraphLinks): object => {
	const url = absolute(page.path);
	const description = page.description ?? SITE.description;
	const isPartOf = { '@id': links.website };

	if (kind === 'home') {
		return { '@id': `${url}#webpage`, '@type': 'WebPage', about: { '@id': links.software }, description, isPartOf, name: page.title, url };
	}

	if (kind === 'playground') {
		return {
			'@id': `${url}#app`,
			'@type': 'WebApplication',
			applicationCategory: 'DeveloperApplication',
			browserRequirements: 'Requires JavaScript and a canvas.',
			description,
			isAccessibleForFree: true,
			isPartOf,
			name: `${SITE.name} Playground`,
			operatingSystem: 'Any',
			url,
		};
	}

	if (kind === 'faq') {
		return {
			'@id': `${url}#faq`,
			'@type': 'FAQPage',
			about: { '@id': links.software },
			author: links.author,
			description,
			inLanguage: 'en',
			isPartOf,
			mainEntity: faqEntries(page.body ?? '').map(({ answer, question }) => ({ '@type': 'Question', acceptedAnswer: { '@type': 'Answer', text: answer }, name: question })),
			name: page.title,
			url,
		};
	}

	return {
		'@id': `${url}#article`,
		'@type': 'TechArticle',
		about: { '@id': links.software },
		author: links.author,
		description,
		headline: page.title,
		image: absolute(SITE.socialCard.path),
		inLanguage: 'en',
		isPartOf,
		url,
	};
};

/** The JSON-LD graph for a page, or undefined for the not-found page. */
export const structuredData = (page: PageInfo): object | undefined => {
	const kind = pageKind(page.path);

	if (kind === 'not-found') {
		return undefined;
	}

	const author = { '@type': 'Person', name: SITE.author.name, url: SITE.author.url };
	const website = { '@id': `${SITE.url}/#website`, '@type': 'WebSite', description: SITE.description, inLanguage: 'en', name: SITE.name, publisher: author, url: absolute('/') };
	const software = {
		'@id': `${SITE.url}/#software`,
		'@type': 'SoftwareSourceCode',
		author,
		codeRepository: SITE.repository,
		description: SITE.description,
		license: 'https://www.apache.org/licenses/LICENSE-2.0',
		name: 'GlyphZ Engine',
		programmingLanguage: 'TypeScript',
		runtimePlatform: ['Web browser', 'Web Worker', 'Node.js'],
		sameAs: [SITE.npm],
		url: absolute('/'),
	};
	const pageNode = pageEntry(kind, page, { author, software: software['@id'], website: website['@id'] });

	const trail = kind === 'doc' || kind === 'faq' ? [breadcrumbs(page)] : [];

	return { '@context': 'https://schema.org', '@graph': [website, software, pageNode, ...trail] };
};

/**
 * The tags to add to a page's head. `fonts` are the URLs of the font files the page needs first, to preload.
 * JSON-LD is escaped so no text can close its script element.
 */
export const seoHead = (page: PageInfo, fonts: readonly string[]): HeadTag[] => {
	const kind = pageKind(page.path);
	const description = page.description ?? SITE.description;
	const image = absolute(SITE.socialCard.path);
	const tags: HeadTag[] = [
		meta('name', 'author', SITE.author.name),
		meta('name', 'color-scheme', 'dark light'),
		{ attrs: { content: '#000000', media: '(prefers-color-scheme: dark)', name: 'theme-color' }, content: '', tag: 'meta' },
		{ attrs: { content: '#ffffff', media: '(prefers-color-scheme: light)', name: 'theme-color' }, content: '', tag: 'meta' },
		link({ href: '/favicon.ico', rel: 'icon', sizes: '16x16 32x32 48x48' }),
		...[16, 32, 48, 96].map((size) => link({ href: `/favicon-${String(size)}.png`, rel: 'icon', sizes: `${String(size)}x${String(size)}`, type: 'image/png' })),
		link({ href: '/icon-192.png', rel: 'icon', sizes: '192x192', type: 'image/png' }),
		link({ href: '/apple-touch-icon.png', rel: 'apple-touch-icon', sizes: '180x180' }),
		link({ href: '/site.webmanifest', rel: 'manifest' }),
		...fonts.map((href) => link({ as: 'font', crossorigin: '', href, rel: 'preload', type: 'font/woff2' })),
		meta('property', 'og:image', image),
		meta('property', 'og:image:type', 'image/png'),
		meta('property', 'og:image:width', SITE.socialCard.width),
		meta('property', 'og:image:height', SITE.socialCard.height),
		meta('property', 'og:image:alt', SITE.socialCard.alt),
		meta('name', 'twitter:card', 'summary_large_image'),
		meta('name', 'twitter:title', page.title),
		meta('name', 'twitter:description', description),
		meta('name', 'twitter:image', image),
		meta('name', 'twitter:image:alt', SITE.socialCard.alt),
	];

	if (kind === 'not-found') {
		tags.push(meta('name', 'robots', 'noindex'));
	}

	const graph = structuredData(page);

	if (graph !== undefined) {
		const json = JSON.stringify(graph).replaceAll('<', '\\u003c');

		tags.push({ attrs: { type: 'application/ld+json' }, content: json, tag: 'script' });
	}

	return tags;
};

/** The Open Graph type: `website` for the home page and the playground, `article` for the documentation. */
export const openGraphType = (path: string): string => (['doc', 'faq'].includes(pageKind(path)) ? 'article' : 'website');
