import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { openAgain } from '../logic/close.js';
import { TICKET_BUSY } from '../messages.js';

/** A solved ticket by everybody in the team, a closed one by a team lead alone. What solving and closing wrote is cleared, and the activity shows it for 14 days. */
export const OpenAgain = defineAction({
  name: 'svc_open_again',
  label: 'Open Again',
  icon: 'rotate-ccw',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 102,
  visible: P`record.status == 'solved' || (record.status == 'closed' && 'svc_team_lead' in current_user.positions)`,
  type: 'script',
  successMessage: 'The ticket is open again.',
  refusals: {
    TICKET_BUSY,
    ONLY_LEAD_OPENS_CLOSED: { message: 'Only a team lead can open a closed ticket again.', status: 403 },
    TICKET_NOT_SOLVED: { message: 'Only a solved or closed ticket can be opened again.', status: 409 },
  },
  handler: openAgain,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
