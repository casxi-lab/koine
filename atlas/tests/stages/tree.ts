// The fixture tree of the stage checks' tests (tests/stages/*.test.ts): the checker's Fixture of
// scripts/test_krepi_stages.py, documents by path that one project's checks run on (extractor/sources/stages.ts). The
// fixture ledger is the retired page of every fixture: its digest plays LEDGER_SHA256, as the checker's Fixture patched
// the constant (koine/0.3/A01/T01 batch 3).

import { expect } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { checkStages, type StageCounts } from '../../extractor/sources/stages.ts';
import { ledgerDigest } from '../../extractor/sources/id-ledger.ts';
import { FIXTURE_MIGRATION, MIGRATION } from './fixture.ts';
import type { ProjectId } from '../../shared/model.ts';

export const ctx = parseCtx('0'.repeat(40));

/** The digest of the fixture ledger, which plays LEDGER_SHA256 in every tree (the checker's LEDGER_DIGEST). */
export const LEDGER_DIGEST = ledgerDigest(FIXTURE_MIGRATION, MIGRATION);

/** Fixture files and the project the checks run for (the checker's Fixture). */
export class Tree {
  readonly files: Map<string, string>;

  constructor(entries: readonly (readonly [string, string])[], readonly project: ProjectId) {
    this.files = new Map(entries.map(([p, t]) => [p, t]));
  }

  write(path: string, text: string): void {
    this.files.set(path, text);
  }

  remove(path: string): void {
    this.files.delete(path);
  }

  /** Replace the first `old` of the file (the checker's replace), which must hold it. */
  replace(path: string, old: string, text: string): void {
    const now = this.files.get(path) ?? '';
    expect(now, `${path} holds ${old}`).toContain(old);
    this.files.set(path, now.replace(old, () => text));
  }

  /** Append `text` to the file (the checker's Findings.page). */
  append(path: string, text: string): void {
    this.files.set(path, (this.files.get(path) ?? '') + text);
  }

  text(path: string): string {
    return this.files.get(path) ?? '';
  }

  /** The 1-based line of the file that starts with `start`. */
  line(path: string, start: string): number {
    return this.text(path).split('\n').findIndex(l => l.startsWith(start)) + 1;
  }

  result(project: ProjectId = this.project): { errors: string[]; counts: StageCounts; levels: string[]; codes: string[] } {
    const r = checkStages({ files: this.files, projects: [project], ledgerDigest: LEDGER_DIGEST }, ctx);
    return { errors: r.diagnostics.map(d => d.message), counts: r.counts.get(project)!, levels: r.diagnostics.map(d => d.level), codes: r.diagnostics.map(d => d.code) };
  }

  errors(project?: ProjectId): string[] {
    return this.result(project).errors;
  }

  assertError(text: string, project?: ProjectId): void {
    const errors = this.errors(project);
    expect(errors.some(e => e.includes(text)), `${text} in\n${errors.join('\n')}`).toBe(true);
  }
}

/** A project's counts, zero where not given. */
export const counts = (c: Partial<StageCounts>): StageCounts => ({
  stages: 0, milestones: 0, tasks: 0, depth: 0, handoffs: 0, blocked: 0, cancelled: 0, checkpoints: 0, downstream: {}, ...c,
});
