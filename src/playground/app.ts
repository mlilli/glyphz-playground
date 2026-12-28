/**
 * The playground page: a live scene, the controls that drive it, diagnostics, the cell inspector and
 * the shareable configuration. It uses only the engine's public, packed API.
 *
 * @packageDocumentation
 */

import { type GlyphZDiagnostics, type GlyphZExecutionMode, type GlyphZHandle, type GlyphZLifecycleState, mount } from '@glyphz/browser';
import { GLYPHZ_PRESENTATION_MAPPINGS, GLYPHZ_PRESENTATIONS, type GlyphZDithering, type GlyphZPresentation, validateRenderingOverrides } from '@glyphz/schema';

import {
	defaultConfig,
	MAX_SEED,
	parseConfig,
	type PlaygroundConfig,
	type PlaygroundInputValue,
	presentationOf,
	serializeConfig,
	withRendering,
} from './config.js';
import { createDefinitions } from './definitions.js';
import { FrameRateMeter } from './frameMeter.js';
import { cellAtPoint, describeCell, type InspectedFrame, inspectFrame } from './inspector.js';
import { EXECUTION_LABELS, mappingLabel, PRESENTATION_LABELS } from './labels.js';
import { paletteIdFor, PALETTES, parsePaletteText } from './palettes.js';
import { presetById, PRESETS } from './presets.js';
import { type PlaygroundScene, sceneById, SCENES } from './scenes/catalog.js';

/** How to start the playground. */
export interface PlaygroundOptions {
	/** Builds the scene worker; default the playground's own module worker. */
	readonly createWorker?: () => Worker;
	/** How often diagnostics refresh, in milliseconds. Default 500. */
	readonly diagnosticsIntervalMs?: number;
	/**
	 * Whether the playground sits inside a page that already has its own heading and `main` landmark, as on the
	 * website. Then it adds neither. Default `false`: the playground is the whole page.
	 */
	readonly embedded?: boolean;
	/** Where the scene runs. Default `auto`. */
	readonly execution?: GlyphZExecutionMode;
	/** Configuration to start from, as JSON; invalid JSON is reported and the default is used. */
	readonly initialJson?: string;
	/** Called with the configuration whenever it changes, for example to keep it in the URL. */
	readonly onConfigChange?: (config: PlaygroundConfig) => void;
	/** Forces reduced motion on or off; default the system setting. */
	readonly reducedMotion?: boolean;
	/** The scenes to offer, the default first; default the reference scenes. */
	readonly scenes?: readonly PlaygroundScene[];
}

/** The running playground. */
export interface Playground {
	/** The configuration in effect. */
	readonly config: PlaygroundConfig;
	/** Stops the scene and the diagnostics, and empties the root. */
	dispose(): void;
	/** The live scene's handle, while one is mounted. */
	readonly handle: GlyphZHandle | undefined;
	/**
	 * Hold the scene at a tick, render that moment again on the page, and compare the two frames.
	 *
	 * @param tick - The tick; default the live scene's current tick
	 * @returns What the inspector found
	 */
	inspect(tick?: number): Promise<Inspection>;
	/** The frame the inspector rendered, while inspecting. */
	readonly inspection: Inspection | undefined;
	/** Return to the live scene, carrying on from the inspected tick. */
	stopInspecting(): Promise<void>;
	/** Settles when every change made so far has reached the scene. */
	settled(): Promise<void>;
}

/** What the inspector found. */
export interface Inspection {
	readonly frame: InspectedFrame;
	readonly liveHash: string;
	readonly matches: boolean;
	readonly tick: number;
}

/** Swallow a failure the page has already reported. */
const ignoreFailure = (): undefined => undefined;

const MIN_COLUMNS = 16;
const MAX_COLUMNS = 320;
const NO_DITHERING: GlyphZDithering = Object.freeze({ algorithm: 'none', intensity: 0 });

type PropValue = boolean | number | string | undefined;
type Props = Readonly<Record<string, PropValue>>;

/**
 * Create an element.
 *
 * @param tag - The tag name
 * @param props - Properties and attributes: `class`, `text`, `aria-*`, `data-*` and `for` become attributes
 * @param children - Child nodes
 * @returns The element
 */
