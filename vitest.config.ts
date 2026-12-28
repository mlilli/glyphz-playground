/**
 * Two projects:
 *   - `unit` — the playground's logic (configuration, presets, the inspector, the frame meter) in Node.
 *   - `browser` — the whole app in a real headless Chromium through Playwright: the scene mounts in its
 *     worker, every control drives it, and the page is checked for accessibility and narrow layouts.
 *     Locally it uses the installed Google Chrome; CI installs Playwright's Chromium.
 */
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	test: {
		clearMocks: true,
		coverage: {
			exclude: ['**/*.test.ts', 'src/playground/page.ts', 'src/playground/glyphz.worker.ts'],
			include: ['src/playground/**/*.ts', 'src/hero/lights.ts', 'src/hero/phosphors.ts', 'src/seo/seo.ts', 'src/seo/faq.ts', 'src/llms/llms.ts', 'src/analytics/beacon.ts', 'src/install/installCopy.ts'],
			provider: 'v8',
			reporter: ['text', 'html', 'lcov'],
			reportOnFailure: true,
			reportsDirectory: 'coverage',
			thresholds: { branches: 100, functions: 100, lines: 100, statements: 100 },
		},
		projects: [
			// The unit tests draw whole scenes, which can pass the 5 s default on a busy machine. They check pixels, not speed.
			{ extends: true, test: { environment: 'node', include: ['src/**/*.test.ts'], name: 'unit', testTimeout: 60_000 } },
			{
				extends: true,
				// Pre-bundle the engine, so Vite does not discover it mid-run and reload a test.
				optimizeDeps: { include: ['@glyphz/browser', '@glyphz/core', '@glyphz/core/renderers/ascii', '@glyphz/core/renderers/braille', '@glyphz/schema', '@glyphz/worker'] },
				test: {
					browser: {
						enabled: true,
						headless: true,
						instances: [{ browser: 'chromium' }],
						provider: playwright({ launchOptions: process.env['CI'] === undefined ? { channel: 'chrome' } : {} }),
						viewport: { height: 900, width: 1280 },
					},
					include: ['tests/**/*.test.ts'],
					name: 'browser',
				},
			},
		],
	},
});
