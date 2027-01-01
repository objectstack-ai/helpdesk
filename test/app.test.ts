import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootStack, type VerifyStack } from '@objectstack/verify';
import config from '../objectstack.config';
import pkg from '../package.json';

// Boots what the build wrote (`pnpm test` builds first) on the real engine, in this process, with an in-memory database. Nothing
// is mocked. The README of `@objectstack/verify` documents the handle that business tests are written with.
describe('the app boots and is served to a signed-in user', () => {
  let stack: VerifyStack;
  let admin: string;

  const read = async (path: string) => {
    const res = await stack.apiAs(admin, 'GET', path);
    expect(res.status, path).toBe(200);
    const body = await res.json();
    return body?.data ?? body;
  };

  beforeAll(async () => {
    stack = await bootStack(config, { artifact: 'dist/objectstack.json' });
    admin = await stack.signIn();
  });

  afterAll(async () => {
    await stack?.stop();
  });

  it('serves one app of its own', async () => {
    const { items } = (await read('/meta/app')) as { items: { name: string; _packageId?: string }[] };
    expect(items.filter((app) => app._packageId === config.manifest?.id).map(({ name }) => name)).toEqual(['svc_app']);
  });

  it('has the name of the product in both languages, and inside the app a name of its own', async () => {
    const id = config.manifest!.id;
    expect(config.manifest?.name).toBe('HotService');
    const { translations } = await read('/i18n/translations/zh-Hans');
    expect(translations.packages[id].name).toBe('HotService');
    expect([config.apps?.[0].label, translations.apps.svc_app.label]).toEqual(['Customer Service', '客服中心']);
  });
});

// `changeset version` moves package.json and the marketplace reads the manifest. Nothing else keeps the two equal.
it('ships one version number', () => {
  expect(config.manifest?.version).toBe(pkg.version);
});
