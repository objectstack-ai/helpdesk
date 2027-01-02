import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { closeTicket } from '../logic/close.js';
import { ONLY_LEAD_CLOSES_AS_SOLVED, TICKET_BUSY, TICKET_CLOSED } from '../messages.js';

/** From any status. The dialog offers every reason to everybody, and the server refuses what the person may not choose. */
export const CloseTicket = defineAction({
  name: 'svc_close',
  label: 'Close',
  icon: 'archive',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 104,
  visible: P`record.status != 'closed'`,
  type: 'script',
  description: 'Nothing on a closed ticket can be changed. Only a team lead can choose the reason Solved, or open a closed ticket again.',
  params: [
    { field: 'close_reason', required: true },
    // PLATFORM-GAP objectstack-ai/objectstack#47671: a dialog cannot show one field because of another, so this one is always there.
    {
      field: 'duplicate_of',
      helpText: 'Only for the reason Duplicate: the ticket that this one repeats.',
      lookupFilters: [
        { field: 'id', operator: 'ne', value: { $record: 'id' } },
        { field: 'close_reason', operator: 'ne', value: 'duplicate', orEmpty: true },
      ],
    },
  ],
  submitText: 'Close the Ticket',
  successMessage: 'The ticket is closed.',
  refusals: {
    TICKET_CLOSED,
    TICKET_BUSY,
    ONLY_LEAD_CLOSES_AS_SOLVED,
    DUPLICATE_NEEDS_TICKET: { message: 'With the reason Duplicate, choose the ticket that this one repeats. With another reason, leave it empty.', status: 400 },
    DUPLICATE_OF_ITSELF: { message: 'A ticket cannot repeat itself. Choose another one.', status: 400 },
    DUPLICATE_OF_DELETED: { message: 'The ticket in Duplicate Of is deleted. Choose another one, or another reason.', status: 409 },
    DUPLICATE_OF_DUPLICATE: { message: 'The ticket in Duplicate Of is itself closed as a duplicate. Choose the ticket that it repeats.', status: 409 },
  },
  handler: closeTicket,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
