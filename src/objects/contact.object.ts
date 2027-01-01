import { ObjectSchema } from '@objectstack/spec/data';

/** A person who asks. A contact is a record, and nobody signs in with it. */
export const Contact = ObjectSchema.create({
  name: 'svc_contact',
  label: 'Contact',
  pluralLabel: 'Contacts',
  description: 'A person who asks the support team, with or without a company.',
  icon: 'contact',
  color: 'green',
  sharingModel: 'public_read_write',
  ownership: 'none',
  nameField: 'name',
  highlightFields: ['name', 'customer', 'phone', 'chat_account'],
  relatedLists: [{ list: 'svc_ticket', columns: ['ticket_number', 'subject', 'status', 'owner_id'] }],
  // What a caller says or a screen shows of them, so that nobody is entered twice.
  searchableFields: ['name', 'phone', 'chat_account', 'email'],
  fields: {
    name: { type: 'text', label: 'Name', required: true, maxLength: 200 },
    customer: {
      type: 'lookup', label: 'Company', reference: 'svc_customer', deleteBehavior: 'restrict', lookupFilters: [{ field: 'active', operator: 'eq', value: true }],
      inlineHelpText: 'Leave it empty for a person without a company.',
    },
    // PLATFORM-GAP objectstack-ai/objectstack#47583: search misses a number typed with dashes or brackets. This help and the manual ask for digits until then.
    phone: { type: 'phone', label: 'Telephone', inlineHelpText: 'Digits only, with + for the country: +12025550112. Search finds it then.' },
    chat_account: { type: 'text', label: 'Chat Account', maxLength: 100, inlineHelpText: 'The name or number they write from in a chat.' },
    email: { type: 'email', label: 'Mail Address' },
    remarks: { type: 'textarea', label: 'Remarks' },
    active: { type: 'boolean', label: 'Active', defaultValue: true, inlineHelpText: 'Switch it off when this person no longer asks.' },
  },
});
