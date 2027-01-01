import { defineAssignmentRule } from '@objectstack/spec/automation';
import { DEFAULT_QUEUE } from '../logic/ticket.js';

/** A ticket that arrives without an owner waits in the default queue, unless a rule of the administrator, which comes first, says otherwise. */
export const NewTicketsWait = defineAssignmentRule({
  name: 'svc_new_tickets_wait',
  label: 'New tickets wait for the support team',
  object: 'svc_ticket',
  entries: [{ name: 'every_ticket', assignTo: { type: 'queue', value: DEFAULT_QUEUE } }],
});
