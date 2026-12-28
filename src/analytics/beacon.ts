/**
 * src/analytics/beacon.ts
 *
 * Cloudflare Web Analytics: cookie-less, aggregate page counts. Every page gets one small inline script that adds
 * Cloudflare's beacon once the page has loaded and the browser is idle, so it never competes with the first paint.
 * It does nothing anywhere but the live site, so local builds and the site check never count as visits.
 *
 * Cloudflare's own injection of the beacon at the edge is turned off for this host (a zone Configuration Rule with
 * `disable_rum`, as for mikelilli.com); otherwise every page would load it twice. `scripts/check-site.mjs` fails if a
 * page has no loader, more than one, or a beacon `<script>` of its own.
 */

/** Cloudflare's beacon script; the per-page policy allows it, and its reports to `cloudflareinsights.com`. */
export const BEACON_URL = 'https://static.cloudflareinsights.com/beacon.min.js';

/** The mikelilli.com Web Analytics site's public beacon token: it ships in every page, so it is no secret. */
export const BEACON_TOKEN = '78848b96b5ce435daa002f0270d6e137';

/** The only host that reports visits. */
export const LIVE_HOST = 'glyphz.mikelilli.com';

/** The inline loader. `data-glyphz-analytics` marks it, so the site check can count it. */
export function beaconLoader(): string {
	const beacon = JSON.stringify({ token: BEACON_TOKEN });

	return [
		'(() => {',
		`\tif (location.hostname !== ${JSON.stringify(LIVE_HOST)}) return;`,
		'\tconst add = () => {',
		`\t\tif (document.querySelector('script[src^="${BEACON_URL}"]')) return;`,
		"\t\tconst script = document.createElement('script');",
		'\t\tscript.defer = true;',
		`\t\tscript.src = ${JSON.stringify(BEACON_URL)};`,
		`\t\tscript.dataset.cfBeacon = ${JSON.stringify(beacon)};`,
		'\t\tdocument.head.append(script);',
		'\t};',
		"\tconst idle = () => ('requestIdleCallback' in window ? requestIdleCallback(add, { timeout: 3000 }) : setTimeout(add, 1));",
		"\tif (document.readyState === 'complete') idle();",
		"\telse addEventListener('load', idle, { once: true });",
		'})();',
	].join('\n');
}

/** The loader as a Starlight head entry. */
export function beaconHead(): { attrs: Record<string, string>; content: string; tag: 'script' } {
	return { attrs: { 'data-glyphz-analytics': '' }, content: beaconLoader(), tag: 'script' };
}
