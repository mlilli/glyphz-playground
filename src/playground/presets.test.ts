import { GlyphZScene, hashCellBuffer } from '@glyphz/core';
import { validateRenderingOverrides } from '@glyphz/schema';
import { describe, expect, it } from 'vitest';

import { createDefinitions } from './definitions.js';
import { presetById, PRESETS } from './presets.js';
import { SCENES } from './scenes/catalog.js';

describe('presets', () => {
	it('are valid for every scene, and each draws its scene differently', () => {
		for (const scene of SCENES) {
			const hashes = new Set<string>();

			for (const preset of PRESETS) {
				expect(validateRenderingOverrides(preset.rendering, scene.manifest.rendering.presentation)).toEqual([]);
				const glyphz = new GlyphZScene(scene.manifest, { ...createDefinitions(), seed: 1 });

				glyphz.setRendering(preset.rendering);
				hashes.add(hashCellBuffer(glyphz.render(glyphz.createCellBuffer())));
			}
			expect(hashes.size).toBe(PRESETS.length);
		}
	});

	it('cover all seven presentations, with unique ids', () => {
		expect(new Set(PRESETS.map((preset) => preset.rendering.presentation).filter(Boolean)).size).toBe(7);
		expect(new Set(PRESETS.map((preset) => preset.id)).size).toBe(PRESETS.length);
		expect(presetById('binary-rain')?.label).toBe('Binary rain');
		expect(presetById('nowhere')).toBeUndefined();
	});
});
