# hotservice.ai

The home page and the documentation of HotService, in English (`/`, `/docs`) and in Simplified Chinese (`/zh-Hans`, `/zh-Hans/docs`). Next.js and Fumadocs build
it into plain files in `out/`; no server code runs. It is made like the website of HotERP, as the product owner asked (2027-01-01:
「你应该参考 hoterp 做文档和首页官网」).

```bash
cd apps/site
pnpm install
pnpm dev                   # http://localhost:4013
pnpm build && pnpm check   # what CI runs: builds every page and follows every link
pnpm preview               # http://localhost:4114, the built files as Cloudflare serves them
```

It is a project of its own, with its own lockfile. HotService is installed and built without it.

**Write a text where it belongs, not here.** `scripts/collect.mjs` takes the manual from `src/docs/`, what the app does from `docs/marketplace/`, trying and
installing from the [README](../../README.md), and the release notes from the [changelog](../../CHANGELOG.md). Only the home page (`lib/home/`), the first page
of the documentation (`content/index.md`), and the Chinese of the README and the changelog (`content/`) are written in this directory.
After a new page in `src/docs/` nothing has to be done here. Whoever changes *Try it*, *Install it* or *Work on it* in the README, or the changelog, changes the Chinese here too:
the build stops when a page or a version has none, and when the README has changed since its Chinese was written, and when a text has raw HTML outside code, which the site would leave out without a word. ⛔ It does not notice a changed text of the changelog, of the home page or an old picture.

**The home page** has one layout, `components/home.tsx`, and its texts in `lib/home/en.tsx` and `lib/home/zh.tsx`. A change of one is a change of both. It says only what the app
does today. What it does not do yet stands under *What it covers*; a feature moves from there with the release that brings it. The call it follows is that of the
tickets 000002 and 000024 of the sample data, and what it says about ten agents is the first test of `test/postgres/claim.test.ts`.

**The pictures** in `public/images/` are screens of the running app, never drawn. They show the sample data of `pnpm dev`, signed in as the demo staff. For the Chinese ones
the data was loaded with `OS_SEED_LOCALE=zh-Hans` and the three demo people were given Chinese names. The tickets that nobody has were put back into the queue first,
because of objectstack-ai/objectstack#47605. Take them again when a screen they show has changed. The sample data counts its days back from the moment it is
loaded: load it at a moment that gives ticket 000024 the day the home page names, 31 December 2026 (the server's clock set to 1 January 2027, in the afternoon).

***Preview*** stands beside the logo on every page until version 1.0.

## Publishing

Cloudflare serves the files at hotservice.ai; `wrangler.jsonc` and `public/_headers` say how. The workflow *Publish the website* (`.github/workflows/publish-website.yml`)
builds `main`, checks it and uploads it. It runs only when somebody starts it. What is published is the product owner's to decide (`AGENTS.md`, *What goes to the
product owner*).

The documentation is that of `main`. So publish when the version that people can install is the one on `main`, ⛔ not while the manual describes something that is not released.

**Set up once, in this order:**

1. In the repository, *Settings* → *Environments*: create the environment `website`.
2. Under *Deployment branches and tags* choose *Selected branches and tags* and add the branch `main`. ⛔ Not *Protected branches only*: that looks at branch protection rules,
   and `main` is under a ruleset.
3. Under *Required reviewers* add the product owner, and switch off *Allow administrators to bypass configured protection rules*.
4. In Cloudflare, add hotservice.ai to the account, and make an API token for the first upload, which creates the Worker and its domain: *Admin* on the Workers of this one
   account, *Workers Routes: Edit* on the zone hotservice.ai, and an expiry date of a few days. ⛔ Not the template *Edit Cloudflare Workers*, which gives more.
   ⚠️ Nobody has uploaded with such a token yet: when Cloudflare refuses, add only the permission it names.
5. Only now add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`, to the environment. ⛔ Not to the secrets of the repository: a workflow on any branch can read those.
6. After the first upload, replace the token by one with *Editor* for the Worker `hotservice-site` alone, with an expiry date, and delete the first. An upload that changes no address
   needs no more. One that changes `routes` in `wrangler.jsonc` needs a token like the first again.

The workflow builds and checks in a job that sees no secret, and uploads in a second one that runs no code of the site.
