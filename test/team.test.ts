import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// The table *Who may do what* of docs/phases/01/README.md, as far as the app holds its objects, on the demo company. A card that adds an object adds
// a row to OBJECTS, which also asks for it as somebody without a position. `search` finds a demo record, and `valid` is enough to create one. More on a
// ticket is in test/ticket.test.ts, and on a reply or a note, which only the buttons of a ticket make, in test/reply.test.ts.
const OBJECTS = {
  svc_ticket: { agent: 'read, create, edit', lead: 'read, create, edit', search: 'Parcel', valid: { subject: 'Made in a test', description: 'Is it?', contact: '' } },
  svc_customer: { agent: 'read, create, edit', lead: 'read, create, edit', search: 'Birchwood', valid: { name: 'Made in a test' } },
  svc_contact: { agent: 'read, create, edit', lead: 'read, create, edit', search: 'Clara', valid: { name: 'Made in a test' } },
  svc_reply: { agent: 'read', lead: 'read', search: 'sign-in', valid: { body: 'Made in a test' } },
  svc_note: { agent: 'read', lead: 'read', search: 'label', valid: { body: 'Made in a test' } },
  svc_canned_reply: { agent: 'read', lead: 'read, create, edit', search: 'holidays', valid: { name: 'Made in a test', body: 'It is.' } },
  svc_ticket_type: { agent: 'read', lead: 'read', search: 'Refund', valid: { name: 'Made in a test' } },
};
const objects = Object.entries(OBJECTS);
const DENIED = { status: 403, code: 'PERMISSION_DENIED' };
/** What everybody is told who creates a reply or a note past the buttons, whatever their rights. */
const ONLY_BY_A_BUTTON = { status: 405, code: 'OBJECT_API_METHOD_NOT_ALLOWED' };
const byAButton = (object: string) => ['svc_reply', 'svc_note'].includes(object);

let stack: VerifyStack;
let admin: string;
let agent: string;
let lead: string;
let nobody: string;

const ask = async (who: string, method: string, path: string, body?: unknown) => {
  const response = await stack.apiAs(who, method, path, body);
  const json: any = await response.json();
  return { status: response.status, code: json.code ?? json.error?.code, data: json.data ?? json };
};
const list = async (who: string, object: string, query = '') => (await ask(who, 'GET', `/data/${object}${query}`)).data.records as Record<string, any>[];
const search = async (who: string, words: string) => (await list(who, 'svc_contact', `?search=${encodeURIComponent(words)}`)).map(({ name }) => name);
const create = async (who: string, object: string, values: Record<string, unknown>) => {
  const answer = await ask(who, 'POST', `/data/${object}`, values);
  expect(answer.status, JSON.stringify(answer.data)).toBe(201);
  return answer.data.record as Record<string, any>;
};
/** A record that somebody else made. */
const another = async (object: string, valid: Record<string, unknown>) => (byAButton(object) ? (await list(admin, object))[0] : create(admin, object, valid));

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  admin = await stack.signIn();
  const join = async (name: string, position?: string) => {
    const token = await stack.signUp(`${name}@example.com`);
    if (position) await create(admin, 'sys_user_position', { user_id: (await stack.contextFor(token)).userId, position });
    return token;
  };
  agent = await join('agent', 'svc_agent');
  lead = await join('lead', 'svc_team_lead');
  nobody = await join('nobody');
  OBJECTS.svc_ticket.valid.contact = (await list(admin, 'svc_contact'))[0].id;
});
afterAll(() => stack?.stop());

describe.each(objects)('%s, for an account without a position', (object, { search: words, valid }) => {
  it('is refused as a list, in a search, in a count and by address', async () => {
    const [{ id }] = await list(admin, object);
    for (const path of ['', `?search=${words}`, '?limit=1&count=true', `/${id}`]) {
      expect(await ask(nobody, 'GET', `/data/${object}${path}`), path).toMatchObject(DENIED);
    }
    expect(await ask(nobody, 'POST', `/data/${object}/query`, {})).toMatchObject(DENIED);
    expect(await ask(nobody, 'POST', '/analytics/query', { cube: object, measures: ['count'] })).toMatchObject(DENIED);
  });

  it('is not in the search over everything, where an agent finds it', async () => {
    const hits = async (who: string) => (await ask(who, 'GET', `/search?q=${words}`)).data.hits.map((hit: { object: string }) => hit.object);
    expect(await hits(agent)).toContain(object);
    expect(await hits(nobody)).toEqual([]);
  });

  it('cannot be created, changed or deleted', async () => {
    const path = `/data/${object}/${(await list(admin, object))[0].id}`;
    const before = await ask(admin, 'GET', path);
    expect(await ask(nobody, 'POST', `/data/${object}`, valid)).toMatchObject(byAButton(object) ? ONLY_BY_A_BUTTON : DENIED);
    expect(await ask(nobody, 'PATCH', path, valid)).toMatchObject(DENIED);
    expect(await ask(nobody, 'DELETE', path)).toMatchObject(DENIED);
    expect(await ask(admin, 'GET', path)).toEqual(before);
  });
});

