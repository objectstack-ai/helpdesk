import { afterAll, beforeAll, expect, test } from 'vitest';
import { expectOk, startApp, type Answer, type RunningApp, type User } from '../kit/app';

// A ticket shows the telephone number and the chat account of its contact. Nobody gets them there who may not read them on the contact itself: a company
// makes permission sets of its own, and these are such sets. Exports are for nobody until a set allows them, so the first one shows that the probe works.
const PHONE = '+12025550147';
const CHAT = 'clara.w.office';
let app: RunningApp;
let agent: User;
let withAll: User;
let withoutContacts: User;
let withoutNumbers: User;
let contact: string;
let ticket: string;

const mayRead = { allowRead: true, allowExport: true };
const all = { svc_ticket: mayRead, svc_reply: mayRead, svc_note: mayRead };
const SETS = {
  acme_all: { objects: { ...all, svc_ticket: { ...mayRead, allowEdit: true }, svc_contact: mayRead } },
  acme_tickets: { objects: { ...all, svc_ticket: { ...mayRead, allowEdit: true } } },
  acme_no_numbers: { objects: { ...all, svc_ticket: { ...mayRead, allowEdit: true }, svc_contact: mayRead }, fields: { 'svc_contact.phone': { readable: false, editable: false } } },
};

beforeAll(async () => {
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  [withAll, withoutContacts, withoutNumbers] = await app.users(3);
  const manifest = { id: 'com.acme.own', name: 'Acme', namespace: 'acme', version: '1.0.0', type: 'app' };
  expectOk(await app.owner.call('POST', '/packages', { manifest }), 'the package of the company');
  for (const [name, rights] of Object.entries(SETS)) {
    expectOk(await app.owner.call('PUT', `/meta/permission/${name}?package=com.acme.own`, { name, label: name, ...rights }), name);
    const { email } = { acme_all: withAll, acme_tickets: withoutContacts, acme_no_numbers: withoutNumbers }[name]!;
    const [{ id }] = (await app.owner.call('GET', `/data/sys_user?email=${email}`)).data.records;
    await app.owner.create('sys_user_permission_set', { user_id: id, permission_set: name, valid_until: '2099-01-01T00:00:00.000Z', reason: 'Reads tickets' });
  }
  contact = (await agent.create('svc_contact', { name: 'Clara Whitmore', phone: PHONE, chat_account: CHAT })).id;
  ticket = (await agent.create('svc_ticket', { subject: 'No sound', description: 'The headset has no sound.', contact })).id;
  await agent.action('svc_ticket', 'svc_log_answer', { body: 'Please try another socket.', channel: 'telephone' }, ticket);
  await agent.action('svc_ticket', 'svc_add_note', { body: 'Her headset is four years old.' }, ticket);
  const repeats = (await agent.create('svc_ticket', { subject: 'Silence', description: 'It is silent again.', contact })).id;
  expectOk(await agent.action('svc_ticket', 'svc_close', { close_reason: 'duplicate', duplicate_of: ticket }, repeats), 'the duplicate');
});
afterAll(() => app?.stop());

const query = (path: string, values: Record<string, unknown>) =>
  `${path}?${new URLSearchParams(Object.entries(values).map(([name, value]) => [name, typeof value === 'string' ? value : JSON.stringify(value)]))}`;
const BOTH = 'id,contact_phone,contact_chat_account';
const MORE = 'id,contact.phone,contact.chat_account';

