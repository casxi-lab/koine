// Fixtures (tests/fixtures/lib/) are copied from casxi-build at c7bdb98:
// - kyto-0.1-status.md: progress/projects/kyto-0.1.md (whole file)
// - kyto-0.1-plan.md: plans/kyto-0.1.md lines 1–31, 51–84 and 128–155
// - adr-0036-head.md: docs/decisions/0036-kyma-into-kyto-and-hil.md lines 1–40
// - record-front-matter.md: a synthetic batch record with front matter (docs/governance/metadata.md#历史记录)

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseMd, plainText } from '../../parse/md.ts';

const fixture = (name: string) => readFileSync(new URL(`../fixtures/lib/${name}`, import.meta.url), 'utf8');

/** casxi-build's checker: `[cell.strip() for cell in re.split(r"(?<!\\)\|", line)[1:-1]]` (without its backtick strip). */
const checkerCells = (line: string) => line.split(/(?<!\\)\|/).slice(1, -1).map(c => c.trim());

describe('status page (kyto 0.1)', () => {
  const text = fixture('kyto-0.1-status.md');
  const doc = parseMd(text);

  it('has the title, headings, anchors and sections', () => {
    expect(doc.title).toBe('kyto 0.1 阶段：当前状态');
    expect(doc.headings.map(h => [h.depth, h.line, h.text, h.anchor])).toEqual([
      [1, 1, 'kyto 0.1 阶段：当前状态', 'kyto-01-阶段当前状态'],
      [2, 9, '里程碑', '里程碑'],
      [2, 18, '任务', '任务'],
      [2, 37, '下一步', '下一步'],
      [2, 45, '样件登记', '样件登记'],
      [2, 53, '待负责人决定', '待负责人决定'],
      [2, 59, '发现登记', '发现登记'],
    ]);
    const [top] = doc.sections();
    expect(top.children.map(s => s.title)).toEqual(['里程碑', '任务', '下一步', '样件登记', '待负责人决定', '发现登记']);
    const tasks = doc.section('任务', 2)!;
    expect([tasks.line, tasks.bodyLine, tasks.endLine]).toEqual([18, 19, 35]);
    expect(tasks.path).toEqual(['kyto 0.1 阶段：当前状态', '任务']);
    expect(tasks.raw.split('\n')[0]).toBe('## 任务');
    expect(doc.section('待负责人决定')!.body.trim().endsWith('暂无。')).toBe(true);
    expect(doc.section(/^发现/)?.title).toBe('发现登记');
    expect(doc.section('任务', 3)).toBeUndefined();
    expect(doc.sectionAt(22)?.title).toBe('任务');
    expect(doc.sectionAt(2)?.title).toBe('kyto 0.1 阶段：当前状态');
  });

  it('finds tables by header and section and keeps raw cells', () => {
    const tasks = doc.findTable({ inSection: '任务', headers: ['ID', '工作状态', '验证结果', '说明'] })!;
    expect(tasks.line).toBe(20);
    expect(tasks.sectionPath).toEqual(['kyto 0.1 阶段：当前状态', '任务']);
    expect(tasks.rows).toHaveLength(14);
    const first = tasks.rows[0];
    expect(first.line).toBe(22);
    expect(tasks.get(first, 'ID')).toBe('kyto/0.1/H00/T00');
    expect(tasks.get(first, '工作状态')).toBe('PLANNED');
    expect(tasks.get(first, /^验证/)).toBe('NOT RUN');
    expect(tasks.get(first, '不存在')).toBeUndefined();
    expect(tasks.get(first, '说明')).toContain('[计划变更](../history/kyto/2026-11-11-hil-receipt-plan-change.md)');
    expect(tasks.getPlain(first, '说明')).toContain('改写；kyto 已于');
    expect(tasks.getPlain(first, '说明')).not.toContain('](');
    expect(first.links).toEqual([expect.objectContaining({ url: '../history/kyto/2026-11-11-hil-receipt-plan-change.md', text: '计划变更', line: 22, cell: 3 })]);
    expect(tasks.rows.map(r => r.cells[0])).toContain('kyto/0.1/M00/T02');

    const milestones = doc.findTable({ inSection: '里程碑', headers: ['ID', '工作状态'] })!;
    expect(milestones.rows.map(r => r.cells[0])).toEqual(['kyto/0.1/H00', 'kyto/0.1/H01', 'kyto/0.1/E00', 'kyto/0.1/M00']);
    expect(doc.findTables({ headers: ['ID', '工作状态', '验证结果', '说明'] })).toHaveLength(2);

    const samples = doc.findTable({ headers: h => h[0] === '样件（型号）' })!;
    expect(samples.headers).toEqual(['样件（型号）', '依据', '数量', '状态', '记录']);
    expect(samples.get(samples.rows[0], '状态')).toBe('已开箱');

    const findings = doc.findTable({ inSection: '发现登记', headers: ['编号', '日期', '发现', '建议归属'] })!;
    expect(findings.rows.map(r => r.cells[0])).toEqual(['MD-01', 'MD-02', 'MD-03', 'MD-04', 'MD-05', 'MD-06']);
    expect(doc.findTable({ inSection: '任务', headers: ['编号'] })).toBeUndefined();
  });

  it('splits cells exactly like the casxi-build checker', () => {
    for (const t of doc.tables()) {
      for (const row of t.rows) expect(row.cells).toEqual(checkerCells(doc.textOfLine(row.line)));
      expect(t.headersRaw).toEqual(checkerCells(doc.textOfLine(t.line)));
    }
  });

  it('reads header bullets and numbered lists', () => {
    const bullets = doc.headerBullets();
    expect(bullets.map(b => [b.label, b.line])).toEqual([['更新时间', 3], ['', 4], ['规则', 5]]);
    expect(bullets[0].value).toBe('2026-11-11（America/Los_Angeles）。');
    expect(bullets[1].value.startsWith('范围、依赖、完成判据与 [推进队列](../../plans/kyto-0.1.md#推进队列)')).toBe(true);

    const next = doc.listItems(doc.section('下一步'));
    expect(next.map(i => [i.line, i.number, i.marker, i.ordered])).toEqual([[41, 1, '1.', true], [42, 2, '2.', true], [43, 3, '3.', true]]);
    expect(next[0].raw.startsWith('`kyto/0.1/H00/T00`（活动，未开工）：')).toBe(true);
    expect(next[0].text.startsWith('kyto/0.1/H00/T00（活动，未开工）：')).toBe(true);
  });

  it('lists links with lines and resolves text', () => {
    const links = doc.links();
    expect(links[0]).toEqual({ url: '../../plans/kyto-0.1.md#推进队列', text: '推进队列', line: 4, raw: '[推进队列](../../plans/kyto-0.1.md#推进队列)' });
    expect(doc.links(doc.section('样件登记')).map(l => l.text)).toEqual(['kyto 交付计划', 'ADR-0039', '到货记录', '开箱记录']);
  });
});

