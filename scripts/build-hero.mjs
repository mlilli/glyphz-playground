/**
 * Build the home page hero's images from the artwork in art/lighthouse/: `pnpm build:hero`. Run it after changing the
 * artwork, src/hero/lighthouse.json or src/hero/lights.ts, or moving to an engine that draws differently, and commit
 * the results.
 *
 * Browsers keep these files for a day, so when the artwork changes, give the painting and the still a new number here,
 * in the manifest and in Hero.astro. Otherwise a returning visitor gets the old picture in the new scene.
 *
 * public/hero/
 *   painting-2.jpg       the painting with its lights turned down, and the boat moved right without its lamp and reflection
 *   lantern.png          the lantern's own pixels, over transparency: the light the scene brightens and dims
 *   windows.png          the same for the cottage windows
 *   still-2.png the frame shown without JavaScript, and until the scene starts
 */
import { GlyphZBehaviorRegistry, GlyphZScene } from '@glyphz/core';
import { GLYPHZ_BUILT_IN_BEHAVIORS } from '@glyphz/core/behaviors';
import { GLYPHZ_ANSI_STRATEGY } from '@glyphz/core/renderers/ansi';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { GLYPHZ_SITE_LIGHTS } from '../src/hero/lights.ts';

const WIDTH = 1920;
const HEIGHT = 800;
/** How bright the lantern and windows stay in the painting itself, under the light layers. */
const TURNED_DOWN = 0.55;
/** How far around the boat's lamp and reflection to repaint, in pixels: the paint's soft edge. */
const MARGIN = 3;
/** The boat's hull in the painting, and how far right to move it: out from behind the title and buttons, into open water. */
const HULL = { bottom: 534, left: 684, right: 721, top: 528 };
const BOAT_SHIFT = 168;
/** The tick the still shows: the beam reaches out to the left, across the sky. */
const STILL_TICK = 270;

const root = fileURLToPath(new URL('..', import.meta.url));
const art = (name) => `${root}art/lighthouse/${name}.png`;
const output = (name) => `${root}public/hero/${name}`;

const painting = await sharp(art('painting')).removeAlpha().toColourspace('srgb').raw().toBuffer();
const mask = (name) => sharp(art(name)).toColourspace('b-w').extractChannel(0).raw().toBuffer();
const [lantern, windows, boatLight, boatReflection] = await Promise.all(['lantern', 'cottage-windows', 'boat-light', 'boat-reflection'].map((name) => mask(name)));

for (const buffer of [lantern, windows, boatLight, boatReflection]) {
	if (buffer.length !== WIDTH * HEIGHT || painting.length !== WIDTH * HEIGHT * 3) {
		throw new Error(`Every image in art/lighthouse/ must be ${WIDTH} × ${HEIGHT}.`);
	}
}

/** The painting's own pixels where a mask is lit, with the mask as their opacity. */
function lightLayer(lit) {
	const pixels = Buffer.alloc(WIDTH * HEIGHT * 4);

	for (let index = 0; index < lit.length; index += 1) {
		if (lit[index] > 0) {
			painting.copy(pixels, index * 4, index * 3, index * 3 + 3);
			pixels[index * 4 + 3] = lit[index];
		}
	}

	return pixels;
}

/** Repaint each masked row from the water or sky just left and right of it. */
function paintOut(pixels, lit) {
	for (let y = 0; y < HEIGHT; y += 1) {
		const row = lit.subarray(y * WIDTH, (y + 1) * WIDTH);
		const first = row.findIndex((value) => value > 0);

		if (first === -1) {
			continue;
		}
		const left = first - MARGIN;
		const right = row.findLastIndex((value) => value > 0) + MARGIN;

		for (let x = left; x <= right; x += 1) {
			for (let channel = 0; channel < 3; channel += 1) {
				const from = pixels[(y * WIDTH + left - 1) * 3 + channel];
				const to = pixels[(y * WIDTH + right + 1) * 3 + channel];

				pixels[(y * WIDTH + x) * 3 + channel] = Math.round(from + ((to - from) * (x - left + 1)) / (right - left + 2));
			}
		}
	}
}

const base = Buffer.from(painting);

for (let index = 0; index < WIDTH * HEIGHT; index += 1) {
	const lit = Math.max(lantern[index], windows[index]) / 255;

	for (let channel = 0; channel < 3 && lit > 0; channel += 1) {
		base[index * 3 + channel] = Math.round(painting[index * 3 + channel] * (1 - lit * (1 - TURNED_DOWN)));
	}
}
paintOut(base, boatLight);
paintOut(base, boatReflection);

// Move the hull, then repaint the water where it was. The scene draws the lamp and reflection at the new place itself.
const hull = Buffer.alloc(WIDTH * HEIGHT);

for (let y = HULL.top; y < HULL.bottom; y += 1) {
	const from = (y * WIDTH + HULL.left) * 3;

	base.copy(base, from + BOAT_SHIFT * 3, from, (y * WIDTH + HULL.right) * 3);
	hull.fill(1, y * WIDTH + HULL.left, y * WIDTH + HULL.right);
}
paintOut(base, hull);

const manifest = JSON.parse(await readFile(`${root}src/hero/lighthouse.json`, 'utf8'));
const { height, width } = manifest.assets.painting;
const resized = (pixels, channels) => sharp(pixels, { raw: { channels, height: HEIGHT, width: WIDTH } }).resize(width, height);

await resized(base, 3).jpeg({ mozjpeg: true, quality: 82 }).toFile(output('painting-2.jpg'));
await resized(lightLayer(lantern), 4).png({ compressionLevel: 9, palette: true }).toFile(output('lantern.png'));
await resized(lightLayer(windows), 4).png({ compressionLevel: 9, palette: true }).toFile(output('windows.png'));

// The still, drawn by the engine as the live hero draws it.
const images = Object.fromEntries(
	await Promise.all(
		Object.entries(manifest.assets).map(async ([id, { src }]) => {
			const { data, info } = await sharp(`${root}public${src}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

			return [id, { data: new Uint8ClampedArray(data), height: info.height, width: info.width }];
		}),
	),
);

delete manifest.rendering.resolutionEvolution;
const scene = new GlyphZScene(manifest, {
	behaviors: new GlyphZBehaviorRegistry([...GLYPHZ_BUILT_IN_BEHAVIORS, ...GLYPHZ_SITE_LIGHTS]),
	images,
	seed: 1914,
	strategies: [GLYPHZ_ANSI_STRATEGY],
});

scene.advance(STILL_TICK);
const frame = scene.render(scene.createCellBuffer(manifest.rendering.grid.columns));
const across = frame.columns * 2;
const down = frame.rows * 2;
const still = Buffer.alloc(across * down * 3);

for (let index = 0; index < across * down; index += 1) {
	const x = index % across;
	const y = Math.floor(index / across);
	const cell = (y >>> 1) * frame.columns + (x >>> 1);
	const isInk = ((frame.glyphIndices[cell] >>> (((y & 1) << 1) | (x & 1))) & 1) === 1;

	still.writeUIntBE(isInk ? frame.foregroundColors[cell] : frame.backgroundColors[cell], index * 3, 3);
}
await sharp(still, { raw: { channels: 3, height: down, width: across } })
	.resize(across * 4, down * 4, { kernel: 'nearest' })
	.png({ compressionLevel: 9, palette: true })
	.toFile(output('still-2.png'));
console.log(`✓ hero images built; the still is ${across * 4} × ${down * 4}`);
