import { expect, test } from '@playwright/test';
import { expectOk, PASSWORD, startApp, User, type RunningApp } from '../kit/app';
import { openAs } from './sign-in';

// The page *First Steps* of the manual, as the administrator of a new install follows it. The words of `read` stand on that page in bold: change both together.
const ENGLISH = {
  locale: 'en-US', help: 'Help & Documentation', docs: "This app's docs", page: 'First Steps', timeZone: 'America/Chicago', city: /Chicago/, save: 'Save changes',
  notWalked: ['Choose people', 'Add', 'Permission Set', 'Installed Apps', 'Details', 'Purge sample data', 'Default language', 'Add sample data', 'Re-seed sample data'],
  app: 'Customer Service', setup: 'Setup', company: 'Company Settings', region: 'Language & Region', zone: 'Default timezone', assign: 'Assign', lead: 'Team Lead', toMe: 'Assign to me', done: 'Done',
  users: 'Users', newUser: 'Create User', mail: /^Email/, password: /^Password/, position: 'Position', agent: 'Agent', confirm: 'Confirm', claim: 'Claim', settings: 'Settings', types: 'Ticket Types', newType: 'New Ticket Type', typeName: 'Name', tickets: 'Tickets', newTicket: 'New Ticket', ticketForm: 'Create Ticket',
  contact: 'Contact', createNew: /^Create new/, newContact: 'Create Contact', phone: 'Telephone', create: /^Create(?! more)/, subject: 'Subject', question: 'Question', answer: 'Log an Answer', text: 'Text',
  sendAnswer: 'Log the Answer', waiting: 'Waiting for Customer', solve: 'Mark as Solved', more: /^More/, close: 'Close', reason: 'Reason for Closing', solved: 'Solved', sendClose: 'Close the Ticket',
  locked: 'Locked', closed: 'Closed', mine: 'Mine',
};
const CHINESE: typeof ENGLISH = {
  locale: 'zh-CN', help: '帮助与文档', docs: '本应用文档', page: '上手步骤', timeZone: 'Asia/Shanghai', city: /上海/, save: '保存更改',
  notWalked: ['选择人员', '添加', '权限集', '已安装应用', '详情', '清除示例数据', '默认语言', '添加示例数据', '重新加载示例数据'],
  app: '客服中心', setup: '系统设置', company: '公司设置', region: '语言与区域', zone: '默认时区', assign: '去指派', lead: '组长', toMe: '指派给我', done: '完成',
  users: '用户', newUser: '创建用户', mail: /^邮箱/, password: /^密码/, position: '岗位', agent: '客服', confirm: '确认', claim: '认领', settings: '设置', types: '工单类型', newType: '新建工单类型', typeName: '名称', tickets: '工单', newTicket: '新建工单', ticketForm: '新建工单',
  contact: '联系人', createNew: /^新建/, newContact: '新建联系人', phone: '电话', create: /^创建/, subject: '标题', question: '问题', answer: '登记答复', text: '内容',
  sendAnswer: '登记答复', waiting: '等客户回复', solve: '标记为已解决', more: /^更多/, close: '关闭', reason: '关闭原因', solved: '已解决', sendClose: '关闭工单',
  locked: '已锁定', closed: '已关闭', mine: '我的',
};

