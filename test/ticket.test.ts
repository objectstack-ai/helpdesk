import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// A ticket and who may do what with it, on the demo company. The race for one is in test/postgres/claim.test.ts.
type Person = { token: string; id: string };
const DENIED = { status: 403, code: 'PERMISSION_DENIED' };
const LONG_AGO = '2020-01-01T00:00:00.000Z';

let stack: VerifyStack;
let admin: Person;
let agent: Person;
let colleague: Person;
let lead: Person;
let nobody: Person;
let clara: Record<string, any>; // of Birchwood Trading
let priya: Record<string, any>; // of Farhill Logistics
let nora: Record<string, any>; // without a company

const ask = async ({ token }: Person, method: string, path: string, body?: unknown) => {
  const response = await stack.apiAs(token, method, path, body);
  const json: any = await response.json();
  const error = typeof json.error === 'object' ? json.error : json;
  const dropped = (response.headers.get('x-objectstack-dropped-fields') ?? '').split(',').map((field) => field.trim().split(/[=;]/)[0]);
  return { status: response.status, code: error.declaredCode ?? error.code, data: json.data ?? json, dropped };
};
const list = async (who: Person, object: string, query = '') => (await ask(who, 'GET', `/data/${object}${query}`)).data.records as Record<string, any>[];
const add = async (who: Person, object: string, values: object) => {
  const answer = await ask(who, 'POST', `/data/${object}`, values);
  expect(answer.status, JSON.stringify(answer.data)).toBe(201);
  return answer.data.record as Record<string, any>;
};
const question = () => ({ subject: 'No sound', description: 'The headset has no sound.', contact: clara.id });
const log = (who: Person, values: object = {}) => add(who, 'svc_ticket', { ...question(), ...values });
const read = async (id: string) => (await ask(admin, 'GET', `/data/svc_ticket/${id}`)).data.record as Record<string, any>;
const change = (who: Person, id: string, values: object) => ask(who, 'PATCH', `/data/svc_ticket/${id}`, values);
const claim = (who: Person, id: string) => change(who, id, { owner_id: who.id });
const putBack = (who: Person, id: string) => ask(who, 'POST', `/actions/svc_ticket/svc_put_back/${id}`, {});
const give = (who: Person, id: string, to: object) => ask(who, 'POST', `/data/svc_ticket/${id}/change-owner`, to);
/** One that nobody has. */
const waiting = async () => {
  const { id } = await log(colleague);
  expect((await putBack(colleague, id)).status).toBe(200);
  return id as string;
};

/** One from the web form. Nobody signed in can log it: it belongs to them then. So this is the app itself. */
const arrives = async (subject: string, typed = {}) => {
  const data = await stack.kernel.getServiceAsync<any>('objectql');
  const { tenantId } = await stack.contextFor(admin.token);
  const { id } = await data.insert('svc_ticket', { subject, description: 'Please call me.', submitted_name: 'Mara Ellison', ...typed }, { context: { isSystem: true, tenantId } });
  return read(id);
};

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  const person = async (token: string) => ({ token, id: (await stack.contextFor(token)).userId! });
  admin = await person(await stack.signIn());
  const join = async (name: string, position?: string) => {
    const joined = await person(await stack.signUp(`${name}@example.com`));
    if (position) await add(admin, 'sys_user_position', { user_id: joined.id, position });
    return joined;
  };
  agent = await join('agent', 'svc_agent');
  colleague = await join('colleague', 'svc_agent');
  lead = await join('lead', 'svc_team_lead');
  nobody = await join('nobody');
  [clara, priya, nora] = await Promise.all(['Clara', 'Priya', 'Nora'].map(async (name) => (await list(admin, 'svc_contact', `?search=${name}`))[0]));
  await add(admin, 'sys_queue', { name: 'second_line', label: 'Second Line' });
});
afterAll(() => stack?.stop());

