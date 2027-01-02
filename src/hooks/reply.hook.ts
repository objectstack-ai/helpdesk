import { defineHook } from '@objectstack/spec/data';
import { TICKET_BUSY, TICKET_CLOSED } from '../messages.js';
import { replyCreated, replyDeletedOrRestored, replyLeavesOrReturns } from '../logic/reply.js';

// All three run as the system: the status and the times of a ticket are `readonly` for everybody else.

export const MoveTicket = defineHook({
  name: 'svc_reply_create',
  label: 'A reply moves its ticket, and a closed ticket takes none',
  object: 'svc_reply',
  events: ['afterInsert'],
  runAs: 'system',
  refusals: { TICKET_CLOSED, TICKET_BUSY },
  handler: replyCreated,
  capabilities: ['api.read', 'api.write'],
  timeoutMs: 10_000,
});

export const CheckTicketOfReply = defineHook({
  name: 'svc_reply_check_ticket',
  label: 'A closed ticket loses no reply, and gets none back',
  object: 'svc_reply',
  events: ['beforeDelete', 'beforeRestore'],
  runAs: 'system',
  refusals: { TICKET_CLOSED },
  handler: replyLeavesOrReturns,
  capabilities: ['api.read', 'api.write'], // it writes nothing: holding a ticket needs the right to
  timeoutMs: 10_000,
});

export const KeepFirstAnswer = defineHook({
  name: 'svc_reply_first_answer',
  label: 'The first answer of a ticket is the earliest there is',
  object: 'svc_reply',
  events: ['afterDelete', 'afterRestore'],
  runAs: 'system',
  handler: replyDeletedOrRestored,
  capabilities: ['api.read', 'api.write'],
  timeoutMs: 10_000,
});
