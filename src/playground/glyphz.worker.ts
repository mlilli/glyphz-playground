/**
 * The playground's scene worker: same-origin, so it needs no `blob:` worker source.
 *
 * @packageDocumentation
 */

import { serveGlyphZWorker } from '@glyphz/worker';

import { createDefinitions } from './definitions.js';

serveGlyphZWorker(self, createDefinitions());
