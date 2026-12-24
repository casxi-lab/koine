// Says where this run writes its output (ATLAS_E2E_OUT, see playwright.config.ts) and whether the server gives a
// fixture bundle: the server may be one that was up already, and the bundle one that was there (e2e/ci.txt, at the top).

import type { FullConfig } from '@playwright/test';

export default async function globalSetup(config: FullConfig) {
  const project = config.projects[0];
  const out = project?.outputDir;
  if (out) console.log(`e2e output: ${out} (screenshots in ${out}/screens)`);
  const url = new URL('/data/manifest.json', project?.use.baseURL).href;
  const { fixture } = (await (await fetch(url)).json()) as { fixture?: boolean };
  console.log(fixture ? `e2e bundle: ${url} (a fixture bundle; one written before the fixture changed is kept, see the top of e2e/ci.txt)` : `e2e bundle: ${url}: NOT a fixture bundle, which the cases of e2e/ci.txt are written for`);
}
