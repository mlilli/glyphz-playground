import { GLYPHZ_PRESENTATION_MAPPINGS, GLYPHZ_PRESENTATIONS } from '@glyphz/schema';
import { describe, expect, it } from 'vitest';

import { EXECUTION_LABELS, MAPPING_LABELS, mappingLabel, PRESENTATION_LABELS } from './labels.js';

describe('labels', () => {
	it('name every presentation and every built-in mapping', () => {
		expect(Object.keys(PRESENTATION_LABELS).sort()).toEqual([...GLYPHZ_PRESENTATIONS].sort());
		expect(Object.keys(MAPPING_LABELS).sort()).toEqual([...new Set(Object.values(GLYPHZ_PRESENTATION_MAPPINGS).flat())].sort());
		expect(Object.keys(EXECUTION_LABELS)).toEqual(['auto', 'worker', 'main-thread']);
	});

	it('falls back to the mapping itself', () => {
		expect(mappingLabel('dots')).toBe('Lit dots');
		expect(mappingLabel('sparkle')).toBe('sparkle');
	});
});
