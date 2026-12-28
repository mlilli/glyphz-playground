/**
 * What the playground runs scenes with, on the page and in its worker: every built-in behavior, the home
 * page's own small lights, and all seven rendering strategies, so one scene can switch through every presentation.
 *
 * @packageDocumentation
 */

import type { GlyphZWorkerDefinitions } from '@glyphz/browser';

import { GlyphZBehaviorRegistry } from '@glyphz/core';
import { GLYPHZ_BUILT_IN_BEHAVIORS } from '@glyphz/core/behaviors';
import { GLYPHZ_ANSI_STRATEGY } from '@glyphz/core/renderers/ansi';
import { GLYPHZ_ASCII_STRATEGY } from '@glyphz/core/renderers/ascii';
import { GLYPHZ_BINARY_STRATEGY } from '@glyphz/core/renderers/binary';
import { GLYPHZ_BRAILLE_STRATEGY } from '@glyphz/core/renderers/braille';
import { GLYPHZ_CUSTOM_STRATEGY } from '@glyphz/core/renderers/custom';
import { GLYPHZ_PIXEL_STRATEGY } from '@glyphz/core/renderers/pixel';
import { GLYPHZ_UNFILTERED_STRATEGY } from '@glyphz/core/renderers/unfiltered';

import { GLYPHZ_SITE_LIGHTS } from '../hero/lights.js';

/** The seven strategies, in the order the presentation menu lists them. */
export const STRATEGIES = Object.freeze([
	GLYPHZ_ANSI_STRATEGY,
	GLYPHZ_ASCII_STRATEGY,
	GLYPHZ_BINARY_STRATEGY,
	GLYPHZ_BRAILLE_STRATEGY,
	GLYPHZ_PIXEL_STRATEGY,
	GLYPHZ_CUSTOM_STRATEGY,
	GLYPHZ_UNFILTERED_STRATEGY,
]);

/**
 * Fresh definitions: a registry of the built-in behaviors and the home page's lights, and the seven strategies.
 *
 * @returns The definitions, for `mount()`, `serveGlyphZWorker()` or a `GlyphZScene`
 */
export function createDefinitions(): Required<GlyphZWorkerDefinitions> {
	return { behaviors: new GlyphZBehaviorRegistry([...GLYPHZ_BUILT_IN_BEHAVIORS, ...GLYPHZ_SITE_LIGHTS]), strategies: STRATEGIES };
}
