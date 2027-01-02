# Test kit

Runs the built app the way a customer does (production mode, PostgreSQL, over HTTP) for what `bootStack` cannot show: what happens when several people
act at the same moment, and what a person sees in a browser.

```bash
docker run -d --name helpdesk-test -p 127.0.0.1:5434:5432 -e POSTGRES_PASSWORD=test postgres:17
export TEST_POSTGRES_URL=postgres://postgres:test@localhost:5434/postgres

pnpm test:postgres                      # test/postgres
pnpm exec playwright install chromium   # once
pnpm test:browser                       # test/browser
```

Each test file starts an app of its own on a new database. Both are removed at the end, also when the run is interrupted. ⛔ No file may count on
another one.

```ts
const app = await startApp('objectstack.config.ts');       // build, start, register the administrator
const [agent] = await app.users(1, 'svc_agent');       // signed-in people who hold this position, or none
const answer = await agent.call('GET', '/data/svc_…'); // over HTTP, with this person's own session
await app.stop();
```

- `app.owner` is the administrator: prepare data as the owner, ⛔ never do the work under test as the owner.
- To show what happens when several do the same at once, send the calls of many people in one `Promise.all`. Two callers miss most races.
- `await app.startAnother()` starts a second server on the same build and database.
- The app starts without the sample data (`OS_SEED_LOCALE=none`). `startApp(…, { installed: true })` starts a server without the app, and `app.install()`
  puts the build in as a customer does, with the sample data.
- `app.serverLog()` is what the servers printed: look there when a call fails and its answer does not say why.
- `app.database.query` reads the database directly. ⛔ Never write through it.
- A test that fails once and passes again is a finding, not noise: note the commit on a card before you run it again.

## The database of the cloud

⚠️ **ObjectOS Cloud stores in Turso, over the network, and that database cannot hold a record.** `lockRows` answers 501 there, and in production
`ctx.api.transaction` opens no transaction: each write is stored as it runs, and a refusal afterwards takes none back. PostgreSQL and SQLite hide both. So
a button or a hook that holds a record, or writes twice, is pressed on that database too: `test/cloud.test.ts`, which `pnpm test` runs.

```ts
const app = await bootOnCloudDatabase(false); // test/kit/cloud.ts: true with short transactions, as on staging
```

It is the driver of the cloud on the libSQL engine, in this process. For the same over the network, name an empty libSQL server, a fresh one for each run:

```bash
sqld --http-listen-addr 127.0.0.1:8800 --db-path /tmp/cloud   # libsql-server, from the releases of tursodatabase/libsql
TEST_LIBSQL_URL='libsql://127.0.0.1:8800?tls=0' pnpm exec vitest run test/cloud.test.ts -t 'no transactions'
```
