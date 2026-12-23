// The mutation tests of the 18 record kinds (koine/0.3/A02/T01 D5, no 1–18 of the frozen list; harness.ts): the body of a
// record with front matter is reworded around its ids, in the 性质 line, a paragraph, a list and a table; nothing the join
// makes of the record changes but the text shown (record.nature).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { joined } from '../lib/join-input.ts';
import { differences, IDS, samples, type Reading } from './harness.ts';

const T = 'koine/0.3/A02/T01', H = '批次记录：koine/0.3/A02/T01', BATCH = `task: ${T}\nbatch: 2\ncriteria_unchecked: 1\n`;
/** Each kind's front matter (after kind and date), the end of its file name, its H1, and its directory where it is not koine. */
const KINDS: Readonly<Record<string, [front: string, slug: string, h1: string, dir?: string]>> = {
  start: [`task: ${T}\nbaseline: [koine@05c5689d]\nbatches: {1: [D1]}\n`, 'a02-t01-start', `开工记录：${T}`],
  batch: [BATCH, 'a02-t01-batch2', `${H} 批 2`],
  close: [`task: ${T}\nbatch: 4\ncriteria_checked: [D1]\ncloses: true\n`, 'a02-t01-close', `${H} 批 4（关闭）`],
  stop: [BATCH, 'a02-t01-stop', `停止记录：${T}`],
  decision: [BATCH, 'a02-t01-decision', `决定记录：${T} 批 2`],
  single: [`task: ${T}\nbaseline: [koine@05c5689d]\nfrozen: koine@05c5689d\nbatch: 1\ncriteria_checked: [D1]\ncloses: true\nresult: PASS\n`, 'a02-t01-single', `单份记录：${T}`],
  'plan-change': [`tasks: [${T}]\n`, 'a02-t01-plan-change', `计划变更记录：${T}`],
  'owner-pause': [`tasks: [${T}]\n`, 'a02-t01-pause', `负责人暂停：${T}`],
  founding: ['projects: [koine]\n', 'founding', 'koine 立项记录'],
  instantiation: ['projects: [koine]\n', '0.3-instantiation', 'koine 0.3 实例化记录'],
  checkpoint: ['tag: koine@v0.3.0\ncommit: koine@05c5689d\n', 'checkpoint-v0.3.0', '检查点记录：v0.3.0'],
  sample: ['sample: "CM5"\nevent: ordered\n', 'cm5-ordered', '样件登记：CM5'],
  maintenance: ['', 'x', '2026-12-08：维护', 'maintenance'],
  review: ['', 'findings-triage', '集中处置'],
  reply: ['', 'reply-krepi', '答复：krepi'],
  directive: ['', 'directive', '负责人临时指令'],
  step: [`task: ${T}\n`, 'a02-t01-step1', `步骤记录：${T}`],
  integration: [`tasks: [${T}]\n`, 'integration', '联合验收记录'],
};
/** The record of `kind` with `wording` in its body, joined with the plan's tasks and the entities its ids name. `front` false: without its front matter. */
const reading = (kind: string, wording: string, front = true): Reading => {
  const [keys, slug, h1, dir] = KINDS[kind];
  const body = `# ${h1}\n\n- 日期/时区：2026-12-08（America/Los_Angeles）。\n- 性质：${wording}\n\n${wording}\n\n## 发现\n\n- ${wording}\n\n| 事项 | 说明 |\n| --- | --- |\n| 甲 | ${wording} |\n`;
  return joined({
    tasks: [{ id: T, criteria: ['D1', 'D2', 'D3'] }, { id: IDS.task }],
    records: [{ path: `progress/history/${dir ?? 'koine'}/2026-12-08-${slug}.md`, text: `${front ? `---\nkind: ${kind}\ndate: 2026-12-08\n${keys}---\n\n` : ''}${body}`, pr: 1600 }],
    prs: [IDS.pr], adrs: [{ id: IDS.adr }], findings: [IDS.finding],
  });
};

describe('a record with front matter, its body reworded', () => {
  const cases = samples(readFileSync(new URL('../../../progress/data/koine-0.3/a02-t01-samples.tsv', import.meta.url), 'utf8'), '记录种类');

  it('has a case for each kind of docs/governance/metadata.md, and those are the 18 frozen ones', () => {
    const { rules } = parseMetadataRules(readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8'), parseCtx('0'.repeat(40)));
    expect(cases.map(c => c.name)).toEqual(Object.keys(KINDS));
    expect([...rules.recordKinds!].sort()).toEqual(Object.keys(KINDS).sort());
    expect(cases).toHaveLength(18);
  });

  it.each(cases)('no $no: $name', ({ name, verbatim }) => {
    expect(differences(w => reading(name, w), verbatim)).toEqual({ verbatim, other: [] });
  });

  it('the same bodies without front matter change what the old reading gives: the wordings do reach it', () => {
    for (const kind of ['batch', 'plan-change', 'review']) expect(differences(w => reading(kind, w, false), []).other.length, kind).toBeGreaterThan(3);
  });
});
