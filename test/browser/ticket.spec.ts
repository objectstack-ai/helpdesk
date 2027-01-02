import { devices, expect, test, type Page } from '@playwright/test';
import { startApp, type RunningApp, type User } from '../kit/app';
import { openAs } from './sign-in';

let app: RunningApp;
let agent: User;
let colleague: User;
let lead: User;
let company: string;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  app = await startApp('objectstack.config.ts');
  [agent, colleague] = await app.users(2, 'svc_agent');
  [lead] = await app.users(1, 'svc_team_lead');
  company = (await agent.create('svc_customer', { name: 'Birchwood Trading' })).id;
  await agent.create('svc_contact', { name: 'Clara Whitmore', customer: company, phone: '+12025550112' });
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13'];
const ENGLISH = {
  locale: 'en-US', tickets: /^Tickets/, open: 'Open', urgent: 'Urgent', add: 'New Ticket', title: 'Create Ticket', contact: 'Contact', subject: 'Subject', question: 'Question', createNew: /^Create new/, newContact: 'Create Contact', name: 'Name',
  create: /^Create(?! more)/, toClaim: 'To Claim', claim: 'Claim', more: /^More/, putBack: 'Put Back into the Queue', waits: 'Nobody has the ticket now. It waits to be claimed.',
  logAnswer: 'Log an Answer', logMessage: 'Log a Customer Message', addNote: 'Add a Note', solve: 'Mark as Solved', edit: 'Edit',
  text: 'Text', way: 'Channel', chat: 'Chat', replies: /^Replies/, notes: /^Internal Notes/, columns: ['Text', 'From', 'Time', 'Channel', 'Created By'],
  changeOwner: 'Change Owner', queue: 'A queue', support: /Support Team/, sender: /Name Entered|Company Entered|Telephone or Chat Entered/,
  source: 'Source', sources: ['Telephone', 'Chat', 'Mail', 'In Person'], date: 'Dec 20, 2026', time: '10:48 pm', created: 'Created At',
  settings: 'View settings', addColumn: 'Add column', addCompany: 'Add Company',
  addContact: 'New Contact', company: 'Company', newCompany: 'Create Company', phone: 'Telephone',
};
const CHINESE = {
  locale: 'zh-CN', tickets: /^工单/, open: '待处理', urgent: '紧急', add: '新建工单', title: '新建工单', contact: '联系人', subject: '标题', question: '问题', createNew: /^新建/, newContact: '新建联系人', name: '姓名',
  create: /^创建/, toClaim: '待认领', claim: '认领', more: /^更多/, putBack: '放回队列', waits: '这张工单现在没有负责人，等待认领。',
  logAnswer: '登记答复', logMessage: '登记客户消息', addNote: '添加备注', solve: '标记为已解决', edit: '编辑',
  text: '内容', way: '方式', chat: '聊天', replies: /^回复/, notes: /^内部备注/, columns: ['内容', '来自', '时间', '方式', '创建人'],
  changeOwner: '更改负责人', queue: '队列', support: /客服团队/, sender: /填写的姓名|填写的公司|填写的电话或聊天账号/,
  source: '来源', sources: ['电话', '聊天', '邮件', '当面'], date: '2026年12月20日', time: '下午10:48', created: '创建时间',
  settings: '视图设置', addColumn: '添加列', addCompany: /^添加\s?客户$/,
  addContact: '新建联系人', company: '客户', newCompany: '新建客户', phone: '电话',
};
const WALKS = [
  { ...ENGLISH, screen: 'a computer', use: {}, person: 'Lena Hart' },
  { ...CHINESE, screen: 'a computer', use: {}, person: '陈雨' },
  { ...ENGLISH, screen: 'a phone', use: iPhone, person: 'Owen Tate' },
  { ...CHINESE, screen: 'a phone', use: iPhone, person: '周明' },
];
const PAGE = '_console/apps/app.objectstack.hotservice/svc_ticket';
const ticketAbout = async (subject: string) => (await agent.call('GET', `/data/svc_ticket?search=${encodeURIComponent(subject)}&expand=contact,customer`)).data.records[0];
const clara = async () => (await agent.call('GET', '/data/svc_contact?search=Clara')).data.records[0].id as string;
const logged = async (who: User, subject: string) => (await who.create('svc_ticket', { subject, description: 'There is no sound.', contact: await clara() })).id;

