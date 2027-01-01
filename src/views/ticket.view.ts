import { defineView } from '@objectstack/spec';

const data = { provider: 'object' as const, object: 'svc_ticket' };
// The columns fit a screen of 1280 beside the menu, without scrolling sideways. In English the line of calculations below the list makes none narrower than
// 127, so a list that shows the owner hides the company: the contact stands for it.
const columns = (subject: number, ...others: (string | { field: string; width: number })[]) => [
  { field: 'ticket_number', link: true, width: 110 },
  { field: 'subject', width: subject },
  ...others.map((column) => (typeof column === 'string' ? { field: column, width: 127 } : column)),
];
const hidden = (...fields: string[]) => ['ticket_type', 'source', ...fields].map((field) => ({ field, hidden: true }));
const status = { field: 'status', width: 160 };

const inWork = { field: 'status', operator: 'in' as const, value: ['open', 'waiting'] };
/** The most urgent first, and of those the one that waits longest. */
const byUrgency = [{ field: 'priority', order: 'desc' as const }, { field: 'created_at', order: 'asc' as const }];

export const TicketViews = defineView({
  list: {
    label: 'Mine',
    type: 'grid',
    data,
    columns: [...columns(275, 'contact', 'customer', 'priority', status), ...hidden('created_at')],
    filter: [{ field: 'owner_id', operator: 'equals', value: '{current_user_id}' }, inWork],
    sort: byUrgency,
  },
  listViews: {
    to_claim: {
      label: 'To Claim',
      type: 'grid',
      data,
      columns: [...columns(180, 'contact', 'customer', 'submitted_name', 'priority', 'created_at'), ...hidden('submitted_company')],
      filter: [{ field: 'owner_id', operator: 'is_null' }, inWork],
      sort: byUrgency,
    },
    unsolved: {
      label: 'All Unsolved',
      type: 'grid',
      data,
      columns: [...columns(275, 'contact', 'priority', status, 'owner_id'), ...hidden('customer', 'created_at')],
      filter: [inWork],
      sort: byUrgency,
    },
    waiting: {
      label: 'Waiting for Customer',
      type: 'grid',
      data,
      columns: [...columns(305, 'contact', 'priority', 'owner_id', 'created_at'), ...hidden('customer')],
      filter: [{ field: 'status', operator: 'equals', value: 'waiting' }],
      sort: byUrgency,
    },
    solved: {
      label: 'Solved',
      type: 'grid',
      data,
      columns: [...columns(300, 'contact', 'customer', 'owner_id', 'solved_at'), ...hidden()],
      filter: [{ field: 'status', operator: 'equals', value: 'solved' }],
      sort: [{ field: 'solved_at', order: 'desc' }],
    },
    closed: {
      label: 'Closed',
      type: 'grid',
      data,
      columns: [...columns(285, 'contact', 'owner_id', { field: 'close_reason', width: 145 }, 'closed_at'), ...hidden('customer')],
      filter: [{ field: 'status', operator: 'equals', value: 'closed' }],
      sort: [{ field: 'closed_at', order: 'desc' }],
    },
  },
});
