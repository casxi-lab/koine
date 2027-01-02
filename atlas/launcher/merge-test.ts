// The one repository besides those in shared/ask-merge.ts whose PRs may be asked for (koine/0.4/A02/T03, design row 40): `merge-test.json` beside a program's config, nothing but
// "owner/repository" in quotes. It is there for a trial alone. The launcher's and the verifier's are two files, so each of the two reads its own directory and nothing of the other's.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { checkInstalledFile } from '../ledger/agent/secrets.ts';
import { isRepository } from '../shared/ask-merge.ts';

/** None where there is no such file, or it is not as it has to be: then the named ones are all. */
export function mergeTest(dir: string): string | undefined {
  const file = path.join(dir, 'merge-test.json');
  try {
    checkInstalledFile(file);
    const v = JSON.parse(readFileSync(file, 'utf8')) as unknown;
    return isRepository(v) ? v : undefined;
  } catch {
    return undefined;
  }
}
