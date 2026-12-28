/**
 * The phosphors the home page hero can be drawn in: one-hue ramps from black to the phosphor's brightest glow. The
 * hero matches colors by brightness, so any of them turns the full-color painting monochrome.
 *
 * @packageDocumentation
 */

/** A phosphor the switch offers. */
export interface HeroPhosphor {
	readonly id: string;
	readonly colors: readonly string[];
	readonly label: string;
}

/** The phosphors, in switch order; the first is the default. */
export const PHOSPHORS: readonly HeroPhosphor[] = Object.freeze([
	{ colors: ['#080300', '#3a1f04', '#7a4508', '#c27410', '#f0a52e', '#ffe9b8'], id: 'amber', label: 'Amber' },
	{ colors: ['#010603', '#0b3317', '#16682b', '#1f9a3a', '#5fd46a', '#d8ffcf'], id: 'green', label: 'Green' },
	{ colors: ['#02080c', '#083040', '#12607c', '#2a9fc4', '#6fd3ee', '#e6fbff'], id: 'cyan', label: 'Cyan' },
]);

/**
 * A phosphor by id, falling back to the default for anything unknown (an old or edited stored value).
 *
 * @param id - The id, for example from storage
 * @returns The phosphor
 */
export function phosphorById(id: string | null | undefined): HeroPhosphor {
	return PHOSPHORS.find((phosphor) => phosphor.id === id) ?? (PHOSPHORS[0] as HeroPhosphor);
}
