import { afterAll, beforeAll, expect, test } from 'vitest';
import { startApp, type RunningApp, type User } from '../kit/app';

// What the in-process tests cannot show: comments, history and the door for AI are there only on the running app.
let app: RunningApp;
let agent: User;
let nobody: User;
let contact: string;
let ticket: string;
let reply: string;
let note: string;
let ready: string;

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  [nobody] = await app.users(1);
  contact = (await agent.create('svc_contact', { name: 'Clara Whitmore' })).id;
  await agent.call('PATCH', `/data/svc_contact/${contact}`, { remarks: 'Moves in May' });
  await agent.create('sys_comment', { thread_id: `svc_contact:${contact}`, body: 'Calls again on Monday' });
  ready = (await app.owner.create('svc_canned_reply', { name: 'Headset', body: 'Please switch it off and on.' })).id;
  ticket = (await agent.create('svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact })).id;
  await agent.call('PATCH', `/data/svc_ticket/${ticket}`, { priority: 'high' });
  const answered = (await agent.create('svc_ticket', { subject: 'Still no sound', description: 'The headset has no sound.', contact })).id;
  await agent.action('svc_ticket', 'svc_log_answer', { body: 'Please try another socket.', channel: 'telephone' }, answered);
  await agent.action('svc_ticket', 'svc_add_note', { body: 'Her headset is four years old.' }, answered);
  [reply, note] = await Promise.all(['svc_reply', 'svc_note'].map(async (object) => (await agent.call('GET', `/data/${object}`)).data.records[0].id));
  await agent.call('PATCH', `/data/svc_reply/${reply}`, { channel: 'mail' });
  await agent.call('PATCH', `/data/svc_note/${note}`, { body: 'Her headset is five years old.' });
});
afterAll(() => app?.stop());

const about = async (who: User, object: string, on: object = { object_name: 'svc_contact', record_id: contact }) =>
  (await who.call('GET', `/data/${object}?filter=${encodeURIComponent(JSON.stringify(on))}`)).data.records.length;

test('comments and history of a contact are for the team, and an account without a position finds none', async () => {
  expect([await about(agent, 'sys_comment'), await about(agent, 'sys_activity')]).toEqual([1, 2]);
  expect([await about(nobody, 'sys_comment'), await about(nobody, 'sys_activity')]).toEqual([0, 0]);
  expect(await nobody.call('POST', '/data/sys_comment', { thread_id: `svc_contact:${contact}`, body: 'Hello' })).toMatchObject({ status: 403, code: 'RECORD_NOT_ACCESSIBLE' });
});

test('a ticket has no comments, and its history and files are for the team alone', async () => {
  for (const who of [agent, nobody]) expect(await who.call('POST', '/data/sys_comment', { thread_id: `svc_ticket:${ticket}`, body: 'Hello' })).toMatchObject({ status: 403 });

  const attach = async (who: User, parentId = ticket) => {
    const { fileId, uploadUrl, headers } = (await who.call('POST', '/storage/upload/presigned', { filename: 'log.txt', mimeType: 'text/plain', size: 5, scope: 'attachments' })).data;
    expect((await fetch(new URL(uploadUrl, app.origin), { method: 'PUT', headers, body: 'hello' })).ok).toBe(true);
    return { fileId, answer: await who.call('POST', '/storage/upload/complete', { fileId, attachTo: { parentObject: 'svc_ticket', parentId } }) };
  };
  const { fileId, answer } = await attach(agent);
  expect(answer).toMatchObject({ ok: true });
  expect((await attach(nobody)).answer).toMatchObject({ status: 403 });

  const history = { object_name: 'svc_ticket', record_id: ticket };
  const files = { parent_object: 'svc_ticket', parent_id: ticket };
  expect([await about(agent, 'sys_activity', history), await about(agent, 'sys_attachment', files)]).toEqual([2, 1]);
  expect([await about(nobody, 'sys_activity', history), await about(nobody, 'sys_attachment', files)]).toEqual([0, 0]);
  expect((await agent.download(`/api/v1/storage/files/${fileId}`)).status).toBe(200);
  expect((await nobody.download(`/api/v1/storage/files/${fileId}`)).status).toBe(403);

  // Files are not locked: the manual says that the team still adds them to a closed ticket, and removes its own.
  const closed = (await agent.create('svc_ticket', { subject: 'Closed', description: 'The headset has no sound.', contact })).id;
  await agent.action('svc_ticket', 'svc_close', { close_reason: 'invalid' }, closed);
  expect((await attach(agent, closed)).answer).toMatchObject({ ok: true });
  const [file] = (await agent.call('GET', `/data/sys_attachment?filter=${encodeURIComponent(JSON.stringify({ parent_object: 'svc_ticket', parent_id: closed }))}`)).data.records;
  expect(await agent.call('DELETE', `/attachments/${file.id}`)).toMatchObject({ ok: true });
});

