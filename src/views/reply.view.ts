import { defineView } from '@objectstack/spec';

/** No menu opens it: the replies in a ticket take their order from it. */
export const ReplyViews = defineView({
  list: {
    label: 'All Replies',
    type: 'grid',
    data: { provider: 'object', object: 'svc_reply' },
    columns: [{ field: 'body', link: true }, { field: 'direction' }, { field: 'channel' }, { field: 'happened_at' }, { field: 'created_by' }, { field: 'ticket' }],
    sort: [{ field: 'happened_at', order: 'desc' }],
  },
});
