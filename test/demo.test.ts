import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';

const seeded = (object: string, language: string) => config.data!.filter((seed) => seed.object === object && seed.locale?.includes(language)).flatMap((seed) => seed.records);

it('the demo company has three companies, a person without one, three ticket types and thirty tickets, in both languages', () => {
  for (const language of ['en', 'zh-Hans']) {
    expect(seeded('hd_customer', language)).toHaveLength(3);
    expect(seeded('hd_contact', language).filter((contact) => !contact.customer)).toHaveLength(1);
    expect(seeded('hd_ticket_type', language)).toHaveLength(3);
    const tickets = seeded('hd_ticket', language);
    expect(tickets).toHaveLength(30);
    expect([...new Set(tickets.map(({ status }) => status ?? 'open'))].sort()).toEqual(['closed', 'open', 'solved', 'waiting']);
    expect(tickets.filter(({ owner_id, status }) => !owner_id && !status)).toHaveLength(6); // to claim
    expect(tickets.filter(({ contact }) => !contact).every(({ submitted_name, source }) => submitted_name && source === 'web_form')).toBe(true);
  }
  expect(config.demoStaff!.map(({ position }) => position).sort()).toEqual(['hd_agent', 'hd_agent', 'hd_team_lead']);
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
    const contacts = (await loaded('hd_contact?expand=customer')).map(({ name, customer }) => [name, customer?.name]);
    expect(inOrder(contacts)).toEqual(inOrder(seeded('hd_contact', 'zh-Hans').map(({ name, customer }) => [name, customer])));
  });

  it('each ticket with its contact, the company of that contact, its type, and the tickets it names', async () => {
    const companies = new Map(seeded('hd_contact', 'zh-Hans').map(({ name, customer }) => [name, customer]));
    const tickets = (await loaded('hd_ticket?limit=100&expand=contact,customer,ticket_type,duplicate_of,previous_ticket')).map((ticket) => [
      ticket.subject, ticket.contact?.name, ticket.customer?.name, ticket.ticket_type?.name, ticket.duplicate_of?.subject, ticket.previous_ticket?.subject,
    ]);
    const written = seeded('hd_ticket', 'zh-Hans').map(({ subject, contact, ticket_type, duplicate_of, previous_ticket }) => [
      subject, contact, companies.get(contact), ticket_type, duplicate_of, previous_ticket,
    ]);
    expect(inOrder(tickets)).toEqual(inOrder(written));
  });
});
