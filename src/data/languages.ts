import type { Seed } from '@objectstack/spec/data';

// Only the development server loads the demo data (`env`): a customer's company starts empty. One set for each language: an app in another language
// takes the English one.
export const english = { env: ['dev'], locale: ['en'], fallback: true } satisfies Partial<Seed>;
export const chinese = { env: ['dev'], locale: ['zh-Hans', 'zh-CN'] } satisfies Partial<Seed>;
