# Phase 1: tickets for the team, with AI search over the articles

The team logs what customers ask by telephone and chat, answers, and finds the answer in its own articles. A public form can make a ticket too.
No customer signs in, and the app sends and receives no mail. The product owner agreed to it on 2026-12-31;
the words are on #14.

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
| `contact`, `customer` | required when the team logs a ticket; one from the form may have none yet. The company follows from the contact. When both are there, the server refuses a company that is not the contact's |
| `ticket_type`, `priority` | type is optional; priority is low, normal, high or urgent, and starts as normal |
| `status` | open, waiting for the customer, solved, closed. Starts as open |
| `source` | telephone, WeChat, mail, visit, web form. Required; starts as telephone; the form sets its own. *Mail* only notes the way, nothing is sent |
| owner and queue | the platform's. Every ticket carries the default queue, so that it can be put back. One an agent logs is theirs; one from the form waits to be claimed |
| `first_replied_at`, `solved_at`, `closed_at`, `close_reason` | written by the app, never by hand. The first answer is the earliest time noted on an answer. Opening again clears the other two and the reason |
| `duplicate_of` | the ticket this one repeats; required with the reason *duplicate* |
| `previous_ticket` | on a follow-up ticket, the closed one before it |
| `submitted_name`, `submitted_company`, `submitted_contact` | what the sender of the form typed. Unverified, and never matched by itself |

`hd_reply`: ticket, `direction` (customer, team), `channel`, `body`, `happened_at`, `still_ours` (an answer after which we still have work to do). `hd_note`: ticket, `body`. Both keep their author.

`hd_article`: `title`, `body` (Markdown), `category`, `status` (draft, published, withdrawn), `audience` (everybody, customers, team), `product`,
`version`, `published_at`. In phase 1 only the team reads articles; the audience takes effect with the portal.

## States of a ticket

| Status | How it gets there | What comes next |
|---|---|---|
| open | created; the customer said something new; opened again | an answer makes it wait for the customer; it can be solved at once |
| waiting for the customer | an answer was logged | the customer comes back: open. Silence: an agent marks it solved |
| solved | *Mark as solved* | the customer comes back: open |
| closed | closed from any status, with a reason: solved, duplicate, invalid | content is locked. A new question makes a follow-up ticket. A team lead can open it again; closing time and reason are then cleared, and the history keeps them |

Nothing closes by itself.

| Status now | Buttons on the ticket |
|---|---|
| open or waiting, nobody has it | claim; log a message of the customer; add a note; link a contact; close |
| open or waiting, somebody has it | log an answer; log a message of the customer; add a note; mark as solved; put back; give to somebody; link a contact; close |
| solved | log an answer; log a message of the customer; add a note; open again; link a contact; close |
| closed | create a follow-up ticket; open again (team lead) |

The server refuses every other combination, whatever a page shows.

## Who may do what

| | Agent | Team lead | Administrator |
|---|---|---|---|
| Tickets | reads all; creates, edits, claims; puts back what is theirs; closes as duplicate or invalid | also gives them to another person or queue, closes for any reason, and opens a closed one | everything, also deletes |
| Replies and notes | reads all; adds with the buttons; edits and deletes their own while the ticket is not closed | as an agent | everything |
| Companies and contacts | reads, creates, edits | as an agent | everything |
| Articles | reads all; creates drafts and edits drafts | also edits published ones, publishes, withdraws | everything |
| Ready answers, article categories | reads, uses | creates, edits | everything |
| Ticket types, queues, assignment rules, the public form | reads the types | reads the types | creates, edits, opens the form |

**The administrator is the company's administrator of the platform.** The app has two positions of its own, agent and team lead. Queues, rules and the form are changed in the platform's own setup, and the team lead has no
rights there. **An account without a position in the support team finds nothing**: not in a list, in search, by address or over the API.

In phase 2 a customer will see the tickets they sent themselves and the replies on them, and never a note.

## Screens

The platform's standard list, record page and form, everywhere. ⛔ No page of our own.

| Menu | List views | On the record |
|---|---|---|
| Tickets | mine, to claim, all unsolved, waiting for the customer, solved, closed | details; tabs for replies, internal notes, files and history; three buttons in view and the others under *More* |
| Ask the knowledge base | the platform's AI page; not there without AI | |
| Articles | published, drafts, all; filter by category | text, where it holds, files |
| Companies, contacts | all | their contacts and tickets |
| Settings | ticket types, article categories, ready answers | standard form |

