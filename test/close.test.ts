import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// Closing a ticket, what a closed one still lets somebody do, opening it again, and the ticket that follows it, on the demo company. What happens when two
// people press at once is in test/postgres/close.test.ts.
type Person = { token: string; id: string };
const DENIED = { status: 403, code: 'PERMISSION_DENIED' };
const CLOSED = { status: 409, code: 'TICKET_CLOSED' };
const LOCKED = { status: 409, code: 'RECORD_LOCKED' };
const ONLY_LEAD = { status: 403, code: 'ONLY_LEAD_CLOSES_AS_SOLVED' };
const SOLVED_AT = '2026-06-01T10:00:00.000Z';

let stack: VerifyStack;
let admin: Person;
let agent: Person;
let colleague: Person;
let lead: Person;
let nobody: Person;
let adminAsAgent: Person;
let adminAsLead: Person;
let clara: Record<string, any>;
let other: string; // the ticket that a duplicate repeats

const ask = async ({ token }: Person, method: string, path: string, body?: unknown) => {
  const response = await stack.apiAs(token, method, path, body);
  const json: any = await response.json();
  const error = typeof json.error === 'object' ? json.error : json;
  return { status: response.status, code: error.declaredCode ?? error.code, data: json.data ?? json };
};
const list = async (who: Person, object: string, query = '') => (await ask(who, 'GET', `/data/${object}${query}`)).data.records as Record<string, any>[];
const add = async (who: Person, object: string, values: object) => {
  const answer = await ask(who, 'POST', `/data/${object}`, values);
  expect(answer.status, JSON.stringify(answer.data)).toBe(201);
  return answer.data.record as Record<string, any>;
};
const press = (who: Person, button: string, ticket: string, params: object = {}) => ask(who, 'POST', `/actions/svc_ticket/${button}/${ticket}`, { params });
const done = async (answer: ReturnType<typeof press>) => {
  const { status, data } = await answer;
  expect(status, JSON.stringify(data)).toBe(200);
  return data;
};
const read = async (id: string) => (await ask(admin, 'GET', `/data/svc_ticket/${id}`)).data.record as Record<string, any>;
const log = async (who: Person = agent, values: object = {}) =>
  (await add(who, 'svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact: clara.id, ...values })).id as string;
/** The app itself, for what no button brings about: an old solved time, and a ticket without a contact. */
const theApp = async () => [await stack.kernel.getServiceAsync<any>('objectql'), { context: { isSystem: true, tenantId: (await stack.contextFor(admin.token)).tenantId } }] as const;
const ANSWER = { body: 'Please try another socket.', channel: 'mail' };

const ticketThat = async (status: 'open' | 'waiting' | 'solved' | 'closed', has: 'owner' | 'nobody' = 'owner') => {
  const id = await log();
  if (status === 'waiting') await done(press(agent, 'svc_log_answer', id, ANSWER));
  const [data, options] = await theApp();
  if (has === 'nobody') await data.update('svc_ticket', { id, owner_id: null }, options);
  if (status === 'solved') await data.update('svc_ticket', { id, status, solved_at: SOLVED_AT }, options);
  if (status === 'closed') await done(press(lead, 'svc_close', id, { close_reason: 'solved' }));
  return id;
};

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  const person = async (token: string) => ({ token, id: (await stack.contextFor(token)).userId! });
  admin = await person(await stack.signIn());
  const join = async (name: string, position?: string, administers = false) => {
    const joined = await person(await stack.signUp(`${name}@example.com`));
    const valid_until = new Date(Date.now() + 86_400_000).toISOString();
    if (administers) await add(admin, 'sys_user_permission_set', { user_id: joined.id, permission_set: 'admin_full_access', valid_until, reason: 'Helps out today' });
    if (position) await add(admin, 'sys_user_position', { user_id: joined.id, position });
    return joined;
  };
  agent = await join('agent', 'svc_agent');
  colleague = await join('colleague', 'svc_agent');
  lead = await join('lead', 'svc_team_lead');
  nobody = await join('nobody');
  adminAsAgent = await join('admin-agent', 'svc_agent', true);
  adminAsLead = await join('admin-lead', 'svc_team_lead', true);
  clara = (await list(admin, 'svc_contact', '?search=Clara'))[0];
  other = await log();
});
afterAll(() => stack?.stop());

