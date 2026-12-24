// The two readings that koine#1847 gave a place of their own (0.4's DD-538; extractor/sources/stages.ts, lib/projects.ts):
// the limit of guardrail 9 is the number of the small table 链深上限 (T63) of the delivery plan, and whether a dependency
// cell may name another project's work is the last column of the project key table (T27). No number and no project is
// written in the code: what the pages do not give is reported, not guessed. The spec is the fixture's
// (tests/lib/spec-setup.ts), changed for a case in the text of its page.

import { describe, expect, it } from 'vitest';
import { parseTableSpec, withTableSpec, type TableSpec } from '../../extractor/lib/spec.ts';
import { parseStagePlan } from '../../extractor/sources/plans-stage.ts';
import { parsePlans } from '../../extractor/sources/plans.ts';
import { checkStages } from '../../extractor/sources/stages.ts';
import type { ProjectId } from '../../shared/model.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { depthTable } from './fixture.ts';
import { ctx } from './tree.ts';

/** The stage 0.1 of `project`: one milestone, `n` tasks that wait each on the one before, the first on `first`. */
function stage(project: string, stream: string, n: number, first = '—'): Record<string, string> {
  const ms = `${project}/0.1/${stream}00`, ids = [...Array(n).keys()].map(i => `${ms}/T${String(i).padStart(2, '0')}`);
  return {
    [`plans/${project}-0.1.md`]: [
      `# ${project} 0.1`, '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', `| ${ms} | 地基 | 本节任务全部 COMPLETE |`, '', `### ${ms} 地基`, '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      ...ids.map((id, i) => `| ${id} | 交付 | ${i === 0 ? first : `\`${ids[i - 1]}\``} | D1：交付 | — | S |`), '',
      '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', ...ids.map((id, i) => `| ${i + 1} | \`${id}\` | 交付 |`), '',
    ].join('\n'),
    [`progress/projects/${project}-0.1.md`]: `# ${project} 0.1 状态\n\n| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n| ${ms} | PLANNED | NOT RUN | 地基 |\n`,
  };
}

/** A delivery plan with `sentence` for guardrail 9 (line 5) and `rest` under it. */
const delivery = (project: string, sentence: string, rest = '') => ({ [`plans/${project}.md`]: `# ${project}\n\n### 护栏\n\n- **护栏 9**：链深只计未完成任务、含自身，${sentence}。\n${rest}` });
const TOLD = '链深上限见下面的 [小表](#链深上限)';

const specOf = (text: string): TableSpec => parseTableSpec(text, ctx).spec!;
/** The spec of the fixture page with `from` replaced by `to`. */
function changed(from: string | RegExp, to: string): TableSpec {
  const text = SPEC_PAGE_TEXT.replace(from, to);
  expect(text).not.toBe(SPEC_PAGE_TEXT);
  return specOf(text);
}

/** The diagnostics of `project`'s checks on `files`: level, code, line and message. */
function judged(project: string, files: Record<string, string>, spec: TableSpec = specOf(SPEC_PAGE_TEXT)) {
  return withTableSpec(spec, () => checkStages({ files: new Map(Object.entries(files)), projects: [project as ProjectId] }, ctx).diagnostics)
    .map(d => ({ level: d.level, code: d.code, line: d.src?.line, message: d.message }));
}
const codes = (...of: Parameters<typeof judged>) => judged(...of).map(d => d.code);

