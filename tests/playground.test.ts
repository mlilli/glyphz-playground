import '../src/playground/styles.css';

/**
 * The playground in a real Chromium: the scene runs in its worker, every control reaches it, exported
 * settings recreate a frame exactly, bad settings are refused clearly, and the page holds up for
 * keyboard, screen reader and narrow-screen use.
 */
import { GLYPHZ_PRESENTATION_MAPPINGS, GLYPHZ_PRESENTATIONS } from '@glyphz/schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import type * as inspector from '../src/playground/inspector.js';

import { type Playground, startPlayground } from '../src/playground/app.js';
import { serializeConfig } from '../src/playground/config.js';
import { inspectFrame } from '../src/playground/inspector.js';
import { PRESENTATION_LABELS } from '../src/playground/labels.js';
import { presetById } from '../src/playground/presets.js';
import { SCENES, toScene } from '../src/playground/scenes/catalog.js';

vi.mock(import('../src/playground/inspector.js'), { spy: true });

let root: HTMLElement;
let playground: Playground | undefined;

/** Start the playground and wait for its first frame. */
const start = async (options: Parameters<typeof startPlayground>[1] = {}): Promise<Playground> => {
	playground = startPlayground(root, { diagnosticsIntervalMs: 50, ...options });
	await playground.settled();

	return playground;
};

const $ = <T extends Element = HTMLElement>(selector: string): T => {
	const element = root.querySelector<T>(selector);

	if (element === null) {
		throw new Error(`No element matches ${selector}.`);
	}

	return element;
};

/** Set a control's value as a user would, ending with a change event. */
const change = async (selector: string, value: string): Promise<void> => {
	const element = $<HTMLInputElement | HTMLSelectElement>(selector);

	if (element instanceof HTMLSelectElement) {
		await userEvent.selectOptions(element, value);
	} else {
		element.value = value;
		element.dispatchEvent(new Event('input', { bubbles: true }));
		element.dispatchEvent(new Event('change', { bubbles: true }));
	}
	await playground?.settled();
};

const click = async (selector: string): Promise<void> => {
	await userEvent.click($(selector));
	await playground?.settled();
};

const term = (name: string): string => $(`dd[data-term="${name}"]`).textContent;

const problems = (): string => $('.problems').textContent;

beforeEach(() => {
	root = document.createElement('div');
	document.body.append(root);
});

afterEach(() => {
	playground?.dispose();
	playground = undefined;
	root.remove();
});

describe('the live scene', () => {
	it('mounts the first scene in its worker, described for assistive technology', async () => {
		const app = await start();

		await vi.waitFor(() => {
			expect(term('Running on')).toBe('Worker');
		});
		expect(app.handle?.executionPath).toBe('worker');
		expect($('canvas').getAttribute('role')).toBe('img');
		expect($('canvas').getAttribute('aria-label')).toBe('Test card, drawn as ANSI quadrant blocks at 120 columns.');
		expect($('.scene-description').textContent).toContain('sixteen ANSI colors');
		expect($<HTMLElement>('.inspector').hidden).toBe(true);
		await vi.waitFor(() => {
			expect(term('Frame rate')).toMatch(/^\d+ fps$/u);
		});
	});

	it('runs on the main thread when asked, from the start or later', async () => {
		await start({ execution: 'main-thread' });
		await vi.waitFor(() => {
			expect(term('Running on')).toBe('Page (main thread)');
		});
		await change('#execution', 'worker');
		await vi.waitFor(() => {
			expect(term('Running on')).toBe('Worker');
		});
	});

	it('pauses and plays', async () => {
		const app = await start();

		await click('.actions button');
		await vi.waitFor(() => {
			expect(app.handle?.state).toBe('paused');
		});
		expect($('.actions button').textContent).toBe('Play');
		expect($('.actions button').getAttribute('aria-pressed')).toBe('true');
		await click('.actions button');
		await vi.waitFor(() => {
			expect(app.handle?.state).toBe('running');
		});
		expect($('.actions button').textContent).toBe('Pause');
	});

	it('shows a still frame under reduced motion, which the inspector reproduces', async () => {
		const app = await start({ diagnosticsIntervalMs: undefined, reducedMotion: true });

		await vi.waitFor(() => {
			expect(app.handle?.state).toBe('still');
		});
		await change('#scene', 'storm-signal');
		expect((await app.inspect(200)).matches).toBe(true);
	});

	it('reports a scene that cannot start, and refuses to inspect it', async () => {
		const app = await start({ createWorker: () => new Worker('/no-such-worker.js', { type: 'module' }), execution: 'worker' });

		await vi.waitFor(() => {
			expect(problems()).not.toBe('');
		});
		// A few diagnostics refreshes run against the failed scene, whose commands are refused.
		await new Promise((resolve) => {
			setTimeout(resolve, 200);
		});
		expect(root.querySelector('dd[data-term="State"]')).toBeNull();
		await expect(app.inspect(0)).rejects.toThrow('The scene could not be inspected.');
		await click('.actions button + button');
	});
});