const REASONS = { solved: () => ({}), duplicate: () => ({ duplicate_of: other }), invalid: () => ({}) };
const WHO = [
  ['an agent', () => colleague, ['duplicate', 'invalid']],
  ['a lead', () => lead, ['solved', 'duplicate', 'invalid']],
  ['an administrator with the position of an agent', () => adminAsAgent, ['duplicate', 'invalid']],
  ['an administrator with the position of a lead', () => adminAsLead, ['solved', 'duplicate', 'invalid']],
] as const;

describe.each(WHO)('%s closes a ticket of somebody else or of nobody', (_, who, allowed) => {
  it.each([['open', 'owner'], ['open', 'nobody'], ['waiting', 'owner'], ['solved', 'owner'], ['solved', 'nobody']] as const)('that is %s and has: %s', async (status, has) => {
    for (const [close_reason, more] of Object.entries(REASONS)) {
      const id = await ticketThat(status, has);
      const before = await read(id);
      const from = Date.now();
      const answer = await press(who(), 'svc_close', id, { close_reason, ...more() });
      const after = await read(id);
      if (!(allowed as readonly string[]).includes(close_reason)) {
        expect(answer, close_reason).toMatchObject(ONLY_LEAD);
        expect(after, close_reason).toEqual(before);
        continue;
      }
      expect(answer.status, `${close_reason} ${JSON.stringify(answer.data)}`).toBe(200);
      expect(after, close_reason).toMatchObject({
        status: 'closed', close_reason, duplicate_of: close_reason === 'duplicate' ? other : null, owner_id: before.owner_id, first_replied_at: before.first_replied_at,
      });
      expect(Date.parse(after.closed_at)).toBeGreaterThanOrEqual(from - 1000);
      expect(Date.parse(after.closed_at)).toBeLessThanOrEqual(Date.now() + 1000);
      // Solved before: that time stays. Closed as solved without it: the closing time. With another reason it was not solved.
      expect(after.solved_at, close_reason).toBe(close_reason !== 'solved' ? null : status === 'solved' ? SOLVED_AT : after.closed_at);
    }
  });
});

describe('the reason', () => {
  it('is needed, and "duplicate" needs the ticket that is repeated, which no other reason takes', async () => {
    const id = await ticketThat('open');
    const before = await read(id);
    for (const params of [{}, { close_reason: '' }, { close_reason: 'boring' }]) expect((await press(lead, 'svc_close', id, params)).status, JSON.stringify(params)).toBe(400);
    for (const params of [{ close_reason: 'duplicate' }, { close_reason: 'duplicate', duplicate_of: null }, { close_reason: 'invalid', duplicate_of: other }, { close_reason: 'solved', duplicate_of: other }]) {
      expect(await press(lead, 'svc_close', id, params), JSON.stringify(params)).toMatchObject({ status: 400, code: 'DUPLICATE_NEEDS_TICKET' });
    }
    expect(await press(lead, 'svc_close', id, { close_reason: 'duplicate', duplicate_of: id })).toMatchObject({ status: 400, code: 'DUPLICATE_OF_ITSELF' });
    expect((await press(lead, 'svc_close', id, { close_reason: 'duplicate', duplicate_of: 'not-a-ticket' })).status).toBeGreaterThanOrEqual(400);
    for (const more of [{ closed_at: SOLVED_AT }, { status: 'open' }]) expect((await press(lead, 'svc_close', id, { close_reason: 'solved', ...more })).status).toBe(400);
    expect(await read(id)).toEqual(before);
  });
});

it('a ticket that is itself closed as a duplicate is not repeated, until a lead opens it again', async () => {
  const [first, second, third] = [await log(), await log(), await log()];
  await done(press(agent, 'svc_close', second, { close_reason: 'duplicate', duplicate_of: first }));
  const before = await read(third);
  for (const who of [agent, lead, adminAsLead]) {
    expect(await press(who, 'svc_close', third, { close_reason: 'duplicate', duplicate_of: second })).toMatchObject({ status: 409, code: 'DUPLICATE_OF_DUPLICATE' });
    expect(await press(who, 'svc_close', first, { close_reason: 'duplicate', duplicate_of: second })).toMatchObject({ status: 409, code: 'DUPLICATE_OF_DUPLICATE' });
  }
  expect(await read(third)).toEqual(before);
  await done(press(lead, 'svc_open_again', second));
  await done(press(agent, 'svc_close', third, { close_reason: 'duplicate', duplicate_of: second }));
  // One closed for another reason can be repeated.
  await done(press(lead, 'svc_close', second, { close_reason: 'solved' }));
  await done(press(agent, 'svc_close', first, { close_reason: 'duplicate', duplicate_of: second }));
});

