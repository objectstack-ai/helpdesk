import { defineHook } from '@objectstack/spec/data';
import { TICKET_CLOSED } from '../messages.js';
import { replyCreated, replyDeleted } from '../logic/reply.js';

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

export const FirstAnswerAfterDelete = defineHook({
  name: 'hd_reply_delete',
  label: 'The first answer of a ticket is the earliest one left',
  object: 'hd_reply',
  events: ['afterDelete'],
  runAs: 'system',
  handler: replyDeleted,
  capabilities: ['api.read', 'api.write'],
  timeoutMs: 10_000,
});
