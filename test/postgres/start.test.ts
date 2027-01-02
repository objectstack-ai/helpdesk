import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type RunningApp } from '../kit/app';

let app: RunningApp;
beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
});
afterAll(() => app?.stop());

test('the built app starts on an empty database and serves its workspace', async () => {
  const { data } = await app.owner.call('GET', '/meta/app/svc_app');
  expect((data.item ?? data).label).toBe('Customer Service');
});

test('the app starts without the sample data where it is told to: no companies, contacts, types, ready answers, tickets, replies and notes, and nobody beside the first person', async () => {
  for (const object of ['svc_customer', 'svc_contact', 'svc_ticket_type', 'svc_canned_reply', 'svc_ticket', 'svc_reply', 'svc_note']) {
    expect((await app.owner.call('GET', `/data/${object}`)).data.records, object).toEqual([]);
    expect(await app.database.query(`select id from ${object}`), object).toEqual([]);
  }
  expect(await app.database.query('select email from sys_user')).toEqual([{ email: app.owner.email }]);
});

test('a second server on the same database starts and knows the people of the first', async () => {
  const origin = await app.startAnother();
  const answer = await app.owner.at(origin).call('GET', '/meta/app/svc_app');
  expect(answer.status).toBe(200);
});

test('who is not signed in gets nothing', async () => {
  const response = await fetch(`${app.origin}/api/v1/meta/app/svc_app`);
  expect(response.status).toBe(401);
});
