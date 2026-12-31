import { definePage } from '@objectstack/spec/ui';

/**
 * Where the app opens. It stands here only so that the empty app has a page: the card that brings the ticket queues puts
 * them in its place.
 */
export const SupportHome = definePage({
  name: 'support_home',
  label: 'Home',
  type: 'app',
  icon: 'house',
  regions: [
    {
      name: 'main',
      width: 'full',
      components: [
        { type: 'page:header', properties: { title: { en: 'Support Workspace', 'zh-Hans': '客服工作台' } } },
        {
          id: 'nothing_yet',
          type: 'element:text',
          properties: {
            variant: 'body',
            content: {
              en: 'There is nothing to work on yet. Tickets and customers are added in the next versions.',
              'zh-Hans': '这里还没有内容。工单和客户会在后续版本中加入。',
            },
          },
        },
      ],
    },
  ],
});
