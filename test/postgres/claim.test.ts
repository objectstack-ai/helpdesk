import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type Answer, type RunningApp, type User } from '../kit/app';

// Several people want one ticket at the same moment, on two servers, as a customer runs them.
let app: RunningApp;
let agents: User[];
let lead: User;
let contact: string;
const ids = new Map<User, string>();

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  const second = await app.startAnother();
  agents = (await app.users(10, 'svc_agent')).map((agent, n) => (n % 2 ? agent.at(second) : agent));
  [lead] = await app.users(1, 'svc_team_lead');
  for (const person of [...agents, lead]) ids.set(person, await idOf(person));
  contact = (await agents[0].create('svc_contact', { name: 'Clara Whitmore' })).id;
});
afterAll(() => app?.stop());

const idOf = async ({ email }: User) => (await app.database.query<{ id: string }>(`select id from sys_user where email = '${email}'`))[0].id;
const stored = async (id: string) => (await app.database.query<{ owner_id: string | null; queue: string; status: string }>(`select owner_id, queue, status from svc_ticket where id = '${id}'`))[0];
const claim = (who: User, ticket: string) => who.call('PATCH', `/data/svc_ticket/${ticket}`, { owner_id: ids.get(who) });
const putBack = (who: User, ticket: string) => who.action('svc_ticket', 'svc_put_back', {}, ticket);
const give = (who: User, ticket: string, to: object) => who.call('POST', `/data/svc_ticket/${ticket}/change-owner`, to);
/** One that nobody has: an agent logs it and puts it back. */
const waiting = async () => {
  const { id } = await agents[0].create('svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact });
  expect(await putBack(agents[0], id)).toMatchObject({ ok: true });
  expect(await stored(id)).toEqual({ owner_id: null, queue: 'svc_support', status: 'open' });
  return id;
};
const exactlyOneHas = async (ticket: string, claimants: User[], answers: Answer[]) => {
  const winners = claimants.filter((_, n) => answers[n].ok);
  expect(winners, JSON.stringify(answers)).toHaveLength(1);
  // What a loser is told depends on the moment: taken just now, not theirs to take any more, or gone.
  for (const answer of answers.filter(({ ok }) => !ok)) expect([403, 404, 409]).toContain(answer.status);
  expect(await stored(ticket)).toEqual({ owner_id: ids.get(winners[0]), queue: 'svc_support', status: 'open' });
};

test.each([2, 10])('%i agents claim a ticket at once: one has it, and it can be put back and claimed again', async (count) => {
  for (let round = 0; round < 10; round++) {
    const ticket = await waiting();
    const claimants = agents.slice(0, count);
    const answers = await Promise.all(claimants.map((agent) => claim(agent, ticket)));
    await exactlyOneHas(ticket, claimants, answers);

    const winner = claimants[answers.findIndex(({ ok }) => ok)];
    expect(await putBack(winner, ticket)).toMatchObject({ ok: true });
    const again = await Promise.all(claimants.map((agent) => claim(agent, ticket)));
    await exactlyOneHas(ticket, claimants, again);
  }
});

test('a lead gives a ticket away while two agents claim it: it ends with one of them or with the one it was given to', async () => {
  for (let round = 0; round < 10; round++) {
    const ticket = await waiting();
    const [one, other, third] = agents;
    await Promise.all([claim(one, ticket), claim(other, ticket), give(lead, ticket, { ownerId: ids.get(third) })]);
    expect([one, other, third].map((agent) => ids.get(agent))).toContain((await stored(ticket)).owner_id);
  }
});

// PLATFORM-GAP objectstack-ai/objectstack#47606: for whoever may give tickets away, *Claim* never loses. It takes the ticket from the agent who was faster, and
// the manual says so. With the repair one of the two is refused: then a lead belongs to the claimants of the first test.
test('an agent and a lead claim a ticket at once: exactly one of them has it', async () => {
  for (let round = 0; round < 10; round++) {
    const ticket = await waiting();
    const claimants = [agents[1], lead];
    const answers = await Promise.all(claimants.map((who) => claim(who, ticket)));
    const { owner_id, queue, status } = await stored(ticket);
    const owners = claimants.filter((who) => ids.get(who) === owner_id);
    expect(owners, JSON.stringify(answers)).toHaveLength(1);
    expect(answers[claimants.indexOf(owners[0])]).toMatchObject({ ok: true });
    expect({ queue, status }).toEqual({ queue: 'svc_support', status: 'open' });
  }
});

test('nobody outside the queue claims a ticket, also not with the rights of an agent', async () => {
  const ticket = await waiting();
  const [nobody, outside] = await app.users(2);
  const until = new Date(Date.now() + 86_400_000).toISOString();
  await app.owner.create('sys_user_permission_set', { user_id: await idOf(outside), permission_set: 'svc_agent', valid_until: until, reason: 'Helps out today' });
  for (const person of [nobody, outside]) ids.set(person, await idOf(person));
  expect(await outside.call('PATCH', `/data/svc_ticket/${ticket}`, { priority: 'high' })).toMatchObject({ ok: true });
  for (const person of [nobody, outside]) expect(await claim(person, ticket)).toMatchObject({ status: 403, code: 'PERMISSION_DENIED' });
  expect((await stored(ticket)).owner_id).toBeNull();
});