describe('a new ticket', () => {
  it('has a number of six digits before its subject, is open, and belongs to the agent who logged it', async () => {
    const first = await log(agent);
    expect(first).toMatchObject({ status: 'open', priority: 'normal', source: 'telephone', owner_id: agent.id, queue: 'svc_support', customer: clara.customer });
    expect(first.ticket_number).toMatch(/^\d{6}$/);
    expect(first.display_title).toBe(`${first.ticket_number} No sound`);
    expect(Number((await log(agent)).ticket_number)).toBe(Number(first.ticket_number) + 1);
  });

  it('is found by its number, its subject and its question', async () => {
    const { id, ticket_number } = await log(agent, { subject: 'Rattling fan', description: 'It sounds like a zeppelin.' });
    for (const words of [ticket_number, 'rattling', 'zeppelin']) expect((await list(agent, 'svc_ticket', `?search=${words}`)).map((ticket) => ticket.id), words).toEqual([id]);
  });

  it.each(['contact', 'subject', 'description'])('needs a %s', async (field) => {
    expect(await ask(agent, 'POST', '/data/svc_ticket', { ...question(), [field]: null })).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
  });

  it('is a fresh one when it is copied', async () => {
    const [solved] = await list(admin, 'svc_ticket', '?status=solved&limit=1');
    const copy = (await ask(agent, 'POST', `/data/svc_ticket/${solved.id}/clone`, {})).data;
    expect(await read((copy.record ?? copy).id)).toMatchObject({ status: 'open', owner_id: agent.id, first_replied_at: null, first_solved_at: null, solved_at: null, reopened_count: 0 });
  });
});

it('a ticket says through which channel it came, and nobody can say that it came through a web form: there is none yet', async () => {
  const { id } = await log(agent, { source: 'chat' });
  const REFUSED = { status: 400, code: 'VALIDATION_FAILED' };
  for (const who of [agent, lead, admin]) {
    expect(await ask(who, 'POST', '/data/svc_ticket', { ...question(), subject: 'By a form', source: 'web_form' })).toMatchObject(REFUSED);
    expect(await change(who, id, { source: 'web_form' })).toMatchObject(REFUSED);
    await ask(who, 'POST', '/data/svc_ticket/updateMany', { records: [{ id, data: { source: 'web_form' } }] });
    await ask(who, 'POST', '/data/svc_ticket/import', { format: 'json', rows: [{ ...question(), subject: 'By a form', source: 'web_form' }] });
  }
  expect((await read(id)).source).toBe('chat');
  expect(await list(admin, 'svc_ticket', '?search=By%20a%20form')).toEqual([]);
});

describe('what only a button or the app writes', () => {
  const VALUES = { status: 'closed', first_replied_at: LONG_AGO, first_solved_at: LONG_AGO, solved_at: LONG_AGO, reopened_count: 7, closed_at: LONG_AGO, close_reason: 'invalid', ticket_number: '999999' };
  const NEW = { status: 'open', first_replied_at: null, first_solved_at: null, solved_at: null, reopened_count: 0, closed_at: null, close_reason: null, duplicate_of: null, previous_ticket: null };
  /** The write goes through without these, and its answer names them. */
  const LEFT_OUT = expect.arrayContaining(Object.keys(VALUES));

  it.each([['an agent', () => agent], ['a lead', () => lead], ['the administrator', () => admin]] as const)('stays as it is when %s creates, edits or changes in bulk', async (_, who) => {
    const other = await log(who());
    const values = { ...VALUES, duplicate_of: other.id, previous_ticket: other.id };
    const made = await log(who(), values);
    expect(made).toMatchObject(NEW);
    expect(made.ticket_number).not.toBe('999999');

    const answer = await change(who(), made.id, { ...values, priority: 'high' });
    expect(answer.status).toBe(200);
    expect(answer.dropped).toEqual(LEFT_OUT);
    const after = { ...NEW, priority: 'high', ticket_number: made.ticket_number };
    expect(await read(made.id)).toMatchObject(after);

    await ask(who(), 'POST', '/data/svc_ticket/updateMany', { records: [{ id: made.id, data: values }] });
    await ask(who(), 'POST', '/batch', { operations: [{ object: 'svc_ticket', action: 'update', id: made.id, data: values }] });
    const imported = await ask(who(), 'POST', '/data/svc_ticket/import', { format: 'json', writeMode: 'upsert', matchFields: ['id'], rows: [{ id: made.id, ...values }] });
    expect(imported).toMatchObject({ status: 200, data: { updated: 1 }, dropped: LEFT_OUT });
    expect(await read(made.id)).toMatchObject(after);

    const subject = `Imported by ${who().id}`;
    expect(await ask(who(), 'POST', '/data/svc_ticket/import', { format: 'json', rows: [{ ...question(), ...values, subject }] })).toMatchObject({ data: { created: 1 }, dropped: LEFT_OUT });
    expect(await list(admin, 'svc_ticket', `?subject=${encodeURIComponent(subject)}`)).toMatchObject([NEW]);
  });

  it('is what the sender of the web form typed, too: no agent or lead gets around the contact with it', async () => {
    const { contact: _, ...withoutContact } = question();
    for (const who of [agent, lead]) {
      const { id } = await log(who);
      for (const field of ['submitted_name', 'submitted_company', 'submitted_contact']) {
        expect(await ask(who, 'POST', '/data/svc_ticket', { ...question(), [field]: 'Jonas Reed' }), field).toMatchObject(DENIED);
        expect(await change(who, id, { [field]: 'Jonas Reed' }), field).toMatchObject(DENIED);
      }
      expect(await ask(who, 'POST', '/data/svc_ticket', { ...withoutContact, submitted_name: 'Jonas Reed' })).toMatchObject(DENIED);
      expect(await change(who, id, { submitted_name: 'Jonas Reed', contact: null })).toMatchObject(DENIED);
      expect(await change(who, id, { contact: null })).toMatchObject({ status: 400, code: 'VALIDATION_FAILED' });
      expect(await read(id)).toMatchObject({ contact: clara.id, submitted_name: null, submitted_company: null, submitted_contact: null });
    }
  });

  it('is read by the team', async () => {
    const { id } = await arrives('Typed by its sender', { submitted_company: 'Ellison Ceramics' });
    const [ticket] = await list(agent, 'svc_ticket', `?id=${id}`);
    expect(ticket).toMatchObject({ contact: null, submitted_name: 'Mara Ellison', submitted_company: 'Ellison Ceramics' });
  });
});

