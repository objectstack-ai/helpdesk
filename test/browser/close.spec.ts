import { devices, expect, test, type Locator, type Page } from '@playwright/test';
import { startApp, type RunningApp, type User } from '../kit/app';
import { openAs } from './sign-in';

let app: RunningApp;
let agent: User;
let lead: User;
let contact: string;
let another: string;
test.beforeAll(async () => {
  test.setTimeout(180_000);
  app = await startApp('objectstack.config.ts');
  [agent] = await app.users(1, 'svc_agent');
  [lead] = await app.users(1, 'svc_team_lead');
  contact = (await agent.create('svc_contact', { name: 'Clara Whitmore', phone: '+12025550112' })).id;
  another = (await agent.create('svc_contact', { name: 'Omar Reyes', phone: '+12025550199' })).id;
});
test.afterAll(() => app?.stop());

const { defaultBrowserType: _, ...iPhone } = devices['iPhone 13'];
const ENGLISH = {
  locale: 'en-US', more: /^More/, close: 'Close', reason: 'Reason for Closing', send: 'Close the Ticket', solved: 'Solved', duplicate: 'Duplicate', invalid: 'Invalid',
  duplicateOf: 'Duplicate Of', onlyLead: 'Only a team lead can close a ticket as solved.', needsTicket: /^With the reason Duplicate, choose the ticket/, openAgain: 'Open Again',
  followUp: 'Create a Follow-Up Ticket', create: 'Create the Ticket', subject: 'Subject', question: 'Question', locked: 'Locked', answer: 'Log an Answer', firstSolved: 'First Solved At', count: 'Opened Again', edit: 'Edit', duplicates: /^Duplicates/, followUps: /^Follow-Up Tickets/, open: 'Open', none: 'No related records found', add: /^(New|Add)\b(?! (a Note|calculation))/, created: 'Created At', browse: 'Browse all records', columns: ['Contact', 'Created At', 'Ticket', 'Status'], next: 'Next', run: 'Run', done: 'Done',
};
const CHINESE = {
  locale: 'zh-CN', more: /^更多/, close: '关闭', reason: '关闭原因', send: '关闭工单', solved: '已解决', duplicate: '重复', invalid: '无效',
  duplicateOf: '重复于', onlyLead: '只有组长能以“已解决”关闭工单。', needsTicket: /^原因为“重复”时，请选择/, openAgain: '重新打开',
  followUp: '新建后续工单', create: '新建工单', subject: '标题', question: '问题', locked: '已锁定', answer: '登记答复', firstSolved: '首次解决时间', count: '重新打开次数', edit: '编辑', duplicates: /^重复工单/, followUps: /^后续工单/, open: '待处理', none: '暂无相关记录', add: /^(新建|添加)(?!备注|统计)/, created: '创建时间', browse: '浏览全部记录', columns: ['联系人', '创建时间', '工单', '状态'], next: '下一步', run: '执行', done: '完成',
};
const WALKS = [
  { ...ENGLISH, screen: 'a computer', use: {} },
  { ...CHINESE, screen: 'a computer', use: {} },
  { ...ENGLISH, screen: 'a phone', use: iPhone },
  { ...CHINESE, screen: 'a phone', use: iPhone },
];
const logged = async (subject: string, of = contact) => (await agent.create('svc_ticket', { subject, description: 'There is no sound.', contact: of })).id;
const ticket = async (id: string) => (await agent.call('GET', `/data/svc_ticket/${id}`)).data.record;
/** How far a text reaches beyond what a person sees without scrolling sideways: beyond the screen, or a box around it that cuts it off. */
const outOfSight = (text: Locator) =>
  text.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const { left, right, width } = range.getBoundingClientRect();
    let [from, to] = [0, window.innerWidth];
    for (let box = element.parentElement; box; box = box.parentElement) {
      if (getComputedStyle(box).overflowX === 'visible') continue;
      const edge = box.getBoundingClientRect();
      [from, to] = [Math.max(from, edge.left), Math.min(to, edge.right)];
    }
    return width ? Math.max(0, Math.ceil(from - left), Math.ceil(right - to)) : Infinity;
  });

