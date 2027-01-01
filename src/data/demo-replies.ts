import { cel } from '@objectstack/spec';
import { defineSeed } from '@objectstack/spec/data';
import { Note, Reply } from '../objects/index.js';
import { CHINESE, COURSE, ENGLISH } from './demo-tickets.js';
import { chinese, english, withoutStaff, withStaff } from './languages.js';

// What was said on the demo tickets, and the notes of the team. The hook that moves a ticket leaves these alone (src/logic/reply.ts), so each exchange has to
// end where COURSE says its ticket stands: an answer comes first at the hour noted there, and test/demo.test.ts looks at both.

/** On which ticket, by its place in COURSE, and how many hours after it was logged. Who has the ticket wrote it. */
type Step = [ticket: number, hours: number, what: 'answer' | 'answer, still ours' | 'message' | 'note'];
const STEPS: Step[] = [
  [0, 1, 'answer'],
  [0, 2, 'message'],
  [1, 2, 'answer, still ours'],
  [1, 5, 'note'],
  [1, 25, 'answer'],
  [2, 4, 'answer'],
  [2, 20, 'message'],
  [2, 29, 'answer'],
  [3, 0, 'note'],
  [4, 1, 'answer'],
  [5, 3, 'answer, still ours'],
  [5, 4, 'note'],
  [5, 49, 'answer'],
  [6, 1, 'answer'],
  [7, 6, 'answer'],
  [7, 27, 'message'],
  [8, 2, 'answer, still ours'],
  [8, 23, 'answer'],
  [9, 1, 'answer'],
  [10, 3, 'answer'],
  [11, 2, 'answer'],
  [11, 20, 'message'],
  [11, 22, 'answer'],
  [12, 5, 'answer'],
  [13, 1, 'answer'],
  [13, 30, 'message'],
  [13, 31, 'answer'],
  [14, 20, 'answer'],
  [15, 2, 'answer, still ours'],
  [15, 3, 'note'],
  [17, 1, 'note'],
  [18, 3, 'answer'],
  [18, 50, 'message'],
  [20, 4, 'note'],
  [21, 1, 'answer, still ours'],
];

/** In the order of STEPS. */
const IN_ENGLISH = [
  'Open Settings, then Users, and press Add. She gets a message with her sign-in. The first three users are in your plan, so it costs nothing extra.',
  'Found it, she is signed in. Thank you!',
  'We see the same on a printer here. We are looking into it and will call you back. Until then, printing from the browser works.',
  'Only label printers with the driver of this year. The size of the sheet is read wrongly since Monday.',
  'The repair is in place since this morning. Please load the page again and print one label. It should fill the whole sheet.',
  'One of the two payments goes back to your card today. It takes three to five working days until you see it.',
  'The bank still shows both of them. Is the money on its way?',
  'Yes, we checked: it left us yesterday. The number of the refund is R-2291, in case your bank asks.',
  'Advertising. The same text came to our own mailbox last week.',
  'Choose Export above the list of orders, and under Group by choose Department. You get one sheet for each.',
  'We are working out how much of the year is left. You will hear from us in two days.',
  'The plan ran for seven of the twelve months. Accounting has to agree to the amount.',
  'You get five months back. The money is on its way, and your data stays readable until the end of the year.',
  'The sign-in works again since 8:40. A certificate had run out. Please tell your drivers that the papers can be printed.',
  'Every scanner that types like a keyboard works. Please test one before you buy three: we can lend you ours for a day.',
  'We tried yours at the counter and it works. We will order that one.',
  'That is a difference in rounding, and it is ours. We are repairing it.',
  'List and invoice now round the same way. Order 20417 shows 418.20 in both. Please send the invoice again.',
  'Yes: open the customer, and choose French as the language of their papers. Your own screen stays in English.',
  'We can take two back, because nobody has used them. Please tell us whether you want the money or a credit for next month.',
  'Which phone do you use, and did you update it lately? One photo by mail would help us.',
  'A new one, since two weeks. The photo is on its way to you.',
  'Thank you. Please switch off "High efficiency" in the camera for now, and tell us whether new photos come out right.',
  'We can move it to the 15th from next month on. There is one shorter bill in between. Is that all right for you?',
  'The return was booked as a delivery. Please open it and send us the number at the top.',
  'It is return 5512.',
  'We turned it around: the warehouse shows plus eight now. Please compare it with your shelf before we close this.',
  'There is one: half the price for two years. Please send us a picture of your student card.',
  'You are right, the second line is missing since the last update. We are repairing it. Until then, write the gate number into the remarks: they are printed.',
  'Two other companies called about this. It is in the template of the paper, not in the addresses.',
  'The same as the open ticket about the second address line. A colleague there has the answer already.',
  'Please look under Settings, Messages: is the order confirmation switched on twice there?',
  'It is there only once. And yesterday a fourth customer told us the same.',
  'Accounting found the first refund: it came back, because the card had been replaced. Ask for the new one.',
  'We can see it here too. The report looks for orders in a week that has not begun. We will write as soon as it is repaired.',
];