/** The three dots of the ticket. Each line of a list on its page has some too. */
const moreOf = (page: Page, name: RegExp) => page.getByRole('main').getByRole('button', { name }).and(page.locator(':not([data-testid=row-action-trigger])')).last();

for (const { screen, use, locale, person, ...words } of WALKS) {
  const onPhone = screen === 'a phone';
  const newTicket = async (page: Page) => {
    await page.getByRole('button', { name: onPhone ? /^(New|新建)$/ : words.add }).first().click();
    const form = page.getByRole('dialog', { name: words.title });
    await form.getByRole('button', { name: words.contact, exact: true }).click();
    return form;
  };

  test.describe(`in ${locale} on ${screen}`, () => {
    test.use({ ...use, locale, timezoneId: 'UTC' });

    test('an agent logs a call of a known customer: new, who and what, create', async ({ page }) => {
      const subject = `Known ${locale} ${screen}`;
      await openAs(page, app, agent, 'svc_ticket');
      const form = await newTicket(page);
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill('0112'); // the end of the number that calls
      await page.getByRole('option', { name: 'Clara Whitmore' }).click();
      await expect(form.getByLabel(words.subject)).toBeVisible();
      await expect(page.getByPlaceholder(/^(Search|搜索)/).last()).toBeHidden(); // the list of contacts is closed
      // Who asks and what comes first, and nothing that the web form asks.
      const fields = await form.locator('label:visible').allInnerTexts();
      expect(fields.slice(0, 3).map((label) => label.replace(/\s*\*$/, ''))).toEqual([words.contact, words.subject, words.question]);
      await expect(form.getByText(words.sender)).toHaveCount(0);
      await form.getByRole('combobox', { name: words.source }).click();
      await expect(page.getByRole('option')).toHaveText(words.sources); // no web form: there is none yet
      await page.keyboard.press('Escape');

      await form.getByLabel(words.subject).fill(subject);
      await form.getByRole('textbox', { name: words.question }).fill('There is no sound.');
      await form.getByRole('button', { name: words.create }).click();
      await expect(page.getByRole('heading', { name: new RegExp(`^\\d{6} ${subject}`) })).toBeVisible();
      expect(await ticketAbout(subject)).toMatchObject({ contact: { name: 'Clara Whitmore' }, customer: { id: company }, status: 'open' });
    });

    // What the manual says, because the search of the tickets does not find a name: PLATFORM-GAP objectstack-ai/objectstack#48409.
    test('an agent finds the tickets of a caller on the page of the contact and of the company', async ({ page }) => {
      const subject = `Caller ${locale} ${screen}`;
      await logged(agent, subject);
      await openAs(page, app, agent);
      for (const [object, name] of [['svc_contact', 'Clara Whitmore'], ['svc_customer', 'Birchwood Trading']]) {
        await page.goto(`${app.origin}/_console/apps/app.objectstack.hotservice/${object}`);
        await (onPhone ? page.getByText(name).first() : page.getByRole('row', { name }).getByText(name).first()).click();
        await page.getByRole('tab', { name: words.tickets }).click();
        await expect(page.getByText(subject).filter({ visible: true }).first()).toBeVisible();
      }
    });

    test('an agent adds a caller who is not known yet without leaving the ticket', async ({ page }) => {
      await openAs(page, app, agent, 'svc_ticket');
      const form = await newTicket(page);
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill(person);
      await page.getByRole('button', { name: words.createNew }).last().click();
      const contact = page.getByRole('dialog', { name: words.newContact });
      await expect(contact.getByLabel(words.name, { exact: false }).first()).toHaveValue(person);
      await contact.getByRole('button', { name: words.create }).click();
      await expect(contact).toBeHidden();

      await form.getByLabel(words.subject).fill(`First call of ${person}`);
      await form.getByRole('textbox', { name: words.question }).fill('There is no sound.');
      await form.getByRole('button', { name: words.create }).click();
      await expect(form).toBeHidden();
      await expect.poll(async () => (await ticketAbout(`First call of ${person}`))?.contact?.name).toBe(person);
    });

    // The way the manual names, because adding the company from within a new ticket loses the contact: PLATFORM-GAP objectstack-ai/objectstack#47884.
    test('an agent adds a caller of a company that is new too, and then logs the ticket', async ({ page }) => {
      const caller = `Caller ${locale} ${screen}`;
      const employer = `Employer ${locale} ${screen}`;
      await openAs(page, app, agent, 'svc_contact');
      await page.getByRole('button', { name: onPhone ? /^(New|新建)$/ : words.addContact }).first().click();
      const contact = page.getByRole('dialog', { name: words.newContact });
      await contact.getByLabel(words.name, { exact: false }).first().fill(caller);
      await contact.getByLabel(words.phone).fill('+12025550171');
      await contact.getByRole('button', { name: words.company, exact: true }).click();
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill(employer);
      await page.getByRole('button', { name: words.createNew }).last().click();
      const itsCompany = page.getByRole('dialog', { name: words.newCompany });
      await itsCompany.getByRole('button', { name: words.create }).click();
      await expect(itsCompany).toBeHidden();
      await contact.getByRole('button', { name: words.create }).click();
      await expect(contact).toBeHidden();

      await page.goto(`${app.origin}/${PAGE}`);
      const form = await newTicket(page);
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill(caller);
      await page.getByRole('option', { name: caller }).click();
      await form.getByLabel(words.subject).fill(`Logged for ${caller}`);
      await form.getByRole('textbox', { name: words.question }).fill('There is no sound.');
      await form.getByRole('button', { name: words.create }).click();
      await expect(form).toBeHidden();
      await expect.poll(async () => (await ticketAbout(`Logged for ${caller}`))?.customer?.name).toBe(employer);
      expect((await ticketAbout(`Logged for ${caller}`)).contact).toMatchObject({ name: caller, phone: '+12025550171' });
    });

    test('an agent reads in the lists and on its page since when a ticket waits', async ({ page }) => {
      const subject = `Since ${locale} ${screen}, and it goes on for a while because the customer told the whole story in the first line`;
      const mine = await logged(agent, subject);
      const free = await logged(agent, subject);
      await agent.action('svc_ticket', 'svc_put_back', {}, free);
      // A date as wide as dates get. Urgent, so that it stands on the first screen.
      await app.database.query(`update svc_ticket set created_at = '2026-12-20T22:48:00Z', priority = 'urgent' where id in ('${mine}', '${free}')`);
      await openAs(page, app, agent);
      for (const list of ['default', 'to_claim', 'unsolved']) {
        await page.goto(`${app.origin}/${PAGE}/view/svc_ticket.${list}`);
        const time = page.getByText(words.time).first();
        await expect(time, list).toBeVisible();
        await expect(page.getByText(words.date).first(), list).toBeVisible();
        // Nothing around it cuts it off, neither its cell nor the screen.
        const end = await time.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const { right } = range.getBoundingClientRect();
          let edge = window.innerWidth;
          for (let box = element.parentElement; box; box = box.parentElement) if (getComputedStyle(box).overflowX !== 'visible') edge = Math.min(edge, box.getBoundingClientRect().right);
          return { right, edge };
        });
        expect(end.right, list).toBeLessThanOrEqual(end.edge);
        if (onPhone) {
          // A card shows three values. In *Mine* the status is one of them, and the priority is not: both tickets here are urgent.
          if (list === 'default') {
            await expect(page.getByText(words.open, { exact: true }).first()).toBeVisible();
            await expect(page.getByText(words.urgent, { exact: true })).toHaveCount(0);
          }
          continue;
        }
        const last = (await page.getByRole('columnheader').last().boundingBox())!;
        expect(Math.floor(last.x + last.width), `${list} fits the screen`).toBeLessThanOrEqual(1280);
      }
      await page.goto(`${app.origin}/${PAGE}/record/${mine}`);
      await expect(page.getByText(words.created, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(words.time).first()).toBeVisible();
    });

    // Not on a phone: the cards there have no columns.
    if (!onPhone) test('an agent adds a column that the list leaves out', async ({ page }) => {
      // A user of its own: what somebody changes in a list stays theirs.
      const [somebody] = await app.users(1, 'svc_agent');
      await logged(somebody, `Column ${locale}`);
      await openAs(page, app, somebody, 'svc_ticket/view/svc_ticket.default');
      await expect(page.getByRole('columnheader', { name: words.contact })).toBeVisible();
      const company = page.getByRole('columnheader', { name: words.company, exact: true });
      await expect(company).toHaveCount(0);
      await page.getByRole('button', { name: words.settings }).click();
      await page.getByRole('button', { name: words.addColumn }).click();
      await page.getByRole('button', { name: words.addCompany, exact: true }).click();
      await expect(company).toHaveCount(1);
      await expect(page.getByRole('row', { name: `Column ${locale}` })).toContainText('Birchwood Trading');
    });

    test('an agent claims a ticket from the list and puts it back', async ({ page }) => {
      const subject = `Waits ${locale} ${screen}`;
      const id = await logged(colleague, subject);
      await colleague.action('svc_ticket', 'svc_put_back', {}, id);

      await openAs(page, app, agent, 'svc_ticket/view/svc_ticket.to_claim');
      await (onPhone ? page.getByText(subject).first() : page.getByRole('row', { name: subject }).getByText(/^\d{6}$/)).click();
      await page.getByRole('button', { name: words.claim, exact: true }).click();
      await expect.poll(async () => (await ticketAbout(subject)).owner_id).toBeTruthy();
      await expect(page.getByRole('button', { name: words.claim, exact: true })).toBeHidden();

      await page.getByRole('main').getByRole('button', { name: words.more }).last().click();
      await expect(page.getByText(words.changeOwner)).toBeHidden(); // that is for a lead
      await page.getByText(words.putBack).click();
      await expect(page.getByText(words.waits)).toBeVisible();
      expect(await ticketAbout(subject)).toMatchObject({ owner_id: null, queue: 'svc_support' });
    });

    test('an agent takes a ticket from the list to solved without opening another page', async ({ page }) => {
      const subject = `Solved ${locale} ${screen}`;
      const id = await logged(colleague, subject);
      await colleague.action('svc_ticket', 'svc_put_back', {}, id);
      const button = (name: string) => page.getByRole('button', { name, exact: true });
      const status = async () => (await ticketAbout(subject)).status;
      /** What the app says after each button lies over the buttons of a narrow page, and stays while the mouse is on it. So it is closed, as a person would. */
      const closeMessage = async () => {
        const message = page.locator('[data-sonner-toast]');
        await message.locator('[data-close-button]').first().click();
        await expect(message).toHaveCount(0);
      };
      /** Fills the dialog of a button in and sends it. The dialog asks for no time. */
      const fill = async (title: string, text: string, way?: string) => {
        const dialog = page.getByRole('dialog', { name: title });
        await dialog.getByRole('textbox', { name: words.text }).fill(text);
        if (way) {
          await dialog.getByRole('combobox', { name: words.way }).click();
          await page.getByRole('option', { name: way, exact: true }).click();
        }
        await expect(dialog.locator('input[type^=date], input[type=time]')).toHaveCount(0);
        await dialog.getByRole('button').filter({ hasText: /^(Log|Add|登记|添加)/ }).click();
        await expect(dialog).toBeHidden();
        await closeMessage();
      };

      await openAs(page, app, agent, 'svc_ticket/view/svc_ticket.to_claim');
      await (onPhone ? page.getByText(subject).first() : page.getByRole('row', { name: subject }).getByText(/^\d{6}$/)).click();
      await expect(button(words.claim)).toBeVisible();
      const pages = page.context().pages().length;
      const address = page.url();
      // *Claim* is the first button. Its place is not in the documentation of the platform.
      const ours = await page.getByRole('button').filter({ hasText: new RegExp(`^(${[words.claim, words.logMessage, words.edit].join('|')})$`) }).allInnerTexts();
      expect(ours[0]).toBe(words.claim);
      await expect(button(words.logAnswer)).toBeHidden(); // nobody has it
      await button(words.claim).click();
      await closeMessage();

      await button(words.logAnswer).click();
      await fill(words.logAnswer, 'Please try another socket.');
      await expect.poll(status).toBe('waiting');
      await button(words.logMessage).click(); // beside *Log an Answer*, on a phone too
      await fill(words.logMessage, 'It is still silent.', words.chat);
      await expect.poll(status).toBe('open');
      await moreOf(page, words.more).click();
      expect((await page.getByRole('menuitem').allInnerTexts()).filter((name) => [words.addNote, words.putBack].includes(name))).toEqual([words.addNote, words.putBack]);
      await page.getByRole('menuitem', { name: words.addNote }).click();
      await fill(words.addNote, 'Her headset is four years old.');
      await button(words.logAnswer).click();
      await fill(words.logAnswer, 'A new headset is on its way.');
      await expect.poll(status).toBe('waiting');

      if (onPhone) await page.getByRole('tab', { name: words.replies }).click(); // on a computer it is the first tab, and a press on it opens its menu
      await expect(page.getByText('A new headset is on its way.')).toBeVisible(); // the latest first, its text readable at once
      if (!onPhone) {
        expect((await page.getByRole('columnheader').allInnerTexts()).map((name) => name.trim()).filter(Boolean).slice(0, 5)).toEqual(words.columns);
        const text = (await page.getByRole('columnheader', { name: words.text }).boundingBox())!;
        expect(text.x + text.width).toBeLessThanOrEqual(1280);
      }
      await page.getByRole('tab', { name: words.notes }).click();
      await expect(page.getByText('Her headset is four years old.')).toBeVisible();

      if (onPhone) await moreOf(page, words.more).click();
      await page.getByRole(onPhone ? 'menuitem' : 'button', { name: words.solve }).click();
      await expect.poll(status).toBe('solved');
      await expect(button(words.solve)).toBeHidden();
      expect(page.context().pages()).toHaveLength(pages);
      expect(page.url().split('?')[0]).toBe(address.split('?')[0]);
      const { records } = (await agent.call('GET', `/data/svc_reply?ticket=${id}&sort=happened_at`)).data;
      expect(records.map(({ direction, channel }: Record<string, string>) => [direction, channel])).toEqual([['team', 'telephone'], ['customer', 'chat'], ['team', 'telephone']]);
    });

    test('a lead takes a ticket from an agent and gives it to the queue', async ({ page }) => {
      const subject = `Given ${locale} ${screen}`;
      const id = await logged(colleague, subject);
      await openAs(page, app, lead, `svc_ticket/record/${id}`);
      await page.getByRole('main').getByRole('button', { name: words.more }).last().click();
      await page.getByText(words.changeOwner).first().click();
      const dialog = page.getByRole('dialog', { name: words.changeOwner });
      await dialog.getByText(words.queue, { exact: true }).click();
      await dialog.getByText(words.support).click();
      await dialog.getByRole('button', { name: words.changeOwner }).click();
      await expect(dialog).toBeHidden();
      expect(await ticketAbout(subject)).toMatchObject({ owner_id: null, queue: 'svc_support' });
      await page.goto(`${app.origin}/${PAGE}/view/svc_ticket.to_claim`);
      await expect(page.getByText(subject).first()).toBeVisible();
    });
  });
}

