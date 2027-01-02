import { devices, expect, test } from '@playwright/test';
import { startApp, type RunningApp, type User } from '../kit/app';
import { openAs } from './sign-in';

let app: RunningApp;
let agent: User;
let lead: User;
let contact: string;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  [lead] = await app.users(1, 'svc_team_lead');
  contact = (await agent.create('svc_contact', { name: 'Clara Whitmore' })).id;
  await lead.create('svc_canned_reply', { name: 'Old headset', body: 'The old text.', active: false });
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13'];
const ENGLISH = {
  locale: 'en-US', entry: 'Ready Answers', add: 'New Ready Answer', title: 'Create Ready Answer', name: /^Name/, text: /^Text/, create: /^Create(?! more)/,
  answer: 'Log an Answer', ready: 'Ready Answer', help: 'It may stay empty with a ready answer.', send: 'Log the Answer', empty: 'Write a text or choose a ready answer.',
};
const CHINESE: typeof ENGLISH = {
  locale: 'zh-CN', entry: '常用答复', add: '新建常用答复', title: '新建常用答复', name: /^名称/, text: /^内容/, create: /^创建/,
  answer: '登记答复', ready: '常用答复', help: '选了常用答复时，这里可以不填。', send: '登记答复', empty: '请填写内容，或选择一条常用答复。',
};
const WALKS = [
  { ...ENGLISH, screen: 'a computer', use: {} },
  { ...CHINESE, screen: 'a computer', use: {} },
  { ...ENGLISH, screen: 'a phone', use: iPhone },
  { ...CHINESE, screen: 'a phone', use: iPhone },
];

for (const { screen, use, locale, ...words } of WALKS) {
  const onPhone = screen === 'a phone';
  test.describe(`in ${locale} on ${screen}`, () => {
    test.use({ ...use, locale });

    test('a lead writes a ready answer, and an agent answers with it', async ({ page, browser }) => {
      const name = `Headset ${locale} ${screen}`;
      const body = `Please switch it off and on.\nWalked in ${locale} on ${screen}.`;
      await openAs(page, app, lead, onPhone ? 'svc_canned_reply' : '');
      if (!onPhone) await page.getByRole('link', { name: words.entry, exact: true }).click();
      await page.getByRole('button', { name: onPhone ? /^(New|新建)$/ : words.add }).first().click();
      const form = page.getByRole('dialog', { name: words.title });
      await form.getByLabel(words.name).first().fill(name);
      await form.getByRole('textbox', { name: words.text }).fill(body);
      await form.getByRole('button', { name: words.create }).click();
      await expect(form).toBeHidden();

      const { id } = await agent.create('svc_ticket', { subject: 'No sound', description: 'There is no sound.', contact });
      const theirs = await (await browser.newContext({ ...use, locale })).newPage();
      await openAs(theirs, app, agent, `svc_ticket/record/${id}`);
      await theirs.getByRole('button', { name: words.answer, exact: true }).first().click();
      const dialog = theirs.getByRole('dialog', { name: words.answer });
      await expect(dialog.getByText(words.help)).toBeVisible();

      // Whoever opens it types at once.
      await expect(dialog.getByRole('textbox', { name: words.text })).toBeFocused();
      await theirs.keyboard.type('Typed at once');
      await expect(dialog.getByRole('textbox', { name: words.text })).toHaveValue('Typed at once');
      await dialog.getByRole('textbox', { name: words.text }).fill('');

      // Neither of the two: the dialog stays, and says what is missing.
      await dialog.getByRole('button', { name: words.send, exact: true }).click();
      await expect(dialog.getByText(words.empty)).toBeVisible();

      await dialog.getByRole('button', { name: words.ready, exact: true }).click();
      const search = theirs.getByPlaceholder(/^(Search|搜索)/).last();
      await expect(theirs.getByRole('option', { name })).toBeVisible();
      await expect(theirs.getByText('Old headset')).toHaveCount(0);
      await search.fill('old text');
      await expect(theirs.getByRole('option')).toHaveCount(0);
      await search.fill(`Walked in ${locale} on ${screen}`); // a word of its text, as the manual says
      await theirs.getByRole('option', { name }).click();
      await dialog.getByRole('textbox', { name: words.text }).fill('Call me if it stays silent.');
      await dialog.getByRole('button', { name: words.send, exact: true }).click();
      await expect(dialog).toBeHidden();
      const { records } = (await agent.call('GET', `/data/svc_reply?ticket=${id}`)).data;
      expect(records.map((reply: { body: string }) => reply.body)).toEqual([`${body}\n\nCall me if it stays silent.`]);
    });
  });
}
