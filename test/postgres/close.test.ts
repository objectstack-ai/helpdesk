import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type Answer, type RunningApp, type User } from '../kit/app';

// Somebody closes a ticket at the moment others work on it, on two servers, as a customer runs them.
let app: RunningApp;
let agents: User[];
let lead: User;
let contact: string;

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  const second = await app.startAnother();
  agents = (await app.users(4, 'hd_agent')).map((agent, place) => (place % 2 ? agent.at(second) : agent));
  lead = (await app.users(1, 'hd_team_lead'))[0].at(second);
  contact = (await agents[0].create('hd_contact', { name: 'Clara Whitmore' })).id;
});
afterAll(() => app?.stop());

const ROUNDS = 15;
const CLOSED = { status: 409, code: 'TICKET_CLOSED' };
const press = (who: User, button: string, ticket: string, params: Record<string, unknown> = {}) => who.action('hd_ticket', button, params, ticket);
const answer = (who: User, ticket: string) => press(who, 'hd_log_answer', ticket, { body: 'Please try another socket.', channel: 'telephone' });
const logged = async () => (await agents[0].create('hd_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact })).id;
const stored = async (id: string) => {
  const [ticket] = await app.database.query<Record<'status' | 'close_reason' | 'owner_id' | 'subject', string | null> & Record<'solved_at' | 'closed_at' | 'first_replied_at', Date | null>>(
    `select status, close_reason, owner_id, subject, solved_at, closed_at, first_replied_at from hd_ticket where id = '${id}'`,
  );
  const answers = await app.database.query<{ id: string; created_by: string; happened_at: Date }>(
    `select id, created_by, happened_at from hd_reply where ticket = '${id}' and direction = 'team' order by happened_at`,
  );
  return { ...ticket, answers };
};
/** What changed on the ticket, the oldest first. */
const history = async (id: string) =>
  (await app.database.query<{ metadata: string }>(`select metadata from sys_activity where object_name = 'hd_ticket' and record_id = '${id}' and type = 'updated' order by created_at`)).map(
    ({ metadata }) => JSON.parse(metadata).new as Record<string, unknown>,
  );
/** Closing was the last thing that happened to the ticket, once, and its first answer time is that of the earliest answer on it. */
const closedForGood = async (id: string, told: string) => {
  const ticket = await stored(id);
  expect(ticket.status, told).toBe('closed');
  expect(ticket.first_replied_at, told).toEqual(ticket.answers[0]?.happened_at ?? null);
  const changes = await history(id);
  expect(changes.map(({ status }) => status === 'closed').indexOf(true), `${told} ${JSON.stringify(changes)}`).toBe(changes.length - 1);
  return ticket;
};

test('answers are deleted while a lead closes the ticket: each goes before, or stays', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    for (const agent of agents) await answer(agent, ticket);
    const ids = (await stored(ticket)).answers.map(({ id }) => id);
    const remove = agents.map((agent, place) => agent.call('DELETE', `/data/hd_reply/${ids[place]}`));
    const [closed, ...deleted] = await Promise.all([press(lead, 'hd_close', ticket, { close_reason: 'solved' }), ...remove]);
    const told = JSON.stringify([closed, deleted]);
    expect(closed.ok, told).toBe(true);
    for (const { ok, status, code } of deleted) {
      if (!ok) expect({ status, known: ['TICKET_CLOSED', 'RECORD_LOCKED'].includes(code!) }, told).toEqual({ status: 409, known: true });
    }
    const { answers } = await closedForGood(ticket, told);
    expect(answers.map(({ id }) => id), told).toEqual(ids.filter((_, place) => !deleted[place].ok));
  }
});

test('answers are logged while a lead closes the ticket: each is on it before, or refused', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    const [closed, ...given] = await Promise.all([press(lead, 'hd_close', ticket, { close_reason: 'invalid' }), ...agents.map((agent) => answer(agent, ticket))]);
    const told = JSON.stringify([closed, given]);
    expect(closed.ok, told).toBe(true);
    for (const one of given) if (!one.ok) expect(one, told).toMatchObject(CLOSED);
    expect((await closedForGood(ticket, told)).answers, told).toHaveLength(given.filter(({ ok }) => ok).length);
  }
});