function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Node[]): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag);

	for (const [key, value] of Object.entries(props)) {
		if (value === undefined || value === false) {
			continue;
		}
		if (key === 'text') {
			element.textContent = String(value);
		} else if (key === 'class' || key === 'for' || key === 'role' || key.startsWith('aria-') || key.startsWith('data-')) {
			element.setAttribute(key, String(value));
		} else {
			(element as unknown as Record<string, unknown>)[key] = value;
		}
	}
	element.append(...children);

	return element;
}

/**
 * A labelled field: a label, the control, and an optional hint the control describes itself with.
 *
 * @param id - The control's id
 * @param label - The label text
 * @param control - The control
 * @param hint - Optional hint text
 * @returns The field's wrapper
 */
function field(id: string, label: string, control: HTMLElement, hint?: HTMLElement): HTMLDivElement {
	control.id = id;
	if (hint !== undefined) {
		hint.id = `${id}-hint`;
		control.setAttribute('aria-describedby', hint.id);
	}

	return h('div', { class: 'field' }, h('label', { for: id, text: label }), control, ...(hint === undefined ? [] : [hint]));
}

/**
 * Fill a select with options.
 *
 * @param select - The select
 * @param options - Value and label pairs
 * @param value - The value to select
 */
function setOptions(select: HTMLSelectElement, options: readonly (readonly [string, string])[], value: string): void {
	select.replaceChildren(...options.map(([optionValue, label]) => h('option', { text: label, value: optionValue })));
	select.value = value;
}

/**
 * The default worker: the playground's own module, bundled by Vite.
 *
 * @returns The worker
 */
const defaultWorker = (): Worker => new Worker(new URL('./glyphz.worker.ts', import.meta.url), { type: 'module' });

/** The playground, built into a root element. */
class PlaygroundApp implements Playground {
	readonly root: HTMLElement;
	private _config: PlaygroundConfig;
	private _diagnosticsTimer: ReturnType<typeof setInterval> | undefined;
	private readonly _elements;
	private _execution: GlyphZExecutionMode;
	private _handle: GlyphZHandle | undefined;
	private _inspection: Inspection | undefined;
	private readonly _meter = new FrameRateMeter();
	private _pending: Promise<void> = Promise.resolve();
	private readonly _scenes: readonly PlaygroundScene[];
	private _selected = { column: 0, row: 0 };

	constructor(
		root: HTMLElement,
		private readonly _options: PlaygroundOptions,
	) {
		this.root = root;
		this.root.classList.add('glyphz-playground');
		this._execution = _options.execution ?? 'auto';
		this._scenes = _options.scenes ?? SCENES;
		this._config = defaultConfig(this._scenes[0]);
		this._elements = this._build();
		if (_options.initialJson !== undefined && _options.initialJson !== '') {
			const result = parseConfig(_options.initialJson, this._scenes);

			if (result.ok) {
				this._config = result.config;
			} else {
				this._showProblems(['The shared settings could not be used, so the defaults are shown.', ...result.problems]);
			}
		}
		this._render();
		this._enqueue(async () => this._mount());
		this._diagnosticsTimer = setInterval(() => {
			void this._refreshDiagnostics();
		}, _options.diagnosticsIntervalMs ?? 500);
	}

	get config(): PlaygroundConfig {
		return this._config;
	}

	dispose(): void {
		clearInterval(this._diagnosticsTimer);
		this._diagnosticsTimer = undefined;
		this._handle?.dispose();
		this._handle = undefined;
		this.root.replaceChildren();
	}

	get handle(): GlyphZHandle | undefined {
		return this._handle;
	}

	async inspect(tick?: number): Promise<Inspection> {
		let inspection: Inspection | undefined;

		this._enqueue(async () => {
			const at = tick ?? (await (this._handle as GlyphZHandle).getDiagnostics()).tick;

			await this._inspect(at);
			inspection = this._inspection;
		});
		await this.settled();
		if (inspection === undefined) {
			throw new Error('The scene could not be inspected.');
		}

		return inspection;
	}

	get inspection(): Inspection | undefined {
		return this._inspection;
	}

	async settled(): Promise<void> {
		let pending: Promise<void>;

		do {
			pending = this._pending;
			await pending;
		} while (pending !== this._pending);
	}

	async stopInspecting(): Promise<void> {
		const inspection = this._inspection;

		if (inspection !== undefined) {
			this._inspection = undefined;
			this._renderInspector();
			this._announce('Back to the live scene.');
			this._enqueue(async () => this._mount(inspection.tick));
		}
		await this.settled();
	}