describe('switching presentations', () => {
	it('draws one scene all seven ways, each frame matching the worker’s', async () => {
		const app = await start();
		const hashes = new Set<string>();

		await app.inspect(60);
		for (const presentation of GLYPHZ_PRESENTATIONS) {
			await change('#presentation', presentation);
			const inspection = app.inspection;

			expect(inspection?.matches).toBe(true);
			expect(inspection?.tick).toBe(60);
			hashes.add(inspection?.frame.hash ?? '');
			expect($('canvas').getAttribute('aria-label')).toContain(PRESENTATION_LABELS[presentation]);
			expect([...$<HTMLSelectElement>('#mapping').options].map((option) => option.value)).toEqual(GLYPHZ_PRESENTATION_MAPPINGS[presentation]);
			expect($<HTMLFieldSetElement>('fieldset[aria-describedby="unfiltered-note"]').disabled).toBe(presentation === 'unfiltered');
			expect($<HTMLElement>('#unfiltered-note').hidden).toBe(presentation !== 'unfiltered');
		}
		expect(hashes.size).toBe(7);
	});

	it('applies presets, mappings, columns, palettes and dithering, and resets', async () => {
		const app = await start();
		const braille = presetById('fine-braille')?.rendering;

		await app.inspect(30);
		await change('#preset', 'fine-braille');
		expect(app.config.rendering).toEqual(braille);
		expect($<HTMLSelectElement>('#preset').value).toBe('fine-braille');
		await change('#mapping', 'contrast');
		expect(app.config.rendering.mapping).toBe('contrast');
		expect($<HTMLSelectElement>('#preset').value).toBe('');
		await change('#columns', '80');
		expect(app.inspection?.frame.cells.columns).toBe(80);
		expect($('output[for="columns"]').textContent).toBe('80');
		await change('#palette', 'amber');
		expect(app.config.rendering.palette).toEqual(['#080300', '#3a1f04', '#7a4508', '#c27410', '#f0a52e', '#ffe9b8']);
		expect($<HTMLSelectElement>('#matching').value).toBe('nearest');
		await change('#matching', 'brightness');
		expect(app.config.rendering.colorMatching).toBe('brightness');
		expect([...(app.inspection?.frame.cells.foregroundColors ?? [])].every((color) => ['#080300', '#3a1f04', '#7a4508', '#c27410', '#f0a52e', '#ffe9b8'].includes(`#${color.toString(16).padStart(6, '0')}`))).toBe(true);
		await change('#matching', 'nearest');
		expect(app.config.rendering.colorMatching).toBe('nearest');
		await change('#palette', 'scene');
		expect(app.config.rendering.palette).toBeUndefined();
		await change('#palette', 'custom');
		expect($<HTMLElement>('#palette-colors').closest<HTMLElement>('.field')?.hidden).toBe(false);
		await change('#palette-colors', '#000000, red');
		expect($('#palette-colors').getAttribute('aria-invalid')).toBe('true');
		expect($('#palette-colors-hint').textContent).toContain('#rrggbb');
		expect(app.config.rendering.palette).toBeUndefined();
		await change('#palette-colors', '#000000, #ff0000, #00ff00');
		expect($('#palette-colors').hasAttribute('aria-invalid')).toBe(false);
		expect(app.config.rendering.palette).toEqual(['#000000', '#ff0000', '#00ff00']);
		expect($<HTMLSelectElement>('#palette').value).toBe('custom');
		expect($<HTMLInputElement>('#palette-colors').value).toBe('#000000, #ff0000, #00ff00');
		await change('#dither-intensity', '0.8');
		expect(app.config.rendering.dithering).toEqual({ algorithm: 'bayer', intensity: 0.8 });
		await click('#dither');
		expect(app.config.rendering.dithering).toEqual({ algorithm: 'none', intensity: 0 });
		expect($<HTMLInputElement>('#dither-intensity').disabled).toBe(true);
		await click('#dither');
		expect(app.config.rendering.dithering?.algorithm).toBe('bayer');
		expect(app.inspection?.matches).toBe(true);
		await click('#reset-rendering');
		expect(app.config.rendering).toEqual({});
		expect($<HTMLSelectElement>('#preset').value).toBe('as-authored');
		await change('#preset', '');
		expect(app.config.rendering).toEqual({});
	});

	it('keeps the presentation when the scene changes', async () => {
		const app = await start();

		await change('#presentation', 'pixel');
		await change('#scene', 'storm-signal');
		expect(app.config).toMatchObject({ rendering: { presentation: 'pixel' }, scene: 'storm-signal' });
		expect($('canvas').getAttribute('aria-label')).toBe('Storm signal, drawn as Pixel art at 160 columns.');
	});
});

