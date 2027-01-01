import { defineHook } from '@objectstack/spec/data';
import { TICKET_CLOSED } from '../messages.js';
import { replyCreated, replyDeletedOrRestored } from '../logic/reply.js';

// Both run as the system: the status and the times of a ticket are `readonly` for everybody else.

export const MoveTicket = defineHook({
  name: 'hd_reply_create',
  label: 'A reply moves its ticket, and a closed ticket takes none',
  object: 'hd_reply',
  events: ['afterInsert'],
  runAs: 'system',
  refusals: { TICKET_CLOSED },
  handler: replyCreated,
  capabilities: ['api.read', 'api.write'],
  timeoutMs: 10_000,
});

export const KeepFirstAnswer = defineHook({
  name: 'hd_reply_first_answer',
  label: 'The first answer of a ticket is the earliest there is',
  object: 'hd_reply',
  events: ['afterDelete', 'afterRestore'],
  runAs: 'system',
  refusals: { TICKET_CLOSED },
  handler: replyDeletedOrRestored,
  capabilities: ['api.read', 'api.write'],
  timeoutMs: 10_000,
});
