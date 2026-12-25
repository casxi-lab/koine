// The items of a plan's stage gate and the records beside them (src/board/gate.ts; koine/0.4/A01/T00 D3).

import { describe, expect, it } from 'vitest';
import type { HistoryRecord } from '../../shared/model.ts';
import { closingRecord, gateItems, gateRecord } from '../../src/board/gate.ts';
import { buildAtlas } from '../../src/data/atlas.ts';
import { core } from '../fixtures/board/sample.ts';

const PLAN = `# krepi 0.1

## 阶段门

\`\`\`
1. 不是一项：\`krepi/0.1/F00/T09\`
\`\`\`

1. 这一条在代码块之后。

## 里程碑
`;
const LIST = `## 阶段门（只核对收据）

下面各项都满足时过门，\`krepi/0.1/F00/T09\` 不在其中：

1. **启动与串口。** \`krepi/0.1/F00/T02\` D1 与 \`krepi/0.1/F00/T01\`–\`T03\`，再说一次 \`krepi/0.1/F00/T02\`。
2. 里程碑（见表：两行）\`krepi/0.1/F00\` 都关闭；其余不看。
3. 逐项如下：
   - \`koine/0.4/A00/T00\` 的导出；

     \`\`\`
     krepi/0.1/F00/T09
     \`\`\`
   - \`krepi/0.1/F00\` 与 \`krepi/0.1/F00/T04\`。

4. 标签由负责人授权才打，这一项的话很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长很长

以上都不另行运行（\`krepi/0.1/F00/T08\`）。

5. 不是这份清单的。

## 里程碑

1. \`krepi/0.1/F00/T07\`
`;
/** The headings as the bundle has them (Doc.headings), of a text without one in a code block. */
const headings = (text: string) => text.split('\n').flatMap((l, i) => { const m = /^(#+) (.*)$/.exec(l); return m ? [{ depth: m[1].length, text: m[2], line: i + 1 }] : []; });
const items = (text: string) => gateItems(text, headings(text));
const T = (n: number) => `krepi/0.1/F00/T0${n}`;

describe('the items of the gate', () => {
  it('have their number, their lines, a short title and what they name', () => {
    expect(items(LIST)).toEqual([
      { number: 1, start: 5, end: 5, title: '启动与串口', tasks: [T(2), T(1), T(3)], milestones: [] },
      { number: 2, start: 6, end: 6, title: '里程碑（见表：两行）krepi/0.1/F00 都关闭', tasks: [], milestones: ['krepi/0.1/F00'] },
      { number: 3, start: 7, end: 13, title: '逐项如下', tasks: ['koine/0.4/A00/T00', T(4)], milestones: ['krepi/0.1/F00'] },
      { number: 4, start: 15, end: 15, title: expect.stringMatching(/^标签由负责人授权才打，.{40,}…$/), tasks: [], milestones: [] },
    ]);
  });

  it('are not those of a code block', () => {
    expect(items(PLAN)).toEqual([{ number: 1, start: 9, end: 9, title: '这一条在代码块之后', tasks: [], milestones: [] }]);
  });

  it('are none without the section, or without a numbered list in it', () => {
    expect(items('# krepi 0.1\n\n## 里程碑\n\n1. `krepi/0.1/F00/T01`\n')).toEqual([]);
    expect(items('## 阶段门\n\n- 本版没有门。\n')).toEqual([]);
  });
});

describe('the records', () => {
  const record = (id: string, addedAt: string, more: Partial<HistoryRecord>) => ({ id, kind: 'record', project: 'krepi', dir: 'krepi', title: id, tasks: [], checked: [], progress: {}, closes: false, fromFrontMatter: true, addedAt, ...more });
  const atlas = buildAtlas({
    ...core,
    entities: [
      ...core.entities,
      record('again', '2026-12-23T12:00:00Z', { task: T(0), recordKind: 'close', closes: true }),
      record('first', '2026-12-22T12:00:00Z', { task: T(0), recordKind: 'close', closes: true }),
      record('batch', '2026-12-24T12:00:00Z', { task: T(0), recordKind: 'batch', batch: 1 }),
      record('retag', '2026-12-24T09:00:00Z', { recordKind: 'checkpoint', tag: 'krepi@v0.1.0' }),
      record('tag', '2026-12-24T08:00:00Z', { recordKind: 'checkpoint', tag: 'krepi@v0.1.0' }),
      record('dev', '2026-12-24T10:00:00Z', { recordKind: 'checkpoint', tag: 'krepi@v0.1.0-dev.1' }),
      record('other', '2026-12-24T11:00:00Z', { project: 'kosmo', dir: 'kosmo', recordKind: 'checkpoint', tag: 'kosmo@v0.1.0' }),
      record('gate', '2026-12-23T09:00:00Z', { project: 'kyto', dir: 'kyto', recordKind: 'review', path: 'progress/history/kyto/2026-12-23-stage-gate-0.1-review.md' }),
      record('page', '2026-12-24T11:00:00Z', { project: 'kyto', dir: 'kyto', recordKind: 'review', path: 'progress/history/kyto/2026-12-24-gate-0.1-review.md' }),
    ] as typeof core.entities,
  });

  it('of a task closed twice and of a gate tagged twice: the one merged last', () => {
    expect(closingRecord(atlas, T(0))?.id).toBe('again');
    expect(closingRecord(atlas, T(1))).toBeUndefined();
    expect(gateRecord(atlas, 'krepi', '0.1')?.id).toBe('retag');
    expect(gateRecord(atlas, 'koine', '0.1')).toBeUndefined();
  });

  it('of a project that sets no checkpoint: its gate record, and of each project its own', () => {
    expect(gateRecord(atlas, 'kyto', '0.1')?.id).toBe('gate');
    expect(gateRecord(atlas, 'kyto', '0.2')).toBeUndefined();
    expect(gateRecord(atlas, 'kosmo', '0.1')?.id).toBe('other');
  });
});
