/**
 * scripts/write-csp.mjs
 *
 * Gives every built page its own Content-Security-Policy, as a meta tag at the top of <head>. Inline <script> and
 * <style> elements are allowed only by the SHA-256 hash of their exact text, so nothing else inline can run. Style
 * attributes are allowed, because Starlight's icons and search box set sizes and custom properties through them.
 * Pagefind, the search, compiles WebAssembly. Each page adds Cloudflare's Web Analytics beacon, so its script host
 * and reporting host are allowed. Everything else comes from this origin. Run after `astro build`.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/', import.meta.url));

/** The browser's hash source for an inline element's text. */
const hash = (text) => `'sha256-${createHash('sha256').update(text, 'utf8').digest('base64')}'`;

/** Every hash source for the inline elements of one kind. */
const hashes = (html, tag) => {
	const found = new Set();
	const pattern = new RegExp(`<${tag}(\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'gu');

	for (const [, attributes = '', text] of html.matchAll(pattern)) {
		// JSON-LD is data, not code: browsers never run it, so it needs no hash.
		if (!/\ssrc=/u.test(attributes) && !/type="application\/ld\+json"/u.test(attributes)) {
			found.add(hash(text));
		}
	}

	return [...found].sort();
};

/** The policy for one page. */
export const policyFor = (html) => [
	"default-src 'self'",
	`script-src 'self' 'wasm-unsafe-eval' https://static.cloudflareinsights.com ${hashes(html, 'script').join(' ')}`.trim(),
	`style-src 'self' ${hashes(html, 'style').join(' ')}`.trim(),
	"style-src-attr 'unsafe-inline'",
	"worker-src 'self'",
	"img-src 'self' data:",
	"connect-src 'self' https://cloudflareinsights.com",
	"font-src 'self'",
	"base-uri 'none'",
	"form-action 'none'",
	"object-src 'none'",
].join('; ');

let pages = 0;
const walk = (directory) => {
	for (const entry of readdirSync(directory, { withFileTypes: true })) {
		const full = join(directory, entry.name);

		if (entry.isDirectory()) {
			walk(full);
		} else if (entry.name.endsWith('.html')) {
			const html = readFileSync(full, 'utf8');

			if (html.includes('http-equiv="content-security-policy"')) {
				throw new Error(`${full} already has a policy.`);
			}
			const tag = `<meta http-equiv="content-security-policy" content="${policyFor(html)}">`;

			writeFileSync(full, html.replace(/<head>/u, `<head>${tag}`));
			pages += 1;
		}
	}
};

walk(root);
console.log(`✓ Wrote a Content-Security-Policy into ${pages} pages.`);
