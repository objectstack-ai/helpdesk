import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type RunningApp } from '../kit/app';

let app: RunningApp;
beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
});
afterAll(() => app?.stop());

test('the built app starts on an empty database and serves its workspace', async () => {
  const { data } = await app.owner.call('GET', '/meta/app/hd_app');
  expect((data.item ?? data).label).toBe('Helpdesk');
});

test('an installed app starts without the demo company: no companies, contacts, types, tickets, replies and notes, and nobody beside the first person', async () => {
  for (const object of ['hd_customer', 'hd_contact', 'hd_ticket_type', 'hd_ticket', 'hd_reply', 'hd_note']) {
    expect((await app.owner.call('GET', `/data/${object}`)).data.records, object).toEqual([]);
    expect(await app.database.query(`select id from ${object}`), object).toEqual([]);
  }
  expect(await app.database.query('select email from sys_user')).toEqual([{ email: app.owner.email }]);
});

test('a second server on the same database starts and knows the people of the first', async () => {
  const origin = await app.startAnother();
  const answer = await app.owner.at(origin).call('GET', '/meta/app/hd_app');
  expect(answer.status).toBe(200);
});

test('who is not signed in gets nothing', async () => {
  const response = await fetch(`${app.origin}/api/v1/meta/app/hd_app`);
  expect(response.status).toBe(401);
});
