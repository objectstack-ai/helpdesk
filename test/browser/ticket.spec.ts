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
  [agent, colleague] = await app.users(2, 'hd_agent');
  [lead] = await app.users(1, 'hd_team_lead');
  company = (await agent.create('hd_customer', { name: 'Birchwood Trading' })).id;
  await agent.create('hd_contact', { name: 'Clara Whitmore', customer: company, phone: '+12025550112' });
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13'];
const ENGLISH = {
  locale: 'en-US', add: 'New Ticket', title: 'Create Ticket', contact: 'Contact', subject: 'Subject', question: 'Question', createNew: /^Create new/, newContact: 'Create Contact', name: 'Name',
  create: /^Create(?! more)/, toClaim: 'To Claim', claim: 'Claim', more: /^More/, putBack: 'Put Back into the Queue', waits: 'Nobody has the ticket now. It waits to be claimed.',
  changeOwner: 'Change Owner', queue: 'A queue', support: /Support Team/, sender: /Name Entered|Company Entered|Telephone or Chat Entered/,
};
const CHINESE = {
  locale: 'zh-CN', add: '新建工单', title: '新建工单', contact: '联系人', subject: '标题', question: '问题', createNew: /^新建/, newContact: '新建联系人', name: '姓名',
  create: /^创建/, toClaim: '待认领', claim: '认领', more: /^更多/, putBack: '放回队列', waits: '这张工单现在没有负责人，等待认领。',
  changeOwner: '更改负责人', queue: '队列', support: /客服团队/, sender: /填写的姓名|填写的公司|填写的电话或聊天账号/,
};
const WALKS = [
  { ...ENGLISH, screen: 'a computer', use: {}, person: 'Lena Hart' },
  { ...CHINESE, screen: 'a computer', use: {}, person: '陈雨' },
  { ...ENGLISH, screen: 'a phone', use: iPhone, person: 'Owen Tate' },
  { ...CHINESE, screen: 'a phone', use: iPhone, person: '周明' },
];
const PAGE = '_console/apps/app.objectstack.helpdesk/hd_ticket';
const ticketAbout = async (subject: string) => (await agent.call('GET', `/data/hd_ticket?search=${encodeURIComponent(subject)}&expand=contact,customer`)).data.records[0];
const clara = async () => (await agent.call('GET', '/data/hd_contact?search=Clara')).data.records[0].id as string;
const logged = async (who: User, subject: string) => (await who.create('hd_ticket', { subject, description: 'There is no sound.', contact: await clara() })).id;

for (const { screen, use, locale, person, ...words } of WALKS) {
  const onPhone = screen === 'a phone';
  const newTicket = async (page: Page) => {
    await page.getByRole('button', { name: onPhone ? /^(New|新建)$/ : words.add }).first().click();
    const form = page.getByRole('dialog', { name: words.title });
    await form.getByRole('button', { name: words.contact, exact: true }).click();
    return form;
  };

  test.describe(`in ${locale} on ${screen}`, () => {
    test.use({ ...use, locale });

    test('an agent logs a call of a known customer: new, who and what, create', async ({ page }) => {
      const subject = `Known ${locale} ${screen}`;
      await openAs(page, app, agent, 'hd_ticket');
      const form = await newTicket(page);
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill('0112'); // the end of the number that calls
      await page.getByRole('option', { name: 'Clara Whitmore' }).click();
      await expect(form.getByLabel(words.subject)).toBeVisible();
      await expect(page.getByPlaceholder(/^(Search|搜索)/).last()).toBeHidden(); // the list of contacts is closed
      // Who asks and what comes first, and nothing that the web form asks.
      const fields = await form.locator('label:visible').allInnerTexts();
      expect(fields.slice(0, 3).map((label) => label.replace(/\s*\*$/, ''))).toEqual([words.contact, words.subject, words.question]);
      await expect(form.getByText(words.sender)).toHaveCount(0);

      await form.getByLabel(words.subject).fill(subject);
      await form.getByRole('textbox', { name: words.question }).fill('There is no sound.');
      await form.getByRole('button', { name: words.create }).click();
      await expect(page.getByRole('heading', { name: new RegExp(`^\\d{6} ${subject}`) })).toBeVisible();
      expect(await ticketAbout(subject)).toMatchObject({ contact: { name: 'Clara Whitmore' }, customer: { id: company }, status: 'open' });
    });

    test('an agent adds a caller who is not known yet without leaving the ticket', async ({ page }) => {
      await openAs(page, app, agent, 'hd_ticket');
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

    test('an agent claims a ticket from the list and puts it back', async ({ page }) => {
      const subject = `Waits ${locale} ${screen}`;
      const id = await logged(colleague, subject);
      await colleague.action('hd_ticket', 'hd_put_back', {}, id);

      await openAs(page, app, agent, 'hd_ticket/view/hd_ticket.to_claim');
      await (onPhone ? page.getByText(subject).first() : page.getByRole('row', { name: subject }).getByText(/^\d{6}$/)).click();
      await page.getByRole('button', { name: words.claim, exact: true }).click();
      await expect.poll(async () => (await ticketAbout(subject)).owner_id).toBeTruthy();
      await expect(page.getByRole('button', { name: words.claim, exact: true })).toBeHidden();

      await page.getByRole('main').getByRole('button', { name: words.more }).last().click();
      await expect(page.getByText(words.changeOwner)).toBeHidden(); // that is for a lead
      await page.getByText(words.putBack).click();
      await expect(page.getByText(words.waits)).toBeVisible();
      expect(await ticketAbout(subject)).toMatchObject({ owner_id: null, queue: 'hd_support' });
    });

    test('a lead takes a ticket from an agent and gives it to the queue', async ({ page }) => {
      const subject = `Given ${locale} ${screen}`;
      const id = await logged(colleague, subject);
      await openAs(page, app, lead, `hd_ticket/record/${id}`);
      await page.getByRole('main').getByRole('button', { name: words.more }).last().click();
      await page.getByText(words.changeOwner).first().click();
      const dialog = page.getByRole('dialog', { name: words.changeOwner });
      await dialog.getByText(words.queue, { exact: true }).click();
      await dialog.getByText(words.support).click();
      await dialog.getByRole('button', { name: words.changeOwner }).click();
      await expect(dialog).toBeHidden();
      expect(await ticketAbout(subject)).toMatchObject({ owner_id: null, queue: 'hd_support' });
      await page.goto(`${app.origin}/${PAGE}/view/hd_ticket.to_claim`);
      await expect(page.getByText(subject).first()).toBeVisible();
    });
  });
}
