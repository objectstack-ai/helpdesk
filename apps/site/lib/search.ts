import { createFromSource } from 'fumadocs-core/search/server';
import type { source } from '@/lib/source';

/** The file the search of one language loads. Fumadocs puts the text in as Markdown, and the results would show the ** of bold Chinese words. */
export const searchFile = (pages: typeof source) =>
  createFromSource(pages, {
    buildIndex: ({ url, data: { title, description, structuredData } }) => ({
      id: url,
      url,
      title,
      description,
      structuredData: { ...structuredData, contents: structuredData.contents.map((part) => ({ ...part, content: part.content.replaceAll('**', '') })) },
    }),
  }).staticGET;
