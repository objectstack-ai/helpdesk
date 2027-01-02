import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { expectOk, startApp, type RunningApp } from '../kit/app';

// A company that has the app from before the ready answers, installed from its file with the sample data, and takes the version that brings them.
const SAMPLES = '/marketplace/install-local/app.objectstack.hotservice';
const OBJECT = 'svc_canned_reply';

/** The build without the object: whatever names it is taken out. */
const before = (built: any) => {
  const without = (value: any): any => {
    if (Array.isArray(value)) return value.filter((entry) => ![entry?.name, entry?.object, entry?.objectName, entry?.reference, entry?.list?.data?.object].includes(OBJECT)).map(without);
    if (!value || typeof value !== 'object') return value;
    return Object.fromEntries(Object.entries(value).filter(([key]) => key !== OBJECT).map(([key, entry]) => [key, without(entry)]));
  };
  return without(built);
};

describe.each([['kept', 3], ['removed', 0]])('the sample data was %s before the update', (what, types) => {
  let app: RunningApp;
  beforeAll(async () => {
    app = await startApp('objectstack.config.ts', { installed: true });
    await app.install('0.0.1', before);
    expect((await app.owner.call('GET', `/data/${OBJECT}`)).status).toBe(404);
    if (what === 'removed') expectOk(await app.owner.call('POST', `${SAMPLES}/purge-sample-data`, {}), 'remove');
    await app.install('99.0.0');
  });
  afterAll(() => app?.stop());
  const rows = async (object: string) => (await app.owner.call('GET', `/data/${object}?limit=200`)).data.records as Record<string, any>[];

  // What the changeset says. That they come although the samples were removed: PLATFORM-GAP objectstack-ai/objectstack#47863.
  test('the three sample ready answers come, two of them active, and removing the sample data takes them away', async () => {
    expect((await rows(OBJECT)).map(({ active }) => active).sort()).toEqual([false, true, true]);
    expect(await rows('svc_ticket_type')).toHaveLength(types);
    const ours = await app.owner.create(OBJECT, { name: 'Ours', body: 'It stays.' });
    expectOk(await app.owner.call('POST', `${SAMPLES}/purge-sample-data`, {}), 'remove');
    expect((await rows(OBJECT)).map(({ id }) => id)).toEqual([ours.id]);
  });

  test('an answer is logged as before, without a ready one', async () => {
    const [lead] = await app.users(1, 'svc_team_lead');
    const contact = await lead.create('svc_contact', { name: 'Lena Hart' });
    const { id } = await lead.create('svc_ticket', { subject: 'No sound', description: 'There is no sound.', contact: contact.id });
    expectOk(await lead.action('svc_ticket', 'svc_log_answer', { body: 'Try another socket.', channel: 'telephone' }, id), 'answer');
  });
});
