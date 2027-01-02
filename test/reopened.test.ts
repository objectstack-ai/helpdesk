import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

// When a ticket was first solved, and how often it was opened again. What happens when several press at once is in test/postgres/reply.test.ts and, on the
// database of the cloud, in test/cloud.test.ts. Who can write the two fields is in test/ticket.test.ts.
let stack: VerifyStack;
let admin: string;
let agent: string;
let lead: string;
let contact: string;
let other: string;

const ask = async (who: string, method: string, path: string, body?: unknown) => {
  const response = await stack.apiAs(who, method, path, body);
  const json: any = await response.json();
  return { status: response.status, data: json.data ?? json };
};
const log = async () => (await ask(agent, 'POST', '/data/svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact })).data.record.id as string;
const read = async (id: string) => (await ask(admin, 'GET', `/data/svc_ticket/${id}`)).data.record as Record<string, any>;
/** The app itself, for a ticket as it was before the two fields. */
const asApp = async (id: string, values: object) => {
  const data = await stack.kernel.getServiceAsync<any>('objectql');
  await data.update('svc_ticket', { id, ...values }, { context: { isSystem: true, tenantId: (await stack.contextFor(admin)).tenantId } });
};

const SAID = { body: 'It is still silent.', channel: 'chat' };
const STEPS = {
  solve: () => [agent, 'svc_mark_solved', {}],
  answer: () => [agent, 'svc_log_answer', SAID],
  'answer, still ours': () => [agent, 'svc_log_answer', { ...SAID, still_ours: true }],
  message: () => [agent, 'svc_log_message', SAID],
  note: () => [agent, 'svc_add_note', { body: 'Her headset is four years old.' }],
  'open again': () => [lead, 'svc_open_again', {}],
  'close as solved': () => [lead, 'svc_close', { close_reason: 'solved' }],
  'close several as solved': () => [lead, 'svc_close_several', { close_reason: 'solved' }],
  'close as duplicate': () => [agent, 'svc_close', { close_reason: 'duplicate', duplicate_of: other }],
  'close as invalid': () => [agent, 'svc_close', { close_reason: 'invalid' }],
  'close several as invalid': () => [agent, 'svc_close_several', { close_reason: 'invalid' }],
} satisfies Record<string, () => [string, string, object]>;
type Step = keyof typeof STEPS;
const does = async (step: Step, id: string) => {
  const [who, button, params] = STEPS[step]();
  return ask(who as string, 'POST', `/actions/svc_ticket/${button}/${id}`, { params });
};
const walk = async (id: string, steps: readonly Step[]) => {
  for (const step of steps) {
    const { status, data } = await does(step, id);
    expect(status, `${step} ${JSON.stringify(data)}`).toBe(200);
  }
};

beforeAll(async () => {
  stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  admin = await stack.signIn();
  const join = async (name: string, position: string) => {
    const token = await stack.signUp(`${name}@example.com`);
    expect((await ask(admin, 'POST', '/data/sys_user_position', { user_id: (await stack.contextFor(token)).userId, position })).status).toBe(201);
    return token;
  };
  agent = await join('agent', 'svc_agent');
  lead = await join('lead', 'svc_team_lead');
  contact = (await ask(admin, 'GET', '/data/svc_contact')).data.records[0].id;
  other = await log();
});
afterAll(() => stack?.stop());

it('solved, a message of the customer, solved, closed and opened again: the count is 2, and the first time of solving stays', async () => {
  const id = await log();
  expect(await read(id)).toMatchObject({ reopened_count: 0, first_solved_at: null });
  await walk(id, ['solve']);
  const { solved_at: first } = await read(id);
  expect(first).toBeTruthy();
  await walk(id, ['message']);
  expect(await read(id)).toMatchObject({ status: 'open', reopened_count: 1, first_solved_at: first, solved_at: null });
  await walk(id, ['solve', 'close as solved']);
  const closed = await read(id);
  expect(closed).toMatchObject({ reopened_count: 1, first_solved_at: first });
  expect(Date.parse(closed.solved_at)).toBeGreaterThan(Date.parse(first));
  await walk(id, ['open again']);
  expect(await read(id)).toMatchObject({ status: 'open', reopened_count: 2, first_solved_at: first, solved_at: null });
});

describe('counted and solved', () => {
  it.each<[steps: Step[], count: number, solved: boolean]>([
    [['message'], 0, false],
    [['answer', 'message', 'message'], 0, false],
    [['solve'], 0, true],
    [['answer', 'solve'], 0, true],
    [['solve', 'note'], 0, true],
    [['solve', 'open again'], 1, true],
    [['solve', 'message', 'message'], 1, true],
    [['solve', 'message', 'answer', 'message'], 1, true],
    // The team adds something by itself: no question came back.
    [['solve', 'answer'], 0, true],
    [['solve', 'answer, still ours'], 0, true],
    [['solve', 'answer', 'message'], 0, true],
    [['close as solved'], 0, true],
    [['answer', 'close as solved'], 0, true],
    [['close several as solved'], 0, true],
    [['solve', 'close as solved', 'open again'], 1, true],
    [['close as duplicate'], 0, false],
    [['close as invalid'], 0, false],
    [['close several as invalid'], 0, false],
    [['close as duplicate', 'open again'], 1, false],
    [['close as invalid', 'open again', 'close as invalid', 'open again'], 2, false],
    [['solve', 'close as duplicate'], 0, true],
    [['solve', 'close as invalid', 'open again'], 1, true],
    [['close as solved', 'open again', 'close as solved', 'open again', 'solve', 'message'], 3, true],
  ])('%j: %i, %s', async (steps, count, solved) => {
    const id = await log();
    let first: string | null = null;
    for (const step of steps) {
      await walk(id, [step]);
      const ticket = await read(id);
      first ??= ticket.solved_at;
      expect(ticket.first_solved_at, step).toBe(first);
    }
    expect([(await read(id)).reopened_count, !!first]).toEqual([count, solved]);
  });
});

it('a button that is refused counts nothing', async () => {
  const id = await log();
  for (const [before, refused] of [[[], 'open again'], [['close as solved'], 'message'], [[], 'answer'], [[], 'close as solved'], [['open again'], 'open again']] as [Step[], Step][]) {
    await walk(id, before);
    const ticket = await read(id);
    expect((await does(refused, id)).status, refused).toBe(409);
    expect(await read(id), refused).toEqual(ticket);
  }
});

describe('a ticket that was solved before the app had the two fields', () => {
  const SOLVED_AT = '2026-06-01T10:00:00.000Z';
  it.each<[step: Step, count: number | null]>([
    ['open again', 1], ['message', 1], ['answer', null], ['answer, still ours', null], ['close as solved', null], ['close as duplicate', null], ['close as invalid', null],
  ])('%s: the first time is that from before, and the count is %s', async (step, count) => {
    const id = await log();
    await asApp(id, { status: 'solved', solved_at: SOLVED_AT, first_solved_at: null, reopened_count: null });
    await walk(id, [step]);
    expect(await read(id)).toMatchObject({ first_solved_at: SOLVED_AT, reopened_count: count });
  });

  it('closed as solved and opened again: both values', async () => {
    const id = await log();
    await asApp(id, { status: 'closed', close_reason: 'solved', solved_at: SOLVED_AT, closed_at: SOLVED_AT, first_solved_at: null, reopened_count: null });
    await walk(id, ['open again']);
    expect(await read(id)).toMatchObject({ first_solved_at: SOLVED_AT, reopened_count: 1, solved_at: null });
  });
});
