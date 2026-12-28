import { createGlyphSet, GLYPHZ_QUADRANT_GLYPHS, GLYPHZ_SOLID_GLYPHS, GlyphZCellBuffer } from '@glyphz/core';
import { GLYPHZ_FONT_GLYPHS } from '@glyphz/core/renderers/ascii';
import { GLYPHZ_BRAILLE_GLYPHS } from '@glyphz/core/renderers/braille';
import { describe, expect, it } from 'vitest';

import { inputDefaults } from './config.js';
import { cellAtPoint, describeCell, glyphCharacter, inspectFrame } from './inspector.js';
import { sceneById } from './scenes/catalog.js';

const storm = sceneById('storm-signal') as NonNullable<ReturnType<typeof sceneById>>;

describe('inspectFrame', () => {
	it('renders a moment deterministically, at the requested density', () => {
		const request = { columns: 60, inputs: inputDefaults(storm.manifest), manifest: storm.manifest, rendering: { presentation: 'braille' as const }, seed: 4, tick: 90 };
		const frame = inspectFrame(request);

		expect(frame.cells.columns).toBe(60);
		expect(frame.cells.glyphs).toBe(GLYPHZ_BRAILLE_GLYPHS);
		expect(inspectFrame(request).hash).toBe(frame.hash);
		expect(inspectFrame({ ...request, tick: 91 }).hash).not.toBe(frame.hash);
		expect(inspectFrame({ ...request, inputs: { ...request.inputs, snow: 0 } }).hash).not.toBe(frame.hash);
	});
});

describe('glyphCharacter', () => {
	it('names each built-in set’s glyphs', () => {
		expect(glyphCharacter(GLYPHZ_QUADRANT_GLYPHS, 0b1111)).toBe('█');
		expect(glyphCharacter(GLYPHZ_QUADRANT_GLYPHS, 0b0001)).toBe('▘');
		expect(glyphCharacter(GLYPHZ_FONT_GLYPHS, 33)).toBe('A');
		expect(glyphCharacter(GLYPHZ_BRAILLE_GLYPHS, 0xff)).toBe('⣿');
		expect(glyphCharacter(GLYPHZ_SOLID_GLYPHS, 0)).toBe('█');
		expect(glyphCharacter(createGlyphSet({ count: 2, height: 1, id: 'mine', isSet: () => false, sampling: 'coverage', width: 1 }), 1)).toBe('#1');
	});
});

describe('describeCell', () => {
	it('reports a cell’s glyph and colors', () => {
		const cells = new GlyphZCellBuffer(2, 2);

		cells.glyphIndices[3] = 0b0110;
		cells.foregroundColors[3] = 0xff_80_00;
		cells.backgroundColors[3] = 0x00_00_10;
		expect(describeCell(cells, 1, 1)).toEqual({ background: '#000010', character: '▞', column: 1, foreground: '#ff8000', glyph: 6, glyphSet: 'quadrant', row: 1 });
	});
});

describe('cellAtPoint', () => {
	const grid = { columns: 10, rows: 5 };

	it('maps a point to its cell, letterboxed and centered', () => {
		// A 200 × 200 box shows a 200 × 100 frame between 50 px bands.
		expect(cellAtPoint({ height: 200, width: 200, x: 0, y: 50 }, grid)).toEqual({ column: 0, row: 0 });
		expect(cellAtPoint({ height: 200, width: 200, x: 199, y: 149 }, grid)).toEqual({ column: 9, row: 4 });
		expect(cellAtPoint({ height: 100, width: 400, x: 100, y: 99 }, grid)).toEqual({ column: 0, row: 4 });
	});

	it('finds no cell in the letterbox', () => {
		expect(cellAtPoint({ height: 200, width: 200, x: 10, y: 20 }, grid)).toBeUndefined();
		expect(cellAtPoint({ height: 200, width: 200, x: 10, y: 160 }, grid)).toBeUndefined();
		expect(cellAtPoint({ height: 100, width: 400, x: 50, y: 50 }, grid)).toBeUndefined();
		expect(cellAtPoint({ height: 100, width: 400, x: 350, y: 50 }, grid)).toBeUndefined();
	});
});
