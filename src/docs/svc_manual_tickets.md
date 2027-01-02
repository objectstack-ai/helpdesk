---
title: Tickets
description: How to log a call, claim a ticket, answer, solve and close it, and find one again.
order: 2
---

# Tickets

A ticket is one question of a customer. It gets a number of six digits, which never changes. Read it to the customer: whoever takes the next call finds
the ticket by it.

## Log a Call

1. Open **Tickets** and press **New Ticket**. On a phone it is the round button with the plus.
2. Choose the **Contact**: type a part of the name, or the last four digits of the number that calls.
3. Enter the **Subject** in a few words and the **Question** as the customer asks it, and press **Create**.

The ticket is yours from then on. Its company follows from the contact. Priority, type and source can be changed before or after.

**Somebody new is calling?** Type the name in **Contact** and choose **Create new**. Enter the telephone number, press **Create**, and go on with the
ticket where you were.

<!-- PLATFORM-GAP objectstack-ai/objectstack#47884: a company added from within a new ticket takes the window of the contact away. -->
**Their company is new too?** Add the contact before the ticket. Open **Contacts**, press **New Contact**, and enter the name and the telephone number.
Type the company in **Company**, choose **Create new** and press **Create**. Press **Create** for the contact as well, and then log the ticket. Do not add a
company from within a new ticket: the contact would be lost.

## Import Tickets

On a computer, press **Import** above the list of tickets to bring them in from a file. Import the contacts first.

<!-- PLATFORM-GAP objectstack-ai/objectstack#48381: an import drops the status and says only that the ticket was created. -->
**The status is not taken over.** Every imported ticket is open, whatever the file says, and the app does not tell you. So leave out of the file what is
done already. Is a finished ticket in the app now? Open it and press **Mark as Solved**. To close it, go on as under *Close a Ticket*.

## Claim a Ticket

The list **To Claim** holds the tickets that nobody has. Open one and press **Claim**. When a colleague was faster, an agent is told so, and the ticket
stays with the colleague. For a team lead **Claim** always works: it takes the ticket, also from somebody who was faster.

The list also shows tickets that wait in the queue of a smaller group. An agent outside that group cannot claim them.

Cannot go on with it? Choose **Put Back into the Queue** under the three dots. Nobody has the ticket then, and a colleague can claim it. Only the one who
has a ticket can put it back, and only while it is open or waits for the customer. A team lead can do it for everybody.

## Answer a Ticket

Answer the customer first, by telephone, chat, mail or in person. The ticket shows the telephone number and the chat account of the contact. Then write into
the ticket what was said. The app sends nothing to the customer.

| Button | When | The ticket then |
|---|---|---|
| **Log an Answer** | You answered the customer. | waits for the customer |
| **Log a Customer Message** | The customer called back or wrote again. | is open |
| **Add a Note**, under the three dots | Something for the team only. | stays as it is |
| **Mark as Solved** | The question is done. The customer may still come back to it. | is solved |
| **Open Again**, under the three dots of a solved ticket | It is not done after all. | is open |

- The same answer as so often? Choose it in **Ready Answer** instead of typing it. The page *Ready Answers* says more.
- Choose the **Channel**: telephone, chat, mail or in person. The app notes the time.
- You answered, and there is still something to do for you? Tick **Still ours to do**. The ticket then stays open.
- You can do this on the ticket of a colleague too. It stays with the colleague.
- Somebody has to have the ticket before it is answered or solved. Press **Claim** first when nobody has it.
- On a phone, some of these buttons are under the three dots.

What was said is under **Replies** in the ticket, the latest first. Press a line to read all of it. Notes are under **Internal Notes**, and no customer sees
them.

Something wrong in your reply or note? Change its text or its channel, or delete it. You can only do this with your own, and only until the ticket is closed.
It changes nothing about where the ticket stands: when a reply was logged by mistake, set that right with one of the buttons.

## Close a Ticket

Close a ticket when nobody has to do anything about it any more. Nothing closes by itself. Choose **Close** under the three dots, and then the reason:

| Reason | When | Who |
|---|---|---|
| **Solved** | The question is done for good. | only a team lead |
| **Duplicate** | Another ticket asks the same. Choose that one in **Duplicate Of**. | agent and team lead |
| **Invalid** | Spam, or not a question for the team. | agent and team lead |

<!-- PLATFORM-GAP objectstack-ai/objectstack#48411: behind a long subject the dropdown shows neither contact nor time. -->
- You can close any ticket that is not closed yet, also one of a colleague or one that nobody has.
- Leave **Duplicate Of** empty for the other two reasons. A ticket that is itself closed as a duplicate cannot be chosen there: choose the one that it
  repeats. While a closed duplicate names a ticket, that ticket cannot be deleted.
- Not sure which ticket is repeated? Press **Browse all records** in **Duplicate Of**: the table shows the contact and the time of each ticket.
- To close several at once, tick two or more in a list and press **Close** in the bar below it. Choose the reason, then press **Next** and **Run**. The app
  says for each ticket whether it was closed. Duplicates are closed one by one. On a phone a list has no boxes to tick: close one ticket at a time there.

**A closed ticket is locked.** Nobody changes or deletes it, its replies or its notes, and nobody adds any. **Attachments** are
not locked: you can still add files, and remove the ones you added.

**Who else asked the same?** A ticket lists under **Duplicates** the tickets that were closed because they repeat it, with the contact and the telephone number of
each. So you can call everybody back when the question is solved.

**The customer asks again?** Open the closed ticket, choose **Create a Follow-Up Ticket** under the three dots, and enter the subject and the question. The
new ticket is yours. It has the contact of the closed one, with the company that the contact belongs to now, and names the closed one as its previous
ticket. The closed ticket lists it under **Follow-Up Tickets**. When the closed ticket has no contact, log a new ticket instead.

A list whose name does not fit beside the others is under **More**, at the end of their row.

**Closed by mistake?** A team lead chooses **Open Again** under the three dots. The ticket is open then, and its solved time, its closing time, the reason
and **Duplicate Of** are cleared. **Activity** still shows them for 14 days.

**How often did an answer not hold?** Under **Timeline**, **Opened Again** counts how often the ticket was solved or closed and then opened again, with the
button or by a customer message, and **First Solved At** keeps when it was solved for the first time.

## Give a Ticket to Somebody Else

Only a team lead or the administrator can do this. Choose **Change Owner** under the three dots, then **A person** or **A queue**. **Support Team** is the
queue of everybody in the team. Queues of your own are listed in the field **Queue**.

## The Lists

Press the name of the list above the table to choose another one.

| List | What is in it |
|---|---|
| Mine | What you have to work on. This list opens first. |
| To Claim | What nobody has yet. |
| All Unsolved | What the whole team has to work on. |
| Waiting for Customer | What was answered and waits for the customer. |
| Solved, Closed | What is done, the latest first. |

The first four lists show the most urgent first, and then the oldest. **Created At** says since when a ticket waits. To find one ticket, press the
magnifying glass and type its number, or a word of the subject or the question.

<!-- PLATFORM-GAP objectstack-ai/objectstack#48409: search does not reach the name of a related record. -->
**You only know who asked?** This search does not find the name of a contact or a company. Open the contact or the company and look under **Tickets** there.

## What You Cannot Change

- **Status, times, Opened Again and the reason for closing** are written by the app.
- **A closed ticket** is changed by nobody, and takes no reply and no note. Only a team lead can open it again.
- **Who a reply is from, and its time**, are written when you log it.
- **The company** is always that of the contact. When you choose another contact, it changes as soon as you save.
