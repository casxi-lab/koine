// A milestone page's body and a milestone section's intro, read by the parse layer's blocks
// (extractor/sources/plans-stage.ts).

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
});
