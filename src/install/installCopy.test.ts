import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { COPY_ANNOUNCEMENTS, COPY_LABELS, COPY_RESULT_DURATION_MS, enhanceInstallCopy } from './installCopy.js';

const COMMAND = 'pnpm add @glyphz/schema @glyphz/core @glyphz/worker @glyphz/browser';

/** A minimal element: text, attributes, `hidden`, click listeners and child lookup by selector. */
class FakeElement {
	readonly attributes = new Map<string, string>();
	readonly children = new Map<string, FakeElement>();
	hidden = true;
	textContent = '';
	private readonly _listeners: (() => void)[] = [];

	addEventListener(_type: string, listener: () => void): void {
		this._listeners.push(listener);
	}

	click(): void {
		for (const listener of this._listeners) {
			listener();
		}
	}

	querySelector(selector: string): FakeElement | null {
		return this.children.get(selector) ?? null;
	}

	removeAttribute(name: string): void {
		this.attributes.delete(name);
	}

	setAttribute(name: string, value: string): void {
		this.attributes.set(name, value);
	}
}

/** The install block with its four hooks. */
function block(): { button: FakeElement; label: FakeElement; root: FakeElement; status: FakeElement } {
	const root = new FakeElement();
	const button = new FakeElement();
	const label = new FakeElement();
	const source = new FakeElement();
	const status = new FakeElement();

	label.textContent = COPY_LABELS.idle;
	source.textContent = `  ${COMMAND}\n`;
	button.children.set('[data-copy-label]', label);
	root.children.set('[data-copy-button]', button);
	root.children.set('[data-copy-source]', source);
	root.children.set('[data-copy-status]', status);

	return { button, label, root, status };
}

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('enhanceInstallCopy', () => {
	it('leaves the button hidden without the Clipboard API', () => {
		const { button, root } = block();

		enhanceInstallCopy(root as unknown as ParentNode, {});
		expect(button.hidden).toBe(true);
	});

	it('copies the trimmed command, says so, then reads "Copy" again', async () => {
		const { button, label, root, status } = block();
		const writeText = vi.fn(async () => {});

		enhanceInstallCopy(root as unknown as ParentNode, { clipboard: { writeText } });
		expect(button.hidden).toBe(false);
		button.click();
		await vi.waitFor(() => {
			expect(label.textContent).toBe(COPY_LABELS.copied);
		});
		expect(writeText).toHaveBeenCalledWith(COMMAND);
		expect(status.textContent).toBe(COPY_ANNOUNCEMENTS.copied);
		expect(button.attributes.get('data-copy-state')).toBe('copied');
		vi.advanceTimersByTime(COPY_RESULT_DURATION_MS);
		expect([label.textContent, status.textContent, button.attributes.has('data-copy-state')]).toEqual([COPY_LABELS.idle, '', false]);
	});

	it('says when the browser refuses the write', async () => {
		const { button, label, root, status } = block();

		enhanceInstallCopy(root as unknown as ParentNode, { clipboard: { writeText: async () => Promise.reject(new Error('denied')) } });
		button.click();
		await vi.waitFor(() => {
			expect(label.textContent).toBe(COPY_LABELS.failed);
		});
		expect(status.textContent).toBe(COPY_ANNOUNCEMENTS.failed);
	});

	it('reports markup that is missing a hook', () => {
		const { root } = block();

		root.children.delete('[data-copy-status]');
		expect(() => {
			enhanceInstallCopy(root as unknown as ParentNode, { clipboard: { writeText: async () => {} } });
		}).toThrow('[data-copy-status]');
	});
});
