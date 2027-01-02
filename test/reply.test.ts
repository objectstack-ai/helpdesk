import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// Replies, notes, and the buttons that move a ticket, on the demo company. What happens when two people press at once is in test/postgres/reply.test.ts.
type Person = { token: string; id: string };
const DENIED = { status: 403, code: 'PERMISSION_DENIED' };
const CLOSED = { status: 409, code: 'TICKET_CLOSED' };
const NOBODY = { status: 409, code: 'NOBODY_HAS_TICKET' };

let stack: VerifyStack;
let admin: Person;
let agent: Person;
let colleague: Person;
let lead: Person;
let nobody: Person;
let contact: string;

const ask = async ({ token }: Person, method: string, path: string, body?: unknown) => {
  const response = await stack.apiAs(token, method, path, body);
  const json: any = await response.json();
  const error = typeof json.error === 'object' ? json.error : json;
  return { status: response.status, code: error.declaredCode ?? error.code, data: json.data ?? json };
};
const list = async (who: Person, object: string, query = '') => (await ask(who, 'GET', `/data/${object}${query}`)).data.records as Record<string, any>[];
const press = (who: Person, button: string, ticket: string, params: object = {}) => ask(who, 'POST', `/actions/svc_ticket/${button}/${ticket}`, { params });
const read = async (id: string) => (await ask(admin, 'GET', `/data/svc_ticket/${id}`)).data.record as Record<string, any>;
const replies = (ticket: string) => list(admin, 'svc_reply', `?ticket=${ticket}&sort=happened_at`);
const notes = (ticket: string) => list(admin, 'svc_note', `?ticket=${ticket}`);

const ANSWER = { body: 'Please try another socket.', channel: 'mail' };
/** Each button with what its dialog sends. */
const BUTTONS = {
  svc_log_answer: ANSWER,
  svc_log_message: { body: 'It is still silent.', channel: 'chat' },
  svc_add_note: { body: 'Her headset is four years old.' },
  svc_mark_solved: {},
  svc_open_again: {},
};
type Button = keyof typeof BUTTONS;

/** The app itself, as later the portal and mail. */
const theApp = async () => [await stack.kernel.getServiceAsync<any>('objectql'), { context: { isSystem: true, tenantId: (await stack.contextFor(admin.token)).tenantId } }] as const;
const asApp = async (values: { id: string } & Record<string, unknown>) => {
  const [data, options] = await theApp();
  await data.update('svc_ticket', values, options);
};
const arrives = async (values: { ticket: string } & Record<string, unknown>) => {
  const [data, options] = await theApp();
  return data.insert('svc_reply', { body: 'Without a button', channel: 'mail', ...values }, options);
};
const close = async (id: string) => expect((await press(lead, 'svc_close', id, { close_reason: 'solved' })).status).toBe(200);
const log = async (who: Person = agent) => {
  const answer = await ask(who, 'POST', '/data/svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact });
  expect(answer.status, JSON.stringify(answer.data)).toBe(201);
  return answer.data.record.id as string;
};
const SOLVED_AT = '2026-06-01T10:00:00.000Z';
const ticketThat = async (status: string, has: 'owner' | 'nobody') => {
  const id = await log();
  await asApp({ id, ...(has === 'nobody' && { owner_id: null }), ...(status === 'solved' && { solved_at: SOLVED_AT }), ...(status !== 'closed' && { status }) });
  if (status === 'closed') await close(id);
  return id;
};

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  const person = async (token: string) => ({ token, id: (await stack.contextFor(token)).userId! });
  admin = await person(await stack.signIn());
  const join = async (name: string, position?: string) => {
    const joined = await person(await stack.signUp(`${name}@example.com`));
    if (position) expect((await ask(admin, 'POST', '/data/sys_user_position', { user_id: joined.id, position })).status).toBe(201);
    return joined;
  };
  agent = await join('agent', 'svc_agent');
  colleague = await join('colleague', 'svc_agent');
  lead = await join('lead', 'svc_team_lead');
  nobody = await join('nobody');
  contact = (await list(admin, 'svc_contact'))[0].id;
});
afterAll(() => stack?.stop());

