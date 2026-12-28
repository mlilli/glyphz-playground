/**
 * src/install/installCopy.ts
 *
 * The install command's copy button.
 *
 * @remarks
 * The command is plain, selectable text, so it can always be copied by hand. The button is in the HTML too, but
 * `hidden`: {@link enhanceInstallCopy} reveals it only where the Clipboard API exists. Without JavaScript, or without
 * the API, there is no button to fail.
 *
 * Its accessible name is fixed, "Copy install command", so a screen reader never hears the control renamed under it.
 * Its visible label shows the outcome for {@link COPY_RESULT_DURATION_MS}: "Copied", or "Failed" when the browser
 * refuses the write. The outcome is announced through a polite live region, emptied before every attempt so a second
 * copy is announced again.
 *
 * @packageDocumentation
 */

/** How long the button shows an outcome before it reads "Copy" again, in milliseconds. */
export const COPY_RESULT_DURATION_MS = 2000;

/** The button's visible label in each state. */
export const COPY_LABELS = { copied: 'Copied', failed: 'Failed', idle: 'Copy' } as const;

/** What the live region announces for each outcome. */
export const COPY_ANNOUNCEMENTS = {
	copied: 'Install command copied to the clipboard.',
	failed: 'Could not copy the install command. Select the command and copy it instead.',
} as const;

/** The selectors of the install block's four hooks. */
export const INSTALL_COPY_HOOKS = {
	button: '[data-copy-button]',
	label: '[data-copy-label]',
	source: '[data-copy-source]',
	status: '[data-copy-status]',
} as const;

/** What {@link enhanceInstallCopy} needs from `navigator`: the Clipboard API, where there is one. */
export interface ClipboardHost {
	readonly clipboard?: Partial<Pick<Clipboard, 'writeText'>>;
}

/**
 * Find a required element of the install block.
 *
 * @param root - Where to look
 * @param selector - One of {@link INSTALL_COPY_HOOKS}
 * @returns The element
 * @throws When the markup lacks it
 */
function requireElement<ElementType extends Element>(root: ParentNode, selector: string): ElementType {
	const element = root.querySelector<ElementType>(selector);

	if (element === null) {
		throw new Error(`The install block has no ${selector} element.`);
	}

	return element;
}

/**
 * Reveal and wire the install command's copy button, where the browser can copy.
 *
 * @param block - The install block
 * @param host - `navigator`, or a stand-in with the same `clipboard`
 */
export function enhanceInstallCopy(block: ParentNode, host: ClipboardHost): void {
	const { clipboard } = host;

	if (clipboard?.writeText === undefined) {
		return;
	}
	// Bound, because `writeText` called off its object throws "Illegal invocation" in browsers.
	const writeText = clipboard.writeText.bind(clipboard);
	const button = requireElement<HTMLButtonElement>(block, INSTALL_COPY_HOOKS.button);
	const label = requireElement<HTMLElement>(button, INSTALL_COPY_HOOKS.label);
	const status = requireElement<HTMLElement>(block, INSTALL_COPY_HOOKS.status);
	const command = requireElement<HTMLElement>(block, INSTALL_COPY_HOOKS.source).textContent.trim();
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	const showOutcome = (outcome: 'copied' | 'failed'): void => {
		clearTimeout(resetTimer);
		label.textContent = COPY_LABELS[outcome];
		button.setAttribute('data-copy-state', outcome);
		status.textContent = COPY_ANNOUNCEMENTS[outcome];
		resetTimer = setTimeout(() => {
			label.textContent = COPY_LABELS.idle;
			button.removeAttribute('data-copy-state');
			status.textContent = '';
		}, COPY_RESULT_DURATION_MS);
	};

	button.addEventListener('click', () => {
		// Emptied first, so the outcome is a change the live region announces even when it repeats the last one.
		status.textContent = '';
		writeText(command).then(
			() => {
				showOutcome('copied');
			},
			() => {
				showOutcome('failed');
			},
		);
	});
	button.hidden = false;
}
