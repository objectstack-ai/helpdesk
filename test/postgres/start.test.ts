import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type RunningApp } from '../kit/app';

let app: RunningApp;
beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
});
afterAll(() => app?.stop());

test('the built app starts on an empty database and serves its workspace', async () => {
  const { data } = await app.owner.call('GET', '/meta/app/support_app');
  expect((data.item ?? data).label).toBe('Helpdesk');
});

test('a second server on the same database starts and knows the people of the first', async () => {
  const origin = await app.startAnother();
  const answer = await app.owner.at(origin).call('GET', '/meta/app/support_app');
  expect(answer.status).toBe(200);
});

test('who is not signed in gets nothing', async () => {
  const response = await fetch(`${app.origin}/api/v1/meta/app/support_app`);
  expect(response.status).toBe(401);
});
