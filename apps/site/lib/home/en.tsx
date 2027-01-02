import { beta } from '@/.collected/version.json';

export const en = {
  url: '/',
  docs: '/docs',
  other: { url: '/zh-Hans', lang: 'zh-Hans', name: '中文' },
  nav: { docs: 'Documentation', covers: 'What it covers' },
  images: 'en/',
  enlarge: 'Open the picture in full size',

  title: 'Whoever picks up the phone knows what was said.',
  intro: 'HotService is an open-source ticket system for support teams. Every question of a customer gets a number, an owner and a record of each answer, until it is closed.',
  /** What it lacks stands here until it is there. Only the first sentence goes with the beta. */
  notice: { short: `${beta ? 'This is a beta. ' : ''}Your team logs what it told the customer: HotService sends and receives no mail yet.`, more: 'What it does, and what it does not do yet' },
  run: 'Try it on your computer',
  manual: 'Read the manual',
  hero: 'The ticket 000012, Photos of products turn sideways, of Slate & Pine Furniture: it waits for the customer, and its three replies stand beside it with their time.',
  phoneHero: 'The list Mine on a phone: five tickets, each with its number, subject, contact, status and the time it was logged.',

  // The tickets 000002 and 000024 of the sample data, src/data/demo-tickets.ts and demo-replies.ts.
  story: {
    title: 'Follow one call: the labels print on half the page',
    text: 'Priya Raman of Farhill Logistics calls. This is how her question goes through HotService, and what happens when she calls again.',
    steps: [
      ['Find out who is calling', 'Ben types the last four digits of the number, 0135. There she is, with her company.'],
      ['Log the question', 'A few words and what she said. It is ticket 000002, and Ben reads her the number.'],
      ['Write down what you told her', 'Two hours later Ben calls her: we are looking into it. He ticks “Still ours to do”, and the ticket stays open.'],
      ['Leave a note for the team', '“Only label printers with the driver of this year.” It stands apart from what was said to her.'],
      ['Solve it, then close it', 'The next day the repair is in place. Ben marks the ticket as solved, and the team lead closes it.'],
      ['She calls again', 'Five weeks later the barcode is missing. Maya takes this call. The new ticket names the one before, so Maya reads what Ben said and did.'],
    ],
    call: 'A new ticket. The last four digits 0135 are typed into the field Contact, and Priya Raman of Farhill Logistics is found.',
    callCaption: 'Four digits, and you know who is calling.',
    followUp: 'The timeline of ticket 000024: logged on Dec 31, 2026. Previous ticket: 000002 Labels print on half the page.',
    followUpCaption: 'The second call leads back to the first.',
    all: 'How a ticket is worked on, step by step',
  },

  waits: {
    title: 'Nothing waits without somebody seeing it',
    text: [
      'The most urgent tickets stand first, and then the oldest. You see since when each one waits, and who has it.',
      'An agent begins with their own tickets. Other lists show what nobody has claimed, what waits for the customer, and what is solved or closed.',
    ],
    image: 'The list All Unsolved with 19 tickets: number, subject, priority, the time each was logged, status and owner. Two urgent ones stand first.',
    all: 'The lists',
    href: '/manual/tickets#the-lists',
  },

  claim: {
    title: 'One ticket, one owner',
    text: 'A ticket that nobody has can be claimed by any agent of its queue. Cannot go on with it? Put it back into the queue. A team lead gives it to another person or to a smaller group.',
    alt: 'Ten agents: one has the ticket, nine do not.',
    test: (
      <>
        Ten agents press <em className="not-italic">Claim</em> at the same moment. <strong className="text-fd-foreground">One has the ticket</strong>, and nobody else believes they do. Every change to
        HotService runs this test.
      </>
    ),
    note: 'What the team writes for itself stands under Internal Notes, apart from the replies.',
    image: 'The internal notes of a ticket, with one of Ben Archer: Two other companies called about this.',
  },

  closed: {
    title: 'Closed is closed',
    text: [
      'A closed ticket is locked. Nobody changes it, its replies or its notes, the administrator included. What was said stays as it was said.',
      'Agents close duplicates and spam. Only a team lead closes a ticket as solved, or opens a closed one again.',
    ],
    image: 'The ticket 000002, Labels print on half the page: closed and locked, with its two replies.',
    all: 'Who may do what',
  },

  start: {
    title: 'The first ticket, on the first day',
    steps: [
      ['Set the time zone', 'So that the times in a ticket are right.'],
      ['Give positions', 'Each person is an agent or a team lead. A colleague without a position sees no ticket.'],
      ['Add ticket types', 'Three or four are enough, such as Delivery, Invoice and Repair.'],
      ['Log the first ticket', 'Answer it, solve it and close it.'],
    ],
    all: 'First steps, one by one',
    image: 'The list Mine on a phone, with the round button that logs a new ticket.',
    caption: 'On a phone, too',
  },

  covers: {
    title: 'What it covers, and what it does not yet',
    text: 'Look here before you install it, and please do not install this version for something under “Not yet”.',
    today: 'Today',
    todayList: [
      'Log tickets that come by telephone, chat or mail, or in person',
      'Claim, put back and hand over',
      'Answers, customer messages and internal notes, and ready texts for frequent answers',
      'Solve, close and open again, follow-up tickets',
      'Companies and contacts, each with their tickets',
      'English and Simplified Chinese, on a computer and a phone',
    ],
    notYet: 'Not yet',
    notYetList: [
      'Sending an answer or receiving mail: your team answers as it does today, and logs it',
      'A sign-in or a form for customers',
      'Help articles and searching in them',
      'Response times and reports',
    ],
    full: 'The full roadmap',
  },

  yours: {
    title: 'Yours to run, and yours to change',
    parts: [
      ['On your own server', 'HotService runs on an ObjectStack server of yours, and the data stays there. It needs no account at another service and no key.', 'Install it', '/install'],
      ['Open source', 'The whole application is definitions that you, or your AI agent, can read and change. The licence is AGPL-3.0-only, and there is a commercial one for other terms.', 'Change it', '/change'],
    ],
  },

  footer: { licence: 'HotService, AGPL-3.0-only', tell: 'Tell us how your support works', platform: 'Built on ObjectStack' },
};

/** A text that one language has and another lacks fails the types. */
export type HomeText = typeof en;
