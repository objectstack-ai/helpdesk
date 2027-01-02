import { definePermissionSet } from '@objectstack/spec/security';
import { LeadTheTeam, WorkOnTickets } from './capabilities.js';

// The table *Who may do what* of docs/phases/01/README.md. An object is open to its whole organization (`sharingModel`), so what
// a set leaves out is what its holder cannot do. Nobody but the administrator of the platform deletes.
const read = { allowRead: true };
/** ⛔ Without `allowCreate`: the buttons of the ticket write them. */
const change = { allowRead: true, allowEdit: true, allowDelete: true };
const keep = { allowRead: true, allowCreate: true, allowEdit: true };

/** What everybody in the support team may do. A set that may do more with one of these says so after it. */
const team = { svc_ticket: keep, svc_reply: change, svc_note: change, svc_customer: keep, svc_contact: keep, svc_ticket_type: read, svc_canned_reply: read };

/** Who administers the platform or the organization. The platform gives these names. */
const ADMINISTRATORS = ['platform_admin', 'org_owner', 'org_admin'];

/**
 * Everybody in the team changes and deletes only the replies and notes they logged themselves. An administrator who takes a position as well keeps those of
 * everybody: a rule for rows holds for whoever has the set, whatever their other rights.
 */
const ownOnly = (['svc_reply', 'svc_note'] as const).flatMap((object) =>
  (['update', 'delete'] as const).flatMap((operation) => [
    { name: `${object}_${operation}_own`, object, operation, using: 'created_by == current_user.id' },
    { name: `${object}_${operation}_administrator`, object, operation, positions: ADMINISTRATORS, using: 'id != null' },
  ]),
);

/** What the sender of the public form typed is read and never written: a ticket that carries it needs no contact (src/objects/ticket.object.ts). */
const readOnly = { readable: true, editable: false };
const teamFields = { 'svc_ticket.submitted_name': readOnly, 'svc_ticket.submitted_company': readOnly, 'svc_ticket.submitted_contact': readOnly };

/**
 * Every member of the organization has this one, also without a position. ⛔ It gives no right on any object of this app: whoever
 * is not in the support team finds nothing.
 */
export const EverybodyPermissions = definePermissionSet({
  name: 'svc_everybody',
  label: 'Everybody',
  description: 'Gives nothing. Who works in the support team gets the position Agent or Team Lead.',
  isDefault: true,
  objects: {},
});

export const AgentPermissions = definePermissionSet({
  name: 'svc_agent',
  label: 'Agent',
  description: 'Logs, claims, answers, solves and closes tickets, keeps companies and contacts, and reads the ticket types and the ready answers.',
  objects: team,
  fields: teamFields,
  rowLevelSecurity: ownOnly,
  systemPermissions: [WorkOnTickets.name],
});

/** ⛔ No right over the system: no `systemPermissions`, and of the objects of the platform only the names of the queues, which *Change the owner* offers. */
export const TeamLeadPermissions = definePermissionSet({
  name: 'svc_team_lead',
  label: 'Team Lead',
  description: 'Does what an agent does, and gives a ticket to another person or queue, closes one as solved, opens a closed one again, and keeps the ready answers.',
  // `allowTransfer` brings the platform's *Change the owner*. ⛔ No `modifyAllRecords` and no sharing rule that lets somebody edit: people outside the
  // queue could then claim a ticket.
  objects: { ...team, svc_ticket: { ...keep, allowTransfer: true }, svc_canned_reply: keep, sys_queue: read },
  fields: teamFields,
  rowLevelSecurity: ownOnly,
  systemPermissions: [WorkOnTickets.name, LeadTheTeam.name],
});
