import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { logMessage } from '../logic/reply.js';
import { TICKET_BUSY, TICKET_CLOSED } from '../messages.js';

/** The customer said something new, so the ticket is open again. */
export const LogMessage = defineAction({
  name: 'svc_log_message',
  label: 'Log a Message of the Customer',
  icon: 'message-square',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 101,
  visible: P`record.status != 'closed'`,
  type: 'script',
  params: [
    { field: 'body', objectOverride: 'svc_reply', required: true },
    { field: 'channel', objectOverride: 'svc_reply', required: true },
  ],
  submitText: 'Log the Message',
  successMessage: 'The message is logged, and the ticket is open.',
  refusals: { TICKET_CLOSED, TICKET_BUSY },
  handler: logMessage,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
