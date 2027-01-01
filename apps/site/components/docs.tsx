import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import Link from 'next/link';
import { version } from '@/.collected/version.json';
import { baseOptions } from '@/lib/layout';
import { chineseSource, source } from '@/lib/source';

type Props = { params: Promise<{ slug?: string[] }> };

/** The routes of the documentation in one language: `app/docs` and `app/zh-Hans/docs`. */
export function documentation(language: 'en' | 'zh') {
  const pages = language === 'zh' ? chineseSource : source;
  const home = language === 'zh' ? '/zh-Hans' : '/';

  const base = language === 'zh' ? '/zh-Hans/docs' : '/docs';
  const described = language === 'zh' ? `HotService ${version} 的文档` : `Documentation of HotService ${version}`;

  function Layout({ children }: { children: React.ReactNode }) {
    return (
      <DocsLayout tree={pages.getPageTree()} tabMode="top" {...baseOptions} nav={{ ...baseOptions.nav, url: home }} sidebar={{ footer: <Link href={`${base}/release-notes`} className="block pt-2 text-sm text-fd-muted-foreground hover:text-fd-foreground">{described}</Link> }}>
        {children}
      </DocsLayout>
    );
  }

  async function Page({ params }: Props) {
    const { slug } = await params;
    const page = pages.getPage(slug);
    if (!page) notFound();
    const Content = page.data.body;
    return (
      <DocsPage toc={page.data.toc}>
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsDescription>{page.data.description}</DocsDescription>
        <DocsBody>
          <Content components={defaultMdxComponents} />
        </DocsBody>
      </DocsPage>
    );
  }

  async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const page = pages.getPage(slug);
    if (!page) notFound();
    const english = source.getPage(slug)!.url;
    const languages = { en: english, 'zh-Hans': chineseSource.getPage(slug)!.url, 'x-default': english };
    return { title: page.data.title, description: page.data.description, alternates: { canonical: page.url, languages } };
  }

  return { Layout, Page, generateMetadata, generateStaticParams: () => pages.generateParams() };
}
