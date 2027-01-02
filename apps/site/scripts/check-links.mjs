// Every link inside the built site leads to a page, a file and a heading that exist, and no page and no search result shows the ** of Markdown as text.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '../out');
const files = readdirSync(out, { recursive: true }).filter((f) => f.endsWith('.html') && !f.startsWith('_next') && !f.startsWith('404') && !f.startsWith('_not-found'));
const html = (path) => readFileSync(join(out, path), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const wrong = [];
let links = 0;
for (const file of files) {
  const text = html(file).replace(/<(pre|code)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '');
  for (const [around] of text.matchAll(/.{0,15}\*\*.{0,15}/g)) wrong.push(`${file}: ** stands in the text: ${around}`);
  const url = new URL(file.replace(/(index)?\.html$/, ''), 'https://hotservice.ai/');
  for (const [, , raw] of html(file).matchAll(/\s(href|src)="([^"]*)"/g)) {
    const target = new URL(raw.replaceAll('&amp;', '&'), url);
    if (target.origin !== url.origin) continue;
    links += 1;
    const path = decodeURIComponent(target.pathname).slice(1);
    const found = [path, `${path}.html`, join(path, 'index.html')].find((p) => existsSync(join(out, p)) && statSync(join(out, p)).isFile());
    if (!found) wrong.push(`${file}: ${raw} leads nowhere`);
    else if (target.hash && found.endsWith('.html') && !html(found).includes(`id="${decodeURIComponent(target.hash.slice(1))}"`)) wrong.push(`${file}: ${raw}, no such heading`);
  }
}
for (const index of ['api/search', 'api/search-zh'])
  for (const [around] of readFileSync(join(out, index), 'utf8').matchAll(/.{0,15}\*\*.{0,15}/g)) wrong.push(`${index}: ** stands in the text: ${around}`);
if (files.length === 0) wrong.push('out/ holds no page: build the site first');
for (const line of [...new Set(wrong)]) console.error(line);
console.log(`check-links: ${files.length} pages, ${links} links, ${new Set(wrong).size} wrong`);
process.exit(wrong.length ? 1 : 0);
