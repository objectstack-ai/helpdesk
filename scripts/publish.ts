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
// `objectstack package publish` does the work. This file adds what that command does not do on 19.1.0, at the places marked PLATFORM-GAP,
// and says plainly how a publish ended.

const root = fileURLToPath(new URL('..', import.meta.url));
const artifact = `${root}dist/objectstack.json`;

/** Staging approves itself. Production goes to review: ⛔ never `--auto-approve` there. */
export const targets = {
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
  /** Another file than the one the build wrote, for the tests. */
  file?: string;
  env?: NodeJS.ProcessEnv;
}

/** Runs the command of the platform, and answers with what it printed. */
function packagePublish({ target, homepage, file = artifact }: Options, server: string, key: string, env: NodeJS.ProcessEnv) {
  const flags = ['--visibility', 'marketplace', targets[target].approval, '--timeout', '240000'];
  // An empty address leaves the homepage out of what is sent.
  if (!homepage) flags.push('--homepage-url', '');
  // The command gets the server and the key as settings, and no other.
  const clean = Object.fromEntries(Object.entries(env).filter(([name]) => !name.startsWith('OS_')));
  return new Promise<{ ok: boolean; output: string }>((resolve) => {
    execFile(
      process.execPath,
      [`${root}node_modules/@objectstack/cli/bin/run.js`, 'package', 'publish', file, ...flags],
      { cwd: root, env: { ...clean, FORCE_COLOR: '0', OS_CLOUD_URL: server, OS_CLOUD_API_KEY: key } },
      (error, stdout, stderr) => resolve({ ok: !error, output: stdout + stderr }),
    );
  });
}

/**
 * Runs the same command against a server on this computer, and answers with the requests it made.
 * PLATFORM-GAP objectstack-ai/objectstack#48140: the command has no dry run of a publish.
 */
async function rehearse(options: Options, env: NodeJS.ProcessEnv) {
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
    const { ok, output } = await packagePublish(options, server, 'dry-run', env);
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
  const app = await readFile(options.file ?? artifact);
  const { id, version } = JSON.parse(app.toString()).manifest;
  // PLATFORM-GAP objectstack-ai/objectstack#48215: the page of an app in the marketplace cannot install a pre-release.
  if (version.includes('-')) {
    throw new Error(
      `${version} is a pre-release, and nobody can install one with the button in the marketplace. Nothing was sent. `
        + 'Give the app a version without "-" first.',
    );
  }
  const head = `${id} ${version} to ${target}, ${server}\nsha256 of dist/objectstack.json: ${createHash('sha256').update(app).digest('hex')}\n`;

  if (!options.publish) {
    const requests = await rehearse(options, env);
    const printed = requests.map(({ path, body }) => `\nPOST ${server}${path}\n${JSON.stringify(body, shortened, 2)}\n`);
    return `${head}\nA dry run: nothing was sent. This would be:\n${printed.join('')}`;
  }

  const key = env[keyName];
  if (!key) throw new Error(`${keyName} is missing. Nothing was sent. docs/PUBLISHING.md says where the key belongs.`);
  const { ok, output } = await packagePublish(options, server, key, env);
  // PLATFORM-GAP objectstack-ai/cloud#6637: the listing is changed before the version is accepted.
  if (!ok && output.includes('Publish version failed (409)')) {
    throw new Error(
      `${output}\n${version} is on ${target} already, and this run did not replace it. The listing was sent again. `
        + 'To publish a change of the app, give it a new version first.',
    );
  }
  // An answer of 4xx is a refusal, and without a listing no version is sent. After anything else nobody here knows.
  if (!ok && /Register package failed|Publish version failed \(4\d\d\)/.test(output)) throw new Error(`${output}\n${version} was not published to ${target}.`);
  const status = /^ *Listing: (.+)$/m.exec(output)?.[1];
  if (!ok || !status) throw new Error(`${output}\n${target} gave no usable answer, and ${version} may be there. Look at the marketplace before you run this again.`);
  const owner = /^ *Owner Org: (.+)$/m.exec(output)?.[1];
  if (owner) {
    throw new Error(
      `${output}\n${version} is stored on ${target}, in a package that belongs to the organization ${owner} and has to belong to none. `
        + `Either ${keyName} is from a person's login, or the package was that organization's before.`,
    );
  }
  // PLATFORM-GAP objectstack-ai/objectstack#48138: the command ends well here too.
  if (status !== listing) {
    throw new Error(
      `${output}\n${version} is stored on ${target}. Its listing has to be "${listing}", and is "${status}". `
        + 'Running this again does not change it: an administrator of the marketplace does, or a new version.',
    );
  }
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
    // The line that GitHub shows on the page of the run. It can hold words of the marketplace.
    const line = (error as Error).message.trim().split('\n').at(-1)!.replaceAll('%', '%25').replaceAll('\r', '%0D');
    if (process.env.GITHUB_ACTIONS) console.error(`::error::${line}`);
    process.exitCode = 1;
  }
}
