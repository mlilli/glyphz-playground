/**
 * src/navigation.ts
 *
 * The documentation's order: the sidebar, and the order of `llms.txt` and `llms-full.txt`.
 */

/** One sidebar entry: a documentation page by its slug, or another page by its link. */
export interface NavItem {
	readonly label: string;
	readonly link?: string;
	readonly slug?: string;
}

/** A labeled group of sidebar entries. */
export interface NavGroup {
	readonly items: readonly NavItem[];
	readonly label: string;
}

export const SIDEBAR: readonly NavGroup[] = [
	{
		items: [
			{ label: 'Getting started', slug: 'getting-started' },
			{ label: 'Presentations', slug: 'presentations' },
			{ label: 'Playground', link: '/playground/' },
			{ label: 'Examples', slug: 'examples' },
			{ label: 'Questions and answers', slug: 'faq' },
		],
		label: 'Start here',
	},
	{
		items: [
			{ label: 'Make your first scene', slug: 'studio' },
			{ label: 'Lights, motion and time', slug: 'studio/lights-motion-and-time' },
			{ label: 'Share or use a scene', slug: 'studio/share-a-scene' },
		],
		label: 'Studio',
	},
	{
		items: [
			{ label: 'Scene manifests', slug: 'guides/scene-manifests' },
			{ label: 'Layers and assets', slug: 'guides/layers' },
			{ label: 'Lighting and time of day', slug: 'guides/lighting' },
			{ label: 'Inputs and bindings', slug: 'guides/inputs-and-bindings' },
			{ label: 'Surfaces', slug: 'guides/surfaces' },
			{ label: 'Behaviors', slug: 'guides/behaviors' },
			{ label: 'Determinism', slug: 'guides/determinism' },
			{ label: 'Accessibility', slug: 'guides/accessibility' },
			{ label: 'Hosting and security', slug: 'guides/hosting-and-security' },
			{ label: 'Performance', slug: 'guides/performance' },
		],
		label: 'Guides',
	},
	{
		items: [
			{ label: 'Packages', slug: 'reference/packages' },
			{ label: 'API reference', link: '/reference/api/' },
			{ label: 'Compatibility', slug: 'reference/compatibility' },
			{ label: 'Changelog', slug: 'reference/changelog' },
		],
		label: 'Reference',
	},
];
