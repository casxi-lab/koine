// The digits a finding or owner-decision number takes: two to four (docs/governance/metadata.md#引用的写法;
// koine/0.4/A00/T00 D5). Every pattern of the extractor and shared/ids.ts that reads one has a row below, and
// each row calls the function that holds the pattern. One digit is too few and five are too many: a longer number is
// not read at all, not as its first four digits.
//
// Not here: extractor/old-reading/, whose files are locked by SHA-256, keeps two and three digits (tests/adrs/adrs.test.ts,
// tests/records/records.test.ts); requirement numbers (`-R001`) have three digits; the ledger's own readers take any
// number of digits (tests/ledger/guards.test.ts, tests/ci/ledger-refs.test.ts).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { tableSpec } from '../../extractor/lib/spec.ts';
import { isPrerequisiteRef, readPrerequisites } from '../../extractor/lib/three-cells.ts';
import { archivedId, liveIds, vocab } from '../../extractor/lib/vocab.ts';
import { newKeyProblem } from '../../extractor/record-gate.ts';
import { KNOWN_TYPE, readKnown } from '../../extractor/sources/citations.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';
import { rootTsvProblems, rulesFromTexts, snapshotProblems, type GateRules } from '../../extractor/spec-gate.ts';
import { parseStatusSnapshot } from '../../extractor/timeline.ts';
import { scanRefs } from '../../shared/ids.ts';
import { ADR_FRONT, adr, BATCH, messages, record, RECORD } from '../records/front-matter-harness.ts';

const FINDINGS = { read: ['DD-10', 'DD-100', 'DD-1000', 'DD-9999'], notRead: ['DD-1', 'DD-10000'] };
const DECISIONS = { read: ['OD-D10', 'OD-D100', 'OD-D1000', 'OD-D9999'], notRead: ['OD-D1', 'OD-D10000'] };

// ---- what the rows call ----

const gateText = (name: string) => readFileSync(new URL(`../fixtures/spec-gate/${name}`, import.meta.url), 'utf8');
const README = '# 进度总览\n\n## 已启动项目\n\n| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md) |\n';
const gate: GateRules = rulesFromTexts({ spec: gateText('metadata.md'), documents: gateText('documents.md'), readme: README }, [], parseCtx('0'.repeat(40)))!;

/** A status page with one row in the finding register or in the open owner-decision table. */
const statusPage = (rows: { finding?: string; decision?: string }) => [
  '# koine 0.3 阶段：当前状态', '',
  '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |',
  ...(rows.decision ? [`| ${rows.decision} | 甲还是乙 | — | 推荐甲 |`] : []), '',
  '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |',
  ...(rows.finding ? [`| ${rows.finding} | 2026-12-24 | OPEN | 测试 | 丙 | 建议 | — |`] : []), '',
].join('\n');
const PAGE = sourceRef('casxi-build', '0'.repeat(40), 'progress/projects/koine-0.3.md');

/**
 * The keys a prerequisite cell is read with, kalyx left out: its code shape `[A-Z0-9]+(-[A-Z0-9]+)+` also fits every
 * decision number, of any length, and a code is asked for first, so with it neither pattern of three-cells.ts is reached.
 */
const cellKeys = { ...tableSpec()!, projectKeys: tableSpec()!.projectKeys.filter(p => p.key !== 'kalyx') };
/** The numbers readPrerequisites links from a prerequisite cell that names `id` alone; none when the cell is refused. */
const prerequisiteIds = (id: string) =>
  readPrerequisites(`前提：\`${id}\``, { words: tableSpec()!.threeCells!, keys: cellKeys, project: 'koine', versions: [] })?.flatMap(c => c.refs.flatMap(r => r.ids)) ?? [];

const knownRow = (dd: string) => `${tableSpec()!.names(KNOWN_TYPE).join('\t')}\nplans/a.md\tplans/b.md:1\tplans/b.md\tcurrent\t${dd}\tg00-t02-d2\n`;

const same = (found: readonly string[], id: string) => found.length === 1 && found[0] === id;

// ---- one row a pattern ----

