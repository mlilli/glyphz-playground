import type { GlyphZImage } from '@glyphz/core';

import { validateManifest } from '@glyphz/schema';
import { describe, expect, it } from 'vitest';

import manifest from './lighthouse.json';
import { GLYPHZ_SITE_GLOW, GLYPHZ_SITE_LAMP, GLYPHZ_SITE_LIGHTS, GLYPHZ_SITE_REFLECTION } from './lights.js';

type Drawn = typeof GLYPHZ_SITE_LAMP | typeof GLYPHZ_SITE_REFLECTION;

/** Draw a behavior into a transparent image. */
function draw(behavior: Drawn, config: Record<string, number | string>, tick: number, width = 320, height = 134): GlyphZImage {
	const target = { data: new Uint8ClampedArray(width * height * 4), height, width };
	const state = behavior.initialize(behavior.configure(config) as never, {} as never);

	behavior.draw?.(state as never, target, { tick });

	return target;
}

/** Every lit sample. */
function lit({ data, width }: GlyphZImage): { alpha: number; x: number; y: number }[] {
	return Array.from({ length: data.length / 4 }, (_, index) => ({ alpha: data[index * 4 + 3] as number, x: index % width, y: Math.floor(index / width) })).filter(({ alpha }) => alpha > 0);
}

/** The scene's own config for a behavior. */
function configOf(type: string): Record<string, number | string> {
	return manifest.behaviors.find((behavior) => behavior.type === type)?.config as unknown as Record<string, number | string>;
}

describe('the lamp', () => {
	const config = configOf(GLYPHZ_SITE_LAMP.type);

	it.each([40, 80, 120, 160])('stays at least one bright sample at %i columns, at every moment', (columns) => {
		for (let tick = 0; tick < 312; tick += 13) {
			const samples = lit(draw(GLYPHZ_SITE_LAMP, config, tick, columns * 2, Math.round((columns * 2) / 2.4)));

			expect(samples).toHaveLength(1);
			expect(samples[0]?.alpha).toBeGreaterThan(230);
		}
	});

	it('grows with the image once it is larger than a sample', () => {
		expect(lit(draw(GLYPHZ_SITE_LAMP, { size: 0.1 }, 0, 100, 40))).toHaveLength(16);
	});

	it('is cut off cleanly at the edges', () => {
		expect(lit(draw(GLYPHZ_SITE_LAMP, { originX: 0, originY: 0, size: 0.1 }, 0, 100, 40)).length).toBeLessThan(16);
		expect(lit(draw(GLYPHZ_SITE_LAMP, { originX: 1, originY: 1, size: 0.1 }, 0, 100, 40)).length).toBeLessThan(16);
	});
});

describe('the reflection', () => {
	const config = configOf(GLYPHZ_SITE_REFLECTION.type);

	it('stays under the lamp, inside its own height', () => {
		for (let tick = 0; tick < 400; tick += 17) {
			for (const { x, y } of lit(draw(GLYPHZ_SITE_REFLECTION, config, tick))) {
				expect(Math.abs(x - 0.4528 * 320)).toBeLessThan(4);
				expect(y).toBeGreaterThanOrEqual(89);
				expect(y).toBeLessThan(97);
			}
		}
	});

	it('moves with the water, the same way every time', () => {
		const at = (tick: number): string => draw(GLYPHZ_SITE_REFLECTION, config, tick).data.join(',');

		expect(at(40)).not.toBe(at(80));
		expect(at(40)).toBe(at(40));
	});

	it('fades with distance from the lamp', () => {
		const rows = new Map<number, number>();

		for (let tick = 0; tick < 2040; tick += 10) {
			for (const { alpha, y } of lit(draw(GLYPHZ_SITE_REFLECTION, config, tick))) {
				rows.set(y, (rows.get(y) ?? 0) + alpha);
			}
		}

		expect(rows.get(89)).toBeGreaterThan((rows.get(96) as number) * 2);
	});

	it('keeps a row on a grid too coarse for its height', () => {
		expect(lit(draw(GLYPHZ_SITE_REFLECTION, { bottom: 0.61, top: 0.6 }, 0, 24, 10)).length).toBeGreaterThan(0);
	});

	it('refuses a bottom at or above its top', () => {
		expect(() => GLYPHZ_SITE_REFLECTION.configure({ bottom: 0.4, top: 0.6 })).toThrow('config.bottom must be greater than config.top.');
	});
});

describe('the glow', () => {
	const levels = (config: Record<string, number>, ticks: number): number[] => {
		const state = GLYPHZ_SITE_GLOW.initialize(GLYPHZ_SITE_GLOW.configure(config), {} as never);

		return Array.from({ length: ticks }, (_, tick) => GLYPHZ_SITE_GLOW.evaluate?.(state, { tick }).opacity as number);
	};

	it('swings between its low point and full strength', () => {
		const plain = levels({ low: 0.5, periodMs: 4000 }, 240);

		expect(Math.min(...plain)).toBeCloseTo(0.5, 3);
		expect(Math.max(...plain)).toBeCloseTo(1, 3);
	});

	it('is brightest a quarter turn in, when the beam faces the viewer', () => {
		const lantern = levels({ low: 0.5, periodMs: 9000 }, 540);

		expect(lantern.indexOf(Math.max(...lantern))).toBe(135);
	});

	it('stays within the same limits when uneven', () => {
		const uneven = levels({ irregular: 1, low: 0.5, periodMs: 4000 }, 2000);

		expect(Math.min(...uneven)).toBeGreaterThanOrEqual(0.5);
		expect(Math.max(...uneven)).toBeLessThanOrEqual(1);
		expect(uneven.slice(0, 240)).not.toEqual(uneven.slice(240, 480));
	});
});

describe('their config', () => {
	it('has defaults for everything', () => {
		for (const behavior of GLYPHZ_SITE_LIGHTS) {
			expect(() => behavior.configure(undefined)).not.toThrow();
		}
	});

	it('names the setting that is wrong', () => {
		expect(() => GLYPHZ_SITE_LAMP.configure({ brightness: 1 })).toThrow('config.brightness is not a known setting.');
		expect(() => GLYPHZ_SITE_GLOW.configure({ color: '#ffffff' })).toThrow('config.color is not a known setting.');
		expect(() => GLYPHZ_SITE_LAMP.configure({ color: 'amber' })).toThrow('config.color must be a #rrggbb color.');
		expect(() => GLYPHZ_SITE_LAMP.configure({ color: 7 })).toThrow('config.color must be a #rrggbb color.');
		expect(() => GLYPHZ_SITE_LAMP.configure({ low: 2 })).toThrow('config.low must be a number from 0 to 1.');
		expect(() => GLYPHZ_SITE_LAMP.configure({ low: '1' })).toThrow('config.low must be a number from 0 to 1.');
	});
});

describe('the hero scene', () => {
	it('is a valid manifest', () => {
		expect(() => validateManifest(manifest)).not.toThrow();
	});
});
