import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

// Publishes the built app to a marketplace of ObjectStack: docs/PUBLISHING.md.
//
//   node scripts/publish.ts staging                a dry run: prints what would be sent, and needs no key
//   node scripts/publish.ts staging --publish      publishes
//
// `objectstack package publish` does the work. This file adds what that command cannot do on 19.1.0: a dry run of a publish (its own
// needs an environment to install into), a failure when the version did not get the listing status it should, the name of a missing key.

const root = fileURLToPath(new URL('..', import.meta.url));
const artifact = `${root}dist/objectstack.json`;

/** Staging approves itself. Production goes to review: ⛔ never `--auto-approve` there. */
const targets = {
  staging: { server: 'https://cloud.objectos.app', key: 'OS_CLOUD_API_KEY_STAGING', approval: '--auto-approve', listing: 'approved' },
  production: { server: 'https://cloud.objectos.ai', key: 'OS_CLOUD_API_KEY_PRODUCTION', approval: '--submit', listing: 'pending_review' },
} as const;
export type Target = keyof typeof targets;

type Body = Record<string, any>;
interface Options {
  target: Target;
  /** Sends. Without it nothing leaves this computer. */
  publish?: boolean;
  /** Sends the homepage of objectstack.manifest.json too. */
  homepage?: boolean;
  /** Another server than the one of the target, for the tests. */
  server?: string;
  env?: NodeJS.ProcessEnv;
}

/** Runs the command of the platform, and answers with what it printed. */
function packagePublish({ target, homepage }: Options, version: string, server: string, key: string, env: NodeJS.ProcessEnv) {
  const flags = ['--server', server, '--visibility', 'marketplace', targets[target].approval, '--timeout', '240000'];
  if (version.includes('-')) flags.push('--pre-release');
  // An empty address leaves the homepage out of what is sent.
  if (!homepage) flags.push('--homepage-url', '');
  // Settings of the platform can name an owner or another package, so the command gets none but the key.
  const clean = Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith('OS_')));
  return new Promise<{ ok: boolean; output: string }>((resolve) => {
    execFile(
      process.execPath,
      [`${root}node_modules/@objectstack/cli/bin/run.js`, 'package', 'publish', artifact, ...flags],
      { cwd: root, env: { ...clean, NO_COLOR: '1', OS_CLOUD_API_KEY: key } },
      (error, stdout, stderr) => resolve({ ok: !error, output: stdout + stderr }),
    );
  });
}

/** Runs the same command against a server on this computer, and answers with the requests it made. */
async function rehearse(options: Options, version: string, env: NodeJS.ProcessEnv) {
  const requests: { path: string; body: Body }[] = [];
  const standIn = createServer(async (request, response) => {
    let text = '';
    for await (const chunk of request.setEncoding('utf8')) text += chunk;
    requests.push({ path: request.url!, body: JSON.parse(text) });
    response.setHeader('content-type', 'application/json');
    response.end(JSON.stringify({ success: true, data: { id: 'PACKAGE' } }));
  });
  await new Promise<void>((listening) => standIn.listen(0, '127.0.0.1', listening));
  try {
    const server = `http://127.0.0.1:${(standIn.address() as AddressInfo).port}`;
    const { ok, output } = await packagePublish(options, version, server, 'dry-run', env);
    if (!ok) throw new Error(`The dry run failed.\n${output}`);
    return requests;
  } finally {
    standIn.close();
  }
}

/** Long texts by their length and first line, and the app by what it holds. */
function shortened(name: string, value: any): unknown {
  if (name === 'readme') return `${value.length} characters: ${value.split('\n')[0]} …`;
  if (name === 'bundle') return `${value.manifest.id} ${value.manifest.version}, ${value.objects.length} objects`;
  return value;
}

/** Answers with the lines to print. Throws when the version is not published as it should be. */
export async function publish(options: Options): Promise<string> {
  const { target, env = process.env } = options;
  const { server, key: keyName, listing } = { ...targets[target], ...(options.server && { server: options.server }) };
  const file = await readFile(artifact);
  const { id, version } = JSON.parse(file.toString()).manifest;
  const head = `${id} ${version} to ${target}, ${server}\nsha256 of dist/objectstack.json: ${createHash('sha256').update(file).digest('hex')}\n`;

  if (!options.publish) {
    const requests = await rehearse(options, version, env);
    const printed = requests.map(({ path, body }) => `\nPOST ${server}${path}\n${JSON.stringify(body, shortened, 2)}\n`);
    return `${head}\nA dry run: nothing was sent. This would be:\n${printed.join('')}`;
  }

  const key = env[keyName];
  if (!key) throw new Error(`${keyName} is missing. Nothing was sent. docs/PUBLISHING.md says where the key belongs.`);
  const { ok, output } = await packagePublish(options, version, server, key, env);
  if (!ok && output.includes('Publish version failed (409)')) {
    throw new Error(
      `${output}\n${version} is on ${target} already, and this run did not replace it. Only the texts of the listing were sent again. `
        + 'To publish a change of the app, give it a new version first.',
    );
  }
  if (!ok) throw new Error(`${output}\n${version} was not published to ${target}.`);
  const owner = /^ *Owner Org: (.+)$/m.exec(output)?.[1];
  if (owner) throw new Error(`${output}\nThe package belongs to the organization ${owner}. ${keyName} is a person's key, and has to be a key of the platform.`);
  const status = /^ *Listing: (.+)$/m.exec(output)?.[1];
  if (status !== listing) throw new Error(`${output}\nThe listing of ${version} has to be "${listing}", and ${target} says "${status ?? 'nothing'}".`);
  return `${head}${output}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: { publish: { type: 'boolean' }, homepage: { type: 'boolean' } } });
    const [target, ...more] = positionals;
    if (!Object.hasOwn(targets, target ?? '') || more.length) throw new Error('Say where to: staging or production.');
    console.log(await publish({ target: target as Target, ...values }));
  } catch (error) {
    console.error((error as Error).message);
    // The line that GitHub shows on the page of the run.
    if (process.env.GITHUB_ACTIONS) console.error(`::error::${(error as Error).message.trim().split('\n').at(-1)}`);
    process.exitCode = 1;
  }
}
