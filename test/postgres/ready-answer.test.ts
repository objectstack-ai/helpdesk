import { afterAll, beforeAll, expect, test } from 'vitest';
import { expectOk, startApp, type RunningApp, type User } from '../kit/app';

// A company makes permission sets of its own, and one from before the ready answers names them not. Its holder answers customers as before, and uses no
// text that they may not read.
const TEXT = 'Please switch the headset off and on.';
let app: RunningApp;
let agent: User;
let without: User;
let withRead: User;
let contact: string;
let ready: string;

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  [without, withRead] = await app.users(2);
  const manifest = { id: 'com.acme.own', name: 'Acme', namespace: 'acme', version: '1.0.0', type: 'app' };
  expectOk(await app.owner.call('POST', '/packages', { manifest }), 'the package of the company');
  const objects = { svc_ticket: { allowRead: true, allowEdit: true }, svc_reply: { allowRead: true } };
  for (const [name, who, more] of [['acme_before', without, {}], ['acme_after', withRead, { svc_canned_reply: { allowRead: true } }]] as const) {
    const set = { name, label: name, objects: { ...objects, ...more }, systemPermissions: ['svc_work_on_tickets'] };
    expectOk(await app.owner.call('PUT', `/meta/permission/${name}?package=com.acme.own`, set), name);
    const [{ id }] = (await app.owner.call('GET', `/data/sys_user?email=${who.email}`)).data.records;
    await app.owner.create('sys_user_permission_set', { user_id: id, permission_set: name, valid_until: '2099-01-01T00:00:00.000Z', reason: 'Answers customers' });
  }
  contact = (await agent.create('svc_contact', { name: 'Clara Whitmore' })).id;
  ready = (await app.owner.create('svc_canned_reply', { name: 'Headset', body: TEXT })).id;
});
afterAll(() => app?.stop());

test('who may press the button and not read the ready answers logs typed answers, and gets no text of a ready one', async () => {
  const { id } = await agent.create('svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact });
  const press = (who: User, params: object) => who.action('svc_ticket', 'svc_log_answer', { channel: 'mail', ...params }, id);
  const logged = async () => (await agent.call('GET', `/data/svc_reply?ticket=${id}`)).data.records.map(({ body }: { body: string }) => body).sort();

  expect(await without.call('GET', `/data/svc_canned_reply/${ready}`)).toMatchObject({ status: 403 });
  expectOk(await press(without, { body: 'A typed one.' }), 'a typed answer');
  for (const body of [undefined, 'With a text.']) expect((await press(without, { ready_answer: ready, body })).ok).toBe(false);
  expect(await logged()).toEqual(['A typed one.']);

  expectOk(await press(withRead, { ready_answer: ready }), 'with the right to read them');
  expect(await logged()).toEqual(['A typed one.', TEXT]);
});
