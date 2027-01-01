import { cel } from '@objectstack/spec';
import { defineSeed } from '@objectstack/spec/data';
import { Ticket } from '../objects/index.js';
import { chinese, english, withoutStaff, withStaff } from './languages.js';

// Thirty invented tickets, the oldest first. Who asks is a maker of a program for orders and stock. What happened to a ticket is the same in both
// languages, and its words stand below. The owners are the demo staff of objectstack.config.ts, which only `pnpm dev` creates (languages.ts).
// PLATFORM-GAP objectstack-ai/objectstack#47605: the platform gives every seeded row without an owner to its first
// administrator, also one that waits in a queue. Until then the tickets without an owner belong to *Dev Admin* in `pnpm dev`, and *To Claim* starts empty.
type Course = {
  /** The hours since it was logged, then until the first answer, the solution and the closing, as far as they came. */
  hours: [since: number, answered?: number, solved?: number, closed?: number];
  owner?: 'Maya Collins' | 'Ben Archer' | 'Ruth Delaney';
  /** The place of the contact and of the type in the lists of the language. One from the web form has no contact. */
  contact?: 0 | 1 | 2 | 3 | 4;
  type?: 0 | 1 | 2;
  status?: 'waiting' | 'solved' | 'closed';
  priority?: 'low' | 'high' | 'urgent';
  source?: 'chat' | 'mail' | 'visit' | 'web_form';
  close_reason?: 'solved' | 'duplicate' | 'invalid';
  /** The ticket this one repeats, or the closed one before it, by its place in the list. */
  duplicate_of?: number;
  previous_ticket?: number;
};
const FAULT = 0;
const QUESTION = 1;
const REFUND = 2;

export const COURSE: Course[] = [
  { hours: [912, 1, 3, 72], owner: 'Maya Collins', contact: 0, type: QUESTION, status: 'closed', close_reason: 'solved' },
  { hours: [870, 2, 26, 98], owner: 'Ben Archer', contact: 2, type: FAULT, status: 'closed', close_reason: 'solved', priority: 'high' },
  { hours: [820, 4, 30, 101], owner: 'Maya Collins', contact: 3, type: REFUND, status: 'closed', close_reason: 'solved', source: 'chat' },
  { hours: [745, undefined, undefined, 1], owner: 'Ruth Delaney', status: 'closed', close_reason: 'invalid', source: 'web_form' },
  { hours: [640, 1, 5], owner: 'Ben Archer', contact: 1, type: QUESTION, status: 'solved' },
  { hours: [590, 3, 50], owner: 'Maya Collins', contact: 4, type: REFUND, status: 'solved', source: 'mail' },
  { hours: [505, 1, 2], owner: 'Ruth Delaney', contact: 2, type: FAULT, status: 'solved', priority: 'urgent' },
  { hours: [430, 6, 28], owner: 'Ben Archer', contact: 3, type: QUESTION, status: 'solved', source: 'visit' },
  { hours: [340, 2, 24], owner: 'Maya Collins', contact: 0, type: FAULT, status: 'solved', source: 'chat' },
  { hours: [290, 1, 7], owner: 'Ben Archer', contact: 4, type: QUESTION, status: 'solved', priority: 'low' },
  { hours: [220, 3], owner: 'Ben Archer', contact: 1, type: REFUND, status: 'waiting', source: 'mail' },
  { hours: [196, 2], owner: 'Maya Collins', contact: 3, type: FAULT, status: 'waiting', source: 'chat' },
  { hours: [172, 5], owner: 'Maya Collins', contact: 0, type: QUESTION, status: 'waiting' },
  { hours: [149, 1], owner: 'Ruth Delaney', contact: 2, type: FAULT, status: 'waiting', priority: 'high' },
  { hours: [124, 20], owner: 'Ben Archer', contact: 4, type: QUESTION, status: 'waiting', source: 'chat', priority: 'low' },
  { hours: [120, 2], owner: 'Ben Archer', contact: 2, type: FAULT, priority: 'high' },
  { hours: [98], owner: 'Maya Collins', contact: 1, type: QUESTION },
  { hours: [96, undefined, undefined, 2], owner: 'Maya Collins', contact: 2, type: FAULT, status: 'closed', close_reason: 'duplicate', duplicate_of: 15, source: 'mail' },
  { hours: [76, 3], owner: 'Maya Collins', contact: 0, type: FAULT, source: 'chat' },
  { hours: [73], owner: 'Ben Archer', contact: 3, type: REFUND, source: 'visit' },
  { hours: [51], owner: 'Ruth Delaney', contact: 3, type: REFUND, priority: 'high', source: 'mail' },
  { hours: [49, 1], owner: 'Ben Archer', contact: 1, type: FAULT },
  { hours: [30], contact: 0, type: QUESTION, source: 'chat', priority: 'low' },
  { hours: [28], owner: 'Maya Collins', contact: 2, type: QUESTION, previous_ticket: 1 },
  { hours: [26], contact: 3, type: FAULT },
  { hours: [22], source: 'web_form' },
  { hours: [7], owner: 'Ben Archer', contact: 1, type: FAULT, priority: 'urgent' },
  { hours: [5], source: 'web_form' },
  { hours: [3], contact: 2, type: FAULT, priority: 'urgent' },
  { hours: [1], source: 'web_form' },
];

