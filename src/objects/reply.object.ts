import { cel, P } from '@objectstack/spec';
import { ObjectSchema } from '@objectstack/spec/data';

/**
 * What the customer said, or what the team answered. The buttons of the ticket write it, and a hook moves the ticket (src/logic/reply.ts). Afterwards only
 * the text and the channel are changed: everything else is `readonly`. It closes with its ticket, as a `master_detail` of it.
 */
export const Reply = ObjectSchema.create({
  name: 'svc_reply',
  label: 'Reply',
  pluralLabel: 'Replies',
  description: 'What the customer said on a ticket, or what the support team answered.',
  icon: 'messages-square',
  color: 'blue',
  sharingModel: 'controlled_by_parent',
  // Whoever reads the ticket, and has the right on this object, changes the rows that their permission set admits: their own. The set decides, not the ticket.
  sharing: { controlledByParent: { writeRequiresMasterRead: true } },
  ownership: 'none',
  nameField: 'body',
  // ⛔ No comments, as on the ticket. No `create`: a reply comes from a button, also for the administrator.
  enable: { feeds: false, apiMethods: ['get', 'list', 'update', 'delete'] },
  // Nor by an import, which the page offers to an administrator otherwise and the server refuses.
  userActions: { import: false },
  highlightFields: ['body', 'direction', 'channel', 'happened_at', 'created_by'],
  searchableFields: ['body'],
  fields: {
    ticket: { type: 'master_detail', label: 'Ticket', reference: 'svc_ticket', required: true, readonlyWhen: P`true`, deleteBehavior: 'cascade' },
    body: { type: 'textarea', label: 'Text', required: true },
    direction: {
      type: 'select', label: 'From', required: true, readonly: true,
      options: [
        { value: 'customer', label: 'Customer', color: 'orange' },
        { value: 'team', label: 'Support Team', color: 'blue' },
      ],
    },
    channel: {
      type: 'select', label: 'Channel', required: true, defaultValue: 'telephone',
      options: [
        { value: 'telephone', label: 'Telephone' },
        { value: 'chat', label: 'Chat' },
        { value: 'mail', label: 'Mail' },
        { value: 'visit', label: 'In Person' },
      ],
    },
    happened_at: { type: 'datetime', label: 'Time', required: true, readonly: true, defaultValue: cel`now()` },
    still_ours: { type: 'boolean', label: 'Still Ours to Do', readonly: true, defaultValue: false },
  },
});
