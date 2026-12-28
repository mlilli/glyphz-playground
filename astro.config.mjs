/**
 * astro.config.mjs
 * Location: repository root
 *
 * The GlyphZ website: Starlight for the guides and reference, plus the playground as its own page. Every page is
 * static. The API reference is generated at build time by starlight-typedoc from the type declarations of the
 * published @glyphz packages this site installs, so it always matches the versions on npm; the sidebar links only to its
 * front page, because listing all of it would triple the size of every page. After the build, scripts/write-csp.mjs
 * gives each page a Content-Security-Policy meta tag with a hash for every inline script and style on it;
 * public/_headers adds what a meta tag cannot carry.
 */
import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import starlightTypeDoc from 'starlight-typedoc';

import { SIDEBAR } from './src/navigation.ts';

export default defineConfig({
	build: { format: 'directory' },
	integrations: [
		starlight({
			components: { Hero: './src/components/Hero.astro' },
			customCss: ['@fontsource-variable/jetbrains-mono/index.css', '@fontsource-variable/source-sans-3/index.css', './src/styles/theme.css'],
			description: 'GlyphZ is a deterministic TypeScript engine for animated character-cell scenes: ANSI blocks, ASCII, Braille, pixel art and more, drawn to a canvas from a scene manifest.',
			favicon: '/favicon.svg',
			lastUpdated: false,
			logo: { alt: 'GlyphZ', dark: './src/assets/glyphz-lockup-dark.svg', light: './src/assets/glyphz-lockup-light.svg', replacesTitle: true },
			plugins: [
				starlightTypeDoc({
					entryPoints: [
						'node_modules/@glyphz/schema/dist/index.d.ts',
						'node_modules/@glyphz/schema/dist/migrations/index.d.ts',
						'node_modules/@glyphz/core/dist/index.d.ts',
						'node_modules/@glyphz/core/dist/behaviors/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/ansi/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/ascii/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/binary/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/braille/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/custom/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/pixel/index.d.ts',
						'node_modules/@glyphz/core/dist/renderers/unfiltered/index.d.ts',
						'node_modules/@glyphz/worker/dist/index.d.ts',
						'node_modules/@glyphz/browser/dist/index.d.ts',
					],
					output: 'reference/api',
					tsconfig: './tsconfig.typedoc.json',
					// Overviews named index: the plugin deletes module pages named README, though the API's front page links to them.
					typeDoc: { disableSources: true, entryFileName: 'index', excludeInternal: true, excludePrivate: true, hideBreadcrumbs: false, name: 'GlyphZ API', plugin: ['./scripts/typedoc-plugin.mjs'], readme: 'none' },
				}),
			],
			routeMiddleware: './src/routeData.ts',
			sidebar: SIDEBAR.map((group) => ({ items: [...group.items], label: group.label })),
			social: [
				{ href: 'https://github.com/mlilli/glyphz-engine', icon: 'github', label: 'GlyphZ Engine on GitHub' },
				{ href: 'https://www.npmjs.com/org/glyphz', icon: 'npm', label: 'GlyphZ on npm' },
			],
			title: 'GlyphZ',
		}),
	],
	site: 'https://glyphz.mikelilli.com',
	vite: {
		// GlyphZ refuses data: URLs for scene assets, so never inline small files.
		build: { assetsInlineLimit: 0, target: 'es2023' },
		worker: { format: 'es' },
	},
});
