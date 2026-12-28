import { describe, expect, it } from 'vitest';

import { checkConfig, CONFIG_VERSION, defaultConfig, inputDefaults, MAX_SEED, parseConfig, presentationOf, serializeConfig, withRendering } from './config.js';
import { sceneById, SCENES, toScene } from './scenes/catalog.js';

const storm = sceneById('storm-signal') as NonNullable<ReturnType<typeof sceneById>>;
const card = sceneById('test-card') as NonNullable<ReturnType<typeof sceneById>>;

describe('defaultConfig', () => {
	it('starts from the first scene, as authored', () => {
		expect(defaultConfig()).toEqual({ inputs: {}, rendering: {}, scene: 'test-card', seed: 1982, version: CONFIG_VERSION });
		expect(defaultConfig(storm, 7)).toEqual({ inputs: inputDefaults(storm.manifest), rendering: {}, scene: 'storm-signal', seed: 7, version: 1 });
		expect(inputDefaults(storm.manifest)).toEqual({ beaconOn: true, code: 0.5, signalActive: true, snow: 0.6 });
	});
});

describe('withRendering', () => {
	const base = defaultConfig(card);

	it('merges overrides, and clears one given as undefined', () => {
		const next = withRendering(base, card.manifest, { columns: 80, presentation: 'braille' });

		expect(next.rendering).toEqual({ columns: 80, presentation: 'braille' });
		expect(presentationOf(next, card.manifest)).toBe('braille');
		expect(withRendering(next, card.manifest, { columns: undefined }).rendering).toEqual({ presentation: 'braille' });
		expect(presentationOf(base, card.manifest)).toBe('ansi');
	});

	it("drops a mapping the new presentation lacks, and unfiltered's palette, color matching and dithering", () => {
		const braille = withRendering(base, card.manifest, { mapping: 'contrast', palette: ['#000000', '#ffffff'], presentation: 'braille' });

		expect(withRendering(braille, card.manifest, { presentation: 'ascii' }).rendering).toEqual({ palette: ['#000000', '#ffffff'], presentation: 'ascii' });
		expect(withRendering(braille, card.manifest, { colorMatching: 'brightness', dithering: { algorithm: 'bayer', intensity: 1 }, presentation: 'unfiltered' }).rendering).toEqual({
			presentation: 'unfiltered',
		});
		expect(withRendering(base, card.manifest, { mapping: 'quadrant' }).rendering).toEqual({ mapping: 'quadrant' });
	});
});

