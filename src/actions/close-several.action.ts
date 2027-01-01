import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { closeOneOfSeveral } from '../logic/close.js';
import { ONLY_LEAD_CLOSES_AS_SOLVED, TICKET_CLOSED } from '../messages.js';

/** *Close* for the tickets chosen in a list, ⛔ never as duplicate: each of them repeats another ticket. The platform runs it once for each ticket. */
export const CloseSeveral = defineAction({
  name: 'hd_close_several',
  label: 'Close',
  icon: 'archive',
  objectName: 'hd_ticket',
  locations: ['selection'],
  execution: 'perRecord',
  visible: P`record.status != 'closed'`,
  type: 'script',
  description: 'Nothing on a closed ticket can be changed. Only a team lead closes one as solved, or opens it again.',
  params: [{ field: 'close_reason', required: true, options: [{ value: 'solved', label: 'Solved' }, { value: 'invalid', label: 'Invalid' }] }],
  submitText: 'Close the Tickets',
  successMessage: 'The tickets are closed.',
  refusals: { TICKET_CLOSED, ONLY_LEAD_CLOSES_AS_SOLVED },
  handler: closeOneOfSeveral,
  requiredPermissions: ['hd_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
