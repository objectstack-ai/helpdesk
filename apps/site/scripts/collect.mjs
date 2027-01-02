// Collects what the documentation shows from the files that own it, so that nothing is written twice:
//
//   src/docs/svc_manual_*.md      the manual inside the app   → /docs/manual/…
//   docs/marketplace/listing.md   what the app does           → /docs/what
//   README.md                     trying, installing          → /docs/try, /docs/install, /docs/change
//   CHANGELOG.md                  what each version brings    → /docs/release-notes
//   content/                      what only the site has, and the Chinese of the README and the changelog
//
// The same pages in Simplified Chinese → /zh-Hans/docs/…. It stops with a message when a page has no Chinese, when the README has changed and its Chinese has not, or when a file no longer has the shape it reads.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..');
const repo = join(site, '../..');
const out = join(site, '.collected');
const github = 'https://github.com/objectstack-ai/helpdesk';
const fail = (message) => {
  console.error(`collect: ${message}`);
  process.exit(1);
};
const read = (path) => (existsSync(join(repo, path)) ? readFileSync(join(repo, path), 'utf8') : fail(`${path} is missing. Every page is there in English and in Chinese`));
const write = (path, text) => {
  mkdirSync(dirname(join(out, path)), { recursive: true });
  writeFileSync(join(out, path), text);
};
const LANGUAGES = [
  { tree: 'docs', docs: '/docs', suffix: '', listing: '' },
  { tree: 'zh', docs: '/zh-Hans/docs', suffix: '.zh-Hans', listing: '.zh-CN' },
];
rmSync(out, { recursive: true, force: true });

const { version } = JSON.parse(read('package.json'));
// Every version before 1.0 is a beta, whether its number says so or not.
write('version.json', JSON.stringify({ version, beta: version.startsWith('0.') || version.includes('-') }));