describe('the company of a ticket', () => {
  const WRONG = { status: 400, code: 'COMPANY_NOT_OF_CONTACT' };

  it('follows from the contact when it is left empty', async () => {
    expect((await log(agent, { contact: priya.id })).customer).toBe(priya.customer);
    expect((await log(agent, { contact: nora.id })).customer).toBeNull();
  });

  it('is refused on a new ticket when it is not the contact\'s', async () => {
    expect(await ask(agent, 'POST', '/data/svc_ticket', { ...question(), customer: priya.customer })).toMatchObject(WRONG);
    expect(await ask(agent, 'POST', '/data/svc_ticket', { ...question(), contact: nora.id, customer: priya.customer })).toMatchObject(WRONG);
  });

  it('is refused on an edit that brings one which is not the contact\'s', async () => {
    const other = await add(agent, 'svc_customer', { name: 'Somewhere else' });
    const { id } = await log(agent);
    expect(await change(agent, id, { customer: priya.customer })).toMatchObject(WRONG);
    expect(await change(agent, id, { contact: priya.id, customer: other.id })).toMatchObject(WRONG);
    expect(await change(agent, id, { contact: nora.id, customer: other.id })).toMatchObject(WRONG);
    expect(await read(id)).toMatchObject({ contact: clara.id, customer: clara.customer });
    const without = await log(agent, { contact: nora.id });
    expect(await change(agent, without.id, { customer: priya.customer })).toMatchObject(WRONG);
  });

  it('follows when only the contact changes, also when the company from before is sent along or cleared', async () => {
    for (const sent of [{}, { customer: clara.customer }, { customer: null }]) {
      for (const contact of [priya, nora]) {
        const { id } = await log(agent);
        expect((await change(agent, id, { contact: contact.id, ...sent })).status).toBe(200);
        expect(await read(id), JSON.stringify(sent)).toMatchObject({ contact: contact.id, customer: contact.customer ?? null });
      }
    }
  });

  it('is chosen by hand on a ticket without a contact, stays when the contact is taken away, and gives way to that of a contact chosen later', async () => {
    const { id } = await arrives('Who is it');
    expect((await change(agent, id, { customer: priya.customer })).status).toBe(200);
    expect(await read(id)).toMatchObject({ contact: null, customer: priya.customer });
    expect((await change(agent, id, { contact: clara.id })).status).toBe(200);
    expect(await read(id)).toMatchObject({ contact: clara.id, customer: clara.customer });
    expect((await change(agent, id, { contact: null })).status).toBe(200);
    expect(await read(id)).toMatchObject({ contact: null, customer: clara.customer });
  });

  it('stays on old tickets when the contact moves to another company, and they can still be edited', async () => {
    const mover = await add(agent, 'svc_contact', { name: 'Moves on', customer: clara.customer });
    const { id } = await log(agent, { contact: mover.id });
    await ask(agent, 'PATCH', `/data/svc_contact/${mover.id}`, { customer: priya.customer });
    expect((await change(agent, id, { contact: mover.id, customer: clara.customer, subject: 'Still no sound' })).status).toBe(200);
    expect(await read(id)).toMatchObject({ customer: clara.customer, subject: 'Still no sound' });
  });
});

