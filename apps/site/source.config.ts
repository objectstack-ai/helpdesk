import remarkCjkFriendly from 'remark-cjk-friendly';
import { defineConfig, defineDocs } from 'fumadocs-mdx/config';

// Written by scripts/collect.mjs from the manual and the README. Not in git.
const collected = (dir: string) => defineDocs({ dir, docs: { postprocess: { includeProcessedMarkdown: true } } });

export const docs = collected('.collected/docs');
export const zh = collected('.collected/zh');

// Chinese has no spaces, and plain Markdown does not end bold at `。**` before a Chinese character. The app shows these pages with the same rule.
export default defineConfig({ mdxOptions: { remarkPlugins: (given) => [remarkCjkFriendly, ...given] } });