describe('stage plan (kyto 0.1 excerpt)', () => {
  const doc = parseMd(fixture('kyto-0.1-plan.md'));

  it('finds the task table under its milestone heading', () => {
    const h00 = doc.section(/^kyto\/0\.1\/H00 /, 3)!;
    expect(h00.anchor).toBe('kyto01h00-hil-首版');
    expect(h00.body).toContain('**退出条件：**');
    const table = doc.findTable({ inSection: h00, headers: ['Task ID', '交付物', '验收依赖', '完成判据', '不含', '预算'] })!;
    expect(table.sectionPath).toEqual(['kyto 0.1 阶段里程碑', '任务', 'kyto/0.1/H00 HIL 首版']);
    expect(table.rows.map(r => r.cells[0])).toEqual(['kyto/0.1/H00/T00', 'kyto/0.1/H00/T01', 'kyto/0.1/H00/T02', 'kyto/0.1/H00/T03']);
    const [t00, t01] = table.rows;
    expect(table.get(t00, '验收依赖')).toBe('—');
    expect(table.get(t01, '验收依赖')).toBe('`kyto/0.1/H00/T00`');
    expect(table.getPlain(t01, '验收依赖')).toBe('kyto/0.1/H00/T00');
    const criteria = table.get(t00, '完成判据')!;
    expect(criteria.startsWith('D1：`tools/` 下的 Cargo 工作区')).toBe(true);
    expect(criteria).toContain('<br>D2');
    expect(table.getPlain(t00, '完成判据')).toContain('\nD2');
    expect(table.getPlain(t00, '完成判据')).not.toContain('<br>');
    expect(table.get(t00, '预算')).toBe('M；≤4 PR（kyto）；超限按 TS-07 停止');
    for (const row of table.rows) {
      expect(row.cells).toHaveLength(6);
      expect(row.cells).toEqual(checkerCells(doc.textOfLine(row.line)));
    }
  });

  it('reads the milestone, dependency and queue tables', () => {
    const ms = doc.findTable({ inSection: '里程碑', headers: ['ID', '成果', '关闭条件'] })!;
    expect(ms.rows.map(r => r.cells[0])).toEqual(['kyto/0.1/H00', 'kyto/0.1/H01', 'kyto/0.1/E00', 'kyto/0.1/M00']);
    const deps = doc.findTable({ inSection: '依赖', headers: ['等待的判据', '前提', '未满足时'] })!;
    expect(deps.rows).toHaveLength(7);
    expect(deps.get(deps.rows[1], '未满足时')).toBe('同上');
    const queue = doc.findTable({ inSection: '推进队列', headers: ['位次', 'Task ID', '目标'] })!;
    expect(queue.rows.map(r => r.cells[0])).toEqual(['P0', 'P1', ...Array.from({ length: 14 }, (_, i) => String(i + 1))]);
    expect(queue.get(queue.rows[2], 'Task ID')).toBe('`kyto/0.1/H00/T00`');
    expect(queue.rows[0].links.map(l => l.url)).toContain('../docs/decisions/0031-kyma-kyto-hardware-line.md');
  });

  it('lists items of a section', () => {
    const gate = doc.listItems(doc.section('阶段门'));
    expect(gate.map(i => i.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(gate[4].raw).toContain('[样件登记](../progress/projects/kyto-0.1.md#样件登记)');
    expect(doc.listItems(doc.section('阶段目标')).map(i => i.raw.slice(0, 3))).toEqual(['不含：', '前提：']);
  });
});

describe('ADR header bullets (ADR-0036)', () => {
  const doc = parseMd(fixture('adr-0036-head.md'));

  it('splits labels on the first full-width colon and keeps nested content raw', () => {
    const bullets = doc.headerBullets();
    expect(bullets.map(b => b.label)).toEqual(['日期', '编号', '状态', '后续变更', '依据', '关系', '基线', '公开性']);
    const basis = bullets[4];
    expect([basis.line, basis.endLine]).toEqual([7, 15]);
    expect(basis.value.split('\n')[1]).toMatch(/^1\. “现在做吧/);
    expect(basis.value).toContain('\n\n原话与先后在项目组工件目录');
    expect(parseMd(basis.value).listItems().map(i => i.number)).toEqual([1, 2, 3, 4, 5, 6]);
    const rel = bullets[5];
    expect(rel.value.startsWith('- **修订 [ADR-0031](0031-kyma-kyto-hardware-line.md)。**')).toBe(true);
    expect(parseMd(rel.value).listItems()).toHaveLength(7);
    expect(bullets[6].value.startsWith('casxi-build main@`bc7c932`。')).toBe(true);
  });

  it('gives nested list items with their depth', () => {
    const items = doc.listItems(undefined, { nested: true }).filter(i => i.line >= 7 && i.line <= 13);
    expect(items.map(i => [i.line, i.depth, i.number])).toEqual([[7, 0, undefined], [8, 1, 1], [9, 1, 2], [10, 1, 3], [11, 1, 4], [12, 1, 5], [13, 1, 6]]);
    expect(items[2].raw).toBe('名称沿用 kyto（“那还是 kyto 吧”）；');
  });

  it('anchors the title like GitHub', () => {
    expect(doc.headings[0].anchor).toBe('adr-0036kyma-并入-kytohil-归入-kyto');
    expect(doc.links().find(l => l.url === '#未改变的事项')?.line).toBe(6);
  });
});

describe('front matter, duplicate headings, nested lists', () => {
  const doc = parseMd(fixture('record-front-matter.md'));

  it('masks the front matter and keeps file line numbers', () => {
    expect(doc.frontMatter.data).toEqual({
      kind: 'batch', date: '2026-11-11', task: 'kalyx/0.2/F03/T00', batch: 1,
      criteria_checked: ['D2'], criteria_progress: { D3: '8/16' }, prs: ['kalyx#33', 'casxi-build#334'],
    });
    expect(doc.frontMatter.bodyLine).toBe(10);
    expect(doc.headings.map(h => [h.line, h.depth])).toEqual([[13, 1], [19, 2], [27, 2]]);
    expect(doc.textOfLine(11)).toBe('本批勾选：D2');
    expect(doc.textOfLine(2)).toBe('kind: batch');
  });

  it('suffixes duplicate anchors', () => {
    expect(doc.headings.map(h => h.anchor)).toEqual(['kalyx02f03t00-批次-12026-11-11', '改动', '改动-1']);
    expect(doc.anchors.has('改动-1')).toBe(true);
    expect(doc.section('改动')!.line).toBe(19);
    expect(doc.allSections().filter(s => s.title === '改动').map(s => [s.line, s.endLine])).toEqual([[19, 25], [27, 31]]);
  });

  it('reads bold labels and nested items', () => {
    expect(doc.headerBullets().map(b => [b.label, b.labelRaw, b.value])).toEqual([
      ['日期', '日期', '2026-11-11（America/Los_Angeles）。'],
      ['性质', '**性质**', '批次记录。'],
      ['基线', '**基线', 'casxi-build main@`c7bdb98`。'],
    ]);
    const items = doc.listItems(doc.section('改动'), { nested: true });
    expect(items.map(i => [i.line, i.depth, i.number, i.raw])).toEqual([
      [23, 0, 1, '第一项\n- 子项 `a|b`'],
      [24, 1, undefined, '子项 `a|b`'],
      [25, 0, 2, '第二项'],
    ]);
    const table = doc.tables()[0];
    expect(table.rows[0].cells).toEqual(['x', '[y](../a.md#改动-1)']);
    expect(table.rows[0].links[0]).toEqual(expect.objectContaining({ url: '../a.md#改动-1', cell: 1 }));
  });
});

describe('tables: drift and escapes', () => {
  it('keeps short and long rows as written and honours escaped pipes', () => {
    const doc = parseMd('# T\n\n| A | B |\n| --- | --- |\n| a1 <br> z | `b\\|1` |\n| only |\n| a | b | c |\n| x | y \\| |\n');
    const t = doc.tables()[0];
    expect(t.rows.map(r => r.cells)).toEqual([['a1 <br> z', '`b\\|1`'], ['only'], ['a', 'b', 'c'], ['x', 'y \\|']]);
    expect(t.rows[0].plain).toEqual(['a1 \n z', 'b|1']);
    expect(t.sectionPath).toEqual(['T']);
  });
});

describe('links without a source position', () => {
  // casxi-build 04e47f3, docs/proposals/kyto-cad-tools.md line 254: a bare www address after
  // full-width punctuation becomes a link only in remark-gfm's transform, which sets no position.
  const text = [
    '# Title',
    '',
    '正文（www.example.com 的产品页返回 403）。',
    '',
    '| 项目 | 说明 |',
    '|---|---|',
    '| CM5 | 格式未知（www.raspberrypi.com 的产品页对普通请求返回 403） |',
    '',
  ].join('\n');
  const doc = parseMd(text);

  it('takes the line of the enclosing node', () => {
    const links = doc.links();
    expect(links.map(l => [l.url, l.line, l.raw])).toEqual([
      ['http://www.example.com', 3, 'www.example.com'],
      ['http://www.raspberrypi.com', 7, 'www.raspberrypi.com'],
    ]);
    expect(doc.links({ line: 7, endLine: 7 }).map(l => l.url)).toEqual(['http://www.raspberrypi.com']);
  });

  it('keeps them in table rows', () => {
    const [table] = doc.tables();
    expect(table.rows[0].links.map(l => [l.url, l.line, l.cell])).toEqual([['http://www.raspberrypi.com', 7, 1]]);
  });
});

describe('plainText', () => {
  it('renders inline Markdown as text', () => {
    expect(plainText('a <br> b `c` [d](x.md) **e** $x_1$ <sub>2</sub>')).toBe('a \n b c d e $x_1$ 2');
    expect(plainText('')).toBe('');
  });
});

describe('blocks, fenced code and heading kinds', () => {
  const doc = parseMd([
    '---', 'kind: x', '---', '',                                 // 1–4: front matter (masked)
    '# T', '', 'para', 'graph', '',                              // 5, 7–8
    '| a | b |', '| --- | --- |', '| 1 | 2 |', '',              // 10–12
    '- item', '', '  ```', '  code', '  ```', '',                 // 14–18: a fence in a list item
    '> ~~~', '> q', '> ~~~', '',                                 // 20–22: a fence in a block quote
    '````', '```', '````', '',                                   // 24–26: three backticks do not close four
    '    indented', '',                                          // 28: indented code, not fenced
    '- ## l', '  ## m', '> ## q', 'S', '---', '',                // 30–34
  ].join('\n'));

  it('gives the top-level blocks with their lines', () => {
    expect(doc.blocks()).toEqual([
      { type: 'heading', line: 5, endLine: 5 }, { type: 'paragraph', line: 7, endLine: 8 }, { type: 'table', line: 10, endLine: 12 },
      { type: 'list', line: 14, endLine: 18 }, { type: 'blockquote', line: 20, endLine: 22 }, { type: 'code', line: 24, endLine: 26 },
      { type: 'code', line: 28, endLine: 28 }, { type: 'list', line: 30, endLine: 31 }, { type: 'blockquote', line: 32, endLine: 32 },
      { type: 'heading', line: 33, endLine: 34 },
    ]);
  });

  it('gives the fenced code blocks at any depth, fences included, and not indented code', () => {
    expect(doc.fencedCode()).toEqual([{ line: 16, endLine: 18 }, { line: 20, endLine: 22 }, { line: 24, endLine: 26 }]);
  });

  it('tells setext headings and ATX headings that open their line', () => {
    expect(doc.headings.map(h => [h.text, h.line, h.setext, h.atxLine])).toEqual([
      ['T', 5, false, true], ['l', 30, false, false], ['m', 31, false, true], ['q', 32, false, false], ['S', 33, true, false],
    ]);
  });
});
