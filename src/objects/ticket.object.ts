import { F, P } from '@objectstack/spec';
import { ObjectSchema } from '@objectstack/spec/data';

/** The form for an edit still shows those of the contact from before when somebody chooses another one. */
const OF_SAVED_CONTACT = 'Follows from the contact when you save. The form shows the one from before until then.';

/**
 * One question of a customer, from the asking to the solution. What a button or the app writes is `readonly`: the platform drops such a value from a
 * direct write. Who has the ticket is the platform's `owner_id`, and where it waits is its `queue`.
 */
export const Ticket = ObjectSchema.create({
  name: 'svc_ticket',
  label: 'Ticket',
  pluralLabel: 'Tickets',
  description: 'One question of a customer, from the asking to the solution.',
  icon: 'life-buoy',
  color: 'orange',
  sharingModel: 'public_read_write',
  nameField: 'display_title',
  // Buttons move the status. Without this the page offers a menu for it.
  stageField: false,
  // Nobody changes a closed ticket. A button that opens it again runs with the rights of the system.
  closedStates: { status: ['closed'] },
  // ⛔ No comments: somebody without any right on the notes of the team would read them there. The team writes notes.
  enable: { files: true, feeds: false },
  highlightFields: ['ticket_number', 'subject', 'status', 'owner_id'],
  searchableFields: ['ticket_number', 'subject', 'description'],
  // ⛔ No `actionLayout`: a button it pins stands before the platform's *Claim*, which has to be the first. The `order` of the buttons places them (src/actions/).
  // PLATFORM-GAP objectstack-ai/objectstack#47644: a related list takes names of columns only, no width and no wrapped lines. The text of a reply is cut to
  // one line, and the columns after *From* need scrolling sideways at 1280.
  relatedLists: [
    { list: 'svc_reply', columns: ['body', 'direction', 'happened_at', 'channel', 'created_by'] },
    { list: 'svc_note', columns: ['body', 'created_by', 'created_at'] },
    'sys_attachment',
    // Who else asked the same, with the number to call each of them back.
    { list: 'svc_ticket.duplicate_of', label: 'Duplicates', columns: ['ticket_number', 'contact', 'contact_phone', 'subject', 'created_at'] },
    { list: 'svc_ticket.previous_ticket', label: 'Follow-Up Tickets', columns: ['ticket_number', 'subject', 'status', 'created_at'] },
    'sys_activity',
  ],
  // The order of a new ticket too, which leaves out what nobody enters there: contact and question come first.
  fieldGroups: [
    { key: 'question', label: 'Question', fields: ['status', 'contact', 'contact_phone', 'contact_chat_account', 'customer', 'subject', 'description'] },
    // PLATFORM-GAP objectstack-ai/objectstack#48380: the page leaves out an empty field, and a lookup takes no word for "empty". So a ticket that nobody has
    // shows no line *Owner* instead of saying so.
    { key: 'handling', label: 'Handling', fields: ['owner_id', 'priority', 'ticket_type', 'source'] },
    {
      key: 'sender', label: 'From the Web Form, Not Verified',
      fields: ['submitted_name', 'submitted_company', 'submitted_contact'],
      visibleWhen: P`has(record.submitted_name) && !isBlank(record.submitted_name)`,
    },
    {
      key: 'course',
      label: 'Timeline',
      fields: ['ticket_number', 'display_title', 'created_at', 'first_replied_at', 'first_solved_at', 'solved_at', 'reopened_count', 'closed_at', 'close_reason', 'duplicate_of', 'previous_ticket'],
    },
  ],
  fields: {
    ticket_number: { type: 'autonumber', label: 'Ticket Number', format: '{000000}' },
    display_title: { type: 'formula', label: 'Ticket', returnType: 'text', expression: F`record.ticket_number + ' ' + record.subject` },
    subject: { type: 'text', label: 'Subject', required: true, maxLength: 200 },
    description: { type: 'textarea', label: 'Question', required: true },
    contact: {
      type: 'lookup', label: 'Contact', reference: 'svc_contact', deleteBehavior: 'restrict', lookupFilters: [{ field: 'active', operator: 'eq', value: true }],
      // Only the public form writes `submitted_name`: the permission sets keep the team from it, so nobody gets around this by typing a name there.
      requiredWhen: P`!has(record.submitted_name) || isBlank(record.submitted_name)`,
    },
    customer: {
      type: 'lookup', label: 'Company', reference: 'svc_customer', deleteBehavior: 'restrict',
      showOnCreate: false,
      inlineHelpText: 'Follows from the contact when you save. The form shows the company from before until then.',
    },
    // To call back without leaving the ticket. Read from the contact each time with the rights of the reader, and ⛔ never copied onto the ticket: whoever may not
    // read the contact, or that field of it, gets nothing here either.
    contact_phone: { type: 'formula', label: 'Telephone', returnType: 'text', expression: F`record.contact.phone`, inlineHelpText: OF_SAVED_CONTACT },
    contact_chat_account: { type: 'formula', label: 'Chat Account', returnType: 'text', expression: F`record.contact.chat_account`, inlineHelpText: OF_SAVED_CONTACT },
    ticket_type: { type: 'lookup', label: 'Type', reference: 'svc_ticket_type', deleteBehavior: 'restrict' },
    priority: {
      type: 'select', label: 'Priority', required: true, defaultValue: 'normal',
      options: [
        { value: 'low', label: 'Low', color: 'gray' },
        { value: 'normal', label: 'Normal', color: 'blue' },
        { value: 'high', label: 'High', color: 'orange' },
        { value: 'urgent', label: 'Urgent', color: 'red' },
      ],
    },
    // PLATFORM-GAP objectstack-ai/objectstack#48381: an import drops a status without a word, and the ticket is open. The manual says it until then.
    status: {
      type: 'select', label: 'Status', readonly: true, defaultValue: 'open',
      options: [
        { value: 'open', label: 'Open', color: 'orange' },
        { value: 'waiting', label: 'Waiting for Customer', color: 'blue' },
        { value: 'solved', label: 'Solved', color: 'green' },
        { value: 'closed', label: 'Closed', color: 'gray' },
      ],
    },
    source: {
      type: 'select', label: 'Source', required: true, defaultValue: 'telephone',
      // A web form is not among them until there is one (#19). Keeping it and not offering it does not work: the server refuses it from the sample data too.
      options: [
        { value: 'telephone', label: 'Telephone' },
        { value: 'chat', label: 'Chat' },
        { value: 'mail', label: 'Mail' },
        { value: 'visit', label: 'In Person' },
      ],
    },
    first_replied_at: { type: 'datetime', label: 'First Answer', readonly: true },
    // Never cleared, as `reopened_count` is not. `solved_at` goes when the ticket is in work again.
    first_solved_at: { type: 'datetime', label: 'First Solved At', readonly: true },
    solved_at: { type: 'datetime', label: 'Solved At', readonly: true },
    reopened_count: { type: 'number', label: 'Opened Again', scale: 0, min: 0, defaultValue: 0, readonly: true },
    closed_at: { type: 'datetime', label: 'Closed At', readonly: true },
    close_reason: {
      type: 'select', label: 'Reason for Closing', readonly: true,
      options: [
        { value: 'solved', label: 'Solved' },
        { value: 'duplicate', label: 'Duplicate' },
        { value: 'invalid', label: 'Invalid' },
      ],
    },
    duplicate_of: {
      type: 'lookup', label: 'Duplicate Of', reference: 'svc_ticket', deleteBehavior: 'restrict', readonly: true,
      // Who asked and when tell two tickets about the same thing apart. They come before the title, which is as wide as the longest subject and would push them
      // out of sight on a phone. The title holds the number already.
      // PLATFORM-GAP objectstack-ai/objectstack#48411: behind a long subject the dropdown shows neither. The table under *Browse all records* does.
      // PLATFORM-GAP objectstack-ai/objectstack#48412: the tickets of the same contact cannot come first.
      // PLATFORM-GAP objectstack-ai/objectstack#48429: a click on the heading *Ticket*, a formula, puts an error in the place of the table.
      lookupColumns: ['contact', 'created_at', 'display_title', 'status'],
      requiredWhen: P`record.close_reason == 'duplicate'`,
    },
    previous_ticket: { type: 'lookup', label: 'Previous Ticket', reference: 'svc_ticket', readonly: true },
    // What the sender of the public form typed about themselves. Nobody verified it, and nothing is matched by it.
    submitted_name: { type: 'text', label: 'Name Entered', maxLength: 200, showOnCreate: false },
    submitted_company: { type: 'text', label: 'Company Entered', maxLength: 200, showOnCreate: false },
    submitted_contact: { type: 'text', label: 'Telephone or Chat Entered', maxLength: 200, showOnCreate: false },
  },
});
