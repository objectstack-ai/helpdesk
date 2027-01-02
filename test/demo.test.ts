import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

/** What `pnpm dev` loads, or what comes with an install. */
const seeded = (object: string, language: string, env: 'dev' | 'prod' = 'dev') =>
  config.data!.filter((seed) => seed.object === object && seed.locale?.includes(language) && (seed.env ?? [env]).includes(env)).flatMap((seed) => seed.records);

it('the demo company has three companies, a person without one, three ticket types, three ready answers, thirty tickets, and replies and notes on them, in both languages', () => {
  for (const language of ['en', 'zh-Hans']) {
    expect(seeded('svc_customer', language)).toHaveLength(3);
    expect(seeded('svc_contact', language).filter((contact) => !contact.customer)).toHaveLength(1);
    expect(seeded('svc_ticket_type', language)).toHaveLength(3);
    expect(seeded('svc_canned_reply', language).map(({ active }) => active !== false)).toEqual([true, true, false]);
    const tickets = seeded('svc_ticket', language);
    expect(tickets).toHaveLength(30);
    expect([...new Set(tickets.map(({ status }) => status ?? 'open'))].sort()).toEqual(['closed', 'open', 'solved', 'waiting']);
    expect(tickets.filter(({ owner_id, status }) => !owner_id && !status)).toHaveLength(6); // to claim
    // Nothing came by a form: there is none yet.
    expect(tickets.filter(({ contact, submitted_name }) => !contact || submitted_name)).toEqual([]);
    expect(seeded('svc_reply', language)).toHaveLength(29);
    expect(seeded('svc_note', language)).toHaveLength(6);
  }
  expect(config.demoStaff!.map(({ position }) => position).sort()).toEqual(['svc_agent', 'svc_agent', 'svc_team_lead']);
});

it('what comes with an install is the same, and names nobody of the demo staff', () => {
  const staff = new RegExp(config.demoStaff!.map(({ name }) => name).join('|'));
  for (const language of ['en', 'zh-Hans']) {
    for (const object of ['svc_customer', 'svc_contact', 'svc_ticket_type', 'svc_canned_reply', 'svc_ticket', 'svc_reply', 'svc_note']) {
      const rows = seeded(object, language, 'prod');
      expect(rows, object).toEqual(seeded(object, language).map(({ owner_id, created_by, ...row }) => row));
      expect(JSON.stringify(rows), object).not.toMatch(staff);
    }
  }
});

// A name that no row has loads as an empty field, and only the log says so. The other tests run on the English set.
describe('the Chinese demo company is loaded', () => {
  let stack: VerifyStack;
  let admin: string;
  beforeAll(async () => {
    process.env.OS_SEED_LOCALE = 'zh-Hans'; // of this file alone: each test file has a process of its own
    stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
    admin = await stack.signIn();
  });
  afterAll(() => stack?.stop());
  const loaded = async (query: string) => ((await (await stack.apiAs(admin, 'GET', `/data/${query}`)).json()) as any).records as Record<string, any>[];
  const inOrder = (rows: unknown[][]) => rows.map((row) => row.map((value) => value ?? null)).sort((one, other) => (String(one[0]) < String(other[0]) ? -1 : 1));

  it('each contact with its company', async () => {
    const contacts = (await loaded('svc_contact?expand=customer')).map(({ name, customer }) => [name, customer?.name]);
    expect(inOrder(contacts)).toEqual(inOrder(seeded('svc_contact', 'zh-Hans').map(({ name, customer }) => [name, customer])));
  });

  it('each ticket with its contact, the company of that contact, its type, and the tickets it names', async () => {
    const companies = new Map(seeded('svc_contact', 'zh-Hans').map(({ name, customer }) => [name, customer]));
    const tickets = (await loaded('svc_ticket?limit=100&expand=contact,customer,ticket_type,duplicate_of,previous_ticket')).map((ticket) => [
      ticket.subject, ticket.contact?.name, ticket.customer?.name, ticket.ticket_type?.name, ticket.duplicate_of?.subject, ticket.previous_ticket?.subject,
    ]);
    const written = seeded('svc_ticket', 'zh-Hans').map(({ subject, contact, ticket_type, duplicate_of, previous_ticket }) => [
      subject, contact, companies.get(contact), ticket_type, duplicate_of, previous_ticket,
    ]);
    expect(inOrder(tickets)).toEqual(inOrder(written));
  });

  // The hook that moves a ticket leaves the demo company alone, so both have to say the same.
  it('each reply and note on its ticket, by who has the ticket, and each ticket stands where its replies leave it', async () => {
    const said = [...(await loaded('svc_reply?limit=100&sort=happened_at&expand=ticket,created_by')), ...(await loaded('svc_note?limit=100&expand=ticket,created_by'))];
    const written = [...seeded('svc_reply', 'zh-Hans'), ...seeded('svc_note', 'zh-Hans')];
    expect(inOrder(said.map(({ body, ticket, created_by }) => [body, ticket.subject, created_by.name]))).toEqual(inOrder(written.map(({ body, ticket, created_by }) => [body, ticket, created_by])));

    const tickets = await loaded('svc_ticket?limit=100');
    expect(tickets.filter(({ reopened_count }) => reopened_count)).toHaveLength(1);
    for (const ticket of tickets) {
      const replies = said.filter((reply) => reply.direction && reply.ticket.id === ticket.id);
      const first = replies.find(({ direction }) => direction === 'team');
      expect(!!first, ticket.subject).toBe(!!ticket.first_replied_at);
      // Each kind of record is loaded at a moment of its own.
      if (first) expect(Math.abs(Date.parse(first.happened_at) - Date.parse(ticket.first_replied_at)), ticket.subject).toBeLessThan(60_000);
      // One that was opened again was solved before a customer message and again after it. The others were solved once, or never.
      const between = (row: Record<string, any>) => Date.parse(row.happened_at) > Date.parse(ticket.first_solved_at) && Date.parse(row.happened_at) < Date.parse(ticket.solved_at);
      const cameBack = replies.some((reply) => reply.direction === 'customer' && between(reply));
      expect(ticket.reopened_count, ticket.subject).toBe(cameBack ? 1 : 0);
      if (!cameBack) expect(ticket.first_solved_at, ticket.subject).toBe(ticket.solved_at);
      const last = replies.at(-1);
      if (['open', 'waiting'].includes(ticket.status)) expect(ticket.status, ticket.subject).toBe(last?.direction === 'team' && !last.still_ours ? 'waiting' : 'open');
      else expect(!!last?.still_ours, ticket.subject).toBe(false);
    }
  });
});
