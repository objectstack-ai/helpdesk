# Helpdesk

**An open-source support app: your customers ask in one place, your team answers there, and nothing gets lost.**

> **Not ready to use yet.** The app is being built: today it holds companies, contacts and ticket types, and no tickets. *Helpdesk* is a working name.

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

The development server has loaded three made-up companies with their contacts, and three ticket types. `OS_SEED_LOCALE=zh-Hans pnpm dev` loads them in
Chinese, on an empty database. Besides the administrator you can sign in as an agent, `maya.collins@example.com` or `ben.archer@example.com`, and as the
team lead, `ruth.delaney@example.com`, with the password the terminal shows. A company that installs the built app starts empty, without these people.

On a computer the manual is behind the question mark at the top right: *This app's docs*.

## Work on it

Read [`AGENTS.md`](AGENTS.md) first: it holds the rules for people and AI agents alike.

```bash
pnpm verify          # validate, lint, translations, types, build, record access, tests
pnpm test:postgres   # the built app on PostgreSQL
pnpm test:browser    # the built app in a browser
```

The last two need a PostgreSQL server: see [`test/kit`](test/kit/README.md).

Tell us how your support works, or what is missing, in an [issue](https://github.com/objectstack-ai/helpdesk/issues). For anything larger than a repair,
open one before you write code. Before we merge a change from outside, its author agrees to the [contributor agreement](CLA.md): you keep your
copyright, and ObjectStack AI LLC may offer your change under its commercial licence too.

⚠️ Do not copy from other support products, neither code nor texts nor pictures.

**A security problem** is never reported in a public issue. Use *Security* → *Report a vulnerability* of this repository.

## License

Helpdesk is licensed under [AGPL-3.0 only](LICENSE), with the [Helpdesk Exception](LICENSE-EXCEPTION.md). Copyright (C) 2026 ObjectStack AI LLC.
You may run it in your own company and change it for your own business without offering its source to those who use it. Whoever hands Helpdesk to
others, changed or not, does so under the AGPL, source included, and whoever hosts a changed one for unrelated customers offers its source to its
users. Your own apps beside it stay yours, as long as nothing in them is copied, translated or adapted from Helpdesk and they replace none of its
items. The two texts decide. For other terms there is a commercial licence: [sales@objectstack.ai](mailto:sales@objectstack.ai). Helpdesk comes
without any warranty, to the extent the law permits (AGPL sections 15 and 16).

The skills in `.claude/skills/` come from [ObjectStack](https://github.com/objectstack-ai/objectstack) and are under Apache-2.0.
