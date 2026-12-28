/**
 * eslint.config.js
 * Location: repository root
 *
 * The engine's own style rules (`base`) for everything, and its browser tier for the app, which runs
 * on the page.
 */
import { includeIgnoreFile } from '@eslint/config-helpers';
import { base, browser } from '@glyphz/eslint/config';
import { fileURLToPath } from 'node:url';

const gitignorePath = fileURLToPath(new URL('./.gitignore', import.meta.url));

export default [includeIgnoreFile(gitignorePath), ...base, ...browser.map((entry) => ({ ...entry, files: ['src/**/*.ts', 'tests/**/*.ts'] }))];