describe('shared settings', () => {
	it('recreate the exact frame they were exported from', async () => {
		const app = await start();

		await change('#scene', 'storm-signal');
		await change('#preset', 'halftone-print');
		await change('#input-snow', '0.25');
		await change('#seed', '42');
		const exported = $<HTMLTextAreaElement>('#config-json').value;
		const { frame } = await app.inspect(120);

		expect(exported).toBe(serializeConfig(app.config));
		app.dispose();
		const again = await start({ initialJson: exported });

		expect(again.config).toEqual(app.config);
		expect((await again.inspect(120)).frame.hash).toBe(frame.hash);
	});

	it('report every change, for keeping them in the URL', async () => {
		const seen: string[] = [];

		await start({ onConfigChange: (config) => seen.push(config.rendering.presentation ?? '') });
		await change('#presentation', 'binary');
		expect(seen).toEqual(['binary']);
	});

	it('import through the panel, and refuse incompatible or invalid settings clearly', async () => {
		const app = await start();
		const before = app.config;

		$<HTMLDetailsElement>('.share').open = true;
		await change('#config-import', '{ not json');
		await click('.field:has(#config-import) + button');
		expect(problems()).toBe('Not valid JSON.');
		await change('#config-import', JSON.stringify({ rendering: { mapping: 'dots', palette: ['#000000'], presentation: 'unfiltered' }, scene: 'test-card', seed: 1, version: 1 }));
		await click('.field:has(#config-import) + button');
		expect(problems()).toContain("rendering/mapping: Presentation 'unfiltered' has no mapping 'dots'");
		expect(problems()).toContain("rendering/palette: Presentation 'unfiltered' shows the scene's own colors");
		expect($('.problems').getAttribute('role')).toBe('alert');
		expect(app.config).toBe(before);
		await change('#config-import', JSON.stringify({ rendering: { presentation: 'braille' }, scene: 'night-ridge', seed: 5, version: 1 }));
		await click('.field:has(#config-import) + button');
		expect(problems()).toBe('');
		expect(app.config).toMatchObject({ rendering: { presentation: 'braille' }, scene: 'night-ridge', seed: 5 });
		expect($<HTMLSelectElement>('#scene').value).toBe('night-ridge');
	});

	it('fall back to the defaults, saying why, when the starting settings are unusable', async () => {
		const app = await start({ initialJson: '{"version":1,"scene":"nowhere","seed":1}' });

		expect(problems()).toContain('The shared settings could not be used');
		expect(problems()).toContain('scene: expected one of');
		expect(app.config.scene).toBe('test-card');
	});

	it('copy to the clipboard, or select the text when copying is blocked', async () => {
		await start();
		const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValueOnce();

		$<HTMLDetailsElement>('.share').open = true;
		await click('.field:has(#config-json) + button');
		await vi.waitFor(() => {
			expect($('[role="status"]').textContent).toBe('Settings copied.');
		});
		expect(write).toHaveBeenCalledWith($<HTMLTextAreaElement>('#config-json').value);
		write.mockRejectedValueOnce(new Error('blocked'));
		await click('.field:has(#config-json) + button');
		await vi.waitFor(() => {
			expect($('[role="status"]').textContent).toContain('the settings are selected instead');
		});
	});
});

