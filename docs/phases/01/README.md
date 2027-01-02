# Phase 1: tickets for the team, with AI search over the articles

The team logs what customers ask by telephone and chat, answers, and finds the answer in its own articles. A public form can make a ticket too.
No customer signs in, and the app sends and receives no mail. The product owner agreed to it on 2027-01-01;
the words are on #14. The product list came on 2027-01-02, with the words on #58; putting a ticket on hold,
entering an exchange later, the articles of a ticket and looking at an article again came the same day, with the words on #61, #59, #60 and #6.

This is the source for the cards of the phase. Where a card and this page differ, the page holds, and the difference is a finding.

## Objects

| Object | Holds |
|---|---|
| `svc_ticket` | one question of a customer, from the asking to the solution |
| `svc_reply` | what the customer said and what we answered, and by which channel |
| `svc_note` | what only the team may read |
| `svc_ticket_type` | fault, question, refund and so on; an administrator adds more |
| `svc_customer` | a company: name, remarks, active |
| `svc_contact` | a person who asks: name, company (may be empty), telephone, chat account, mail address, remarks, active. No sign-in |
| `svc_product` | what a question is about: name, description, active. Tickets and articles choose from this one list |
| `svc_article_category` | name, description, sort order |
| `svc_article` | an answer for the team and for AI |
| `svc_canned_reply` | a ready text for an answer: name, body, active |

People, notices, files and the history of changes are the platform's. **Teams are the platform's ownership queues with its assignment rules.**
⛔ No team object of our own.

### The ticket

| Field | Rule |
|---|---|
| `ticket_number` | automatic, six digits and no letters, because people say it on the telephone; a page shows it before the subject (`display_title`, a formula, is the name field) |
| `subject`, `description` | required. For a ticket from the public form the subject is the first 30 characters of the question |
| `contact`, `customer` | the contact is required, unless the ticket carries what a sender of the form typed. The company never is: a person may have none. It follows from the contact. When both are there, the server refuses a company that is not the contact's |
| `ticket_type`, `priority` | type is optional; priority is low, normal, high or urgent, and starts as normal |
| `product` | optional, one of `svc_product`. Only active ones are offered; the server does not refuse another, so an old ticket and its follow-up keep theirs |
| `status` | open, waiting for the customer, on hold, solved, closed. Starts as open |
| `status_since` | written by the app, never by hand: since when the ticket has its status. On a new one it is `asked_at`, or now. When the status changes it takes the time of the exchange that changed it, or now when a button did. It stays when the status stays. A corrected `asked_at` takes it along as long as the status has never changed. Deleting an exchange changes neither this nor the status, as today: the next change of status puts it right |
| `asked_at` | when the customer asked; empty means when it was logged. Not in the future, not more than 30 days ago; both are checked only when it changes. Later it can be changed only while the ticket is open and has no message or answer |
| `follow_up_on`, `hold_reason` | the day to look again and why it waits, in at most 200 characters. ⛔ The reason is for the team: a customer never gets it, and it is not in what AI is told about a ticket. Written by *Put on hold*, never by hand. Whatever leaves *on hold* clears both |
| `articles`, `article_missing` | which articles solved it, and whether one is missing. Optional, and both may be given. Changed only while the ticket is not closed, except by *Article written*. ⛔ A customer never sees them. An article in use cannot be deleted |
| `source` | telephone, chat, mail, in person (`visit`), web form. Required; starts as telephone; the form sets its own. *Mail* only notes the channel, nothing is sent |
| owner and queue | the platform's. Every ticket carries the default queue, so that it can be put back. One an agent logs is theirs; one from the form waits to be claimed |
| `first_replied_at`, `solved_at`, `closed_at`, `close_reason` | written by the app, never by hand. The first answer is the earliest time noted on an answer. Opening again clears the other two and the reason |
| `first_solved_at`, `reopened_count` | written by the app, never by hand, and never cleared: when it was solved for the first time, and how often it was opened again |
| `contact_phone`, `contact_chat_account` | read from the contact, with the rights of whoever reads the ticket; nothing is stored on the ticket |
| `duplicate_of` | the ticket this one repeats; required with the reason *duplicate* |
| `previous_ticket` | on a follow-up ticket, the closed one before it |
| `submitted_name`, `submitted_company`, `submitted_contact` | what the sender of the form typed. Unverified, and never matched by itself |

