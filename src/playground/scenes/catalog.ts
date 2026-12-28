/**
 * The reference scenes: original CC0-1.0 test data that uses only built-in behaviors and no artwork.
 *
 * @packageDocumentation
 */

import { type GlyphZSceneManifest, parseManifest } from '@glyphz/schema';

import nightRidge from './night-ridge.json';
import stormSignal from './storm-signal.json';
import testCard from './test-card.json';

/** A scene the playground offers. */
export interface PlaygroundScene {
	readonly id: string;
	readonly description: string;
	readonly manifest: GlyphZSceneManifest;
	readonly title: string;
}

/**
 * Validate a manifest and describe it as a playground scene.
 *
 * @param document - The manifest JSON
 * @returns The scene
 * @throws GlyphZManifestError for an invalid manifest
 */
export function toScene(document: unknown): PlaygroundScene {
	const manifest = parseManifest(document);

	return Object.freeze({
		description: manifest.metadata.description ?? '',
		id: manifest.id,
		manifest,
		title: manifest.metadata.title,
	});
}

/** Every scene, the default first. */
export const SCENES: readonly PlaygroundScene[] = Object.freeze([testCard, stormSignal, nightRidge].map(toScene));

/**
 * Look a scene up by id.
 *
 * @param id - The scene id
 * @param scenes - The scenes to look in
 * @returns The scene, or `undefined` for an unknown id
 */
export function sceneById(id: string, scenes: readonly PlaygroundScene[] = SCENES): PlaygroundScene | undefined {
	return scenes.find((scene) => scene.id === id);
}
