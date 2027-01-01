import { defineView } from '@objectstack/spec';

export const TicketTypeViews = defineView({
  list: {
    label: 'All Ticket Types',
    type: 'grid',
    data: { provider: 'object', object: 'svc_ticket_type' },
    columns: [{ field: 'name', link: true }, { field: 'description' }, { field: 'sort_order' }],
    sort: [{ field: 'sort_order', order: 'asc' }],
  },
});
