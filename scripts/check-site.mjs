/**
 * scripts/check-site.mjs
 *
 * Checks the built site as it will be served: dist/ behind a small server that sends the response headers from
 * public/_headers. Every page must load in Chromium with no console errors and no Content-Security-Policy
 * violations, every internal link must point at a file that exists, and the playground must start its scene in the
 * worker. Run after `pnpm build`.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { availableParallelism } from 'node:os';
import { extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const PLAYGROUND = '/playground/';

/** How many tabs load pages at once: enough to keep the check short without crowding a small CI machine. */
const PARALLEL_TABS = Math.max(2, Math.min(6, Math.floor(availableParallelism() / 2)));

const root = fileURLToPath(new URL('../dist/', import.meta.url));
const headerRules = parseHeaders(readFileSync(new URL('../public/_headers', import.meta.url), 'utf8'));
const types = { '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.pf_fragment': 'application/octet-stream', '.pf_index': 'application/octet-stream', '.pf_meta': 'application/octet-stream', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.xml': 'application/xml' };

/** Parse Cloudflare's _headers format into [pattern, headers] pairs. */
function parseHeaders(text) {
	const rules = [];

	for (const line of text.split('\n')) {
		if (line.trim() === '' || line.trim().startsWith('#')) {
			continue;
		}
		if (!line.startsWith(' ')) {
			rules.push([line.trim(), {}]);
		} else {
			const at = line.indexOf(':');

			rules.at(-1)[1][line.slice(0, at).trim()] = line.slice(at + 1).trim();
		}
	}

	return rules;
}

/** The file a request path maps to, as the static-assets host resolves it. */
function resolveFile(path) {
	const clean = decodeURIComponent(path.split(/[?#]/u)[0]);
	const direct = join(root, clean);

	if (existsSync(direct) && statSync(direct).isFile()) {
		return direct;
	}
	if (existsSync(join(direct, 'index.html'))) {
		return join(direct, 'index.html');
	}

	return undefined;
}

const server = createServer((request, response) => {
	const path = request.url ?? '/';
	const file = resolveFile(path);

	for (const [pattern, headers] of headerRules) {
		const matches = pattern.endsWith('*') ? path.startsWith(pattern.slice(0, -1)) : path === pattern;

		if (matches) {
			for (const [name, value] of Object.entries(headers)) {
				response.setHeader(name, value);
			}
		}
	}
	if (file === undefined) {
		response.writeHead(404, { 'content-type': types['.html'] }).end(readFileSync(join(root, '404.html')));

		return;
	}
	response.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(readFileSync(file));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const problems = [];

// Every page, from the built HTML files.
const pages = [];
const walk = (directory) => {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const full = join(directory, entry.name);

		if (entry.isDirectory()) {
			walk(full);
		} else if (entry.name.endsWith('.html')) {
			pages.push(`/${relative(root, full).replace(/index\.html$/u, '')}`);
		}
	}
};

walk(root);

// Internal links must resolve.
for (const page of pages) {
	const html = readFileSync(resolveFile(page) ?? join(root, page), 'utf8');

	for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/gu)) {
		if (resolveFile(href) === undefined) {
			problems.push(`${page}: broken link ${href}`);
		}
	}

	// Each page adds Cloudflare's beacon itself, through one inline loader (src/analytics/beacon.ts); Cloudflare's edge
	// injection is off for this host. A second loader, or a beacon tag in the HTML, would count every visit twice.
	const loaders = html.match(/<script[^>]*data-glyphz-analytics/gu)?.length ?? 0;

	if (loaders !== 1) {
		problems.push(`${page}: has ${String(loaders)} analytics loaders; it needs exactly one`);
	}
	if (/<script[^>]*src="[^"]*cloudflareinsights/u.test(html)) {
		problems.push(`${page}: has a beacon script tag; the loader adds the only one`);
	}
}

const launchOptions = process.env['CI'] === undefined ? { channel: 'chrome' } : {};
const browser = await chromium.launch(launchOptions);

/** A tab whose console errors, exceptions and policy violations are recorded against the page it is showing. */
async function openTab() {
	const context = await browser.newContext();
	const tab = await context.newPage();
	const state = { page: '' };

	tab.on('console', (message) => {
		if (message.type() === 'error') {
			problems.push(`${state.page}: console error: ${message.text()}`);
		}
	});
	tab.on('pageerror', (error) => problems.push(`${state.page}: ${error.message}`));
	await tab.addInitScript(() => {
		globalThis.document.addEventListener('securitypolicyviolation', (event) => console.error(`CSP violation: ${event.violatedDirective} ${event.blockedURI}`));
	});

	const load = async (page) => {
		state.page = page;
		await tab.goto(origin + page, { waitUntil: 'load' });
	};

	return { close: () => context.close(), load, tab };
}

// Every page, in a few tabs at once. Each tab goes through its share of the pages with a full load for each, because
// opening a tab takes longer than loading a page.
const queue = pages.filter((page) => page !== PLAYGROUND);

await Promise.all(
	Array.from({ length: PARALLEL_TABS }, async () => {
		const { close, load } = await openTab();

		for (let page = queue.pop(); page !== undefined; page = queue.pop()) {
			await load(page);
		}
		await close();
	}),
);

// The playground goes last and alone, because its check depends on timing.
{
	const { close, load, tab } = await openTab();

	await load(PLAYGROUND);
	await tab.waitForFunction(() => globalThis.document.querySelector('#playground-root canvas') !== null, undefined, { timeout: 15_000 });
	await tab.waitForTimeout(1500);
	const running = await tab.locator('#playground-root').innerText();

	if (!running.includes('Worker')) {
		problems.push(`${PLAYGROUND}: the scene did not report running on the worker`);
	}
	await close();
}

// Search compiles WebAssembly; make sure the policy allows it.
{
	const context = await browser.newContext();
	const tab = await context.newPage();

	tab.on('console', (message) => {
		if (message.type() === 'error') {
			problems.push(`search: console error: ${message.text()}`);
		}
	});
	await tab.goto(`${origin}/`, { waitUntil: 'load' });
	await tab.locator('site-search button[data-open-modal]').click();
	await tab.locator('.pagefind-ui__search-input').fill('surface');
	await tab.waitForSelector('.pagefind-ui__result', { timeout: 10_000 }).catch(() => problems.push('search: no results for "surface"'));
	await context.close();
}

await browser.close();
server.close();

if (problems.length > 0) {
	console.error(problems.join('\n'));
	process.exit(1);
}
console.log(`✓ ${pages.length} pages load under the real headers with no errors or policy violations; links resolve; every page has exactly one analytics loader; search and the playground work.`);