// Who is in a list and in which order, as its name says. `age` is in hours; the lists that end show the latest first.
type Row = { status: 'open' | 'waiting' | 'solved' | 'closed'; owner?: 'me' | 'colleague'; priority?: string; age: number };
const ROWS: Record<string, Row> = {
  'mine, old': { status: 'open', owner: 'me', age: 50 },
  'mine, waits': { status: 'waiting', owner: 'me', age: 40 },
  'mine, urgent': { status: 'open', owner: 'me', priority: 'urgent', age: 10 },
  'theirs, high': { status: 'waiting', owner: 'colleague', priority: 'high', age: 30 },
  'free, low': { status: 'open', priority: 'low', age: 90 },
  'free, high': { status: 'open', priority: 'high', age: 20 },
  'free, waits': { status: 'waiting', age: 60 },
  'solved before': { status: 'solved', owner: 'me', age: 70 },
  'solved last': { status: 'solved', age: 5 },
  'closed before': { status: 'closed', owner: 'me', age: 80 },
  'closed last': { status: 'closed', owner: 'colleague', age: 4 },
};
const LISTS: Record<string, string[]> = {
  default: ['mine, urgent', 'mine, old', 'mine, waits'],
  to_claim: ['free, high', 'free, waits', 'free, low'],
  unsolved: ['mine, urgent', 'theirs, high', 'free, high', 'free, waits', 'mine, old', 'mine, waits', 'free, low'],
  waiting: ['theirs, high', 'free, waits', 'mine, waits'],
  solved: ['solved last', 'solved before'],
  closed: ['closed last', 'closed before'],
};
test('each list shows what its name says, in its order', async ({ page }) => {
  const idOf = async ({ email }: User) => (await app.database.query<{ id: string }>(`select id from sys_user where email = '${email}'`))[0].id;
  const owners = { me: await idOf(agent), colleague: await idOf(colleague) };
  for (const [name, { status, owner, priority = 'normal', age }] of Object.entries(ROWS)) {
    const id = await logged(agent, `Row ${name}.`);
    const at = `now() - interval '${age} hours'`;
    // The buttons note the moment itself, and the order needs older ones.
    await app.database.query(
      `update svc_ticket set status = '${status}', owner_id = ${owner ? `'${owners[owner]}'` : 'null'}, priority = '${priority}', created_at = ${at}` +
        `${status === 'solved' ? `, solved_at = ${at}` : ''}${status === 'closed' ? `, closed_at = ${at}, close_reason = 'solved'` : ''} where id = '${id}'`,
    );
  }
  await openAs(page, app, agent, 'svc_ticket');
  for (const [list, expected] of Object.entries(LISTS)) {
    await page.goto(`${app.origin}/${PAGE}/view/svc_ticket.${list}`);
    // The tickets of the other tests stand between them.
    const shown = async () => (await page.getByRole('row').allInnerTexts()).flatMap((text) => text.match(/Row ([^.]+)\./)?.[1] ?? []);
    await expect.poll(shown, { message: list }).toEqual(expected);
  }
});

