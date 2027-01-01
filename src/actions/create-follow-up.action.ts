import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { createFollowUp } from '../logic/close.js';

/** The customer asks again about a closed ticket. The new one names the closed one and belongs to the person who pressed, and the page goes to it. */
export const CreateFollowUp = defineAction({
  name: 'svc_create_follow_up',
  label: 'Create a Follow-Up Ticket',
  icon: 'copy-plus',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 105,
  visible: P`record.status == 'closed'`,
  type: 'script',
  description: 'The new ticket is yours. It has the contact of this one and names it as the ticket before.',
  params: [{ field: 'subject', required: true }, { field: 'description', required: true }],
  submitText: 'Create the Ticket',
  successMessage: 'The follow-up ticket is created.',
  refusals: {
    TICKET_NOT_CLOSED: { message: 'Only a closed ticket gets a follow-up ticket. Go on with this one.', status: 409 },
    TICKET_WITHOUT_CONTACT: { message: 'This ticket has no contact. Log a new ticket instead.', status: 409 },
  },
  handler: createFollowUp,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  onSuccess: { navigate: '/apps/app.objectstack.hotservice/svc_ticket/record/${result.id}' },
});
