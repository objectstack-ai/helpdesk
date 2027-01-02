import { createRequire } from 'node:module';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { TursoDriver } from '@objectstack/driver-turso';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../../objectstack.config';

type Options = NonNullable<Parameters<typeof bootStack>[1]>;
type Plugin = NonNullable<Options['extraPlugins']>[number];

// The client that the driver itself uses.
const { createClient } = createRequire(createRequire(import.meta.url).resolve('@objectstack/driver-turso'))('@libsql/client');

/**
 * Boots the built app on the database that the cloud has: the driver for Turso in its remote mode, which cannot hold a record. With `shortTransactions`
 * `ctx.api.transaction` opens one, as on staging, and without it there is none, as in production. The database is the libSQL engine on a file, or the server
 * that TEST_LIBSQL_URL names, which has to be empty.
 */
export const bootOnCloudDatabase = async (shortTransactions: boolean) => {
  const directory = await mkdtemp(join(tmpdir(), 'helpdesk-cloud-'));
  const url = process.env.TEST_LIBSQL_URL ?? `file:${join(directory, 'cloud.db')}`;
  const driver = new TursoDriver({ url: 'libsql://test.invalid', client: createClient({ url }), shortTransactions });
  const database: Plugin = {
    name: 'test.cloud-database',
    version: '1.0.0',
    dependencies: ['com.objectstack.engine.objectql'],
    async init(ctx: any) {
      ctx.getService('data').registerDriver(driver, true);
    },
  } as Plugin;
  const stack: VerifyStack = await bootStack(config, { artifact: 'dist/objectstack.json', extraPlugins: [database] });
  return {
    stack,
    driver,
    stop: async () => {
      await stack.stop();
      await rm(directory, { recursive: true, force: true });
    },
  };
};
