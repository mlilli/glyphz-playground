/**
 * The cell inspector. The live frame is drawn in a worker, and no frame crosses the thread boundary,
 * so the inspector renders the same moment again on the page, from the same manifest, seed, inputs,
 * overrides and tick, and compares the two frames' hashes.
 *
 * @packageDocumentation
 */

import type { GlyphZRenderingOverrides, GlyphZSceneManifest } from '@glyphz/schema';

import { formatColor, type GlyphZCellBuffer, type GlyphZGlyphSet, GlyphZScene, hashCellBuffer } from '@glyphz/core';

import type { PlaygroundInputValue } from './config.js';

import { createDefinitions } from './definitions.js';

/** A moment to render again. */
export interface InspectRequest {
	readonly columns: number;
	readonly inputs: Readonly<Record<string, PlaygroundInputValue>>;
	readonly manifest: GlyphZSceneManifest;
	/** Whether the live scene runs under reduced motion; default false. */
	readonly reducedMotion?: boolean;
	readonly rendering: GlyphZRenderingOverrides;
	readonly seed: number;
	readonly tick: number;
}

/** A frame rendered on the page, and its hash. */
export interface InspectedFrame {
	readonly cells: GlyphZCellBuffer;
	readonly hash: string;
}

/** What one cell holds. */
export interface CellReport {
	readonly background: string;
	readonly character: string;
	readonly column: number;
	readonly foreground: string;
	readonly glyph: number;
	readonly glyphSet: string;
	readonly row: number;
}

/**
 * Render a moment: a fresh scene with the given inputs, advanced to the tick, as a mounted scene with
 * a manual clock starting at that tick draws it.
 *
 * @param request - The moment
 * @returns The cells and their hash
 */
export function inspectFrame(request: InspectRequest): InspectedFrame {
	const scene = new GlyphZScene(request.manifest, { ...createDefinitions(), inputs: request.inputs, reducedMotion: request.reducedMotion ?? false, seed: request.seed });

	scene.setRendering(request.rendering);
	scene.advance(request.tick);
	const cells = scene.render(scene.createCellBuffer(request.columns));

	return { cells, hash: hashCellBuffer(cells) };
}

const QUADRANTS = ' ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█';

/**
 * The character a glyph stands for, as text.
 *
 * @param set - The glyph set
 * @param glyph - The glyph's index
 * @returns The character, or a short description where there is none
 */
export function glyphCharacter(set: GlyphZGlyphSet, glyph: number): string {
	switch (set.id) {
		case 'braille': {
			return String.fromCodePoint(0x28_00 + glyph);
		}
		case 'font-8x8': {
			return String.fromCodePoint(32 + glyph);
		}
		case 'quadrant': {
			return QUADRANTS[glyph] as string;
		}
		case 'solid': {
			return '█';
		}
		default: {
			return `#${String(glyph)}`;
		}
	}
}

/**
 * Describe one cell.
 *
 * @param cells - The frame
 * @param column - The cell's column
 * @param row - The cell's row
 * @returns What it holds
 */
export function describeCell(cells: GlyphZCellBuffer, column: number, row: number): CellReport {
	const index = row * cells.columns + column;
	const glyph = cells.glyphIndices[index] as number;

	return {
		background: formatColor(cells.backgroundColors[index] as number),
		character: glyphCharacter(cells.glyphs, glyph),
		column,
		foreground: formatColor(cells.foregroundColors[index] as number),
		glyph,
		glyphSet: cells.glyphs.id,
		row,
	};
}

/**
 * The cell under a point of a canvas drawn with `object-fit: contain`, centered.
 *
 * @param box - The canvas element's box: its size and the point within it, in CSS pixels
 * @param box.height - Box height
 * @param box.width - Box width
 * @param box.x - The point's x within the box
 * @param box.y - The point's y within the box
 * @param cells - The frame's grid
 * @param cells.columns - Columns
 * @param cells.rows - Rows
 * @returns The cell, or `undefined` for a point in the letterbox
 */
export function cellAtPoint(box: { readonly height: number; readonly width: number; readonly x: number; readonly y: number }, cells: { readonly columns: number; readonly rows: number }): { column: number; row: number } | undefined {
	const scale = Math.min(box.width / cells.columns, box.height / cells.rows);
	const left = (box.width - cells.columns * scale) / 2;
	const top = (box.height - cells.rows * scale) / 2;
	const column = Math.floor((box.x - left) / scale);
	const row = Math.floor((box.y - top) / scale);

	return column >= 0 && column < cells.columns && row >= 0 && row < cells.rows ? { column, row } : undefined;
}
