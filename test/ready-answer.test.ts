import { afterAll, beforeAll, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// Ready answers in *Log an Answer*, on the demo company. Who may read and write them is a row in test/team.test.ts; their dialog is in test/browser/ready-answer.spec.ts.
let stack: VerifyStack;
let admin: string;
let agent: string;
let lead: string;
let otherLead: string;
let contact: string;

const ask = async (who: string, method: string, path: string, body?: unknown) => {
  const response = await stack.apiAs(who, method, path, body);
  const json: any = await response.json();
  const error = typeof json.error === 'object' ? json.error : json;
  return { status: response.status, code: error.declaredCode ?? error.code, data: json.data ?? json };
};
const create = async (who: string, object: string, values: object) => {
  const answer = await ask(who, 'POST', `/data/${object}`, values);
  expect(answer.status, JSON.stringify(answer.data)).toBe(201);
  return answer.data.record as Record<string, any>;
};
const OBJECT = '/data/svc_canned_reply';
const TEXT = 'Please switch the headset off and on.\nThen wait a minute.';
const ready = (values: object = {}) => create(lead, 'svc_canned_reply', { name: 'Headset', body: TEXT, ...values });
const log = async () => (await create(agent, 'svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact })).id as string;
const answer = (ticket: string, params: object) => ask(agent, 'POST', `/actions/svc_ticket/svc_log_answer/${ticket}`, { params: { channel: 'mail', ...params } });
const saved = async (ticket: string) => ((await ask(admin, 'GET', `/data/svc_reply?ticket=${ticket}`)).data.records as Record<string, any>[]).map(({ body }) => body);
const status = async (ticket: string) => (await ask(admin, 'GET', `/data/svc_ticket/${ticket}`)).data.record.status;

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  admin = await stack.signIn();
  const join = async (name: string, position: string) => {
    const token = await stack.signUp(`${name}@example.com`);
    await create(admin, 'sys_user_position', { user_id: (await stack.contextFor(token)).userId, position });
    return token;
  };
  agent = await join('agent', 'svc_agent');
  lead = await join('lead', 'svc_team_lead');
  otherLead = await join('other-lead', 'svc_team_lead');
  contact = (await ask(admin, 'GET', '/data/svc_contact')).data.records[0].id;
});
afterAll(() => stack?.stop());

it('the answer is the chosen text, a blank line, and what was typed; either one may be missing', async () => {
  const { id } = await ready();
  for (const [params, text] of [
    [{ ready_answer: id, body: 'Call me if it stays silent.' }, `${TEXT}\n\nCall me if it stays silent.`],
    [{ ready_answer: id }, TEXT],
    [{ ready_answer: id, body: '' }, TEXT],
    [{ ready_answer: id, body: ' \n ' }, TEXT],
    [{ body: 'Typed alone.' }, 'Typed alone.'],
    [{ body: '  Indented.\n' }, '  Indented.\n'],
    [{ ready_answer: null, body: 'Typed alone.' }, 'Typed alone.'],
  ] as const) {
    const ticket = await log();
    expect((await answer(ticket, params)).status, JSON.stringify(params)).toBe(200);
    expect(await saved(ticket)).toEqual([text]);
    expect(await status(ticket)).toBe('waiting');
  }
});

it('without a ready answer and without a text nothing is logged', async () => {
  const ticket = await log();
  for (const params of [{}, { body: '' }, { body: ' \n ' }, { ready_answer: null }, { body: 5 }, { body: ['a'] }]) {
    expect(await answer(ticket, params), JSON.stringify(params)).toMatchObject({ status: 400, code: 'ANSWER_EMPTY' });
  }
  expect([await saved(ticket), await status(ticket)]).toEqual([[], 'open']);
});

it('one that is not active, or is none, is refused when it is sent by its id, also beside a typed text', async () => {
  const { id: off } = await ready({ active: false });
  const { id: gone } = await ready();
  expect((await ask(admin, 'DELETE', `${OBJECT}/${gone}`)).status).toBe(200);
  const ticket = await log();
  for (const body of [undefined, 'Typed too.']) {
    expect(await answer(ticket, { ready_answer: off, body })).toMatchObject({ status: 409, code: 'READY_ANSWER_NOT_ACTIVE' });
    for (const none of [gone, contact]) expect((await answer(ticket, { ready_answer: none, body })).status).toBe(404);
  }
  expect([await saved(ticket), await status(ticket)]).toEqual([[], 'open']);
});

it('a logged reply keeps its text when the ready answer is changed, switched off and deleted', async () => {
  const { id } = await ready();
  const ticket = await log();
  await answer(ticket, { ready_answer: id });
  for (const values of [{ body: 'Something else.' }, { active: false }]) {
    expect((await ask(lead, 'PATCH', `${OBJECT}/${id}`, values)).status).toBe(200);
    expect(await saved(ticket)).toEqual([TEXT]);
  }
  expect((await ask(admin, 'DELETE', `${OBJECT}/${id}`)).status).toBe(200);
  expect(await saved(ticket)).toEqual([TEXT]);
});

it('a lead changes what another lead wrote', async () => {
  const { id } = await ready();
  expect((await ask(otherLead, 'PATCH', `${OBJECT}/${id}`, { body: 'Shorter.' })).status).toBe(200);
  expect((await ask(agent, 'GET', `${OBJECT}/${id}`)).data.record.body).toBe('Shorter.');
});

/** Each way to write one over the API, with what it changes when it is allowed. */
const values = { name: 'Written in a test', body: 'Hello' };
const object = 'svc_canned_reply';
const WAYS: [what: string, (id: string) => [method: string, path: string, body?: unknown]][] = [
  ['create', () => ['POST', OBJECT, values]],
  ['update', (id) => ['PATCH', `${OBJECT}/${id}`, values]],
  ['delete', (id) => ['DELETE', `${OBJECT}/${id}`]],
  ['clone', (id) => ['POST', `${OBJECT}/${id}/clone`, {}]],
  ['createMany', () => ['POST', `${OBJECT}/createMany`, [values]]],
  ['updateMany', (id) => ['POST', `${OBJECT}/updateMany`, { records: [{ id, data: values }] }]],
  ['deleteMany', (id) => ['POST', `${OBJECT}/deleteMany`, { ids: [id] }]],
  ['import', () => ['POST', `${OBJECT}/import`, { format: 'json', rows: [values] }]],
  ['import over one', (id) => ['POST', `${OBJECT}/import`, { format: 'json', writeMode: 'upsert', matchFields: ['id'], rows: [{ id, ...values }] }]],
  ['batch create', () => ['POST', '/batch', { operations: [{ object, action: 'create', data: values }] }]],
  ['batch update', (id) => ['POST', '/batch', { operations: [{ object, action: 'update', id, data: values }] }]],
  ['batch delete', (id) => ['POST', '/batch', { operations: [{ object, action: 'delete', id }] }]],
];
it.each(WAYS)('an agent changes nothing by %s, and the administrator does', async (_, way) => {
  const { id } = await ready();
  const all = async () => (await ask(admin, 'GET', `${OBJECT}?limit=200`)).data.records;
  const before = await all();
  const refused = await ask(agent, ...way(id));
  expect(await all(), JSON.stringify(refused)).toEqual(before);
  const done = await ask(admin, ...way(id)); // the call itself works
  expect(await all(), JSON.stringify(done)).not.toEqual(before);
});