// The table *States of a ticket* of docs/phases/01/README.md: the status after each button that works, and the refusal of the rest. Closing, and what comes after
// it, is in test/close.test.ts.
const NOT_SOLVED = { status: 409, code: 'TICKET_NOT_SOLVED' };
const SOLVED = { status: 409, code: 'TICKET_SOLVED' };
/** A lead alone opens a closed ticket. */
const LEAD_OPENS = { status: 403, code: 'ONLY_LEAD_OPENS_CLOSED' };
const TABLE: [status: string, has: 'owner' | 'nobody', Record<Button, string | object>][] = [
  ['open', 'nobody', { svc_log_answer: NOBODY, svc_log_message: 'open', svc_add_note: 'open', svc_mark_solved: NOBODY, svc_open_again: NOT_SOLVED }],
  ['open', 'owner', { svc_log_answer: 'waiting', svc_log_message: 'open', svc_add_note: 'open', svc_mark_solved: 'solved', svc_open_again: NOT_SOLVED }],
  ['waiting', 'nobody', { svc_log_answer: NOBODY, svc_log_message: 'open', svc_add_note: 'waiting', svc_mark_solved: NOBODY, svc_open_again: NOT_SOLVED }],
  ['waiting', 'owner', { svc_log_answer: 'waiting', svc_log_message: 'open', svc_add_note: 'waiting', svc_mark_solved: 'solved', svc_open_again: NOT_SOLVED }],
  ['solved', 'nobody', { svc_log_answer: NOBODY, svc_log_message: 'open', svc_add_note: 'solved', svc_mark_solved: SOLVED, svc_open_again: 'open' }],
  ['solved', 'owner', { svc_log_answer: 'waiting', svc_log_message: 'open', svc_add_note: 'solved', svc_mark_solved: SOLVED, svc_open_again: 'open' }],
  ['closed', 'nobody', { svc_log_answer: CLOSED, svc_log_message: CLOSED, svc_add_note: CLOSED, svc_mark_solved: CLOSED, svc_open_again: LEAD_OPENS }],
  ['closed', 'owner', { svc_log_answer: CLOSED, svc_log_message: CLOSED, svc_add_note: CLOSED, svc_mark_solved: CLOSED, svc_open_again: LEAD_OPENS }],
];

describe.each([['an agent', () => colleague], ['a lead', () => lead]] as const)('%s, on a ticket of somebody else or of nobody', (_, who) => {
  it.each(TABLE)('that is %s and has: %s', async (status, has, row) => {
    for (const [button, ofAgent] of Object.entries(row) as [Button, string | object][]) {
      const expected = ofAgent === LEAD_OPENS && who() === lead ? 'open' : ofAgent;
      const id = await ticketThat(status, has);
      const before = await read(id);
      const answer = await press(who(), button, id, BUTTONS[button]);
      const after = await read(id);
      const written = (await replies(id)).length + (await notes(id)).length;
      if (typeof expected === 'string') {
        expect(answer.status, `${button} ${JSON.stringify(answer.data)}`).toBe(200);
        expect(after, button).toMatchObject({ status: expected, owner_id: has === 'owner' ? agent.id : null });
        expect(!!after.solved_at, button).toBe(expected === 'solved');
        expect(written, button).toBe(button in { svc_mark_solved: 1, svc_open_again: 1 } ? 0 : 1);
      } else {
        expect(answer, button).toMatchObject(expected);
        expect(after, button).toEqual(before);
        expect(written, button).toBe(0);
      }
    }
  });
});

it('no button works for an account without a position, nor for the administrator, who holds none either', async () => {
  const [open, solved] = [await ticketThat('open', 'owner'), await ticketThat('solved', 'owner')];
  for (const who of [nobody, admin]) {
    for (const [button, params] of Object.entries(BUTTONS)) {
      const id = button === 'svc_open_again' ? solved : open;
      expect(await press(who, button, id, params), button).toMatchObject(DENIED);
    }
  }
  expect([...(await replies(open)), ...(await notes(open))]).toEqual([]);
  expect((await read(open)).status).toBe('open');
  expect((await read(solved)).status).toBe('solved');
});

