import type { TranslationData } from '@objectstack/spec/system';

/**
 * Simplified Chinese (`zh-Hans`). A label, a message or a refusal that a card adds gets its Chinese here in the same pull
 * request: `pnpm i18n:check` lists what is missing. A text written in a page has its Chinese beside its English there.
 */
export const zhHans: TranslationData = {
  packages: {
    'app.objectstack.helpdesk': { name: '客服中心' },
  },
  apps: {
    support_app: {
      label: '客服中心',
      description: '客服团队的工单、客户和帮助文章',
      navigation: { nav_home: { label: '首页' } },
    },
  },
  pages: {
    support_home: { label: '首页' },
  },
};