test.each([['svc_reply', () => reply], ['svc_note', () => note]] as const)('the history of %s is for the team alone, and nobody comments on it', async (object, id) => {
  const history = { object_name: object, record_id: id() };
  expect(await about(agent, 'sys_activity', history)).toBeGreaterThan(0);
  expect(await about(nobody, 'sys_activity', history)).toBe(0);
  for (const who of [agent, nobody]) expect(await who.call('POST', '/data/sys_comment', { thread_id: `${object}:${id()}`, body: 'Hello' })).toMatchObject({ status: 403 });
});

test('an administrator who takes a position keeps the right to change and delete what others logged, and whole tickets', async () => {
  const { records } = (await app.owner.call('GET', `/data/sys_user?email=${app.owner.email}`)).data;
  for (const position of ['svc_agent', 'svc_team_lead']) {
    await app.owner.create('sys_user_position', { user_id: records[0].id, position });
    const { id } = await agent.create('svc_ticket', { subject: 'Logged by an agent', description: 'The headset has no sound.', contact });
    const logged = async () => {
      await agent.action('svc_ticket', 'svc_log_answer', { body: 'Please try another socket.', channel: 'telephone' }, id);
      await agent.action('svc_ticket', 'svc_add_note', { body: 'Her headset is four years old.' }, id);
    };
    await logged();
    for (const object of ['svc_reply', 'svc_note']) {
      const [row] = (await agent.call('GET', `/data/${object}?ticket=${id}`)).data.records;
      expect(await app.owner.call('PATCH', `/data/${object}/${row.id}`, { body: 'Without the address' }), position).toMatchObject({ ok: true });
      expect(await app.owner.call('DELETE', `/data/${object}/${row.id}`), position).toMatchObject({ ok: true });
    }
    await logged();
    expect(await app.owner.call('DELETE', `/data/svc_ticket/${id}`), position).toMatchObject({ ok: true });
  }
});

test('no button of a ticket is a tool of an AI', async () => {
  const buttons = ['svc_log_answer', 'svc_log_message', 'svc_add_note', 'svc_mark_solved', 'svc_open_again', 'svc_close', 'svc_close_several', 'svc_create_follow_up'];
  const before = JSON.stringify((await agent.call('GET', `/data/svc_ticket/${ticket}`)).data);
  const offered = JSON.stringify(await agent.tool('list_actions', {}));
  for (const button of buttons) {
    expect(offered).not.toContain(button);
    await agent.tool('run_action', { actionName: button, objectName: 'svc_ticket', recordId: ticket, params: { body: 'From an AI', channel: 'chat' } });
  }
  expect(JSON.stringify((await agent.call('GET', `/data/svc_ticket/${ticket}`)).data)).toBe(before);
});

const ASKED = [
  ['svc_contact', () => contact, 'Clara Whitmore'],
  ['svc_ticket', () => ticket, 'No sound'],
  ['svc_reply', () => reply, 'another socket'],
  ['svc_note', () => note, 'five years old'],
  ['svc_canned_reply', () => ready, 'off and on'],
] as const;
test.each(ASKED)('an AI that asks for %s as an account without a position finds nothing', async (objectName, recordId, words) => {
  const asks = async (who: User, tool: string, args: object) => JSON.stringify(await who.tool(tool, { objectName, ...args }));
  for (const [tool, args] of [['query_records', {}], ['get_record', { recordId: recordId() }]] as const) {
    expect(await asks(agent, tool, args), tool).toContain(words);
    expect(await asks(nobody, tool, args), tool).toContain('PERMISSION_DENIED');
    expect(await asks(nobody, tool, args), tool).not.toContain(words);
  }
  expect(await asks(nobody, 'aggregate_records', { aggregations: [{ function: 'count', alias: 'n' }] })).toContain('PERMISSION_DENIED');
});

test('an AI of an agent reads the ready answers and writes none', async () => {
  const objectName = 'svc_canned_reply';
  const all = async () => JSON.stringify((await app.owner.call('GET', `/data/${objectName}`)).data.records);
  const before = await all();
  const asks = async (tool: string, args: object) => JSON.stringify(await agent.tool(tool, { objectName, ...args }));
  for (const [tool, args] of [['create_record', { data: { name: 'From an AI', body: 'Hello' } }], ['update_record', { recordId: ready, data: { body: 'Hello' } }], ['delete_record', { recordId: ready, confirm: true }]] as const) {
    expect(await asks(tool, args), tool).toContain('PERMISSION_DENIED');
  }
  expect(await all()).toBe(before);
});
