/**
 * Frame rate from the runtime's frame counter, sampled now and then.
 *
 * @packageDocumentation
 */

/** One reading of the frame counter. */
interface Sample {
	readonly frames: number;
	readonly time: number;
}

/** Frames per second over a sliding window of counter readings. */
export class FrameRateMeter {
	private readonly _samples: Sample[] = [];

	/**
	 * @param _windowMs - How far back readings count
	 */
	constructor(private readonly _windowMs = 2000) {}

	/**
	 * The frame rate over the window, once two readings span some time.
	 *
	 * @returns Frames per second, or `undefined`
	 */
	get framesPerSecond(): number | undefined {
		const first = this._samples[0];
		const last = this._samples.at(-1);

		if (first === undefined || last === undefined || last.time <= first.time) {
			return undefined;
		}

		return ((last.frames - first.frames) * 1000) / (last.time - first.time);
	}

	/**
	 * Record a reading. A counter that went backwards (a remounted scene) starts the window again.
	 *
	 * @param time - Milliseconds, from any monotonic clock
	 * @param frames - The runtime's presented-frame count
	 */
	record(time: number, frames: number): void {
		const last = this._samples.at(-1);

		if (last !== undefined && frames < last.frames) {
			this.reset();
		}
		this._samples.push({ frames, time });
		while (this._samples.length > 2 && time - (this._samples[1] as Sample).time >= this._windowMs) {
			this._samples.shift();
		}
	}

	/** Forget every reading. */
	reset(): void {
		this._samples.length = 0;
	}
}