// Who may not read the contact gets neither: test/postgres/contact.test.ts.
describe('the telephone number and the chat account on a ticket', () => {
  const shown = async (id: string) => {
    const { contact_phone, contact_chat_account } = await read(id);
    return [contact_phone ?? null, contact_chat_account ?? null];
  };

  it('are those the contact has now, also on a closed ticket', async () => {
    const caller = await add(agent, 'svc_contact', { name: 'Has both', phone: '+12025550111', chat_account: 'has.both' });
    const { id } = await log(agent, { contact: caller.id });
    expect(await shown(id)).toEqual(['+12025550111', 'has.both']);
    expect((await ask(agent, 'POST', `/actions/svc_ticket/svc_close/${id}`, { params: { close_reason: 'invalid' } })).status).toBe(200);
    expect((await ask(agent, 'PATCH', `/data/svc_contact/${caller.id}`, { phone: '+12025550122' })).status).toBe(200);
    expect(await shown(id)).toEqual(['+12025550122', 'has.both']);
  });

  it('are empty where the contact has none, and on a ticket without a contact', async () => {
    for (const [name, numbers] of Object.entries({ neither: {}, number: { phone: '+12025550133' }, chat: { chat_account: 'only.chat' } })) {
      const caller = await add(agent, 'svc_contact', { name: `Has ${name}`, ...numbers });
      const { phone = null, chat_account = null } = numbers as Record<string, string>;
      expect(await shown((await log(agent, { contact: caller.id })).id), name).toEqual([phone, chat_account]);
    }
    expect(await shown((await arrives('By the web form')).id)).toEqual([null, null]);
  });
});

describe('a ticket nobody has', () => {
  let ticket: string;
  beforeEach(async () => void (ticket = await waiting()));

  it('waits in the default queue, and is claimed by an agent or a lead', async () => {
    expect(await read(ticket)).toMatchObject({ owner_id: null, queue: 'svc_support', status: 'open' });
    for (const who of [agent, lead]) {
      expect((await claim(who, ticket)).status).toBe(200);
      expect(await read(ticket)).toMatchObject({ owner_id: who.id, queue: 'svc_support' });
      expect((await putBack(who, ticket)).status).toBe(200);
    }
  });

  it('is not given to somebody else by an agent', async () => {
    expect(await change(agent, ticket, { owner_id: colleague.id })).toMatchObject(DENIED);
    expect(await give(agent, ticket, { ownerId: colleague.id })).toMatchObject(DENIED);
    expect((await read(ticket)).owner_id).toBeNull();
  });

  it('is not claimed or put back by an account without a position', async () => {
    expect(await claim(nobody, ticket)).toMatchObject(DENIED);
    expect((await putBack(nobody, ticket)).status).toBe(403);
    expect((await read(ticket)).owner_id).toBeNull();
  });
});

