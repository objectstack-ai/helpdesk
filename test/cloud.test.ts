import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { changeTicket, holdTickets, type Api } from '../src/logic/ticket';
import { bootOnCloudDatabase } from './kit/cloud';

// The database of the cloud cannot hold a record (test/kit/README.md). Every button that holds a ticket is pressed there, as the people who may press it.
type Person = { token: string; id: string };
const CLOSED = { status: 409, code: 'TICKET_CLOSED' };
const ANSWER = { body: 'Please try another socket.', channel: 'mail' };

describe.each([['short transactions', true], ['no transactions', false]])('on a database with %s that cannot hold a record', (_, shortTransactions) => {
  let app: Awaited<ReturnType<typeof bootOnCloudDatabase>>;
  let admin: Person;
  let agent: Person;
  let colleague: Person;
  let lead: Person;
  let contact: string;

  const ask = async ({ token }: Person, method: string, path: string, body?: unknown) => {
    const response = await app.stack.apiAs(token, method, path, body);
    const json: any = await response.json();
    const error = typeof json.error === 'object' ? json.error : json;
    return { status: response.status, code: error.declaredCode ?? error.code, data: json.data ?? json };
  };
  const press = (who: Person, button: string, ticket: string, params: object = {}) => ask(who, 'POST', `/actions/svc_ticket/${button}/${ticket}`, { params });
  const done = async (answer: ReturnType<typeof ask>) => {
    const { status, data } = await answer;
    expect(status, JSON.stringify(data)).toBeLessThan(300);
    return data;
  };
  const log = async () => (await done(ask(agent, 'POST', '/data/svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact }))).record.id as string;
  const read = async (id: string) => (await app.stack.rows('svc_ticket', { id }))[0] as Record<string, any>;
  const on = async (object: 'svc_reply' | 'svc_note', ticket: string) => (await app.stack.rows(object, { ticket })) as Record<string, any>[];

  beforeAll(async () => {
    app = await bootOnCloudDatabase(shortTransactions);
    const person = async (token: string) => ({ token, id: (await app.stack.contextFor(token)).userId! });
    admin = await person(await app.stack.signIn());
    const join = async (name: string, position: string) => {
      const joined = await person(await app.stack.signUp(`${name}@example.com`));
      await done(ask(admin, 'POST', '/data/sys_user_position', { user_id: joined.id, position }));
      return joined;
    };
    agent = await join('agent', 'svc_agent');
    colleague = await join('colleague', 'svc_agent');
    lead = await join('lead', 'svc_team_lead');
    contact = (await app.stack.rows('svc_contact', {}))[0].id as string;
  });
  afterAll(() => app?.stop());

  it('it refuses to hold one, and has the transactions it is said to have', async () => {
    const data = await app.stack.kernel.getServiceAsync<any>('objectql');
    expect(app.driver.transportMode).toBe('remote');
    const api = data.createContext({ isSystem: true });
    await expect(api.object('svc_ticket').find({ where: { id: await log() }, lockRows: true })).rejects.toMatchObject({ code: 'NOT_IMPLEMENTED', status: 501 });
    const id = await log();
    const stopped = api.transaction(async (unit: any) => {
      await unit.object('svc_ticket').update({ id, subject: 'Changed' });
      throw new Error('stopped');
    });
    await expect(stopped).rejects.toThrow('stopped');
    expect((await read(id)).subject).toBe(shortTransactions ? 'No sound' : 'Changed');
  });

  it('an agent answers with a ready answer, and one that is not active is refused', async () => {
    const [ready, old] = await Promise.all([true, false].map(async (active) => (await app.stack.rows('svc_canned_reply', { active }))[0] as Record<string, any>));
    const id = await log();
    expect(await press(agent, 'svc_log_answer', id, { ...ANSWER, ready_answer: old.id })).toMatchObject({ status: 409, code: 'READY_ANSWER_NOT_ACTIVE' });
    expect([await on('svc_reply', id), (await read(id)).status]).toEqual([[], 'open']);
    await done(press(agent, 'svc_log_answer', id, { ...ANSWER, ready_answer: ready.id }));
    expect((await on('svc_reply', id))[0].body).toBe(`${ready.body}\n\n${ANSWER.body}`);
  });

  it('an agent answers, notes, solves, opens again, puts back and closes, and goes on with a new ticket', async () => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    const [answer] = await on('svc_reply', id);
    expect(await read(id)).toMatchObject({ status: 'waiting', first_replied_at: answer.happened_at });
    await done(press(colleague, 'svc_log_message', id, ANSWER));
    expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: answer.happened_at });
    await done(press(colleague, 'svc_add_note', id, { body: 'Her headset is four years old.' }));
    expect([(await on('svc_reply', id)).length, (await on('svc_note', id)).length]).toEqual([2, 1]);
    await done(press(agent, 'svc_mark_solved', id));
    expect(await read(id)).toMatchObject({ status: 'solved', solved_at: expect.anything() });
    expect(await press(agent, 'svc_mark_solved', id)).toMatchObject({ status: 409, code: 'TICKET_SOLVED' });
    await done(press(agent, 'svc_open_again', id));
    expect(await read(id)).toMatchObject({ status: 'open', solved_at: null, owner_id: agent.id, reopened_count: 1, first_solved_at: expect.anything() });
    await done(press(agent, 'svc_put_back', id));
    expect(await read(id)).toMatchObject({ status: 'open', owner_id: null });
    expect(await press(agent, 'svc_log_answer', id, ANSWER)).toMatchObject({ status: 409, code: 'NOBODY_HAS_TICKET' });
    const repeated = await log();
    await done(press(agent, 'svc_close', id, { close_reason: 'duplicate', duplicate_of: repeated }));
    expect(await read(id)).toMatchObject({ status: 'closed', closed_at: expect.anything(), close_reason: 'duplicate', duplicate_of: repeated });
    expect(await press(agent, 'svc_close', repeated, { close_reason: 'duplicate', duplicate_of: id })).toMatchObject({ status: 409, code: 'DUPLICATE_OF_DUPLICATE' });
    await done(press(agent, 'svc_create_follow_up', id, { subject: 'Again', description: 'It is back.' }));
    expect(await app.stack.rows('svc_ticket', { previous_ticket: id })).toMatchObject([{ status: 'open', contact, owner_id: agent.id, queue: 'svc_support' }]);
  });

  it('a lead closes as solved, several too, and opens again, which an agent may not', async () => {
    const [one, other, third] = [await log(), await log(), await log()];
    expect(await press(agent, 'svc_close', one, { close_reason: 'solved' })).toMatchObject({ status: 403, code: 'ONLY_LEAD_CLOSES_AS_SOLVED' });
    await done(press(lead, 'svc_close', one, { close_reason: 'solved' }));
    await Promise.all([other, third].map((id) => done(press(lead, 'svc_close_several', id, { close_reason: 'solved' }))));
    for (const id of [one, other, third]) expect(await read(id)).toMatchObject({ status: 'closed', close_reason: 'solved', solved_at: expect.anything() });
    expect(await press(agent, 'svc_open_again', one)).toMatchObject({ status: 403, code: 'ONLY_LEAD_OPENS_CLOSED' });
    await done(press(lead, 'svc_open_again', one));
    expect(await read(one)).toMatchObject({ status: 'open', closed_at: null, close_reason: null, solved_at: null });
  });

  it('a closed ticket refuses every button that adds to it', async () => {
    const id = await log();
    await done(press(agent, 'svc_close', id, { close_reason: 'invalid' }));
    const before = await read(id);
    for (const [button, params] of [['svc_log_answer', ANSWER], ['svc_log_message', ANSWER], ['svc_add_note', { body: 'Too late' }], ['svc_mark_solved', {}], ['svc_close', { close_reason: 'invalid' }]] as const) {
      expect(await press(agent, button, id, params), button).toMatchObject(CLOSED);
    }
    expect([await read(id), await on('svc_reply', id), await on('svc_note', id)]).toEqual([before, [], []]);
  });

  it('the first answer time follows an answer that is deleted and restored', async () => {
    const id = await log();
    for (let n = 0; n < 2; n++) await done(press(agent, 'svc_log_answer', id, ANSWER));
    const [first, second] = (await on('svc_reply', id)).sort((a, b) => String(a.happened_at).localeCompare(String(b.happened_at)));
    const { recycleBinEntryId } = await done(ask(agent, 'DELETE', `/data/svc_reply/${first.id}`));
    expect(await read(id)).toMatchObject({ first_replied_at: second.happened_at });
    await done(ask(admin, 'POST', `/data/svc_reply/recycle-bin/${recycleBinEntryId}/restore`));
    expect(await read(id)).toMatchObject({ first_replied_at: first.happened_at });
  });

  it('the ticket goes with its replies when the administrator deletes it', async () => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    await done(ask(admin, 'DELETE', `/data/svc_ticket/${id}`));
    expect([await read(id), await on('svc_reply', id)]).toEqual([undefined, []]);
  });

  /** Does `work`, and has a lead close the ticket in the moment before the first call of the database that `which` names. */
  const closedBefore = async <T>(method: 'find' | 'updateMany', which: (query: any) => boolean, ticket: string, work: () => Promise<T>) => {
    const driver = app.driver as any;
    let closed: Awaited<ReturnType<typeof press>> | undefined;
    let waiting = true;
    driver[method] = async (object: string, query: any, ...rest: unknown[]) => {
      if (waiting && object === 'svc_ticket' && which(query)) {
        waiting = false;
        closed = await press(lead, 'svc_close', ticket, { close_reason: 'solved' });
      }
      return Object.getPrototypeOf(driver)[method].call(driver, object, query, ...rest);
    };
    try {
      const answer = await work();
      expect(closed?.status, 'the ticket was closed meanwhile').toBe(200);
      return answer;
    } finally {
      delete driver[method];
    }
  };
  const look = (query: any) => query.fields?.includes('close_reason') && query.fields.length < 10;

  /** Does `work` in the moment before a button writes to a ticket. */
  const meanwhile = async (work: () => Promise<unknown>, pressed: () => ReturnType<typeof press>) => {
    const driver = app.driver as any;
    driver.updateMany = async (...args: unknown[]) => {
      delete driver.updateMany;
      await work();
      return driver.updateMany(...args);
    };
    try {
      return await pressed();
    } finally {
      delete driver.updateMany;
    }
  };

  // Each is pressed by somebody whose checks have passed. With a transaction the lead has to wait, and comes after.
  it.skipIf(shortTransactions).each([
    ['svc_log_answer', ANSWER, 'open', CLOSED],
    ['svc_log_message', ANSWER, 'open', CLOSED],
    ['svc_mark_solved', {}, 'open', CLOSED],
    ['svc_close', { close_reason: 'invalid' }, 'open', CLOSED],
    ['svc_open_again', {}, 'solved', { status: 403, code: 'ONLY_LEAD_OPENS_CLOSED' }],
  ])('a ticket stays closed when it was closed in the moment before %s is stored', async (button, params, status, refusal) => {
    const id = await log();
    if (status === 'solved') await done(press(agent, 'svc_mark_solved', id));
    const answer = await closedBefore('updateMany', () => true, id, () => press(agent, button, id, params));
    expect(answer).toMatchObject(refusal);
    expect(await read(id)).toMatchObject({ status: 'closed', close_reason: 'solved', closed_at: expect.anything(), solved_at: expect.anything() });
    // What was said is kept, also then.
    expect(await on('svc_reply', id)).toHaveLength(params === ANSWER ? 1 : 0);
  });

  it.skipIf(shortTransactions)('a ticket is solved and goes on when a colleague has moved it in the meantime, and not when nobody has it any more', async () => {
    const solve = (ticket: string) => () => press(agent, 'svc_mark_solved', ticket);
    const [moved, left] = [await log(), await log()];
    await done(meanwhile(() => done(press(colleague, 'svc_log_answer', moved, ANSWER)), solve(moved)));
    expect(await read(moved)).toMatchObject({ status: 'solved', first_replied_at: expect.anything() });
    expect(await meanwhile(() => done(press(agent, 'svc_put_back', left)), solve(left))).toMatchObject({ status: 409, code: 'NOBODY_HAS_TICKET' });
    expect(await read(left)).toMatchObject({ status: 'open', owner_id: null });
  });

  it('several messages on a solved ticket at once count once', async () => {
    const id = await log();
    for (let times = 1; times <= 3; times++) {
      await done(press(agent, 'svc_mark_solved', id));
      await Promise.all([agent, colleague, lead].map((who) => done(press(who, 'svc_log_message', id, ANSWER))));
      expect(await read(id)).toMatchObject({ status: 'open', reopened_count: times });
    }
  });

  it.skipIf(shortTransactions)('a message that finds the ticket opened again meanwhile does not count, and one that finds it solved once more counts on', async () => {
    const [opened, solved] = [await log(), await log()];
    for (const id of [opened, solved]) await done(press(agent, 'svc_mark_solved', id));
    const again = (id: string) => done(press(colleague, 'svc_open_again', id));
    await done(meanwhile(() => again(opened), () => press(agent, 'svc_log_message', opened, ANSWER)));
    expect(await read(opened)).toMatchObject({ status: 'open', reopened_count: 1 });
    await done(meanwhile(async () => { await again(solved); await done(press(colleague, 'svc_mark_solved', solved)); }, () => press(agent, 'svc_log_message', solved, ANSWER)));
    expect(await read(solved)).toMatchObject({ status: 'open', reopened_count: 2 });
  });

  it('whoever finds the ticket moved again each time is told so, and nothing is changed', async () => {
    const id = await log();
    const driver = app.driver as any;
    let writes = 0;
    driver.updateMany = async (object: string, ...rest: unknown[]) => {
      if (object !== 'svc_ticket') return Object.getPrototypeOf(driver).updateMany.call(driver, object, ...rest);
      writes++;
      return 0;
    };
    try {
      expect(await press(agent, 'svc_mark_solved', id)).toMatchObject({ status: 409, code: 'TICKET_BUSY' });
      expect(writes).toBe(5);
      expect(await press(agent, 'svc_log_answer', id, ANSWER)).toMatchObject({ status: 409, code: 'TICKET_BUSY' });
      expect(writes).toBe(10);
    } finally {
      delete driver.updateMany;
    }
    expect(await read(id)).toMatchObject({ status: 'open', solved_at: null, first_solved_at: null, first_replied_at: null });
    // Without a transaction the words of the refused answer stay.
    expect(await on('svc_reply', id)).toHaveLength(shortTransactions ? 0 : 1);
  });

  it('the ticket is checked before a reply is deleted, and several are never deleted at once', async () => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    const before = await on('svc_reply', id);
    expect((await ask(agent, 'POST', '/data/svc_reply/deleteMany', { ids: [before[0].id] })).code).toBe('OBJECT_API_METHOD_NOT_ALLOWED');
    expect((await ask(agent, 'POST', '/batch', { operations: [{ object: 'svc_reply', action: 'delete', id: before[0].id }] })).code).toBe('OBJECT_API_METHOD_NOT_ALLOWED');
    expect(await closedBefore('find', look, id, () => ask(agent, 'DELETE', `/data/svc_reply/${before[0].id}`))).toMatchObject(CLOSED);
    expect(await on('svc_reply', id)).toEqual(before);
    expect(await read(id)).toMatchObject({ status: 'closed', first_replied_at: before[0].happened_at });
  });

  it('the ticket is checked before a reply is restored', async () => {
    const id = await log();
    await done(press(agent, 'svc_log_answer', id, ANSWER));
    const { recycleBinEntryId } = await done(ask(agent, 'DELETE', `/data/svc_reply/${(await on('svc_reply', id))[0].id}`));
    const answer = await closedBefore('find', look, id, () => ask(admin, 'POST', `/data/svc_reply/recycle-bin/${recycleBinEntryId}/restore`));
    expect(answer).toMatchObject(CLOSED);
    expect(await on('svc_reply', id)).toEqual([]);
  });
});

