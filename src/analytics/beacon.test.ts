import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

import { BEACON_TOKEN, BEACON_URL, beaconHead, beaconLoader, LIVE_HOST } from './beacon.js';

/** Run the loader in a sandbox shaped like a page and report what it appended. */
function run(hostname: string, readyState: string, existing = false): { appended: Record<string, unknown>[]; listeners: string[] } {
	const appended: Record<string, unknown>[] = [];
	const listeners: string[] = [];
	const page = {
		addEventListener: (type: string, listener: () => void) => {
			listeners.push(type);
			listener();
		},
		document: {
			createElement: () => ({ dataset: {} }),
			head: { append: (node: Record<string, unknown>) => appended.push(node) },
			querySelector: () => (existing ? {} : null),
			readyState,
		},
		location: { hostname },
		requestIdleCallback: (callback: () => void) => {
			callback();
		},
		setTimeout: (callback: () => void) => {
			callback();
		},
	};

	runInNewContext(beaconLoader(), { ...page, window: page });

	return { appended, listeners };
}

describe('beaconLoader', () => {
	it('adds one deferred beacon with the token on the live site, after load', () => {
		const { appended, listeners } = run(LIVE_HOST, 'loading');

		expect(listeners).toEqual(['load']);
		expect(appended).toEqual([{ dataset: { cfBeacon: JSON.stringify({ token: BEACON_TOKEN }) }, defer: true, src: BEACON_URL }]);
	});

	it('adds it straight away when the page has already loaded', () => {
		expect(run(LIVE_HOST, 'complete').listeners).toEqual([]);
		expect(run(LIVE_HOST, 'complete').appended).toHaveLength(1);
	});

	it('does nothing on any other host, or when a beacon is already there', () => {
		expect(run('127.0.0.1', 'complete').appended).toEqual([]);
		expect(run(LIVE_HOST, 'complete', true).appended).toEqual([]);
	});
});

describe('beaconHead', () => {
	it('is an inline, marked script', () => {
		expect(beaconHead()).toMatchObject({ attrs: { 'data-glyphz-analytics': '' }, tag: 'script' });
		expect(beaconHead().attrs).not.toHaveProperty('src');
	});
});