	private get _scene(): PlaygroundScene {
		return sceneById(this._config.scene, this._scenes) as PlaygroundScene;
	}

	/** Announce something to screen readers. */
	private _announce(message: string): void {
		this._elements.status.textContent = message;
	}

	/** Change the configuration from a control: the scene follows, and so does an open inspection. */
	private _apply(next: PlaygroundConfig, message: string): void {
		const previous = this._config;

		this._config = next;
		this._render();
		this._announce(message);
		this._options.onConfigChange?.(next);
		const needsRemount = next.scene !== previous.scene || next.seed !== previous.seed;

		this._enqueue(async () => {
			if (this._inspection !== undefined) {
				await this._inspect(this._inspection.tick);
			} else if (needsRemount) {
				await this._mount();
			} else {
				await this._handle?.setRendering(next.rendering);
				await this._handle?.setInputs(next.inputs);
			}
		});
	}

	private _applyRendering(patch: Parameters<typeof withRendering>[2], message: string): void {
		this._apply(withRendering(this._config, this._scene.manifest, patch), message);
	}

	/** Build the page. */
	private _build() {
		const sceneSelect = h('select');
		const description = h('p', { class: 'scene-description' });
		const frame = h('div', { 'aria-describedby': 'inspector-hint', class: 'frame', 'data-mode': 'live' });
		const highlight = h('div', { 'aria-hidden': 'true', class: 'cell-highlight', hidden: true });
		const pause = h('button', { text: 'Pause', type: 'button' });
		const inspect = h('button', { text: 'Inspect frame', type: 'button' });
		const diagnostics = h('dl', { class: 'diagnostics' });
		const presetSelect = h('select');
		const presentationSelect = h('select');
		const mappingSelect = h('select');
		const columns = h('input', { max: MAX_COLUMNS, min: MIN_COLUMNS, step: 2, type: 'range' });
		const columnsOutput = h('output', { for: 'columns' });
		const paletteSelect = h('select');
		const paletteText = h('input', { autocomplete: 'off', spellcheck: false, type: 'text' });
		const paletteHint = h('p', { class: 'hint', text: 'Colors as #rrggbb, separated by commas.' });
		const paletteField = field('palette-colors', 'Custom colors', paletteText, paletteHint);
		const matchingSelect = h('select');
		const matchingHint = h('p', { class: 'hint', text: 'By brightness maps every tone onto the palette from dark to light, so a one-hue palette turns the scene monochrome.' });
		const dither = h('input', { type: 'checkbox' });
		const intensity = h('input', { max: 1, min: 0, step: 0.05, type: 'range' });
		const intensityOutput = h('output', { for: 'dither-intensity' });
		const unfilteredNote = h('p', { class: 'hint', hidden: true, id: 'unfiltered-note', text: "Unfiltered keeps the scene's own colors, so palette and dithering don't apply." });
		const colorFieldset = h('fieldset', { 'aria-describedby': 'unfiltered-note' });
		const inputsFieldset = h('fieldset');
		const seed = h('input', { inputMode: 'numeric', max: MAX_SEED, min: 0, step: 1, type: 'number' });
		const newSeed = h('button', { text: 'New seed', type: 'button' });
		const execution = h('select');
		const json = h('textarea', { readOnly: true, rows: 12, spellcheck: false });
		const copy = h('button', { text: 'Copy', type: 'button' });
		const importText = h('textarea', { placeholder: 'Paste settings JSON here', rows: 6, spellcheck: false });
		const importButton = h('button', { text: 'Apply settings', type: 'button' });
		const problems = h('div', { class: 'problems', role: 'alert' });
		const status = h('p', { 'aria-live': 'polite', class: 'visually-hidden', role: 'status' });
		const inspector = h('section', { 'aria-labelledby': 'inspector-title', class: 'inspector', hidden: true });
		const inspectorStatus = h('p', { class: 'inspector-status' });
		const cellReport = h('dl', { class: 'cell-report' });

		setOptions(
			sceneSelect,
			this._scenes.map((scene) => [scene.id, scene.title]),
			this._config.scene,
		);
		setOptions(presetSelect, [['', 'Custom settings'], ...PRESETS.map((preset) => [preset.id, preset.label] as const)], '');
		setOptions(
			presentationSelect,
			GLYPHZ_PRESENTATIONS.map((presentation) => [presentation, PRESENTATION_LABELS[presentation]]),
			'ansi',
		);
		setOptions(execution, Object.entries(EXECUTION_LABELS), this._execution);
		dither.id = 'dither';
		intensity.id = 'dither-intensity';

		colorFieldset.append(
			h('legend', { text: 'Color' }),
			unfilteredNote,
			field('palette', 'Palette', paletteSelect),
			paletteField,
			field('matching', 'Color matching', matchingSelect, matchingHint),
			h('div', { class: 'field checkbox' }, dither, h('label', { for: 'dither', text: 'Ordered (Bayer) dithering' })),
			h('div', { class: 'field' }, h('label', { for: 'dither-intensity', text: 'Dithering strength' }), intensity, intensityOutput),
		);

		const isEmbedded = this._options.embedded === true;

		this.root.replaceChildren(
			...(isEmbedded
				? []
				: [h('header', { class: 'masthead' }, h('h1', { text: 'GlyphZ Playground' }), h('p', { class: 'tagline', text: 'One scene, seven ways to draw it.' }))]),
			h(
				isEmbedded ? 'div' : 'main',
				{ class: 'layout' },
				h(
					'section',
					{ 'aria-labelledby': 'stage-title', class: 'stage' },
					h('h2', { class: 'visually-hidden', id: 'stage-title', text: 'Scene' }),
					field('scene', 'Scene', sceneSelect),
					description,
					frame,
					h('div', { class: 'actions' }, pause, inspect),
					inspector,
					h('h3', { text: 'Diagnostics' }),
					diagnostics,
				),
				h(
					'section',
					{ 'aria-labelledby': 'controls-title', class: 'panel' },
					h('h2', { id: 'controls-title', text: 'Settings' }),
					field('preset', 'Preset', presetSelect),
					h(
						'fieldset',
						{},
						h('legend', { text: 'Presentation' }),
						field('presentation', 'Mode', presentationSelect),
						field('mapping', 'Mapping', mappingSelect),
						h('div', { class: 'field' }, h('label', { for: 'columns', text: 'Columns' }), columns, columnsOutput),
						h('button', { class: 'quiet', id: 'reset-rendering', text: 'Reset to the scene', type: 'button' }),
					),
					colorFieldset,
					inputsFieldset,
					h('fieldset', {}, h('legend', { text: 'Run' }), field('seed', 'Seed', seed), newSeed, field('execution', 'Run on', execution)),
					h(
						'details',
						{ class: 'share' },
						h('summary', { text: 'Share and import settings' }),
						field('config-json', 'Current settings (JSON)', json),
						copy,
						field('config-import', 'Import settings', importText),
						importButton,
					),
					problems,
				),
			),
			status,
		);
		columns.id = 'columns';
		inspector.append(
			h('h3', { id: 'inspector-title', text: 'Inspector' }),
			inspectorStatus,
			h('p', { class: 'hint', id: 'inspector-hint', text: 'Point at a cell, or focus the scene and use the arrow keys.' }),
			cellReport,
		);
		frame.append(highlight);

		sceneSelect.addEventListener('change', () => {
			const scene = sceneById(sceneSelect.value, this._scenes) as PlaygroundScene;

			this._apply(withRendering(defaultConfig(scene, this._config.seed), scene.manifest, this._config.rendering), `Showing ${scene.title}.`);
		});
		presetSelect.addEventListener('change', () => {
			const preset = presetById(presetSelect.value);

			if (preset !== undefined) {
				this._apply({ ...this._config, rendering: preset.rendering }, `Applied the ${preset.label} preset.`);
			}
		});
		presentationSelect.addEventListener('change', () => {
			const presentation = presentationSelect.value as GlyphZPresentation;

			this._applyRendering({ mapping: undefined, presentation }, `Now drawing as ${PRESENTATION_LABELS[presentation]}.`);
		});
		mappingSelect.addEventListener('change', () => {
			this._applyRendering({ mapping: mappingSelect.value, presentation: presentationOf(this._config, this._scene.manifest) }, `Mapping: ${mappingLabel(mappingSelect.value)}.`);
		});
		columns.addEventListener('change', () => {
			this._applyRendering({ columns: Number(columns.value) }, `${columns.value} columns.`);
		});
		columns.addEventListener('input', () => {
			columnsOutput.textContent = columns.value;
		});
		paletteSelect.addEventListener('change', () => {
			const palette = PALETTES.find((entry) => entry.id === paletteSelect.value);

			if (paletteSelect.value === 'custom') {
				paletteField.hidden = false;
				paletteText.focus();
			} else {
				this._applyRendering({ palette: palette?.colors }, `Palette: ${palette?.label ?? "the scene's own"}.`);
			}
		});
		paletteText.addEventListener('change', () => {
			const palette = parsePaletteText(paletteText.value);
			const issues = validateRenderingOverrides({ palette });

			if (issues.length > 0) {
				paletteText.setAttribute('aria-invalid', 'true');
				paletteHint.textContent = issues.map((issue) => issue.message).join(' ');

				return;
			}
			paletteText.removeAttribute('aria-invalid');
			paletteHint.textContent = 'Colors as #rrggbb, separated by commas.';
			this._applyRendering({ palette }, `Custom palette of ${String(palette.length)} colors.`);
		});
		matchingSelect.addEventListener('change', () => {
			const isBrightness = matchingSelect.value === 'brightness';

			this._applyRendering({ colorMatching: isBrightness ? 'brightness' : 'nearest' }, isBrightness ? 'Colors matched by brightness.' : 'Colors matched to the nearest.');
		});
		const applyDithering = (): void => {
			this._applyRendering({ dithering: dither.checked ? { algorithm: 'bayer', intensity: Number(intensity.value) } : NO_DITHERING }, dither.checked ? `Dithering at ${intensity.value}.` : 'Dithering off.');
		};

		dither.addEventListener('change', applyDithering);
		intensity.addEventListener('change', applyDithering);
		intensity.addEventListener('input', () => {
			intensityOutput.textContent = intensity.value;
		});
		this.root.querySelector('#reset-rendering')?.addEventListener('click', () => {
			this._apply({ ...this._config, rendering: {} }, 'Back to the scene as authored.');
		});
		seed.addEventListener('change', () => {
			const value = Number(seed.value);

			if (Number.isInteger(value) && value >= 0 && value <= MAX_SEED) {
				this._apply({ ...this._config, seed: value }, `Seed ${seed.value}.`);
			} else {
				seed.value = String(this._config.seed);
				this._announce(`The seed must be a whole number from 0 to ${String(MAX_SEED)}.`);
			}
		});
		newSeed.addEventListener('click', () => {
			const value = crypto.getRandomValues(new Uint32Array(1))[0] as number;

			this._apply({ ...this._config, seed: value }, `New seed ${String(value)}.`);
		});
		execution.addEventListener('change', () => {
			this._execution = execution.value as GlyphZExecutionMode;
			this._announce(`Running on: ${EXECUTION_LABELS[this._execution]}.`);
			this._enqueue(async () => (this._inspection === undefined ? this._mount() : this._inspect(this._inspection.tick)));
		});
		copy.addEventListener('click', () => {
			void navigator.clipboard.writeText(json.value).then(
				() => {
					this._announce('Settings copied.');
				},
				() => {
					json.select();
					this._announce('Copying was blocked; the settings are selected instead.');
				},
			);
		});
		importButton.addEventListener('click', () => {
			const result = parseConfig(importText.value, this._scenes);

			if (!result.ok) {
				this._showProblems(result.problems);

				return;
			}
			this._showProblems([]);
			this._apply(result.config, 'Imported the settings.');
		});
		pause.addEventListener('click', () => {
			if (this._handle?.state === 'paused') {
				this._handle.resume();
			} else {
				this._handle?.pause();
			}
		});
		inspect.addEventListener('click', () => {
			if (this._inspection === undefined) {
				void this.inspect().then(() => {
					frame.focus();
				}, ignoreFailure);
			} else {
				void this.stopInspecting();
			}
		});
		frame.addEventListener('pointermove', (event) => {
			if (this._inspection === undefined) {
				return;
			}
			const rect = (frame.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
			const cell = cellAtPoint({ height: rect.height, width: rect.width, x: event.clientX - rect.left, y: event.clientY - rect.top }, this._inspection.frame.cells);

			if (cell !== undefined) {
				this._select(cell.column, cell.row);
			}
		});
		frame.addEventListener('keydown', (event) => {
			const moves: Record<string, readonly [number, number]> = { ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1] };
			const move = moves[event.key];

			if (this._inspection === undefined || move === undefined) {
				return;
			}
			event.preventDefault();
			this._select(this._selected.column + move[0], this._selected.row + move[1]);
		});

		return {
			cellReport,
			colorFieldset,
			columns,
			columnsOutput,
			description,
			diagnostics,
			dither,
			frame,
			highlight,
			inputsFieldset,
			inspect,
			inspector,
			inspectorStatus,
			intensity,
			intensityOutput,
			json,
			mappingSelect,
			matchingSelect,
			paletteField,
			paletteSelect,
			paletteText,
			pause,
			presentationSelect,
			presetSelect,
			problems,
			sceneSelect,
			seed,
			status,
			unfilteredNote,
		};
	}

