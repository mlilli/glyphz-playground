import { describe, expect, it } from 'vitest';

import { type HeadTag, openGraphType, pageKind, seoHead, SITE, structuredData } from './seo.js';

const home = { description: 'The home page.', path: '/', title: 'GlyphZ Engine' };
const guide = { description: 'Hours and light.', path: '/guides/lighting/', title: 'Lighting and time of day' };
const topLevel = { description: undefined, path: '/getting-started/', title: 'Getting started' };
const playground = { description: 'Try it.', path: '/playground/', title: 'Playground' };
const faq = { body: '## Is it free?\n\nYes.\n', description: 'Short answers.', path: '/faq/', title: 'Questions and answers' };
const missing = { description: undefined, path: '/404/', title: '404' };

const value = (tags: HeadTag[], key: string): string | undefined =>
	tags.find((tag) => tag.attrs['name'] === key || tag.attrs['property'] === key)?.attrs['content'];

/** Reads the JSON-LD graph from a page's tags. */
const graphOf = (tags: HeadTag[]): { '@graph': Record<string, unknown>[] } => {
	const script = tags.find((tag) => tag.tag === 'script');

	return JSON.parse(script?.content ?? '{}') as { '@graph': Record<string, unknown>[] };
};

describe('pageKind and openGraphType', () => {
	it('tells the home page, the playground, the not-found page and documentation apart', () => {
		expect([home, playground, faq, missing, guide].map((page) => pageKind(page.path))).toEqual(['home', 'playground', 'faq', 'not-found', 'doc']);
		expect(pageKind('/404.html')).toBe('not-found');
	});

	it('calls the home page and the playground websites and documentation articles', () => {
		expect([home, playground, guide, faq].map((page) => openGraphType(page.path))).toEqual(['website', 'website', 'article', 'article']);
	});
});

describe('seoHead', () => {
	const fonts = ['/_astro/a.woff2', '/_astro/b.woff2'];

	it('adds the social card, Twitter tags, theme colors, manifest and font preloads', () => {
		const tags = seoHead(guide, fonts);

		expect(value(tags, 'og:image')).toBe(`${SITE.url}/glyphz-social-card.png`);
		expect(value(tags, 'og:image:width')).toBe('1200');
		expect(value(tags, 'og:image:height')).toBe('630');
		expect(value(tags, 'twitter:card')).toBe('summary_large_image');
		expect(value(tags, 'twitter:title')).toBe(guide.title);
		expect(value(tags, 'twitter:description')).toBe(guide.description);
		expect(value(tags, 'twitter:image')).toBe(`${SITE.url}/glyphz-social-card.png`);
		expect(value(tags, 'color-scheme')).toBe('dark light');
		expect(tags.filter((tag) => tag.attrs['name'] === 'theme-color').map((tag) => tag.attrs['content'])).toEqual(['#000000', '#ffffff']);
		expect(tags.some((tag) => tag.attrs['rel'] === 'manifest' && tag.attrs['href'] === '/site.webmanifest')).toBe(true);
		expect(tags.filter((tag) => tag.attrs['rel'] === 'icon').map((tag) => tag.attrs['href'])).toEqual([
			'/favicon.ico',
			'/favicon-16.png',
			'/favicon-32.png',
			'/favicon-48.png',
			'/favicon-96.png',
			'/icon-192.png',
		]);
		expect(tags.filter((tag) => tag.attrs['rel'] === 'preload').map((tag) => tag.attrs['href'])).toEqual(fonts);
		expect(value(tags, 'robots')).toBeUndefined();
	});

	it('falls back to the site description when a page has none', () => {
		expect(value(seoHead(topLevel, []), 'twitter:description')).toBe(SITE.description);
	});

	it('keeps the not-found page out of search results and gives it no structured data', () => {
		const tags = seoHead(missing, []);

		expect(value(tags, 'robots')).toBe('noindex');
		expect(tags.some((tag) => tag.tag === 'script')).toBe(false);
		expect(structuredData(missing)).toBeUndefined();
	});

	it('escapes JSON-LD so page text cannot close its script element', () => {
		const tags = seoHead({ ...guide, title: '</script><script>alert(1)</script>' }, []);
		const script = tags.find((tag) => tag.tag === 'script');

		expect(script?.attrs['type']).toBe('application/ld+json');
		expect(script?.content).not.toContain('</script>');
		expect(graphOf(tags)['@graph'][2]?.['headline']).toBe('</script><script>alert(1)</script>');
	});
});

describe('structuredData', () => {
	it('describes the site and the engine on every page', () => {
		const [website, software] = graphOf(seoHead(home, []))['@graph'];

		expect(website).toMatchObject({ '@type': 'WebSite', name: 'GlyphZ', url: `${SITE.url}/` });
		expect(software).toMatchObject({
			'@type': 'SoftwareSourceCode',
			codeRepository: 'https://github.com/mlilli/glyphz-engine',
			license: 'https://www.apache.org/licenses/LICENSE-2.0',
			programmingLanguage: 'TypeScript',
		});
	});

	it('gives only documentation a breadcrumb trail', () => {
		expect(graphOf(seoHead(home, []))['@graph']).toHaveLength(3);
		expect(graphOf(seoHead(guide, []))['@graph'][3]).toMatchObject({ '@type': 'BreadcrumbList' });
	});

	it('makes the home page a web page about the engine', () => {
		expect(graphOf(seoHead(home, []))['@graph'][2]).toMatchObject({ '@type': 'WebPage', about: { '@id': `${SITE.url}/#software` }, url: `${SITE.url}/` });
	});

	it('makes the playground a free web application', () => {
		expect(graphOf(seoHead(playground, []))['@graph'][2]).toMatchObject({ '@type': 'WebApplication', isAccessibleForFree: true, name: 'GlyphZ Playground' });
	});

	it('makes documentation an article with a breadcrumb trail', () => {
		const [, , article, trail] = graphOf(seoHead(guide, []))['@graph'];
		const crumbs = (trail as { itemListElement: { name: string; position: number }[] }).itemListElement;

		expect(article).toMatchObject({ '@type': 'TechArticle', headline: guide.title });
		expect(crumbs.map((crumb) => [crumb.position, crumb.name])).toEqual([
			[1, 'GlyphZ'],
			[2, 'Lighting and time of day'],
		]);
	});

	it('takes the trail through the API reference, whose front page exists, and through no other section', () => {
		const names = (path: string): string[] =>
			(graphOf(seoHead({ ...topLevel, path, title: 'Page' }, []))['@graph'][3] as { itemListElement: { name: string }[] }).itemListElement.map((crumb) => crumb.name);

		expect(names('/getting-started/')).toEqual(['GlyphZ', 'Page']);
		expect(names('/reference/packages/')).toEqual(['GlyphZ', 'Page']);
		expect(names('/reference/api/')).toEqual(['GlyphZ', 'Page']);
		expect(names('/reference/api/glyphz/browser/functions/mount/')).toEqual(['GlyphZ', 'API reference', 'Page']);
	});

	it('gives the FAQ its questions and answers, read from the page, and a breadcrumb trail', () => {
		const [, , node, trail] = graphOf(seoHead(faq, []))['@graph'];

		expect(node).toMatchObject({
			'@type': 'FAQPage',
			mainEntity: [{ '@type': 'Question', acceptedAnswer: { '@type': 'Answer', text: 'Yes.' }, name: 'Is it free?' }],
		});
		expect(trail).toMatchObject({ '@type': 'BreadcrumbList' });
		expect(graphOf(seoHead({ ...faq, body: undefined }, []))['@graph'][2]).toMatchObject({ mainEntity: [] });
	});
});
