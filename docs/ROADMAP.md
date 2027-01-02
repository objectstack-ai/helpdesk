# Roadmap

A support app for companies whose customers ask by mail, chat and telephone today, and whose answers get lost there. It is built in five phases, and
each ends in a version that can be used for real work.

> **The design of phase 1 is agreed**: [`phases/01`](phases/01/README.md). The designs of phases 2 to 5 are not. Until the product owner has agreed to
> one, its cards are not released to the queue and nobody writes their code ([`AGENTS.md`](../AGENTS.md), *How the app is developed*).

**The table is in the order of the work.** The product owner agreed on 2027-01-02 that response and solution times and the overview come before the portal, and that the
general release follows mail and does not wait for the help center. The cards name the phases by number, so each keeps its number and phase 5 comes in two parts.

| Phase | Content | Done when |
|---|---|---|
| 0 Foundation | repository, rules, checks, an empty app in English and Simplified Chinese | the empty app starts with one command and every check is green |
| 1 Tickets for the team, with AI search | customers, contacts, teams; tickets that the team logs from telephone and chat, and a public form of the platform that makes a ticket; the answers given and internal notes; articles, and AI search over them; notices inside the app. Where the edition has AI chat, an agent asks from the ticket and gets a conclusion with the articles it rests on | a question that came by telephone or the form is logged, answered and closed by the team; AI search names the right article for an agreed set of questions, says so when there is none, and never shows an article the asker may not read |
| 5, first part: times and overview | the time to the first answer and to the solution in working hours, and an overview for the team lead | the team lead sees which tickets are late or about to be, and how the team is doing, without asking anybody |
| 2 Customer portal with sign-in | accounts for invited customers; a portal where they send a ticket, follow it and answer, and read the articles for customers | a customer sends a ticket, the team answers, the customer reads it and answers again; nobody finds a ticket of another company |
| 3 Mail | a mail becomes a ticket, the answer goes back as a mail, and the customer's answer to it lands on the same ticket | a customer who never signs in is helped from the first mail to the last |
| 5, second part: general release | a guide for the first run, the complete manual, the listing in the marketplace for the release that is no beta. Which articles may become public is designed before it, and the listing promises no help center | somebody who has not worked on the app installs it from the marketplace and gets to a first answered ticket with the manual alone |
| 4 Help center without sign-in | articles that anybody can read and search, and a form for a question | a visitor without an account finds an answer, and sees nothing that is not public |

**In phase 1 no customer signs in, and the app sends no mail.** The team gives its answer by telephone or chat and records it on the ticket.

**AI search** finds an article by its meaning. For that the administrator sets up a provider of embeddings. Without one the articles are found by the
ordinary search, and on the community edition, which has no AI chat, no conclusion is written.

**The first release** is a beta in the marketplace, before phase 1 is complete: companies and contacts, and tickets from logging to closing, with answers and
internal notes. It has no public form, no articles and no AI search. Those complete phase 1 in later releases. Times and overview, the
portal and mail follow. Then the general release ends the beta, and the help center comes after it.

In every phase: who may see what, use on a phone, demo data, and a manual in both languages.

**Later:** AI that suggests type and priority.