	/** Run scene work in order, reporting failures instead of throwing them. */
	private _enqueue(work: () => Promise<void>): void {
		this._pending = this._pending.then(work).catch((error: unknown) => {
			this._showProblems([(error as Error).message]);
		});
	}

	/** Mount the scene on a manual clock at a tick, render the same moment on the page, and compare. */
	private async _inspect(tick: number): Promise<void> {
		await this._mount(tick, true);
		const handle = this._handle as GlyphZHandle;
		const live = await handle.getDiagnostics();
		const frame = inspectFrame({ columns: live.columns, inputs: this._config.inputs, manifest: this._scene.manifest, reducedMotion: live.state === 'still', rendering: this._config.rendering, seed: this._config.seed, tick: live.tick });

		this._inspection = { frame, liveHash: live.frameHash, matches: frame.hash === live.frameHash, tick: live.tick };
		this._select(this._selected.column, this._selected.row);
		this._renderInspector();
		this._announce(this._inspection.matches ? `Inspecting tick ${String(live.tick)}. The page's frame matches the live frame.` : `Inspecting tick ${String(live.tick)}. The page's frame differs from the live frame.`);
	}

	/**
	 * Mount the scene on a fresh canvas (a transferred canvas cannot be reused), replacing any scene.
	 *
	 * @param initialTick - The tick to start at
	 * @param manual - Hold the clock, for inspection
	 */
	private async _mount(initialTick = 0, manual = false): Promise<void> {
		this._handle?.dispose();
		this._meter.reset();
		const { frame } = this._elements;
		const canvas = h('canvas', { class: 'scene-canvas', role: 'img' });

		frame.querySelector('canvas')?.remove();
		frame.prepend(canvas);
		this._labelCanvas();
		const handle = mount(canvas, {
			...(this._options.reducedMotion === undefined ? {} : { accessibility: { reducedMotion: this._options.reducedMotion } }),
			clock: { initialTick, mode: manual ? 'manual' : 'realtime' },
			definitions: createDefinitions(),
			execution: { createWorker: this._options.createWorker ?? defaultWorker, mode: this._execution },
			inputs: this._config.inputs,
			manifest: this._scene.manifest,
			onError: (error) => {
				this._showProblems([error.message]);
			},
			onStateChange: (state) => {
				this._renderState(state);
			},
			seed: this._config.seed,
		});

		this._handle = handle;
		await handle.ready;
		await handle.setRendering(this._config.rendering);
		await this._refreshDiagnostics();
	}

