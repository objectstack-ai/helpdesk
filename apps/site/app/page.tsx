import type { Metadata } from 'next';
import { Home } from '@/components/home';
import { en } from '@/lib/home/en';
import { languages, site } from '@/lib/site';

export const metadata: Metadata = { alternates: { canonical: '/', languages }, openGraph: { siteName: site.name, type: 'website', locale: 'en_US', images: ['/og.png'] } };

export default function Page() {
  return <Home text={en} />;
}
