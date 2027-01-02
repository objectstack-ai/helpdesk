import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { LanguageSelect } from 'fumadocs-ui/layouts/shared/slots/language-select';
import { Languages } from 'lucide-react';
import { Logo } from '@/components/logo';
import { site } from '@/lib/site';

/**
 * Fumadocs keeps its language button in a closed menu on a phone and a tablet. This one stands in the bar, except where the bar has no room.
 * `className` hides it from the width on at which the layout shows its own.
 */
export const languageButton = (className: string) => (
  <div className={`flex justify-end max-sm:flex-1 sm:ms-3 max-[359px]:hidden ${className}`}>
    <LanguageSelect>
      <Languages className="size-5" />
    </LanguageSelect>
  </div>
);

export const baseOptions: BaseLayoutProps = {
  nav: { title: <Logo />, url: '/' },
  githubUrl: site.github,
};