	/** Read the runtime's diagnostics into the panel. */
	private async _refreshDiagnostics(): Promise<void> {
		const handle = this._handle as GlyphZHandle;

		// Commands wait for the first frame; a failed scene rejects them, which is caught below.
		if (handle.state === 'loading') {
			return;
		}
		const diagnostics: GlyphZDiagnostics | undefined = await handle.getDiagnostics().catch(ignoreFailure);

		if (diagnostics === undefined) {
			return;
		}
		this._renderState(handle.state);
		this._meter.record(performance.now(), diagnostics.presentedFrames);
		const fps = this._meter.framesPerSecond;
		const rows: readonly (readonly [string, string])[] = [
			['Running on', diagnostics.executionPath === 'worker' ? 'Worker' : 'Page (main thread)'],
			['State', diagnostics.state],
			['Frame rate', fps === undefined ? '…' : `${fps.toFixed(0)} fps`],
			['Last frame', `${diagnostics.lastFrameMs.toFixed(1)} ms`],
			['Grid', `${String(diagnostics.columns)} × ${String(diagnostics.rows)}`],
			['Cell size', `${String(diagnostics.cellSize)} px`],
			['Tick', String(diagnostics.tick)],
			['Frames drawn', String(diagnostics.presentedFrames)],
		];

		this._elements.diagnostics.replaceChildren(...rows.flatMap(([term, value]) => [h('dt', { text: term }), h('dd', { 'data-term': term, text: value })]));
	}

