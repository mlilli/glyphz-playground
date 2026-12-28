/**
 * src/routeData.ts
 *
 * Starlight route middleware: adds the search, social and structured-data tags from `seo/seo.ts` to every page, and
 * marks the home page and the playground as websites rather than articles for Open Graph. Also adds the analytics
 * loader from `analytics/beacon.ts`.
 */
// cspell:ignore wght
import { defineRouteMiddleware, type StarlightRouteData } from '@astrojs/starlight/route-data';
import jetbrainsMono from '@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2?url';
import sourceSans from '@fontsource-variable/source-sans-3/files/source-sans-3-latin-wght-normal.woff2?url';

import { beaconHead } from './analytics/beacon.js';
import { openGraphType, seoHead } from './seo/seo.js';

/** Starlight's own type for `locals` is global and not visible to plain modules, so it is named here. */
interface StarlightLocals {
	readonly starlightRoute: StarlightRouteData;
}

export const onRequest = defineRouteMiddleware((context) => {
	const route = (context.locals as StarlightLocals).starlightRoute;
	const path = context.url.pathname;
	const type = route.head.find((tag) => tag.attrs?.['property'] === 'og:type');

	if (type?.attrs !== undefined) {
		type.attrs['content'] = openGraphType(path);
	}

	const tags = seoHead({ body: route.entry.body, description: route.entry.data.description, path, title: route.entry.data.title }, [sourceSans, jetbrainsMono]);

	route.head.push(...tags.map((tag) => ({ ...tag, attrs: { ...tag.attrs } })), beaconHead());
});
