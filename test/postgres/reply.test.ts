import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type RunningApp, type User } from '../kit/app';

// Two people do something with one ticket at the same moment, on two servers, as a customer runs them.
let app: RunningApp;
let one: User;
let other: User;
let contact: string;

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  const second = await app.startAnother();
  const [first, next] = await app.users(2, 'svc_agent');
  [one, other] = [first, next.at(second)];
  contact = (await one.create('svc_contact', { name: 'Clara Whitmore' })).id;
});
afterAll(() => app?.stop());

const ROUNDS = 15;
const press = (who: User, button: string, ticket: string, params: object = {}) => who.action('svc_ticket', button, { ...params }, ticket);
const answer = (who: User, ticket: string) => press(who, 'svc_log_answer', ticket, { body: 'Please try another socket.', channel: 'telephone' });
const logged = async () => (await one.create('svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact })).id;
const stored = async (id: string) => {
  const [ticket] = await app.database.query<{ status: string; owner_id: string | null; solved_at: Date | null; first_replied_at: Date | null }>(
    `select status, owner_id, solved_at, first_replied_at from svc_ticket where id = '${id}'`,
  );
  const answers = await app.database.query<{ id: string; happened_at: Date }>(`select id, happened_at from svc_reply where ticket = '${id}' and direction = 'team' order by happened_at`);
  return { ...ticket, answers };
};

test('two answers at once: both are kept, and the first answer time is that of the earlier one', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    for (const done of await Promise.all([answer(one, ticket), answer(other, ticket)])) expect(done).toMatchObject({ ok: true });
    const { status, first_replied_at, answers } = await stored(ticket);
    expect(answers).toHaveLength(2);
    expect({ status, first_replied_at }).toEqual({ status: 'waiting', first_replied_at: answers[0].happened_at });
  }
});

test('the first answer is deleted while a colleague logs another: the time is that of the one left', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    await answer(one, ticket);
    const [{ id }] = (await stored(ticket)).answers;
    const done = await Promise.all([one.call('DELETE', `/data/svc_reply/${id}`), answer(other, ticket)]);
    for (const { ok } of done) expect(ok, JSON.stringify(done)).toBe(true);
    const { first_replied_at, answers } = await stored(ticket);
    expect(answers).toHaveLength(1);
    expect(first_replied_at).toEqual(answers[0].happened_at);
  }
});

test('an answer and "mark as solved" at once: the later one counts, and only a solved ticket has a solved time', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    for (const done of await Promise.all([answer(one, ticket), press(other, 'svc_mark_solved', ticket)])) expect(done).toMatchObject({ ok: true });
    const { status, solved_at, answers } = await stored(ticket);
    expect(answers).toHaveLength(1);
    expect(['waiting', 'solved']).toContain(status);
    expect(!!solved_at, status).toBe(status === 'solved');
  }
});

test('messages and "Open Again" on a solved ticket at once: it is opened again once, and counted once', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    for (let times = 1; times <= 2; times++) {
      expect(await press(one, 'svc_mark_solved', ticket)).toMatchObject({ ok: true });
      const message = (who: User) => press(who, 'svc_log_message', ticket, { body: 'It is still silent.', channel: 'chat' });
      const [first, second, again] = await Promise.all([message(one), message(other), ...(times === 2 ? [press(other, 'svc_open_again', ticket)] : [])]);
      const told = JSON.stringify([first, second, again]);
      expect(first.ok && second.ok, told).toBe(true);
      if (again && !again.ok) expect(again, told).toMatchObject({ status: 409, code: 'TICKET_NOT_SOLVED' });
      const [row] = await app.database.query<{ status: string; count: number; first_solved_at: Date; solved_at: Date | null }>(
        `select status, reopened_count::int as count, first_solved_at, solved_at from svc_ticket where id = '${ticket}'`,
      );
      expect(row, told).toEqual({ status: 'open', count: times, first_solved_at: expect.any(Date), solved_at: null });
    }
  }
});

test.each(['svc_mark_solved', 'svc_log_answer'])('%s while the owner puts the ticket back: one of the two is refused when it comes too late', async (button) => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    const [moved, back] = await Promise.all([button === 'svc_log_answer' ? answer(other, ticket) : press(other, button, ticket), press(one, 'svc_put_back', ticket)]);
    const { status, owner_id, answers } = await stored(ticket);
    const told = JSON.stringify([moved, back, status, owner_id]);
    expect(moved.ok || back.ok, told).toBe(true);
    if (!moved.ok) expect(moved, told).toMatchObject({ status: 409, code: 'NOBODY_HAS_TICKET' });
    if (!back.ok) expect(back, told).toMatchObject({ status: 409, code: 'TICKET_NOT_IN_WORK' });
    if (button === 'svc_mark_solved') {
      expect(moved.ok && back.ok, told).toBe(false);
      expect({ status, owned: !!owner_id }, told).toEqual(moved.ok ? { status: 'solved', owned: true } : { status: 'open', owned: false });
    } else {
      expect(answers, told).toHaveLength(moved.ok ? 1 : 0);
      expect({ status, owned: !!owner_id }, told).toEqual({ status: moved.ok ? 'waiting' : 'open', owned: !back.ok });
    }
  }
});