describe('a ticket an agent has', () => {
  let ticket: string;
  beforeEach(async () => void (ticket = (await log(agent)).id));
  const unchanged = async () => expect(await read(ticket)).toMatchObject({ owner_id: agent.id, queue: 'svc_support' });

  it('is given to no person and no other queue by an agent, whether it is theirs or a colleague\'s', async () => {
    for (const who of [agent, colleague]) {
      for (const values of [{ owner_id: colleague.id }, { queue: 'second_line' }, { queue: 'second_line', owner_id: null }]) {
        expect(await change(who, ticket, values), JSON.stringify(values)).toMatchObject(DENIED);
      }
      for (const to of [{ ownerId: colleague.id }, { queue: 'second_line' }]) expect(await give(who, ticket, to), JSON.stringify(to)).toMatchObject(DENIED);
    }
    await unchanged();
  });

  it('is not given away in bulk or by an import either', async () => {
    for (const data of [{ owner_id: colleague.id }, { queue: 'second_line', owner_id: null }]) {
      await ask(colleague, 'POST', '/data/svc_ticket/updateMany', { records: [{ id: ticket, data }] });
      await ask(colleague, 'POST', '/batch', { operations: [{ object: 'svc_ticket', action: 'update', id: ticket, data }] });
      await ask(colleague, 'POST', '/data/svc_ticket/import', { format: 'json', writeMode: 'upsert', matchFields: ['id'], rows: [{ id: ticket, ...data }] });
      await unchanged();
    }
  });

  it('is put back by its owner and by a lead, and by no other agent', async () => {
    expect(await putBack(colleague, ticket)).toMatchObject({ status: 403 });
    await unchanged();
    for (const who of [agent, lead]) {
      expect((await putBack(who, ticket)).status).toBe(200);
      expect(await read(ticket)).toMatchObject({ owner_id: null, queue: 'svc_support', status: 'open' });
      await claim(agent, ticket);
    }
  });

  it('is given to another person and another queue by a lead, whose agents do not claim it there', async () => {
    expect((await give(lead, ticket, { ownerId: colleague.id })).status).toBe(200);
    expect(await read(ticket)).toMatchObject({ owner_id: colleague.id, queue: 'svc_support' });
    expect((await give(lead, ticket, { queue: 'second_line' })).status).toBe(200);
    expect(await read(ticket)).toMatchObject({ owner_id: null, queue: 'second_line' });
    expect(await claim(agent, ticket)).toMatchObject(DENIED);
  });
});

it('no agent logs a ticket for somebody else or into another queue, also not by an import', async () => {
  for (const values of [{ owner_id: colleague.id }, { queue: 'second_line' }]) {
    expect(await ask(agent, 'POST', '/data/svc_ticket', { ...question(), subject: 'Not mine', ...values }), JSON.stringify(values)).toMatchObject(DENIED);
    await ask(agent, 'POST', '/data/svc_ticket/import', { format: 'json', rows: [{ ...question(), subject: 'Not mine', ...values }] });
  }
  expect(await list(admin, 'svc_ticket', '?search=Not%20mine')).toEqual([]);
  // What the two rows lack is the right, and nothing else.
  await ask(agent, 'POST', '/data/svc_ticket/import', { format: 'json', rows: [{ ...question(), subject: 'Mine by import' }] });
  expect(await list(admin, 'svc_ticket', '?search=Mine%20by%20import')).toMatchObject([{ owner_id: agent.id, queue: 'svc_support', status: 'open' }]);
});

describe('a ticket that arrives without an owner, as one from the web form', () => {
  it('waits in the default queue, with no contact', async () => {
    expect(await arrives('From the form')).toMatchObject({ owner_id: null, queue: 'svc_support', status: 'open', contact: null, submitted_name: 'Mara Ellison' });
  });

  it('goes where a rule of the administrator says, and has the default queue when that is a person, so that it can be put back', async () => {
    const rule = { object_name: 'svc_ticket', active: true };
    const toQueue = await add(admin, 'sys_assignment_rule', { ...rule, name: 'to_second', label: 'To the second line', recipient_type: 'queue', recipient_id: 'second_line' });
    expect(await arrives('For the second line')).toMatchObject({ owner_id: null, queue: 'second_line' });
    await ask(admin, 'PATCH', `/data/sys_assignment_rule/${toQueue.id}`, { active: false });

    const toPerson = await add(admin, 'sys_assignment_rule', { ...rule, name: 'to_agent', label: 'To the agent', recipient_type: 'user', recipient_id: agent.id });
    const ticket = await arrives('For the agent');
    expect(ticket).toMatchObject({ owner_id: agent.id, queue: 'svc_support' });
    expect((await putBack(agent, ticket.id)).status).toBe(200);
    expect(await read(ticket.id)).toMatchObject({ owner_id: null, queue: 'svc_support' });
    await ask(admin, 'PATCH', `/data/sys_assignment_rule/${toPerson.id}`, { active: false });
  });
});

