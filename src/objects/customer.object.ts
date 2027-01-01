import { ObjectSchema } from '@objectstack/spec/data';

/** A company whose people ask. The tickets of the company and of each contact are added with the ticket. */
export const Customer = ObjectSchema.create({
  name: 'hd_customer',
  label: 'Company',
  pluralLabel: 'Companies',
  description: 'A company whose people ask the support team.',
  icon: 'building-2',
  color: 'blue',
  sharingModel: 'public_read_write',
  ownership: 'none',
  nameField: 'name',
  highlightFields: ['name'],
  searchableFields: ['name'],
  relatedLists: [{ list: 'hd_contact', columns: ['name', 'phone', 'chat_account', 'active'] }],
  fields: {
    name: { type: 'text', label: 'Name', required: true, maxLength: 200 },
    remarks: { type: 'textarea', label: 'Remarks' },
    active: { type: 'boolean', label: 'Active', defaultValue: true, inlineHelpText: 'Switch it off when the company is no longer a customer. It is not offered for a contact then.' },
  },
});
