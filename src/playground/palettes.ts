/**
 * Named palettes the palette menu offers in place of the scene's own.
 *
 * @packageDocumentation
 */

import { GLYPHZ_ANSI16_COLORS } from '@glyphz/core';

/** A palette the menu offers. */
export interface PlaygroundPalette {
	readonly id: string;
	readonly colors: readonly string[];
	readonly label: string;
}

/** The palettes, in menu order. */
export const PALETTES: readonly PlaygroundPalette[] = Object.freeze([
	{ colors: GLYPHZ_ANSI16_COLORS, id: 'ansi16', label: 'ANSI 16' },
	{ colors: ['#000000', '#ffffff'], id: 'monochrome', label: 'Black and white' },
	{ colors: ['#000000', '#242424', '#494949', '#6d6d6d', '#929292', '#b6b6b6', '#dbdbdb', '#ffffff'], id: 'grayscale', label: 'Eight grays' },
	{ colors: ['#080300', '#3a1f04', '#7a4508', '#c27410', '#f0a52e', '#ffe9b8'], id: 'amber', label: 'Amber phosphor' },
	{ colors: ['#010603', '#0b3317', '#16682b', '#1f9a3a', '#5fd46a', '#d8ffcf'], id: 'green-phosphor', label: 'Green phosphor' },
	{ colors: ['#02080c', '#083040', '#12607c', '#2a9fc4', '#6fd3ee', '#e6fbff'], id: 'cyan-phosphor', label: 'Cyan phosphor' },
	{ colors: ['#10261b', '#2f5a3a', '#7aa04a', '#c4d88a'], id: 'pocket-greens', label: 'Pocket greens' },
	{ colors: ['#1b0f2e', '#4a1f4f', '#a63d59', '#f07f4f', '#ffd27a'], id: 'sunset', label: 'Sunset' },
]);

/**
 * The menu entry whose colors match, for showing which palette is in effect.
 *
 * @param colors - Colors in effect, `#rrggbb`
 * @returns The palette's id, or `undefined` for colors no entry has
 */
export function paletteIdFor(colors: readonly string[]): string | undefined {
	const key = colors.map((color) => color.toLowerCase()).join(',');

	return PALETTES.find((palette) => palette.colors.map((color) => color.toLowerCase()).join(',') === key)?.id;
}

/**
 * Parse a typed palette: `#rrggbb` colors separated by commas, spaces or new lines.
 *
 * @param text - What was typed
 * @returns The colors, lowercased; validity is the schema's to judge
 */
export function parsePaletteText(text: string): string[] {
	return text
		.split(/[\s,]+/u)
		.filter((part) => part !== '')
		.map((part) => part.toLowerCase());
}
