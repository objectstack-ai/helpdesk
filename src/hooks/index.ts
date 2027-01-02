// The hooks in this directory. objectstack.config.ts hands every export of this file to the stack, and a hook file this index does not
// export is never loaded.
export { CheckTicketOfReply, KeepFirstAnswer, MoveTicket } from './reply.hook.js';
export { ChangeTicket, CreateTicket, GiveTicketQueue } from './ticket.hook.js';
