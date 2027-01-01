import Link from 'next/link';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { HomeText } from '@/lib/home/en';
import { more } from '@/lib/home/styles';
import { sizeOf } from '@/lib/image';
import { baseOptions } from '@/lib/layout';
import { site } from '@/lib/site';

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="scroll-mt-20 border-t py-16 md:py-24">
      <h2 className="display mb-10 max-w-3xl text-3xl md:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

/** The home page. Every language has this layout and its own texts and pictures: `lib/home`, `public/images`. */
export function Home({ text }: { text: HomeText }) {
  const { url, docs, other, story, waits, claim, closed, start, covers, yours, footer } = text;
  const Screen = ({ name, alt }: { name: string; alt: string }) => (
    // A screen of a computer is small on a phone. Pressing it opens the picture alone, where it can be made larger.
    <a href={`/images/${text.images}${name}`} title={text.enlarge} className="block">
      <img className="screen" src={`/images/${text.images}${name}`} alt={alt} {...sizeOf(text.images + name)} loading="lazy" />
    </a>
  );
  const Steps = ({ steps }: { steps: string[][] }) => (
    <ol>
      {steps.map(([name, what], i) => (
        <li key={name} className="grid grid-cols-[2.5rem_1fr] border-t py-5">
          <span className="font-semibold tabular-nums text-brand">{i + 1}</span>
          <div>
            <p className="font-semibold">{name}</p>
            <p className="mt-1 text-fd-muted-foreground">{what}</p>
          </div>
        </li>
      ))}
    </ol>
  );
  const Figure = ({ name, alt, caption }: { name: string; alt: string; caption: string }) => (
    <figure>
      <Screen name={name} alt={alt} />
      <figcaption className="mt-4 text-fd-muted-foreground">{caption}</figcaption>
    </figure>
  );
  const otherLanguage = <Link href={other.url} hrefLang={other.lang} lang={other.lang}>{other.name}</Link>;
  return (
    <HomeLayout
      {...baseOptions}
      // The other language is a link, which a search engine can follow.
      i18n={false}
      // On a phone the links are in a closed menu, so the other language stands beside the name.
      nav={{ ...baseOptions.nav, url, children: <span className="ms-4 text-sm text-fd-muted-foreground sm:hidden">{otherLanguage}</span> }}
      links={[
        { text: text.nav.docs, url: docs },
        { text: text.nav.covers, url: `${url}#covers` },
        { text: <span lang={other.lang}>{other.name}</span>, url: other.url, on: 'nav' },
      ]}
    >
      <main className="mx-auto w-full max-w-6xl px-5 text-[17px] leading-relaxed">
        <header className="pt-16 pb-14 md:pt-24">
          <h1 className="display max-w-4xl text-[2.6rem] md:text-7xl">{text.title}</h1>
          <p className="mt-7 max-w-2xl text-lg text-fd-muted-foreground md:text-xl">{text.intro}</p>
          <p className="mt-6 max-w-2xl border-l-2 border-brand pl-4 text-fd-muted-foreground">
            {text.notice.short} <a className={more} href="#covers">{text.notice.more}</a>
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`${docs}/try`} className="rounded-md bg-fd-foreground px-5 py-3 font-semibold text-fd-background hover:opacity-90">
              {text.run}
            </Link>
            <Link href={`${docs}/manual/tickets`} className="rounded-md border px-5 py-3 font-semibold hover:bg-fd-accent">
              {text.manual}
            </Link>
          </div>
        </header>
        <div className="pb-16 md:pb-24">
          <div className="max-md:hidden">
            <Screen name="ticket.png" alt={text.hero} />
          </div>
          {/* A page this wide cannot be read on a phone. A phone shows the phone. */}
          <div className="mx-auto max-w-[320px] md:hidden">
            <Screen name="phone-list.png" alt={text.phoneHero} />
          </div>
        </div>

        <Section title={story.title}>
          <p className="-mt-4 mb-10 max-w-2xl text-fd-muted-foreground">{story.text}</p>
          <div className="grid items-start gap-12 md:grid-cols-2">
            <div>
              <Steps steps={story.steps} />
              <Link href={`${docs}/manual/tickets`} className={more}>{story.all}</Link>
            </div>
            <div className="space-y-10">
              <Figure name="call.png" alt={story.call} caption={story.callCaption} />
              <Figure name="follow-up.png" alt={story.followUp} caption={story.followUpCaption} />
            </div>
          </div>
        </Section>

        <Section title={waits.title}>
          <div className="grid items-start gap-10 md:grid-cols-[2fr_3fr]">
            <div className="space-y-4 text-fd-muted-foreground">
              {waits.text.map((line) => <p key={line}>{line}</p>)}
              <Link href={docs + waits.href} className={more}>{waits.all}</Link>
            </div>
            <Screen name="unsolved.png" alt={waits.image} />
          </div>
        </Section>

        <Section title={claim.title}>
          <div className="grid items-start gap-12 md:grid-cols-2">
            <div>
              <p className="text-fd-muted-foreground">{claim.text}</p>
              <div role="img" aria-label={claim.alt} className="mt-8 grid grid-cols-10 gap-2">
                {Array.from({ length: 10 }, (_, n) => (
                  <span key={n} className={`aspect-square rounded-full ${n === 3 ? 'bg-brand' : 'border-2'}`} />
                ))}
              </div>
              <p className="mt-4 text-fd-muted-foreground">{claim.test}</p>
            </div>
            <Figure name="note.png" alt={claim.image} caption={claim.note} />
          </div>
        </Section>

        <Section title={closed.title}>
          <div className="grid items-start gap-10 md:grid-cols-[3fr_2fr]">
            <Screen name="closed.png" alt={closed.image} />
            <div className="space-y-4 text-fd-muted-foreground max-md:order-first">
              {closed.text.map((line) => <p key={line}>{line}</p>)}
              <Link href={`${docs}/manual/rights`} className={more}>{closed.all}</Link>
            </div>
          </div>
        </Section>

        <Section title={start.title}>
          <div className="grid items-start gap-12 md:grid-cols-[3fr_2fr]">
            <div>
              <Steps steps={start.steps} />
              <Link href={`${docs}/manual/first-steps`} className={more}>{start.all}</Link>
            </div>
            <div className="mx-auto max-w-[280px] max-md:hidden">
              <Screen name="phone-list.png" alt={start.image} />
              <p className="mt-4 text-center text-fd-muted-foreground">{start.caption}</p>
            </div>
          </div>
        </Section>

        <Section id="covers" title={covers.title}>
          <p className="-mt-4 mb-10 max-w-2xl text-fd-muted-foreground">{covers.text}</p>
          <div className="grid gap-10 md:grid-cols-2">
            {[[covers.today, covers.todayList] as const, [covers.notYet, covers.notYetList] as const].map(([name, list]) => (
              <div key={name}>
                <h3 className="mb-4 font-semibold">{name}</h3>
                <ul>
                  {list.map((line) => <li key={line} className="border-t py-3 text-fd-muted-foreground">{line}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-6"><a className={more} href={`${site.github}/blob/main/docs/ROADMAP.md`}>{covers.full}</a></p>
        </Section>

        <Section title={yours.title}>
          <div className="grid gap-10 md:grid-cols-2">
            {yours.parts.map(([name, what, how, href]) => (
              <div key={name}>
                <h3 className="font-semibold">{name}</h3>
                <p className="mt-2 mb-3 text-fd-muted-foreground">{what}</p>
                <Link href={docs + href} className={more}>{how}</Link>
              </div>
            ))}
          </div>
        </Section>
      </main>
      <footer className="border-t">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-6 gap-y-2 px-5 py-8 text-sm text-fd-muted-foreground">
          <span>{footer.licence}</span>
          <Link href={docs}>{text.nav.docs}</Link>
          <a href={site.github}>GitHub</a>
          <a href={`${site.github}/issues`}>{footer.tell}</a>
          {otherLanguage}
          <a href="https://objectstack.ai" className="md:ml-auto">{footer.platform}</a>
        </div>
      </footer>
    </HomeLayout>
  );
}