test('a form that changes the contact sends the contact alone, and the company follows', async ({ page }) => {
  const other = await agent.create('svc_customer', { name: 'Farhill Logistics' });
  await agent.create('svc_contact', { name: 'Priya Raman', customer: other.id });
  const id = await logged(agent, 'Asks for a colleague');
  await openAs(page, app, agent, `svc_ticket/record/${id}`);
  await page.getByRole('main').getByRole('button', { name: 'Edit', exact: true }).click();
  const form = page.getByRole('dialog', { name: 'Edit Ticket' });
  await form.getByRole('button', { name: 'Contact', exact: true }).click();
  await page.getByPlaceholder(/^Search/).last().fill('Priya');
  await page.getByRole('option', { name: 'Priya Raman' }).click();
  const sent = page.waitForRequest((request) => request.method() === 'PATCH' && request.url().includes('/svc_ticket/'));
  await form.getByRole('button', { name: /^Update/ }).click();
  expect(Object.keys((await sent).postDataJSON())).toEqual(['contact']);
  await expect(form).toBeHidden();
  expect(await ticketAbout('Asks for a colleague')).toMatchObject({ contact: { name: 'Priya Raman' }, customer: { name: 'Farhill Logistics' } });
});

test('the page shows how to reach the contact, and a line less where the contact has no chat account', async ({ page }) => {
  await openAs(page, app, agent);
  for (const [subject, numbers] of [['Asks with both', { phone: '+12025550181', chat_account: 'sam.ortega' }], ['Asks with a number', { phone: '+12025550182' }]] as const) {
    const contact = (await agent.create('svc_contact', { name: `Contact who ${subject.toLowerCase()}`, ...numbers })).id;
    const { id } = await agent.create('svc_ticket', { subject, description: 'The headset has no sound.', contact });
    await page.goto(`${app.origin}/${PAGE}/record/${id}`);
    const shown = page.getByRole('main');
    await expect(shown.getByText(numbers.phone, { exact: true })).toBeVisible();
    await expect(shown.getByText('Chat Account', { exact: true })).toHaveCount('chat_account' in numbers ? 1 : 0);
    if ('chat_account' in numbers) await expect(shown.getByText(numbers.chat_account, { exact: true })).toBeVisible();
  }
});