`svc_reply`: ticket, `direction` (customer, team), `channel`, `body`, `happened_at` (empty when it is logged means now; not in the future, and not before `asked_at` when the ticket has one; not
changed afterwards: a wrong one is deleted and logged again), `still_ours` (an answer after which we still have work to do),
`logged_later` (written by the app when it was logged more than 10 minutes after it happened). `svc_note`: ticket, `body`. Both keep their author.

`svc_article`: `title`, `body` (Markdown), `category`, `status` (draft, published, withdrawn), `audience` (everybody, customers, team), `products`
(several of `svc_product`; empty when it is about none in particular), `version` (text; with several products it says whose version it is), `published_at`,
`review_on` (the day to look at it again; may be empty; only a lead changes it), `reviewed_at` (written by *Reviewed*). Publishing again sets `published_at` anew. In phase 1 only the team reads articles; the audience takes effect with the portal.

## States of a ticket

| Status | How it gets there | What comes next |
|---|---|---|
| open | created; the customer said something new; opened again | an answer makes it wait for the customer; it can be solved at once |
| waiting for the customer | an answer was logged | the customer comes back: open. Silence: an agent marks it solved |
| on hold | *Put on hold*, with a day and a reason | the customer says something new: open. *Resume*: open. An answer or a note leaves it on hold. It can be solved or closed |
| solved | *Mark as solved* | the customer comes back: open. An answer makes it wait for the customer |
| closed | closed from any status, with a reason: solved, duplicate, invalid | content is locked. A new question makes a follow-up ticket. A team lead can open it again; closing time and reason are then cleared, and the activity of the ticket shows them for 14 days |

Nothing closes by itself, and no status changes by itself. On its day a ticket on hold stands in *mine* again, and is still on hold.

**Only the newest exchange moves a ticket.** One that is entered later moves it when no other is later and it is not before `status_since`, both compared by the
minute. Otherwise it is kept and moves nothing: a call from before the solving does not open the ticket again. The message after logging says what the ticket is now, not what it would have become.

| Status now | Buttons on the ticket |
|---|---|
| open or waiting, nobody has it | claim; change the owner (team lead); log a customer message; add a note; link a contact; close |
| open or waiting, somebody has it | log an answer; log a customer message; add a note; mark as solved; put on hold; put back; change the owner (team lead); link a contact; close |
| on hold; somebody always has it | log an answer; resume; log a customer message; add a note; mark as solved; put on hold again, for another day or reason; change the owner (team lead); link a contact; close |
| solved | log an answer; log a customer message; add a note; open again; change the owner (team lead); link a contact; close |
| closed | create a follow-up ticket; open again (team lead). The platform offers a lead *Change the owner* too; the lock refuses it |

