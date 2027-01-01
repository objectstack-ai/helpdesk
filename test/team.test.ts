import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// The table *Who may do what* of docs/phases/01/README.md, as far as the app holds its objects, on the demo company. A card that adds an object adds
// it to OBJECTS, which also asks for it as somebody without a position.
const OBJECTS = {
  hd_customer: { team: 'read, create, edit', search: 'Birchwood' },
  hd_contact: { team: 'read, create, edit', search: 'Clara' },
  hd_ticket_type: { team: 'read', search: 'Refund' },
};
const objects = Object.entries(OBJECTS);
const DENIED = { status: 403, code: 'PERMISSION_DENIED' };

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
const search = async (who: string, words: string) => (await list(who, 'hd_contact', `?search=${encodeURIComponent(words)}`)).map(({ name }) => name);
const create = async (who: string, object: string, values: Record<string, unknown>) => {
  const answer = await ask(who, 'POST', `/data/${object}`, values);
  expect(answer.status, JSON.stringify(answer.data)).toBe(201);
  return answer.data.record as Record<string, any>;
};

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  admin = await stack.signIn();
  const join = async (name: string, position?: string) => {
    const token = await stack.signUp(`${name}@example.com`);
    if (position) await create(admin, 'sys_user_position', { user_id: (await stack.contextFor(token)).userId, position });
    return token;
  };
  agent = await join('agent', 'hd_agent');
  lead = await join('lead', 'hd_team_lead');
  nobody = await join('nobody');
});
afterAll(() => stack?.stop());

describe.each(objects)('%s, for an account without a position', (object, { search: words }) => {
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
    const [{ id, name }] = await list(admin, object);
    expect(await ask(nobody, 'POST', `/data/${object}`, { name: 'Mine' })).toMatchObject(DENIED);
    expect(await ask(nobody, 'PATCH', `/data/${object}/${id}`, { name: 'Mine' })).toMatchObject(DENIED);
    expect(await ask(nobody, 'DELETE', `/data/${object}/${id}`)).toMatchObject(DENIED);
    expect((await ask(admin, 'GET', `/data/${object}/${id}`)).data.record.name).toBe(name);
  });
});

it('a contact does not show its company to an account without a position either', async () => {
  expect((await list(agent, 'hd_contact', '?search=Clara&expand=customer'))[0].customer.name).toBe('Birchwood Trading');
  expect(await ask(nobody, 'GET', '/data/hd_contact?search=Clara&expand=customer')).toMatchObject(DENIED);
});

describe.each([['an agent', () => agent], ['a team lead', () => lead]])('%s', (_, who) => {
  it.each(objects)('has the rights of the table on %s, also on what somebody else made', async (object, { team }) => {
    const { id } = await create(admin, object, { name: 'Made by the administrator' });
    const may = {
      read: (await ask(who(), 'GET', `/data/${object}/${id}`)).status === 200,
      create: (await ask(who(), 'POST', `/data/${object}`, { name: 'Made by the team' })).status === 201,
      edit: (await ask(who(), 'PATCH', `/data/${object}/${id}`, { name: 'Changed' })).status === 200,
      delete: (await ask(who(), 'DELETE', `/data/${object}/${id}`)).status === 200,
    };
    expect(Object.entries(may).filter(([, allowed]) => allowed).map(([right]) => right).join(', ')).toBe(team);
  });

  it('cannot delete what they made themselves', async () => {
    const { id } = await create(who(), 'hd_contact', { name: 'Entered by mistake' });
    expect(await ask(who(), 'DELETE', `/data/hd_contact/${id}`)).toMatchObject(DENIED);
  });

  it('has no right over the system', async () => {
    const { userId, systemPermissions } = await stack.contextFor(who());
    expect(systemPermissions!.filter((capability) => !capability.startsWith('hd_'))).toEqual([]);
    expect(await ask(who(), 'POST', '/data/sys_user_position', { user_id: userId, position: 'hd_team_lead' })).toMatchObject(DENIED);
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
    expect(await create(agent, 'hd_contact', { name: 'Walks in' })).toMatchObject({ name: 'Walks in', customer: null, active: true });
  });

  it('keeps its company from being deleted, also by the administrator', async () => {
    const company = await create(agent, 'hd_customer', { name: 'Has a contact' });
    await create(agent, 'hd_contact', { name: 'Works there', customer: company.id });
    expect(await ask(admin, 'DELETE', `/data/hd_customer/${company.id}`)).toMatchObject({ status: 409, code: 'DELETE_RESTRICTED' });
  });
});

it('the demo company has three companies, a person without one, and three ticket types, in both languages', () => {
  const of = (object: string, language: string) => config.data!.filter((seed) => seed.object === object && seed.locale?.includes(language)).flatMap((seed) => seed.records);
  for (const language of ['en', 'zh-Hans']) {
    expect(of('hd_customer', language)).toHaveLength(3);
    expect(of('hd_contact', language).filter((contact) => !contact.customer)).toHaveLength(1);
    expect(of('hd_ticket_type', language)).toHaveLength(3);
  }
  expect(config.demoStaff!.map(({ position }) => position).sort()).toEqual(['hd_agent', 'hd_agent', 'hd_team_lead']);
});
