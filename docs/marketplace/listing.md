# HotService

**Customers call, write in a chat and send mails. HotService keeps every question in one place until it is answered.**

This is a beta. It is for the support team inside your company: your team logs the questions, works on them and closes them.

## What your team does with it

- **Logs a ticket while the customer is on the telephone.** The last four digits of the number find the contact. Each ticket gets a number that the
  customer can name later.
- **Sees what waits.** Lists show my tickets, tickets to claim, everything unsolved, tickets that wait for the customer, and what is solved or closed.
- **Shares the work.** An agent claims a ticket that nobody has, or puts it back. A team lead gives it to another person or to a queue.
- **Writes down what was said.** Answers and the customer's messages stand in the ticket with time and channel. Internal notes stand apart from them.
  What the team says again and again is a ready answer: an agent chooses it and adds a word, or nothing.
- **Finishes it.** A ticket is solved, then closed as solved, duplicate or invalid. A closed ticket is locked. When the customer asks again, a follow-up
  ticket names the one before.
- **Knows who asks.** Companies and contacts each show their tickets.

It works on a computer and on a phone, in English and in Simplified Chinese.

## What it does not do yet

- It sends nothing to the customer and receives no mail. Your team answers by telephone, chat or mail as today, and logs the answer in the ticket.
- Customers cannot sign in, and there is no form for them.
- There are no help articles, no search in articles and no response times or reports.

These may come in later versions. Please do not install this version for one of them.

## Who may do what

| | Agent | Team lead | Administrator |
|---|---|---|---|
| Log tickets, add companies and contacts | yes | yes | yes |
| Answer, add notes, mark as solved | yes | yes | with one of the two positions |
| Claim a ticket | when nobody has it | any ticket | with one of the two positions |
| Give a ticket to somebody else | no | yes | yes |
| Close a ticket | as duplicate or invalid | for any reason | with one of the two positions, as solved only with Team Lead |
| Open a closed ticket again | no | yes | with the position Team Lead |
| Write ready answers | no | yes | yes |
| Ticket types, people and positions | no | no | yes |

Somebody in your company without one of the two positions finds no ticket, company or contact.

## After you install it

In the list of apps it is called **Customer Service**.

1. Open **Setup** and set your time zone.
2. Give yourself and your colleagues the position **Agent** or **Team Lead**. Without one of them nobody can answer, solve or close a
   ticket, not even you as the administrator.
3. Add your ticket types, and log the first ticket.

The manual leads you through it: on a computer, press the question mark at the top right, choose *This app's docs* and open *First Steps*.

The installation suggests granting *Everybody* to all signed-in users. It gives no right to anything, so you can dismiss it.

**With sample data** you get three invented companies, five contacts, three ticket types, three ready answers and thirty tickets in every state, with answers and notes. All
tickets belong to you at first. An install on a server of your own always brings it.

- **Its language** is chosen when you install. For Simplified Chinese, set that first as the **Default language** of your company, under **Setup** →
  **Company Settings** → **Language & Region**, and press **Save changes**. As long as nobody has saved one there, the one saved in your own preferences
  counts. In all other cases the data is in English, whatever the language of your browser.
- **On ObjectOS Cloud the sample data cannot be removed yet.** Leave *Include sample data* unticked there, unless you only want to look around.
- **To remove it on a server of your own**, open **Setup** → **Installed Apps**, press **Details** beside HotService, and choose **Purge sample data** under
  the three dots. Do this before your team starts its real work. Records your team added stay. A file added to a sample goes with it. What you only
  changed in a sample can go with it: enter what you want to keep as a record of your own, with a name that no sample has. If you changed the
  **Default language** since the install, a later version can bring removed sample data back in the new language. Remove it again then.

**Without sample data** every list is empty, and there are no ticket types yet.

HotService needs no account at another service and no key.

## Help and source

HotService is open source under AGPL-3.0-only. Tell us what is wrong or missing in an [issue](https://github.com/objectstack-ai/helpdesk/issues). Report a
security problem only in private: *Security*, then *Report a vulnerability*, in the same repository.
