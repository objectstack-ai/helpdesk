import { defineView } from '@objectstack/spec';

/** No menu opens it: the notes in a ticket take their order from it. */
export const NoteViews = defineView({
  list: {
    label: 'All Notes',
    type: 'grid',
    data: { provider: 'object', object: 'svc_note' },
    columns: [{ field: 'body', link: true }, { field: 'created_by' }, { field: 'created_at' }, { field: 'ticket' }],
    sort: [{ field: 'created_at', order: 'desc' }],
  },
});
