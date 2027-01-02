import { beta, version } from '@/.collected/version.json';
import { site } from '@/lib/site';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

export function GET() {
  const pages = source.getPages().map((page) => `- [${page.data.title}](${site.url}${page.url}): ${page.data.description}`);
  return new Response([`# ${site.name}`, '', `> ${site.description}`, '', `This describes version ${version}${beta ? ', a preview' : ''}. What it does not do yet: ${site.url}/docs/what`, '', `Everything in one file: ${site.url}/llms-full.txt`, '', ...pages, ''].join('\n'));
}