describe('scene inputs and the seed', () => {
	it('drive the scene from generated controls', async () => {
		const app = await start();

		await change('#scene', 'storm-signal');
		await click('#input-beaconOn');
		expect(app.config.inputs['beaconOn']).toBe(false);
		await change('#input-code', '0.9');
		expect(app.config.inputs['code']).toBe(0.9);
		expect($('output[for="input-code"]').textContent).toBe('0.9');
		await vi.waitFor(() => {
			expect($('[role="status"]').textContent).toBe('code: 0.9.');
		});
	});

	it('handle text inputs, and hide the group for a scene without inputs', async () => {
		const [card] = SCENES;
		const labelled = toScene({
			...card?.manifest,
			id: 'labelled',
			inputs: { caption: { default: 'hello', type: 'string' }, count: { default: 3, type: 'number' } },
			metadata: { license: 'CC0-1.0', title: 'Labelled' },
			rendering: { grid: { columns: 60 }, presentation: 'ansi' },
		});
		const app = await start({ scenes: [labelled, card as NonNullable<typeof card>] });

		expect($<HTMLSelectElement>('#mapping').value).toBe('quadrant');
		expect($<HTMLInputElement>('#dither').checked).toBe(false);
		expect($<HTMLInputElement>('#input-caption').value).toBe('hello');
		expect($<HTMLInputElement>('#input-count').max).toBe('1');
		await change('#input-caption', 'world');
		expect(app.config.inputs['caption']).toBe('world');
		await change('#scene', 'test-card');
		const inputs = [...root.querySelectorAll('fieldset')].find((fieldset) => fieldset.querySelector('legend')?.textContent === 'Scene inputs');

		expect(inputs?.hidden).toBe(true);
	});

	it('take a new seed, and refuse one out of range', async () => {
		const app = await start();

		await change('#seed', '-3');
		expect(app.config.seed).toBe(1982);
		expect($<HTMLInputElement>('#seed').value).toBe('1982');
		expect($('[role="status"]').textContent).toContain('whole number');
		await click('.field:has(#seed) + button');
		expect(app.config.seed).not.toBe(1982);
	});
});

