import { P } from '@objectstack/spec';
import { defineHook } from '@objectstack/spec/data';
import { ticketChanged, ticketCreated, ticketWithoutQueue } from '../logic/ticket.js';

const COMPANY_NOT_OF_CONTACT = {
  message: 'This is not the company of the contact. Leave the company empty: it follows from the contact when you save.',
};

export const CreateTicket = defineHook({
  name: 'svc_ticket_create',
  label: 'A new ticket gets the company of its contact and the default queue',
  object: 'svc_ticket',
  events: ['beforeInsert'],
  refusals: { COMPANY_NOT_OF_CONTACT },
  handler: ticketCreated,
  capabilities: ['api.read'],
  timeoutMs: 5_000,
});

/** As the system: whoever creates a ticket may not choose its queue. */
export const GiveTicketQueue = defineHook({
  name: 'svc_ticket_queue',
  label: 'A ticket that no rule put into a queue goes to the default queue',
  object: 'svc_ticket',
  events: ['afterInsert'],
  condition: P`isBlank(record.queue)`,
  runAs: 'system',
  handler: ticketWithoutQueue,
  capabilities: ['api.write'],
  timeoutMs: 5_000,
});

export const ChangeTicket = defineHook({
  name: 'svc_ticket_change',
  label: 'A ticket keeps the company of its contact, and only one in work is put back',
  object: 'svc_ticket',
  events: ['beforeUpdate'],
  refusals: {
    COMPANY_NOT_OF_CONTACT,
    TICKET_NOT_IN_WORK: { message: 'Only an open ticket, or one that waits for the customer, can be put back.', status: 409 },
  },
  handler: ticketChanged,
  capabilities: ['api.read', 'api.write'], // it writes nothing: holding a ticket needs the right to
  timeoutMs: 5_000,
});
