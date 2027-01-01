import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { openAgain } from '../logic/reply.js';
import { TICKET_CLOSED } from '../messages.js';

/** A solved ticket only. The time it was solved is cleared. */
export const OpenAgain = defineAction({
  name: 'hd_open_again',
  label: 'Open Again',
  icon: 'rotate-ccw',
  objectName: 'hd_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 102,
  visible: P`record.status == 'solved'`,
  type: 'script',
  successMessage: 'The ticket is open again.',
  refusals: { TICKET_CLOSED, TICKET_NOT_SOLVED: { message: 'Only a solved ticket can be opened again.', status: 409 } },
  handler: openAgain,
  requiredPermissions: ['hd_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
