---
title: First Steps
description: What the administrator does after installing, up to the first closed ticket.
order: 0
---

# First Steps

This page is for the administrator. It takes you from the new app to the first closed ticket.

## 1. Set the Time Zone

Press the name of the app at the top left and choose **Setup**. Under **Company Settings** open **Language & Region**. Type the name of your
time zone in **Default timezone**, such as `America/Chicago` or `Europe/Paris`, and press **Save changes**. Until then the times in a ticket may be hours
off.

## 2. Give Positions

Nobody can work on tickets without a position, and neither can you.

1. Go back to the app and open **Tickets**. A line says that nobody holds the positions yet. Press **Assign** in it.
2. Beside **Team Lead** press **Assign to me**.
3. Beside **Agent** press **Choose people**, choose your colleagues and press **Add**.
4. Press **Done**. The page loads again, and the buttons of a ticket are there for you now.

**A colleague has no account yet?** In **Setup**, under **Users & Organization** → **Users**, press **Create User** and choose **Agent** in the field
**Position**. The field **Permission Set** has an entry of the same name. Leave that field empty: it lets somebody see the tickets, and not claim one.

The line goes away when each position has somebody. How to give a position after that, and what each may do, is on the page *Who May Do What*.

**Setup suggests granting “Everybody” to all users?** It does so in two places: under **Installed Apps**, in the **Details** of this app, and under
**Positions**. That permission set gives no right at all, so nobody misses anything without it. Press **Dismiss** in the first place, **Decline** in the second.

## 3. Add Ticket Types

Back in the app, open **Settings** → **Ticket Types**. Three or four types are enough to begin with, such as *Delivery*, *Invoice* and *Repair*.
With the sample data three are already there.

## 4. Log the First Ticket

1. Open **Tickets** and press **New Ticket**.
2. Type a name in **Contact** and choose **Create new**. Enter the telephone number and press **Create**.
3. Enter the subject and the question, and press **Create**. The ticket is yours.
4. Press **Log an Answer** and write what you told the customer. The ticket now waits for the customer.
5. Press **Mark as Solved**.
6. Choose **Close** under the three dots, with the reason **Solved**. Only a team lead can close a ticket as solved.

The ticket is locked now and stands in the list **Closed**.

## 5. Remove the Sample Data

On ObjectOS Cloud the sample data cannot be removed yet.

Did you install the app with sample data on a server of your own? In **Setup**, under **Apps & AI**, open **Installed Apps** and press **Details** beside
the app, which is called HotService there. Choose **Purge sample data** under the three dots.

Do this before your team starts its real work. Records your team added stay. A file added to a sample goes with it. What you only changed in a sample
can go with it: enter what you want to keep as a record of your own, with a name that no sample has. If you changed the **Default language** since the
install, a later version can bring removed sample data back in the new language. Remove it again then.

**Is the sample data in the wrong language?** This too is for a server of your own. First set the **Default language** in **Setup** → **Company
Settings** → **Language & Region** and press **Save changes**. Then purge the sample data as above. Only after that choose **Add sample data** in the
same menu. It is called **Re-seed sample data** there when a sample had to stay for a record of your team. Without purging first you have both sets.
