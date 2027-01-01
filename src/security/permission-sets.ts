import { definePermissionSet } from '@objectstack/spec/security';

// The table *Who may do what* of docs/phases/01/README.md. An object is open to its whole organization (`sharingModel`), so what
// a set leaves out is what its holder cannot do. Nobody but the administrator of the platform deletes.
const read = { allowRead: true };
const keep = { allowRead: true, allowCreate: true, allowEdit: true };

/** What everybody in the support team may do. A set that may do more with one of these says so after it. */
const team = { hd_customer: keep, hd_contact: keep, hd_ticket_type: read };

/**
 * Every member of the organization has this one, also without a position. ⛔ It gives no right on any object of this app: whoever
 * is not in the support team finds nothing.
 */
export const EverybodyPermissions = definePermissionSet({
  name: 'hd_everybody',
  label: 'Everybody',
  description: 'Gives nothing. Who works in the support team gets the position Agent or Team Lead.',
  isDefault: true,
  objects: {},
});

export const AgentPermissions = definePermissionSet({
  name: 'hd_agent',
  label: 'Agent',
  description: 'Keeps companies and contacts and reads the ticket types.',
  objects: team,
});

/** ⛔ No right over the system: no `systemPermissions`, and no right on an object of the platform. */
export const TeamLeadPermissions = definePermissionSet({
  name: 'hd_team_lead',
  label: 'Team Lead',
  description: 'Does what an agent does.',
  objects: team,
});
