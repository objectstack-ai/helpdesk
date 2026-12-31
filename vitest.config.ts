import { configDefaults, defineConfig } from 'vitest/config';

// `pnpm test` runs every `*.test.ts` of this project but those that need a PostgreSQL server, which have commands of their
// own: `pnpm test:postgres` and `pnpm test:browser`.
export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'test/postgres/**', 'test/browser/**'],
    // Booting the stack takes a few seconds, longer on a busy CI runner.
    hookTimeout: 120_000,
    testTimeout: 60_000,
    // A log line that arrives while vitest is closing a worker can fail a run in which every test passed. Printed straight to
    // the terminal, instead of through vitest's console capture, it does not. The whole boot log: `OS_LOG_LEVEL=info pnpm test`.
    disableConsoleIntercept: true,
  },
});
