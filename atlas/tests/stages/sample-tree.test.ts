// The stage checks in a run of the whole extractor on the sample tree (tests/lib/sample-tree.ts), a git repository made
// here: what they report on it, which is no consistent koine. Moved from the extractor's side of the two-parser
// comparison (tests/ci/facts.test.ts) when koine/0.3/A01/T01 batch 3 retired the comparison; the overview rows of the
// sample, written one way each, are judged by the stage checks now (sources/stage-pages.ts checkOverview, error level),
// where the comparison compared the checker's verdicts with the extractor's warnings. No network.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { tempDir } from '../lib/temp-repo.ts';
import { extractSample, SAMPLE_TREE_ERRORS, sampleRepo } from '../lib/sample-tree.ts';

const tmp = tempDir('sample-tree');
let core: Core;
let code = -1;

beforeAll(async () => {
  const repo = join(tmp.dir, 'koine');
  const rev = sampleRepo(repo);
  const quiet = vi.spyOn(console, 'log').mockImplementation(() => {});
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    ({ code, core } = await extractSample(repo, rev, join(tmp.dir, 'data')));
  } finally {
    quiet.mockRestore();
    warn.mockRestore();
  }
});

afterAll(() => tmp.remove());

/** The milestones and tasks of the stage plans, the findings and owner decisions of the status pages, as the bundle has them. */
function stageFacts(core: Core) {
  const es = core.entities as unknown as Record<string, any>[];
  const plan = /^plans\/(krepi|kalyx|kosmo|kyto|koine)-(\d+\.\d+)(?:-[a-z]\d{2})?\.md$/;
  const ofPlan = (e: Record<string, any>) => {
    const m = plan.exec(e.src?.path ?? '');
    return m !== null && `${m[1]}@${m[2]}` === e.version;
  };
  const sortById = <T extends unknown[]>(xs: T[]) => xs.sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1));
  return {
    milestones: sortById(es.filter(e => e.kind === 'milestone' && ofPlan(e)).map(e => [e.id, e.work])),
    tasks: sortById(es.filter(e => e.kind === 'task' && ofPlan(e)).map(e => [e.id, e.work, e.queue ?? null,
      (e.deps ?? []).filter((d: string) => d.startsWith(`${e.project}/`))])),
    findings: sortById(es.filter(e => e.kind === 'finding' && e.present && /^progress\/projects\//.test(e.src?.path ?? '')).map(e => [e.number, e.state, e.assignees])),
    decisions: sortById(es.filter(e => e.kind === 'owner-decision' && e.present && e.stateSource !== 'prose').map(e => [e.number, e.stateSource])),
  };
}

describe('the extractor on the sample tree', () => {
  it('writes a bundle, with the errors of a tree that is no consistent koine', () => {
    // Its metadata.md is koine's page, naming koine's and krepi's IDs; its kyto and koine stages have no milestone
    // status rows (the koine status page has no status rows at all); the current pages of kalyx 0.2 and kyto 0.1 write
    // their milestone notes and kyto's 下一步 item short (the checker reported the same on the sample, koine/0.3/A01/T01
    // batch 2); it has krepi stages but no krepi ID ledger; four of its overview rows are written wrong on purpose; and
    // links of its pages name what the tree lacks (below); it has no docs/governance/documents.md and none of the pages
    // of the frozen IDs.
    expect(code).toBe(1);
    const errors = core.diagnostics.filter(d => d.level === 'error');
    expect(new Set(errors.map(d => d.code))).toEqual(SAMPLE_TREE_ERRORS);
    expect(errors.filter(d => d.code.startsWith('stage-r')).every(d => d.src?.path === 'docs/governance/metadata.md')).toBe(true);
    expect(errors.filter(d => d.code === 'stage-status-missing').map(d => d.message)).toEqual([
      'kyto/0.1/E00: kyto stage milestone missing from current status', 'koine/0.1/G00: koine stage milestone missing from current status',
    ]);
    expect(errors.filter(d => d.code === 'stage-milestone-note' || d.code === 'next-step-shape').map(d => `${d.src?.path}:${d.src?.line}`)).toEqual([
      'progress/projects/kalyx-0.2.md:9', 'progress/projects/kyto-0.1.md:9', 'progress/projects/kyto-0.1.md:20',
    ]);
    expect(errors.filter(d => d.code === 'ledger-place').map(d => d.message)).toEqual([
      'plans/krepi-id-migration.md: the retired krepi ID ledger stays at exactly one of plans/krepi-id-migration.md and archive/plans/krepi-id-migration.md, found neither (ADR-0071)',
    ]);
    expect(errors.filter(d => d.code === 'documents-table').map(d => `${d.src?.path} ${d.message}`)).toEqual([
      'docs/governance/documents.md missing; it holds the category table and the frozen list',
    ]);
    // The frozen IDs (koine/0.3/A01/T02 batch 3): the tree has none of the pages that define them.
    expect(errors.filter(d => ['system-plan-missing', 'catalog-ids', 'adr-numbering'].includes(d.code)).map(d => `${d.code} ${d.src?.path ?? '-'} ${d.message}`).sort()).toEqual([
      'adr-numbering - ADR numbers must retain ADR-0001 through ADR-0007 (found 0)',
      'catalog-ids docs/architecture/interfaces.md interface definitions must be unique/contiguous and retain IF-01 through IF-22',
      'catalog-ids docs/product/capabilities.md capability definitions must be unique/contiguous and retain CAP-01 through CAP-23',
      'system-plan-missing archive/plans/archive/system.md missing archived System plan or state file',
    ]);
  });

  it('reads the stages of the sample as the comparison\'s other items had them (review 1 of batch 3, L3)', () => {
    // The tuples of expected.json (koine@6c0da48b:scripts/fixtures/parsers/expected.json) for stage-milestones,
    // stage-tasks, deps, queue, cancelled, work-milestones, work-tasks, findings, finding-assignees, od-open and od-decided,
    // written as the entities that gave them; anchors is koine/0.3/A01/T02's (a01-t01-d4.tsv).
    const G = (n: number) => `koine/0.1/G00/T${String(n).padStart(2, '0')}`;
    expect(stageFacts(core)).toEqual({
      milestones: [['kalyx/0.2/F00', 'IN PROGRESS'], ['koine/0.1/G00', 'PLANNED'], ['krepi/0.1/F00', 'IN PROGRESS'], ['krepi/0.1/V00', 'COMPLETE'],
        ['kyto/0.1/E00', 'PLANNED'], ['kyto/0.1/H00', 'IN PROGRESS']],
      tasks: [
        ['kalyx/0.2/F00/T00', 'IN PROGRESS', 1, []],
        ...Array.from({ length: 11 }, (_, n) => [G(n), 'PLANNED', n + 1, n === 10 ? [G(9)] : []]),
        ['krepi/0.1/F00/T00', 'COMPLETE', 1, []], ['krepi/0.1/F00/T01', 'IN PROGRESS', 3, ['krepi/0.1/V00/T00']],
        ['krepi/0.1/V00/T00', 'COMPLETE', 2, ['krepi/0.1/F00/T00']], ['krepi/0.1/V00/T01', 'CANCELLED', null, []],
        ['kyto/0.1/E00/T00', 'PLANNED', 3, ['kyto/0.1/H00/T00', 'kyto/0.1/H00/T01']], ['kyto/0.1/E00/T01', 'CANCELLED', null, []],
        ['kyto/0.1/H00/T00', 'COMPLETE', 1, []], ['kyto/0.1/H00/T01', 'IN PROGRESS', 2, ['kyto/0.1/H00/T00']],
      ],
      findings: [['KD-01', 'open', ['krepi/0.1/F00/T01']], ['MD-01', 'open', ['kyto/0.1/H00/T01']], ['MD-02', 'open', []],
        ['MD-03', 'resolved', ['kyto/0.1/H00/T00']]],
      decisions: [['OD-M01', 'table'], ['OD-M02', 'decided-table']],
    });
  });

  it('judges the links: its metadata.md names pages the tree lacks, and the sample\'s links that miss on purpose', () => {
    // koine/0.3/A01/T02 batch 1 (sources/links.ts): the code tables link a code section their research page lacks
    // (C02, KO03, S02: the code check's cases), and the overview's kosmo row links a status page that is not there.
    const links = core.diagnostics.filter(d => d.level === 'error' && d.code.startsWith('link-'));
    expect(links.filter(d => d.src?.path !== 'docs/governance/metadata.md').map(d => `${d.code} ${d.src?.path}:${d.src?.line} ${d.message}`)).toEqual([
      'link-anchor-missing plans/kosmo-target-scope.md:12 missing anchor ../docs/research/kosmo-target/c-controls.md#c02-布局',
      'link-anchor-missing plans/krepi-target-codes.md:13 missing anchor ../docs/research/krepi-target/ko-objects.md#ko03-端口',
      'link-anchor-missing plans/kyto-target-scope.md:12 missing anchor ../docs/research/kyto-target/s-display.md#s02-显示接口',
      'link-target-missing progress/README.md:11 missing link target projects/kosmo-0.1.md',
    ]);
    expect(new Set(links.filter(d => d.src?.path === 'docs/governance/metadata.md').map(d => d.code))).toEqual(new Set(['link-target-missing']));
  });

  it('judges the overview rows as the page says (the comparison\'s overview item)', () => {
    // progress/README.md: krepi's first link is a status page without its stage plan, kalyx's a reference link to its
    // status page (not judged), kosmo's an autolink, kyto's work state a third value, koine's page without status rows
    // gives PLANNED (expected.json's overview item: 9 record-link, 11 record-link, 12 state-value, 13 state-stale).
    const rows = core.diagnostics.filter(d => d.src?.path === 'progress/README.md' && d.code.startsWith('readme-') && d.level === 'error');
    expect(rows.map(d => [d.src?.line, d.code])).toEqual([[9, 'readme-record-link'], [11, 'readme-record-link'], [12, 'readme-state-value'], [13, 'readme-state-stale']]);
  });
});