	/** Describe the canvas for assistive technology. */
	private _labelCanvas(): void {
		const presentation = presentationOf(this._config, this._scene.manifest);
		const columns = this._config.rendering.columns ?? this._scene.manifest.rendering.grid.columns;

		this._elements.frame.querySelector('canvas')?.setAttribute('aria-label', `${this._scene.title}, drawn as ${PRESENTATION_LABELS[presentation]} at ${String(columns)} columns.`);
	}

	/** Bring every control in line with the configuration. */
	private _render(): void {
		const elements = this._elements;
		const { manifest } = this._scene;
		const { rendering } = this._config;
		const presentation = presentationOf(this._config, manifest);
		const mappings = GLYPHZ_PRESENTATION_MAPPINGS[presentation];
		const mapping = rendering.mapping ?? (presentation === manifest.rendering.presentation ? (manifest.rendering.mapping ?? mappings[0]) : mappings[0]);
		const columns = rendering.columns ?? manifest.rendering.grid.columns;
		const dithering = rendering.dithering ?? manifest.rendering.dithering ?? NO_DITHERING;
		const isUnfiltered = presentation === 'unfiltered';
		const colorMatching = rendering.colorMatching ?? manifest.rendering.colorMatching ?? 'nearest';
		const paletteId = rendering.palette === undefined ? 'scene' : (paletteIdFor(rendering.palette) ?? 'custom');
		const preset = PRESETS.find((entry) => JSON.stringify(entry.rendering) === JSON.stringify(rendering));

		elements.sceneSelect.value = this._config.scene;
		elements.description.textContent = this._scene.description;
		elements.frame.style.aspectRatio = String(manifest.viewport.aspectRatio);
		elements.presetSelect.value = preset?.id ?? '';
		elements.presentationSelect.value = presentation;
		setOptions(
			elements.mappingSelect,
			mappings.map((entry) => [entry, mappingLabel(entry)]),
			mapping,
		);
		elements.mappingSelect.disabled = mappings.length === 1;
		elements.columns.value = String(columns);
		elements.columnsOutput.textContent = String(columns);
		setOptions(elements.paletteSelect, [['scene', "The scene's own"], ...PALETTES.map((palette) => [palette.id, palette.label] as const), ['custom', 'Custom…']], paletteId);
		elements.paletteField.hidden = paletteId !== 'custom';
		if (paletteId === 'custom' && rendering.palette !== undefined) {
			elements.paletteText.value = rendering.palette.join(', ');
		}
		setOptions(
			elements.matchingSelect,
			[
				['nearest', 'Nearest color'],
				['brightness', 'By brightness (monochrome)'],
			],
			colorMatching,
		);
		elements.colorFieldset.disabled = isUnfiltered;
		elements.unfilteredNote.hidden = !isUnfiltered;
		elements.dither.checked = dithering.algorithm !== 'none';
		elements.intensity.value = String(dithering.algorithm === 'none' ? 0.35 : dithering.intensity);
		elements.intensity.disabled = dithering.algorithm === 'none';
		elements.intensityOutput.textContent = elements.intensity.value;
		elements.seed.value = String(this._config.seed);
		elements.json.value = serializeConfig(this._config);
		this._renderInputs();
		this._labelCanvas();
	}