/** Every way to a ticket there is, and what each answered this person, as text. */
const everyWay = async (who: User) => {
  const answers: Record<string, string> = {};
  const note = async (name: string, answer: Promise<Answer>) => void (answers[name] = JSON.stringify(await answer));
  await Promise.all([
    note('record', who.call('GET', `/data/svc_ticket/${ticket}`)),
    note('record with its contact', who.call('GET', query(`/data/svc_ticket/${ticket}`, { expand: 'contact' }))),
    note('list', who.call('GET', '/data/svc_ticket')),
    note('list of chosen fields', who.call('GET', query('/data/svc_ticket', { select: BOTH }))),
    note('list of fields of the contact itself', who.call('GET', query('/data/svc_ticket', { select: MORE }))),
    note('duplicates on its page', who.call('GET', query('/data/svc_ticket', { filter: { duplicate_of: ticket }, select: 'id,ticket_number,contact,contact_phone,contact_chat_account', expand: 'contact' }))),
    note('query', who.call('POST', '/data/svc_ticket/query', { fields: BOTH.split(','), expand: { contact: { object: 'svc_contact' } } })),
    note('edit', who.call('PATCH', `/data/svc_ticket/${ticket}`, { subject: 'No sound at all' })),
    note('search of everything', who.call('GET', query('/search', { q: 'sound' }))),
    note('search in the list', who.call('GET', query('/data/svc_ticket', { search: 'sound' }))),
    ...['svc_reply', 'svc_note'].map((object) => note(object, who.call('GET', query(`/data/${object}`, { expand: 'ticket' })))),
    note('activity', who.call('GET', '/data/sys_activity')),
    note('AI client', who.tool('query_records', { objectName: 'svc_ticket', fields: BOTH.split(',') }).then((data) => ({ ok: true, status: 200, data }))),
    ...['csv', 'json'].map(async (format) => {
      const response = await who.download(`/api/v1/data/svc_ticket/export?format=${format}`);
      answers[`export as ${format}`] = `${response.status} ${await response.text()}`;
    }),
  ]);
  return answers;
};
const shownIn = (answers: Record<string, string>, text: string) => Object.keys(answers).filter((way) => answers[way].includes(text)).sort();

test('the number and the chat account of a contact reach nobody on a ticket who may not read them on the contact', async () => {
  const [ofAll, ofWithoutContacts, ofWithoutNumbers] = [await everyWay(withAll), await everyWay(withoutContacts), await everyWay(withoutNumbers)];
  // The probe itself works: who may read both gets both on every way, and the other two get the ticket on them.
  const ways = Object.keys(ofAll).filter((way) => way !== 'list of fields of the contact itself').sort(); // refused for everybody
  for (const text of [PHONE, CHAT]) expect(shownIn(ofAll, text)).toEqual(ways);
  for (const answers of [ofWithoutContacts, ofWithoutNumbers]) expect(shownIn(answers, '000001')).toEqual(expect.arrayContaining(['export as csv', 'export as json', 'list', 'record', 'edit', 'svc_reply', 'svc_note', 'search of everything']));

  for (const answers of [ofAll, ofWithoutContacts, ofWithoutNumbers]) expect(answers['duplicates on its page']).toContain('000002');
  expect(shownIn(ofWithoutContacts, 'Clara Whitmore')).toEqual([]);
  expect(shownIn(ofWithoutContacts, PHONE)).toEqual([]);
  expect(shownIn(ofWithoutContacts, CHAT)).toEqual([]);
  expect(shownIn(ofWithoutNumbers, PHONE)).toEqual([]);
  expect(shownIn(ofWithoutNumbers, CHAT)).toEqual(ways); // only the number is kept back
});

test('nobody guesses the number by filtering, sorting or grouping tickets, and nobody writes it there', async () => {
  for (const field of ['contact_phone', 'contact.phone']) {
    for (const who of [withoutContacts, withoutNumbers]) {
      expect((await who.call('GET', query('/data/svc_ticket', { filter: { [field]: PHONE } }))).ok, `filter by ${field}`).toBe(false);
      expect((await who.call('GET', query('/data/svc_ticket', { sort: field }))).ok, `sort by ${field}`).toBe(false);
      expect((await who.call('POST', '/data/svc_ticket/query', { groupBy: [field], aggregations: [{ function: 'count', alias: 'n' }] })).ok, `group by ${field}`).toBe(false);
    }
  }
  for (const who of [withoutContacts, withoutNumbers, agent]) await who.call('PATCH', `/data/svc_ticket/${ticket}`, { contact_phone: '1', contact_chat_account: '1' });
  expect((await agent.call('GET', `/data/svc_ticket/${ticket}`)).data.record).toMatchObject({ contact_phone: PHONE, contact_chat_account: CHAT });
  expect((await agent.call('GET', `/data/svc_contact/${contact}`)).data.record).toMatchObject({ phone: PHONE, chat_account: CHAT });
});
