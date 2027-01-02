import type { AppRecordWrite, HookContext } from '@objectstack/spec/data';
import type { ActionContext } from '@objectstack/spec/ui';

/** The queue of src/security/queues.ts, which holds everybody in the support team. */
export const DEFAULT_QUEUE = 'svc_support';
const IN_WORK = ['open', 'waiting'];

export type Api = Pick<ActionContext['api'], 'object'>;

export const refuse = (code: string) => Object.assign(new Error(code), { code });

const HELD = ['id', 'status', 'owner_id', 'contact', 'first_solved_at', 'solved_at', 'reopened_count', 'close_reason'] as const;

/**
 * Reads tickets and holds them until what runs now is stored or refused. So a colleague who closes, solves or answers one at the same moment waits, or
 * went first. Several are held in one step, in the order of their ids.
 *
 * PLATFORM-GAP objectstack-ai/objectstack#48213: the database of the cloud cannot hold a record and answers 501. There the tickets are read without.
 * Every other refusal goes through: 428 says that we forgot the transaction. Two people at the same moment then both pass the checks, and `changeTicket`
 * lets one of them through. What is left there until the platform holds records:
 * - Put back at the moment it is solved or closed, a ticket can end solved or closed without an owner, also with short transactions: the platform writes
 *   the owner, in none.
 * - Where `ctx.api.transaction` opens none, what was written first stays. A message, an answer or a note can come onto a ticket that was closed in that
 *   moment: the person is told that it is closed, the words are stored, and the time of the first answer can be missing. The same when the person is told
 *   `TICKET_BUSY`: the words are stored, and the ticket keeps its status and its times. Two tickets can each be closed as the duplicate of the other.
 * - A message, an answer or a note can outlive a ticket that the administrator deletes in that moment, also with short transactions.
 */
export const holdTickets = async (api: Api, ids: string[]) => {
  const tickets = api.object('svc_ticket');
  const query = { where: { id: { $in: ids } }, fields: [...HELD] };
  try {
    return await tickets.find({ ...query, lockRows: true });
  } catch (error) {
    const { code, status } = error as { code?: string; status?: number };
    if (code !== 'NOT_IMPLEMENTED' || status !== 501) throw error;
    return tickets.find(query);
  }
};

export const holdTicket = async (api: Api, id: string) => (await holdTickets(api, [id])).at(0);
type Held = Awaited<ReturnType<typeof holdTicket>>;
type Change = AppRecordWrite<'svc_ticket'> & { id?: never };

/** What a closed ticket refuses. */
export const whenOpen = (ticket: Held) => {
  if (!ticket || ticket.status === 'closed') throw refuse('TICKET_CLOSED');
  return ticket;
};
export const holdOpenTicket = async (api: Api, id: string) => whenOpen(await holdTicket(api, id));

const TRIES = 5;

/**
 * Looks at the ticket, and changes it as `decide` says, or not at all when that refuses. The write expects what was looked at: when a colleague has moved
 * the ticket since, it changes nothing, and `decide` is asked again about the ticket as it is now. That happens only where a ticket cannot be held.
 */
export const changeTicket = async (api: Api, id: string, decide: (ticket: Held) => Change | Promise<Change>) => {
  for (let tried = 0; tried < TRIES; tried++) {
    const ticket = await holdTicket(api, id);
    const change = await decide(ticket);
    try {
      // The count too: a ticket that was opened and solved again since has the status it had, and would be counted once for twice.
      const expect = { status: ticket?.status, owner_id: ticket?.owner_id ?? null, reopened_count: ticket?.reopened_count ?? null };
      await api.object('svc_ticket').update({ id, ...change }, { expect });
      return;
    } catch (error) {
      if ((error as { code?: string }).code !== 'CONCURRENT_UPDATE') throw error;
    }
  }
  throw refuse('TICKET_BUSY');
};

/**
 * What a ticket that is not solved any more keeps of it. A ticket solved before version 0.3.0 has no first time yet: it takes `solved_at`, before that is
 * cleared.
 */
export const noLongerSolved = (ticket: Held) => ({ solved_at: null, first_solved_at: ticket?.first_solved_at ?? ticket?.solved_at ?? null });

/** What a ticket takes that was solved or closed and is in work again, by the button or by a message of the customer. */
export const openedAgain = (ticket: Held) => ({ ...noLongerSolved(ticket), reopened_count: (ticket?.reopened_count ?? 0) + 1 });

/** The company follows from the contact when it is empty, and is never another one than the contact's. */
const companyOf = async (ctx: HookContext<'svc_ticket'>, contact?: string | null, company?: string | null) => {
  if (!contact) return company ?? null;
  const person = await ctx.api.object('svc_contact').findOne({ where: { id: contact }, fields: ['id', 'customer'] });
  const theirs = person?.customer ?? null;
  if (company && company !== theirs) throw refuse('COMPANY_NOT_OF_CONTACT');
  return theirs;
};

/**
 * A new ticket. One that somebody owns from the start gets the default queue as well, so that it can be put back. One without an owner is left to the
 * assignment rules, among them those of the administrator, and they only look at a ticket without a queue.
 */
export async function ticketCreated(ctx: HookContext<'svc_ticket', 'beforeInsert'>) {
  const { input } = ctx;
  input.customer = await companyOf(ctx, input.contact, input.customer);
  if (input.owner_id && !input.queue) input.queue = DEFAULT_QUEUE;
}

/** A rule of the administrator that names a person, or a queue that is gone, leaves a ticket without a queue. Nobody could put it back or claim it. */
export async function ticketWithoutQueue(ctx: HookContext<'svc_ticket', 'afterInsert'>) {
  await ctx.api.object('svc_ticket').update({ id: ctx.result.id, queue: DEFAULT_QUEUE });
}

export async function ticketChanged(ctx: HookContext<'svc_ticket', 'beforeUpdate'>) {
  const { input, previous } = ctx;
  const given = <Field extends 'contact' | 'customer'>(field: Field) => (field in input ? input[field] : previous[field]) ?? null;
  const contact = given('contact');
  const company = given('customer');
  const sameCompany = company === (previous.customer ?? null);
  // A write may send back what it did not change. Then nothing follows: a contact who moved to another company since leaves their old tickets as they are.
  if (contact !== (previous.contact ?? null) || !sameCompany) {
    // The company of the contact before gives way to that of a new one. Without a contact there is nothing to follow, and the company stays.
    input.customer = await companyOf(ctx, contact, contact && sameCompany ? null : company);
  }
  if ('queue' in input && !input.queue) input.queue = DEFAULT_QUEUE;
  // A ticket that stays in its queue and loses its owner is put back. Into another queue it is given, which a team lead may do with a solved one too.
  const staysInQueue = !('queue' in input) || input.queue === previous.queue;
  const putBack = 'owner_id' in input && !input.owner_id && previous.owner_id && staysInQueue;
  if (!putBack) return;
  // A colleague may be solving it at this moment: hold the ticket, and look at its status as it is then.
  const ticket = await holdTicket(ctx.api, previous.id);
  if (!IN_WORK.includes(ticket?.status ?? '')) throw refuse('TICKET_NOT_IN_WORK');
}