- [The list, as an agent](list.png) · [A ticket, with the platform's *Ask AI* open](ticket-ai.png) · [Logging an answer](log-answer.png)
- [The list, as a team lead](list-lead.png) · [A closed ticket](closed.png) · [After sending the form](form-sent.png) · [On a phone](phone.png)

The pictures show what is where, with invented people and companies. Colours, spacing and small parts are the platform's, and where a picture and the platform's
standard page differ, the standard page holds.

A company's other tickets are on the page of the company, and a person's on the page of the contact. They are no children of the ticket, so the
standard page of the ticket does not list them.

## Buttons

| Button | Who | What it does |
|---|---|---|
| Claim | members of the queue | the platform's own. When two press at once, one gets it |
| Log an answer | agent, lead | text, and the way it was given. A ready answer can be chosen; what the agent types is added to it. The ticket waits for the customer, or stays open with *still ours to do* |
| Log a message of the customer | agent, lead | text and way; the ticket is open again |
| Add a note | agent, lead | the status stays |
| Mark as solved | agent, lead | only when somebody has the ticket |
| Put back into the queue | the owner, lead | nobody has it, and it can be claimed again |
| Give to somebody | lead | another person or queue |
| Open again | agent and lead when solved, lead only when closed | |
| Close | agent as duplicate or invalid; lead for any reason | asks for the reason, and for the ticket it repeats when that is *duplicate*. In the list several are closed at once, never as duplicate |
| Create a follow-up ticket | agent, lead; only on a closed ticket | takes over contact, company and the old ticket |
| Link a contact | agent, lead; only while a ticket from the form has none | an existing contact, or a new one from what the sender typed |
| Publish, withdraw an article | lead | |

## The public form

1. Name, company, telephone or chat account, question. All four are required. No type and no files: a visitor can read no list and send no file.
2. The sender sees the ticket number, and that the team will call or write. ⛔ The form never says whether a person is already known.
3. The ticket waits in the default queue, which holds everybody in the support team, until an agent claims it. An administrator can add queues and rules
   that give tickets out in turn.
4. It is **shipped without an address**, so nobody can reach it, because it has no captcha: the platform's limit of 20 requests a minute for each
   address of a visitor is its only protection. An administrator opens it by giving it an address in Studio. The manual says how, what it means, and that
   `server.trustProxy` has to be set behind a proxy, or all visitors share one limit.

## Notices, inside the app

| When | To whom |
|---|---|
| a ticket is given to a person | the new owner, except when they took it themselves |
| a ticket from the form waits to be claimed | everybody with a position in the support team |
| a colleague logs a message of the customer on a ticket | its owner |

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
- **Without AI chat,** as on the community edition, the entries are not there. The ordinary search finds articles by the words in them; search by meaning
  is then reached only by an AI tool of the company, over the platform's MCP server.
- **Search by meaning needs a provider of embeddings,** which an administrator sets up; it works after a restart. Without one, nothing is indexed and nothing is sent anywhere.

## How it is to be built

Points marked *ran* were tried in small apps on 19.1.0 with SQLite; the others were read in the platform's documentation or code. A card that finds it
otherwise says so before it goes on.

1. **Rights on the ticket** (ran)**:** `sharingModel: 'public_read_write'` and object permissions by position; only the lead's set has `allowTransfer`.
   ⛔ No sharing rule that gives edit rights and no `modifyAllRecords` for the team: people outside the queue could then claim.
2. **The lock** (ran)**:** `closedStates` on `hd_ticket`. `hd_reply.ticket` and `hd_note.ticket` are `master_detail`, or the lock does not reach them. The
   options of `status` are written in the field. Files are not locked by it.
3. **A button runs with system rights, so the lock does not stop it** (ran: one wrote an answer onto a closed ticket)**.** What an answer or a message does to the ticket is in one
   hook on the insert of `hd_reply`: it refuses a closed ticket, and sets the status and the first answer time. So the portal and mail get the same
   rules later. Every button checks the status, and who presses it, by itself.
4. **`status` and the times are `readonly: true`** (ran)**.** The platform drops such a value from a direct write without an error, so a test asserts that the
   value did not change. **`stageField: false`** on `hd_ticket` and `hd_article`: without the key the page takes a field named `status` as the stage and
   offers a menu for it.
5. **Nobody in the team has the right to create `hd_reply` or `hd_note` directly.** Otherwise the standard *New* appears beside the buttons. The three
   buttons create them, and the author is the person who pressed.
6. **"Only their own" is a row policy, not a hook** (ran)**:** on update and on delete of `hd_reply` and `hd_note`, `created_by` is the person, in the sets of agent and
   lead. Both objects are `controlled_by_parent`. A hook cannot tell who is an administrator.
7. **"Agents edit only drafts" is a row policy too:** `hd_article.status` and `published_at` are `readonly: true` and written by *Publish* and *Withdraw*. The
   agent's set has a policy on update of `hd_article` that checks for a draft; under `public_read_write` it has to be a `check`, a `using` does not narrow.
8. **The comments of the platform are off** on `hd_ticket`, `hd_reply` and `hd_note` (`enable: { feeds: false }`; ran: with them on, somebody without any right on
   notes read them, also on a closed ticket). The history of changes shows old and new values; phase 2 tests what a customer finds there.
9. **The default queue names positions,** the only member a package can declare (ran).
10. **The default permission set gives no right on any `hd_` object.** Otherwise an account without a position finds something.
11. **The form is shipped without `sharing`** (ran)**.** One shipped with an address and `enabled: false` stays closed whatever an administrator saves. An action of
    `type: 'form'` opens the same form for the team, so that the build does not report a form nobody uses. The source of such a ticket is set by a hook that knows a visitor
    (`ctx.session.principalKind`).

## Not in phase 1

Customers who sign in, mail, a help center, response and solution times, an overview for the lead, ratings, merging tickets, AI that drafts an answer or
suggests a type, and the exchange in one line of time (objectstack-ai/objectstack#47433).

## Done when

1. An agent logs a call from a known customer in three steps: contact, question, save. A new contact can be made on the way.
2. A question from the form goes from sending to solved without leaving the ticket.
3. Two agents claim the same ticket at once on PostgreSQL: exactly one owns it. Somebody outside the queue cannot claim it.
4. An account without a position finds no ticket, reply, note, company, contact, article or ready answer: in a list, in search, in a count, by address and over the API.
5. An agent cannot change a reply or note of somebody else, also not over the API.
6. A closed ticket cannot be changed and gets no reply or note, by a button or over the API. A lead can open it again.
7. Search by meaning is tried with a set of questions in both languages, some without an answer and some with articles that look alike. The product owner accepts the share of
   questions whose right article is among the first three. AI chat is tried with the same set in a test environment on the cloud, because this repository has none.
8. AI quotes no article to somebody who may not read it.
9. All of it works on a computer and a phone, in English and Simplified Chinese, with demo data and a manual in both.
