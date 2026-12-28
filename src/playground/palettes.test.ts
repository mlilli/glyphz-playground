import { validateRenderingOverrides } from '@glyphz/schema';
import { describe, expect, it } from 'vitest';

import { paletteIdFor, PALETTES, parsePaletteText } from './palettes.js';

describe('palettes', () => {
	it('offers valid palettes with unique ids', () => {
		expect(new Set(PALETTES.map((palette) => palette.id)).size).toBe(PALETTES.length);
		for (const palette of PALETTES) {
			expect(validateRenderingOverrides({ palette: palette.colors })).toEqual([]);
		}
	});

	it('names the palette in effect, ignoring case', () => {
		expect(paletteIdFor(['#000000', '#FFFFFF'])).toBe('monochrome');
		expect(paletteIdFor(['#123456'])).toBeUndefined();
	});

	it('parses typed colors', () => {
		expect(parsePaletteText(' #000000, #FFF000\n#abcdef  ,')).toEqual(['#000000', '#fff000', '#abcdef']);
		expect(parsePaletteText('')).toEqual([]);
	});
});