describe('the depth limit is the table\'s (T63)', () => {
  it('is read from the table, whatever the sentence of guardrail 9 leaves out', () => {
    for (const [limit, found] of [[2, ['stage-depth']], [3, []]] as const) {
      expect(codes('kalyx', { ...stage('kalyx', 'F', 3), ...delivery('kalyx', TOLD, depthTable(limit)) }), String(limit)).toEqual(found);
    }
    expect(judged('kalyx', { ...stage('kalyx', 'F', 3), ...delivery('kalyx', TOLD, depthTable(2)) })[0].message)
      .toBe('kalyx stage dependency depth 3 exceeds the limit 2: kalyx/0.1/F00/T00 -> kalyx/0.1/F00/T01 -> kalyx/0.1/F00/T02');
  });

  it('is an error when the sentence states another number: both are named, and the table\'s is the limit', () => {
    const files = { ...stage('kalyx', 'F', 3), ...delivery('kalyx', '链深上限为 2', depthTable(3)) };
    expect(judged('kalyx', files)).toEqual([{ level: 'error', code: 'stage-depth-differs', line: 5,
      message: 'plans/kalyx.md:5: the sentence says 链深上限为 2, the table 链深上限 on line 11 says 3; the table is the limit (T63): leave the number out of the sentence' }]);
    // The other way round, the chain is too long for the table and not for the sentence.
    expect(codes('kalyx', { ...files, ...delivery('kalyx', '链深上限为 3', depthTable(2)) })).toEqual(['stage-depth-differs', 'stage-depth']);
    // Emphasis or code around the number is the same sentence.
    for (const n of ['**2**', '`2`']) expect(codes('kalyx', { ...files, ...delivery('kalyx', `链深上限为 ${n}`, depthTable(3)) }), n).toEqual(['stage-depth-differs']);
    // The same number in both, as the seven delivery plans had them from koine#1847 on.
    expect(codes('kalyx', { ...files, ...delivery('kalyx', '链深上限为 3', depthTable(3)) })).toEqual([]);
  });

  it('is compared with the guardrails only: a note of the table and the other sections may name another number', () => {
    const files = stage('kyto', 'E', 5);
    // What kyto may write as its stage 0.2 closes, and what the note says today.
    const noted = (note: string) => depthTable(5).replace('| 5 | — |', `| 5 | ${note} |`);
    for (const note of ['0.2 关闭后链深上限为 4', '0.2 关闭时改回 4']) expect(codes('kyto', { ...files, ...delivery('kyto', TOLD, noted(note)) }), note).toEqual([]);
    expect(codes('kyto', { ...files, ...delivery('kyto', TOLD, `${depthTable(5)}\n## 版本\n\n0.1 的链深上限为 4，0.2 起为 5。\n`) })).toEqual([]);
    expect(codes('kyto', { ...files, ...delivery('kyto', TOLD, `${depthTable(5)}\n### 精简规则\n\n0.1 的链深上限为 4。\n`) })).toEqual([]);
  });

  it('takes only 链深上限为 N for the number of the sentence: kyto\'s sentence goes on about the fifth level and the four of the other chains', () => {
    const sentence = `${TOLD}：第 5 级只准 0.2 的起步载板一线用，其余的链仍不超过 4 级，0.2 关闭时改回 4（脚本只读这一个数）；通则的 4 由 2026-11-10 的重新实例化从 3 改来`;
    expect(codes('kyto', { ...stage('kyto', 'E', 5), ...delivery('kyto', sentence, depthTable(5)) })).toEqual([]);
    expect(codes('kyto', { ...stage('kyto', 'E', 6), ...delivery('kyto', sentence, depthTable(5)) })).toEqual(['stage-depth']);
  });

  it('is reported when the delivery plan has no such table, a founded project\'s own too; the other checks go on', () => {
    const none = { ...stage('kalyx', 'F', 3), ...delivery('kalyx', TOLD) };
    const message = (p: string) => `plans/${p}.md: no table | 链深上限 | 说明 | (T63) gives the depth limit of guardrail 9, so the depth is not judged; the section #### 链深上限 at the end of 护栏 holds it, one row with a positive integer`;
    expect(judged('kalyx', none)).toEqual([{ level: 'error', code: 'stage-depth-unstated', line: undefined, message: message('kalyx') }]);
    // The number of the sentence is no limit any more.
    expect(codes('kalyx', { ...none, ...delivery('kalyx', '链深上限为 2') })).toEqual(['stage-depth-unstated']);
    const broken = { ...none, 'plans/kalyx-0.1.md': none['plans/kalyx-0.1.md'].replace('| 3 | `kalyx/0.1/F00/T02` | 交付 |\n', '') };
    expect(codes('kalyx', broken)).toEqual(['stage-queue-unqueued', 'stage-depth-unstated']);
    // kyklo, its row of the key table filled in by its founding and the table forgotten; with the row as it is, it is not read.
    const kyklo = { ...stage('kyklo', 'E', 3), ...delivery('kyklo', TOLD) };
    const founded = changed('| `kyklo` | kyklo | — | — | — | — | — |', '| `kyklo` | kyklo | `YD` | `Y` | `E`、`C` | `[A-Z]{1}[0-9]{2}` | 否 |');
    expect(judged('kyklo', kyklo, founded)).toEqual([{ level: 'error', code: 'stage-depth-unstated', line: undefined, message: message('kyklo') }]);
    expect(codes('kyklo', { ...kyklo, ...delivery('kyklo', TOLD, depthTable(2)) }, founded)).toEqual(['stage-depth']);
    expect(judged('kyklo', kyklo)).toEqual([]);
  });

  it('is reported when the table is not one, of one row with a positive integer', () => {
    const table = (...cells: string[]) => `\n#### 链深上限\n\n| 链深上限 | 说明 |\n| --- | --- |\n${cells.map(c => `| ${c} | — |\n`).join('')}`;
    const at = (rest: string) => judged('kalyx', { ...stage('kalyx', 'F', 3), ...delivery('kalyx', TOLD, rest) }).map(d => [d.code, d.line, d.message.split(': ').slice(1).join(': ').split(',')[0]]);
    expect(at(table('2', '3'))).toEqual([['stage-depth-unstated', 9, 'the table 链深上限 (T63) has 2 rows']]);
    expect(at(table())).toEqual([['stage-depth-unstated', 9, 'the table 链深上限 (T63) has 0 rows']]);
    // Two tables are named as such, one row in each or none in the first.
    expect(at(table('2') + table('2'))).toEqual([['stage-depth-unstated', 9, '2 tables 链深上限 (T63) on lines 9 and 15']]);
    expect(at(table() + table('9'))).toEqual([['stage-depth-unstated', 9, '2 tables 链深上限 (T63) on lines 9 and 14']]);
    for (const cell of ['0', '十二', '—', '-1', '2.5', '']) expect(at(table(cell)), cell).toEqual([['stage-depth-unstated', 11, `"${cell}" of the table 链深上限 (T63) is no positive integer`]]);
  });

  it('is not guessed for a project without its delivery plan: the code holds no number', () => {
    for (const [project, stream] of [['kalyx', 'F'], ['kyto', 'E'], ['koine', 'G']] as const) {
      const files = stage(project, stream, 25);
      expect(codes(project, files), project).toEqual([]);
      // That the page is missing is said by the reader of the plans.
      const missing = withTableSpec(specOf(SPEC_PAGE_TEXT), () => parsePlans(files, ctx)).diagnostics.filter(d => d.code === 'plan-missing').map(d => d.message);
      expect(missing, project).toContain(`plans/${project}.md is missing`);
    }
  });

  it('is not judged by a spec that has no T63 yet (a commit before koine#1847), which says so once', () => {
    const text = SPEC_PAGE_TEXT.replace(/^\| \[T63\]\(.*\n/m, '').replace(/^### T63 [\s\S]*?(?=^### )/m, '');
    const { spec, diagnostics } = parseTableSpec(text, ctx);
    expect(diagnostics.map(d => [d.level, d.code, d.message])).toEqual([['warning', 'spec-type-unread', 'docs/governance/metadata.md: the summary table has no row T63; the tables of that type are not read']]);
    expect(codes('kalyx', { ...stage('kalyx', 'F', 25), ...delivery('kalyx', '链深上限为 12') }, spec)).toEqual([]);
  });
});

describe('whether a dependency cell may name another project\'s work is the key table\'s (依赖可跨项目)', () => {
  /** What the two readers of a dependency cell say of `project`'s first task that waits on one of `other`. */
  const both = (project: string, stream: string, other: string, spec?: TableSpec) => {
    const files = { ...stage(project, stream, 2, `\`${other}\``), ...delivery(project, TOLD, depthTable(9)) }, path = `plans/${project}-0.1.md`;
    const plan = withTableSpec(spec ?? specOf(SPEC_PAGE_TEXT), () => parseStagePlan(files[path], path, ctx))!;
    return [codes(project, files, spec), plan.diagnostics.filter(d => d.code === 'plan-dep-foreign').map(d => d.level)];
  };
  const [MAY, MAY_NOT] = [[[], ['warning']], [['stage-dep-foreign'], []]];

  it('是: a warning of the stage plan\'s reader; 否: an error of the stage checks', () => {
    expect(both('kalyx', 'F', 'kosmo/0.1/F00/T00')).toEqual(MAY);
    expect(both('kosmo', 'F', 'kalyx/0.1/F00/T00')).toEqual(MAY);
    expect(both('kyto', 'E', 'kosmo/0.1/F00/T00')).toEqual(MAY_NOT);
    expect(both('koine', 'G', 'kosmo/0.1/F00/T00')).toEqual(MAY_NOT);
  });

  it('follows the cell of the row, not a list of the code', () => {
    const row = (project: string, cell: string) => changed(new RegExp(`^(\\| \`${project}\` \\| .*\\| )[是否] \\|$`, 'm'), `$1${cell} |`);
    expect(both('kalyx', 'F', 'kosmo/0.1/F00/T00', row('kalyx', '否'))).toEqual(MAY_NOT);
    expect(both('kalyx', 'F', 'kosmo/0.1/F00/T00', row('kalyx', '—'))).toEqual(MAY_NOT);
    expect(both('kyto', 'E', 'kosmo/0.1/F00/T00', row('kyto', '是'))).toEqual(MAY);
  });

  it('is 否 in a key table that has no such column yet (a commit before koine#1847)', () => {
    const [from, to] = [SPEC_PAGE_TEXT.indexOf('| 项目键 | 项目 |'), SPEC_PAGE_TEXT.indexOf('\n\n', SPEC_PAGE_TEXT.indexOf('| 项目键 | 项目 |'))];
    const old = SPEC_PAGE_TEXT.slice(from, to).replace(/ [^|]* \|$/gm, '');
    const spec = specOf((SPEC_PAGE_TEXT.slice(0, from) + old + SPEC_PAGE_TEXT.slice(to)).replace(/^\| 依赖可跨项目 \| 是否 .*\n/m, ''));
    expect(spec.projectKeys.map(k => k.key)).toEqual(specOf(SPEC_PAGE_TEXT).projectKeys.map(k => k.key));
    expect(both('kalyx', 'F', 'kosmo/0.1/F00/T00', spec)).toEqual(MAY_NOT);
  });

  it('is of the fingerprint of the spec, by which a session keeps or forgets what it has read', () => {
    expect(changed(/^(\| `kyto` \| .*\| )否 \|$/m, '$1是 |').fingerprint).not.toBe(specOf(SPEC_PAGE_TEXT).fingerprint);
  });
});
