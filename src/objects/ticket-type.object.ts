import { ObjectSchema } from '@objectstack/spec/data';

/** What a ticket is about, such as a fault or a question. The team reads them, and the administrator keeps them. */
export const TicketType = ObjectSchema.create({
  name: 'svc_ticket_type',
  label: 'Ticket Type',
  pluralLabel: 'Ticket Types',
  description: 'What a ticket is about, such as a fault or a question.',
  icon: 'tags',
  color: 'purple',
  sharingModel: 'public_read',
  ownership: 'none',
  nameField: 'name',
  highlightFields: ['name', 'description'],
  searchableFields: ['name', 'description'],
  fields: {
    name: { type: 'text', label: 'Name', required: true, maxLength: 100 },
    description: { type: 'text', label: 'Description', maxLength: 255 },
    sort_order: { type: 'number', label: 'Sort Order', inlineHelpText: 'The lowest number comes first.' },
  },
});
