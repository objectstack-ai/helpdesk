---
title: Who May Do What
description: The positions of the support team, and how to give one to a person.
order: 1
---

# Who May Do What

Everybody in the support team holds one of two positions. Somebody without a position can sign in, and finds nothing here.

| | Agent | Team Lead | Administrator |
|---|---|---|---|
| Tickets | reads, adds, edits | reads, adds, edits | also deletes those that are not closed |
| Who has a ticket | claims one that nobody has, puts back their own | also gives any ticket to a person or a queue | gives any ticket to a person or a queue, puts back their own; claims only with one of the two positions |
| Answer, note, solve, open a solved one again | any ticket that is not closed | any ticket that is not closed | only with one of the two positions |
| Close a ticket | as a duplicate or as invalid | for any reason | only with one of the two positions, as solved only with Team Lead |
| Open a closed ticket again | no | yes | only with the position Team Lead |
| Create a follow-up ticket | yes | yes | only with one of the two positions |
| Replies and notes | reads all, changes and deletes their own | reads all, changes and deletes their own | changes and deletes all |
| Companies and contacts | reads, adds, edits | reads, adds, edits | also deletes |
| Ready answers | reads, uses | reads, uses, adds, edits | adds, edits, deletes; uses them only with one of the two positions |
| Ticket types | reads | reads | adds, edits, deletes |

The administrator is the one who administers the whole installation. A team lead has no right over people, positions or settings.

An administrator who also answers customers gives themselves the position **Agent** or **Team Lead**. Without one, the buttons to
claim, answer, solve and close are not there. **Change Owner** is, and **Put Back into the Queue** on the administrator's own tickets.

A closed ticket, its replies and its notes are changed by nobody, the administrator included. A ticket that a closed duplicate names cannot be deleted
either, until a team lead opens the duplicate again.

## Give Somebody a Position

Only the administrator can do this.

1. Press the name of the app at the top left and choose **Setup**.
2. For somebody new: under **Users & Organization** open **Users**, press **Create User**, and choose **Agent** or **Team Lead** in the field
   **Position**. Leave **Permission Set** empty, though it has entries of the same names: it lets somebody see the tickets, and not claim one.
3. For somebody who has an account: under **Access & Sharing** open **Positions**, then **Agent** or **Team Lead**, then **Members**, and press
   **Add members**.

Take the position away when somebody leaves the team. What they entered stays. Their tickets stay with them too, until a team lead gives them to somebody
else.

## Queues

Everybody with one of the two positions is in the queue **Support Team**, and every new ticket belongs to it. To keep some tickets for a smaller group,
the administrator adds a queue under **Setup** → **Access & Sharing** → **Work Queues**. A team lead can then give tickets to it. Of the
agents only its members can claim them; a team lead can take any ticket.
