import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { expectOk, startApp, type RunningApp, type User } from '../kit/app';

const SAMPLES = { svc_customer: 3, svc_contact: 5, svc_ticket_type: 3, svc_canned_reply: 3, svc_ticket: 30, svc_reply: 29, svc_note: 6 };
const INSTALLED = '/marketplace/install-local/app.objectstack.hotservice';

describe.each([
  { language: 'en-US', company: 'Birchwood Trading' },
  { language: 'zh-CN', company: '新禾贸易' },
])('installed from its file in a company that works in $language', ({ language, company }) => {
  let app: RunningApp;
  let lead: User;
  beforeAll(async () => {
    app = await startApp('objectstack.config.ts', { installed: true });
    expectOk(await app.owner.call('PUT', '/settings/localization', { locale: language }, '/api'), 'choose the language');
    await app.install();
  });
  afterAll(() => app?.stop());

  const rows = async (object: string) => (await app.owner.call('GET', `/data/${object}?limit=200`)).data.records as Record<string, any>[];
  const counted = async () => Object.fromEntries(await Promise.all(Object.keys(SAMPLES).map(async (object) => [object, (await rows(object)).length])));

  test('it brings the sample data in the language of the company, and all of it belongs to who installed it', async () => {
    expect(await counted()).toEqual(SAMPLES);
    expect((await rows('svc_customer')).map(({ name }) => name)).toContain(company);
    const [{ id }] = await app.database.query<{ id: string }>(`select id from sys_user where email = '${app.owner.email}'`);
    expect([...new Set((await rows('svc_ticket')).map(({ owner_id }) => owner_id))]).toEqual([id]);
  });

  test('loaded again, the sample data reports no error, is there once, and keeps what somebody changed in it', async () => {
    const changed = (await rows('svc_ticket')).find(({ status }) => status === 'open')!;
    const moved = (await rows('svc_contact')).find(({ phone }) => phone)!;
    expectOk(await app.owner.call('PATCH', `/data/svc_ticket/${changed.id}`, { description: 'Ours now.' }), 'change a sample');
    expectOk(await app.owner.call('PATCH', `/data/svc_contact/${moved.id}`, { phone: '+12025550199' }), 'change a sample');
    const { data } = expectOk(await app.owner.call('POST', `${INSTALLED}/reseed-sample-data`, {}), 'load again');
    expect(data).toMatchObject({ inserted: 0, errors: 0 });
    expect(await counted()).toEqual(SAMPLES);
    expect((await rows('svc_ticket')).find(({ id }) => id === changed.id)!.description).toBe('Ours now.');
    expect((await rows('svc_contact')).find(({ id }) => id === moved.id)!.phone).toBe('+12025550199');
  });

  test('the sample data is removed, and what the team entered stays, with the samples it needs', async () => {
    [lead] = await app.users(1, 'svc_team_lead');
    const sample = (await rows('svc_contact')).find(({ customer }) => customer)!;
    const contact = await lead.create('svc_contact', { name: 'Lena Hart' });
    const ours = await lead.create('svc_ticket', { subject: 'Ours', description: 'There is no sound.', contact: contact.id });
    const theirs = await lead.create('svc_ticket', { subject: 'Of a sample', description: 'There is no sound.', contact: sample.id });

    const { data } = expectOk(await app.owner.call('POST', `${INSTALLED}/purge-sample-data`, {}), 'remove');
    expect(data).toMatchObject({ deleted: 77, errors: 0 });
    expect((await rows('svc_ticket')).map(({ id }) => id).sort()).toEqual([ours.id, theirs.id].sort());
    expect((await rows('svc_contact')).map(({ id }) => id).sort()).toEqual([contact.id, sample.id].sort());
    expect(await counted()).toEqual({ svc_customer: 1, svc_contact: 2, svc_ticket_type: 0, svc_canned_reply: 0, svc_ticket: 2, svc_reply: 0, svc_note: 0 });
  });

  test('once it is removed, a higher version does not bring it back', async () => {
    const before = await counted();
    await app.install('99.0.0');
    const { items } = expectOk(await app.owner.call('GET', '/marketplace/install-local'), 'list what is installed').data;
    expect(items.map(({ version }: { version: string }) => version)).toEqual(['99.0.0']);
    expect(await counted()).toEqual(before);
  });

  test('without the sample data, the first type is added and a ticket goes from the call to closed', async () => {
    const type = await app.owner.create('svc_ticket_type', { name: 'Fault' });
    const contact = await lead.create('svc_contact', { name: 'Omar Field' });
    const { id } = await lead.create('svc_ticket', { subject: 'No sound', description: 'There is no sound.', contact: contact.id, ticket_type: type.id });
    const status = async () => (await lead.call('GET', `/data/svc_ticket/${id}`)).data.record.status;
    expectOk(await lead.action('svc_ticket', 'svc_log_answer', { body: 'Try another socket.', channel: 'telephone' }, id), 'answer');
    expect(await status()).toBe('waiting');
    expectOk(await lead.action('svc_ticket', 'svc_mark_solved', {}, id), 'solve');
    expect(await status()).toBe('solved');
    expectOk(await lead.action('svc_ticket', 'svc_close', { close_reason: 'solved' }, id), 'close');
    expect(await status()).toBe('closed');
  });

  test('uninstalled, the app is gone', async () => {
    expectOk(await app.owner.call('DELETE', INSTALLED), 'uninstall');
    expect((await app.owner.call('GET', '/data/svc_ticket')).status).toBe(404);
    expect((await app.owner.call('GET', '/meta/app/svc_app')).status).toBe(404);
  });
});
