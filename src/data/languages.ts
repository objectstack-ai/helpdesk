import type { Seed } from '@objectstack/spec/data';

// The sample data comes with every install, and the administrator can remove it. One set for each language: an app in another language takes the English
// one.
export const english = { locale: ['en'], fallback: true } satisfies Partial<Seed>;
export const chinese = { locale: ['zh-Hans', 'zh-CN'] } satisfies Partial<Seed>;

/**
 * Whatever belongs to a person is there twice. In `pnpm dev` it belongs to the demo staff of objectstack.config.ts. A customer has no such people, and a row
 * that names one reports an error each time it is loaded: there it names nobody, and the platform gives it to who installs the app.
 */
export const withStaff = { env: ['dev'] } satisfies Partial<Seed>;
export const withoutStaff = { env: ['prod', 'test'] } satisfies Partial<Seed>;
