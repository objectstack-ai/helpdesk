import { devices, expect, test } from '@playwright/test';
import { startApp, type RunningApp, type User } from '../kit/app';
import { openAs } from './sign-in';

let app: RunningApp;
let agent: User;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  await agent.create('svc_customer', { name: 'Birchwood Trading' });
  await agent.create('svc_customer', { name: 'Closed Down', active: false });
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13'];
const ENGLISH = { locale: 'en-US', add: 'New Contact', title: 'Create Contact', name: 'Name', company: 'Company', phone: 'Telephone', chat: 'Chat Account', create: /^Create(?! more)/, search: 'Search', help: 'Help & Documentation', docs: "This app's docs", manual: 'Companies and Contacts' };
const CHINESE = { locale: 'zh-CN', add: '新建联系人', title: '新建联系人', name: '姓名', company: '客户公司', phone: '电话', chat: '聊天账号', create: /^创建/, search: '搜索', help: '帮助与文档', docs: '本应用文档', manual: '客户公司和联系人' };
const WALKS = [
  { ...ENGLISH, screen: 'a computer', use: {}, person: 'Clara Whitmore', number: '+12025550112' },
  { ...CHINESE, screen: 'a computer', use: {}, person: '陈雨', number: '+12025550127' },
  { ...ENGLISH, screen: 'a phone', use: iPhone, person: 'Owen Tate', number: '+12025550135' },
  { ...CHINESE, screen: 'a phone', use: iPhone, person: '周明', number: '+12025550158' },
];
for (const { screen, use, locale, person, number, ...words } of WALKS) {
  test.describe(`in ${locale} on ${screen}`, () => {
    test.use({ ...use, locale });

    test('an agent adds a contact of a company and finds it by the end of its number', async ({ page }) => {
      await openAs(page, app, agent, 'svc_contact');
      await page.getByRole('button', { name: screen === 'a phone' ? /^(New|新建)$/ : words.add }).first().click();
      const form = page.getByRole('dialog', { name: words.title });
      await form.getByLabel(words.name, { exact: false }).first().fill(person);
      await form.getByRole('button', { name: words.company, exact: true }).click();
      const company = page.getByRole('option', { name: 'Birchwood Trading' }); // the name stands in the list behind the form too
      await expect(company).toBeVisible();
      await expect(page.getByText('Closed Down')).toBeHidden();
      await company.click();
      await form.getByLabel(words.phone).fill(number);
      await form.getByLabel(words.chat).fill('on.chat');
      await form.getByRole('button', { name: words.create }).click();
      await expect(form).toBeHidden();

      await page.goto(`${app.origin}/_console/apps/app.objectstack.hotservice/svc_contact`);
      await page.getByRole('button', { name: words.search, exact: true }).click();
      await page.keyboard.type(number.slice(-4));
      await expect(page.getByText(person)).toBeVisible();
      await expect(page.getByText('on.chat')).toHaveCount(1);
      const [{ customer, phone }] = (await agent.call('GET', `/data/svc_contact?search=${encodeURIComponent(person)}&expand=customer`)).data.records;
      expect([customer.name, phone]).toEqual(['Birchwood Trading', number]);
    });
  });
}
for (const { locale, help, docs, manual } of [ENGLISH, CHINESE]) {
  test.describe(`the manual in ${locale}`, () => {
    test.use({ locale });

    test('is behind the question mark', async ({ page }) => {
      await openAs(page, app, agent, 'svc_contact');
      await page.getByRole('button', { name: help }).click();
      await page.getByText(docs).click();
      await page.getByRole('link', { name: manual }).first().click();
      await expect(page.getByRole('heading', { name: manual, level: 1 })).toBeVisible();
    });
  });
}