it('a ticket that a closed duplicate names is not deleted, until a lead opens the duplicate again', async () => {
  const [repeated, duplicate] = [await log(), await log()];
  await done(press(agent, 'svc_close', duplicate, { close_reason: 'duplicate', duplicate_of: repeated }));
  expect(await ask(admin, 'DELETE', `/data/svc_ticket/${repeated}`)).toMatchObject({ status: 409, code: 'DELETE_RESTRICTED' });
  expect(await read(duplicate)).toMatchObject({ status: 'closed', duplicate_of: repeated });
  await done(press(lead, 'svc_open_again', duplicate));
  expect((await ask(admin, 'DELETE', `/data/svc_ticket/${repeated}`)).status).toBe(200);
  for (const who of [agent, lead]) {
    const answer = await press(who, 'svc_close', duplicate, { close_reason: 'duplicate', duplicate_of: repeated });
    expect(answer.status, JSON.stringify(answer)).toBeGreaterThanOrEqual(400);
  }
  expect(await read(duplicate)).toMatchObject({ status: 'open' });
});

it('closing without naming a ticket is refused, and not as a ticket that repeats itself', async () => {
  const answer = await ask(lead, 'POST', '/actions/svc_ticket/svc_close', { params: { close_reason: 'invalid' } });
  expect(answer.status, JSON.stringify(answer)).toBe(400);
  expect(answer.code).not.toBe('DUPLICATE_OF_ITSELF');
});

describe('several tickets chosen in the list', () => {
  const closeSeveral = (who: Person, ids: string[], params: object) => Promise.all(ids.map((id) => press(who, 'svc_close_several', id, params)));

  it('are closed as invalid by an agent, and as solved or invalid by a lead', async () => {
    for (const [who, close_reason] of [[agent, 'invalid'], [lead, 'solved'], [lead, 'invalid']] as const) {
      const ids = [await ticketThat('open'), await ticketThat('waiting', 'nobody'), await ticketThat('solved')];
      for (const { status, data } of await closeSeveral(who, ids, { close_reason })) expect(status, JSON.stringify(data)).toBe(200);
      for (const id of ids) expect(await read(id)).toMatchObject({ status: 'closed', close_reason, duplicate_of: null });
    }
  });

  it('are closed as solved by no agent, and as duplicate by nobody', async () => {
    const ids = [await ticketThat('open'), await ticketThat('solved')];
    const before = await Promise.all(ids.map(read));
    for (const answer of await closeSeveral(agent, ids, { close_reason: 'solved' })) expect(answer).toMatchObject(ONLY_LEAD);
    for (const who of [agent, lead, adminAsLead]) {
      for (const params of [{ close_reason: 'duplicate' }, { close_reason: 'duplicate', duplicate_of: other }, { close_reason: 'invalid', duplicate_of: other }, {}]) {
        for (const { status } of await closeSeveral(who, ids, params)) expect(status, JSON.stringify(params)).toBe(400);
      }
    }
    expect(await Promise.all(ids.map(read))).toEqual(before);
  });
});

it('no button that closes, opens again or goes on works for an account without a position, nor for the administrator without one', async () => {
  const [open, solved, closed] = [await ticketThat('open'), await ticketThat('solved'), await ticketThat('closed')];
  const before = await Promise.all([open, solved, closed].map(read));
  const number = (await list(admin, 'svc_ticket', '?limit=1000')).length;
  for (const who of [nobody, admin]) {
    expect(await press(who, 'svc_close', open, { close_reason: 'invalid' })).toMatchObject(DENIED);
    expect(await press(who, 'svc_close_several', open, { close_reason: 'invalid' })).toMatchObject(DENIED);
    for (const id of [solved, closed]) expect(await press(who, 'svc_open_again', id)).toMatchObject(DENIED);
    expect(await press(who, 'svc_create_follow_up', closed, { subject: 'Again', description: 'It is back.' })).toMatchObject(DENIED);
  }
  expect(await Promise.all([open, solved, closed].map(read))).toEqual(before);
  expect((await list(admin, 'svc_ticket', '?limit=1000')).length).toBe(number);
});

