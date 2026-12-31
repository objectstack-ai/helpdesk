import { devices, expect, test } from '@playwright/test';
import { startApp, type RunningApp } from '../kit/app';
import { openAs } from './sign-in';

let app: RunningApp;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  app = await startApp('objectstack.config.ts');
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13']; // a describe block cannot change the browser
const LANGUAGES = [
  { language: 'English', locale: 'en-US', heading: 'Support Workspace', text: 'There is nothing to work on yet.' },
  { language: 'Chinese', locale: 'zh-CN', heading: '客服工作台', text: '这里还没有内容。' },
];
for (const { language, locale, heading, text } of LANGUAGES) {
  // The app itself opens its first page on a computer and its menu on a phone.
  for (const [screen, use, path] of [['a computer', {}, ''], ['a phone', iPhone, 'page/support_home']] as const) {
    test.describe(`in ${language} on ${screen}`, () => {
      test.use({ ...use, locale });

      test('somebody signs in and the workspace opens', async ({ page }) => {
        await openAs(page, app, app.owner, path);
        await expect(page.getByRole('heading', { name: heading })).toBeVisible();
        await expect(page.getByText(text)).toBeVisible();
      });
    });
  }
}