test('five close one ticket at once: one reason and one time, and the others are told', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const [ticket, other] = [await logged(), await logged()];
    const tries: [User, Record<string, unknown>][] = [
      [lead, { close_reason: 'solved' }],
      ...agents.map((agent, place): [User, Record<string, unknown>] => [agent, place % 2 ? { close_reason: 'invalid' } : { close_reason: 'duplicate', duplicate_of: other }]),
    ];
    const answers = await Promise.all(tries.map(([who, params]) => press(who, 'hd_close', ticket, params)));
    const told = JSON.stringify(answers);
    const first = answers.findIndex(({ ok }) => ok);
    answers.forEach((one, place) => place !== first && expect(one, told).toMatchObject(CLOSED));
    expect((await closedForGood(ticket, told)).close_reason, told).toBe(tries[first][1].close_reason);
    expect(await history(ticket), told).toHaveLength(1);
  }
});

test('two tickets are closed at once, each as the duplicate of the other: one is, and the other is refused', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const pair = [await logged(), await logged()];
    const answers = await Promise.all(agents.map((agent, place) => press(agent, 'hd_close', pair[place % 2], { close_reason: 'duplicate', duplicate_of: pair[(place + 1) % 2] })));
    const told = JSON.stringify(answers);
    expect(answers.filter(({ ok }) => ok), told).toHaveLength(1);
    const first = answers.findIndex(({ ok }) => ok);
    answers.forEach(({ ok, status, code }, place) => {
      if (!ok) expect({ status, code }, told).toEqual({ status: 409, code: place % 2 === first % 2 ? 'TICKET_CLOSED' : 'DUPLICATE_OF_DUPLICATE' });
    });
    expect([(await stored(pair[0])).status, (await stored(pair[1])).status].sort(), told).toEqual(['closed', 'open']);
  }
});

test('a ticket is closed while others solve it, put it back, note something and edit it: nothing happens to it afterwards', async () => {
  for (let round = 0; round < ROUNDS; round++) {
    const ticket = await logged();
    const [one, two, three, four] = agents;
    const [closed, solved, back, note, message] = await Promise.all([
      press(lead, 'hd_close', ticket, { close_reason: 'solved' }),
      press(two, 'hd_mark_solved', ticket),
      press(one, 'hd_put_back', ticket),
      press(three, 'hd_add_note', ticket, { body: 'Her headset is four years old.' }),
      press(four, 'hd_log_message', ticket, { body: 'It is still silent.', channel: 'chat' }),
    ] satisfies Promise<Answer>[]);
    const told = JSON.stringify([closed, solved, back, note, message]);
    expect(closed.ok, told).toBe(true);
    for (const late of [solved, back, note, message]) if (!late.ok) expect(late.status, told).toBe(409);
    const { solved_at, closed_at, owner_id } = await closedForGood(ticket, told);
    expect(solved_at && closed_at && solved_at <= closed_at, told).toBe(true);
    expect(!owner_id, told).toBe(back.ok);
    const [{ notes, messages }] = await app.database.query<{ notes: number; messages: number }>(
      `select (select count(*)::int from hd_note where ticket = '${ticket}') as notes, (select count(*)::int from hd_reply where ticket = '${ticket}') as messages`,
    );
    expect({ notes, messages }, told).toEqual({ notes: note.ok ? 1 : 0, messages: message.ok ? 1 : 0 });
  }
});

test('the history keeps when and why a ticket was closed after a lead opened it again', async () => {
  const [ticket, other] = [await logged(), await logged()];
  await press(agents[0], 'hd_close', ticket, { close_reason: 'duplicate', duplicate_of: other });
  const { closed_at } = await stored(ticket);
  expect(await press(lead, 'hd_open_again', ticket)).toMatchObject({ ok: true });
  expect(await stored(ticket)).toMatchObject({ status: 'open', closed_at: null, close_reason: null });
  const filter = encodeURIComponent(JSON.stringify({ object_name: 'hd_ticket', record_id: ticket }));
  const { records } = (await agents[1].call('GET', `/data/sys_activity?filter=${filter}&sort=created_at`)).data;
  expect(JSON.stringify(records)).toContain(closed_at!.toISOString());
  expect(JSON.stringify(records)).toMatch(/Duplicate/);
});