it('both positions are in the default queue', () => {
  // A lead may take a ticket without being in its queue, so no claim would show that they are missing.
  const queue = config.queues!.find(({ name }) => name === 'svc_support')!;
  expect(queue.members).toEqual([{ type: 'position', value: 'svc_agent' }, { type: 'position', value: 'svc_team_lead' }]);
});

it('a ticket whose queue is emptied goes to the default queue', async () => {
  const { id } = await log(agent);
  expect((await give(lead, id, { queue: 'second_line' })).status).toBe(200);
  expect((await change(lead, id, { queue: null })).status).toBe(200);
  expect((await read(id)).queue).toBe('svc_support');
});

it('a ticket that waits for the customer is put back', async () => {
  const [ticket] = await list(admin, 'svc_ticket', '?status=waiting&limit=1');
  expect((await give(lead, ticket.id, { ownerId: agent.id })).status).toBe(200);
  expect((await putBack(agent, ticket.id)).status).toBe(200);
  expect(await read(ticket.id)).toMatchObject({ owner_id: null, queue: 'svc_support', status: 'waiting' });
});

it('a solved ticket is not put back but can be given to another queue, and a closed one is changed by nobody', async () => {
  const [[solved], [closed]] = await Promise.all(['solved', 'closed'].map((status) => list(admin, 'svc_ticket', `?status=${status}&limit=1`)));
  expect((await give(lead, solved.id, { ownerId: agent.id })).status).toBe(200);
  for (const who of [agent, lead]) {
    expect(await putBack(who, solved.id)).toMatchObject({ status: 409, code: 'TICKET_NOT_IN_WORK' });
    expect(await change(who, solved.id, { owner_id: null })).toMatchObject({ status: 409, code: 'TICKET_NOT_IN_WORK' });
    expect(await give(who, solved.id, { queue: 'svc_support' })).toMatchObject({ status: 409, code: 'TICKET_NOT_IN_WORK' });
  }
  expect((await read(solved.id)).owner_id).toBe(agent.id);
  expect((await give(lead, solved.id, { queue: 'second_line' })).status).toBe(200);
  expect(await read(solved.id)).toMatchObject({ owner_id: null, queue: 'second_line', status: 'solved' });

  for (const who of [agent, lead, admin]) expect(await change(who, closed.id, { subject: 'Changed' })).toMatchObject({ status: 409, code: 'RECORD_LOCKED' });
  expect(await give(lead, closed.id, { ownerId: agent.id })).toMatchObject({ status: 409, code: 'RECORD_LOCKED' });
  expect(await read(closed.id)).toMatchObject({ subject: closed.subject, owner_id: closed.owner_id });
});

it('a lead reads the names of the queues and changes none', async () => {
  const [queue] = await list(lead, 'sys_queue');
  expect(queue.name).toBe('second_line');
  expect(await ask(lead, 'PATCH', `/data/sys_queue/${queue.id}`, { label: 'Mine' })).toMatchObject(DENIED);
  expect(await ask(lead, 'POST', '/data/sys_queue', { name: 'third_line', label: 'Third Line' })).toMatchObject(DENIED);
  for (const who of [agent, nobody]) expect(await ask(who, 'GET', '/data/sys_queue')).toMatchObject(DENIED);
});

it('a company, a contact and a type stay while a ticket names them', async () => {
  const company = await add(admin, 'svc_customer', { name: 'Has a ticket' });
  const contact = await add(admin, 'svc_contact', { name: 'Asks', customer: company.id });
  const type = await add(admin, 'svc_ticket_type', { name: 'Praise' });
  await log(agent, { contact: contact.id, ticket_type: type.id });
  await ask(admin, 'PATCH', `/data/svc_contact/${contact.id}`, { customer: null }); // the ticket alone names the company then
  for (const [object, { id }] of [['svc_customer', company], ['svc_contact', contact], ['svc_ticket_type', type]] as const) {
    expect(await ask(admin, 'DELETE', `/data/${object}/${id}`), object).toMatchObject({ status: 409, code: 'DELETE_RESTRICTED' });
  }
});