/** `reads`: whether the function, given `id` where the pattern looks, takes it whole. */
const FINDING_READERS: [where: string, reads: (id: string) => boolean][] = [
  ['spec-gate.ts cellProblem, 发现编号: a finding cell of the ED register (T41)',
    id => rootTsvProblems('T41', `code\tsource\tmessage\tfinding\tdate\nrepo-missing\t-\tm\t${id}\t2026-12-24\n`, gate).length === 0],
  ['record-gate.ts shapes: the record key absorbs',
    id => newKeyProblem('absorbs', [id], gate, gate.records!) === undefined],
  ['vocab.ts vocab().findingId',
    id => vocab().findingId.test(id)],
  ['vocab.ts liveIds().finding: the findings of the projects neither frozen nor archived (join.ts, main.ts)',
    id => liveIds(new Set()).finding.test(id)],
  ['sources/status.ts FINDING_ID: a row of 发现登记',
    id => same(parseStatusPage(statusPage({ finding: id }), PAGE).findings.map(f => f.id), id)],
  ['sources/front-matter.ts finding: the record key findings',
    id => messages({ [RECORD]: record(`${BATCH}findings: [${id}]\n`) }).length === 0],
  ['sources/citations.ts DD: the column dd of the known list',
    id => readKnown(knownRow(id), tableSpec()!.names(KNOWN_TYPE)).problems.length === 0],
  ['shared/ids.ts RE_FINDING: a mention in prose',
    id => same(scanRefs(`见 ${id}。`).map(r => r.id), id)],
];

const DECISION_READERS: [where: string, reads: (id: string) => boolean][] = [
  ['spec-gate.ts cellProblem, 决定编号: a decision cell of the slots snapshot (T60)',
    id => snapshotProblems('T60', `slots\tdecision\tdate\tseq\n4\t${id}\t2026-12-24\t-\n`, gate).length === 0],
  ['vocab.ts vocab().decisionId',
    id => vocab().decisionId.test(id)],
  ['vocab.ts liveIds().decision: the decisions of the projects neither frozen nor archived (join.ts, main.ts)',
    id => liveIds(new Set()).decision.test(id)],
  ['vocab.ts archivedId: the project of a decision, here koine taken as archived',
    id => archivedId(id, new Set(['koine']))],
  ['three-cells.ts isPrerequisiteRef: the gate on a prerequisite cell',
    id => isPrerequisiteRef(id, '前提', cellKeys)],
  ['three-cells.ts refIds: the link of a prerequisite cell (past isPrerequisiteRef)',
    id => same(prerequisiteIds(id), id)],
  ['timeline.ts OD_ID: a row of 待负责人决定 as the replay reads it',
    id => same(parseStatusSnapshot(statusPage({ decision: id })).ods.map(o => o.id), id)],
  ['sources/status.ts: a row of 待负责人决定 (vocab().decisionId)',
    id => same(parseStatusPage(statusPage({ decision: id }), PAGE).ownerDecisions.map(o => o.id), id)],
  ['sources/front-matter.ts decision: the record key resolves',
    id => messages({ [RECORD]: record(`${BATCH}resolves: [${id}]\n`) }).length === 0],
  ['sources/front-matter.ts decision: the ADR key concludes',
    id => messages({ 'docs/decisions/0002-second.md': adr(`${ADR_FRONT}concludes: [${id}]\n`) }).length === 0],
  ['shared/ids.ts RE_OD: a mention in prose',
    id => same(scanRefs(`见 ${id}。`).map(r => r.id), id)],
];

describe('finding numbers take two to four digits', () => {
  it.each(FINDING_READERS)('%s', (_where, reads) => {
    expect(FINDINGS.read.filter(id => !reads(id)), 'numbers it should read').toEqual([]);
    expect(FINDINGS.notRead.filter(reads), 'numbers it should not read').toEqual([]);
  });
});

describe('owner-decision numbers take two to four digits', () => {
  it.each(DECISION_READERS)('%s', (_where, reads) => {
    expect(DECISIONS.read.filter(id => !reads(id)), 'numbers it should read').toEqual([]);
    expect(DECISIONS.notRead.filter(reads), 'numbers it should not read').toEqual([]);
  });

  it('those without a project letter, the archived System\'s, too', () => {
    for (const id of ['OD-10', 'OD-100', 'OD-1000']) {
      expect(scanRefs(`见 ${id}。`).map(r => r.id)).toEqual([id]);
      expect(archivedId(id, new Set(['system'])), id).toBe(true);
    }
    expect(scanRefs('见 OD-10000。')).toEqual([]);
    expect(archivedId('OD-10000', new Set(['system']))).toBe(false);
  });
});