test('tickets are imported, and replies and notes are not, while an administrator still exports them', async ({ browser }) => {
  const id = await logged(agent, 'Has a reply and a note');
  await agent.action('svc_ticket', 'svc_log_answer', { body: 'Please try another socket.', channel: 'telephone' }, id);
  await agent.action('svc_ticket', 'svc_add_note', { body: 'Her headset is four years old.' }, id);
  for (const [person, mayExport] of [[agent, false], [lead, false], [app.owner, true]] as const) {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: 'en-US' })).newPage();
    await openAs(page, app, person);
    const offers = page.getByRole('main').getByRole('button', { name: /^(Import|Import \/ Export|Export)$/ });
    await expect(offers).toHaveText(mayExport ? 'Import / Export' : 'Import');
    for (const object of ['svc_reply', 'svc_note']) {
      await page.goto(`${app.origin}/${PAGE.replace('svc_ticket', object)}`);
      await expect(page.getByRole('button', { name: 'View settings' })).toBeVisible();
      if (mayExport) await expect(offers).toHaveText('Export');
      else await expect(offers).toHaveCount(0);
    }
    await page.goto(`${app.origin}/${PAGE}/record/${id}`);
    await expect(page.getByRole('main').getByText('Please try another socket.')).toBeVisible();
    await expect(offers).toHaveCount(0);
    await page.context().close();
  }
});