describe('the inspector', () => {
	it('follows the pointer and the arrow keys, and returns to the live scene', async () => {
		const app = await start();

		await click('.actions button + button');
		await vi.waitFor(() => {
			expect(app.inspection).toBeDefined();
		});
		const frame = $('.frame');

		expect(document.activeElement).toBe(frame);
		expect(frame.tabIndex).toBe(0);
		expect($<HTMLButtonElement>('.actions button').disabled).toBe(true);
		expect($('.inspector-status').textContent).toContain('matches the live one');
		await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}{ArrowLeft}{ArrowUp}{ArrowUp}{Enter}');
		expect(term('Cell')).toBe('column 1, row 0');
		expect(term('Glyph')).toMatch(/\(quadrant #\d+\)$/u);
		const rect = $('canvas').getBoundingClientRect();
		const { columns, rows } = app.inspection?.frame.cells ?? { columns: 1, rows: 1 };

		frame.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: rect.left + (rect.width * 10.5) / columns, clientY: rect.top + (rect.height * 3.5) / rows }));
		expect(term('Cell')).toBe('column 10, row 3');
		frame.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: rect.left - 5, clientY: rect.top - 5 }));
		expect(term('Cell')).toBe('column 10, row 3');
		await change('#execution', 'main-thread');
		expect(app.inspection?.matches).toBe(true);
		await click('.actions button + button');
		expect(app.inspection).toBeUndefined();
		expect(frame.hasAttribute('tabindex')).toBe(false);
		await vi.waitFor(() => {
			expect(app.handle?.state).toBe('running');
		});
		frame.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, clientX: rect.left + 5, clientY: rect.top + 5 }));
		frame.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
		await app.stopInspecting();
	});

	it('says so when the page’s frame differs from the live one', async () => {
		const app = await start();
		const { inspectFrame: actual } = await vi.importActual<typeof inspector>('../src/playground/inspector.js');

		vi.mocked(inspectFrame).mockImplementationOnce((request) => ({ ...actual(request), hash: '00000000' }));
		const inspection = await app.inspect(5);

		expect(inspection.matches).toBe(false);
		expect($('.inspector-status').textContent).toContain('differs from the live one (00000000 against');
		expect($('[role="status"]').textContent).toContain("The page's frame differs from the live frame.");
	});

	it('keeps the selected cell inside a smaller grid', async () => {
		const app = await start();

		await app.inspect(10);
		$('.frame').focus();
		for (let step = 0; step < 4; step += 1) {
			await userEvent.keyboard('{End}');
		}
		const { columns } = app.inspection?.frame.cells ?? { columns: 0 };

		for (let step = 0; step < columns + 5; step += 1) {
			$('.frame').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
		}
		expect(term('Cell')).toBe(`column ${String(columns - 1)}, row 0`);
		await change('#columns', '40');
		expect(term('Cell')).toBe('column 39, row 0');
	});
});

describe('accessibility and layout', () => {
	it('labels every control and groups them under legends', async () => {
		await start();
		$<HTMLDetailsElement>('.share').open = true;
		for (const control of root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea')) {
			expect(control.labels?.length ?? 0, control.id).toBeGreaterThan(0);
			expect(control.labels?.[0]?.textContent.trim(), control.id).not.toBe('');
		}
		for (const button of root.querySelectorAll('button')) {
			expect(button.textContent.trim()).not.toBe('');
		}
		for (const fieldset of root.querySelectorAll('fieldset')) {
			expect(fieldset.querySelector(':scope > legend')?.textContent).not.toBe('');
		}
		expect(root.querySelectorAll('h1')).toHaveLength(1);
		expect($('[role="status"]').getAttribute('aria-live')).toBe('polite');
		expect($('.frame').hasAttribute('tabindex')).toBe(false);
	});

	it('adds no heading or main landmark when embedded in a page that has its own', async () => {
		await start({ embedded: true });
		expect(root.querySelectorAll('h1, main')).toHaveLength(0);
		expect(root.classList.contains('glyphz-playground')).toBe(true);
		expect(root.querySelector('canvas')).not.toBeNull();
	});

	it('announces changes politely', async () => {
		await start();
		await change('#presentation', 'braille');
		expect($('[role="status"]').textContent).toBe('Now drawing as Braille dots.');
	});

	it.each([
		[375, 812],
		[1280, 900],
	])('fits a %i px wide screen without sideways scrolling', async (width, height) => {
		await page.viewport(width, height);
		await start();
		const stage = $('.stage').getBoundingClientRect();
		const panel = $('.panel').getBoundingClientRect();

		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
		if (width < 860) {
			expect(panel.top).toBeGreaterThanOrEqual(stage.bottom);
		} else {
			expect(panel.left).toBeGreaterThanOrEqual(stage.right);
		}
		const canvas = $('canvas').getBoundingClientRect();

		expect(canvas.width).toBeGreaterThan(0);
		expect(canvas.right).toBeLessThanOrEqual(width);
		await page.viewport(1280, 900);
	});
});

it('offers every presentation by name', () => {
	expect(Object.keys(PRESENTATION_LABELS).sort()).toEqual([...GLYPHZ_PRESENTATIONS].sort());
});
