import type { HookContext } from '@objectstack/spec/data';
import type { ActionContext } from '@objectstack/spec/ui';

/** The queue of src/security/queues.ts, which holds everybody in the support team. */
export const DEFAULT_QUEUE = 'svc_support';
const IN_WORK = ['open', 'waiting'];

export type Api = Pick<ActionContext['api'], 'object'>;

export const refuse = (code: string) => Object.assign(new Error(code), { code });

/** Holds the ticket until what runs now is stored or refused. So a colleague who closes, solves or answers it at the same moment waits, or went first. */
export const holdTicket = (api: Api, id: string) =>
  api.object('svc_ticket').findOne({ where: { id }, fields: ['id', 'status', 'owner_id', 'contact', 'solved_at'], lockRows: true });

/** The same for whatever a closed ticket refuses. */
export const holdOpenTicket = async (api: Api, id: string) => {
  const ticket = await holdTicket(api, id);
  if (!ticket || ticket.status === 'closed') throw refuse('TICKET_CLOSED');
  return ticket;
};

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
  const ticket = await ctx.api.object('svc_ticket').findOne({ where: { id: previous.id }, fields: ['id', 'status'], lockRows: true });
  if (!IN_WORK.includes(ticket?.status ?? '')) throw refuse('TICKET_NOT_IN_WORK');
}
