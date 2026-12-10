// The sum of a day's counts of the time line's project groups (src/views/timeline/events.ts sumGroups; koine/0.3/A02/T02
// no 92): every group, koine's too. Before the groups followed the founded projects it left koine out, and the activity
// histogram's hover read a day of koine events only as a day without events. The site module is loaded by a computed
// path, as tests/site does.

import { describe, expect, it } from 'vitest';

const site = (p: string) => new URL(`../../src/${p}`, import.meta.url).pathname;
const events = () => import(/* @vite-ignore */ site('views/timeline/events.ts')) as Promise<{ sumGroups(r: Record<string, number>): number }>;

describe('sumGroups', () => {
  it('sums every group of a day, koine\'s too', async () => {
    const { sumGroups } = await events();
    expect(sumGroups({ other: 0, krepi: 0, kosmo: 0, kalyx: 0, kyto: 0, koine: 2 })).toBe(2);
    expect(sumGroups({ other: 3, krepi: 1, kosmo: 0, kalyx: 0, kyto: 0, koine: 1 })).toBe(5);
  });
});
