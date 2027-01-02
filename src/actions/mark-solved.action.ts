import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { markSolved } from '../logic/reply.js';
import { NOBODY_HAS_TICKET, TICKET_BUSY, TICKET_CLOSED } from '../messages.js';

/** Only when somebody has the ticket, and who has it stays. */
export const MarkSolved = defineAction({
  name: 'svc_mark_solved',
  label: 'Mark as Solved',
  icon: 'circle-check',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  order: 98,
  visible: P`record.status in ['open', 'waiting'] && record.owner_id != null`,
  type: 'script',
  successMessage: 'The ticket is solved.',
  refusals: { TICKET_CLOSED, TICKET_BUSY, NOBODY_HAS_TICKET, TICKET_SOLVED: { message: 'The ticket is solved already.', status: 409 } },
  handler: markSolved,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
