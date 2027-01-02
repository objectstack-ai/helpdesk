import { ObjectSchema } from '@objectstack/spec/data';

/** A text that is given as an answer again and again. A team lead keeps them. *Log an Answer* copies the text (src/logic/reply.ts), so a later change reaches no reply. */
export const CannedReply = ObjectSchema.create({
  name: 'svc_canned_reply',
  label: 'Ready Answer',
  pluralLabel: 'Ready Answers',
  description: 'A text that the support team gives as an answer again and again.',
  icon: 'message-square-text',
  color: 'green',
  sharingModel: 'public_read_write',
  ownership: 'none',
  nameField: 'name',
  highlightFields: ['name', 'body'],
  searchableFields: ['name', 'body'],
  fields: {
    name: { type: 'text', label: 'Name', required: true, maxLength: 100, inlineHelpText: 'The team finds the answer by it. It is not part of the answer.' },
    body: { type: 'textarea', label: 'Text', required: true },
    active: { type: 'boolean', label: 'Active', defaultValue: true, inlineHelpText: 'Switch it off when the text no longer holds. It is not offered for an answer then.' },
  },
});
