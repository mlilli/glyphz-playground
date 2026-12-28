/**
 * The playground's shareable configuration: a scene, a seed, its inputs and the rendering overrides,
 * as versioned JSON that recreates exactly what was on screen.
 *
 * @packageDocumentation
 */

import {
	GLYPHZ_PRESENTATION_MAPPINGS,
	type GlyphZInputDeclaration,
	type GlyphZPresentation,
	type GlyphZRenderingOverrides,
	type GlyphZSceneManifest,
	validateRenderingOverrides,
} from '@glyphz/schema';

import { type PlaygroundScene, sceneById, SCENES } from './scenes/catalog.js';

/** The configuration format's version. */
export const CONFIG_VERSION = 1;

/** The largest seed: seeds are unsigned 32-bit integers. */
export const MAX_SEED = 0xff_ff_ff_ff;

/** An input's value. */
export type PlaygroundInputValue = boolean | number | string;

/** Everything needed to recreate a presentation. */
export interface PlaygroundConfig {
	readonly inputs: Readonly<Record<string, PlaygroundInputValue>>;
	readonly rendering: GlyphZRenderingOverrides;
	readonly scene: string;
	readonly seed: number;
	readonly version: typeof CONFIG_VERSION;
}

/** The result of checking configuration from outside. */
export type PlaygroundConfigResult = { readonly config: PlaygroundConfig; readonly ok: true } | { readonly ok: false; readonly problems: readonly string[] };

const KEYS = new Set(['inputs', 'rendering', 'scene', 'seed', 'version']);

/**
 * Every input's default value.
 *
 * @param manifest - The scene manifest
 * @returns Input name to default value
 */
export function inputDefaults(manifest: GlyphZSceneManifest): Record<string, PlaygroundInputValue> {
	return Object.fromEntries(Object.entries(manifest.inputs ?? {}).map(([name, declaration]) => [name, declaration.default]));
}

/**
 * A scene as authored: default inputs, no overrides.
 *
 * @param scene - The scene
 * @param seed - The seed
 * @returns The configuration
 */
export function defaultConfig(scene: PlaygroundScene = SCENES[0] as PlaygroundScene, seed = 1982): PlaygroundConfig {
	return { inputs: inputDefaults(scene.manifest), rendering: {}, scene: scene.id, seed, version: CONFIG_VERSION };
}

/**
 * The presentation in effect: the override's, or the manifest's.
 *
 * @param config - The configuration
 * @param manifest - Its scene's manifest
 * @returns The presentation
 */
export function presentationOf(config: PlaygroundConfig, manifest: GlyphZSceneManifest): GlyphZPresentation {
	return config.rendering.presentation ?? manifest.rendering.presentation;
}

/**
 * Change rendering overrides, keeping the combination valid: a mapping the new presentation lacks is
 * dropped, and `unfiltered` drops the palette, color matching and dithering it never uses. An `undefined` value clears
 * that override.
 *
 * @param config - The configuration
 * @param manifest - Its scene's manifest
 * @param patch - The overrides to change
 * @returns The new configuration
 */
export function withRendering(config: PlaygroundConfig, manifest: GlyphZSceneManifest, patch: { readonly [K in keyof GlyphZRenderingOverrides]?: GlyphZRenderingOverrides[K] | undefined }): PlaygroundConfig {
	const merged: Record<string, unknown> = { ...config.rendering, ...patch };
	const presentation = (merged['presentation'] as GlyphZPresentation | undefined) ?? manifest.rendering.presentation;

	const dropped = new Set<string>();

	if (typeof merged['mapping'] === 'string' && !GLYPHZ_PRESENTATION_MAPPINGS[presentation].includes(merged['mapping'])) {
		dropped.add('mapping');
	}
	if (presentation === 'unfiltered') {
		dropped.add('palette').add('colorMatching').add('dithering');
	}
	const kept = Object.fromEntries(Object.entries(merged).filter(([key, value]) => value !== undefined && !dropped.has(key)));

	return { ...config, rendering: kept };
}

/**
 * Check one input value against its declaration.
 *
 * @param name - The input's name
 * @param value - The value
 * @param declaration - The scene's declaration of it
 * @returns The problem, or `undefined`
 */
