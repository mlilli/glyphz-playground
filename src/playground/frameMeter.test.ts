import { describe, expect, it } from 'vitest';

import { FrameRateMeter } from './frameMeter.js';

describe('FrameRateMeter', () => {
	it('needs two readings over some time', () => {
		const meter = new FrameRateMeter();

		expect(meter.framesPerSecond).toBeUndefined();
		meter.record(0, 0);
		expect(meter.framesPerSecond).toBeUndefined();
		meter.record(0, 5);
		expect(meter.framesPerSecond).toBeUndefined();
		meter.record(500, 30);
		expect(meter.framesPerSecond).toBe(60);
	});

	it('keeps a sliding window', () => {
		const meter = new FrameRateMeter(1000);

		for (let time = 0; time <= 3000; time += 500) {
			meter.record(time, time < 2000 ? time / 50 : 40 + (time - 2000) / 25);
		}
		// Only readings from the last second count: 40 frames a second.
		expect(meter.framesPerSecond).toBe(40);
	});

	it('starts again when the counter goes backwards, and on reset', () => {
		const meter = new FrameRateMeter();

		meter.record(0, 100);
		meter.record(1000, 160);
		meter.record(1500, 3);
		expect(meter.framesPerSecond).toBeUndefined();
		meter.record(2000, 33);
		expect(meter.framesPerSecond).toBe(60);
		meter.reset();
		expect(meter.framesPerSecond).toBeUndefined();
	});
});
