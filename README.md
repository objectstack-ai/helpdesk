# HotService

**An open-source support app: your team keeps every question of a customer in one place until it is answered.**

> **This is a beta.** Your support team logs tickets, shares them, writes down each answer and closes them. Customers cannot sign in yet, the app sends and
> receives no mail, and there are no help articles. What it does, for the administrator who installs it: [English](docs/marketplace/listing.md),
> [简体中文](docs/marketplace/listing.zh-CN.md).

Built on [ObjectStack](https://github.com/objectstack-ai/objectstack). The whole application is readable definitions, so you, or your AI agent, can
change it. It stands alone and needs no other app.

What comes, and in which order: [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Try it

You need Node.js 24 and [pnpm](https://pnpm.io) 10.

```bash
git clone https://github.com/objectstack-ai/helpdesk.git
cd helpdesk
pnpm install
pnpm dev
```

Open <http://localhost:4022/_console/>. The terminal shows how to sign in. The screens are in English or Simplified Chinese, as your browser is.

The development server has loaded three made-up companies with their contacts, three ticket types, three ready answers, and thirty tickets with
answers and notes.
`OS_SEED_LOCALE=zh-Hans pnpm dev` loads them in Chinese, on an empty database. Besides the administrator you can sign in as an agent,
`maya.collins@example.com` or `ben.archer@example.com`, and as the team lead, `ruth.delaney@example.com`, with the password the terminal shows.
The tickets that nobody has are with the administrator at first. The team lead can put them back into the queue.

On a computer the manual is behind the question mark at the top right: *This app's docs*.

## Install it

HotService is in the marketplace of ObjectStack. You install it as the administrator of your system, which runs in version 19 of ObjectStack:
on [ObjectOS Cloud](https://cloud.objectos.ai), or on a server of your own. [Self-hosting](https://objectstack.ai/docs/deployment/self-hosting) says how to run one.

1. Do you want the sample data in Simplified Chinese? Then first set the default language of your company, under **Setup** → **Company Settings** →
   **Language & Region**, and press **Save changes**. As long as nobody has saved one there, the one in your own
   preferences counts. In all other cases the sample data is in English.
2. Open **Setup** → **Browse Marketplace**, and choose HotService.
3. On ObjectOS Cloud press **Install to cloud…**, leave *Include sample data* unticked unless you only want to look around, because it cannot be removed
   there yet, and press **Install**. On a server of your own press **Install**, and **Install** again. If it says that the app loads at the next start,
   start the server again.

What to do after that is on the page [*First Steps*](src/docs/svc_manual_first_steps.md) of the manual.

### Without the marketplace

A server of your own can also take the app from [its repository](https://github.com/objectstack-ai/helpdesk), for example with your changes in it.
Get the repository with its packages onto your computer: `git clone`, `cd helpdesk` and `pnpm install`, as under *Try it*. `pnpm build` writes the app
into one file, `dist/objectstack.json`. Set the default language first, as in step 1 above. Then install the file into your server, as its administrator:

```bash
pnpm exec objectstack package install dist/objectstack.json --url https://your-server.example.com --email you@example.com --password …
```

### The sample data, and uninstalling

On a server of your own the sample data always comes with the app, without the people above: every ticket belongs to who installed it.

To remove it there, open **Setup** → **Installed Apps**, press **Details** beside HotService, and choose **Purge sample data** under the three dots.

Do this before your team starts its real work. Records your team added stay. A file added to a sample goes with it. What you only changed in a sample
can go with it: enter what you want to keep as a record of your own, with a name that no sample has. If you changed the **Default language** since the
install, a later version can bring removed sample data back in the new language. Remove it again then.

To uninstall the app, open **Setup** → **Installed Apps**. Every record stays in the database, the samples too: remove the sample data first.

A server that starts the file by itself (`pnpm start`) loads the sample data too, and there it cannot be removed. Start it with `OS_SEED_LOCALE=none` each
time, and it stays empty. Every start then prints *Boot seed refused* and tells you to unset the setting. That is expected: leave it set, or the sample
data loads.

## Work on it

Read [`AGENTS.md`](AGENTS.md) first: it holds the rules for people and AI agents alike.

```bash
pnpm verify          # validate, lint, translations, types, build, record access, tests
pnpm test:postgres   # the built app on PostgreSQL
pnpm test:browser    # the built app in a browser
```

The last two need a PostgreSQL server: see [`test/kit`](test/kit/README.md).

How a version gets to the marketplace: [`docs/PUBLISHING.md`](docs/PUBLISHING.md).

Tell us how your support works, or what is missing, in an [issue](https://github.com/objectstack-ai/helpdesk/issues). For anything larger than a repair,
open one before you write code. Before we merge a change from outside, its author agrees to the [contributor agreement](CLA.md): you keep your
copyright, and ObjectStack AI LLC may offer your change under its commercial licence too.

⚠️ Do not copy from other support products, neither code nor texts nor pictures.

**A security problem** is never reported in a public issue. Use *Security* → *Report a vulnerability* of this repository.

## License

HotService is licensed under [AGPL-3.0 only](LICENSE). Copyright (C) 2026 ObjectStack AI LLC. The text of the licence decides. For other terms there is a
commercial licence: [sales@objectstack.ai](mailto:sales@objectstack.ai). HotService comes without any warranty, to the extent the law permits (AGPL
sections 15 and 16).

The skills in `.claude/skills/` come from [ObjectStack](https://github.com/objectstack-ai/objectstack) and are under Apache-2.0.
