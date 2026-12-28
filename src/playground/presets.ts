/**
 * Presets: rendering overrides worth starting from. Each works with any reference scene.
 *
 * @packageDocumentation
 */

import type { GlyphZRenderingOverrides } from '@glyphz/schema';

import { PALETTES, type PlaygroundPalette } from './palettes.js';

/** A preset the menu offers. */
export interface PlaygroundPreset {
	readonly id: string;
	readonly description: string;
	readonly label: string;
	readonly rendering: GlyphZRenderingOverrides;
}

/**
 * A menu palette's colors, by id.
 *
 * @param id - The palette id
 * @returns Its colors
 */
const colorsOf = (id: string): readonly string[] => (PALETTES.find((palette) => palette.id === id) as PlaygroundPalette).colors;

/** The presets, in menu order. */
export const PRESETS: readonly PlaygroundPreset[] = Object.freeze([
	{ description: 'The scene as authored.', id: 'as-authored', label: 'As authored', rendering: {} },
	{
		description: 'Quadrant blocks at full density, lightly dithered.',
		id: 'ansi-sharp',
		label: 'Sharp ANSI blocks',
		rendering: { columns: 220, dithering: { algorithm: 'bayer', intensity: 0.25 }, presentation: 'ansi' },
	},
	{
		description: 'Quadrant blocks on an amber monitor: every tone matched by brightness alone.',
		id: 'amber-monitor',
		label: 'Amber monitor',
		rendering: { colorMatching: 'brightness', columns: 160, dithering: { algorithm: 'bayer', intensity: 0.35 }, palette: colorsOf('amber'), presentation: 'ansi' },
	},
	{
		description: 'Letters matched to the shape of each cell, in green phosphor.',
		id: 'green-terminal',
		label: 'Green terminal',
		rendering: { columns: 110, dithering: { algorithm: 'bayer', intensity: 0.3 }, mapping: 'spatial', palette: colorsOf('green-phosphor'), presentation: 'ascii' },
	},
	{
		description: 'Zeros and ones wherever the scene is lit.',
		id: 'binary-rain',
		label: 'Binary rain',
		rendering: { columns: 140, dithering: { algorithm: 'none', intensity: 0 }, mapping: 'bits', palette: colorsOf('green-phosphor'), presentation: 'binary' },
	},
	{
		description: 'Eight dots a cell, for the finest detail text can carry.',
		id: 'fine-braille',
		label: 'Fine Braille',
		rendering: { columns: 200, dithering: { algorithm: 'bayer', intensity: 0.3 }, mapping: 'dots', palette: colorsOf('grayscale'), presentation: 'braille' },
	},
	{
		description: 'Big pixels in four greens, heavily dithered.',
		id: 'chunky-pixels',
		label: 'Chunky pixels',
		rendering: { columns: 64, dithering: { algorithm: 'bayer', intensity: 0.6 }, mapping: 'nearest', palette: colorsOf('pocket-greens'), presentation: 'pixel' },
	},
	{
		description: 'Halftone dots, as on a printed page.',
		id: 'halftone-print',
		label: 'Halftone print',
		rendering: { columns: 120, dithering: { algorithm: 'bayer', intensity: 0.2 }, mapping: 'ramp', palette: colorsOf('sunset'), presentation: 'custom' },
	},
	{
		description: "The scene's own colors, one per cell, for comparison.",
		id: 'unfiltered-reference',
		label: 'Unfiltered reference',
		rendering: { columns: 160, presentation: 'unfiltered' },
	},
]);

/**
 * Look a preset up by id.
 *
 * @param id - The preset id
 * @returns The preset, or `undefined`
 */
export function presetById(id: string): PlaygroundPreset | undefined {
	return PRESETS.find((preset) => preset.id === id);
}
