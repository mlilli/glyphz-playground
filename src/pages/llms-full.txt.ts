/**
 * `/llms-full.txt`: every documentation page's text for language models. See `src/llms/llms.ts`.
 */
import type { APIRoute } from 'astro';

import { getCollection } from 'astro:content';

import { llmsFull } from '../llms/llms.js';
import { SIDEBAR } from '../navigation.js';
import { SITE } from '../seo/seo.js';

export const GET: APIRoute = async () => {
	const pages = (await getCollection('docs')).map((entry) => ({ body: entry.body ?? '', description: entry.data.description, id: entry.id, title: entry.data.title }));

	return new Response(llmsFull(SITE, SIDEBAR, pages), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
