import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { logAnswer } from '../logic/reply.js';
import { NOBODY_HAS_TICKET, TICKET_BUSY, TICKET_CLOSED } from '../messages.js';

/** The ticket waits for the customer then, or stays open with *still ours to do*. Whoever has the ticket keeps it. */
export const LogAnswer = defineAction({
  name: 'svc_log_answer',
  label: 'Log an Answer',
  icon: 'reply',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  // The platform's *Claim* has 95 and its *Edit* 100. Three buttons of ours are in view, from 96 on.
  order: 96,
  visible: P`record.status != 'closed' && record.owner_id != null`,
  type: 'script',
  params: [
    { field: 'body', objectOverride: 'svc_reply', required: true },
    { field: 'channel', objectOverride: 'svc_reply', required: true },
    { name: 'still_ours', type: 'boolean', label: 'Still ours to do', helpText: 'The ticket stays open instead of waiting for the customer.' },
  ],
  submitText: 'Log the Answer',
  successMessage: 'The answer is logged.',
  refusals: { TICKET_CLOSED, TICKET_BUSY, NOBODY_HAS_TICKET },
  handler: logAnswer,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