	/** Build a control for every input the scene declares. */
	private _renderInputs(): void {
		const declarations = Object.entries(this._scene.manifest.inputs ?? {});
		const fieldset = this._elements.inputsFieldset;

		fieldset.hidden = declarations.length === 0;
		fieldset.replaceChildren(
			h('legend', { text: 'Scene inputs' }),
			...declarations.map(([name, declaration]) => {
				const id = `input-${name}`;
				const value = this._config.inputs[name] as PlaygroundInputValue;
				const set = (next: PlaygroundInputValue): void => {
					this._apply({ ...this._config, inputs: { ...this._config.inputs, [name]: next } }, `${name}: ${String(next)}.`);
				};

				if (declaration.type === 'boolean') {
					const checkbox = h('input', { checked: value === true, id, type: 'checkbox' });

					checkbox.addEventListener('change', () => {
						set(checkbox.checked);
					});

					return h('div', { class: 'field checkbox' }, checkbox, h('label', { for: id, text: name }));
				}
				if (declaration.type === 'number') {
					const minimum = declaration.minimum ?? 0;
					const maximum = declaration.maximum ?? 1;
					const range = h('input', { id, max: maximum, min: minimum, step: (maximum - minimum) / 100, type: 'range', value: String(value) });
					const output = h('output', { for: id, text: String(value) });

					range.addEventListener('input', () => {
						output.textContent = range.value;
					});
					range.addEventListener('change', () => {
						set(Number(range.value));
					});

					return h('div', { class: 'field' }, h('label', { for: id, text: name }), range, output);
				}
				const text = h('input', { id, type: 'text', value: String(value) });

				text.addEventListener('change', () => {
					set(text.value);
				});

				return h('div', { class: 'field' }, h('label', { for: id, text: name }), text);
			}),
		);
	}