function inputProblem(name: string, value: unknown, declaration: GlyphZInputDeclaration): string | undefined {
	if (declaration.type === 'number') {
		const { maximum = Number.POSITIVE_INFINITY, minimum = Number.NEGATIVE_INFINITY } = declaration;

		return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum
			? undefined
			: `inputs/${name}: expected a number from ${String(minimum)} to ${String(maximum)}.`;
	}

	return typeof value === declaration.type ? undefined : `inputs/${name}: expected a ${declaration.type}.`;
}

/**
 * Check a parsed configuration. Missing inputs take their defaults; anything else wrong is a problem.
 *
 * @param value - Parsed JSON from anywhere
 * @param scenes - The scenes it may name
 * @returns The configuration, or every problem found
 */
export function checkConfig(value: unknown, scenes: readonly PlaygroundScene[] = SCENES): PlaygroundConfigResult {
	if (typeof value !== 'object' || value === null || Array.isArray(value)) {
		return { ok: false, problems: ['Expected a JSON object.'] };
	}
	const record = value as Record<string, unknown>;
	const problems = Object.keys(record)
		.filter((key) => !KEYS.has(key))
		.map((key) => `${key}: unknown setting.`);

	if (record['version'] !== CONFIG_VERSION) {
		problems.push(`version: expected ${String(CONFIG_VERSION)}.`);
	}
	const scene = typeof record['scene'] === 'string' ? sceneById(record['scene'], scenes) : undefined;

	if (scene === undefined) {
		problems.push(`scene: expected one of ${scenes.map((entry) => entry.id).join(', ')}.`);
	}
	const seed = record['seed'];

	if (typeof seed !== 'number' || !Number.isInteger(seed) || seed < 0 || seed > MAX_SEED) {
		problems.push(`seed: expected an integer from 0 to ${String(MAX_SEED)}.`);
	}
	const inputs = record['inputs'] ?? {};

	if (typeof inputs !== 'object' || Array.isArray(inputs)) {
		problems.push('inputs: expected an object.');
	}
	const rendering = record['rendering'] ?? {};

	if (scene === undefined || problems.length > 0) {
		return { ok: false, problems };
	}
	const declarations = scene.manifest.inputs ?? {};

	for (const [name, input] of Object.entries(inputs as Record<string, unknown>)) {
		const declaration = declarations[name];
		const problem = declaration === undefined ? `inputs/${name}: the ${scene.id} scene has no such input.` : inputProblem(name, input, declaration);

		if (problem !== undefined) {
			problems.push(problem);
		}
	}
	for (const issue of validateRenderingOverrides(rendering, scene.manifest.rendering.presentation)) {
		problems.push(`rendering${issue.path}: ${issue.message}`);
	}
	if (problems.length > 0) {
		return { ok: false, problems };
	}

	return {
		config: {
			inputs: { ...inputDefaults(scene.manifest), ...(inputs as Record<string, PlaygroundInputValue>) },
			rendering: rendering,
			scene: scene.id,
			seed: seed as number,
			version: CONFIG_VERSION,
		},
		ok: true,
	};
}

/**
 * Parse and check configuration JSON.
 *
 * @param text - The JSON
 * @param scenes - The scenes it may name
 * @returns The configuration, or every problem found
 */
export function parseConfig(text: string, scenes: readonly PlaygroundScene[] = SCENES): PlaygroundConfigResult {
	let value: unknown;

	try {
		value = JSON.parse(text);
	} catch {
		return { ok: false, problems: ['Not valid JSON.'] };
	}

	return checkConfig(value, scenes);
}

/**
 * Sort object keys, recursively, so the same configuration always serializes the same way.
 *
 * @param value - Any JSON value
 * @returns The value with sorted keys
 */
function sorted(value: unknown): unknown {
	if (Array.isArray(value)) {
		return value.map(sorted);
	}
	if (typeof value === 'object' && value !== null) {
		return Object.fromEntries(
			Object.keys(value)
				.sort()
				.map((key) => [key, sorted((value as Record<string, unknown>)[key])]),
		);
	}

	return value;
}

/**
 * Serialize a configuration as stable, readable JSON.
 *
 * @param config - The configuration
 * @returns JSON with sorted keys and a trailing new line
 */
export function serializeConfig(config: PlaygroundConfig): string {
	return `${JSON.stringify(sorted(config), undefined, 2)}\n`;
}
