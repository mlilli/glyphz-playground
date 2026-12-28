/**
 * Display names for the playground's menus and announcements.
 *
 * @packageDocumentation
 */

import type { GlyphZExecutionMode } from '@glyphz/browser';
import type { GlyphZPresentation } from '@glyphz/schema';

/** Display names for the presentations. */
export const PRESENTATION_LABELS: Readonly<Record<GlyphZPresentation, string>> = Object.freeze({
	ansi: 'ANSI quadrant blocks',
	ascii: 'ASCII characters',
	binary: 'Binary digits',
	braille: 'Braille dots',
	custom: 'Custom glyphs (halftone)',
	pixel: 'Pixel art',
	unfiltered: 'Unfiltered',
});

/** Display names for the built-in mappings. */
export const MAPPING_LABELS: Readonly<Record<string, string>> = Object.freeze({
	bits: 'Zeros and ones',
	contrast: 'Split at contrast',
	dots: 'Lit dots',
	hex: 'Hexadecimal by brightness',
	native: 'Native colors',
	nearest: 'Nearest color',
	quadrant: 'Quadrant blocks',
	ramp: 'Brightness ramp',
	spatial: 'Shape matching',
});

/** Display names for where a scene runs. */
export const EXECUTION_LABELS: Readonly<Record<GlyphZExecutionMode, string>> = Object.freeze({
	auto: 'Worker, or the page if unavailable',
	worker: 'Worker only',
	// eslint-disable-next-line perfectionist/sort-objects -- menu order: the default, then each path
	'main-thread': 'Page (main thread)',
});

/**
 * A mapping's display name.
 *
 * @param mapping - The mapping
 * @returns Its name, or the mapping itself for one a custom strategy adds
 */
export function mappingLabel(mapping: string): string {
	return MAPPING_LABELS[mapping] ?? mapping;
}
