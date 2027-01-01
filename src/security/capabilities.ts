import { defineCapability } from '@objectstack/spec';

/** What the buttons of a ticket ask for. The sets of the support team hold it, and ⛔ no other: a button runs with the rights of the system. */
// PLATFORM-GAP objectstack-ai/objectstack#47663: a translation has no place for the label of a capability, so an administrator reads these in English.
export const WorkOnTickets = defineCapability({
  name: 'svc_work_on_tickets',
  label: 'Work on Tickets',
  description: 'Press the buttons of a ticket: log an answer or a message of the customer, add a note, mark it as solved, open it again, close it, and create a follow-up ticket.',
  scope: 'org',
});

/** What tells a team lead from an agent in the code of a button (src/logic/close.ts). ⛔ Only the set of the lead holds it. */
export const LeadTheTeam = defineCapability({
  name: 'svc_lead_the_team',
  label: 'Lead the Team',
  description: 'Close a ticket as solved, and open a closed one again. It needs Work on Tickets beside it.',
  scope: 'org',
});
