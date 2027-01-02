# hotservice

## 0.2.0

### Minor Changes

- Every button of a ticket works on ObjectOS Cloud: log an answer or a message, add a note, mark as solved, close, open again, put back, and create a follow-up
  ticket. A closed ticket stays closed when a colleague answers it in the same moment. Once the app is in the marketplace, this
  version installs there with *Install*. If you have 0.2.0-beta.0, install this version over it: your tickets stay.
- 2ce69d1: The lists *Mine*, *To Claim*, *All Unsolved* and *Waiting for Customer* now show when each ticket was logged, on a computer and on a phone, and so does the
  page of a ticket under *Course*. To make room, *Mine* no longer shows the company, *All Unsolved* no longer shows the contact, and *To Claim* no longer shows
  *Name Entered* and, on a phone, the company. On a computer each can be added under *View settings* → *Add column*. *Web Form* is no longer a source to
  choose, because there is no form yet. The manual now says how to log a ticket for a new person of a new company, how to give positions in fewer steps, what
  to do when the sample data is in the wrong language, and that *Activity* goes back 14 days.
- 5748fbb: Your support team can write what was said into a ticket: log an answer or a message of the customer, add an internal note, mark the ticket as solved and
  open it again. The app moves the ticket by itself, and notes when the customer got the first answer. Everybody changes and deletes only what they logged
  themselves. An administrator who wants to answer tickets as well needs the position Agent or Team Lead: give it under Setup → Access & Sharing →
  Positions. Nothing is sent to the customer yet. The manual says how a ticket is answered.
- 1a26271: Your support team can close tickets. Agents and team leads close them as a duplicate or as invalid, and only a team lead closes them as solved. In a
  list on a computer, several are closed at once. Nobody changes a closed ticket, its replies or its notes, the administrator included; files can still be
  added. When the customer asks again, a follow-up ticket takes over the contact. Only a team lead opens a closed ticket again. An administrator without
  the position Agent or Team Lead does not see these buttons: give the position under Setup → Access & Sharing → Positions. There is nothing else to set
  up. The manual has a part on closing.
- d9a1e2d: Your support team can keep companies and contacts, and finds who is calling by name, telephone number or chat account. Give each person in the team the
  position Agent or Team Lead under Setup → Access & Sharing → Positions: without one, an account finds nothing in the app. The administrator keeps the
  ticket types. On a computer the manual is behind the question mark at the top right, in English and Simplified Chinese.
- 43da732: This is a beta. In the list of apps it is called Customer Service, in Chinese 客服中心. An install brings sample data in English or Simplified
  Chinese: three companies, five contacts, three ticket types and thirty tickets with answers and notes. For Chinese, set the default language of your
  company before you install. On a server of your own, remove the sample data under Setup → Installed Apps → Details with Purge sample data: the
  records your team entered stay, and a file added to a sample goes with it. On ObjectOS Cloud it cannot be removed yet: leave Include sample data unticked. The manual begins with *First Steps*, which leads the administrator from the new app to the
  first closed ticket.
- 23d63bf: Your support team can log tickets, claim the ones nobody has, put them back, and work from lists of their own, waiting, solved and closed tickets.
  Everybody with the position Agent or Team Lead is in the queue Support Team, so there is nothing to set up. Only a team lead or the administrator gives
  a ticket to another person or queue. To keep some tickets for a smaller group, add a queue under Setup → Access & Sharing → Work Queues. The manual has
  a page on tickets.

## 0.2.0-beta.0

### Minor Changes

- This is the first beta. In the list of apps it is called Customer Service, in Chinese 客服中心. An install brings sample data in English or Simplified
  Chinese: three companies, five contacts, three ticket types and thirty tickets with answers and notes. For Chinese, set the default language of your
  company before you install. On a server of your own, remove the sample data under Setup → Installed Apps → Details with Purge sample data: the
  records your team entered stay, and a file added to a sample goes with it. On ObjectOS Cloud it cannot be removed yet: leave Include sample data
  unticked. The manual begins with *First Steps*, which leads the administrator from the new app to the
  first closed ticket.
- 5748fbb: Your support team can write what was said into a ticket: log an answer or a message of the customer, add an internal note, mark the ticket as solved and
  open it again. The app moves the ticket by itself, and notes when the customer got the first answer. Everybody changes and deletes only what they logged
  themselves. An administrator who wants to answer tickets as well needs the position Agent or Team Lead: give it under Setup → Access & Sharing →
  Positions. Nothing is sent to the customer yet. The manual says how a ticket is answered.
- 1a26271: Your support team can close tickets. Agents and team leads close them as a duplicate or as invalid, and only a team lead closes them as solved. In a
  list on a computer, several are closed at once. Nobody changes a closed ticket, its replies or its notes, the administrator included; files can still be
  added. When the customer asks again, a follow-up ticket takes over the contact. Only a team lead opens a closed ticket again. An administrator without
  the position Agent or Team Lead does not see these buttons: give the position under Setup → Access & Sharing → Positions. There is nothing else to set
  up. The manual has a part on closing.
- d9a1e2d: Your support team can keep companies and contacts, and finds who is calling by name, telephone number or chat account. Give each person in the team the
  position Agent or Team Lead under Setup → Access & Sharing → Positions: without one, an account finds nothing in the app. The administrator keeps the
  ticket types. On a computer the manual is behind the question mark at the top right, in English and Simplified Chinese.
- 23d63bf: Your support team can log tickets, claim the ones nobody has, put them back, and work from lists of their own, waiting, solved and closed tickets.
  Everybody with the position Agent or Team Lead is in the queue Support Team, so there is nothing to set up. Only a team lead or the administrator gives
  a ticket to another person or queue. To keep some tickets for a smaller group, add a queue under Setup → Access & Sharing → Work Queues. The manual has
  a page on tickets.
