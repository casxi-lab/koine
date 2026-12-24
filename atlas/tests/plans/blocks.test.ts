// A milestone page's body and a milestone section's intro, exit condition and closed requirements, read by the parse
// layer's blocks (extractor/sources/plans-stage.ts).

import { describe, expect, it } from 'vitest';
import { pageBody, sectionBody } from '../../extractor/sources/plans-stage.ts';
import { parseMd } from '../../parse/md.ts';

describe('pageBody', () => {
  it('skips the H1 and the first block after it, whatever its kind', () => {
    expect(pageBody(['# krepi/0.1/F00', '', '[返回](krepi-0.1.md)', '', '正文', ''].join('\n'))).toEqual([{ line: 4, text: '' }, { line: 5, text: '正文' }]);
    // A loose list is one block: all of it is skipped, its blank line included.
    expect(pageBody(['# T', '', '- a', '', '- b', '', '正文'].join('\n'))).toEqual([{ line: 6, text: '' }, { line: 7, text: '正文' }]);
  });

  it('keeps a table right after the H1', () => {
    expect(pageBody(['# T', '', '| a |', '| --- |', '| 1 |'].join('\n')).map(b => b.line)).toEqual([3, 4, 5]);
  });
});

describe('sectionBody', () => {
  it('ends the intro at the first table of the top level, not at a table-like line in code or a quote', () => {
    const doc = parseMd([
      '### koine/0.3/A00 解析层与门', '',
      '引言。', '', '```', '| 代码中的一行 |', '```', '', '> | 引用中的表 |', '> | --- |', '',
      '**退出条件：** 都完成。', '',
      '| Task ID | 交付物 |', '| --- | --- |', '| x | y |',
    ].join('\n'));
    const sec = doc.section(/A00/)!;
    expect(sectionBody(doc, sec)).toEqual({
      intro: ['引言。', '', '```', '| 代码中的一行 |', '```', '', '> | 引用中的表 |', '> | --- |'].join('\n'),
      exit: '都完成。',
    });
  });

  // 0.3's DD-515: 关闭的需求 may be followed by one list (docs/governance/metadata.md, 里程碑一节的两个标签; OD-D666).
  const EXIT = '**退出条件：** 都完成。', CLOSES = '**关闭的需求：**';
  /** The body of a milestone section of `lines` before its task table. */
  const body = (...lines: string[]) => {
    const doc = parseMd(['### koine/0.3/A00 解析层与门', '', ...lines, '', '| Task ID | 交付物 |', '| --- | --- |', '| x | y |'].join('\n'));
    return sectionBody(doc, doc.section(/A00/)!);
  };

  it('reads the list after 关闭的需求, whether the label\'s line has text or not', () => {
    expect(body('引言。', '', EXIT, '', CLOSES, '', '- 部分关闭 `IF-23`；', '- `IF-24` 不改。')).toEqual({ intro: '引言。', exit: '都完成。', closes: '- 部分关闭 `IF-23`；\n- `IF-24` 不改。' });
    // the list right under the label's line
    expect(body(EXIT, '', `${CLOSES} DR26。部分关闭：`, '- CAP-22；', '- IF-10。')).toEqual({ exit: '都完成。', closes: 'DR26。部分关闭：\n- CAP-22；\n- IF-10。' });
    expect(body(`${CLOSES} DR26。`, '', '1. CAP-22', '2. IF-10')).toEqual({ closes: 'DR26。\n\n1. CAP-22\n2. IF-10' });
  });

  it('keeps the list as written, nested items and an item\'s second paragraph included, and leaves the text after it', () => {
    expect(body(CLOSES, '', '- a', '  - a1', '', '  a 的第二段', '- b', '', '说明一段。')).toEqual({ closes: '- a\n  - a1\n\n  a 的第二段\n- b' });
  });

  it('ends the list at 退出条件, also where no empty line is before it', () => {
    // without the empty line Markdown reads the label as text of the last item
    for (const between of [[''], []]) expect(body(CLOSES, '', '- a', '- b', ...between, EXIT), `${between.length}`).toEqual({ exit: '都完成。', closes: '- a\n- b' });
  });

  it('takes no other list: one after 退出条件, one after a paragraph, a second one', () => {
    expect(body(EXIT, '', '- 说明', '', `${CLOSES} DR26。`)).toEqual({ exit: '都完成。', closes: 'DR26。' });
    expect(body(`${CLOSES} DR26。`, '', '说明一段。', '', '- a')).toEqual({ closes: 'DR26。' });
    expect(body(CLOSES, '', '- a', '', '* b')).toEqual({ closes: '- a' });
  });
});