const IN_CHINESE = [
  '打开“设置”里的“用户”，点“添加”，她会收到登录信息。套餐里包含三个用户，不另外收费。',
  '找到了，她已经登录了，谢谢！',
  '我们这里的打印机也一样。正在查，查到后给您回电话。在这之前可以先从浏览器打印。',
  '只有装了今年新驱动的面单打印机才这样。从周一起，纸张大小读错了。',
  '今天早上已经修好。请重新打开页面，先打一张面单，应该能打满整张纸。',
  '其中一笔今天退回您的银行卡，三到五个工作日到账。',
  '银行里目前还是两笔，是还在路上吗？',
  '是的，我们查过，昨天已经退出。银行如果问起，退款编号是 R-2291。',
  '广告。同样的内容上周也发到了我们自己的邮箱。',
  '在订单列表上方点“导出”，分组选“部门”，每个部门会有单独一张表。',
  '我们在算这一年还剩多少，两天内给您答复。',
  '十二个月用了七个月。金额要财务同意。',
  '退您五个月的费用，款已经在路上。您的数据到年底前都可以查看。',
  '8:40 起可以正常登录了，原因是一个证书过期。请告诉司机，单据可以打印了。',
  '只要是像键盘一样输入的扫码枪都可以用。买三把之前请先试一把，我们可以借您一天。',
  '在柜台试过你们那把，能用，我们就买这一款。',
  '这是四舍五入的差别，是我们的问题，正在修。',
  '列表和发票现在算法一致了，订单 20417 两边都是 418.20。请重新发一次发票。',
  '可以。打开这个客户，把单据语言选为法文。您自己的界面不会变。',
  '这两个没有人用过，可以退。请告诉我们，您要退款，还是抵下个月的费用？',
  '您用的是什么手机？最近更新过吗？请用邮件发一张照片给我们看看。',
  '两周前换的新手机。照片已经发给你们了。',
  '收到了，谢谢。请先在相机里关掉“高效率”格式，再告诉我们新拍的照片是否正常。',
  '可以从下个月起改到 15 号，中间会有一张较短的账单。这样可以吗？',
  '这张退货单被录成了发货。请打开它，把最上面的单号告诉我们。',
  '退货单号是 5512。',
  '已经改过来，仓库现在显示加八。请先和货架核对一下，没问题我们再结束。',
  '有的，两年内半价。请发一张学生证的照片给我们。',
  '您说得对，上次更新以后第二行就没有了，我们正在修。在这之前请把门号写在备注里，备注会打印出来。',
  '还有两家公司也来电说过。问题在单据模板，不在地址。',
  '和那张还没解决的地址第二行工单是同一件事，对方的同事已经得到答复。',
  '请看一下“设置”里的“消息”：订单确认是不是开了两次？',
  '那里只有一条。昨天又有第四个客户说收到两遍。',
  '财务找到了第一笔退款：因为换了银行卡，钱退回来了。请问一下新卡号。',
  '我们这里也看到了，报表查的是还没开始的那一周。修好以后马上告诉您。',
];

const inWords = (said: string[], tickets: [subject: string, ...rest: unknown[]][], notes: boolean) =>
  STEPS.flatMap(([place, hours, what], n) => {
    if ((what === 'note') !== notes) return [];
    const { hours: [since], owner, source = 'telephone' } = COURSE[place];
    const at = cel`now() - duration("${since - hours}h")`;
    const row = { ticket: tickets[place][0], body: said[n], created_by: owner, created_at: at };
    if (notes) return [row];
    const channel = source === 'web_form' ? 'telephone' : source;
    return [{ ...row, direction: what === 'message' ? 'customer' : 'team', channel, happened_at: at, still_ours: what === 'answer, still ours' }];
  });

const ofNobody = (rows: ReturnType<typeof inWords>) => rows.map(({ created_by: _, ...row }) => row);

/** In any order: the platform loads the tickets first. */
export const demoReplies = [
  { language: english, said: IN_ENGLISH, tickets: ENGLISH },
  { language: chinese, said: IN_CHINESE, tickets: CHINESE },
].flatMap(({ language, said, tickets }) =>
  [Reply, Note].flatMap((object) => {
    const rows = inWords(said, tickets, object === Note);
    return [
      defineSeed(object, { ...language, ...withStaff, externalId: 'body', records: rows }),
      defineSeed(object, { ...language, ...withoutStaff, externalId: 'body', records: ofNobody(rows) }),
    ];
  }),
);
