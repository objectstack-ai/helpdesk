import { defineView } from '@objectstack/spec';

const data = { provider: 'object' as const, object: 'svc_ticket' };
// The columns fit a screen of 1280 beside the menu, without scrolling sideways. In English the line of calculations below the list makes none narrower than
// 127, so a list that shows the owner or the status hides the company: the contact stands for it. Status, owner and a time leave no room for the contact either.
// A card on a phone shows the first three columns after the subject. Since when a ticket waits has to be one of them.
// On a screen 1280 wide the number takes more than its 110 and grows with the count of tickets below it:
// the subject leaves it about 30, enough for a count of five digits.
const columns = (subject: number, ...others: (string | { field: string; width: number })[]) => [
  { field: 'ticket_number', link: true, width: 110 },
  { field: 'subject', width: subject },
  ...others.map((column) => (typeof column === 'string' ? { field: column, width: 127 } : column)),
];
const hidden = (...fields: string[]) => ['ticket_type', 'source', ...fields].map((field) => ({ field, hidden: true }));
const status = { field: 'status', width: 160 };
/** As wide as the longest date with its time, which is a Chinese one. */
const time = (field: string) => ({ field, width: 200 });

const inWork = { field: 'status', operator: 'in' as const, value: ['open', 'waiting'] };
/** The most urgent first, and of those the one that waits longest. */
const byUrgency = [{ field: 'priority', order: 'desc' as const }, { field: 'created_at', order: 'asc' as const }];

export const TicketViews = defineView({
  list: {
    label: 'Mine',
    type: 'grid',
    data,
    columns: [...columns(172, 'contact', 'priority', time('created_at'), status), ...hidden('customer')],
    filter: [{ field: 'owner_id', operator: 'equals', value: '{current_user_id}' }, inWork],
    sort: byUrgency,
  },
  listViews: {
    to_claim: {
      label: 'To Claim',
      type: 'grid',
      data,
      columns: [...columns(204, 'contact', 'priority', time('created_at'), 'customer'), ...hidden('submitted_name', 'submitted_company')],
      filter: [{ field: 'owner_id', operator: 'is_null' }, inWork],
      sort: byUrgency,
    },
    unsolved: {
      label: 'All Unsolved',
      type: 'grid',
      data,
      columns: [...columns(172, 'priority', time('created_at'), status, 'owner_id'), ...hidden('contact', 'customer')],
      filter: [inWork],
      sort: byUrgency,
    },
    waiting: {
      label: 'Waiting for Customer',
      type: 'grid',
      data,
      columns: [...columns(202, 'contact', 'priority', time('created_at'), 'owner_id'), ...hidden('customer')],
      filter: [{ field: 'status', operator: 'equals', value: 'waiting' }],
      sort: byUrgency,
    },
    solved: {
      label: 'Solved',
      type: 'grid',
      data,
      columns: [...columns(197, 'contact', 'customer', 'owner_id', time('solved_at')), ...hidden()],
      filter: [{ field: 'status', operator: 'equals', value: 'solved' }],
      sort: [{ field: 'solved_at', order: 'desc' }],
    },
    closed: {
      label: 'Closed',
      type: 'grid',
      data,
      columns: [...columns(182, 'contact', 'owner_id', { field: 'close_reason', width: 145 }, time('closed_at')), ...hidden('customer')],
      filter: [{ field: 'status', operator: 'equals', value: 'closed' }],
      sort: [{ field: 'closed_at', order: 'desc' }],
    },
  },
});