	/** Show the inspector, or hide it. */
	private _renderInspector(): void {
		const elements = this._elements;
		const inspection = this._inspection;

		elements.inspector.hidden = inspection === undefined;
		elements.highlight.hidden = inspection === undefined;
		elements.frame.dataset['mode'] = inspection === undefined ? 'live' : 'inspecting';
		elements.inspect.textContent = inspection === undefined ? 'Inspect frame' : 'Back to live';
		elements.pause.disabled = inspection !== undefined;
		if (inspection === undefined) {
			elements.frame.removeAttribute('tabindex');

			return;
		}
		elements.frame.tabIndex = 0;
		elements.inspectorStatus.textContent = inspection.matches
			? `Tick ${String(inspection.tick)}. Rendered again on the page, the frame matches the live one (hash ${inspection.frame.hash}).`
			: `Tick ${String(inspection.tick)}. Rendered again on the page, the frame differs from the live one (${inspection.frame.hash} against ${inspection.liveHash}).`;
		this._renderCell();
	}

	/** Describe the selected cell and move the highlight onto it. */
	private _renderCell(): void {
		const inspection = this._inspection as Inspection;
		const { cells } = inspection.frame;
		const report = describeCell(cells, this._selected.column, this._selected.row);
		const rows: readonly (readonly [string, string])[] = [
			['Cell', `column ${String(report.column)}, row ${String(report.row)}`],
			['Glyph', `${report.character} (${report.glyphSet} #${String(report.glyph)})`],
			['Foreground', report.foreground],
			['Background', report.background],
		];
		const style = this._elements.highlight.style;

		this._elements.cellReport.replaceChildren(...rows.flatMap(([term, value]) => [h('dt', { text: term }), h('dd', { 'data-term': term, text: value })]));
		style.left = `${String((report.column / cells.columns) * 100)}%`;
		style.top = `${String((report.row / cells.rows) * 100)}%`;
		style.width = `${String(100 / cells.columns)}%`;
		style.height = `${String(100 / cells.rows)}%`;
	}

	/** Reflect the lifecycle state on the pause button. */
	private _renderState(state: GlyphZLifecycleState): void {
		const { pause } = this._elements;

		pause.textContent = state === 'paused' ? 'Play' : 'Pause';
		pause.setAttribute('aria-pressed', String(state === 'paused'));
	}

	/** Select a cell, clamped to the grid. */
	private _select(column: number, row: number): void {
		const { cells } = (this._inspection as Inspection).frame;

		this._selected = { column: Math.max(0, Math.min(cells.columns - 1, column)), row: Math.max(0, Math.min(cells.rows - 1, row)) };
		this._renderCell();
	}

	/** List problems in the alert region, or clear it. */
	private _showProblems(problems: readonly string[]): void {
		this._elements.problems.replaceChildren(...(problems.length === 0 ? [] : [h('ul', {}, ...problems.map((problem) => h('li', { text: problem })))]));
	}
}

/**
 * Start the playground in a root element.
 *
 * @param root - The element to build into; its contents are replaced
 * @param options - Options
 * @returns The running playground
 */
export function startPlayground(root: HTMLElement, options: PlaygroundOptions = {}): Playground {
	return new PlaygroundApp(root, options);
}