const OURS = ['Log an Answer', 'Add a Note', 'Mark as Solved', 'Log a Customer Message', 'Open Again', 'Put Back into the Queue', 'Close', 'Create a Follow-Up Ticket'];
/** What the page of a ticket offers of our buttons: in view, then under the three dots. */
const offered = async (page: Page, id: string) => {
  await page.goto(`${app.origin}/${PAGE}/record/${id}`);
  const main = page.getByRole('main');
  await moreOf(page, ENGLISH.more).click();
  await expect(page.getByRole('menuitem').first()).toBeVisible();
  const menu = await page.getByRole('menuitem').allInnerTexts();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menuitem').first()).toBeHidden();
  return [...(await main.getByRole('button').allInnerTexts()), ...menu].map((name) => name.trim()).filter((name) => OURS.includes(name));
};

test('the page of a ticket offers the buttons that work on it, and none to an administrator without a position', async ({ page, browser }) => {
  const ids: Record<string, string> = {};
  for (const status of ['nobody', 'open', 'waiting', 'solved', 'closed']) ids[status] = await logged(agent, `Offers, ${status}`);
  await agent.action('svc_ticket', 'svc_put_back', {}, ids.nobody);
  await agent.action('svc_ticket', 'svc_log_answer', { body: 'Please try another socket.', channel: 'telephone' }, ids.waiting);
  await agent.action('svc_ticket', 'svc_mark_solved', {}, ids.solved);
  await agent.action('svc_ticket', 'svc_close', { close_reason: 'invalid' }, ids.closed);

  await openAs(page, app, agent);
  const inWork = ['Log an Answer', 'Log a Customer Message', 'Mark as Solved', 'Add a Note', 'Put Back into the Queue', 'Close'];
  expect(await offered(page, ids.nobody)).toEqual(['Log a Customer Message', 'Add a Note', 'Close']);
  expect(await offered(page, ids.open)).toEqual(inWork);
  expect(await offered(page, ids.waiting)).toEqual(inWork);
  expect(await offered(page, ids.solved)).toEqual(['Log an Answer', 'Log a Customer Message', 'Add a Note', 'Open Again', 'Close']);
  expect(await offered(page, ids.closed)).toEqual(['Create a Follow-Up Ticket']);

  const ofLead = await (await browser.newContext()).newPage();
  await openAs(ofLead, app, lead);
  expect(await offered(ofLead, ids.closed)).toEqual(['Open Again', 'Create a Follow-Up Ticket']);

  const administrator = await (await browser.newContext()).newPage();
  await openAs(administrator, app, app.owner);
  for (const id of [ids.open, ids.solved, ids.closed]) expect(await offered(administrator, id)).toEqual([]);
});