describe('an answer', () => {
  it('carries who logged it, the moment and the channel, and is the first answer', async () => {
    const id = await log();
    const from = Date.now();
    for (const more of [{ happened_at: '2020-01-01T00:00:00.000Z' }, { direction: 'customer' }, { ticket: await log() }]) {
      expect((await press(colleague, 'svc_log_answer', id, { ...ANSWER, ...more })).status, JSON.stringify(more)).toBe(400);
    }
    expect((await press(colleague, 'svc_log_answer', id, ANSWER)).status).toBe(200);
    const [reply] = await replies(id);
    expect(reply).toMatchObject({ ...ANSWER, direction: 'team', ticket: id, created_by: colleague.id, still_ours: false });
    expect(Date.parse(reply.happened_at)).toBeGreaterThanOrEqual(from - 1000);
    expect(Date.parse(reply.happened_at)).toBeLessThanOrEqual(Date.now() + 1000);
    expect((await read(id)).first_replied_at).toBe(reply.happened_at);
  });

  it('leaves the ticket open with "still ours to do", also a solved one', async () => {
    for (const status of ['open', 'waiting', 'solved']) {
      const id = await ticketThat(status, 'owner');
      expect((await press(agent, 'svc_log_answer', id, { ...ANSWER, still_ours: true })).status).toBe(200);
      expect(await read(id), status).toMatchObject({ status: 'open', solved_at: null });
      expect(await replies(id), status).toMatchObject([{ still_ours: true }]);
    }
  });

  it('needs a text, and one of the four ways', async () => {
    const id = await log();
    for (const params of [{ ...ANSWER, body: '' }, { channel: 'mail' }, { body: 'Hello' }, { ...ANSWER, channel: 'letter' }]) {
      expect((await press(agent, 'svc_log_answer', id, params)).status, JSON.stringify(params)).toBe(400);
    }
    expect(await replies(id)).toEqual([]);
    expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: null });
    for (const channel of ['telephone', 'chat', 'mail', 'visit']) expect((await press(agent, 'svc_log_answer', id, { ...ANSWER, channel })).status, channel).toBe(200);
  });
});

it('the first answer is the earliest one left, no message of the customer, and deleting or editing moves no status', async () => {
  const id = await log();
  await press(agent, 'svc_log_message', id, BUTTONS.svc_log_message);
  expect((await read(id)).first_replied_at).toBeNull();
  for (const body of ['First', 'Second']) await press(agent, 'svc_log_answer', id, { ...ANSWER, body });
  await press(agent, 'svc_log_message', id, BUTTONS.svc_log_message); // open again
  const [, first, second] = await replies(id);
  expect([first.body, second.body]).toEqual(['First', 'Second']);
  expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: first.happened_at });

  expect((await ask(agent, 'PATCH', `/data/svc_reply/${first.id}`, { body: 'The very first', channel: 'visit' })).status).toBe(200);
  expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: first.happened_at });
  expect((await ask(agent, 'DELETE', `/data/svc_reply/${first.id}`)).status).toBe(200);
  expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: second.happened_at });
  expect((await ask(agent, 'DELETE', `/data/svc_reply/${second.id}`)).status).toBe(200);
  expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: null });
});

it('a reply that no button brings moves the ticket too, and a closed ticket refuses it', async () => {
  const open = await ticketThat('solved', 'owner');
  await arrives({ ticket: open, direction: 'customer' });
  expect(await read(open)).toMatchObject({ status: 'open', solved_at: null });
  const closed = await ticketThat('closed', 'owner');
  for (const direction of ['customer', 'team']) await expect(arrives({ ticket: closed, direction })).rejects.toMatchObject({ code: 'TICKET_CLOSED' });
  expect(await replies(closed)).toEqual([]);
});

it('an answer that arrives later and was given earlier is the first answer', async () => {
  const id = await log();
  await press(agent, 'svc_log_answer', id, ANSWER);
  const earlier = '2026-06-01T10:00:00.000Z';
  await arrives({ ticket: id, direction: 'team', happened_at: earlier });
  expect((await read(id)).first_replied_at).toBe(earlier);
  await arrives({ ticket: id, direction: 'team', happened_at: '2026-06-02T10:00:00.000Z' });
  expect((await read(id)).first_replied_at).toBe(earlier);
});

it('an answer that the administrator restores is the first answer again, and moves no status', async () => {
  const id = await log();
  for (const body of ['First', 'Second']) await press(agent, 'svc_log_answer', id, { ...ANSWER, body });
  await press(agent, 'svc_log_message', id, BUTTONS.svc_log_message); // open again
  const [first, second] = await replies(id);
  const { recycleBinEntryId } = (await ask(agent, 'DELETE', `/data/svc_reply/${first.id}`)).data;
  expect((await read(id)).first_replied_at).toBe(second.happened_at);
  const restore = (who: Person) => ask(who, 'POST', `/data/svc_reply/recycle-bin/${recycleBinEntryId}/restore`);
  for (const who of [agent, lead, nobody]) expect((await restore(who)).status).toBe(403);
  expect((await restore(admin)).status).toBe(200);
  expect(await read(id)).toMatchObject({ status: 'open', first_replied_at: first.happened_at });
});

