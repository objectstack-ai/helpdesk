import { readFileSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { publish, targets, type Target } from '../scripts/publish';

// Publishes what the build wrote to a server of this test, which stands for the marketplace and keeps every request.
const key = 'a-key-of-this-test';
const env = {
  ...process.env,
  OS_CLOUD_API_KEY_STAGING: key,
  OS_CLOUD_API_KEY_PRODUCTION: key,
  // Settings of a developer's computer that must not reach the marketplace.
  OS_ORG_ID: 'org_of_a_person',
  OS_PACKAGE_MANIFEST_ID: 'com.example.other',
  FORCE_COLOR: '1',
};
let marketplace: Server;
let server: string;
let requests: { path: string; authorization?: string; body: Record<string, any> }[];
let packageAnswer: object;
let versionAnswer: { status: number; body: object };

beforeAll(async () => {
  marketplace = createServer(async (request, response) => {
    let text = '';
    for await (const chunk of request.setEncoding('utf8')) text += chunk;
    requests.push({ path: request.url!, authorization: request.headers.authorization, body: JSON.parse(text) });
    const { status, body } = request.url!.endsWith('/versions') ? versionAnswer : { status: 200, body: { data: packageAnswer } };
    response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  });
  await new Promise<void>((listening) => marketplace.listen(0, '127.0.0.1', listening));
  server = `http://127.0.0.1:${(marketplace.address() as AddressInfo).port}`;
});
beforeEach(() => {
  requests = [];
  packageAnswer = { id: 'pkg_1' };
});
afterAll(() => marketplace?.close());

const listed = (status: string) => ({ status: 201, body: { data: { id: 'ver_1', listing_status: status } } });
const failure = (target: Target, changed = {}) =>
  publish({ target, publish: true, server, env: { ...env, ...changed } }).then(
    () => expect.unreachable('it was published'),
    (error: Error) => error.message,
  );

it.each([
  { target: 'staging', status: 'approved', asks: { auto_approve: true } },
  { target: 'production', status: 'pending_review', asks: { submit_for_review: true } },
] as const)('$target gets the app with its listing, and no owner', async ({ target, status, asks }) => {
  versionAnswer = listed(status);
  const output = await publish({ target, publish: true, server, env });
  const [listing, version] = requests;

  expect(requests.map(({ path }) => path)).toEqual(['/api/v1/cloud/packages', '/api/v1/cloud/packages/pkg_1/versions']);
  expect(requests.map(({ authorization }) => authorization)).toEqual([`Bearer ${key}`, `Bearer ${key}`]);
  expect(output).not.toContain(key);

  // Whole, so that an owner, a homepage or an approval that should not be there is seen.
  const manifest = JSON.parse(readFileSync('objectstack.manifest.json', 'utf8'));
  expect(listing.body).toEqual({
    manifest_id: 'app.objectstack.hotservice',
    namespace: 'svc',
    display_name: 'HotService',
    description: manifest.description,
    visibility: 'marketplace',
    business_functions: ['customer_service'],
    maturity: 'beta',
    tags: manifest.tags,
    license: 'AGPL-3.0-only',
    icon_url: manifest.iconUrl,
    readme: readFileSync('docs/marketplace/listing.md', 'utf8'),
    translations: {
      ...manifest.translations,
      'zh-CN': { ...manifest.translations['zh-CN'], readme: readFileSync('docs/marketplace/listing.zh-CN.md', 'utf8') },
    },
  });
  const bundle = JSON.parse(readFileSync('dist/objectstack.json', 'utf8'));
  expect(version.body).toEqual({ version: bundle.manifest.version, bundle, is_pre_release: false, ...asks });
});

it('a dry run shows both requests, and needs no key and no marketplace', async () => {
  const output = await publish({ target: 'production', homepage: true, server, env: { PATH: process.env.PATH } });
  expect(requests).toEqual([]);
  for (const part of [`POST ${server}/api/v1/cloud/packages\n`, '"homepage_url": "https://hotservice.ai"', '/versions\n', '"submit_for_review": true']) {
    expect(output).toContain(part);
  }
});

it('a pre-release is refused before anything is sent, also in a dry run', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'helpdesk-publish-'));
  const file = join(directory, 'objectstack.json');
  try {
    const bundle = JSON.parse(readFileSync('dist/objectstack.json', 'utf8'));
    await writeFile(file, JSON.stringify({ ...bundle, manifest: { ...bundle.manifest, version: '0.3.0-beta.0' } }));
    for (const send of [false, true]) await expect(publish({ target: 'staging', publish: send, file, server, env })).rejects.toThrow(/^0\.3\.0-beta\.0 is a pre-release/);
    expect(requests).toEqual([]);
  } finally {
    await rm(directory, { recursive: true });
  }
});

it('each target has its own marketplace', () => {
  expect([targets.staging.server, targets.production.server]).toEqual(['https://cloud.objectos.app', 'https://cloud.objectos.ai']);
});

it('a version that is there already is a failure that says so', async () => {
  versionAnswer = { status: 409, body: { error: 'duplicate' } };
  const message = await failure('staging');
  expect(message).toMatch(/is on staging already/);
  expect(message).not.toContain(key);
});

it.each([
  { status: 422, says: /was not published to staging/ },
  { status: 502, says: /may be there/ },
  // An answer that names no listing status.
  { status: 200, says: /may be there/ },
])('a version answered with $status is a failure, and says what is known', async ({ status, says }) => {
  versionAnswer = { status, body: { error: 'an answer' } };
  const message = await failure('staging');
  expect(message).toMatch(says);
  expect(message).not.toContain(key);
});

it('a missing key is named, and nothing is sent', async () => {
  // The key of the other marketplace does not stand in for it.
  expect(await failure('production', { OS_CLOUD_API_KEY_PRODUCTION: '' })).toMatch(/^OS_CLOUD_API_KEY_PRODUCTION is missing/);
  expect(requests).toEqual([]);
});

it('a version that is not listed as it should be, or belongs to an organization, is a failure', async () => {
  versionAnswer = listed('draft');
  expect(await failure('staging')).toMatch(/has to be "approved", and is "draft"/);
  versionAnswer = listed('approved');
  packageAnswer = { id: 'pkg_1', owner_org_id: 'org_1' };
  expect(await failure('staging')).toMatch(/belongs to the organization org_1/);
});
