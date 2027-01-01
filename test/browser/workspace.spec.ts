import { devices, expect, test } from '@playwright/test';
import { startApp, type RunningApp, type User } from '../kit/app';
import { openAs } from './sign-in';

let app: RunningApp;
let agent: User;
let nobody: User;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  [nobody] = await app.users(1);
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13']; // a describe block cannot change the browser
const LANGUAGES = [
  { language: 'English', locale: 'en-US', menu: ['Tickets', 'Companies', 'Contacts', 'Ticket Types'], nothing: 'Nothing in HotService is available to you yet' },
  { language: 'Chinese', locale: 'zh-CN', menu: ['工单', '客户公司', '联系人', '工单类型'], nothing: 'HotService 中暂时没有你可以使用的内容' },
];
for (const { language, locale, menu, nothing } of LANGUAGES) {
  for (const [screen, use] of [['a computer', {}], ['a phone', iPhone]] as const) {
    test.describe(`in ${language} on ${screen}`, () => {
      test.use({ ...use, locale });

      test('an agent signs in and has the menu', async ({ page }) => {
        await openAs(page, app, agent);
        for (const entry of menu) await expect(page.getByRole('link', { name: entry, exact: true })).toBeVisible();
      });

      test('somebody without a position signs in and has no menu', async ({ page }) => {
        await openAs(page, app, nobody);
        await expect(page.getByText(nothing)).toBeVisible();
        for (const entry of menu) await expect(page.getByRole('link', { name: entry, exact: true })).toBeHidden();
      });
    });
  }
}