The server refuses every other combination, whatever a page shows. The platform's own *Edit*, *Duplicate*, *Share*, *Import* and *Add view* stay as they are.
`article_missing` is the one field that changes while a ticket stays closed: a lead has *Article written* there as long as it is set.
A copy of a ticket starts as a new one: open, with a number of its own and none of the times the app writes. The platform's copy takes `asked_at`, `articles` and
`article_missing` along (ran) and cannot leave out a field. ⛔ No way around it in the app: it waits for the platform (objectstack-ai/objectstack#48461).

## Who may do what

| | Agent | Team lead | Administrator |
|---|---|---|---|
| Tickets | reads all; creates, edits, claims; puts back what is theirs; closes as duplicate or invalid | also gives them to another person or queue, closes for any reason, and opens a closed one | everything, also deletes |
| Replies and notes | reads all; adds with the buttons; edits and deletes their own while the ticket is not closed | as an agent | everything |
| Companies and contacts | reads, creates, edits | as an agent | everything |
| Articles | reads all; creates drafts and edits drafts | also edits published ones, publishes, withdraws | everything |
| Ready answers, article categories, products | reads, uses | creates, edits | everything |
| Ticket types, queues, assignment rules, the public form | reads the types | reads the types | creates, edits, opens the form |

**The administrator is the company's administrator of the platform.** The app has two positions of its own, agent and team lead. Queues, rules and the form are changed in the platform's own setup, and the team lead has no
rights there. **An account without a position in the support team finds nothing**: not in a list, in search, by address or over the API.

In phase 2 a customer will see the tickets they sent themselves and the replies on them, and never a note.

## Screens

The platform's standard list, record page and form, everywhere. ⛔ No page of our own.

| Menu | List views | On the record |
|---|---|---|
| Tickets | mine, to claim, all unsolved, waiting for the customer, on hold, solved, closed, article missing. The first four show `status_since`: by priority, then the earliest first. *To claim* also shows a ticket on hold that nobody has, whatever its day: on the database of the cloud two people at once can leave one so. *All unsolved* holds open, waiting and on hold. *On hold* is everybody's, with day, reason and owner, the earliest day first. *Article missing* has the last solved first | details on the left; tabs for replies, internal notes, files, duplicates, follow-up tickets and history; up to three buttons of ours in view and the others under *More* |
| Articles | published, drafts, all, due for review (published ones whose day has come); filter by category and product | text, where it holds, files, the tickets it was used for |
| Companies, contacts | all | their contacts and tickets |
| Settings | ticket types, products, article categories, ready answers | standard form; a product lists its tickets and articles |

The pictures are screenshots of the platform's own pages, taken from a trial of these definitions on 19.1.0. The names in them are invented.

| | |
|---|---|
| ![The list of all unsolved tickets](01-list.png) The tickets | ![A ticket that waits for the customer](02-ticket.png) A ticket |
| ![The menu More on a ticket](03-more.png) *More*, as an agent | ![A ticket from the form that nobody has](04-claim.png) From the form, to claim |
| ![The dialog Log an answer](05-answer.png) *Log an answer* | ![A closed ticket, as a team lead](06-closed.png) Closed, as a team lead |
| ![Two tickets chosen in the list](07-several.png) Several at once, as a team lead | ![The dialog Close asks for the reason](08-close.png) *Close* asks for the reason |
| ![The list of published articles](09-articles.png) The articles | ![An article](10-article.png) An article |
| ![The public form](11-form.png) The public form | ![What the sender sees](12-form-sent.png) After sending |
| ![A new ticket](14-new.png) A new ticket | ![A ticket on a phone](13-phone.png) On a phone |

Where the trial differs from the design, the design holds:

- **A new ticket** asks first for contact and question, then for the rest. What a sender of the public form typed is not on it. The contact is required; the trial does not ask for it yet.
- **On a ticket nobody has,** *Claim* is the first button. In the trial *Add a note* came first.
- **In the replies of a ticket** the text comes first, in more than one line where the platform can, and the columns fit a screen of 1280. In the trial the text is cut to one line and the channel is cut off.
- **On a published article** the trial still shows *Edit* to an agent. The server refuses to save (point 7 below).
- **A way to talk is named *chat*,** without the name of a product, as `AGENTS.md` asks. The trial names one.
- **A product** is chosen from the product list. In the trial it is typed text on an article, and a new ticket has none.
- **Articles have no comments** (point 8 below); the trial still shows their icon.
- **On hold, *since* in the lists, and the time in *Log an answer*** are in none of the pictures: they came later.
- ***Ask AI* is not in the pictures,** because the edition of the trial has no AI chat. It is the platform's button at the top of its pages.

A company's other tickets are on the page of the company, and a person's on the page of the contact. They are no children of the ticket, so the
standard page of the ticket does not list them.

## Buttons

| Button | Who | What it does |
|---|---|---|
| Claim | members of the queue | the platform's own. When two press at once, one gets it |
| Log an answer | agent, lead | text, and the channel it was given by. A ready answer can be chosen; what the agent types is added to it. When it happened may be given, empty means now. The ticket waits for the customer, or stays open with *still ours to do*; one on hold stays on hold |
| Log a customer message | agent, lead | text and channel, and when it happened, as above; the ticket is open again |
| Add a note | agent, lead | the status stays |
| Mark as solved | agent, lead | only when somebody has the ticket. Asks for the articles used and whether one is missing. Neither is required, and what is left empty clears nothing. Only published articles are offered; the server does not refuse another |
| Put on hold | agent, lead; only when somebody has the ticket | asks for the day, from tomorrow to a year from now, and the reason. Pressed again it changes them; a day that has come may stay when only the reason changes |
| Resume | agent, lead; only on hold | the ticket is open. Nothing that leaves *on hold* counts as opened again |
| Put back into the queue | the owner, lead | nobody has it, and it can be claimed again. ⛔ Refused on hold, for a lead too, also when given to a queue: resume first. Another person can be given it |
| Change the owner | lead | the platform's own, on a ticket and on several in the list. ⛔ No button of our own beside it |
| Open again | agent and lead when solved, lead only when closed | |
| Close | agent as duplicate or invalid; lead for any reason | asks for the reason, and for the ticket it repeats when that is *duplicate*. In the list several are closed at once by the same rule, never as duplicate |
| Create a follow-up ticket | agent, lead; only on a closed ticket | takes over contact, company, product and the old ticket, not the articles and not the mark that one is missing |
| Article written | lead, also on a closed ticket | takes off `article_missing` and changes nothing else |
| Link a contact | agent, lead; only while a ticket from the form has none | an existing contact, or a new one from what the sender typed |
| Publish, withdraw an article | lead | *Publish* asks for the day to look at it again, which may stay empty |
| Reviewed | lead; only on a published article | notes the time, and asks for the next day or for no further review. Nothing is withdrawn by a day that has come, and nobody is notified |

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
| a colleague logs a customer message on a ticket | its owner |

## AI over the articles

- **What it can find:** published articles, with category, products, version and audience. Drafts and withdrawn ones are not in it.
- **Where it is asked:** the platform's own *Ask AI*, which is on every page. ⛔ No button, menu item or page of our own for it. The app only declares what it can
  find and what it is told about a ticket.
- **What it is told about a ticket:** subject, question, type, product, company and replies. Notes, the reason of a ticket on hold, and what the sender of the form typed about themselves are left out.
- **How it answers** is the platform's: from the articles it found, which it names.
- **What it cannot do:** change a ticket or answer a customer. No button of the app is opened to AI in phase 1.
- **Who sees what:** the platform checks every hit against the rights of the person who asks. When an agent asks on, the AI reads with that
  agent's rights and can reach a note and the reason. The manual says so.
- **Without AI chat,** as on the community edition, *Ask AI* is not there. The ordinary search finds articles by the words in them; search by meaning
  is then reached only by an AI tool of the company, over the platform's MCP server.
- **Search by meaning needs a provider of embeddings,** which an administrator sets up; it works after a restart. Without one, nothing is indexed and nothing is sent anywhere.

## How it is to be built

Points marked *ran* were tried in small apps on 19.1.0 with SQLite; the others were read in the platform's documentation or code. A card that finds it
otherwise says so before it goes on.

1. **Rights on the ticket** (ran)**:** `sharingModel: 'public_read_write'` and object permissions by position; only the lead's set has `allowTransfer`, which
   brings the platform's *Change the owner*. It is offered on a closed ticket too: a test asserts that the lock refuses it. Whether it offers a queue was not tried.
   ⛔ No sharing rule that gives edit rights and no `modifyAllRecords` for the team: people outside the queue could then claim.
2. **The lock** (ran)**:** `closedStates` on `svc_ticket`. `svc_reply.ticket` and `svc_note.ticket` are `master_detail`, or the lock does not reach them. The
   options of `status` are written in the field. Files are not locked by it.
3. **A button runs with system rights, so the lock does not stop it** (ran: one wrote an answer onto a closed ticket)**.** What an answer or a message does to the ticket is in one
   hook on the insert of `svc_reply`: it refuses a closed ticket, and sets the status and the first answer time. It is declared `runAs: 'system'`, or the platform
   drops its write to these read-only fields when the writer is not the system. So the portal and mail get the same
   rules later. Every button checks the status, and who presses it, by itself.
4. **`status` and the times are `readonly: true`** (ran)**.** The platform drops such a value from a direct write without an error, so a test asserts that the
   value did not change. **`stageField: false`** on `svc_ticket` and `svc_article`: without the key the page takes a field named `status` as the stage and
   offers a menu for it.
5. **Nobody in the team has the right to create `svc_reply` or `svc_note` directly.** Otherwise the standard *New* appears beside the buttons. The three
   buttons create them, and the author is the person who pressed.
6. **"Only their own" is a row policy, not a hook** (ran)**:** on update and on delete of `svc_reply` and `svc_note`, `created_by` is the person, in the sets of agent and
   lead. Both objects are `controlled_by_parent`. A hook cannot tell who is an administrator.
7. **"Agents edit only drafts" is a row policy too:** `svc_article.status` and `published_at` are `readonly: true` and written by *Publish* and *Withdraw*. The
   agent's set has a policy on update of `svc_article` that checks for a draft; under `public_read_write` it has to be a `check`, a `using` does not narrow.
8. **The comments of the platform are off** on `svc_ticket`, `svc_reply`, `svc_note` and `svc_article` (`enable: { feeds: false }`; ran: with them on, somebody without any right on
   notes read them, also on a closed ticket). The history of changes shows old and new values; phase 2 tests what a customer finds there.
9. **The default queue names positions,** the only member a package can declare (ran).
10. **The default permission set gives no right on any `svc_` object.** Otherwise an account without a position finds something.
11. **The form is shipped without `sharing`** (ran)**.** One shipped with an address and `enabled: false` stays closed whatever an administrator saves. An action of
    `type: 'form'` opens the same form for the team, so that the build does not report a form nobody uses. The source of such a ticket is set by a hook that knows a visitor
    (`ctx.session.principalKind`).

12. **`svc_product`, `svc_canned_reply` and `svc_article_category` are `public_read_write`** like a company, and the permission sets decide who changes them (ran for
    products). Under `public_read` a record without an owner is changed by its creator alone, so a lead could not correct what another lead made. The name of a product
    is unique in the organization. A product in use is switched off, not deleted, and a closed ticket keeps its product.

13. **"Mine" holds a ticket on hold whose day has come** (ran on PostgreSQL)**:** the owner, the three unsolved statuses, and one group *any of*: open or waiting, or the day
    is today or earlier. ⛔ No job. The day is checked by a validation rule of the field, where `today()` knows the time zone of the organization, and only when it changes.
14. **`status_since` and `follow_up_on` join what the buttons expect when they write,** because the database of the cloud holds no record. Tickets from before `status_since`
    get theirs from an upgrade script of the app, which the platform does not have yet (objectstack-ai/objectstack#48137). ⛔ No filling in when a ticket is opened.

## Not in phase 1

Customers who sign in, mail, a help center, response and solution times, an overview for the lead, ratings, merging tickets, AI that drafts an answer or
suggests a type, and the exchange in one line of time (objectstack-ai/objectstack#47433).

## Done when

1. An agent logs a call from a known customer in three steps: contact, question, save. A new contact can be made on the way.
2. A question from the form goes from sending to solved without leaving the ticket.
3. Two agents claim the same ticket at once on PostgreSQL: exactly one owns it. Somebody outside the queue cannot claim it.
4. An account without a position finds no ticket, reply, note, company, contact, product, article or ready answer: in a list, in search, in a count, by address and over the API.
5. An agent cannot change a reply or note of somebody else, also not over the API.
6. A closed ticket cannot be changed and gets no reply or note, by a button or over the API. A lead can open it again.
7. Search by meaning is tried with a set of questions in both languages, some without an answer and some with articles that look alike. The product owner accepts the share of
   questions whose right article is among the first three. AI chat is tried with the same set in a test environment on the cloud, because this repository has none.
8. AI quotes no article to somebody who may not read it.
9. A ticket on hold leaves *mine* and stands there again on its day, by the time zone of the organization. A message of the customer opens it. It cannot be put back.
10. An exchange entered later moves the ticket only when it is the newest and not before `status_since`. A time in the future is refused, also over the API.
11. A ticket is solved with one confirmation, with or without an article. A lead takes off the mark *article missing* on a closed ticket and can change nothing else there.
12. All of it works on a computer and a phone, in English and Simplified Chinese, with demo data and a manual in both.
