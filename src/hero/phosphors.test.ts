import { validateRenderingOverrides } from '@glyphz/schema';
import { describe, expect, it } from 'vitest';

import manifest from './lighthouse.json';
import { phosphorById, PHOSPHORS } from './phosphors.js';

describe('hero phosphors', () => {
	it('defaults to amber for a missing or unknown id', () => {
		expect(phosphorById(null).id).toBe('amber');
		expect(phosphorById(undefined).id).toBe('amber');
		expect(phosphorById('magenta').id).toBe('amber');
		expect(phosphorById('cyan').id).toBe('cyan');
	});

	it('offers valid one-hue ramps, dark to light, and amber matches the scene', () => {
		for (const phosphor of PHOSPHORS) {
			expect(validateRenderingOverrides({ colorMatching: 'brightness', palette: [...phosphor.colors] })).toEqual([]);
			expect(phosphor.colors).toHaveLength(6);
		}
		expect(manifest.palettes.amber.colors).toEqual(PHOSPHORS[0]?.colors);
		expect(manifest.rendering.colorMatching).toBe('brightness');
	});
});
