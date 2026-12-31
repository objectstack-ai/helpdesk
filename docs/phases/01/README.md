# Phase 1: tickets for the team, with AI search over the articles

The team logs what customers ask by telephone and chat, answers, and finds the answer in its own articles. A public form can make a ticket too.
No customer signs in, and the app sends and receives no mail. The product owner agreed to this phase on 2026-12-31 (#14).

This is the source for the cards of the phase. Where a card and this page differ, the page holds, and the difference is a finding.

## Objects

| Object | Holds |
|---|---|
| `hd_ticket` | one question of a customer, from the asking to the solution |
| `hd_reply` | what the customer said and what we answered, and by which way |
| `hd_note` | what only the team may read |
| `hd_ticket_type` | fault, question, refund and so on; an administrator adds more |
| `hd_customer` | a company: name, remarks, active |
| `hd_contact` | a person who asks: name, company (may be empty), telephone, chat account, mail address, remarks, active. No sign-in |
| `hd_article_category` | name, description, sort order |
| `hd_article` | an answer for the team and for AI |
| `hd_canned_reply` | a ready text for an answer: name, body, active |

People, notices, files and the history of changes are the platform's. **Teams are the platform's ownership queues with its assignment rules.**
⛔ No team object of our own.

### The ticket

| Field | Rule |
|---|---|
| `ticket_number` | automatic, six digits and no letters, because people say it on the telephone; it is the title's companion on every screen |
| `subject`, `description` | required. For a ticket from the public form the subject is the first 30 characters of the question |
| `contact`, `customer` | the company follows from the contact. When both are there, the server refuses a company that is not the contact's |
| `ticket_type`, `priority` | type is optional; priority is low, normal, high or urgent, and starts as normal |
| `status` | open, waiting for the customer, solved, closed. Starts as open |
| `source` | telephone, WeChat, mail, visit, web form. Required; starts as telephone; the form sets its own. *Mail* only notes the way, nothing is sent |
| owner and queue | the platform's. A ticket an agent logs is theirs; one from the form waits in the default queue |
| `first_replied_at`, `solved_at`, `closed_at`, `close_reason` | written by the buttons |
| `duplicate_of` | the ticket this one repeats; required with the reason *duplicate* |
| `previous_ticket` | on a follow-up ticket, the closed one before it |
| `submitted_name`, `submitted_company`, `submitted_contact` | what the sender of the form typed. Unverified, and never matched by itself |

`hd_reply`: ticket, `direction` (customer, team), `channel`, `body`, `happened_at`. `hd_note`: ticket, `body`. Both keep their author.

`hd_article`: `title`, `body` (Markdown), `category`, `status` (draft, published, withdrawn), `audience` (everybody, customers, team), `product`,
`version`, `published_at`. In phase 1 only the team reads articles; the audience takes effect with the portal.

## States of a ticket

| Status | How it gets there | What comes next |
|---|---|---|
| open | created; the customer said something new; opened again | an answer makes it wait for the customer; it can be solved at once |
| waiting for the customer | an answer was logged | the customer comes back: open. Silence: an agent marks it solved |
| solved | *Mark as solved* | the customer comes back: open |
| closed | a team lead closes, from any status, with a reason: solved, duplicate, invalid | content is locked. A new question makes a follow-up ticket. A team lead can open it again; closing time and reason are then cleared, and the history keeps them |

Nothing closes by itself.

## Who may do what

| | Agent | Team lead | Administrator |
|---|---|---|---|
| Tickets | reads all; creates, edits, claims | also gives them to another person or queue, and closes | everything, also deletes |
| Replies and notes | reads all; adds with the buttons; edits their own | as an agent | everything |
| Companies and contacts | reads, creates, edits | as an agent | everything |
| Articles | reads all; creates drafts and edits drafts | also edits published ones, publishes, withdraws | everything |
| Ready answers, article categories | reads, uses | creates, edits | everything |
| Ticket types, queues, assignment rules, the public form | reads the types | reads the types | creates, edits, opens the form |

**The administrator is the platform's administrator.** Queues, rules and the form are changed in the platform's own setup, and the team lead has no
rights there. **An account without a position in the support team finds nothing**: not in a list, in search, by address or over the API.

In phase 2 a customer will see the tickets they sent themselves and the replies on them, and never a note.

## Screens

The platform's standard list, record page and form, everywhere. ⛔ No page of our own.

| Menu | List views | On the record |
|---|---|---|
| Tickets | mine, to claim, all unsolved, waiting for the customer, solved, closed | details; tabs for replies, internal notes, files and history |
| Ask the knowledge base | the platform's AI page; not there without AI | |
| Articles | published, drafts, all; filter by category | text, where it holds, files |
| Companies, contacts | all | their contacts and tickets |
| Settings | ticket types, article categories, ready answers | standard form |

- [The list, as an agent](list.png) · [A ticket, with the platform's *Ask AI* open](ticket-ai.png) · [Logging an answer](log-answer.png)
- [The list, as a team lead](list-lead.png) · [A closed ticket](closed.png) · [After sending the form](form-sent.png) · [On a phone](phone.png)

The pictures show what is where, with invented people. Colours and spacing are the platform's.

A company's other tickets are on the page of the company, and a person's on the page of the contact. They are no children of the ticket, so the
standard page of the ticket does not list them.

## Buttons

| Button | Who | What it does |
|---|---|---|
| Claim | members of the queue | the platform's own. When two press at once, one gets it |
| Log an answer | agent, lead | text, and the way it was given; a ready answer can fill in the text. The ticket waits for the customer, or stays open with *still ours to do*. Sets the first answer time, once |
| Log a message of the customer | agent, lead | text and way; the ticket is open again |
| Add a note | agent, lead | the status stays |
| Mark as solved | agent, lead | asks to claim first when nobody has the ticket |
| Open again | agent and lead when solved, lead only when closed | |
| Close | lead | asks for the reason, and for the ticket it repeats when that is *duplicate*. In the list a lead closes several at once, as solved or invalid |
| Create a follow-up ticket | agent, lead; only on a closed ticket | takes over contact, company and the old ticket |
| Link a contact | agent, lead; only while a ticket from the form has none | an existing contact, or a new one from what the sender typed |
| Publish, withdraw an article | lead | |

## The public form

1. Name, company, telephone or chat account, question. All four are required. No type and no files: a visitor can read no list and send no file.
2. The sender sees the ticket number, and that the team will call or write. ⛔ The form never says whether a person is already known.
3. The ticket waits in the default queue, which holds everybody in the support team, until an agent claims it. An administrator can add queues and rules
   that give tickets out in turn.
4. It is **shipped switched off**, because it has no captcha: the platform's limit of 20 requests a minute for each address is its only protection.
   An administrator opens it, and the manual says what that means.

## Notices, inside the app

| When | To whom |
|---|---|
| a ticket is given to a person | the new owner, except when they took it themselves |
| a ticket from the form waits to be claimed | everybody with a position in the support team |

## AI over the articles

- **What it can find:** published articles, with category, product, version and audience. Drafts and withdrawn ones are not in it.
- **From a ticket:** the platform's *Ask AI* at the top of the page. ⛔ No AI button of our own: the platform has one entry. The app gives it
  subject, question, type, company and replies. Notes and what the sender of the form typed about themselves are left out.
- **Without a ticket:** *Ask the knowledge base* in the menu.
- **How it answers:** the conclusion, then the articles it rests on. One for the team only is marked as such. When nothing fits, it says so and does not
  answer from general knowledge.
- **What it never does:** change a ticket, answer a customer, or write a draft of an answer (not in phase 1).
- **Who sees what:** the platform checks every hit against the rights of the person who asks. When an agent asks on, the AI reads with that
  agent's rights and can reach a note. The manual says so.
- **Without AI,** as on the community edition, the entries are not there, and the ordinary search finds articles by the words in them.
- **Search by meaning needs a provider of embeddings,** which an administrator sets up; it works after a restart. Without one, nothing is indexed and nothing is sent anywhere.

## How it is to be built

Read in the platform's documentation for 19.1.0 and not yet run in this app. A card that finds it otherwise says so before it goes on.

1. **Rights on the ticket:** `sharingModel: 'public_read_write'` and object permissions by position; only the lead's set has `allowTransfer`.
   ⛔ No sharing rule that gives edit rights and no `modifyAllRecords` for the team: people outside the queue could then claim.
2. **The lock:** `closedStates` on `hd_ticket`. `hd_reply.ticket` and `hd_note.ticket` are `master_detail`, or the lock does not reach them. The options of
   `status` are written in the field. Files are not locked by it.
3. **A button runs with system rights, so the lock does not stop it.** Each one checks the status of the ticket, and who presses it, by itself.
4. **`status` and the times are `readonly: true`.** The platform drops such a value from a direct write without an error, so a test asserts that the value
   did not change. ⛔ No `stageField`: it would put a menu for the status on the page.
5. **Nobody in the team has the right to create `hd_reply` or `hd_note` directly.** Otherwise the standard *New* appears beside the buttons, and the status
   and first answer time are missed. The three buttons create them.
6. **"Only their own" is a hook** on update and delete of `hd_reply` and `hd_note`: who may edit a ticket may edit its children, so permissions do not say it.
   It lets the system and the administrator through.
7. **The comments of the platform are off** on `hd_ticket`, `hd_reply` and `hd_note` (`enable: { feeds: false }`). They would be a third place to write, outside the lock
   and outside the rights on notes.
8. **The default queue names positions,** the only member a package can declare.

## Not in phase 1

Customers who sign in, mail, a help center, response and solution times, an overview for the lead, ratings, merging tickets, AI that drafts an answer or
suggests a type, and the exchange in one line of time (objectstack-ai/objectstack#47433).

## Done when

1. An agent logs a call from a known customer in three steps: contact, question, save. A new contact can be made on the way.
2. A question from the form goes from sending to solved without leaving the ticket.
3. Two agents claim the same ticket at once on PostgreSQL: exactly one owns it. Somebody outside the queue cannot claim it.
4. An account without a position finds no ticket, reply, note, contact or article: in a list, in search, in a count, by address and over the API.
5. An agent cannot change a reply or note of somebody else, also not over the API.
6. A closed ticket cannot be changed and gets no reply or note, by a button or over the API. A lead can open it again.
7. AI is tried with a set of real questions in both languages, some without an answer and some with articles that look alike. The product owner accepts the share of
   questions whose right article is among the first three.
8. AI quotes no article to somebody who may not read it.
9. All of it works on a computer and a phone, in English and Simplified Chinese, with demo data and a manual in both.
