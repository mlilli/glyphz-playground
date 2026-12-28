/**
 * The small lights of the home page's lighthouse scene, as behaviors this site registers next to the engine's
 * built-ins: the boat's lamp, its reflection on the water, and a slow brightening and dimming for the lantern and the
 * cottage windows.
 *
 * @remarks
 * - `glyphz-site.light.lamp` draws a lamp so small that averaging it down to the scene's grid would lose it. It always
 *   lights at least one whole sample, so it is as bright on a coarse grid as on a fine one.
 * - `glyphz-site.water.reflection` draws a lamp's broken reflection below it: each row slides sideways, stretches and
 *   glints on its own, more the farther it is from the lamp.
 * - `glyphz-site.light.glow` changes the opacity of the layer it is attached to, smoothly between `low` and 1. At 0,
 *   `irregular` gives a plain cycle, as for a turning lantern; toward 1, an uneven one, as for a fire indoors.
 *
 * Nothing here is random and nothing keeps state: every value follows from the tick.
 *
 * @packageDocumentation
 */

import { type GlyphZBehavior, type GlyphZImage, parseColor, sinCosDegrees } from '@glyphz/core';
import { toTicks } from '@glyphz/schema';

type Config = Readonly<Record<string, unknown>>;

/** A number a config may set: its default and its limits. */
type NumberRule = readonly [fallback: number, minimum: number, maximum: number];

/**
 * Read a behavior's config: numbers within limits, and an optional color.
 *
 * @param config - The manifest's config
 * @param rules - The numbers it may set
 * @param color - The default color, when it may set one
 * @returns Every number, and the packed color
 * @throws RangeError naming the first key that is unknown or out of its limits
 */
function read<Key extends string>(config: Config | undefined, rules: Readonly<Record<Key, NumberRule>>, color?: string): { readonly color: number } & Record<Key, number> {
	const value = config ?? {};
	const unknown = Object.keys(value).find((key) => !(key in rules) && !(key === 'color' && color !== undefined));

	if (unknown !== undefined) {
		throw new RangeError(`config.${unknown} is not a known setting.`);
	}
	const chosen = value['color'] ?? color ?? '#000000';

	if (typeof chosen !== 'string' || !/^#[\da-f]{6}$/iu.test(chosen)) {
		throw new RangeError('config.color must be a #rrggbb color.');
	}
	const numbers = Object.entries<NumberRule>(rules).map(([key, [fallback, minimum, maximum]]) => {
		const number = value[key] ?? fallback;

		if (typeof number !== 'number' || !(number >= minimum && number <= maximum)) {
			throw new RangeError(`config.${key} must be a number from ${String(minimum)} to ${String(maximum)}.`);
		}

		return [key, number];
	});

	return { ...(Object.fromEntries(numbers) as Record<Key, number>), color: parseColor(chosen) };
}

/**
 * A smooth wave.
 *
 * @param tick - The tick
 * @param period - Ticks per cycle
 * @param offset - Where in the cycle it starts, in degrees
 * @returns −1 to 1
 */
function wave(tick: number, period: number, offset = 0): number {
	return sinCosDegrees((360 * (tick % period)) / period + offset).sin;
}

/**
 * Write one sample, ignoring any outside the image.
 *
 * @param target - The layer's image
 * @param x - Column
 * @param y - Row
 * @param color - Packed color
 * @param strength - 0–1
 */
function light(target: GlyphZImage, x: number, y: number, color: number, strength: number): void {
	if (x >= 0 && x < target.width && y >= 0 && y < target.height) {
		target.data.set([color >>> 16, (color >>> 8) & 0xff, color & 0xff, Math.round(255 * strength)], (y * target.width + x) * 4);
	}
}

/** A lamp's checked config: `low` is its brightness at its dimmest, and `size` its width as a fraction of the height. */
export interface LampConfiguration {
	readonly color: number;
	readonly low: number;
	readonly originX: number;
	readonly originY: number;
	/** Ticks per cycle. */
	readonly period: number;
	readonly size: number;
}