it('a write that fails for another reason is not tried again, and not passed over', async () => {
  let writes = 0;
  const failing = {
    object: () => ({
      find: async () => [{ id: 'one', status: 'open' }],
      update: async () => {
        writes++;
        throw Object.assign(new Error('refused'), { code: 'VALIDATION_FAILED' });
      },
    }),
  } as unknown as Api;
  await expect(changeTicket(failing, 'one', () => ({ status: 'solved' }))).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
  expect(writes).toBe(1);
});

describe('a ticket is read without holding it', () => {
  const asked: boolean[] = [];
  const refusing = (refusal: object) => ({
    object: () => ({
      find: async ({ lockRows = false }) => {
        asked.push(lockRows);
        if (lockRows) throw Object.assign(new Error('refused'), refusal);
        return [{ id: 'one' }];
      },
    }),
  }) as unknown as Api;

  it('only after the database has said that it cannot hold one', async () => {
    expect(await holdTickets(refusing({ code: 'NOT_IMPLEMENTED', status: 501 }), ['one'])).toEqual([{ id: 'one' }]);
    expect(asked.splice(0)).toEqual([true, false]);
  });

  it.each([
    { code: 'PRECONDITION_REQUIRED', status: 428 }, { code: 'PERMISSION_DENIED', status: 403 }, { code: 'LOCK_CONFLICT', status: 409 }, { code: 'NOT_IMPLEMENTED', status: 500 }, {},
  ])('never after another refusal: %o', async (refusal) => {
    await expect(holdTickets(refusing(refusal), ['one'])).rejects.toMatchObject({ message: 'refused', ...refusal });
    expect(asked.splice(0)).toEqual([true]);
  });
});
