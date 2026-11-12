// Make sure a bundle exists before the smoke tests: the fixture writer does nothing when
// public/data/core.json is already there (real data from `npm run sync` is never overwritten).

import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export default function globalSetup() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  execFileSync('npx', ['tsx', 'scripts/write-fixture-bundle.ts'], { cwd: root, stdio: 'inherit' });
}
