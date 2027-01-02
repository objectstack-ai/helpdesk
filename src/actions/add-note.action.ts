import { P } from '@objectstack/spec';
import { defineAction } from '@objectstack/spec/ui';
import { addNote } from '../logic/reply.js';
import { TICKET_CLOSED } from '../messages.js';

/** For the team alone. The status stays. */
export const AddNote = defineAction({
  name: 'svc_add_note',
  label: 'Add a Note',
  icon: 'sticky-note',
  objectName: 'svc_ticket',
  locations: ['record_page'],
  component: 'action:menu',
  order: 101,
  visible: P`record.status != 'closed'`,
  type: 'script',
  params: [{ field: 'body', objectOverride: 'svc_note', required: true }],
  submitText: 'Add the Note',
  successMessage: 'The note is added. Only the support team can read it.',
  refusals: { TICKET_CLOSED },
  handler: addNote,
  requiredPermissions: ['svc_work_on_tickets'],
  capabilities: ['api.read', 'api.write', 'api.transaction'],
  timeoutMs: 10_000,
  refreshAfter: true,
});
