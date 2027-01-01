import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type RunningApp, type User } from '../kit/app';

// What the in-process tests cannot show: comments, history and the door for AI are there only on the running app.
let app: RunningApp;
let agent: User;
let nobody: User;
let contact: string;

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'hd_agent');
  [nobody] = await app.users(1);
  contact = (await agent.create('hd_contact', { name: 'Clara Whitmore' })).id;
  await agent.call('PATCH', `/data/hd_contact/${contact}`, { remarks: 'Moves in May' });
  await agent.create('sys_comment', { thread_id: `hd_contact:${contact}`, body: 'Calls again on Monday' });
});
afterAll(() => app?.stop());

const about = async (who: User, object: string) =>
  (await who.call('GET', `/data/${object}?filter=${encodeURIComponent(JSON.stringify({ object_name: 'hd_contact', record_id: contact }))}`)).data.records.length;

test('comments and history of a contact are for the team, and an account without a position finds none', async () => {
  expect([await about(agent, 'sys_comment'), await about(agent, 'sys_activity')]).toEqual([1, 2]);
  expect([await about(nobody, 'sys_comment'), await about(nobody, 'sys_activity')]).toEqual([0, 0]);
  expect(await nobody.call('POST', '/data/sys_comment', { thread_id: `hd_contact:${contact}`, body: 'Hello' })).toMatchObject({ status: 403, code: 'RECORD_NOT_ACCESSIBLE' });
});

test('an AI that asks as an account without a position finds nothing', async () => {
  const asks = async (who: User, tool: string, args: object) => JSON.stringify(await who.tool(tool, { objectName: 'hd_contact', ...args }));
  for (const [tool, args] of [['query_records', {}], ['get_record', { recordId: contact }]] as const) {
    expect(await asks(agent, tool, args), tool).toContain('Clara Whitmore');
    expect(await asks(nobody, tool, args), tool).toContain('PERMISSION_DENIED');
    expect(await asks(nobody, tool, args), tool).not.toContain('Clara');
  }
  expect(await asks(nobody, 'aggregate_records', { aggregations: [{ function: 'count', alias: 'n' }] })).toContain('PERMISSION_DENIED');
});
