import { defineCapability } from '@objectstack/spec';

/** What the buttons of a ticket ask for. The sets of the support team hold it, and ⛔ no other: a button runs with the rights of the system. */
// PLATFORM-GAP objectstack-ai/objectstack#47663: a translation has no place for the label of a capability, so an administrator reads it in English.
export const WorkOnTickets = defineCapability({
  name: 'hd_work_on_tickets',
  label: 'Work on Tickets',
  description: 'Press the buttons of a ticket: log an answer or a message of the customer, add a note, mark it as solved and open it again.',
  scope: 'org',
});