/** A lamp that never disappears between samples. */
export const GLYPHZ_SITE_LAMP = Object.freeze<GlyphZBehavior<LampConfiguration, LampConfiguration>>({
	configure(config): LampConfiguration {
		const { periodMs, ...rest } = read(config, { low: [0.85, 0, 1], originX: [0.5, 0, 1], originY: [0.5, 0, 1], periodMs: [5000, 500, 60_000], size: [0.0075, 0.001, 0.1] }, '#fff3d0');

		return { ...rest, period: toTicks(periodMs) };
	},
	draw({ color, low, originX, originY, period, size }, target, { tick }): void {
		const side = Math.max(1, Math.round(size * target.height));
		const left = Math.floor(originX * target.width - (side - 1) / 2);
		const top = Math.floor(originY * target.height - (side - 1) / 2);
		const strength = low + ((1 - low) * (1 + wave(tick, period))) / 2;

		for (let index = 0; index < side * side; index += 1) {
			light(target, left + (index % side), top + Math.floor(index / side), color, strength);
		}
	},
	initialize: (configuration) => configuration,
	type: 'glyphz-site.light.lamp',
	version: 1,
});

/** A reflection's checked config. Lengths are fractions of the layer: `originX`, `sway` and `width` of its width, `top` and `bottom` of its height. */
export interface ReflectionConfiguration {
	readonly bottom: number;
	readonly color: number;
	readonly originX: number;
	/** Ticks per ripple. */
	readonly period: number;
	readonly strength: number;
	readonly sway: number;
	readonly top: number;
	readonly width: number;
}

/** A lamp's reflection, broken up by moving water. */
export const GLYPHZ_SITE_REFLECTION = Object.freeze<GlyphZBehavior<ReflectionConfiguration, ReflectionConfiguration>>({
	configure(config): ReflectionConfiguration {
		const { periodMs, ...rest } = read(
			config,
			{ bottom: [0.7, 0, 1], originX: [0.5, 0, 1], periodMs: [3000, 500, 60_000], strength: [0.8, 0, 1], sway: [0.004, 0, 0.1], top: [0.6, 0, 1], width: [0.003, 0.001, 0.1] },
			'#ffd9a0',
		);

		if (rest.bottom <= rest.top) {
			throw new RangeError('config.bottom must be greater than config.top.');
		}

		return { ...rest, period: toTicks(periodMs) };
	},
	draw({ bottom, color, originX, period, strength, sway, top, width }, target, { tick }): void {
		const first = Math.round(top * target.height);
		const last = Math.max(first + 1, Math.round(bottom * target.height));
		const broad = Math.max(1, width * target.width);

		for (let y = first; y < last; y += 1) {
			const depth = (y + 0.5 - first) / (last - first);
			// The swell stretches and squeezes the reflection, so its glints travel up and down.
			const stretched = depth + 0.08 * wave(tick, period * 2);
			const glint = 0.62 + 0.38 * wave(tick, period, -720 * stretched);
			const fade = (1 - 0.75 * depth) * strength * glint;
			// Two ripples of different lengths, so a row never just swings from side to side.
			const ripple = 0.65 * wave(tick, period, 500 * stretched) + 0.35 * wave(tick, Math.round(period * 0.62), 900 * stretched);
			const center = originX * target.width + ripple * depth * sway * target.width;
			const left = center - broad / 2;

			for (let x = Math.floor(left); x < left + broad; x += 1) {
				const covered = Math.min(x + 1, left + broad) - Math.max(x, left);

				light(target, x, y, color, fade * covered);
			}
		}
	},
	initialize: (configuration) => configuration,
	type: 'glyphz-site.water.reflection',
	version: 1,
});

/** A glow's checked config. */
export interface GlowConfiguration {
	readonly irregular: number;
	readonly low: number;
	/** Ticks per cycle. */
	readonly period: number;
}

/** Brightens and dims the layer it is attached to. */
export const GLYPHZ_SITE_GLOW = Object.freeze<GlyphZBehavior<GlowConfiguration, GlowConfiguration>>({
	configure(config): GlowConfiguration {
		const { irregular, low, periodMs } = read(config, { irregular: [0, 0, 1], low: [0.6, 0, 1], periodMs: [6000, 500, 60_000] });

		return { irregular, low, period: toTicks(periodMs) };
	},
	evaluate({ irregular, low, period }, { tick }): { readonly opacity: number } {
		const uneven = 0.5 * wave(tick, period) + 0.3 * wave(tick, Math.round(period * 0.37), 70) + 0.2 * wave(tick, Math.round(period * 0.23), 200);
		const level = (1 - irregular) * wave(tick, period) + irregular * uneven;

		return { opacity: low + ((1 - low) * (1 + level)) / 2 };
	},
	initialize: (configuration) => configuration,
	type: 'glyphz-site.light.glow',
	version: 1,
});

/** Every behavior the home page's scene adds to the engine's own. */
export const GLYPHZ_SITE_LIGHTS = Object.freeze([GLYPHZ_SITE_GLOW, GLYPHZ_SITE_LAMP, GLYPHZ_SITE_REFLECTION]);