describe('on a closed ticket', () => {
  it('no button changes or adds anything, except to open it again and to go on with a new one', async () => {
    const id = await ticketThat('closed');
    const before = await read(id);
    const buttons = {
      svc_log_answer: ANSWER,
      svc_log_message: ANSWER,
      svc_add_note: { body: 'Too late' },
      svc_mark_solved: {},
      svc_close: { close_reason: 'invalid' },
      svc_close_several: { close_reason: 'invalid' },
    };
    for (const who of [agent, lead, adminAsAgent, adminAsLead]) {
      for (const [button, params] of Object.entries(buttons)) expect(await press(who, button, id, params), button).toMatchObject(CLOSED);
      expect((await press(who, 'svc_put_back', id)).status).toBeGreaterThanOrEqual(400);
    }
    expect(await read(id)).toEqual(before);
    for (const object of ['svc_reply', 'svc_note']) expect(await list(admin, object, `?ticket=${id}`)).toEqual([]);
  });

  it('nobody changes or deletes anything past the buttons, the administrator included', async () => {
    const id = await ticketThat('closed');
    const before = await read(id);
    for (const who of [agent, lead, admin, adminAsLead]) {
      for (const values of [{ subject: 'Changed' }, { priority: 'urgent' }, { owner_id: who.id }, { contact: null }, { status: 'open', subject: 'Changed' }]) {
        expect(await ask(who, 'PATCH', `/data/svc_ticket/${id}`, values), JSON.stringify(values)).toMatchObject(LOCKED);
      }
      await ask(who, 'PATCH', `/data/svc_ticket/${id}`, { status: 'open', closed_at: null, close_reason: null });
      await ask(who, 'POST', '/data/svc_ticket/updateMany', { records: [{ id, data: { status: 'open', subject: 'Changed' } }] });
      await ask(who, 'POST', '/batch', { operations: [{ object: 'svc_ticket', action: 'update', id, data: { status: 'open', subject: 'Changed' } }] });
      await ask(who, 'POST', '/data/svc_ticket/import', { format: 'json', writeMode: 'upsert', matchFields: ['id'], rows: [{ id, subject: 'Changed' }] });
      expect((await ask(who, 'DELETE', `/data/svc_ticket/${id}`)).status).toBeGreaterThanOrEqual(400);
      expect(await read(id)).toEqual(before);
    }
  });

  it('the system, which removes the demo data, still deletes a reply', async () => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    await done(press(agent, 'svc_close', id, { close_reason: 'invalid' }));
    const [reply] = await list(admin, 'svc_reply', `?ticket=${id}`);
    const [data, options] = await theApp();
    await data.delete('svc_reply', { where: { id: reply.id }, ...options });
    expect(await list(admin, 'svc_reply', `?ticket=${id}`)).toEqual([]);
    expect(await read(id)).toMatchObject({ status: 'closed', first_replied_at: null });
  });

  it.each(['open', 'closed'] as const)('a ticket that is %s comes back from the recycle bin with its replies', async (status) => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    if (status === 'closed') await done(press(agent, 'svc_close', id, { close_reason: 'invalid' }));
    const before = await read(id);
    const [reply] = await list(admin, 'svc_reply', `?ticket=${id}`);
    const [data, options] = await theApp();
    await data.delete('svc_ticket', { where: { id }, ...options });
    expect(await list(admin, 'svc_reply', `?ticket=${id}`)).toEqual([]);
    const { entries } = (await ask(admin, 'GET', '/data/svc_ticket/recycle-bin')).data;
    const entry = entries.find(({ recordId }: { recordId: string }) => recordId === id);
    expect((await ask(admin, 'POST', `/data/svc_ticket/recycle-bin/${entry.id}/restore`)).status).toBe(200);
    expect(await read(id)).toMatchObject({ status: before.status, closed_at: before.closed_at, first_replied_at: before.first_replied_at });
    expect(await list(admin, 'svc_reply', `?ticket=${id}`)).toMatchObject([{ id: reply.id }]);
  });

  it('a reply that was deleted before is not brought back', async () => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    const [reply] = await list(admin, 'svc_reply', `?ticket=${id}`);
    const { recycleBinEntryId } = (await ask(agent, 'DELETE', `/data/svc_reply/${reply.id}`)).data;
    await done(press(agent, 'svc_close', id, { close_reason: 'invalid' }));
    const before = await read(id);
    expect((await ask(admin, 'POST', `/data/svc_reply/recycle-bin/${recycleBinEntryId}/restore`)).status).toBeGreaterThanOrEqual(400);
    expect(await list(admin, 'svc_reply', `?ticket=${id}`)).toEqual([]);
    expect(await read(id)).toEqual(before);
  });
});

