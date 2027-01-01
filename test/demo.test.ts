import { expect, it } from 'vitest';
import { bootStack } from '@objectstack/verify';
import config from '../objectstack.config';

const seeded = (object: string, language: string) => config.data!.filter((seed) => seed.object === object && seed.locale?.includes(language)).flatMap((seed) => seed.records);

it('the demo company has three companies, a person without one, and three ticket types, in both languages', () => {
  for (const language of ['en', 'zh-Hans']) {
    expect(seeded('hd_customer', language)).toHaveLength(3);
    expect(seeded('hd_contact', language).filter((contact) => !contact.customer)).toHaveLength(1);
    expect(seeded('hd_ticket_type', language)).toHaveLength(3);
  }
  expect(config.demoStaff!.map(({ position }) => position).sort()).toEqual(['hd_agent', 'hd_agent', 'hd_team_lead']);
});

// A name that no row has loads as an empty field, and only the log says so. The other tests run on the English set.
it('the Chinese demo company is loaded, each contact with its company', async () => {
  process.env.OS_SEED_LOCALE = 'zh-Hans'; // of this file alone: each test file has a process of its own
  const stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
  try {
    const { records } = (await (await stack.apiAs(await stack.signIn(), 'GET', '/data/hd_contact?expand=customer')).json()) as any;
    const loaded = records.map((contact: any) => [contact.name, contact.customer?.name]);
    expect(loaded.sort()).toEqual(seeded('hd_contact', 'zh-Hans').map(({ name, customer }) => [name, customer]).sort());
  } finally {
    await stack.stop();
  }
});