describe('checkConfig and parseConfig', () => {
	it('accepts a configuration and fills in missing inputs', () => {
		expect(checkConfig({ inputs: { snow: 1 }, rendering: { presentation: 'pixel' }, scene: 'storm-signal', seed: 3, version: 1 })).toEqual({
			config: { inputs: { beaconOn: true, code: 0.5, signalActive: true, snow: 1 }, rendering: { presentation: 'pixel' }, scene: 'storm-signal', seed: 3, version: 1 },
			ok: true,
		});
		expect(checkConfig({ scene: 'test-card', seed: 0, version: 1 })).toEqual({ config: defaultConfig(card, 0), ok: true });
	});

	it.each([
		['a non-object', [], 'Expected a JSON object.'],
		['null', null, 'Expected a JSON object.'],
		['an unknown key', { extra: 1, scene: 'test-card', seed: 1, version: 1 }, 'extra: unknown setting.'],
		['another version', { scene: 'test-card', seed: 1, version: 2 }, 'version: expected 1.'],
		['an unknown scene', { scene: 'nowhere', seed: 1, version: 1 }, 'scene: expected one of test-card, storm-signal, night-ridge.'],
		['a scene that is not a string', { scene: 5, seed: 1, version: 1 }, 'scene: expected one of'],
		['a fractional seed', { scene: 'test-card', seed: 1.5, version: 1 }, 'seed: expected an integer'],
		['a negative seed', { scene: 'test-card', seed: -1, version: 1 }, 'seed: expected an integer'],
		['a seed past 32 bits', { scene: 'test-card', seed: MAX_SEED + 1, version: 1 }, 'seed: expected an integer'],
		['inputs that are not an object', { inputs: [], scene: 'test-card', seed: 1, version: 1 }, 'inputs: expected an object.'],
		['an undeclared input', { inputs: { snow: 1 }, scene: 'test-card', seed: 1, version: 1 }, 'inputs/snow: the test-card scene has no such input.'],
		['a number out of range', { inputs: { snow: 2 }, scene: 'storm-signal', seed: 1, version: 1 }, 'inputs/snow: expected a number from 0 to 1.'],
		['a boolean of the wrong type', { inputs: { beaconOn: 'yes' }, scene: 'storm-signal', seed: 1, version: 1 }, 'inputs/beaconOn: expected a boolean.'],
		['a mapping from another mode', { rendering: { mapping: 'dots' }, scene: 'test-card', seed: 1, version: 1 }, "rendering/mapping: Presentation 'ansi' has no mapping 'dots'"],
		['a palette for unfiltered', { rendering: { palette: ['#000000'], presentation: 'unfiltered' }, scene: 'test-card', seed: 1, version: 1 }, "rendering/palette: Presentation 'unfiltered'"],
	])('rejects %s', (_label, value, problem) => {
		const result = checkConfig(value);

		expect(result.ok).toBe(false);
		expect(result.ok ? [] : result.problems.join('\n')).toContain(problem);
	});

	it('checks numbers against open-ended declarations, and strings', () => {
		const scene = toScene({
			...card.manifest,
			id: 'open',
			inputs: { count: { default: 0, type: 'number' }, label: { default: 'hi', type: 'string' } },
		});

		expect(checkConfig({ inputs: { count: 1e9, label: 'yo' }, scene: 'open', seed: 1, version: 1 }, [scene]).ok).toBe(true);
		expect(checkConfig({ inputs: { count: Number.NaN }, scene: 'open', seed: 1, version: 1 }, [scene])).toEqual({
			ok: false,
			problems: [`inputs/count: expected a number from ${String(Number.NEGATIVE_INFINITY)} to ${String(Number.POSITIVE_INFINITY)}.`],
		});
		expect(checkConfig({ inputs: { label: 3 }, scene: 'open', seed: 1, version: 1 }, [scene])).toEqual({ ok: false, problems: ['inputs/label: expected a string.'] });
	});

	it('parses JSON, and reports text that is not', () => {
		expect(parseConfig('{')).toEqual({ ok: false, problems: ['Not valid JSON.'] });
		expect(parseConfig(serializeConfig(defaultConfig(storm)))).toEqual({ config: defaultConfig(storm), ok: true });
	});
});

describe('serializeConfig', () => {
	it('writes the same configuration the same way, keys sorted, arrays kept in order', () => {
		const config = withRendering(defaultConfig(storm), storm.manifest, { palette: ['#ffffff', '#000000'], presentation: 'ascii' });
		const text = serializeConfig(config);

		expect(text).toBe(serializeConfig(JSON.parse(text) as typeof config));
		expect(text.endsWith('}\n')).toBe(true);
		expect(text.indexOf('"inputs"')).toBeLessThan(text.indexOf('"rendering"'));
		expect(text).toContain('"palette": [\n      "#ffffff",\n      "#000000"\n    ]');
	});
});

describe('the reference scenes', () => {
	it('are valid, described and CC0', () => {
		expect(SCENES.map((scene) => scene.id)).toEqual(['test-card', 'storm-signal', 'night-ridge']);
		for (const scene of SCENES) {
			expect(scene.title).not.toBe('');
			expect(scene.manifest.metadata.license).toBe('CC0-1.0');
		}
		expect(toScene({ ...card.manifest, metadata: { license: 'CC0-1.0', title: 'Bare' } }).description).toBe('');
		expect(sceneById('nowhere')).toBeUndefined();
	});
});
