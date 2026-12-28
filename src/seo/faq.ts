/**
 * src/seo/faq.ts
 *
 * Reads the questions and answers out of the FAQ page's own Markdown, so its structured data always says exactly what
 * the page says.
 */

/** One question with its answer as plain text. */
export interface FaqEntry {
	readonly answer: string;
	readonly question: string;
}

/** Markdown as plain text: links keep their text, and code blocks, code marks and emphasis go. */
const plainText = (markdown: string): string =>
	markdown
		.replaceAll(/^```[\s\S]*?^```$/gmu, '')
		.replaceAll(/\[([^\]]*)\]\([^)]*\)/gu, '$1')
		.replaceAll(/\*\*|`/gu, '')
		.replaceAll(/\s+/gu, ' ')
		.trim();

/** Every `## Question?` section of the page. Headings that are not questions are left out. */
export const faqEntries = (markdown: string): FaqEntry[] =>
	markdown
		.split(/^## /mu)
		.slice(1)
		.flatMap((section) => {
			const [heading = '', ...rest] = section.split('\n');
			const question = plainText(heading);

			return question.endsWith('?') ? [{ answer: plainText(rest.join('\n')), question }] : [];
		});