/** The subject and the question, in the order of COURSE. One from the web form also has what its sender typed about themselves. */
type Words = [subject: string, question: string, sender?: [name: string, company: string, contact: string]];

const inWords = (words: Words[], contacts: string[], types: string[]) =>
  COURSE.map(({ hours: [since, ...later], owner, contact, type, duplicate_of, previous_ticket, ...course }, place) => {
    const [subject, description, sender] = words[place];
    const [answered, solved, closed] = later.map((hours) => hours && cel`now() - duration("${since - hours}h")`);
    return {
      subject,
      description,
      contact: contact !== undefined ? contacts[contact] : undefined,
      ticket_type: type !== undefined ? types[type] : undefined,
      submitted_name: sender?.[0],
      submitted_company: sender?.[1],
      submitted_contact: sender?.[2],
      duplicate_of: duplicate_of !== undefined ? words[duplicate_of][0] : undefined,
      previous_ticket: previous_ticket !== undefined ? words[previous_ticket][0] : undefined,
      owner_id: owner,
      created_at: cel`now() - duration("${since}h")`,
      first_replied_at: answered,
      solved_at: solved,
      closed_at: closed,
      ...course,
    };
  });

export const ENGLISH: Words[] = [
  ['How do I add a second user?', 'We have a new colleague in the office. How does she get a sign-in of her own, and does that cost extra?'],
  ['Labels print on half the page', 'Since the update on Monday the shipping labels come out on the lower half of the sheet only. We print about sixty a day.'],
  ['Charged twice for March', 'The card was charged twice on the 3rd. Please send one of the two payments back.'],
  ['Top rankings for your website', 'We bring your website to the first page of every search engine. Reply today for a special price.', ['Growth Team', 'Rank Rocket', 'promo@rank-rocket.example.com']],
  ['Can orders be exported by department?', 'I need the orders of last month as a table, split by department. I only find one file with everything in it.'],
  ['Cancel the yearly plan', 'I closed my shop at the end of the month and do not need the program any more. Is the rest of the year paid back?'],
  ['Nobody can sign in this morning', 'All twelve of us get "service unavailable" after entering the password. Two trucks are waiting for their papers.'],
  ['Which scanner works with the stock count?', 'We want to buy three hand scanners for the shops before the stock count in June. Which ones do you know to work?'],
  ['Totals differ between list and invoice', 'The order list says 418.20 and the invoice 418.19. Our bookkeeper sent it back. It is order 20417.'],
  ['Change the language of the invoices', 'Most of my buyers are in France. Can the invoices be in French while I keep English for myself?'],
  ['Refund for the unused scanner licence', 'We ordered five licences by mistake and use three. Please take two back. The order is from last week.'],
  ['Photos of products turn sideways', 'Pictures taken with the phone look right there, and are turned on their side after uploading. It is every photo.'],
  ['Move the billing date to the 15th', 'Our other bills all come in the middle of the month. Can yours be moved there too?'],
  ['Stock is negative after a return', 'We took back eight pallets on Friday. Since then the warehouse shows minus eight, not plus eight.'],
  ['Is there a discount for students?', 'I study at a design school and sell my own work on the side. Do you have a cheaper plan for that?'],
  ['Delivery notes miss the second address line', 'The note prints the street and leaves out the gate number below it. Two drivers stood at the wrong gate this week.'],
  ['Who changed the price of an article?', 'The price of article 3307 went down by ten percent on Tuesday and nobody here did it. Where can I see who it was?'],
  ['Gate number not on the paper', 'The gate number is not on the delivery note. My colleague already called about it, I think.'],
  ['Mail with the order confirmation arrives twice', 'Three customers told us that they get every confirmation two times. It started last week.'],
  ['Wrong plan booked after the trial', 'We wanted the small plan after the trial month and got the large one. Please change it and pay back the difference.'],
  ['March was still charged twice', 'A month ago you said that one of the two payments comes back. My bank still shows both. Please look into it today.'],
  ['Report of the week stays empty', 'The report that should come on Monday morning is an empty page. The one of the week before was fine.'],
  ['Can we hide articles we no longer sell?', 'The list is full of old articles, and we do not want to delete them because of the old invoices.'],
  ['Labels again: now the barcode is missing', 'The position on the page is right since your repair. But on the small labels there is no barcode any more.'],
  ['Cash drawer does not open', 'In the shop on the corner the cash drawer stays shut after a sale. The printer beside it works.'],
  ['Three colleagues do not get the code', 'Three of us wait for the sign-in code by text message since this morning, and it does not come. The others can work.', ['Jonas Reed', 'Farhill Logistics', '+12025550171']],
  ['Order disappeared after saving', 'I saved an order of 42 lines, and it is not in the list. I do not want to type it again. Can you find it?'],
  ['How long do you keep my data?', 'I am thinking about leaving at the end of the year. How long can I still get my invoices from you after that?', ['Mara Ellison', 'Ellison Ceramics', 'mara.ellison.studio']],
  ['Truck waits, customs papers do not open', 'The customs papers of today open as a white page. The truck should have left at ten.'],
  ['Bought two seats too many', 'I bought two seats too many last week and nobody has used them yet. Can I give them back?', ['Tom Ashby', 'Ashby & Daughters', '+12025550184']],
];