it('tickets are not counted for an account without a position, where an agent counts them', async () => {
  const count = (who: string) => ask(who, 'POST', '/analytics/query', { cube: 'svc_ticket', measures: ['count'], dimensions: ['status'] });
  expect((await count(agent)).status).toBe(200);
  expect(await count(nobody)).toMatchObject(DENIED);
});

it('a contact does not show its company to an account without a position either', async () => {
  expect((await list(agent, 'svc_contact', '?search=Clara&expand=customer'))[0].customer.name).toBe('Birchwood Trading');
  expect(await ask(nobody, 'GET', '/data/svc_contact?search=Clara&expand=customer')).toMatchObject(DENIED);
});

describe.each([['agent', () => agent], ['lead', () => lead]] as const)('the %s', (position, who) => {
  it.each(objects)('has the rights of the table on %s, also on what somebody else made, and no export', async (object, { [position]: rights, valid }) => {
    const { id } = await another(object, valid);
    const may = {
      read: (await ask(who(), 'GET', `/data/${object}/${id}`)).status === 200,
      create: (await ask(who(), 'POST', `/data/${object}`, valid)).status === 201,
      edit: (await ask(who(), 'PATCH', `/data/${object}/${id}`, valid)).status === 200,
      delete: (await ask(who(), 'DELETE', `/data/${object}/${id}`)).status === 200,
    };
    expect(Object.entries(may).filter(([, allowed]) => allowed).map(([right]) => right).join(', ')).toBe(rights);
    expect(await ask(who(), 'GET', `/data/${object}/export`)).toMatchObject({ status: 403, code: 'EXPORT_NOT_PERMITTED' });
  });

  it.each(objects.filter(([, { [position]: rights }]) => rights.includes('create')))('cannot delete a record of %s they made themselves', async (object, { valid }) => {
    const { id } = await create(who(), object, valid);
    expect(await ask(who(), 'DELETE', `/data/${object}/${id}`)).toMatchObject(DENIED);
  });

  it('has no right over the system', async () => {
    const { userId, systemPermissions } = await stack.contextFor(who());
    expect(systemPermissions!.filter((capability) => !capability.startsWith('svc_'))).toEqual([]);
    expect(await ask(who(), 'POST', '/data/sys_user_position', { user_id: userId, position: 'svc_team_lead' })).toMatchObject(DENIED);
    expect(await ask(who(), 'POST', '/data/sys_user_permission_set', { user_id: userId, permission_set: 'admin_full_access' })).toMatchObject(DENIED);
    expect(await ask(who(), 'GET', '/data/sys_user_position')).toMatchObject(DENIED);
    expect(await ask(who(), 'GET', '/data/sys_setting')).toMatchObject(DENIED);
  });
});

describe('a contact', () => {
  it('is found by name, chat account and mail address', async () => {
    for (const words of ['whitmore', 'Clara W', 'clara.birchwood', 'clara@birchwood']) expect(await search(agent, words), words).toEqual(['Clara Whitmore']);
  });

  it('is found by the telephone number: with or without the country, its end, and with spaces', async () => {
    for (const words of ['+12025550112', '2025550112', '0112', '202 555 0112', '+1 202 555 0112']) expect(await search(agent, words), words).toEqual(['Clara Whitmore']);
  });

  it('needs no company', async () => {
    expect(await create(agent, 'svc_contact', { name: 'Walks in' })).toMatchObject({ name: 'Walks in', customer: null, active: true });
  });

  it('keeps its company from being deleted, also by the administrator', async () => {
    const company = await create(agent, 'svc_customer', { name: 'Has a contact' });
    await create(agent, 'svc_contact', { name: 'Works there', customer: company.id });
    expect(await ask(admin, 'DELETE', `/data/svc_customer/${company.id}`)).toMatchObject({ status: 409, code: 'DELETE_RESTRICTED' });
  });
});