for (const { locale, samples, ...words } of [
  { ...ENGLISH, samples: true },
  { ...CHINESE, samples: false },
]) {
  test.describe(`in ${locale}, ${samples ? 'with' : 'without'} the sample data`, () => {
    test.use({ locale });
    let app: RunningApp;
    test.beforeAll(async () => {
      test.setTimeout(180_000);
      app = await startApp('objectstack.config.ts', { installed: true });
      await app.install();
      if (!samples) expectOk(await app.owner.call('POST', '/marketplace/install-local/app.objectstack.hotservice/purge-sample-data', {}), 'remove');
    });
    test.afterAll(() => app?.stop());

    test('the administrator gets from the new app to the first closed ticket, and to a colleague who can claim one', async ({ page, browser }) => {
      test.setTimeout(120_000);
      const button = (name: string | RegExp) => page.getByRole('button', { name, exact: true });
      const fromMenu = async (name: string) => {
        await page.getByRole('button', { name: words.app }).first().click();
        await page.getByRole('menuitem', { name }).first().click();
      };
      await openAs(page, app, app.owner);

      await button(words.help).click();
      await page.getByText(words.docs).click();
      await page.getByRole('link', { name: words.page, exact: true }).first().click();
      await expect(page.getByRole('heading', { name: words.page, exact: true })).toBeVisible();
      const bold = await page.getByRole('main').locator('strong').allInnerTexts();
      const read = [words.setup, words.company, words.region, words.zone, words.save, words.assign, words.lead, words.toMe, words.done, words.users, words.newUser, words.position, words.agent,
        words.settings,
        words.types, words.tickets, words.newTicket, words.contact, words.answer, words.solve, words.close, words.solved, words.closed, ...words.notWalked];
      expect(read.filter((word) => !bold.includes(word))).toEqual([]);

      // 1. Set the Time Zone
      await fromMenu(words.setup);
      await button(words.company).click();
      await page.getByRole('link', { name: words.region, exact: true }).click();
      await page.getByLabel(words.zone).fill(words.timeZone);
      await button(words.save).click();
      await expect(button(words.save)).toBeHidden();
      await page.reload();
      await expect(page.getByLabel(words.zone)).toHaveValue(words.city);

      // 2. Give Positions
      await openAt('svc_ticket');
      await button(words.assign).click();
      const positions = page.getByRole('dialog');
      await positions.getByRole('button', { name: new RegExp(`^${words.toMe}.*${words.lead}$`) }).click();
      await expect(positions.getByRole('button', { name: new RegExp(`^${words.toMe}`) })).toHaveCount(1); // the other position
      const reloaded = page.waitForEvent('load');
      await positions.getByRole('button', { name: words.done, exact: true }).click();
      await reloaded;

      await fromMenu(words.setup);
      await page.getByRole('link', { name: words.users, exact: true }).click();
      await button(words.newUser).first().click();
      const account = page.getByRole('dialog', { name: words.newUser });
      const colleague = new User(app.origin, 'colleague@example.com', PASSWORD);
      await account.getByLabel(words.mail).fill(colleague.email);
      await account.getByLabel(words.password).first().fill(colleague.password);
      await account.getByRole('checkbox').or(account.getByRole('switch')).click(); // else the first sign-in asks for another password
      await account.getByRole('combobox', { name: words.position, exact: true }).click();
      await page.getByRole('option', { name: words.agent }).click();
      await account.getByRole('button', { name: words.confirm, exact: true }).click();
      await expect(page.getByRole('dialog').getByText(colleague.email)).toBeVisible();

      // 3. Add Ticket Types
      await openAt('svc_ticket');
      await page.getByRole('link', { name: words.types, exact: true }).click();
      await button(words.newType).first().click();
      const type = page.getByRole('dialog', { name: words.newType.replace('New', 'Create') });
      await type.getByLabel(words.typeName).first().fill('Delivery');
      await type.getByRole('button', { name: words.create }).click();
      await expect(type).toBeHidden();

      // 4. Log the First Ticket
      await page.getByRole('link', { name: words.tickets, exact: true }).click();
      await button(words.newTicket).first().click();
      const form = page.getByRole('dialog', { name: words.ticketForm });
      await form.getByRole('button', { name: words.contact, exact: true }).click();
      await page.getByPlaceholder(/^(Search|搜索)/).last().fill('Lena Hart');
      await page.getByRole('button', { name: words.createNew }).last().click();
      const contact = page.getByRole('dialog', { name: words.newContact });
      await contact.getByLabel(words.phone).fill('+12025550163');
      await contact.getByRole('button', { name: words.create }).click();
      await expect(contact).toBeHidden();
      await form.getByLabel(words.subject).fill('No sound');
      await form.getByRole('textbox', { name: words.question }).fill('There is no sound.');
      await form.getByRole('button', { name: words.create }).click();
      await expect(page.getByRole('heading', { name: /^\d{6} No sound/ })).toBeVisible();

      await button(words.answer).click();
      const answer = page.getByRole('dialog', { name: words.answer });
      await answer.getByRole('textbox', { name: words.text }).fill('Please try another socket.');
      await answer.getByRole('button', { name: words.sendAnswer, exact: true }).click();
      await expect(page.getByRole('main').getByText(words.waiting).first()).toBeVisible();
      await button(words.solve).click();
      await expect(button(words.solve)).toBeHidden();
      await page.getByRole('main').getByRole('button', { name: words.more }).and(page.locator(':not([data-testid=row-action-trigger])')).last().click();
      await page.getByRole('menuitem', { name: words.close, exact: true }).click();
      const close = page.getByRole('dialog', { name: words.close });
      await close.getByRole('combobox', { name: words.reason }).click();
      await page.getByRole('option', { name: words.solved, exact: true }).click();
      await close.getByRole('button', { name: words.sendClose }).click();
      await expect(page.getByText(words.locked).first()).toBeVisible();

      await page.getByRole('link', { name: words.tickets, exact: true }).first().click();
      await button(new RegExp(`^${words.mine}`)).first().click();
      await button(words.closed).last().click();
      await expect(page.getByText('No sound').first()).toBeVisible();

      const { id } = await app.owner.create('svc_ticket', { subject: 'For a colleague', description: 'There is no sound.', contact: (await app.owner.call('GET', '/data/svc_contact?search=Lena')).data.records[0].id });
      expectOk(await app.owner.action('svc_ticket', 'svc_put_back', {}, id), 'put back');
      const theirs = await (await browser.newContext({ locale })).newPage();
      await openAs(theirs, app, colleague, `svc_ticket/record/${id}`);
      await theirs.getByRole('button', { name: words.claim, exact: true }).click();
      await expect.poll(async () => (await app.owner.call('GET', `/data/svc_ticket/${id}`)).data.record.owner_id).toBeTruthy();

      async function openAt(path: string) {
        await page.goto(`${app.origin}/_console/apps/app.objectstack.hotservice/${path}`);
      }
    });
  });
}
