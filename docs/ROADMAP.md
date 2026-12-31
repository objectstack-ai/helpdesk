# Roadmap

A support app for companies whose customers ask by mail, chat and telephone today, and whose answers get lost there. It is built in four phases, and
each ends in a version that can be used for real work.

> **The design is not final yet.** Until the product owner has agreed to it, the cards of the features are not released to the queue and nobody writes
> their code ([`AGENTS.md`](../AGENTS.md), *How the app is developed*).

| Phase | Content | Done when |
|---|---|---|
| 0 Foundation | repository, rules, checks, an empty app in English and Simplified Chinese | the empty app starts with one command and every check is green |
| 1 Tickets with sign-in | customers, contacts, teams, tickets, replies and internal notes; the team's workspace; a portal where a customer who signs in reads articles, sends a ticket, follows it and answers; notices inside the app | a customer sends a ticket, the team answers, the customer reads it and answers again; nobody finds a ticket of another company |
| 2 Mail | a mail becomes a ticket, the answer goes back as a mail, and the customer's answer to it lands on the same ticket | a customer who never signs in is helped from the first mail to the last |
| 3 Help center without sign-in | articles that anybody can read and search, and a form for a question | a visitor without an account finds an answer, and sees nothing that is not public |
| 4 Ready for the marketplace | response and solution times in working hours, an overview for the team lead, a guide for the first run, the complete manual, the listing in the marketplace | somebody who has not worked on the app installs it from the marketplace and gets to a first answered ticket with the manual alone |

**Phase 1 sends no mail.** An administrator creates the accounts of customers, and a customer sees new answers after signing in.

In every phase: who may see what, use on a phone, demo data, and a manual in both languages.

**After phase 4:** AI that suggests type and priority and drafts an answer.
