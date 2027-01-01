import type { ActionContext } from '@objectstack/spec/ui';
import { holdOpenTicket, holdTicket, refuse } from './ticket.js';

// The buttons that close a ticket, open it again, and go on with a closed one. Who may press one is its `requiredPermissions`. Each button runs with the
// rights of the system, which the lock of a closed ticket lets pass, so the ticket and the person are checked here.

/** What the permission set of a team lead holds and that of an agent does not (src/security/capabilities.ts). */
const isLead = ({ user }: ActionContext<'svc_ticket'>) => user?.systemPermissions?.includes('svc_lead_the_team') === true;

const close = async (ctx: ActionContext<'svc_ticket'>, close_reason: 'solved' | 'duplicate' | 'invalid', duplicate_of: string | null) => {
  if (close_reason === 'solved' && !isLead(ctx)) throw refuse('ONLY_LEAD_CLOSES_AS_SOLVED');
  await ctx.api.transaction(async () => {
    if (duplicate_of) {
      // Both tickets in one step, which takes them in the order of their ids: two people who close each as the duplicate of the other do not wait for each other.
      const both = await ctx.api.object('svc_ticket').find({ where: { id: { $in: [ctx.recordId, duplicate_of] } }, fields: ['id', 'close_reason'], lockRows: true });
      const repeated = both.find(({ id }) => id === duplicate_of);
      if (!repeated) throw refuse('DUPLICATE_OF_DELETED');
      if (repeated.close_reason === 'duplicate') throw refuse('DUPLICATE_OF_DUPLICATE');
    }
    const { solved_at } = await holdOpenTicket(ctx.api, ctx.recordId);
    const closed_at = new Date().toISOString();
    // Only a ticket closed as solved has a solved time: that from before, or this moment.
    await ctx.api.object('svc_ticket').update({ id: ctx.recordId, status: 'closed', closed_at, close_reason, duplicate_of, solved_at: close_reason === 'solved' ? solved_at ?? closed_at : null });
  });
};

export async function closeTicket(input: { close_reason: 'solved' | 'duplicate' | 'invalid'; duplicate_of?: string | null }, ctx: ActionContext<'svc_ticket'>) {
  if ((input.close_reason === 'duplicate') !== !!input.duplicate_of) throw refuse('DUPLICATE_NEEDS_TICKET');
  if (input.duplicate_of && input.duplicate_of === ctx.recordId) throw refuse('DUPLICATE_OF_ITSELF');
  await close(ctx, input.close_reason, input.duplicate_of || null);
}

export async function closeOneOfSeveral({ close_reason }: { close_reason: 'solved' | 'invalid' }, ctx: ActionContext<'svc_ticket'>) {
  await close(ctx, close_reason, null);
}

export async function openAgain(_: unknown, ctx: ActionContext<'svc_ticket'>) {
  await ctx.api.transaction(async () => {
    const ticket = await holdTicket(ctx.api, ctx.recordId);
    if (ticket?.status === 'closed' && !isLead(ctx)) throw refuse('ONLY_LEAD_OPENS_CLOSED');
    if (!['solved', 'closed'].includes(ticket?.status ?? '')) throw refuse('TICKET_NOT_SOLVED');
    await ctx.api.object('svc_ticket').update({ id: ctx.recordId, status: 'open', solved_at: null, closed_at: null, close_reason: null, duplicate_of: null });
  });
}

/** The company is not handed over: it follows from the contact, who may have moved to another one since (ticketCreated). */
export async function createFollowUp({ subject, description }: { subject: string; description: string }, ctx: ActionContext<'svc_ticket'>) {
  return ctx.api.transaction(async () => {
    const before = await holdTicket(ctx.api, ctx.recordId);
    if (before?.status !== 'closed') throw refuse('TICKET_NOT_CLOSED');
    if (!before.contact) throw refuse('TICKET_WITHOUT_CONTACT');
    const { id } = await ctx.api.object('svc_ticket').insert({ subject, description, contact: before.contact, previous_ticket: ctx.recordId, owner_id: ctx.user?.id });
    return { id };
  });
}