export const CHINESE: Words[] = [
  ['怎么再加一个用户？', '办公室来了新同事，她怎么才能有自己的登录账号？要另外收费吗？'],
  ['面单只打在半张纸上', '周一更新以后，快递面单只打在纸的下半部分。我们每天要打六十张左右。'],
  ['三月份扣了两次款', '3 号那天银行卡被扣了两次，请把其中一笔退回来。'],
  ['帮您的网站排到第一页', '我们能让您的网站在所有搜索引擎排到第一页，今天回复有优惠。', ['推广小组', '火箭排名', 'promo@rank-rocket.example.com']],
  ['订单能按部门导出吗？', '我要上个月的订单，做成表格，按部门分开。现在只找到一个把全部订单放在一起的文件。'],
  ['取消年度套餐', '我的店月底关了，不再需要这个软件。剩下几个月的钱能退吗？'],
  ['今天早上所有人都登录不了', '我们十二个人输完密码都提示“服务不可用”，两辆货车在等单据。'],
  ['盘点用哪种扫码枪？', '六月盘点之前，想给门店买三把扫码枪。你们确认过哪些型号可以用？'],
  ['列表和发票的金额差一分钱', '订单列表上是 418.20，发票上是 418.19，被会计退回来了。订单号 20417。'],
  ['发票能换一种语言吗？', '我的买家大多在法国。发票能不能用法文，我自己的界面还是中文？'],
  ['多买的扫码授权想退掉', '我们误订了五个授权，实际只用三个，请退两个。是上周下的单。'],
  ['商品照片上传后是横的', '手机拍的照片在手机上是正的，上传以后都倒向一边，每张都这样。'],
  ['扣费日期改到 15 号', '我们其他账单都在月中，你们的扣费日期也能改到月中吗？'],
  ['退货以后库存变成负数', '周五收回八个托盘，之后仓库显示负八，而不是加八。'],
  ['学生有优惠吗？', '我在设计学院读书，课余卖自己的作品。有没有便宜一点的套餐？'],
  ['送货单少了地址的第二行', '送货单只打出街道，没有打下面那行的门号。这周有两位司机找错了门。'],
  ['商品的价格是谁改的？', '3307 号商品周二降了百分之十，我们这边没有人改过。在哪里能看到是谁改的？'],
  ['单子上没有门号', '送货单上没有门号。这件事我同事好像已经打过电话了。'],
  ['订单确认邮件发了两遍', '有三个客户说，每封确认邮件都收到两次，是上周开始的。'],
  ['试用结束后开错了套餐', '试用一个月后我们要的是小套餐，结果开成了大套餐。请改过来，并退还差价。'],
  ['三月份的重复扣款还没退', '一个月前你们说会退回其中一笔，银行里现在还是两笔。请今天查一下。'],
  ['每周报表是空白的', '应该周一早上发来的报表是一张白页，再上一周的是好的。'],
  ['不再卖的商品能隐藏吗？', '列表里全是旧商品，因为以前的发票还要用，我们不想删掉。'],
  ['面单又有问题：条码没了', '你们修好以后，位置是对的。但是小面单上的条码不见了。'],
  ['钱箱打不开', '街角那家店，收款以后钱箱不弹开，旁边的打印机是好的。'],
  ['三个同事收不到验证码', '从今天早上开始，我们有三个人一直收不到登录短信验证码，其他人可以正常工作。', ['何俊', '远山物流', '+12025550171']],
  ['保存后订单不见了', '我保存了一张 42 行的订单，列表里却没有。不想再录一遍，能帮我找回来吗？'],
  ['我的数据会保留多久？', '我考虑年底不再续费。之后还有多长时间可以从你们这里取发票？', ['苏曼', '苏曼陶艺', 'suman-studio']],
  ['货车在等，报关单打不开', '今天的报关单打开是一张白页，货车十点就该出发了。'],
  ['多买了两个席位', '上周多买了两个席位，还没有人用过，可以退吗？', ['唐安', '唐记食品', '+12025550184']],
];

const ENGLISH_ROWS = inWords(ENGLISH, ['Clara Whitmore', 'Owen Tate', 'Priya Raman', 'Hugo Lindqvist', 'Nora Bellamy'], ['Fault', 'Question', 'Refund']);
const CHINESE_ROWS = inWords(CHINESE, ['陈雨', '王磊', '周明', '林晓', '赵宁'], ['故障', '咨询', '退款']);
const ofNobody = (rows: typeof ENGLISH_ROWS) => rows.map(({ owner_id: _, ...row }) => row);

export const demoTickets = [
  defineSeed(Ticket, { ...english, ...withStaff, externalId: 'subject', records: ENGLISH_ROWS }),
  defineSeed(Ticket, { ...english, ...withoutStaff, externalId: 'subject', records: ofNobody(ENGLISH_ROWS) }),
  defineSeed(Ticket, { ...chinese, ...withStaff, externalId: 'subject', records: CHINESE_ROWS }),
  defineSeed(Ticket, { ...chinese, ...withoutStaff, externalId: 'subject', records: ofNobody(CHINESE_ROWS) }),
];
