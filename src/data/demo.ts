import { defineSeed, type Seed } from '@objectstack/spec/data';
import { Contact, Customer, TicketType } from '../objects/index.js';

// Everybody and everything here is made up. The telephone numbers are of +1 202 555 0100 to 0199, which are kept for fiction. China keeps none, so the
// Chinese set takes them too. Only the development server loads it (`env`): a customer's company starts empty. One set for each language: an app in
// another language takes the English one.
const english = { env: ['dev'], locale: ['en'], fallback: true } satisfies Partial<Seed>;
const chinese = { env: ['dev'], locale: ['zh-Hans', 'zh-CN'] } satisfies Partial<Seed>;

/** In any order: the platform loads a company before the contacts that name it. */
export const demoCompany = [
  defineSeed(Customer, {
    ...english,
    records: [
      { name: 'Birchwood Trading', remarks: 'Orders by telephone, mostly in the morning.' },
      { name: 'Farhill Logistics' },
      { name: 'Slate & Pine Furniture', remarks: 'Three shops. Ask which one is calling.' },
    ],
  }),
  defineSeed(Contact, {
    ...english,
    records: [
      { name: 'Clara Whitmore', customer: 'Birchwood Trading', phone: '+12025550112', chat_account: 'clara.birchwood', email: 'clara@birchwood.example.com' },
      { name: 'Owen Tate', customer: 'Birchwood Trading', phone: '+12025550127' },
      { name: 'Priya Raman', customer: 'Farhill Logistics', phone: '+12025550135', email: 'priya@farhill.example.com' },
      { name: 'Hugo Lindqvist', customer: 'Slate & Pine Furniture', chat_account: 'hugo_slatepine' },
      { name: 'Nora Bellamy', phone: '+12025550158', chat_account: 'norabell', remarks: 'Buys for herself, without a company.' },
    ],
  }),
  defineSeed(TicketType, {
    ...english,
    records: [
      { name: 'Fault', description: 'Something does not work as it should.', sort_order: 10 },
      { name: 'Question', description: 'They want to know how something is done.', sort_order: 20 },
      { name: 'Refund', description: 'They want their money back.', sort_order: 30 },
    ],
  }),
  defineSeed(Customer, {
    ...chinese,
    records: [
      { name: '新禾贸易', remarks: '多在上午来电。' },
      { name: '远山物流' },
      { name: '青石家具', remarks: '有三家门店，先问清是哪一家。' },
    ],
  }),
  defineSeed(Contact, {
    ...chinese,
    records: [
      { name: '陈雨', customer: '新禾贸易', phone: '+12025550112', chat_account: 'chenyu-demo', email: 'chenyu@xinhe.example.com' },
      { name: '王磊', customer: '新禾贸易', phone: '+12025550127' },
      { name: '周明', customer: '远山物流', phone: '+12025550135', email: 'zhouming@yuanshan.example.com' },
      { name: '林晓', customer: '青石家具', chat_account: 'linxiao-demo' },
      { name: '赵宁', phone: '+12025550158', chat_account: 'zhaoning-demo', remarks: '个人购买，没有公司。' },
    ],
  }),
  defineSeed(TicketType, {
    ...chinese,
    records: [
      { name: '故障', description: '功能不正常。', sort_order: 10 },
      { name: '咨询', description: '想知道怎么操作。', sort_order: 20 },
      { name: '退款', description: '要求退钱。', sort_order: 30 },
    ],
  }),
];
