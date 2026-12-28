/**
 * The home page hero: the lighthouse scene drawn live behind the title, with a switch for the phosphor it glows in.
 * The choice is kept in local storage. Without JavaScript, or if the scene fails, the pre-rendered still stays.
 *
 * @packageDocumentation
 */

import { mount } from '@glyphz/browser';

import { createDefinitions } from '../playground/definitions.js';
import manifest from './lighthouse.json';
import { phosphorById, PHOSPHORS } from './phosphors.js';

const STORAGE_KEY = 'glyphz-phosphor';

/**
 * Read the stored phosphor, tolerating storage that is blocked.
 *
 * @returns The stored id, or `null`
 */
function storedPhosphor(): string | null {
	try {
		return localStorage.getItem(STORAGE_KEY);
	} catch {
		return null;
	}
}

/**
 * Remember the phosphor, tolerating storage that is blocked.
 *
 * @param id - The phosphor id
 */
function storePhosphor(id: string): void {
	try {
		localStorage.setItem(STORAGE_KEY, id);
	} catch {
		// Private browsing or blocked storage: the choice lasts for this page only.
	}
}

/**
 * Start the scene in the hero and wire up its phosphor switch.
 *
 * @param root - The hero element
 * @param canvas - Its canvas
 */
function start(root: HTMLElement, canvas: HTMLCanvasElement): void {
	const buttons = [...root.querySelectorAll<HTMLButtonElement>('[data-phosphor]')];
	let phosphor = phosphorById(storedPhosphor());

	const press = (): void => {
		for (const button of buttons) {
			button.setAttribute('aria-pressed', String(button.dataset['phosphor'] === phosphor.id));
		}
		root.dataset['glyphzPhosphor'] = phosphor.id;
	};

	press();

	const handle = mount(canvas, {
		definitions: createDefinitions(),
		execution: { createWorker: () => new Worker(new URL('../playground/glyphz.worker.ts', import.meta.url), { type: 'module' }) },
		manifest,
		onError: () => {
			root.dataset['state'] = 'failed';
		},
		onStateChange: (state) => {
			root.dataset['state'] = state;
		},
		seed: 1914,
	});

	const apply = async (): Promise<void> => {
		await handle.setRendering(phosphor === PHOSPHORS[0] ? {} : { palette: phosphor.colors });
	};

	void handle.ready.then(apply).catch(() => {
		root.dataset['state'] = 'failed';
	});

	for (const button of buttons) {
		button.addEventListener('click', () => {
			phosphor = phosphorById(button.dataset['phosphor']);
			storePhosphor(phosphor.id);
			press();
			void apply().catch(() => undefined);
		});
	}
}

const heroRoot = document.querySelector<HTMLElement>('[data-glyphz-hero]');
const heroCanvas = heroRoot?.querySelector<HTMLCanvasElement>('canvas');

if (heroRoot !== null && heroCanvas !== null && heroCanvas !== undefined) {
	start(heroRoot, heroCanvas);
}
