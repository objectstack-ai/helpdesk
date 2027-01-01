import type { HookContext } from '@objectstack/spec/data';
import type { ActionContext } from '@objectstack/spec/ui';
import { holdOpenTicket, holdTicket, refuse, type Api } from './ticket.js';

type Way = 'telephone' | 'chat' | 'mail' | 'visit';

/** The earliest time noted on an answer of the team, or nothing when there is none left. */
const firstAnswer = async (api: Api, ticket: string) => {
  const answer = await api.object('svc_reply').findOne({ where: { ticket, direction: 'team' }, orderBy: [{ field: 'happened_at', order: 'asc' }], fields: ['id', 'happened_at'] });
  return answer?.happened_at ?? null;
};

/** What a new reply does to its ticket, whoever writes it: a button today, the portal and mail later. */
export async function replyCreated(ctx: HookContext<'svc_reply', 'afterInsert'>) {
  // The demo data is the end of a story: its tickets carry their status and times already, and some are closed.
  if (ctx.session?.isSystem && ctx.session.skipTriggers) return;
  const { ticket, direction, still_ours } = ctx.result;
  await holdOpenTicket(ctx.api, ticket);
  const moved = direction === 'team'
    ? { status: still_ours ? 'open' as const : 'waiting' as const, first_replied_at: await firstAnswer(ctx.api, ticket) }
    : { status: 'open' as const };
  await ctx.api.object('svc_ticket').update({ id: ticket, solved_at: null, ...moved });
}

/**
 * The status stays when an answer is deleted, or comes back from the recycle bin. The time of the first one is then that of the earliest there is. Both
 * are refused on a closed ticket, also when a colleague closes it at this moment: whoever holds the ticket first goes first.
 */
export async function replyDeletedOrRestored(ctx: HookContext<'svc_reply', 'afterDelete'> | HookContext<'svc_reply', 'afterRestore'>) {
  const { ticket, direction } = ctx.event === 'afterRestore' ? ctx.result : ctx.previous;
  const held = await holdTicket(ctx.api, ticket);
  if (!held) return; // it is deleted itself, with its replies
  // The system removes the demo data, closed tickets included, and the lock lets it pass too.
  if (held.status === 'closed' && !ctx.session?.isSystem) throw refuse('TICKET_CLOSED');
  if (direction === 'team') await ctx.api.object('svc_ticket').update({ id: ticket, first_replied_at: await firstAnswer(ctx.api, ticket) });
}

// The buttons. Who may press one is its `requiredPermissions`; the ticket is checked here, because a button runs with the rights of the system.

export async function logAnswer({ body, channel, still_ours }: { body: string; channel: Way; still_ours?: boolean }, ctx: ActionContext<'svc_ticket'>) {
  await ctx.api.transaction(async () => {
    if (!(await holdOpenTicket(ctx.api, ctx.recordId)).owner_id) throw refuse('NOBODY_HAS_TICKET');
    await ctx.api.object('svc_reply').insert({ ticket: ctx.recordId, direction: 'team', body, channel, still_ours: still_ours === true });
  });
}

export async function logMessage({ body, channel }: { body: string; channel: Way }, ctx: ActionContext<'svc_ticket'>) {
  await ctx.api.transaction(async () => {
    await holdOpenTicket(ctx.api, ctx.recordId);
    await ctx.api.object('svc_reply').insert({ ticket: ctx.recordId, direction: 'customer', body, channel });
  });
}

export async function addNote({ body }: { body: string }, ctx: ActionContext<'svc_ticket'>) {
  await ctx.api.transaction(async () => {
    await holdOpenTicket(ctx.api, ctx.recordId);
    await ctx.api.object('svc_note').insert({ ticket: ctx.recordId, body });
  });
}

export async function markSolved(_: unknown, ctx: ActionContext<'svc_ticket'>) {
  await ctx.api.transaction(async () => {
    const { status, owner_id } = await holdOpenTicket(ctx.api, ctx.recordId);
    if (status === 'solved') throw refuse('TICKET_SOLVED');
    if (!owner_id) throw refuse('NOBODY_HAS_TICKET');
    await ctx.api.object('svc_ticket').update({ id: ctx.recordId, status: 'solved', solved_at: new Date().toISOString() });
  });
}
