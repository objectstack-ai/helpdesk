import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { closeOneOfSeveral } from '../logic/close.js';
import { ONLY_LEAD_CLOSES_AS_SOLVED, TICKET_BUSY, TICKET_CLOSED } from '../messages.js';

/**
 * PLATFORM-GAP objectstack-ai/objectstack#47672: on a phone a list has no boxes to tick, so there one ticket is closed at a time.
 *
 * *Close* for the tickets chosen in a list, ⛔ never as duplicate: each of them repeats another ticket. The platform runs it once for each
 * ticket, and its own dialog says which ones were closed and why the others were not.
 */
export const CloseSeveral = defineAction({
  name: 'svc_close_several',
  label: 'Close',
  icon: 'archive',
  objectName: 'svc_ticket',
  locations: ['selection'],
  execution: 'perRecord',
  visible: P`record.status != 'closed'`,
  type: 'script',
  params: [{ field: 'close_reason', required: true, options: [{ value: 'solved', label: 'Solved' }, { value: 'invalid', label: 'Invalid' }] }],
  refusals: { TICKET_CLOSED, TICKET_BUSY, ONLY_LEAD_CLOSES_AS_SOLVED },
  handler: closeOneOfSeveral,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