/** The site leaves raw HTML out without a word, while GitHub and the app show it. So it stops here, unless it stands in code. */
const noHtml = (text, from) => {
  const tag = /<\/?[a-z](?![^\s>]*@)[^>]*>/i.exec(text.replace(/^ *(```+|~~~+)[\s\S]*?^ *\1/gm, '').replace(/(`+)[^`](?:(?!\n\n)[\s\S])*?\1/g, ''));
  if (tag) fail(`${from}: the site does not show ${tag[0]}. Write it in Markdown`);
  return text;
};
/** Links and comments as they work in the repository or in the app → as they work on the site. */
const adapt = (text, from, docs) =>
  // A comment for whoever works on the page goes first: nobody is to read it.
  noHtml(text.replace(/<!--[\s\S]*?-->\n?/g, '').replace(/<(https?:\/\/[^>\s]+)>/g, '[$1]($1)'), from)
    .replace(/(?<!!)\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label, href) => {
      if (/^(https?:|mailto:|#|\/docs|\/zh-Hans\/docs)/.test(href)) return whole;
      const [path, anchor] = href.split('#');
      const file = new URL(path, `file:///${from}`).pathname.slice(1);
      const hash = anchor ? `#${anchor}` : '';
      if (!existsSync(join(repo, file))) fail(`${from}: ${href} leads nowhere`);
      const manual = /^src\/docs\/svc_manual_(\w+)(?:\.zh-Hans)?\.md$/.exec(file);
      return `[${label}](${manual ? `${docs}/manual/${manual[1].replaceAll('_', '-')}` : `${github}/blob/main/${file}`}${hash})`;
    });
const page = (language, path, title, description, body, from) =>
  write(`${language.tree}/${path}.md`, `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\n---\n\n${adapt(body, from, language.docs).trim()}\n`);
const parts = (text, from) => /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text) ?? fail(`${from} has no front matter`);
const key = (head, name, from) => new RegExp(`^${name}: (.+)$`, 'm').exec(head)?.[1] ?? fail(`${from} has no ${name}`);
/** A file with front matter. The site prints the title from there, so the heading goes. */
const whole = (language, path, from) => {
  const [, head, body] = parts(read(from), from);
  page(language, path, key(head, 'title', from), key(head, 'description', from), body.replace(/^\s*# .+\n/, ''), from);
  return head;
};
const areas = (language, folder, title, pages) => write(`${language.tree}/(${folder})/meta.json`, JSON.stringify({ title, root: true, pages }));

/** The text under "## heading" of the README. A line that starts with ## inside a code block is a comment of the shell. */
const section = (heading) => {
  const lines = read('README.md').split('\n');
  const start = lines.indexOf(`## ${heading}`);
  if (start < 0) fail(`README.md has no section "${heading}"`);
  let code = false;
  const end = lines.findIndex((line, n) => {
    if (n <= start) return false;
    if (line.startsWith('```')) code = !code;
    return !code && line.startsWith('## ');
  });
  return lines.slice(start + 1, end < 0 ? undefined : end).join('\n');
};
const [english, chinese] = LANGUAGES;
const content = 'apps/site/content';
const fromReadme = (folder, name, title, description, heading) => {
  const text = section(heading);
  const from = `${content}/readme/${name}.zh-Hans.md`;
  page(english, `(${folder})/${name}`, title, description, text, 'README.md');
  // The Chinese names the English it was written from, so that a change of the README cannot leave it behind.
  const now = createHash('sha256').update(text).digest('hex').slice(0, 12);
  if (key(whole(chinese, `(${folder})/${name}`, from), 'of', from) !== now) fail(`"${heading}" in README.md has changed. Bring ${from} up to date, then write "of: ${now}" there`);
};
fromReadme('start', 'try', 'Try It', 'Start HotService on your own computer, with thirty sample tickets in it.', 'Try it');
fromReadme('install', 'install', 'Install', 'Into an ObjectStack server of your own, and how to remove the sample data.', 'Install it');
fromReadme('install', 'change', 'Change It', 'The commands that check a change, and how to send it to us.', 'Work on it');

const changelog = read('CHANGELOG.md');
page(english, '(install)/release-notes', 'Release Notes', 'What each version brings.', changelog.replace(/^# .+\n/, '').replace(/^- [0-9a-f]{7}: /gm, '- '), 'CHANGELOG.md');
whole(chinese, '(install)/release-notes', `${content}/release-notes.zh-Hans.md`);
for (const [, released] of changelog.matchAll(/^## (.+)$/gm))
  if (!read(`${content}/release-notes.zh-Hans.md`).includes(`\n## ${released}\n`)) fail(`${content}/release-notes.zh-Hans.md says nothing about ${released}`);

const LISTING = {
  docs: ['What HotService Does', 'What your team does with it today, what it does not do yet, and who may do what.'],
  zh: ['HotService 能做什么', '团队现在能用它做什么，还不能做什么，以及谁能做什么。'],
};
for (const language of LANGUAGES) {
  const listing = `docs/marketplace/listing${language.listing}.md`;
  page(language, '(start)/what', ...LISTING[language.tree], read(listing).replace(/^# .+\n/, ''), listing);
  whole(language, '(start)/index', `${content}/index${language.suffix}.md`);
  const manual = readdirSync(join(repo, 'src/docs'))
    .flatMap((file) => /^svc_manual_(\w+)\.md$/.exec(file)?.[1] ?? [])
    .map((name) => {
      const from = `src/docs/svc_manual_${name}${language.suffix}.md`;
      const address = name.replaceAll('_', '-');
      return { address: `manual/${address}`, order: Number(key(whole(language, `(manual)/manual/${address}`, from), 'order', from)) };
    })
    .sort((a, b) => a.order - b.order);
  const names = language === chinese ? ['开始', '用户手册', '安装和修改'] : ['Start', 'User Manual', 'Install and Change'];
  areas(language, 'start', names[0], ['index', 'what', 'try']);
  areas(language, 'manual', names[1], manual.map(({ address }) => address));
  areas(language, 'install', names[2], ['install', 'change', 'release-notes']);
  write(`${language.tree}/meta.json`, JSON.stringify({ pages: ['(start)', '(manual)', '(install)'] }));
}
console.log(`collect: the documentation of ${version}`);
