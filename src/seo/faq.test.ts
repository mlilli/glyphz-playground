import { describe, expect, it } from 'vitest';

import { faqEntries } from './faq.js';

describe('faqEntries', () => {
	it('reads each question with its answer as plain text', () => {
		const page = '---\ntitle: x\n---\n\nAn introduction.\n\n## What is `it`?\n\nA **tool**: see [the\nguide](/guide/).\n\n```ts\nmount();\n```\n\n## Is it free?\n\nYes.\n';

		expect(faqEntries(page)).toEqual([
			{ answer: 'A tool: see the guide.', question: 'What is it?' },
			{ answer: 'Yes.', question: 'Is it free?' },
		]);
	});

	it('leaves out headings that are not questions, and pages with none', () => {
		expect(faqEntries('## Next\n\n- A link\n')).toEqual([]);
		expect(faqEntries('Text only.')).toEqual([]);
	});
});