describe('a closed ticket is opened again', () => {
  it('by a lead, with any reason: open, without the times and the reason, and the work goes on', async () => {
    for (const who of [lead, adminAsLead]) {
      for (const [close_reason, more] of Object.entries(REASONS)) {
        const id = await log();
        await done(press(agent, 'svc_log_answer', id, ANSWER));
        const { first_replied_at } = await read(id);
        await done(press(lead, 'svc_close', id, { close_reason, ...more() }));
        await done(press(who, 'svc_open_again', id));
        expect(await read(id), close_reason).toMatchObject({
          status: 'open', solved_at: null, closed_at: null, close_reason: null, duplicate_of: null, owner_id: agent.id, first_replied_at,
        });
        await done(press(agent, 'svc_log_answer', id, ANSWER));
        expect((await ask(agent, 'PATCH', `/data/svc_ticket/${id}`, { priority: 'high' })).status).toBe(200);
        await done(press(agent, 'svc_close', id, { close_reason: 'invalid' }));
      }
    }
  });

  it('by no agent, and nothing but a solved or closed one is opened', async () => {
    const closed = await ticketThat('closed');
    const before = await read(closed);
    for (const who of [agent, adminAsAgent]) expect(await press(who, 'svc_open_again', closed)).toMatchObject({ status: 403, code: 'ONLY_LEAD_OPENS_CLOSED' });
    expect(await read(closed)).toEqual(before);
    for (const who of [agent, lead]) expect(await press(who, 'svc_open_again', await ticketThat('waiting'))).toMatchObject({ status: 409, code: 'TICKET_NOT_SOLVED' });
  });
});

describe('a follow-up ticket', () => {
  const QUESTION = { subject: 'It is back', description: 'The sound is gone again.' };

  it('has the contact and the company of the closed one, names it, and belongs to the person who pressed', async () => {
    for (const who of [colleague, lead, adminAsAgent]) {
      const closed = await ticketThat('closed');
      const before = await read(closed);
      const answer = await done(press(who, 'svc_create_follow_up', closed, QUESTION));
      const [made] = await list(admin, 'svc_ticket', `?previous_ticket=${closed}`);
      expect(JSON.stringify(answer)).toContain(made.id); // the page goes there
      expect(made).toMatchObject({
        ...QUESTION, contact: clara.id, customer: clara.customer, previous_ticket: closed, owner_id: who.id, created_by: who.id, queue: 'svc_support',
        status: 'open', priority: 'normal', source: 'telephone', first_replied_at: null, first_solved_at: null, solved_at: null, reopened_count: 0, closed_at: null, close_reason: null, duplicate_of: null,
      });
      expect(made.ticket_number).not.toBe(before.ticket_number);
      expect(await read(closed)).toEqual(before);
    }
  });

  it('has the company that the contact belongs to now', async () => {
    const [elsewhere] = await list(admin, 'svc_customer', '?search=Farhill');
    const mover = await add(agent, 'svc_contact', { name: 'Moves on', customer: clara.customer });
    const closed = await log(agent, { contact: mover.id });
    await done(press(agent, 'svc_close', closed, { close_reason: 'invalid' }));
    await ask(agent, 'PATCH', `/data/svc_contact/${mover.id}`, { customer: elsewhere.id });
    await done(press(agent, 'svc_create_follow_up', closed, QUESTION));
    expect(await list(admin, 'svc_ticket', `?previous_ticket=${closed}`)).toMatchObject([{ contact: mover.id, customer: elsewhere.id }]);
    expect((await read(closed)).customer).toBe(clara.customer);
  });

  it('needs a subject and a question, a contact, and a closed ticket', async () => {
    const closed = await ticketThat('closed');
    for (const params of [{}, { subject: 'It is back' }, { description: 'Again' }, { ...QUESTION, subject: '' }, { ...QUESTION, contact: clara.id }]) {
      expect((await press(agent, 'svc_create_follow_up', closed, params)).status, JSON.stringify(params)).toBe(400);
    }
    const [data, options] = await theApp();
    const form = (await data.insert('svc_ticket', { ...QUESTION, submitted_name: 'Mara Ellison' }, options)).id;
    await done(press(agent, 'svc_close', form, { close_reason: 'invalid' }));
    expect(await press(agent, 'svc_create_follow_up', form, QUESTION)).toMatchObject({ status: 409, code: 'TICKET_WITHOUT_CONTACT' });
    const others = await Promise.all((['open', 'waiting', 'solved'] as const).map((status) => ticketThat(status)));
    for (const id of others) expect(await press(lead, 'svc_create_follow_up', id, QUESTION)).toMatchObject({ status: 409, code: 'TICKET_NOT_CLOSED' });
    for (const id of [closed, form, ...others]) expect(await list(admin, 'svc_ticket', `?previous_ticket=${id}`)).toEqual([]);
  });
});
