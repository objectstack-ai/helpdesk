import { defineView } from '@objectstack/spec';

export const CannedReplyViews = defineView({
  list: {
    label: 'All Ready Answers',
    type: 'grid',
    data: { provider: 'object', object: 'svc_canned_reply' },
    columns: [{ field: 'name', link: true }, { field: 'body' }, { field: 'active' }],
    sort: [{ field: 'name', order: 'asc' }],
  },
});
