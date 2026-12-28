import { describe, expect, it } from 'vitest';

import type { NavGroup } from '../navigation.js';

import { type DocPage, llmsFull, llmsIndex, mdxToMarkdown, type SiteInfo } from './llms.js';

const site: SiteInfo = { description: 'An engine.', name: 'GlyphZ', npm: 'https://npm.example/glyphz', repository: 'https://git.example/glyphz', url: 'https://glyphz.example' };
const groups: NavGroup[] = [
	{ items: [{ label: 'Start', slug: 'start' }, { label: 'Playground', link: '/playground/' }, { label: 'Elsewhere', link: '/elsewhere/' }], label: 'Start here' },
	{ items: [{ label: 'Lighting', slug: 'guides/lighting' }, { label: 'Missing', slug: 'guides/missing' }], label: 'Guides' },
];
const pages: DocPage[] = [
	{ body: 'import { Card } from "x";\n\n<CardGrid>\n  <Card title="One" icon="a">\n    First\n    line.\n  </Card>\n  <LinkCard title="Start" href="/start/" description="Begin." />\n</CardGrid>', description: 'Home.', id: 'index', title: 'GlyphZ Engine' },
	{ body: 'Read [the guide](/guides/lighting/).\n\n    indented code stays', description: 'How to start.', id: 'start', title: 'Start' },
	{ body: 'Light.', description: undefined, id: 'guides/lighting', title: 'Lighting' },
];

describe('mdxToMarkdown', () => {
	it('turns cards into headings and link cards into links, and drops imports and grids', () => {
		expect(mdxToMarkdown(pages[0]?.body ?? '')).toBe('### One\n\nFirst line.\n\n- [Start](/start/): Begin.');
	});

	it('keeps an image as a Markdown image with its description', () => {
		expect(mdxToMarkdown('<img src="/examples/a.png" alt="A ridge at night." width="720" height="300" />')).toBe('![A ridge at night.](/examples/a.png)');
	});

	it('leaves plain Markdown alone, indented code included', () => {
		expect(mdxToMarkdown(pages[1]?.body ?? '')).toBe(pages[1]?.body);
	});
});

describe('llmsIndex', () => {
	const text = llmsIndex(site, groups, pages);

	it('starts with the name, the summary and the full-text link', () => {
		expect(text.startsWith('# GlyphZ\n\n> An engine.\n\n')).toBe(true);
		expect(text).toContain('[llms-full.txt](https://glyphz.example/llms-full.txt)');
	});

	it('lists every page in sidebar order with its summary, when it has one', () => {
		expect(text).toContain('## Start here\n\n- [Start](https://glyphz.example/start/): How to start.\n- [Playground](https://glyphz.example/playground/): Try every');
		expect(text).toContain('- [Elsewhere](https://glyphz.example/elsewhere/)\n');
		expect(text).toContain('## Guides\n\n- [Lighting](https://glyphz.example/guides/lighting/)\n- [Missing](https://glyphz.example/guides/missing/)\n');
		expect(text).toContain('- [GitHub repository](https://git.example/glyphz)');
	});

	it('links to the site root for an entry with neither slug nor link', () => {
		expect(llmsIndex(site, [{ items: [{ label: 'Home' }], label: 'Top' }], [])).toContain('- [Home](https://glyphz.example/)');
	});
});

describe('llmsFull', () => {
	const text = llmsFull(site, groups, pages);

	it('gives the home page first, then the pages in sidebar order, each with its address', () => {
		expect(text.indexOf('# GlyphZ Engine')).toBeLessThan(text.indexOf('# Start'));
		expect(text.indexOf('# Start')).toBeLessThan(text.indexOf('# Lighting'));
		expect(text).toContain('Source: https://glyphz.example/\n\n> Home.');
		expect(text).toContain('# Lighting\n\nSource: https://glyphz.example/guides/lighting/\n\nLight.');
		expect(text).not.toContain('Missing');
	});

	it('makes site-relative links absolute', () => {
		expect(text).toContain('[the guide](https://glyphz.example/guides/lighting/)');
	});
});