for (const { screen, use, locale, ...words } of WALKS) {
  test.describe(`in ${locale} on ${screen}`, () => {
    test.use({ ...use, locale });
    /** Opens the three dots of the ticket. Each line of a list on its page has some too. */
    const openMenu = (page: Page) => page.getByRole('main').getByRole('button', { name: words.more }).and(page.locator(':not([data-testid=row-action-trigger])')).last().click();
    const item = (page: Page, name: string) => page.getByRole('menuitem', { name, exact: true });
    const choose = async (page: Page, title: string, reason: string) => {
      await page.getByRole('dialog', { name: title }).getByRole('combobox', { name: words.reason }).click();
      await page.getByRole('option', { name: reason, exact: true }).click();
    };

    test('an agent closes a ticket as a duplicate and goes on with a follow-up ticket', async ({ page }) => {
      const [first, id] = [await logged(`First ${locale} ${screen}`), await logged(`Again ${locale} ${screen}`)];
      const repeats = await logged(`Repeats ${locale} ${screen}`);
      expect(await agent.action('svc_ticket', 'svc_close', { close_reason: 'duplicate', duplicate_of: first }, repeats)).toMatchObject({ ok: true });
      await openAs(page, app, agent, `svc_ticket/record/${id}`);
      await openMenu(page);
      await item(page, words.close).click();
      const dialog = page.getByRole('dialog', { name: words.close });
      await choose(page, words.close, words.solved);
      await dialog.getByRole('button', { name: words.send }).click();
      await expect(dialog.getByText(words.onlyLead)).toBeVisible(); // what was entered stays, and the person chooses another reason
      await choose(page, words.close, words.duplicate);
      await dialog.getByRole('button', { name: words.send }).click();
      await expect(dialog.getByText(words.needsTicket)).toBeVisible();
      await dialog.getByRole('button', { name: words.duplicateOf, exact: true }).click();
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill(`${locale} ${screen}`);
      await expect(page.getByRole('option', { name: `First ${locale} ${screen}` })).toBeVisible();
      await expect(page.getByRole('option', { name: `Again ${locale} ${screen}` })).toHaveCount(0); // itself is not offered
      await expect(page.getByRole('option', { name: `Repeats ${locale} ${screen}` })).toHaveCount(0); // nor is one that is closed as a duplicate
      await page.getByRole('option', { name: `First ${locale} ${screen}` }).click();
      await dialog.getByRole('button', { name: words.send }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByText(words.locked).first()).toBeVisible();
      expect(await ticket(id)).toMatchObject({ status: 'closed', close_reason: 'duplicate', duplicate_of: first });
      await expect(page.getByRole('button', { name: words.answer })).toHaveCount(0);

      await openMenu(page);
      await expect(item(page, words.followUp)).toBeVisible();
      for (const name of [words.openAgain, words.close]) await expect(item(page, name)).toHaveCount(0);
      await item(page, words.followUp).click();
      const next = page.getByRole('dialog', { name: words.followUp });
      await next.getByRole('textbox', { name: words.subject }).fill(`Next ${locale} ${screen}`);
      await next.getByRole('textbox', { name: words.question }).fill('The sound is gone again.');
      await next.getByRole('button', { name: words.create }).click();
      await expect(page.getByRole('heading', { name: new RegExp(`^\\d{6} Next ${locale} ${screen}`) })).toBeVisible();
      const [made] = (await agent.call('GET', `/data/svc_ticket?previous_ticket=${id}`)).data.records;
      expect(page.url()).toContain(made.id);
      expect(made).toMatchObject({ contact, status: 'open', owner_id: (await ticket(id)).owner_id });
    });

    test('an agent finds on a closed ticket whom to call back, and the tickets that followed it', async ({ page }) => {
      const [first, same, other] = [await logged(`Cause ${locale} ${screen}`), await logged(`Same ${locale} ${screen}`), await logged(`Other ${locale} ${screen}`, another)];
      for (const id of [same, other]) expect(await agent.action('svc_ticket', 'svc_close', { close_reason: 'duplicate', duplicate_of: first }, id)).toMatchObject({ ok: true });
      expect(await agent.action('svc_ticket', 'svc_close', { close_reason: 'invalid' }, first)).toMatchObject({ ok: true });
      expect(await agent.action('svc_ticket', 'svc_create_follow_up', { subject: `After ${locale} ${screen}`, description: 'Again.' }, first)).toMatchObject({ ok: true });
      const tabs = page.locator('[data-record-tab-row]');
      /** A tab that does not fit stands under *More* at the end of the others. */
      const openTab = async (name: RegExp) => {
        const tab = tabs.getByRole('tab', { name });
        const more = tabs.getByRole('button', { name: /\d/ }); // "4 more tabs"
        await expect(tab.or(more).first()).toBeVisible();
        if (await tab.isVisible()) return tab.click();
        await more.click();
        await page.getByRole('menuitem', { name }).click();
      };
      const panel = page.getByRole('tabpanel').filter({ visible: true }).last();

      await openAs(page, app, agent, `svc_ticket/record/${first}`);
      await expect(page.getByText(words.locked).first()).toBeVisible();
      await openTab(words.duplicates);
      await expect(tabs.getByRole('tab', { name: words.duplicates })).toContainText('2');
      for (const text of ['Clara Whitmore', '+12025550112', 'Omar Reyes', '+12025550199']) {
        await expect(panel.getByText(text).first()).toBeVisible();
        await expect.poll(() => outOfSight(panel.getByText(text).first()), text).toBe(0);
      }
      await expect(panel.getByRole('button', { name: words.add })).toHaveCount(0); // only the buttons of a ticket bring one in here
      await openTab(words.followUps);
      await expect(tabs.getByRole('tab', { name: words.followUps })).toContainText('1');
      for (const text of [`After ${locale} ${screen}`, words.open]) await expect(panel.getByText(text).first()).toBeVisible();
      await expect(panel.getByRole('button', { name: words.add })).toHaveCount(0);

      await page.goto(`${app.origin}/_console/apps/app.objectstack.hotservice/svc_ticket/record/${same}`);
      for (const name of [words.duplicates, words.followUps]) {
        await openTab(name);
        await expect(panel.getByText(words.none)).toBeVisible();
      }
    });

    test('an agent tells by contact and time which ticket is repeated', async ({ page }) => {
      const subject = `Twice ${locale} ${screen}, and it goes on for a while because the customer told the whole story in the first line`;
      const [id] = [await logged(subject), await logged(subject), await logged(subject, another)];
      await openAs(page, app, agent, `svc_ticket/record/${id}`);
      await openMenu(page);
      await item(page, words.close).click();
      await page.getByRole('dialog', { name: words.close }).getByRole('button', { name: words.duplicateOf, exact: true }).click();
      await page.getByRole('button', { name: words.browse }).click();
      const table = page.getByRole('dialog', { name: words.duplicateOf });
      await expect(table.getByRole('columnheader')).toHaveText(words.columns);
      await table.getByPlaceholder(/^(Search|搜索)/).fill(subject);
      const rows = table.getByRole('row').filter({ hasText: subject });
      await expect(rows).toHaveCount(2);
      const row = rows.filter({ hasText: 'Omar Reyes' });
      const time = row.getByRole('cell').nth(words.columns.indexOf(words.created)).getByText(/\d:\d\d/).first();
      for (const text of [row.getByText('Omar Reyes').first(), time]) expect(await outOfSight(text)).toBe(0); // both, however long the subject is
      expect((await row.innerText()).match(/\d{6}/g)).toHaveLength(1); // the number stands there once
      await row.click();
      await expect(table).toBeHidden();
      await expect(page.getByRole('dialog', { name: words.close }).getByRole('button', { name: new RegExp(subject) })).toBeVisible();
    });

    test('a lead closes a ticket as solved and opens it again, and its page counts that', async ({ page }) => {
      const id = await logged(`Opened ${locale} ${screen}`);
      expect(await agent.action('svc_ticket', 'svc_mark_solved', {}, id)).toMatchObject({ ok: true });
      const { solved_at } = await ticket(id);
      expect(await agent.action('svc_ticket', 'svc_log_message', { body: 'It is still silent.', channel: 'chat' }, id)).toMatchObject({ ok: true });
      await openAs(page, app, lead, `svc_ticket/record/${id}`);
      await openMenu(page);
      await item(page, words.close).click();
      await choose(page, words.close, words.solved);
      await page.getByRole('dialog', { name: words.close }).getByRole('button', { name: words.send }).click();
      await expect(page.getByText(words.locked).first()).toBeVisible();
      const closed = await ticket(id);
      expect(closed).toMatchObject({ status: 'closed', close_reason: 'solved', solved_at: closed.closed_at });

      await openMenu(page);
      await item(page, words.openAgain).click();
      await expect(page.getByText(words.locked)).toHaveCount(0);
      await page.keyboard.press('Escape'); // the menu stays open after a button without a dialog
      await expect(page.getByRole('button', { name: words.answer })).toBeVisible();
      expect(await ticket(id)).toMatchObject({ status: 'open', close_reason: null, solved_at: null, closed_at: null, reopened_count: 2, first_solved_at: solved_at });
      await expect(page.getByText(words.firstSolved, { exact: true })).toBeVisible();
      await expect(page.getByText(words.count, { exact: true }).locator('xpath=ancestor::*[contains(., "2")][1]')).toHaveText(`${words.count}2`);
      if (screen === 'a computer') {
        await page.getByRole('button', { name: words.edit, exact: true }).click();
        const form = page.getByRole('dialog');
        await expect(form.getByRole('textbox', { name: words.subject })).toBeVisible();
        for (const name of [words.firstSolved, words.count]) await expect(form.getByLabel(name)).toHaveCount(0); // nobody enters them
      }

    });

    // A phone has no boxes to tick in a list.
    if (screen === 'a computer') {
      test('an agent closes several in the list, not as solved and not as duplicates', async ({ page }) => {
        const ids = [await logged(`Spam ${locale} one`), await logged(`Spam ${locale} two`)];
        await openAs(page, app, agent, 'svc_ticket/view/svc_ticket.unsolved');
        const rows = page.getByRole('row', { name: `Spam ${locale}` });
        const close = async (reason: string) => {
          await page.getByRole('button', { name: words.close, exact: true }).click();
          const dialog = page.getByRole('dialog', { name: words.close });
          await dialog.getByRole('combobox').click();
          await expect(page.getByRole('option')).toHaveText([words.solved, words.invalid]);
          await page.getByRole('option', { name: reason, exact: true }).click();
          await dialog.getByRole('button', { name: words.next }).click();
          await dialog.getByRole('button', { name: words.run, exact: true }).click();
          return dialog;
        };
        for (const place of [0, 1]) await rows.nth(place).getByRole('checkbox').click();
        const refused = await close(words.solved);
        await expect(refused.getByText(words.onlyLead)).toHaveCount(2); // one line for each ticket
        await refused.getByRole('button', { name: words.done }).click();
        for (const id of ids) expect((await ticket(id)).status).toBe('open');

        await expect(refused).toBeHidden();
        for (const place of [0, 1]) await rows.nth(place).getByRole('checkbox').check();
        await (await close(words.invalid)).getByRole('button', { name: words.done }).click();
        await expect(rows).toHaveCount(0); // the list holds what is not solved
        for (const id of ids) expect(await ticket(id)).toMatchObject({ status: 'closed', close_reason: 'invalid' });
      });
    }
  });
}
