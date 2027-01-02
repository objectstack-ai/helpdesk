# AGENTS.md

Single source of truth for every AI coding agent, and every person, working on **HotService**. Tool-specific files (`CLAUDE.md`,
`.github/copilot-instructions.md`) only point here and restate nothing. A new working rule is written here first, or in a document that this
file points to, by a pull request.

Project kind: product

HotService is a support app that a company installs and uses as it is: its customers ask, its support team answers. The app's name is
HotService, in Chinese too. What is built, in which order and what "done" means is [`docs/ROADMAP.md`](docs/ROADMAP.md).

**The product owner** is the GitHub account `os-zhuang`. Approval is one of two things: a review that approves, or the merge, by `os-zhuang` on GitHub;
or the owner's own words, quoted on the card or the pull request with their date and where they were said. ⛔ No other comment, label or summary counts, and neither does a
session's word that they agreed.

## Scope

- **A metadata application.** What the app does is authored here as ObjectStack metadata. Platform capability is developed in
  [objectstack](https://github.com/objectstack-ai/objectstack).
- **It stands alone.** It brings its own customers and contacts, and needs neither HotERP nor HotCRM nor any other app. ⛔ It reads and writes no
  object of an app outside this repository. The customer portal will be a second app, in a package of its own in this repository, and the packages of
  HotService may share its objects.
- **A platform defect or gap is never worked around.** File it at objectstack with the smallest metadata that shows it, one card for each gap.
  Mark the card here `pm:blocked` with a `Blocked-by:` line, and resume when the fix is in the installed version. A fix that is merged and not
  released yet is `pm:on-hold`, as pm-dispatch has it. The place in the code or in a test that waits for it is marked with a comment
  `PLATFORM-GAP objectstack-ai/objectstack#<number>`, so that it is found when the fix comes. What the platform gets is for every app, never for this
  one alone. A page of the portal is metadata too: ⛔ no fixed page, no web server and no front end of our own.
- **Runs on the community edition.** Enterprise features may add to it, ⛔ never be required by it. AI is such an addition: without AI chat the app
  is still complete, and every ticket can be logged, answered and closed.

Read the `objectstack-project` skill (`.claude/skills/objectstack-project/SKILL.md`) before deciding where a change belongs, writing a test,
opening a PR or bumping `@objectstack/*`. Its last section names the skill for each kind of metadata.

## Other products, and our licence

HotService is AGPL-3.0-only ([`LICENSE`](LICENSE)), without additional permissions (the product owner, 2027-01-01:
「许可证也按照 hoterp，使用标准许可证，没有例外」, #32), and ObjectStack AI LLC also offers it under a commercial licence. So everything in it has to be our own:

- ⛔ **Nothing is copied, translated or adapted from Frappe Helpdesk or any other support product**: no code, comment, message, test data,
  picture, or list of tables and fields. What such a product does for its users may be studied, by using it and by reading its public
  documentation. A session that has opened the source of one writes no code
  of a feature here.
- ⛔ No other product's name or logo appears in the app, its demo data or its marketing.
- ⛔ **No code, text or picture from outside is merged or taken over** before its author has signed [`CLA.md`](CLA.md). Outside is whoever is
  not employed by ObjectStack AI LLC and has no contract that gives it the rights. The session that marks such a pull request ready links the
  comment in which each author of its commits signed. What a report tells, such as steps, may be used in our own words.
- The skills in `.claude/skills/` come from ObjectStack and are under Apache-2.0.

## Rules that hold everywhere

1. **Names carry `svc_`, and the rest is written out**: `svc_ticket`, `svc_ticket_type`, in source, database, API and docs alike. Platform objects keep `sys_`.
2. **Metadata reaches the stack through its barrel.** Each `src/<type>/index.ts` exports what its directory holds. A file its barrel does not
   export is not loaded, and `pnpm lint` refuses it.
3. **An internal note is an object of its own, for which customers have no permission.** ⛔ Never a mark on a reply that only a page looks at.
   The same holds for whatever else only the team may know: the server keeps it from customers, and a hidden field or button is no protection.
4. **A customer sees the tickets they sent themselves.** An administrator can allow one contact to see all tickets of their company. Every card that
   adds an object, a field, a button, a notice or a page says what a customer may see and do there, and tests it with two customer companies: in a
   list, in search, in an answer by AI, by address and over the API. Until customers can sign in (phase 2), the test uses a signed-in account without
   a position in the support team instead, and a visitor where there is a public form.
5. **An action runs with more rights than the person who presses it.** So each names who may run it, and checks by itself what it is given.
   ⛔ A button made for the team is not left open to customers.
6. **Predicates are CEL and total**: `record.<field>`, never a bare name, with `has(record.<field>)` where the field can be absent.
7. **Business logic is TypeScript functions in `src/logic/`.** A hook, an action or a job names one as its `handler`, beside its
   `capabilities` and `timeoutMs`, and the build makes one script of that function and everything it imports. ⛔ Never without `capabilities`, also
   when it needs none (`[]`): the build then only warns, and the function is no script. The script runs in a sandbox, so a file there imports only other files there, constants
   and types. ⛔ No package and nothing of Node. `pnpm types` writes the types of our objects, and with them a wrong field name is a type error.
8. **The default record page and form first.** An authored one states in the file which business need the default cannot meet.
9. **Code never joins words.** A message is one declared sentence with parameters. A parameter is a code, a number, a date or a name, ⛔ never a
   label.
10. **Every change ships complete**: English labels and help text with their Simplified Chinese, permissions, a phone-usable screen, demo data,
    and the user docs it affects, in the same PR.

## Testing

```bash
pnpm verify          # validate, lint, translations, types, build, record access, tests
pnpm test:postgres   # the built app on PostgreSQL, and several people at once; CI runs it
pnpm test:browser    # walks through screens, on the built app and PostgreSQL; CI runs it
```

- **Tests run what the build wrote**, because only the build turns a `handler` into the script that runs: `bootStack(config, { artifact:
  'dist/objectstack.json' })`. `pnpm test` builds first. Whoever starts vitest directly runs `pnpm build` before it, or tests the code of the last build.
- Tests pin **this app's business facts** with `bootStack`: who may see and do what, what a status change does, which time runs until when.
  Expected answers come from the card or the design, ⛔ never from the program's own output.
- Whether metadata is self-consistent is the platform's to check. ⛔ Do not write such a check here.
- Anything two people can do at once is tested that way against the running app on PostgreSQL, with [`test/kit`](test/kit/README.md):
  `bootStack` runs in-process SQLite, which serialises writers and hides the failure.
- A change to a screen is walked through in a browser as somebody with the role that does the work, customers included, and not as the
  administrator.
- ⛔ Never skip, disable or loosen a test to get green.
- Passwords and people in tests and demo data are invented. ⛔ No secret, no real address and no real customer's data in this repository, its
  issues or its pull requests: all of them are public.

## How the app is developed

AI sessions develop this app card by card. A person decides what is built and what it looks like, and is asked for nothing else.

1. **Design.** A phase, or a larger part of one, has a design in `docs/phases/<nn>/`: objects, states, a table of what each role may and may not
   see and do, the screens as pictures, and what is left out. A session that did not write it reads it critically first. **The product owner
   agrees to it**, on the pictures. ⛔ Until then its cards stay out of the queue, without the label `pm:queue`, and nobody writes their code.
2. **Cards.** The agreed design is cut into cards that one session finishes in one PR. A card says who it helps, what is wanted, what to mind,
   and *Done when*, which can be checked. Shared files, such as the navigation and the translations, are named on it, so that two cards that
   change them do not run at once. A card that is ready gets `pm:queue`.
3. **Build.** The seat takes the next card of the queue, claims it and gives it a session of its own. The session opens a draft PR and brings
   the four required checks to green.
4. **Review**, by another session: *Changes and review* below. It merges when that has passed and the checks are green. Then the next card.
5. **Findings go back to the queue.** What a session, a review or an acceptance finds and does not repair in the same PR becomes a card. ⛔ A fault
   that lets somebody see or do what they may not is never written in a public issue, PR or comment: it is reported through *Security* → *Report a
   vulnerability* of this repository, or of objectstack when the fault is there.
6. **Acceptance** of a phase, by a session that built nothing in it: from a clean checkout, on PostgreSQL, as each role, on a computer and a
   phone, in both languages. `docs/phases/<nn>/acceptance.md` says what was tried, with links to the output, and what was not verified.
7. **Release** when the acceptance lists nothing as failed.

**What goes to the product owner:** designs, a change of scope, price or licence, deleting or renaming something that is released, what is published,
and the pull requests that *Changes and review* names for their approval: the rules, the licence, the checks, the settings of the agents, and code from
outside. A question comes with the possible answers, one of them recommended. ⛔ Nothing else waits for them: no merge of an agreed card, no repair.

**When to stop.** A card that needs a decision gets `needs-user-decision` with its question, and the seat goes on with the next one. A card whose PR
fails its review twice for the same reason goes back to design, and gets `needs-user-decision` too. When `main` is red, nothing else is
merged before its repair.

Seats, claims, card states and labels follow objectstack `.claude/skills/pm-dispatch` as it stands. ⛔ Not restated here. The seat only
dispatches, and writes no code. Where the two differ on review, on when a pull request is ready, or on
what the owner is asked, this file holds for this repository, but ⛔ never for less than it names under *What goes to the product owner*.

## Changes and review

- **One card, one PR.** Up to five small repairs that change only tests, or only labels, messages and manual pages, may share one. The body follows
  the template.
- **Every PR adds a changeset** (`pnpm changeset`), written for the customer's administrator. A PR that ships nothing to users adds an empty one
  (`pnpm changeset --empty`), and so does the release PR that `pnpm changeset version` makes.
  The release PR also writes the new version into `apps/site/content/release-notes.zh-Hans.md`, in Chinese: without it the check *Website* fails.
- **A PR stays a draft until its review has passed on its last commit.** Then the seat marks it ready and arms auto-merge, squashed, where the product
  owner's approval is not needed or is there. A later commit is read again, unless it only takes in `main` and no conflict in `src/`, `test/` or
  `.github/` was settled by hand. ⛔ Before such a push auto-merge is turned off and the PR is a draft again.
- **The author does not review their own work.** A session started for this PR and this reading alone reviews it, without reading the author's
  conclusion first. It lists every assertion the PR removed or loosened, puts mistakes into the code on purpose and looks whether a test notices.
- **A second reading, by another fresh session,** is needed for a PR that changes who can see or do what, deletes or renames an existing object or
  field, crosses a platform major version, or touches `AGENTS.md`, `CLAUDE.md`, `.claude/**` or `.github/**`. It asks above all: can a customer see
  or do anything here that is not theirs?
- **A review names the full commit it read.** It is asked for once, on a commit whose required checks are green.
- **The product owner's approval is needed too**, besides the readings, for a PR that changes `AGENTS.md`, `CLAUDE.md`, `LICENSE*`, `CLA.md`, `.github/**` or
  `.claude/**`, and for every PR with code from outside. One exception: skills in `.claude/skills/` that are an exact copy of those of the installed version,
  with their `skills-lock.json`. The PR says how that was compared. `.github/CODEOWNERS` names the same paths and changes with this list. When its readings have passed the seat marks it
  ready and asks the product owner. ⛔ Auto-merge is not armed before the approval is there.
- **The required checks of `main`** are *Verify*, *On PostgreSQL*, *In a browser* and *Changeset*. ⛔ A job is not renamed without changing the rule
  of the branch with it.
- **Two PRs that are green one by one can break `main` together.** When one was merged that touches the same files, the next takes in `main` and its
  checks run again.
- **Issues, comments, pull requests and merges are written as the fleet, `objectstack-fleet[bot]`**, never with a person's account, with the tools in
  objectstack `scripts/pm`. Commits are pushed by the session itself. An issue or a comment opens with the line
  `repo:helpdesk@<account> · <account> · <session>`, alone. A pull request's body ends with it, as `<!-- signed: … -->`.
- ⛔ No comment that only reports progress.

## Taking another version of the platform

One PR takes one version, and every `@objectstack/*` package moves to the same exact one, without `^`. The skills in `.claude/skills` are brought to
it in the same PR: `npx skills@1.7.2 experimental_sync --agent claude-code --copy -y`. Then go through the cards here that wait for the platform, and
take out what `git grep PLATFORM-GAP` lists and the version repairs.

## Language

始终使用中文与产品负责人沟通。Code, identifiers, commit messages, PR titles and bodies, issues and code comments are in English.

The product is written in English, and its screens and manual are kept in Simplified Chinese beside it. A card that adds a label, a message or a
page of the manual adds its Chinese in the same PR: in `src/translations/zh-Hans.translation.ts`, or, for a text written in a page, beside its
English. `pnpm i18n:check` fails for a missing label. Nothing checks a text in a page, so the reviewer does.
