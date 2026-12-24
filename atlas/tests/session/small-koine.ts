// An invented koine a run of the extractor gives no error for (tests/lib/spec-setup.ts says what that takes), for the tests
// of the resident generator (extractor/serve.ts) and of the pusher that keeps it: the pusher takes no bundle with errors.

import { bundleHashes } from '../../ci/incremental.ts';
import { sync } from '../../extractor/main.ts';
import { documentsPageInRepos, FROZEN_LOCK_ENV_IN_REPOS, FROZEN_PAGE_RULES, frozenPagesInRepos, readmeLinking, SPEC_PAGE_IN_REPOS } from '../lib/spec-setup.ts';
import { commitFiles, initRepo } from '../lib/temp-repo.ts';

export const SPEC = 'docs/governance/metadata.md';
/** The spec page with a column of a table (the register type T15's) under another name. */
export const RENAMED = SPEC_PAGE_IN_REPOS.replace('| 数量 | 文字 | 是 | — |', '| 件数 | 文字 | 是 | — |');
/** What a run on such a repository needs of its environment, besides where the repositories are. */
export const RUN_ENV: NodeJS.ProcessEnv = { ATLAS_CACHE: 'off', ATLAS_LEDGER_REF: undefined, ...FROZEN_LOCK_ENV_IN_REPOS };

/** The repository in `dir`, with its first commit. */
export function smallKoine(dir: string): void {
  initRepo(dir, 'https://github.com/casxi-lab/koine.git');
  const files: Record<string, string> = {
    [SPEC]: SPEC_PAGE_IN_REPOS,
    'docs/governance/documents.md': documentsPageInRepos({ governance: [SPEC], frozen: FROZEN_PAGE_RULES }),
    ...frozenPagesInRepos(),
    'docs/a.md': '# A\n\n一句话。\n',
    'docs/b.md': '# B\n\n见 [A](a.md)。\n',
  };
  commitFiles(dir, { ...files, 'README.md': readmeLinking(Object.keys(files)) }, 'first');
}

/**
 * The exit code of one run of the extractor (`npm run sync`), and the bundle it writes into `out`, by file (`bundleHashes`).
 * What is printed meanwhile is dropped. The console's methods are put back as they were found, which may be a test's own
 * spies: `vi.spyOn` would give those very spies, and their `mockRestore` would end them.
 */
export async function oneRun(out: string, env: NodeJS.ProcessEnv): Promise<{ code: number; files: Map<string, string> }> {
  const { log, warn, error } = console, quiet = () => undefined;
  Object.assign(console, { log: quiet, warn: quiet, error: quiet });
  try {
    const code = await sync(['--out', out], env);
    return { code, files: await bundleHashes(out) };
  } finally {
    Object.assign(console, { log, warn, error });
  }
}
