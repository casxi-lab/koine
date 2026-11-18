// Repository links without RepoInfo in the bundle (src/lib/github.ts): history keys such as
// `casxi-atlas #10` link to the repository's real owner, and other keys to casxi-lab.

import { describe, expect, it } from 'vitest';

const github = () =>
  import(/* @vite-ignore */ new URL('../../src/lib/github.ts', import.meta.url).pathname) as Promise<{
    repoBaseUrl(repoKey: string): string;
  }>;

describe('repoBaseUrl without RepoInfo', () => {
  it('uses the fallback owner of a history key', async () => {
    const { repoBaseUrl } = await github();
    expect(repoBaseUrl('casxi-atlas')).toBe('https://github.com/erthoaers/casxi-atlas');
    expect(repoBaseUrl('casxi-cas')).toBe('https://github.com/erthoaers/casxi-cas');
    expect(repoBaseUrl('krepi')).toBe('https://github.com/casxi-lab/krepi');
  });
});
