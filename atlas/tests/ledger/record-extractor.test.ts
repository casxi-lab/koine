// What `record new` writes, read by the extractor (koine/0.4/A05/T03 D1): the tool checks a record by itself only
// (ledger/write/check.ts), so the seven records it writes are read here as CI's job `extractor` reads a pull request's,
// in an invented koine and with one run for the seven: none has an error of its own, of the front matter, the page's form,
// the links or the gate. A file of its own, apart from record.test.ts, so that the two run in different unit-test shards
// (README, Unit test shards). The invented koine, the agent and the tool are record-fixture.ts's.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { BUILD, createContext } from '../../extractor/lib/context.ts';
import { buildBundle } from '../../extractor/main.ts';
import { KINDS } from '../../ledger/write/record.ts';
import { SINGLE_FROM } from '../../shared/single.ts';
import { commitFiles, git } from '../lib/temp-repo.ts';
import { removeDirs, SAMPLES, setup, tool } from './record-fixture.ts';

afterEach(removeDirs);

const live = (p: string) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

describe('the seven records written (inventory no 1–8)', () => {
  it('have no error of their own when the extractor reads them, from the gate\'s effective days on (SPEC_GATE_FROM, SINGLE_FROM)', async () => {
    const s = setup();
    const adr = 'docs/decisions/0083-koine-single-record.md';
    commitFiles(s.koine, { [adr]: live(adr) }, 'the ADR the decision names');
    git(s.koine, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
    for (const kind of KINDS) {
      // On S05's effective day (a single record dated before it is the gate's spec-record-single-early).
      const r = await tool(s, ['record', 'new', kind, ...SAMPLES[kind].argv, '--write', '--no-claims'], { now: `${SINGLE_FROM}T20:00:00Z` });
      expect(r.code, `${kind}: ${r.text}`).toBe(0);
    }
    // In the index, as a branch adds them: the extractor reads the files git tracks.
    git(s.koine, 'add', '--all');
    const written = git(s.koine, 'diff', '--cached', '--name-only').trim().split('\n');
    expect(written.length).toBe(KINDS.length);
    const env = { ...process.env, CASXI_REPOS: path.join(s.root, 'no-repos'), ATLAS_CACHE: 'off' };
    const opened = await createContext({ env, worktree: s.koine });
    try {
      const { core } = await buildBundle(opened.ctx!, { generatedAt: `${SINGLE_FROM}T12:00:00-08:00`, diagnostics: opened.diagnostics, env });
      expect(core.entities.filter(e => e.kind === 'record' && written.includes(e.src?.path ?? '')).length).toBe(KINDS.length);
      // The invented koine has errors of its own (pages it lacks), which are not the records'.
      expect(core.diagnostics.filter(d => d.level === 'error' && d.src?.repo === BUILD && written.includes(d.src.path)).map(d => `${d.src!.path}: ${d.code}: ${d.message}`)).toEqual([]);
    } finally {
      opened.close();
    }
  }, 240_000);
});