it('no button is open to AI, and one that names no ticket does nothing', async () => {
  for (const { name, ai } of config.actions!) expect(ai?.exposed ?? false, name).toBe(false);
  const closing = { svc_close: { close_reason: 'invalid' }, svc_close_several: { close_reason: 'invalid' }, svc_create_follow_up: { subject: 'Again', description: 'It is back.' } };
  for (const [button, params] of Object.entries({ ...BUTTONS, ...closing })) {
    expect((await ask(agent, 'POST', `/actions/svc_ticket/${button}`, { params })).status, button).toBe(400);
  }
});

describe('a reply and a note, once logged', () => {
  const both = async (who: Person) => {
    const id = await log();
    await press(who, 'svc_log_answer', id, ANSWER);
    await press(who, 'svc_add_note', id, BUTTONS.svc_add_note);
    return { ticket: id, svc_reply: (await replies(id))[0], svc_note: (await notes(id))[0] };
  };
  const OBJECTS = ['svc_reply', 'svc_note'] as const;

  it('are read by the whole team, and changed and deleted by nobody but the one who logged them', async () => {
    const made = await both(agent);
    for (const object of OBJECTS) {
      const path = `/data/${object}/${made[object].id}`;
      for (const who of [colleague, lead]) {
        expect((await ask(who, 'GET', path)).status).toBe(200);
        const refused = [await ask(who, 'PATCH', path, { body: 'Not mine' }), await ask(who, 'DELETE', path)];
        for (const { status } of refused) expect([403, 404], object).toContain(status);
        await ask(who, 'POST', `/data/${object}/updateMany`, { records: [{ id: made[object].id, data: { body: 'Not mine' } }] });
        await ask(who, 'POST', `/data/${object}/deleteMany`, { ids: [made[object].id] });
        await ask(who, 'POST', '/batch', { operations: [{ object, action: 'update', id: made[object].id, data: { body: 'Not mine' } }] });
        await ask(who, 'POST', '/batch', { operations: [{ object, action: 'delete', id: made[object].id }] });
        await ask(who, 'POST', `/data/${object}/import`, { format: 'json', writeMode: 'upsert', matchFields: ['id'], rows: [{ id: made[object].id, body: 'Not mine' }] });
        expect((await ask(admin, 'GET', path)).data.record).toEqual(made[object]);
      }
      expect((await ask(agent, 'PATCH', path, { body: 'Mine' })).status).toBe(200);
      expect((await ask(admin, 'GET', path)).data.record.body).toBe('Mine');
      expect((await ask(agent, 'DELETE', path)).status).toBe(200);
      expect((await ask(admin, 'GET', path)).status).toBe(404);
    }
  });

  // The set of a position narrows what its holder does with the rows of others, and an administrator who takes one may not lose by it.
  describe.each(['none', 'svc_agent', 'svc_team_lead'])('with the position %s', (position) => {
    it.each(['the platform', 'the organization'])('are changed and deleted by who administers %s, whoever logged them', async (what) => {
      const token = await stack.signUp(`${what === 'the platform' ? 'platform' : 'organization'}-${position}@example.com`);
      const who = { token, id: (await stack.contextFor(token)).userId! };
      const until = new Date(Date.now() + 86_400_000).toISOString();
      if (what === 'the platform') {
        const grant = { user_id: who.id, permission_set: 'admin_full_access', valid_until: until, reason: 'Helps out today' };
        expect((await ask(admin, 'POST', '/data/sys_user_permission_set', grant)).status).toBe(201);
      } else {
        const [member] = await list(admin, 'sys_member', `?user_id=${who.id}`);
        expect((await ask(admin, 'POST', '/auth/organization/update-member-role', { memberId: member.id, role: 'admin', organizationId: member.organization_id })).status).toBe(200);
      }
      if (position !== 'none') expect((await ask(admin, 'POST', '/data/sys_user_position', { user_id: who.id, position })).status).toBe(201);

      const made = await both(agent);
      for (const object of OBJECTS) {
        const path = `/data/${object}/${made[object].id}`;
        expect((await ask(who, 'PATCH', path, { body: 'Without the address' })).status, object).toBe(200);
        expect((await ask(admin, 'GET', path)).data.record, object).toMatchObject({ body: 'Without the address', created_by: agent.id });
        expect((await ask(who, 'DELETE', path)).status, object).toBe(200);
      }
      // The platform lets its administrator delete a ticket of somebody else, and that of the organization not. What is logged on it changes neither.
      for (const ticket of [await log(), (await both(agent)).ticket]) {
        expect((await ask(who, 'DELETE', `/data/svc_ticket/${ticket}`)).status).toBe(what === 'the platform' ? 200 : 403);
      }
    });
  });

  it('keep everything but the text and the channel', async () => {
    const made = await both(agent);
    const other = await log();
    const values = { ticket: other, direction: 'customer', happened_at: '2020-01-01T00:00:00.000Z', still_ours: true, created_by: colleague.id, created_at: '2020-01-01T00:00:00.000Z' };
    for (const object of OBJECTS) {
      const { id } = made[object];
      for (const who of [agent, admin]) {
        await ask(who, 'PATCH', `/data/${object}/${id}`, values);
        for (const [field, value] of Object.entries(values)) await ask(who, 'PATCH', `/data/${object}/${id}`, { [field]: value });
        const { updated_at: _, updated_by: __, ...after } = (await ask(admin, 'GET', `/data/${object}/${id}`)).data.record;
        expect(made[object], object).toMatchObject(after);
      }
    }
  });

  it('are made by the buttons alone', async () => {
    const id = await log();
    for (const who of [agent, lead, admin]) {
      for (const object of OBJECTS) {
        const values = { ticket: id, body: 'Past the button', ...(object === 'svc_reply' && { direction: 'team', channel: 'mail' }) };
        expect((await ask(who, 'POST', `/data/${object}`, values)).status, object).toBe(405);
        const ways = [
          await ask(who, 'POST', `/data/${object}/createMany`, { records: [values] }),
          await ask(who, 'POST', `/data/${object}/batch`, { operation: 'create', records: [{ data: values }] }),
          await ask(who, 'POST', '/batch', { operations: [{ object, action: 'create', data: values }] }),
          await ask(who, 'POST', `/data/${object}/import`, { format: 'json', rows: [values] }),
        ];
        expect([...(await replies(id)), ...(await notes(id))], JSON.stringify(ways)).toEqual([]);
      }
    }
  });

  it('are changed and deleted by nobody once the ticket is closed', async () => {
    const made = await both(agent);
    await close(made.ticket);
    const before = await read(made.ticket);
    for (const object of OBJECTS) {
      const path = `/data/${object}/${made[object].id}`;
      for (const who of [agent, lead, admin]) {
        expect((await ask(who, 'PATCH', path, { body: 'Too late' })).status, object).toBeGreaterThanOrEqual(400);
        expect((await ask(who, 'DELETE', path)).status, object).toBeGreaterThanOrEqual(400);
        await ask(who, 'POST', `/data/${object}/updateMany`, { records: [{ id: made[object].id, data: { body: 'Too late' } }] });
        await ask(who, 'POST', `/data/${object}/deleteMany`, { ids: [made[object].id] });
        await ask(who, 'POST', '/batch', { operations: [{ object, action: 'delete', id: made[object].id }] });
      }
      expect((await ask(admin, 'GET', path)).data.record).toEqual(made[object]);
    }
    expect(await read(made.ticket)).toEqual(before);
  });

  it('do not come along when the ticket is copied', async () => {
    const { ticket } = await both(agent);
    const answer = await ask(agent, 'POST', `/data/svc_ticket/${ticket}/clone`, {});
    const copy = (answer.data.record ?? answer.data).id;
    expect(copy).not.toBe(ticket);
    expect(await read(copy)).toMatchObject({ status: 'open', first_replied_at: null });
    expect([...(await replies(copy)), ...(await notes(copy))]).toEqual([]);
  });

  it('go with the ticket when the administrator deletes it', async () => {
    const { ticket, ...made } = await both(agent);
    expect((await ask(admin, 'DELETE', `/data/svc_ticket/${ticket}`)).status).toBe(200);
    for (const object of OBJECTS) expect((await ask(admin, 'GET', `/data/${object}/${made[object].id}`)).status, object).toBe(404);
  });
});
