import { P } from '@objectstack/spec';
import { ObjectSchema } from '@objectstack/spec/data';

/** What only the support team may read. ⛔ Never a mark on a reply: whoever has no right on this object finds no note anywhere. */
export const Note = ObjectSchema.create({
  name: 'svc_note',
  label: 'Internal Note',
  pluralLabel: 'Internal Notes',
  description: 'What only the support team may read on a ticket.',
  icon: 'sticky-note',
  color: 'amber',
  sharingModel: 'controlled_by_parent',
  // Whoever reads the ticket, and has the right on this object, changes the rows that their permission set admits: their own. The set decides, not the ticket.
  sharing: { controlledByParent: { writeRequiresMasterRead: true } },
  ownership: 'none',
  nameField: 'body',
  // ⛔ No comments, as on the ticket. No `create`: a note comes from a button, also for the administrator.
  enable: { feeds: false, apiMethods: ['get', 'list', 'update', 'delete'] },
  // Nor by an import, which the page offers to an administrator otherwise and the server refuses.
  userActions: { import: false },
  highlightFields: ['body', 'created_by', 'created_at'],
  searchableFields: ['body'],
  fields: {
    ticket: { type: 'master_detail', label: 'Ticket', reference: 'svc_ticket', required: true, readonlyWhen: P`true`, deleteBehavior: 'cascade' },
    body: { type: 'textarea', label: 'Text', required: true },
  },
});
